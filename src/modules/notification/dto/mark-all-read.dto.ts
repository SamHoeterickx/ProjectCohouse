import { IsOptional, IsUUID } from 'class-validator';

export class MarkAllReadDto {
    /** Limit to one house; omit to mark everything. */
    @IsOptional()
    @IsUUID()
    house_uuid?: string;
}
