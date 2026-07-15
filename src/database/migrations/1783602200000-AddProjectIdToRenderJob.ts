import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddProjectIdToRenderJob1783602200000
  implements MigrationInterface
{
  name = 'AddProjectIdToRenderJob1783602200000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Backfills existing rows into a per-user placeholder project so the
    // column can be made NOT NULL; only relevant for environments that
    // already had render jobs before projects existed.
    await queryRunner.query(
      `ALTER TABLE "am_render_job" ADD COLUMN IF NOT EXISTS "project_id" int4`
    );
    await queryRunner.query(
      `INSERT INTO "am_project" ("user_id", "name")
       SELECT DISTINCT "user_id", 'Untitled Project'
       FROM "am_render_job"
       WHERE "project_id" IS NULL`
    );
    await queryRunner.query(
      `UPDATE "am_render_job" rj
       SET "project_id" = p."id"
       FROM "am_project" p
       WHERE rj."project_id" IS NULL AND p."user_id" = rj."user_id"`
    );
    await queryRunner.query(
      `ALTER TABLE "am_render_job" ALTER COLUMN "project_id" SET NOT NULL`
    );
    await queryRunner.query(
      `ALTER TABLE "am_render_job" ADD CONSTRAINT "am_render_job_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "am_project"("id") ON DELETE CASCADE`
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "am_render_job_project_id_index" ON "am_render_job" ("project_id")`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "am_render_job" DROP CONSTRAINT IF EXISTS "am_render_job_project_id_fkey"`
    );
    await queryRunner.query(
      `ALTER TABLE "am_render_job" DROP COLUMN IF EXISTS "project_id"`
    );
  }
}
