import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsUUID } from 'class-validator';

// ___DTO___
import { PaginationDto } from '../../../shared/dto/pagination.dto.js';

export class NotificationFilterDto extends PaginationDto {
    /** Only notifications of this house. */
    @IsOptional()
    @IsUUID()
    house_uuid?: string;

    /** Only notifications that have not been read yet. */
    @IsOptional()
    @Transform(({ value }) => value === true || value === 'true')
    @IsBoolean()
    unread?: boolean;
}
