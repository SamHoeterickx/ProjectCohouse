import { IsBoolean } from 'class-validator';

export class CheckShoppingItemDto {
    @IsBoolean()
    checked: boolean;
}
