import { Body, Controller, Patch, Post } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
} from '@nestjs/swagger';

import { AuthService } from '@src/auth/auth.service';
import { RefreshToken } from '@src/auth/decorators/refresh-token.decorator';
import { ConfirmForgotPasswordRequestBodyDto } from '@src/auth/dtos/confirm-forgot-password-request-body.dto';
import { ForgotPasswordBodyDto } from '@src/auth/dtos/forgot-password-body.dto';
import { RefreshTokenHeaderDto } from '@src/auth/dtos/refresh-token-header.dto';
import { RefreshTokenResponseDto } from '@src/auth/dtos/refresh-token-response.dto';
import { SignInBodyDto } from '@src/auth/dtos/sign-in-body.dto';
import { SignInResponseDto } from '@src/auth/dtos/sign-in-response.dto';
import { SignUpBodyDto } from '@src/auth/dtos/sign-up-body.dto';
import { AccessToken } from '@src/common/decorators/access-token.decorator';
import { MessageDto } from '@src/common/dtos/message.dto';
import { tooManyRequestsSwaggerResponseOption } from '@src/common/swagger-response-options/too-many-requests.swagger-response-option';
import { ConfirmEmailBodyDto } from '@src/user/dtos/confirm-email-body.dto';

@Controller('auth')
@ApiTags('Auth')
@ApiTooManyRequestsResponse(tooManyRequestsSwaggerResponseOption)
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('sign-up')
  @ApiCreatedResponse({ type: MessageDto })
  public async signUp(
    @Body() createUserData: SignUpBodyDto
  ): Promise<MessageDto> {
    return await this.authService.signUp(createUserData);
  }

  @Patch('sign-up/confirm')
  @ApiOkResponse({ type: MessageDto })
  public async confirmSignUp(
    @Body() confirmEmailData: ConfirmEmailBodyDto
  ): Promise<MessageDto> {
    return await this.authService.confirmSignUp(confirmEmailData);
  }

  @Post('sign-in')
  @ApiCreatedResponse({ type: SignInResponseDto })
  public async signIn(
    @Body() signInData: SignInBodyDto
  ): Promise<SignInResponseDto> {
    return await this.authService.signIn(signInData);
  }

  @Post('sign-out')
  @AccessToken()
  @ApiCreatedResponse({ type: MessageDto })
  public async signOut(
    @Body() { refreshToken }: RefreshTokenHeaderDto
  ): Promise<MessageDto> {
    return await this.authService.signOut(refreshToken);
  }

  @Post('forgot-password')
  @ApiCreatedResponse({ type: MessageDto })
  public async forgotPassword(
    @Body() { email }: ForgotPasswordBodyDto
  ): Promise<MessageDto> {
    return await this.authService.sendForgotPasswordRequest(email);
  }

  @Post('forgot-password/resend')
  @ApiCreatedResponse({ type: MessageDto })
  public async resendForgotPasswordCode(
    @Body() { email }: ForgotPasswordBodyDto
  ): Promise<MessageDto> {
    return await this.authService.resendForgotPasswordCode(email);
  }

  @Patch('forgot-password/confirm')
  @ApiOkResponse({ type: MessageDto })
  public async confirmForgotPassword(
    @Body()
    confirmForgotPasswordRequestData: ConfirmForgotPasswordRequestBodyDto
  ): Promise<MessageDto> {
    return await this.authService.confirmForgotPasswordRequest(
      confirmForgotPasswordRequestData
    );
  }

  @Post('access-token/refresh')
  @ApiBearerAuth('Refresh Token')
  @ApiCreatedResponse({ type: RefreshTokenResponseDto })
  public async refreshAccessToken(
    @RefreshToken() { refreshToken }: RefreshTokenHeaderDto
  ): Promise<RefreshTokenResponseDto> {
    return this.authService.refreshAccessToken(refreshToken);
  }
}
