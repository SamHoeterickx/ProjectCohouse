import { randomBytes } from 'node:crypto';
import { BadRequestException, Injectable, Logger, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';

// ___ENTITY___
import { IIngredient, Recipe } from './entity/recipe.entity.js';

// ___SERVICE___
import { ActivityService } from '../activity/activity.service.js';
import { ShoppingListService } from '../shopping-list/shopping-list.service.js';
import { GeminiService } from '../../shared/utils/gemini/gemini.service.js';

// ___DTO___
import { CreateRecipeDto } from './dto/create-recipe.dto.js';
import { RecipeFilterDto } from './dto/recipe-filter.dto.js';

// ___CONST___
import { E_ACTIVITY_ACTION } from '../../shared/const/enum.js';
import { RECIPE_OUTPUT_SCHEMA, RECIPE_PROMPT } from '../../shared/const/recipe.const.js';

// ___UTILS___
import { today } from '../../shared/utils/date/date.util.js';
import { isSpice } from './spice.js';
import { toInstructions } from './recipe-steps.js';
import { assertPublicUrl, fetchPublicPage, PageFetchError, UnsafeUrlError } from '../../shared/utils/web-page/safe-fetch.util.js';
import { pageToRecipeText } from '../../shared/utils/web-page/page-text.util.js';

// ___MAPPER___
import { toPublicUser } from '../../shared/mappers/user.mapper.js';

/** Escapes LIKE wildcards so a search for "100%" matches literally. */
function escapeLike(value: string) {
    return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

function normalizeTags(tags: string[] | undefined): string[] {
    return [...new Set((tags ?? []).map((tag) => tag.trim().toLowerCase()).filter(Boolean))];
}

function normalizeIngredients(ingredients: { name: string; amount?: string }[]): IIngredient[] {
    return ingredients
        .map((ingredient) => ({ name: ingredient.name.trim(), amount: (ingredient.amount ?? '').trim() }))
        .filter((ingredient) => ingredient.name.length > 0);
}

@Injectable()
export class RecipeService {
    private readonly logger = new Logger(RecipeService.name);

    constructor(
        @InjectRepository(Recipe) private readonly recipeRepository: Repository<Recipe>,
        private readonly activityService: ActivityService,
        private readonly shoppingListService: ShoppingListService,
        private readonly geminiService: GeminiService,
    ) {}

    public async list(houseUuid: string, filter: RecipeFilterDto) {
        const query = this.filtered(houseUuid, filter);
        this.applySort(query, filter.sort ?? 'newest');

        const [recipes, total] = await query
            .offset((filter.page - 1) * filter.limit)
            .limit(filter.limit)
            .getManyAndCount();

        return {
            message: 'Recipes retrieved successfully',
            data: {
                items: recipes.map((recipe) => this.map(recipe)),
                total,
                page: filter.page,
                limit: filter.limit,
            },
        };
    }

    /** One random recipe out of the (optionally filtered) book: the "what do we eat tonight" button. */
    public async random(houseUuid: string, filter: RecipeFilterDto) {
        const recipe = await this.filtered(houseUuid, filter).orderBy('RANDOM()').limit(1).getOne();

        if (!recipe) {
            throw new NotFoundException('No recipe found for these filters');
        }

        return {
            message: 'Recipe retrieved successfully',
            data: this.map(recipe),
        };
    }

    public async tags(houseUuid: string) {
        const rows: { tag: string; count: number }[] = await this.recipeRepository.query(
            `SELECT tag, COUNT(*)::int AS count
             FROM "recipe", jsonb_array_elements_text("recipe"."tags") AS tag
             WHERE "recipe"."houseUuid" = $1
             GROUP BY tag
             ORDER BY count DESC, tag ASC`,
            [houseUuid],
        );

        return {
            message: 'Tags retrieved successfully',
            data: rows,
        };
    }

    public async getOne(houseUuid: string, uuid: string) {
        return {
            message: 'Recipe retrieved successfully',
            data: this.map(await this.findOneOrFail(houseUuid, uuid)),
        };
    }

    public async create(houseUuid: string, dto: CreateRecipeDto, userUuid: string) {
        const saved = await this.recipeRepository.save(this.recipeRepository.create({
            house: { uuid: houseUuid },
            ...this.fields(dto),
            added_by: { uuid: userUuid },
        }));

        await this.activityService.log(houseUuid, userUuid, E_ACTIVITY_ACTION.RECIPE_ADDED, saved.uuid, { title: saved.title });

        return {
            message: 'Recipe created successfully',
            data: this.map(await this.findOneOrFail(houseUuid, saved.uuid)),
        };
    }

    public async update(houseUuid: string, uuid: string, dto: CreateRecipeDto, userUuid: string) {
        const recipe = await this.findOneOrFail(houseUuid, uuid);

        Object.assign(recipe, this.fields(dto));
        await this.recipeRepository.save(recipe);

        await this.activityService.log(houseUuid, userUuid, E_ACTIVITY_ACTION.RECIPE_UPDATED, uuid, { title: recipe.title });

        return {
            message: 'Recipe updated successfully',
            data: this.map(await this.findOneOrFail(houseUuid, uuid)),
        };
    }

    public async remove(houseUuid: string, uuid: string, userUuid: string) {
        const recipe = await this.findOneOrFail(houseUuid, uuid);

        await this.recipeRepository.delete(recipe.uuid);

        await this.activityService.log(houseUuid, userUuid, E_ACTIVITY_ACTION.RECIPE_DELETED, uuid, { title: recipe.title });

        return {
            message: 'Recipe deleted successfully',
        };
    }

    public async setFavorite(houseUuid: string, uuid: string, favorite: boolean) {
        const recipe = await this.findOneOrFail(houseUuid, uuid);

        await this.recipeRepository.update(recipe.uuid, { favorite });

        return {
            message: favorite ? 'Recipe marked as favorite' : 'Recipe removed from favorites',
            data: this.map({ ...recipe, favorite }),
        };
    }

    /** Turns the public link on (idempotent: an existing link keeps working) and returns the token. */
    public async share(houseUuid: string, uuid: string) {
        const recipe = await this.findOneOrFail(houseUuid, uuid);
        const token = recipe.share_token ?? randomBytes(24).toString('base64url');

        if (!recipe.share_token) {
            await this.recipeRepository.update(recipe.uuid, { share_token: token });
        }

        return {
            message: 'Recipe is now shared',
            data: this.map({ ...recipe, share_token: token }),
        };
    }

    /** Revokes the public link; the old URL stops working at once. */
    public async unshare(houseUuid: string, uuid: string) {
        const recipe = await this.findOneOrFail(houseUuid, uuid);

        await this.recipeRepository.update(recipe.uuid, { share_token: null });

        return {
            message: 'Recipe is no longer shared',
            data: this.map({ ...recipe, share_token: null }),
        };
    }

    /** What anyone with the link sees: the recipe itself, nothing about the house or who added it. */
    public async getShared(token: string) {
        const recipe = token.length <= 64
            ? await this.recipeRepository.findOne({ where: { share_token: token } })
            : null;

        if (!recipe) {
            throw new NotFoundException('This recipe is not shared (anymore)');
        }

        return {
            message: 'Shared recipe retrieved successfully',
            data: {
                title: recipe.title,
                ingredients: recipe.ingredients,
                instructions: recipe.instructions,
                source_url: recipe.source_url,
                servings: recipe.servings,
                prep_minutes: recipe.prep_minutes,
                tags: recipe.tags,
            },
        };
    }

    /** "We cooked this tonight": feeds the "longest ago" sort so the same dishes don't keep coming back. */
    public async markCooked(houseUuid: string, uuid: string, userUuid: string) {
        const recipe = await this.findOneOrFail(houseUuid, uuid);
        const cookedAt = today();

        await this.recipeRepository.update(recipe.uuid, { last_cooked_at: cookedAt });

        await this.activityService.log(houseUuid, userUuid, E_ACTIVITY_ACTION.RECIPE_COOKED, uuid, { title: recipe.title });

        return {
            message: 'Recipe marked as cooked',
            data: this.map({ ...recipe, last_cooked_at: cookedAt }),
        };
    }

    public async addToShoppingList(houseUuid: string, uuid: string, userUuid: string, indexes?: number[], amounts?: string[]) {
        const recipe = await this.findOneOrFail(houseUuid, uuid);

        // Without an explicit pick, leave out spices: people already have those at home.
        // An explicit pick is always respected.
        const wanted = indexes ? new Set(indexes) : null;
        const entries = recipe.ingredients
            .map((ingredient, index) => ({ ingredient, index }))
            .filter(({ ingredient, index }) => (wanted ? wanted.has(index) : !isSpice(ingredient.name)))
            .map(({ ingredient, index }) => ({
                name: ingredient.name,
                notes: [amounts?.[index] ?? ingredient.amount, `voor ${recipe.title}`].filter(Boolean).join(' · '),
            }));

        const result = await this.shoppingListService.addMany(houseUuid, entries, userUuid, {
            action: E_ACTIVITY_ACTION.RECIPE_LISTED,
            entityUuid: recipe.uuid,
            payload: { title: recipe.title },
        });

        return {
            message: 'Ingredients added to the shopping list',
            data: result,
        };
    }

    /** Reads a recipe from a public web page and remembers where it came from. */
    public async parseUrl(link: string) {
        let html: string;
        try {
            assertPublicUrl(link);
            html = await fetchPublicPage(link);
        } catch (error) {
            if (error instanceof UnsafeUrlError || error instanceof PageFetchError) {
                throw new BadRequestException(error.message);
            }
            throw error;
        }

        const text = pageToRecipeText(html);
        if (!text) {
            // Typically an app that builds its page with JavaScript (e.g. shared chat links): nothing to read for a server.
            throw new UnprocessableEntityException(
                isChatShareLink(link)
                    ? 'Gedeelde chatlinks (zoals ChatGPT) kan de app niet lezen. Open de chat, kopieer het recept en plak de tekst hier.'
                    : 'Op deze pagina staat geen leesbare tekst. Open de pagina, kopieer het recept en plak de tekst hier.',
            );
        }

        const result = await this.parse(text);

        return { ...result, data: { ...result.data, source_url: link.slice(0, 500) } };
    }

    /**
     * Turns pasted text (an Instagram caption, a website, a note) into a recipe draft.
     * Nothing is stored: the client shows the draft so the user can correct it before saving.
     */
    public async parse(text: string) {
        // Delimiters keep the pasted text apart from the instructions in the prompt.
        const result = await this.geminiService.promptText(
            `${RECIPE_PROMPT}\n<recept>\n${text}\n</recept>`,
            RECIPE_OUTPUT_SCHEMA,
            'Recipe reading is temporarily unavailable. Try again in a minute or enter the recipe manually.',
        );

        const parsed = typeof result === 'object' && result !== null ? result as Record<string, unknown> : null;
        const ingredients = Array.isArray(parsed?.ingredients)
            ? normalizeIngredients((parsed.ingredients as { name?: unknown; amount?: unknown }[])
                .filter((entry) => typeof entry?.name === 'string')
                .map((entry) => ({ name: entry.name as string, amount: typeof entry.amount === 'string' ? entry.amount : '' })))
            : [];

        if (!parsed || typeof parsed.title !== 'string' || ingredients.length === 0) {
            this.logger.warn('Recipe parse returned no usable recipe');
            throw new UnprocessableEntityException('No recipe found in this text');
        }

        const positive = (value: unknown) => (typeof value === 'number' && Number.isInteger(value) && value > 0 ? value : null);

        return {
            message: 'Recipe read successfully',
            data: {
                title: parsed.title.trim().slice(0, 150),
                ingredients: ingredients.slice(0, 100),
                instructions: toInstructions(parsed.steps).slice(0, 10000),
                servings: positive(parsed.servings),
                prep_minutes: positive(parsed.prep_minutes),
                tags: normalizeTags(Array.isArray(parsed.tags) ? parsed.tags.filter((tag): tag is string => typeof tag === 'string') : []).slice(0, 5),
            },
        };
    }

    private fields(dto: CreateRecipeDto) {
        return {
            title: dto.title.trim(),
            ingredients: normalizeIngredients(dto.ingredients),
            instructions: dto.instructions?.trim() || null,
            source_url: dto.source_url ?? null,
            servings: dto.servings ?? null,
            prep_minutes: dto.prep_minutes ?? null,
            tags: normalizeTags(dto.tags),
        };
    }

    private filtered(houseUuid: string, filter: RecipeFilterDto): SelectQueryBuilder<Recipe> {
        const query = this.recipeRepository
            .createQueryBuilder('recipe')
            .leftJoinAndSelect('recipe.added_by', 'added_by')
            .where('"recipe"."houseUuid" = :houseUuid', { houseUuid });

        if (filter.search) {
            query.andWhere(
                `(recipe.title ILIKE :search OR CAST(recipe.ingredients AS text) ILIKE :search)`,
                { search: `%${escapeLike(filter.search)}%` },
            );
        }
        if (filter.tag) {
            query.andWhere('recipe.tags @> CAST(:tag AS jsonb)', { tag: JSON.stringify([filter.tag.toLowerCase()]) });
        }
        if (filter.favorite) {
            query.andWhere('recipe.favorite = true');
        }

        return query;
    }

    private applySort(query: SelectQueryBuilder<Recipe>, sort: NonNullable<RecipeFilterDto['sort']>) {
        if (sort === 'title') {
            query.orderBy('LOWER(recipe.title)', 'ASC');
        } else if (sort === 'longest_ago') {
            query.orderBy('recipe.last_cooked_at', 'ASC', 'NULLS FIRST').addOrderBy('recipe.created_at', 'DESC');
        } else {
            query.orderBy('recipe.created_at', 'DESC');
        }
    }

    private async findOneOrFail(houseUuid: string, uuid: string) {
        const recipe = await this.recipeRepository.findOne({
            where: { uuid, house: { uuid: houseUuid } },
            relations: { added_by: true },
        });

        if (!recipe) {
            throw new NotFoundException(`No recipe found with uuid: ${uuid}`);
        }

        return recipe;
    }

    private map(recipe: Recipe) {
        return {
            uuid: recipe.uuid,
            title: recipe.title,
            ingredients: recipe.ingredients,
            instructions: recipe.instructions,
            source_url: recipe.source_url,
            servings: recipe.servings,
            prep_minutes: recipe.prep_minutes,
            tags: recipe.tags,
            favorite: recipe.favorite,
            share_token: recipe.share_token,
            last_cooked_at: recipe.last_cooked_at,
            added_by: toPublicUser(recipe.added_by),
            created_at: recipe.created_at,
            updated_at: recipe.updated_at,
        };
    }
}

/** Shared AI chats are filled in by JavaScript, so a server only ever sees an empty shell. */
function isChatShareLink(link: string) {
    try {
        const host = new URL(link).hostname.toLowerCase();
        return ['chatgpt.com', 'chat.openai.com', 'claude.ai', 'gemini.google.com', 'g.co', 'copilot.microsoft.com', 'perplexity.ai']
            .some((domain) => host === domain || host.endsWith(`.${domain}`));
    } catch {
        return false;
    }
}
