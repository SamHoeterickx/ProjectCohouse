import { ArrayMaxSize, IsArray, IsInt, IsOptional, Min } from 'class-validator';

export class RecipeToListDto {
    /** Positions of the ingredients to add; omit to add all of them. */
    @IsOptional()
    @IsArray()
    @ArrayMaxSize(100)
    @IsInt({ each: true })
    @Min(0, { each: true })
    indexes?: number[];
}
