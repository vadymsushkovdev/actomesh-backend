# Actomesh Backend

NestJS backend service. Built with TypeORM (PostgreSQL), Valkey (Redis-compatible
cache + rate-limit storage), Swagger, `class-validator`, Helmet, and compression.

## Tech stack

- **Runtime:** Node.js 24, TypeScript (strict)
- **Framework:** NestJS 11 (Express platform)
- **Database:** PostgreSQL 18 via TypeORM
- **Cache / throttler storage:** Valkey 8 (Redis protocol) via `ioredis`
- **API docs:** Swagger (`@nestjs/swagger`)
- **Validation:** `class-validator` + `class-transformer` with a global `ValidationPipe`
- **Package manager:** pnpm

## Requirements

- Node.js 24+
- pnpm 10+
- Docker (for the local stack)

## Getting started

### Run the full stack in Docker

```bash
cp .env.docker .env.docker   # already provided; adjust secrets as needed
pnpm docker:start            # builds app + starts Postgres + Valkey
pnpm docker:down
```

### Run the app on the host

Start the dependencies in containers, then run the app locally:

```bash
docker compose --env-file=.env.docker -f docker-compose.yaml up -d am-postgres am-valkey
cp .env.example .env
pnpm install
pnpm start:dev
```

- API: `http://localhost:3000/v1`
- Swagger UI: `http://localhost:3000/swagger`
- Health check: `GET http://localhost:3000/v1/health-check`

## Database & migrations

In local (`NODE_ENV=local`) the schema is synchronized automatically. For
production-grade schema management use migrations:

```bash
pnpm migration:new       # prompts for a name, scaffolds a migration
pnpm migration:run       # applies pending migrations
pnpm migration:revert    # reverts the last migration
```

Re-export generated migration files from `src/database/migrations/index.ts` so the
runtime DataSource picks them up.

## Scripts

| Script | Description |
| --- | --- |
| `pnpm start:dev` | Run with watch mode |
| `pnpm build` | Compile to `dist/` |
| `pnpm lint` | ESLint (autofix) |
| `pnpm test` | Unit tests |
| `pnpm test:e2e` | End-to-end tests |

## Project layout

```
src/
  auth/           sign-up/in/out, forgot/confirm password (AWS Cognito backed)
  aws/            Cognito client service
  cache/          Valkey (ioredis) client module
  common/         consts, decorators, dtos, entities, enums, swagger response options
  custom-config/  typed wrapper around @nestjs/config (+ Cognito config)
  database/       TypeORM module, CLI datasource, migrations
  user/           user entity/repository/service (email, cognito_id, status)
  app.module.ts
  app.controller.ts
  main.ts
```
