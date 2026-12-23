import { MigrationInterface, QueryRunner } from "typeorm";

export class AddShoppingItemPosition1791800000000 implements MigrationInterface {
    name = 'AddShoppingItemPosition1791800000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "shopping_item" ADD "position" integer`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "shopping_item" DROP COLUMN "position"`);
    }
}
