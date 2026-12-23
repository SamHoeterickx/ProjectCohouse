import { ArrayMaxSize, ArrayNotEmpty, ArrayUnique, IsArray, IsUUID } from 'class-validator';

export class ReorderShoppingItemsDto {
    /** The open items in the wanted order. */
    @IsArray()
    @ArrayNotEmpty()
    @ArrayMaxSize(500)
    @ArrayUnique()
    @IsUUID('all', { each: true })
    uuids: string[];
}
