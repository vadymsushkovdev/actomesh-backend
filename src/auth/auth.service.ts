import { BadRequestException, Injectable } from '@nestjs/common';

import { ConfirmForgotPasswordRequestBodyDto } from '@src/auth/dtos/confirm-forgot-password-request-body.dto';
import { RefreshTokenResponseDto } from '@src/auth/dtos/refresh-token-response.dto';
import { SignInBodyDto } from '@src/auth/dtos/sign-in-body.dto';
import { SignInResponseDto } from '@src/auth/dtos/sign-in-response.dto';
import { SignUpBodyDto } from '@src/auth/dtos/sign-up-body.dto';
import { AuthSuccessCode } from '@src/auth/enums/auth-success-code.enum';
import { CognitoService } from '@src/aws/cognito.service';
import { MessageDto } from '@src/common/dtos/message.dto';
import { AuthErrorCode } from '@src/common/enums/auth-error-code.enum';
import { CommonErrorCode } from '@src/common/enums/common-error-code.enum';
import { UserErrorCode } from '@src/common/enums/user-error-code.enum';
import { ConfirmEmailBodyDto } from '@src/user/dtos/confirm-email-body.dto';
import { UserStatus } from '@src/user/enums/user-status.enum';
import { UserSuccessCode } from '@src/user/enums/user-success-code.enum';
import { UserService } from '@src/user/user.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly cognitoService: CognitoService,
    private readonly userService: UserService
  ) {}

  public async signUp(
    createUserData: SignUpBodyDto
  ): Promise<MessageDto> {
    await this.assertEmailAvailable(createUserData.email);

    const cognitoId = await this.cognitoService.registerUser(
      createUserData.email,
      createUserData.password
    );

    try {
      await this.userService.createPendingUser(
        createUserData,
        cognitoId
      );
    } catch (error) {
      await this.cognitoService.deleteUser(createUserData.email);
      throw error;
    }

    return { message: UserSuccessCode.NEED_EMAIL_VERIFICATION };
  }

  public async confirmSignUp({
    email,
    confirmationCode,
  }: ConfirmEmailBodyDto): Promise<MessageDto> {
    await this.cognitoService.confirmEmail(email, confirmationCode);

    return await this.userService.activateUser(email);
  }

  public async signIn({
    email,
    password,
  }: SignInBodyDto): Promise<SignInResponseDto> {
    const user =
      await this.userService.findOptionalUserByEmail(email);

    if (!user) {
      throw new BadRequestException(
        AuthErrorCode.INCORRECT_LOGIN_OR_PASSWORD
      );
    }

    if (user.status === UserStatus.PENDING) {
      await this.cognitoService.resendConfirmationCode(email);
      throw new BadRequestException(
        UserErrorCode.EMAIL_NOT_CONFIRMED
      );
    }

    if (user.status !== UserStatus.ACTIVE) {
      throw new BadRequestException(
        AuthErrorCode.INCORRECT_LOGIN_OR_PASSWORD
      );
    }

    const tokens = await this.cognitoService.signIn(email, password);

    return {
      ...tokens,
      user: this.userService.mapUserToProfile(user),
    };
  }

  public async signOut(refreshToken: string): Promise<MessageDto> {
    await this.cognitoService.revokeToken(refreshToken);

    return { message: AuthSuccessCode.SIGNED_OUT };
  }

  public async refreshAccessToken(
    refreshToken: string
  ): Promise<RefreshTokenResponseDto> {
    return await this.cognitoService.refreshAccessToken(refreshToken);
  }

  public async sendForgotPasswordRequest(
    email: string
  ): Promise<MessageDto> {
    return await this.requestForgotPasswordCode(
      email,
      AuthSuccessCode.FORGOT_PASSWORD_CODE_SENT
    );
  }

  public async resendForgotPasswordCode(
    email: string
  ): Promise<MessageDto> {
    return await this.requestForgotPasswordCode(
      email,
      AuthSuccessCode.CODE_RESENT
    );
  }

  public async confirmForgotPasswordRequest({
    email,
    confirmationCode,
    password,
  }: ConfirmForgotPasswordRequestBodyDto): Promise<MessageDto> {
    const existingUser =
      await this.userService.findOptionalUserByEmail(email, {
        email: true,
      });

    // An unknown email answers exactly like a wrong code for a known one,
    // so this endpoint cannot be used to probe registered emails.
    if (!existingUser) {
      throw new BadRequestException(
        CommonErrorCode.CONFIRM_CODE_MISMATCH
      );
    }

    await this.cognitoService.confirmForgotPasswordRequest(
      existingUser.email,
      password,
      confirmationCode
    );

    return { message: AuthSuccessCode.PASSWORD_CHANGED };
  }

  /**
   * Always resolves with the success message — an unknown email is silently
   * ignored instead of erroring, so the endpoint cannot be used to enumerate
   * registered accounts.
   */
  private async requestForgotPasswordCode(
    email: string,
    successCode: AuthSuccessCode
  ): Promise<MessageDto> {
    const existingUser =
      await this.userService.findOptionalUserByEmail(email, {
        email: true,
      });

    if (existingUser) {
      await this.cognitoService.sendForgotPasswordRequest(
        existingUser.email
      );
    }

    return { message: successCode };
  }

  private async assertEmailAvailable(email: string): Promise<void> {
    const existingUser =
      await this.userService.findOptionalUserByEmail(email);

    if (existingUser) {
      throw new BadRequestException(UserErrorCode.ALREADY_EXISTS);
    }
  }
}
