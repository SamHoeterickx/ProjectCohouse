import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Query, UseGuards } from '@nestjs/common';

// ___SERVICE___
import { NotificationService } from './notification.service.js';
import { HouseAccessService } from '../../shared/utils/house-access/house-access.service.js';

// ___DTO___
import { NotificationFilterDto } from './dto/notification-filter.dto.js';
import { MarkAllReadDto } from './dto/mark-all-read.dto.js';

// ___ENTITY___
import { User } from '../user/entity/user.entity.js';

// ___GUARDS___
import { JwtAuthGuard } from '../../shared/utils/token/jwt-auth.guard.js';

// ___DECORATOR___
import { CurrentUser } from '../../shared/decorators/current-user.decorator.js';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationController {

    constructor(
        private readonly notificationService: NotificationService,
        private readonly houseAccessService: HouseAccessService,
    ) {}

    @Get()
    public async list(
        @Query() filter: NotificationFilterDto,
        @CurrentUser() user: User,
    ) {
        if (filter.house_uuid) {
            await this.houseAccessService.getMembership(filter.house_uuid, user.uuid);
        }

        return await this.notificationService.list(user.uuid, filter);
    }

    @Get('unread-count')
    public async unreadCount(
        @CurrentUser() user: User,
        @Query('house_uuid') houseUuid?: string,
    ) {
        return await this.notificationService.unreadCount(user.uuid, houseUuid);
    }

    // Static segment: declared before ':uuid/read'.
    @Patch('read-all')
    public async markAllRead(
        @Body() dto: MarkAllReadDto,
        @CurrentUser() user: User,
    ) {
        return await this.notificationService.markAllRead(user.uuid, dto.house_uuid);
    }

    @Patch(':uuid/read')
    public async markRead(
        @Param('uuid', ParseUUIDPipe) uuid: string,
        @CurrentUser() user: User,
    ) {
        return await this.notificationService.markRead(user.uuid, uuid);
    }
}
