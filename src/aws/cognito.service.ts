import {
  BadRequestException,
  HttpException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  AdminDeleteUserCommand,
  CognitoIdentityProviderClient,
  ConfirmForgotPasswordCommand,
  ConfirmSignUpCommand,
  ForgotPasswordCommand,
  InitiateAuthCommand,
  ResendConfirmationCodeCommand,
  RevokeTokenCommand,
  SignUpCommand,
} from '@aws-sdk/client-cognito-identity-provider';

import { RefreshTokenResponseDto } from '@src/auth/dtos/refresh-token-response.dto';
import { CognitoCodeLimitExceeded } from '@src/aws/consts/cognito-code-limit-exceeded.const';
import { CognitoCodeMismatch } from '@src/aws/consts/cognito-code-mismatch.const';
import { CognitoNotAuthException } from '@src/aws/consts/cognito-not-auth-exception.const';
import { CognitoNotConfirmedUser } from '@src/aws/consts/cognito-not-confirmed-user.const';
import { CognitoTokenAuth } from '@src/aws/consts/cognito-token-auth.const';
import { CognitoUserPasswordAuth } from '@src/aws/consts/cognito-user-password-auth.const';
import { AuthErrorCode } from '@src/common/enums/auth-error-code.enum';
import { CommonErrorCode } from '@src/common/enums/common-error-code.enum';
import { UserErrorCode } from '@src/common/enums/user-error-code.enum';
import { CognitoConfigService } from '@src/custom-config/cognito-config.service';

/** Maps a Cognito error to a domain exception; return undefined to fall through. */
type CognitoErrorMapper = (
  error: unknown
) => HttpException | undefined;

type CognitoRequestOptions = {
  mapError?: CognitoErrorMapper;
  fallback?: new (message: string) => HttpException;
};

@Injectable()
export class CognitoService {
  private readonly logger = new Logger(CognitoService.name);
  private readonly client: CognitoIdentityProviderClient;
  private readonly clientId: string;
  private readonly userPoolId: string;

  constructor(
    private readonly cognitoConfigService: CognitoConfigService
  ) {
    const { config, clientId, userPoolId } =
      this.cognitoConfigService.getConfig();
    this.client = new CognitoIdentityProviderClient(config);
    this.clientId = clientId;
    this.userPoolId = userPoolId;
  }

  public async revokeToken(refreshToken: string): Promise<void> {
    await this.request('revokeToken', () =>
      this.client.send(
        new RevokeTokenCommand({
          Token: refreshToken,
          ClientId: this.clientId,
        })
      )
    );
  }

  public async refreshAccessToken(
    refreshToken: string
  ): Promise<RefreshTokenResponseDto> {
    const { AuthenticationResult } = await this.request(
      'refreshAccessToken',
      () =>
        this.client.send(
          new InitiateAuthCommand({
            AuthFlow: CognitoTokenAuth,
            AuthParameters: {
              REFRESH_TOKEN: refreshToken,
            },
            ClientId: this.clientId,
          })
        ),
      {
        mapError: (error) =>
          this.isCognitoError(error, CognitoNotAuthException)
            ? new UnauthorizedException(AuthErrorCode.UNAUTHORIZED)
            : undefined,
      }
    );

    return {
      accessToken: this.requireValue(
        AuthenticationResult?.AccessToken,
        'refreshAccessToken'
      ),
    };
  }

  public async confirmForgotPasswordRequest(
    email: string,
    password: string,
    confirmationCode: string
  ): Promise<void> {
    await this.request(
      'confirmForgotPasswordRequest',
      () =>
        this.client.send(
          new ConfirmForgotPasswordCommand({
            ClientId: this.clientId,
            Username: email,
            ConfirmationCode: confirmationCode,
            Password: password,
          })
        ),
      { mapError: (error) => this.mapConfirmCodeError(error) }
    );
  }

  public async sendForgotPasswordRequest(
    email: string
  ): Promise<void> {
    await this.request('forgotPasswordRequest', () =>
      this.client.send(
        new ForgotPasswordCommand({
          ClientId: this.clientId,
          Username: email,
        })
      )
    );
  }

  public async signIn(
    email: string,
    password: string
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const { AuthenticationResult } = await this.request(
      'signIn',
      () =>
        this.client.send(
          new InitiateAuthCommand({
            AuthFlow: CognitoUserPasswordAuth,
            AuthParameters: {
              USERNAME: email,
              PASSWORD: password,
            },
            ClientId: this.clientId,
          })
        ),
      {
        mapError: (error) => {
          if (this.isCognitoError(error, CognitoNotConfirmedUser)) {
            return new BadRequestException(
              UserErrorCode.EMAIL_NOT_CONFIRMED
            );
          }

          if (this.isCognitoError(error, CognitoNotAuthException)) {
            return new NotFoundException(
              AuthErrorCode.INCORRECT_LOGIN_OR_PASSWORD
            );
          }

          return undefined;
        },
      }
    );

    return {
      accessToken: this.requireValue(
        AuthenticationResult?.AccessToken,
        'signIn'
      ),
      refreshToken: this.requireValue(
        AuthenticationResult?.RefreshToken,
        'signIn'
      ),
    };
  }

  public async resendConfirmationCode(email: string): Promise<void> {
    await this.request('resendConfirmationCode', () =>
      this.client.send(
        new ResendConfirmationCodeCommand({
          ClientId: this.clientId,
          Username: email,
        })
      )
    );
  }

  public async confirmEmail(
    email: string,
    confirmationCode: string
  ): Promise<void> {
    await this.request(
      'confirmEmail',
      () =>
        this.client.send(
          new ConfirmSignUpCommand({
            ClientId: this.clientId,
            Username: email,
            ConfirmationCode: confirmationCode,
          })
        ),
      {
        mapError: (error) => this.mapConfirmCodeError(error),
        fallback: ServiceUnavailableException,
      }
    );
  }

  public async registerUser(
    email: string,
    password: string
  ): Promise<string> {
    const { UserSub } = await this.request(
      'registerUser',
      () =>
        this.client.send(
          new SignUpCommand({
            ClientId: this.clientId,
            Username: email,
            Password: password,
            UserAttributes: [
              {
                Name: 'email',
                Value: email,
              },
            ],
          })
        ),
      { fallback: ServiceUnavailableException }
    );

    return this.requireValue(UserSub, 'registerUser');
  }

  public async deleteUser(email: string): Promise<void> {
    await this.request(
      'deleteUser',
      () =>
        this.client.send(
          new AdminDeleteUserCommand({
            UserPoolId: this.userPoolId,
            Username: email,
          })
        ),
      { fallback: ServiceUnavailableException }
    );
  }

  /**
   * Runs a Cognito call, translating failures into domain exceptions:
   * `mapError` handles the expected per-command cases first; anything else is
   * logged and rethrown as the generic provider error (`fallback` type).
   */
  private async request<TOutput>(
    context: string,
    operation: () => Promise<TOutput>,
    {
      mapError,
      fallback = BadRequestException,
    }: CognitoRequestOptions = {}
  ): Promise<TOutput> {
    try {
      return await operation();
    } catch (error) {
      const mapped = mapError?.(error);

      if (mapped) {
        throw mapped;
      }

      this.logger.error(`${context} failed`, error as Error);

      throw new fallback(CommonErrorCode.AUTH_PROVIDER_EXCEPTION);
    }
  }

  /**
   * Cognito responds without tokens when it answers with a challenge (e.g.
   * NEW_PASSWORD_REQUIRED) — surface that as a provider error instead of
   * silently returning `undefined` credentials.
   */
  private requireValue(
    value: string | undefined,
    context: string
  ): string {
    if (!value) {
      this.logger.error(`${context} response is missing a value`);

      throw new BadRequestException(
        CommonErrorCode.AUTH_PROVIDER_EXCEPTION
      );
    }

    return value;
  }

  private mapConfirmCodeError(
    error: unknown
  ): HttpException | undefined {
    if (this.isCognitoError(error, CognitoCodeMismatch)) {
      return new BadRequestException(
        CommonErrorCode.CONFIRM_CODE_MISMATCH
      );
    }

    if (this.isCognitoError(error, CognitoCodeLimitExceeded)) {
      return new BadRequestException(
        CommonErrorCode.CONFIRM_CODE_LIMIT_EXCEEDED
      );
    }

    return undefined;
  }

  private isCognitoError(error: unknown, code: string): boolean {
    const providerError = error as {
      __type?: string;
      name?: string;
    };

    return (
      providerError.__type === code || providerError.name === code
    );
  }
}
