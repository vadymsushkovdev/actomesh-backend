import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateModelTable1783602300000
  implements MigrationInterface
{
  name = 'CreateModelTable1783602300000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Assumes "am_public_file" already exists (currently only created via
    // TypeORM `synchronize`; there is no migration for it yet).
    await queryRunner.query(
      `DO $$ BEGIN
        CREATE TYPE "am_model_type_enum" AS ENUM ('vrm', 'mixamo', 'ue_manny', 'riganything', 'generic');
      EXCEPTION WHEN duplicate_object THEN null;
      END $$;`
    );
    await queryRunner.query(
      `DO $$ BEGIN
        CREATE TYPE "am_model_validation_status_enum" AS ENUM ('valid', 'needs_engine_validation', 'rejected');
      EXCEPTION WHEN duplicate_object THEN null;
      END $$;`
    );
    await queryRunner.query(
      `CREATE TABLE IF NOT EXISTS "am_model" (
        "id" SERIAL PRIMARY KEY,
        "user_id" int4 NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "project_id" int4 NOT NULL REFERENCES "am_project"("id") ON DELETE CASCADE,
        "public_file_id" int4 NOT NULL REFERENCES "am_public_file"("id") ON DELETE CASCADE,
        "name" varchar(255) NOT NULL,
        "type" "am_model_type_enum" NOT NULL,
        "pinned" boolean NOT NULL DEFAULT false,
        "validation_status" "am_model_validation_status_enum",
        "rig_report" jsonb,
        "created_at" timestamp NOT NULL DEFAULT now(),
        "updated_at" timestamp NOT NULL DEFAULT now()
      )`
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "am_model_user_id_index" ON "am_model" ("user_id")`
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "am_model_project_id_index" ON "am_model" ("project_id")`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "am_model"`);
    await queryRunner.query(
      `DROP TYPE IF EXISTS "am_model_type_enum"`
    );
    await queryRunner.query(
      `DROP TYPE IF EXISTS "am_model_validation_status_enum"`
    );
  }
}
