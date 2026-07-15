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
import { CreateRenderBodyDto } from '@src/render/dtos/create-render-body.dto';
import { GetRendersQueryDto } from '@src/render/dtos/get-renders-query.dto';
import { RenderJobResponseDto } from '@src/render/dtos/render-job-response.dto';
import { RenderJobsPageResponseDto } from '@src/render/dtos/render-jobs-page-response.dto';
import { RenderService } from '@src/render/render.service';
import { User } from '@src/user/entities/user.entity';

@Controller('renders')
@ApiTags('Render')
@ApiTooManyRequestsResponse(tooManyRequestsSwaggerResponseOption)
export class RenderController {
  constructor(private readonly renderService: RenderService) {}

  @Post()
  @AccessToken()
  @ApiCreatedResponse({ type: RenderJobResponseDto })
  @ApiBadRequestResponse({ description: 'Bad Request' })
  @ApiNotFoundResponse({ description: 'Public file not found' })
  @ApiUnauthorizedResponse(
    accessTokenUnauthorizedSwaggerResponseOption
  )
  public async createRender(
    @CurrentUser() user: User,
    @Body() body: CreateRenderBodyDto
  ): Promise<RenderJobResponseDto> {
    return await this.renderService.createRender(user.id, body);
  }

  @Get()
  @AccessToken()
  @ApiOkResponse({ type: RenderJobsPageResponseDto })
  @ApiBadRequestResponse({ description: 'Bad Request' })
  @ApiUnauthorizedResponse(
    accessTokenUnauthorizedSwaggerResponseOption
  )
  public async getRenders(
    @CurrentUser() user: User,
    @Query() query: GetRendersQueryDto
  ): Promise<RenderJobsPageResponseDto> {
    return await this.renderService.getRenders(
      user.id,
      query.projectId,
      query.limit,
      query.offset
    );
  }

  @Get(':id')
  @AccessToken()
  @ApiOkResponse({ type: RenderJobResponseDto })
  @ApiNotFoundResponse({ description: 'Render not found' })
  @ApiUnauthorizedResponse(
    accessTokenUnauthorizedSwaggerResponseOption
  )
  public async getRenderById(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number
  ): Promise<RenderJobResponseDto> {
    return await this.renderService.getRenderById(user.id, id);
  }

  @Delete(':id')
  @AccessToken()
  @ApiOkResponse({ type: MessageDto })
  @ApiNotFoundResponse({ description: 'Render not found' })
  @ApiUnauthorizedResponse(
    accessTokenUnauthorizedSwaggerResponseOption
  )
  public async deleteRender(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number
  ): Promise<MessageDto> {
    return await this.renderService.deleteRender(user.id, id);
  }
}
