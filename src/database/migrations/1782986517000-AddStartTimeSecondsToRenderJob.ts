import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddStartTimeSecondsToRenderJob1782986517000
  implements MigrationInterface
{
  name = 'AddStartTimeSecondsToRenderJob1782986517000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // IF NOT EXISTS guards against dev environments where `synchronize: true`
    // has already applied this column ahead of the migration running.
    await queryRunner.query(
      `ALTER TABLE "am_render_job" ADD COLUMN IF NOT EXISTS "start_time_seconds" real NOT NULL DEFAULT 0`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "am_render_job" DROP COLUMN IF EXISTS "start_time_seconds"`
    );
  }
}
