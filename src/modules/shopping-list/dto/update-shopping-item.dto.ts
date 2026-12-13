import { IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class UpdateShoppingItemDto {
    @IsOptional()
    @IsString()
    @IsNotEmpty()
    @MaxLength(120)
    name?: string;

    @IsOptional()
    @IsInt()
    @Min(1)
    @Max(999)
    quantity?: number;

    @IsOptional()
    @IsString()
    @MaxLength(500)
    notes?: string;
}
