import { Body, Controller, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { AccessToken } from '@src/common/decorators/access-token.decorator';
import { CurrentUser } from '@src/common/decorators/current-user.decorator';
import { accessTokenUnauthorizedSwaggerResponseOption } from '@src/common/swagger-response-options/access-token-unauthorized.swagger-response-option';
import { tooManyRequestsSwaggerResponseOption } from '@src/common/swagger-response-options/too-many-requests.swagger-response-option';
import { CreateUploadUrlBodyDto } from '@src/public-file/dtos/create-upload-url-body.dto';
import { UploadUrlResponseDto } from '@src/public-file/dtos/upload-url-response.dto';
import { PublicFileService } from '@src/public-file/public-file.service';
import { User } from '@src/user/entities/user.entity';

@Controller('public-files')
@ApiTags('PublicFile')
@ApiTooManyRequestsResponse(tooManyRequestsSwaggerResponseOption)
export class PublicFileController {
  constructor(
    private readonly publicFileService: PublicFileService
  ) {}

  @Post('upload-url')
  @AccessToken()
  @ApiCreatedResponse({ type: UploadUrlResponseDto })
  @ApiBadRequestResponse({ description: 'Bad Request' })
  @ApiUnauthorizedResponse(
    accessTokenUnauthorizedSwaggerResponseOption
  )
  public async createUploadUrl(
    @CurrentUser() user: User,
    @Body() body: CreateUploadUrlBodyDto
  ): Promise<UploadUrlResponseDto> {
    return await this.publicFileService.createUploadUrl(
      user.id,
      body
    );
  }
}
