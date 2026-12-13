import { Type } from 'class-transformer';
import {
    ArrayMaxSize, ArrayMinSize, IsArray, IsInt, IsNotEmpty, IsOptional, IsString, IsUrl, Max, MaxLength, Min, ValidateNested,
} from 'class-validator';

// ___DTO___
import { IngredientDto } from './ingredient.dto.js';

export class CreateRecipeDto {
    @IsString()
    @IsNotEmpty()
    @MaxLength(150)
    title: string;

    @IsArray()
    @ArrayMinSize(1)
    @ArrayMaxSize(100)
    @ValidateNested({ each: true })
    @Type(() => IngredientDto)
    ingredients: IngredientDto[];

    @IsOptional()
    @IsString()
    @MaxLength(10000)
    instructions?: string;

    @IsOptional()
    @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
    @MaxLength(500)
    source_url?: string;

    @IsOptional()
    @IsInt()
    @Min(1)
    @Max(50)
    servings?: number;

    @IsOptional()
    @IsInt()
    @Min(1)
    @Max(1440)
    prep_minutes?: number;

    @IsOptional()
    @IsArray()
    @ArrayMaxSize(10)
    @IsString({ each: true })
    @MaxLength(30, { each: true })
    tags?: string[];
}
