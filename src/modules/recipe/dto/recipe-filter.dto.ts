import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

// ___DTO___
import { PaginationDto } from '../../../shared/dto/pagination.dto.js';

export const RECIPE_SORTS = ['newest', 'title', 'longest_ago'] as const;
export type RecipeSort = (typeof RECIPE_SORTS)[number];

export class RecipeFilterDto extends PaginationDto {
    /** Matches the title and the ingredients. */
    @IsOptional()
    @IsString()
    @MaxLength(100)
    search?: string;

    @IsOptional()
    @IsString()
    @MaxLength(30)
    tag?: string;

    @IsOptional()
    @Transform(({ value }) => value === true || value === 'true')
    @IsBoolean()
    favorite?: boolean;

    /** `longest_ago`: never cooked first, then the one cooked the longest time ago. */
    @IsOptional()
    @IsIn(RECIPE_SORTS)
    sort?: RecipeSort;
}
