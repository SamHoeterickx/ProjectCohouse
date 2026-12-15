import { Controller, Get, Param } from '@nestjs/common';

// ___SERVICE___
import { RecipeService } from './recipe.service.js';

/** Public, no sign-in: anyone holding a recipe's share token can read that one recipe. */
@Controller('public/recipes')
export class SharedRecipeController {

    constructor(private readonly recipeService: RecipeService) {}

    @Get(':token')
    public async getShared(@Param('token') token: string) {
        return await this.recipeService.getShared(token);
    }
}
