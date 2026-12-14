import { ArrayMaxSize, IsArray, IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class RecipeToListDto {
    /** Positions of the ingredients to add; omit to add all of them. */
    @IsOptional()
    @IsArray()
    @ArrayMaxSize(100)
    @IsInt({ each: true })
    @Min(0, { each: true })
    indexes?: number[];

    /**
     * Amounts per ingredient position that replace the stored ones, e.g. after scaling the recipe to
     * another number of servings. An empty string means "no amount".
     */
    @IsOptional()
    @IsArray()
    @ArrayMaxSize(100)
    @IsString({ each: true })
    @MaxLength(60, { each: true })
    amounts?: string[];
}
