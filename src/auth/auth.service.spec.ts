import { BadRequestException } from '@nestjs/common';

import { AuthService } from '@src/auth/auth.service';
import { ConfirmForgotPasswordRequestBodyDto } from '@src/auth/dtos/confirm-forgot-password-request-body.dto';
import { SignInBodyDto } from '@src/auth/dtos/sign-in-body.dto';
import { SignUpBodyDto } from '@src/auth/dtos/sign-up-body.dto';
import { AuthSuccessCode } from '@src/auth/enums/auth-success-code.enum';
import { CognitoService } from '@src/aws/cognito.service';
import { AuthErrorCode } from '@src/common/enums/auth-error-code.enum';
import { UserErrorCode } from '@src/common/enums/user-error-code.enum';
import { User } from '@src/user/entities/user.entity';
import { UserStatus } from '@src/user/enums/user-status.enum';
import { UserSuccessCode } from '@src/user/enums/user-success-code.enum';
import { UserService } from '@src/user/user.service';

type CognitoServiceMock = jest.Mocked<
  Pick<
    CognitoService,
    | 'confirmForgotPasswordRequest'
    | 'deleteUser'
    | 'registerUser'
    | 'resendConfirmationCode'
    | 'sendForgotPasswordRequest'
    | 'signIn'
  >
>;

type UserServiceMock = jest.Mocked<
  Pick<
    UserService,
    | 'createPendingUser'
    | 'findOptionalUserByEmail'
    | 'findUserByEmail'
    | 'mapUserToProfile'
  >
>;

const userEmail = 'user@example.com';
const password = 'Password12345!';
const confirmationCode = '123456';
const now = new Date('2026-01-01T00:00:00.000Z');

const createUser = (status: UserStatus): User =>
  Object.assign(new User(), {
    id: 1,
    email: userEmail,
    cognitoId: 'cognito-user-id',
    firstName: null,
    lastName: null,
    status,
    createdAt: now,
    updatedAt: now,
  });

const signUpBody: SignUpBodyDto = {
  email: userEmail,
  password,
  firstName: 'Ava',
  lastName: 'Stone',
};

const signInBody: SignInBodyDto = {
  email: userEmail,
  password,
};

const confirmForgotPasswordBody: ConfirmForgotPasswordRequestBodyDto =
  {
    email: userEmail,
    password,
    confirmationCode,
  };

const createCognitoServiceMock = (): CognitoServiceMock => ({
  confirmForgotPasswordRequest: jest.fn(),
  deleteUser: jest.fn(),
  registerUser: jest.fn(),
  resendConfirmationCode: jest.fn(),
  sendForgotPasswordRequest: jest.fn(),
  signIn: jest.fn(),
});

const createUserServiceMock = (): UserServiceMock => ({
  createPendingUser: jest.fn(),
  findOptionalUserByEmail: jest.fn(),
  findUserByEmail: jest.fn(),
  mapUserToProfile: jest.fn(),
});

const setup = () => {
  const cognitoService = createCognitoServiceMock();
  const userService = createUserServiceMock();
  const authService = new AuthService(
    cognitoService as unknown as CognitoService,
    userService as unknown as UserService
  );

  return { authService, cognitoService, userService };
};

describe(AuthService.name, () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('signUp', () => {
    it('registers the user in Cognito and creates a pending local user', async () => {
      const { authService, cognitoService, userService } = setup();
      const pendingUser = createUser(UserStatus.PENDING);

      userService.findOptionalUserByEmail.mockResolvedValue(null);
      cognitoService.registerUser.mockResolvedValue(
        pendingUser.cognitoId
      );
      userService.createPendingUser.mockResolvedValue(pendingUser);

      await expect(authService.signUp(signUpBody)).resolves.toEqual({
        message: UserSuccessCode.NEED_EMAIL_VERIFICATION,
      });
      expect(cognitoService.registerUser).toHaveBeenCalledWith(
        signUpBody.email,
        signUpBody.password
      );
      expect(userService.createPendingUser).toHaveBeenCalledWith(
        signUpBody,
        pendingUser.cognitoId
      );
    });

    it('deletes the Cognito user when local pending user creation fails', async () => {
      const { authService, cognitoService, userService } = setup();
      const error = new BadRequestException(
        UserErrorCode.ALREADY_EXISTS
      );

      userService.findOptionalUserByEmail.mockResolvedValue(null);
      cognitoService.registerUser.mockResolvedValue(
        'cognito-user-id'
      );
      userService.createPendingUser.mockRejectedValue(error);

      await expect(authService.signUp(signUpBody)).rejects.toBe(
        error
      );
      expect(cognitoService.deleteUser).toHaveBeenCalledWith(
        signUpBody.email
      );
    });
  });

  describe('signIn', () => {
    it('resends the confirmation code for a pending user', async () => {
      const { authService, cognitoService, userService } = setup();

      userService.findOptionalUserByEmail.mockResolvedValue(
        createUser(UserStatus.PENDING)
      );

      await expect(authService.signIn(signInBody)).rejects.toThrow(
        new BadRequestException(UserErrorCode.EMAIL_NOT_CONFIRMED)
      );
      expect(
        cognitoService.resendConfirmationCode
      ).toHaveBeenCalledWith(userEmail);
      expect(cognitoService.signIn).not.toHaveBeenCalled();
    });

    it('returns Cognito tokens and the local profile for an active user', async () => {
      const { authService, cognitoService, userService } = setup();
      const activeUser = createUser(UserStatus.ACTIVE);
      const profile = {
        id: activeUser.id,
        email: activeUser.email,
        firstName: activeUser.firstName,
        lastName: activeUser.lastName,
        status: activeUser.status,
        createdAt: activeUser.createdAt,
        updatedAt: activeUser.updatedAt,
      };
      const tokens = {
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
      };

      userService.findOptionalUserByEmail.mockResolvedValue(
        activeUser
      );
      cognitoService.signIn.mockResolvedValue(tokens);
      userService.mapUserToProfile.mockReturnValue(profile);

      await expect(authService.signIn(signInBody)).resolves.toEqual({
        ...tokens,
        user: profile,
      });
      expect(cognitoService.signIn).toHaveBeenCalledWith(
        signInBody.email,
        signInBody.password
      );
    });

    it('rejects an unknown user before calling Cognito', async () => {
      const { authService, cognitoService, userService } = setup();

      userService.findOptionalUserByEmail.mockResolvedValue(null);

      await expect(authService.signIn(signInBody)).rejects.toThrow(
        new BadRequestException(
          AuthErrorCode.INCORRECT_LOGIN_OR_PASSWORD
        )
      );
      expect(cognitoService.signIn).not.toHaveBeenCalled();
    });
  });

  describe('signOut', () => {
    it('revokes the refresh token and returns a signed-out message', async () => {
      const { authService, cognitoService } = setup();
      const cognitoServiceWithRevoke =
        cognitoService as unknown as jest.Mocked<
          Pick<CognitoService, 'revokeToken'>
        >;
      cognitoServiceWithRevoke.revokeToken = jest.fn();

      await expect(
        authService.signOut('refresh-token')
      ).resolves.toEqual({
        message: AuthSuccessCode.SIGNED_OUT,
      });
      expect(
        cognitoServiceWithRevoke.revokeToken
      ).toHaveBeenCalledWith('refresh-token');
    });
  });

  describe('forgotPassword', () => {
    it('sends a Cognito forgot-password request for the local user email', async () => {
      const { authService, cognitoService, userService } = setup();

      userService.findOptionalUserByEmail.mockResolvedValue(
        createUser(UserStatus.ACTIVE)
      );

      await expect(
        authService.sendForgotPasswordRequest(userEmail)
      ).resolves.toEqual({
        message: AuthSuccessCode.FORGOT_PASSWORD_CODE_SENT,
      });
      expect(
        cognitoService.sendForgotPasswordRequest
      ).toHaveBeenCalledWith(userEmail);
    });

    it('answers with success for an unknown email without calling Cognito', async () => {
      const { authService, cognitoService, userService } = setup();

      userService.findOptionalUserByEmail.mockResolvedValue(null);

      await expect(
        authService.sendForgotPasswordRequest(userEmail)
      ).resolves.toEqual({
        message: AuthSuccessCode.FORGOT_PASSWORD_CODE_SENT,
      });
      expect(
        cognitoService.sendForgotPasswordRequest
      ).not.toHaveBeenCalled();
    });

    it('resends the forgot-password code for the local user email', async () => {
      const { authService, cognitoService, userService } = setup();

      userService.findOptionalUserByEmail.mockResolvedValue(
        createUser(UserStatus.ACTIVE)
      );

      await expect(
        authService.resendForgotPasswordCode(userEmail)
      ).resolves.toEqual({
        message: AuthSuccessCode.CODE_RESENT,
      });
      expect(
        cognitoService.sendForgotPasswordRequest
      ).toHaveBeenCalledWith(userEmail);
    });

    it('confirms the password reset against Cognito for the local user email', async () => {
      const { authService, cognitoService, userService } = setup();

      userService.findOptionalUserByEmail.mockResolvedValue(
        createUser(UserStatus.ACTIVE)
      );

      await expect(
        authService.confirmForgotPasswordRequest(
          confirmForgotPasswordBody
        )
      ).resolves.toEqual({
        message: AuthSuccessCode.PASSWORD_CHANGED,
      });
      expect(
        cognitoService.confirmForgotPasswordRequest
      ).toHaveBeenCalledWith(userEmail, password, confirmationCode);
    });

    it('rejects a reset confirmation for an unknown email like a wrong code', async () => {
      const { authService, cognitoService, userService } = setup();

      userService.findOptionalUserByEmail.mockResolvedValue(null);

      await expect(
        authService.confirmForgotPasswordRequest(
          confirmForgotPasswordBody
        )
      ).rejects.toThrow(BadRequestException);
      expect(
        cognitoService.confirmForgotPasswordRequest
      ).not.toHaveBeenCalled();
    });
  });
});
