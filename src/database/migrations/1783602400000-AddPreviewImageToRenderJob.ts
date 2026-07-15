import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddPreviewImageToRenderJob1783602400000
  implements MigrationInterface
{
  name = 'AddPreviewImageToRenderJob1783602400000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Assumes "am_public_file" already exists (currently only created via
    // TypeORM `synchronize`; there is no migration for it yet — same
    // pre-existing gap as CreateProjectTable1783602100000).
    await queryRunner.query(
      `ALTER TABLE "am_render_job" ADD COLUMN IF NOT EXISTS "preview_image_public_file_id" int4 REFERENCES "am_public_file"("id") ON DELETE SET NULL`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "am_render_job" DROP COLUMN IF EXISTS "preview_image_public_file_id"`
    );
  }
}
