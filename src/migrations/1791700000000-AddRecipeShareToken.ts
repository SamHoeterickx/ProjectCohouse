import { MigrationInterface, QueryRunner } from "typeorm";

export class AddRecipeShareToken1791700000000 implements MigrationInterface {
    name = 'AddRecipeShareToken1791700000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "recipe" ADD "share_token" character varying(64)`);
        await queryRunner.query(`ALTER TABLE "recipe" ADD CONSTRAINT "UQ_9ba2c1f51b8888b27441ba00923" UNIQUE ("share_token")`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "recipe" DROP CONSTRAINT "UQ_9ba2c1f51b8888b27441ba00923"`);
        await queryRunner.query(`ALTER TABLE "recipe" DROP COLUMN "share_token"`);
    }
}
