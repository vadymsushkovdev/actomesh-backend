import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateProjectTable1783602100000
  implements MigrationInterface
{
  name = 'CreateProjectTable1783602100000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Assumes "am_public_file" already exists (currently only created via
    // TypeORM `synchronize`; there is no migration for it yet).
    await queryRunner.query(
      `CREATE TABLE IF NOT EXISTS "am_project" (
        "id" SERIAL PRIMARY KEY,
        "user_id" int4 NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "name" varchar(255) NOT NULL,
        "preview_image_public_file_id" int4 REFERENCES "am_public_file"("id") ON DELETE SET NULL,
        "created_at" timestamp NOT NULL DEFAULT now(),
        "updated_at" timestamp NOT NULL DEFAULT now()
      )`
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "am_project_user_id_index" ON "am_project" ("user_id")`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "am_project"`);
  }
}
