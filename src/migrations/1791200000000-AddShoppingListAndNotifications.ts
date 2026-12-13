import { MigrationInterface, QueryRunner } from "typeorm";

export class AddShoppingListAndNotifications1791200000000 implements MigrationInterface {
    name = 'AddShoppingListAndNotifications1791200000000'

    private readonly shoppingActions = [
        'shopping_item_added',
        'shopping_item_updated',
        'shopping_item_checked',
        'shopping_item_unchecked',
        'shopping_item_deleted',
        'shopping_list_cleared',
    ];

    public async up(queryRunner: QueryRunner): Promise<void> {
        for (const action of this.shoppingActions) {
            await queryRunner.query(`ALTER TYPE "public"."activity_action_enum" ADD VALUE IF NOT EXISTS '${action}'`);
        }

        await queryRunner.query(`CREATE TABLE "shopping_item" ("uuid" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, "quantity" integer NOT NULL DEFAULT '1', "notes" text, "checked" boolean NOT NULL DEFAULT false, "checked_at" TIMESTAMP, "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "houseUuid" uuid NOT NULL, "addedByUuid" uuid, "checkedByUuid" uuid, CONSTRAINT "PK_ec159c60faf5ad1c5f6bc1f0fc7" PRIMARY KEY ("uuid"))`);
        await queryRunner.query(`CREATE INDEX "IDX_e78ad013334134340c6ed18d04" ON "shopping_item" ("houseUuid", "checked") `);
        await queryRunner.query(`CREATE TABLE "notification" ("uuid" uuid NOT NULL DEFAULT uuid_generate_v4(), "read_at" TIMESTAMP, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "userUuid" uuid NOT NULL, "houseUuid" uuid NOT NULL, "activityUuid" uuid NOT NULL, CONSTRAINT "PK_b9fa421f94f7707ba109bf73b82" PRIMARY KEY ("uuid"))`);
        await queryRunner.query(`CREATE INDEX "IDX_5121186217ef2336a086c65f87" ON "notification" ("userUuid", "created_at") `);
        await queryRunner.query(`CREATE INDEX "IDX_e2de1705e5035296b366fde4d9" ON "notification" ("userUuid", "read_at") `);
        await queryRunner.query(`ALTER TABLE "shopping_item" ADD CONSTRAINT "FK_638e673bd9107acfe3b769b835e" FOREIGN KEY ("houseUuid") REFERENCES "house"("uuid") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "shopping_item" ADD CONSTRAINT "FK_a6574723acc219c7d9e891c0d69" FOREIGN KEY ("addedByUuid") REFERENCES "user"("uuid") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "shopping_item" ADD CONSTRAINT "FK_5537b28e2f7a971f20093a9fb3d" FOREIGN KEY ("checkedByUuid") REFERENCES "user"("uuid") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "notification" ADD CONSTRAINT "FK_51bfefbe8aebf4c0663956301bc" FOREIGN KEY ("userUuid") REFERENCES "user"("uuid") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "notification" ADD CONSTRAINT "FK_5d188efe4a725aa601fb06c1dcd" FOREIGN KEY ("houseUuid") REFERENCES "house"("uuid") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "notification" ADD CONSTRAINT "FK_dc8b876546fe4c2b5f6e208135d" FOREIGN KEY ("activityUuid") REFERENCES "activity"("uuid") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "notification" DROP CONSTRAINT "FK_dc8b876546fe4c2b5f6e208135d"`);
        await queryRunner.query(`ALTER TABLE "notification" DROP CONSTRAINT "FK_5d188efe4a725aa601fb06c1dcd"`);
        await queryRunner.query(`ALTER TABLE "notification" DROP CONSTRAINT "FK_51bfefbe8aebf4c0663956301bc"`);
        await queryRunner.query(`ALTER TABLE "shopping_item" DROP CONSTRAINT "FK_5537b28e2f7a971f20093a9fb3d"`);
        await queryRunner.query(`ALTER TABLE "shopping_item" DROP CONSTRAINT "FK_a6574723acc219c7d9e891c0d69"`);
        await queryRunner.query(`ALTER TABLE "shopping_item" DROP CONSTRAINT "FK_638e673bd9107acfe3b769b835e"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_e2de1705e5035296b366fde4d9"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_5121186217ef2336a086c65f87"`);
        await queryRunner.query(`DROP TABLE "notification"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_e78ad013334134340c6ed18d04"`);
        await queryRunner.query(`DROP TABLE "shopping_item"`);

        // Postgres cannot drop enum values: rebuild the type without the shopping actions.
        const list = this.shoppingActions.map((action) => `'${action}'`).join(', ');
        await queryRunner.query(`DELETE FROM "activity" WHERE "action" IN (${list})`);
        await queryRunner.query(`ALTER TYPE "public"."activity_action_enum" RENAME TO "activity_action_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."activity_action_enum" AS ENUM('house_created', 'house_updated', 'member_joined', 'member_left', 'member_removed', 'member_role_changed', 'expense_created', 'expense_updated', 'expense_deleted', 'settlement_created', 'settlement_deleted', 'recurring_created', 'recurring_updated', 'recurring_deleted')`);
        await queryRunner.query(`ALTER TABLE "activity" ALTER COLUMN "action" TYPE "public"."activity_action_enum" USING "action"::"text"::"public"."activity_action_enum"`);
        await queryRunner.query(`DROP TYPE "public"."activity_action_enum_old"`);
    }

}
