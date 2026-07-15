import {
  ClassSerializerInterceptor,
  Logger,
  ValidationPipe,
} from '@nestjs/common';
import { NestFactory, Reflector } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import compression from 'compression';
import { json, urlencoded } from 'express';
import helmet from 'helmet';

import { defaultHelmetConfig } from '@src/common/consts/default-helmet-config.const';
import { globalValidationPipeConfig } from '@src/common/consts/global-validation-pipe-config.const';
import { helmetHstsProductionConfig } from '@src/common/consts/helmet-hsts-production-config.const';
import { swaggerConfig } from '@src/common/consts/swagger-config.const';
import { versionConfig } from '@src/common/consts/version-config.const';
import { NodeEnv } from '@src/common/enums/node-env.enum';
import { parseBoolean } from '@src/common/helpers/parse-boolean.helper';
import { parsePositiveInt } from '@src/common/helpers/parse-positive-int.helper';
import { CustomConfigService } from '@src/custom-config/custom-config.service';
import { AppModule } from './app.module';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app =
    await NestFactory.create<NestExpressApplication>(AppModule);
  const configService = app.get(CustomConfigService);
  const nodeEnv = configService.get<NodeEnv>('NODE_ENV');
  const port = configService.get<number>('APP_PORT');
  const keepAliveTimeoutMs = parsePositiveInt(
    configService.getOptional<string>('APP_KEEP_ALIVE_TIMEOUT_MS'),
    65_000
  );
  const requestTimeoutMs = parsePositiveInt(
    configService.getOptional<string>('APP_REQUEST_TIMEOUT_MS'),
    15_000
  );
  const headersTimeoutMs = parsePositiveInt(
    configService.getOptional<string>('APP_HEADERS_TIMEOUT_MS'),
    requestTimeoutMs + 1_000
  );
  const isProd = nodeEnv === NodeEnv.PRODUCTION;

  if (isProd) {
    app.set('trust proxy', 1);
  }

  app.enableVersioning(versionConfig);
  app.useGlobalPipes(new ValidationPipe(globalValidationPipeConfig));
  app.useGlobalInterceptors(
    new ClassSerializerInterceptor(app.get(Reflector))
  );
  app.use(
    helmet({
      hsts: isProd ? helmetHstsProductionConfig : false,
      ...defaultHelmetConfig,
    })
  );
  app.use(json({ limit: '1mb' }));
  app.use(urlencoded({ extended: true, limit: '1mb' }));
  app.use(compression());
  app.enableShutdownHooks();

  const swaggerEnabled = parseBoolean(
    configService.getOptional<unknown>('SWAGGER_ENABLED')
  );

  if (swaggerEnabled) {
    const config = new DocumentBuilder()
      .setTitle(swaggerConfig.title)
      .setDescription(swaggerConfig.description)
      .setVersion(swaggerConfig.version)
      .addBearerAuth(...swaggerConfig.tokens.accessToken)
      .addBearerAuth(...swaggerConfig.tokens.refreshToken)
      .build();
    const document = SwaggerModule.createDocument(app, config);

    SwaggerModule.setup(swaggerConfig.path, app, document);
  }

  await app.listen(port);

  const server = app.getHttpServer() as {
    keepAliveTimeout: number;
    headersTimeout: number;
    requestTimeout: number;
    timeout: number;
  };

  server.keepAliveTimeout = keepAliveTimeoutMs;
  server.headersTimeout = Math.max(
    headersTimeoutMs,
    keepAliveTimeoutMs + 1_000
  );
  server.requestTimeout = requestTimeoutMs;
  server.timeout = requestTimeoutMs;

  logger.log(`Server up on port ${port} (${nodeEnv})`);
}

void bootstrap();
