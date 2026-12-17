import { BadRequestException, Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Put, Query, UseGuards } from '@nestjs/common';

// ___SERVICE___
import { RecipeService } from './recipe.service.js';
import { HouseAccessService } from '../../shared/utils/house-access/house-access.service.js';

// ___DTO___
import { CreateRecipeDto } from './dto/create-recipe.dto.js';
import { ParseRecipeDto } from './dto/parse-recipe.dto.js';
import { RecipeFilterDto } from './dto/recipe-filter.dto.js';
import { FavoriteRecipeDto } from './dto/favorite-recipe.dto.js';
import { RecipeToListDto } from './dto/recipe-to-list.dto.js';

// ___ENTITY___
import { User } from '../user/entity/user.entity.js';

// ___GUARDS___
import { JwtAuthGuard } from '../../shared/utils/token/jwt-auth.guard.js';

// ___DECORATOR___
import { CurrentUser } from '../../shared/decorators/current-user.decorator.js';

@Controller('house/:houseUuid/recipes')
@UseGuards(JwtAuthGuard)
export class RecipeController {

    constructor(
        private readonly recipeService: RecipeService,
        private readonly houseAccessService: HouseAccessService,
    ) {}

    @Get()
    public async list(
        @Param('houseUuid', ParseUUIDPipe) houseUuid: string,
        @Query() filter: RecipeFilterDto,
        @CurrentUser() user: User,
    ) {
        await this.houseAccessService.getMembership(houseUuid, user.uuid);

        return await this.recipeService.list(houseUuid, filter);
    }

    // Static segments (random, tags, parse) are declared before ':recipeUuid'.
    @Get('random')
    public async random(
        @Param('houseUuid', ParseUUIDPipe) houseUuid: string,
        @Query() filter: RecipeFilterDto,
        @CurrentUser() user: User,
    ) {
        await this.houseAccessService.getMembership(houseUuid, user.uuid);

        return await this.recipeService.random(houseUuid, filter);
    }

    @Get('tags')
    public async tags(
        @Param('houseUuid', ParseUUIDPipe) houseUuid: string,
        @CurrentUser() user: User,
    ) {
        await this.houseAccessService.getMembership(houseUuid, user.uuid);

        return await this.recipeService.tags(houseUuid);
    }

    @Post('parse')
    public async parse(
        @Param('houseUuid', ParseUUIDPipe) houseUuid: string,
        @Body() dto: ParseRecipeDto,
        @CurrentUser() user: User,
    ) {
        await this.houseAccessService.getMembership(houseUuid, user.uuid);

        if (!dto.text && !dto.url) {
            throw new BadRequestException('Provide the recipe text or a link');
        }

        return dto.url ? await this.recipeService.parseUrl(dto.url) : await this.recipeService.parse(dto.text!);
    }

    @Post()
    public async create(
        @Param('houseUuid', ParseUUIDPipe) houseUuid: string,
        @Body() dto: CreateRecipeDto,
        @CurrentUser() user: User,
    ) {
        await this.houseAccessService.getMembership(houseUuid, user.uuid);

        return await this.recipeService.create(houseUuid, dto, user.uuid);
    }

    @Get(':recipeUuid')
    public async getOne(
        @Param('houseUuid', ParseUUIDPipe) houseUuid: string,
        @Param('recipeUuid', ParseUUIDPipe) recipeUuid: string,
        @CurrentUser() user: User,
    ) {
        await this.houseAccessService.getMembership(houseUuid, user.uuid);

        return await this.recipeService.getOne(houseUuid, recipeUuid);
    }

    @Put(':recipeUuid')
    public async update(
        @Param('houseUuid', ParseUUIDPipe) houseUuid: string,
        @Param('recipeUuid', ParseUUIDPipe) recipeUuid: string,
        @Body() dto: CreateRecipeDto,
        @CurrentUser() user: User,
    ) {
        await this.houseAccessService.getMembership(houseUuid, user.uuid);

        return await this.recipeService.update(houseUuid, recipeUuid, dto, user.uuid);
    }

    @Delete(':recipeUuid')
    public async remove(
        @Param('houseUuid', ParseUUIDPipe) houseUuid: string,
        @Param('recipeUuid', ParseUUIDPipe) recipeUuid: string,
        @CurrentUser() user: User,
    ) {
        await this.houseAccessService.getMembership(houseUuid, user.uuid);

        return await this.recipeService.remove(houseUuid, recipeUuid, user.uuid);
    }

    @Patch(':recipeUuid/favorite')
    public async favorite(
        @Param('houseUuid', ParseUUIDPipe) houseUuid: string,
        @Param('recipeUuid', ParseUUIDPipe) recipeUuid: string,
        @Body() dto: FavoriteRecipeDto,
        @CurrentUser() user: User,
    ) {
        await this.houseAccessService.getMembership(houseUuid, user.uuid);

        return await this.recipeService.setFavorite(houseUuid, recipeUuid, dto.favorite);
    }

    @Post(':recipeUuid/share')
    public async share(
        @Param('houseUuid', ParseUUIDPipe) houseUuid: string,
        @Param('recipeUuid', ParseUUIDPipe) recipeUuid: string,
        @CurrentUser() user: User,
    ) {
        await this.houseAccessService.getMembership(houseUuid, user.uuid);

        return await this.recipeService.share(houseUuid, recipeUuid);
    }

    @Delete(':recipeUuid/share')
    public async unshare(
        @Param('houseUuid', ParseUUIDPipe) houseUuid: string,
        @Param('recipeUuid', ParseUUIDPipe) recipeUuid: string,
        @CurrentUser() user: User,
    ) {
        await this.houseAccessService.getMembership(houseUuid, user.uuid);

        return await this.recipeService.unshare(houseUuid, recipeUuid);
    }

    @Post(':recipeUuid/cooked')
    public async cooked(
        @Param('houseUuid', ParseUUIDPipe) houseUuid: string,
        @Param('recipeUuid', ParseUUIDPipe) recipeUuid: string,
        @CurrentUser() user: User,
    ) {
        await this.houseAccessService.getMembership(houseUuid, user.uuid);

        return await this.recipeService.markCooked(houseUuid, recipeUuid, user.uuid);
    }

    @Post(':recipeUuid/shopping-list')
    public async addToShoppingList(
        @Param('houseUuid', ParseUUIDPipe) houseUuid: string,
        @Param('recipeUuid', ParseUUIDPipe) recipeUuid: string,
        @Body() dto: RecipeToListDto,
        @CurrentUser() user: User,
    ) {
        await this.houseAccessService.getMembership(houseUuid, user.uuid);

        return await this.recipeService.addToShoppingList(houseUuid, recipeUuid, user.uuid, dto.indexes, dto.amounts);
    }
}
