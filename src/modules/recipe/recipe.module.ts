import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';

// ___SERVICE___
import { RecipeService } from './recipe.service.js';

// ___CONTROLLER___
import { RecipeController } from './recipe.controller.js';
import { SharedRecipeController } from './shared-recipe.controller.js';

// ___MODULE___
import { ActivityModule } from '../activity/activity.module.js';
import { ShoppingListModule } from '../shopping-list/shopping-list.module.js';
import { GeminiModule } from '../../shared/utils/gemini/gemini.module.js';
import { HouseAccessModule } from '../../shared/utils/house-access/house-access.module.js';

// ___ENTITY___
import { Recipe } from './entity/recipe.entity.js';

@Module({
    imports: [
        PassportModule.register({ defaultStrategy: 'jwt' }),
        TypeOrmModule.forFeature([Recipe]),
        ActivityModule,
        ShoppingListModule,
        GeminiModule,
        HouseAccessModule,
    ],
    controllers: [RecipeController, SharedRecipeController],
    providers: [RecipeService],
})
export class RecipeModule {}
