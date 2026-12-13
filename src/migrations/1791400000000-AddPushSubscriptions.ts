import { MigrationInterface, QueryRunner } from "typeorm";

export class AddPushSubscriptions1791400000000 implements MigrationInterface {
    name = 'AddPushSubscriptions1791400000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "push_subscription" ("uuid" uuid NOT NULL DEFAULT uuid_generate_v4(), "endpoint" text NOT NULL, "p256dh" character varying NOT NULL, "auth" character varying NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "userUuid" uuid NOT NULL, CONSTRAINT "UQ_27ae9074fc39a09bc1aee263df5" UNIQUE ("endpoint"), CONSTRAINT "PK_8f3e86dc93e9be5d5e3ed817250" PRIMARY KEY ("uuid"))`);
        await queryRunner.query(`CREATE INDEX "IDX_65849ea80ad2452e5469e17337" ON "push_subscription" ("userUuid") `);
        await queryRunner.query(`ALTER TABLE "push_subscription" ADD CONSTRAINT "FK_65849ea80ad2452e5469e17337c" FOREIGN KEY ("userUuid") REFERENCES "user"("uuid") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "push_subscription" DROP CONSTRAINT "FK_65849ea80ad2452e5469e17337c"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_65849ea80ad2452e5469e17337"`);
        await queryRunner.query(`DROP TABLE "push_subscription"`);
    }
}
