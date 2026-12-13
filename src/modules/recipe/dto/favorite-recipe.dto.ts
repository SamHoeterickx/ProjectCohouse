import { IsBoolean } from 'class-validator';

export class FavoriteRecipeDto {
    @IsBoolean()
    favorite: boolean;
}
