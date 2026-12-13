import { MigrationInterface, QueryRunner } from "typeorm";

export class AddRecipes1791300000000 implements MigrationInterface {
    name = 'AddRecipes1791300000000'

    private readonly recipeActions = [
        'recipe_added',
        'recipe_updated',
        'recipe_deleted',
        'recipe_cooked',
        'recipe_listed',
    ];

    public async up(queryRunner: QueryRunner): Promise<void> {
        for (const action of this.recipeActions) {
            await queryRunner.query(`ALTER TYPE "public"."activity_action_enum" ADD VALUE IF NOT EXISTS '${action}'`);
        }

        await queryRunner.query(`CREATE TABLE "recipe" ("uuid" uuid NOT NULL DEFAULT uuid_generate_v4(), "title" character varying NOT NULL, "ingredients" jsonb NOT NULL DEFAULT '[]', "instructions" text, "source_url" character varying(500), "servings" integer, "prep_minutes" integer, "tags" jsonb NOT NULL DEFAULT '[]', "favorite" boolean NOT NULL DEFAULT false, "last_cooked_at" date, "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "houseUuid" uuid NOT NULL, "addedByUuid" uuid, CONSTRAINT "PK_550393ff21c21af9084c2e82d60" PRIMARY KEY ("uuid"))`);
        await queryRunner.query(`CREATE INDEX "IDX_ae278846eca3fd21fc7bd32994" ON "recipe" ("houseUuid", "created_at") `);
        await queryRunner.query(`ALTER TABLE "recipe" ADD CONSTRAINT "FK_2d5edccf9ca6d92523b13b226a8" FOREIGN KEY ("houseUuid") REFERENCES "house"("uuid") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "recipe" ADD CONSTRAINT "FK_56daedb0a5bea40b205550d2271" FOREIGN KEY ("addedByUuid") REFERENCES "user"("uuid") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "recipe" DROP CONSTRAINT "FK_56daedb0a5bea40b205550d2271"`);
        await queryRunner.query(`ALTER TABLE "recipe" DROP CONSTRAINT "FK_2d5edccf9ca6d92523b13b226a8"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_ae278846eca3fd21fc7bd32994"`);
        await queryRunner.query(`DROP TABLE "recipe"`);

        // Postgres cannot drop enum values: rebuild the type without the recipe actions.
        const list = this.recipeActions.map((action) => `'${action}'`).join(', ');
        await queryRunner.query(`DELETE FROM "activity" WHERE "action" IN (${list})`);
        await queryRunner.query(`ALTER TYPE "public"."activity_action_enum" RENAME TO "activity_action_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."activity_action_enum" AS ENUM('house_created', 'house_updated', 'member_joined', 'member_left', 'member_removed', 'member_role_changed', 'expense_created', 'expense_updated', 'expense_deleted', 'settlement_created', 'settlement_deleted', 'recurring_created', 'recurring_updated', 'recurring_deleted', 'shopping_item_added', 'shopping_item_updated', 'shopping_item_checked', 'shopping_item_unchecked', 'shopping_item_deleted', 'shopping_list_cleared')`);
        await queryRunner.query(`ALTER TABLE "activity" ALTER COLUMN "action" TYPE "public"."activity_action_enum" USING "action"::"text"::"public"."activity_action_enum"`);
        await queryRunner.query(`DROP TYPE "public"."activity_action_enum_old"`);
    }

}
