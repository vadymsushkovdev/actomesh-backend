import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { isNil } from 'lodash';

import { MessageDto } from '@src/common/dtos/message.dto';
import { AuthErrorCode } from '@src/common/enums/auth-error-code.enum';
import { UserErrorCode } from '@src/common/enums/user-error-code.enum';
import { postgresErrorCode } from '@src/database/consts/postgres-error-code.const';
import { CreateUserBodyDto } from '@src/user/dtos/create-user-body.dto';
import { UserProfileResponseDto } from '@src/user/dtos/user-profile-response.dto';
import { User } from '@src/user/entities/user.entity';
import { UserStatus } from '@src/user/enums/user-status.enum';
import { UserSuccessCode } from '@src/user/enums/user-success-code.enum';
import { UserRepository } from '@src/user/repositories/user.repository';

@Injectable()
export class UserService {
  constructor(private readonly userRepository: UserRepository) {}

  public async createPendingUser(
    {
      email,
      firstName,
      lastName,
    }: Pick<CreateUserBodyDto, 'email' | 'firstName' | 'lastName'>,
    cognitoId: string
  ): Promise<User> {
    const user = this.userRepository.create({
      email,
      cognitoId,
      firstName: firstName ?? null,
      lastName: lastName ?? null,
      status: UserStatus.PENDING,
    });

    try {
      return await this.userRepository.save(user);
    } catch (error) {
      if (this.isUniqueConstraintViolation(error)) {
        throw new BadRequestException(UserErrorCode.ALREADY_EXISTS);
      }

      throw error;
    }
  }

  public async activateUser(email: string): Promise<MessageDto> {
    const user = await this.findUserByEmail(email);

    if (user.status !== UserStatus.PENDING) {
      throw new BadRequestException(
        UserErrorCode.NOT_PENDING_CONFIRMATION
      );
    }

    await this.userRepository.update(
      { id: user.id },
      { status: UserStatus.ACTIVE }
    );

    return { message: UserSuccessCode.ACTIVATED };
  }

  public async findUserByEmail(
    email: string,
    select?: Parameters<UserRepository['findUserByEmail']>[1]
  ): Promise<User> {
    const user = await this.userRepository.findUserByEmail(
      email,
      select
    );

    if (isNil(user)) {
      throw new NotFoundException(UserErrorCode.NOT_FOUND);
    }

    return user;
  }

  public async findOptionalUserByEmail(
    email: string,
    select?: Parameters<UserRepository['findUserByEmail']>[1]
  ): Promise<User | null> {
    return await this.userRepository.findUserByEmail(email, select);
  }

  public async findAuthUserByCognitoId(
    cognitoId: string
  ): Promise<User> {
    const user =
      await this.userRepository.findAuthUserByCognitoId(cognitoId);

    if (isNil(user)) {
      throw new UnauthorizedException(AuthErrorCode.UNAUTHORIZED);
    }

    return user;
  }

  public mapUserToProfile(user: User): UserProfileResponseDto {
    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      status: user.status,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  private isUniqueConstraintViolation(error: unknown): boolean {
    const dbError = error as {
      code?: string;
      driverError?: { code?: string };
    };

    return (
      dbError.code === postgresErrorCode.uniqueViolation ||
      dbError.driverError?.code === postgresErrorCode.uniqueViolation
    );
  }
}
