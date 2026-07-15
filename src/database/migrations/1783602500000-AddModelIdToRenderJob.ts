import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddModelIdToRenderJob1783602500000
  implements MigrationInterface
{
  name = 'AddModelIdToRenderJob1783602500000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "am_render_job" ADD COLUMN IF NOT EXISTS "model_id" int4 REFERENCES "am_model"("id") ON DELETE SET NULL`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "am_render_job" DROP COLUMN IF EXISTS "model_id"`
    );
  }
}
