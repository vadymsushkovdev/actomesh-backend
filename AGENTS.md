# AGENTS.md

Guidance for agents working in **actomesh-backend**, a NestJS 11 (Express) service.

## Stack

- **Runtime:** Node.js 24, TypeScript (strict), pnpm 10.
- **Framework:** NestJS 11 — URI versioning, default `v1` (routes live under `/v1/...`).
- **Database:** PostgreSQL 18 via TypeORM. In `NODE_ENV=local` the schema is
  `synchronize`d on boot; production uses migrations (`synchronize: false`).
- **Cache / rate-limit storage:** Valkey 8 (Redis protocol) via `ioredis`.
- **Auth:** AWS Cognito is the identity provider (passwords, tokens, confirmation
  codes all live in Cognito). The local `users` table only mirrors identity:
  `email`, `cognito_id`, `first_name`, `last_name`, `status` (PENDING/ACTIVE).
- **API docs:** Swagger at `/swagger` (when `SWAGGER_ENABLED=true`).
- **Validation:** global `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`, `transform`).
- **Hardening:** Helmet, compression, request/keep-alive timeouts, global `ThrottlerGuard`.

## Module map (`src/`)

- `main.ts` — bootstrap: pipes, interceptors, helmet, swagger, server timeouts.
- `app.module.ts` / `app.controller.ts` — root wiring + `GET /v1/health-check`.
- `custom-config/` — `CustomConfigService` (typed `get`/`getOptional`, `get` throws on
  missing) and `CognitoConfigService`. Both are exported from `CustomConfigModule`.
- `cache/` — global Valkey (`ioredis`) client under the `valkeyToken`; closes on shutdown.
- `database/` — `TypeOrmModule.forRootAsync` (`autoLoadEntities`), the shared
  `build-postgres-options` helper, a standalone CLI `datasource.ts`, and `migrations/`.
- `aws/` — `CognitoService` and `S3Service` wrap the AWS SDK; error-name consts in
  `aws/consts/`. `S3Service` issues presigned PUT/GET URLs against real AWS S3.
- `auth/` — sign-up / sign-up-confirm / sign-in / sign-out / forgot-password /
  forgot-password-resend / forgot-password-confirm / access-token-refresh.
  `cognito-jwt.strategy.ts`
  (`passport-jwt` + `jwks-rsa`, registered as `'cognitoJwtStrategy'`) validates access
  tokens against the Cognito JWKS; `cognito-jwt.guard.ts` + the `@AccessToken()`
  decorator protect routes.
- `user/` — `User` entity, `UserRepository`, `UserService`. No public controller; the
  service is consumed by `auth`.
- `public-file/` — `POST /v1/public-files/upload-url` returns a presigned PUT URL for an
  mp4 (≤20 MB) plus the `fileId` to render. `am_public_file` table.
- `render/` — `POST /v1/renders` takes `{ fileId, duration, fpsRate }`, verifies the file
  belongs to the user, and creates a `am_render_job` with status `QUEUED`. Duration enum
  5/10/15s, fps enum 8/24/60, status enum QUEUED (default) / PROCESSING / ACTIVE.
  (No worker yet — jobs persist as QUEUED.)
- `common/` — shared `consts/`, `decorators/` (`@Trimmed`, `@AccessToken`, `@CurrentUser`,
  `@RefreshToken`), `dtos/` (`MessageDto`), `entities/` (timestamp base entities),
  `enums/` (error codes), `swagger-response-options/`.

## Conventions

- **One feature per module folder**, split into `entities/ dtos/ enums/ repositories/`
  (+ `consts/ types/ guards/ strategies/ decorators/` as needed).
- **Custom repositories** extend `Repository<Entity>` and take a `DataSource` in the
  constructor; they are provided via a factory injecting `getDataSourceToken()`
  alongside `TypeOrmModule.forFeature([Entity])` (see `src/user/user.module.ts`).
- **Controllers stay thin**; business logic lives in services. Controllers carry the
  Swagger decorators (`@ApiTags`, `@ApiOkResponse`, etc.).
- **DTOs** carry `class-validator` decorators and `@ApiProperty`. Compose with
  `PickType` / `IntersectionType` from `@nestjs/swagger`. `@Trimmed()` normalizes strings.
- **Error/success messages are enum codes** (`<feature>.error.<...>` /
  `<feature>.success.<...>`), never free text. Add to the matching `*-error-code.enum.ts`.
- **Config:** read env only through `CustomConfigService`; keep fixed values in
  `*.const.ts`. Entity tables are prefixed `am_`; migrations table is `am_migrations`.
- **Style:** explicit member accessibility (`public`/`private`), prefer `const` over
  `let`, early returns over deep nesting, `map`/`filter`/`reduce` over manual loops.
  Imports are grouped/sorted by `simple-import-sort`. Prettier `printWidth` is 70.
  `@src/*` is the path alias for `src/*`.

## Workflows

- Use `pnpm` for everything.
- **Full stack in Docker:** `pnpm docker:start` / `pnpm docker:down` (uses `.env.docker`,
  brings up `am-postgres`, `am-valkey`, `am-backend`).
- **App on host:** start deps with
  `docker compose --env-file=.env.docker -f docker-compose.yaml up -d am-postgres am-valkey`,
  then `cp .env.example .env` and `pnpm start:dev`.
- **Migrations:** `pnpm migration:new` / `pnpm migration:run` / `pnpm migration:revert`.
  Re-export generated files from `src/database/migrations/index.ts`.
- **Before finishing any change, run:** `pnpm exec tsc --noEmit`, `pnpm test`, `pnpm lint`.

## Gotchas (learned the hard way)

- **Runtime imports must be direct dependencies.** pnpm's non-hoisted `node_modules`
  hides transitive packages at runtime, so anything `import`ed at runtime (e.g.
  `express` for `json`/`urlencoded` in `main.ts`) must be listed in `dependencies`.
  `tsc`/`jest` will NOT catch this because they don't boot the HTTP layer.
- **Cognito env vars: unset, not empty.** `CognitoConfigService` uses `??`, which only
  skips `undefined` — an empty `AWS_COGNITO_REGION=` shadows the `AWS_REGION` fallback
  and the SDK throws "Region is missing". Leave optional Cognito vars out entirely.
- **Required Cognito env:** `AWS_COGNITO_USER_POOL_ID`, `AWS_COGNITO_USER_CLIENT_ID`,
  `AWS_REGION` (region is otherwise derived from the pool-id prefix).
- **Docker anon `node_modules` volume is sticky.** After changing dependencies, rebuild
  with `docker compose ... up -d --build --renew-anon-volumes am-backend`, or the old
  `node_modules` shadows the rebuilt image.
- **`synchronize` does not drop orphan tables.** Removing an entity leaves its table
  behind in local; drop it manually if needed.
- **S3 presigned PUT + AWS SDK v3 checksums.** The SDK defaults to
  `requestChecksumCalculation: WHEN_SUPPORTED`, which bakes an `x-amz-checksum-*`
  header into the signature — a plain client PUT (browser/curl) that omits it gets
  HTTP 400. `S3Service` sets `WHEN_REQUIRED` to avoid this; keep it that way.
- **S3 talks to real AWS everywhere, including local dev.** The bucket
  (`actomesh-backend-files-194396517250`) and the `actomesh-backend-app` IAM user
  (least-privilege: `s3:GetObject`/`s3:PutObject` on that bucket, plus the specific
  Cognito auth actions this service calls) already exist; `.env.docker` has real
  credentials. There is no LocalStack/MinIO fallback.
