import { MigrationInterface, QueryRunner } from "typeorm";

export class AddShoppingItemsCheckedAction1791500000000 implements MigrationInterface {
    name = 'AddShoppingItemsCheckedAction1791500000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TYPE "public"."activity_action_enum" ADD VALUE IF NOT EXISTS 'shopping_items_checked'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Postgres cannot drop a single enum value: remove the rows that use it, then rebuild the type without it.
        await queryRunner.query(`DELETE FROM "activity" WHERE "action" = 'shopping_items_checked'`);
        await queryRunner.query(`ALTER TYPE "public"."activity_action_enum" RENAME TO "activity_action_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."activity_action_enum" AS ENUM('house_created', 'house_updated', 'member_joined', 'member_left', 'member_removed', 'member_role_changed', 'expense_created', 'expense_updated', 'expense_deleted', 'settlement_created', 'settlement_deleted', 'recurring_created', 'recurring_updated', 'recurring_deleted', 'shopping_item_added', 'shopping_item_updated', 'shopping_item_checked', 'shopping_item_unchecked', 'shopping_item_deleted', 'shopping_list_cleared', 'recipe_added', 'recipe_updated', 'recipe_deleted', 'recipe_cooked', 'recipe_listed')`);
        await queryRunner.query(`ALTER TABLE "activity" ALTER COLUMN "action" TYPE "public"."activity_action_enum" USING "action"::"text"::"public"."activity_action_enum"`);
        await queryRunner.query(`DROP TYPE "public"."activity_action_enum_old"`);
    }
}
