import { IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';

export class CreateShoppingItemDto {
    /** Chosen by the app for items added offline, so sending the same add twice creates one item. */
    @IsOptional()
    @IsUUID()
    uuid?: string;

    @IsString()
    @IsNotEmpty()
    @MaxLength(120)
    name: string;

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
