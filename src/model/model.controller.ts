import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { AccessToken } from '@src/common/decorators/access-token.decorator';
import { CurrentUser } from '@src/common/decorators/current-user.decorator';
import { MessageDto } from '@src/common/dtos/message.dto';
import { accessTokenUnauthorizedSwaggerResponseOption } from '@src/common/swagger-response-options/access-token-unauthorized.swagger-response-option';
import { tooManyRequestsSwaggerResponseOption } from '@src/common/swagger-response-options/too-many-requests.swagger-response-option';
import { ConfirmModelBodyDto } from '@src/model/dtos/confirm-model-body.dto';
import { ConfirmModelResponseDto } from '@src/model/dtos/confirm-model-response.dto';
import { CreateModelBodyDto } from '@src/model/dtos/create-model-body.dto';
import { CreateModelResponseDto } from '@src/model/dtos/create-model-response.dto';
import { GetModelsQueryDto } from '@src/model/dtos/get-models-query.dto';
import { ModelsPageResponseDto } from '@src/model/dtos/models-page-response.dto';
import { ModelService } from '@src/model/model.service';
import { User } from '@src/user/entities/user.entity';

@Controller('models')
@ApiTags('Model')
@ApiTooManyRequestsResponse(tooManyRequestsSwaggerResponseOption)
export class ModelController {
  constructor(private readonly modelService: ModelService) {}

  @Post()
  @AccessToken()
  @ApiCreatedResponse({ type: CreateModelResponseDto })
  @ApiBadRequestResponse({ description: 'Bad Request' })
  @ApiNotFoundResponse({ description: 'Project not found' })
  @ApiUnauthorizedResponse(
    accessTokenUnauthorizedSwaggerResponseOption
  )
  public async createModel(
    @CurrentUser() user: User,
    @Body() body: CreateModelBodyDto
  ): Promise<CreateModelResponseDto> {
    return await this.modelService.createModel(user.id, body);
  }

  @Get()
  @AccessToken()
  @ApiOkResponse({ type: ModelsPageResponseDto })
  @ApiBadRequestResponse({ description: 'Bad Request' })
  @ApiNotFoundResponse({ description: 'Project not found' })
  @ApiUnauthorizedResponse(
    accessTokenUnauthorizedSwaggerResponseOption
  )
  public async getModels(
    @CurrentUser() user: User,
    @Query() query: GetModelsQueryDto
  ): Promise<ModelsPageResponseDto> {
    return await this.modelService.getModels(
      user.id,
      query.projectId,
      query.limit,
      query.offset
    );
  }

  @Post(':id/confirm')
  @AccessToken()
  @ApiOkResponse({ type: ConfirmModelResponseDto })
  @ApiNotFoundResponse({ description: 'Model not found' })
  @ApiUnauthorizedResponse(
    accessTokenUnauthorizedSwaggerResponseOption
  )
  public async confirmModel(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: ConfirmModelBodyDto
  ): Promise<ConfirmModelResponseDto> {
    return await this.modelService.confirmModel(user.id, id, body);
  }

  @Delete(':id')
  @AccessToken()
  @ApiOkResponse({ type: MessageDto })
  @ApiNotFoundResponse({ description: 'Model not found' })
  @ApiUnauthorizedResponse(
    accessTokenUnauthorizedSwaggerResponseOption
  )
  public async deleteModel(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number
  ): Promise<MessageDto> {
    return await this.modelService.deleteModel(user.id, id);
  }
}
