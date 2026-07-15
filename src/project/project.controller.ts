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
import { CreateProjectBodyDto } from '@src/project/dtos/create-project-body.dto';
import { GetProjectsQueryDto } from '@src/project/dtos/get-projects-query.dto';
import { ProjectResponseDto } from '@src/project/dtos/project-response.dto';
import { ProjectsPageResponseDto } from '@src/project/dtos/projects-page-response.dto';
import { ProjectService } from '@src/project/project.service';
import { User } from '@src/user/entities/user.entity';

@Controller('projects')
@ApiTags('Project')
@ApiTooManyRequestsResponse(tooManyRequestsSwaggerResponseOption)
export class ProjectController {
  constructor(private readonly projectService: ProjectService) {}

  @Post()
  @AccessToken()
  @ApiCreatedResponse({ type: ProjectResponseDto })
  @ApiBadRequestResponse({ description: 'Bad Request' })
  @ApiUnauthorizedResponse(
    accessTokenUnauthorizedSwaggerResponseOption
  )
  public async createProject(
    @CurrentUser() user: User,
    @Body() body: CreateProjectBodyDto
  ): Promise<ProjectResponseDto> {
    return await this.projectService.createProject(user.id, body);
  }

  @Get()
  @AccessToken()
  @ApiOkResponse({ type: ProjectsPageResponseDto })
  @ApiBadRequestResponse({ description: 'Bad Request' })
  @ApiUnauthorizedResponse(
    accessTokenUnauthorizedSwaggerResponseOption
  )
  public async getProjects(
    @CurrentUser() user: User,
    @Query() query: GetProjectsQueryDto
  ): Promise<ProjectsPageResponseDto> {
    return await this.projectService.getProjects(
      user.id,
      query.limit,
      query.offset,
      query.orderBy,
      query.order
    );
  }

  @Get(':id')
  @AccessToken()
  @ApiOkResponse({ type: ProjectResponseDto })
  @ApiNotFoundResponse({ description: 'Project not found' })
  @ApiUnauthorizedResponse(
    accessTokenUnauthorizedSwaggerResponseOption
  )
  public async getProjectById(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number
  ): Promise<ProjectResponseDto> {
    return await this.projectService.getProjectById(user.id, id);
  }

  @Delete(':id')
  @AccessToken()
  @ApiOkResponse({ type: MessageDto })
  @ApiNotFoundResponse({ description: 'Project not found' })
  @ApiUnauthorizedResponse(
    accessTokenUnauthorizedSwaggerResponseOption
  )
  public async deleteProject(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number
  ): Promise<MessageDto> {
    return await this.projectService.deleteProject(user.id, id);
  }
}
