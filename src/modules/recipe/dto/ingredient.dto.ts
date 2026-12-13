import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class IngredientDto {
    @IsString()
    @IsNotEmpty()
    @MaxLength(120)
    name: string;

    @IsOptional()
    @IsString()
    @MaxLength(60)
    amount?: string;
}
