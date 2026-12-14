import { MigrationInterface, QueryRunner } from "typeorm";

export class AddGuests1791600000000 implements MigrationInterface {
    name = 'AddGuests1791600000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "user" ADD "is_guest" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "user" ADD "guestHouseUuid" uuid`);
        await queryRunner.query(`CREATE INDEX "IDX_dcc701bb75978c5a9716608da4" ON "user" ("guestHouseUuid") `);
        await queryRunner.query(`ALTER TABLE "user" ADD CONSTRAINT "FK_dcc701bb75978c5a9716608da4e" FOREIGN KEY ("guestHouseUuid") REFERENCES "house"("uuid") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "user" DROP CONSTRAINT "FK_dcc701bb75978c5a9716608da4e"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_dcc701bb75978c5a9716608da4"`);
        await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "guestHouseUuid"`);
        await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "is_guest"`);
    }
}
