import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';

// ___SERVICE___
import { GuestService } from './guest.service.js';
import { HouseAccessService } from '../../shared/utils/house-access/house-access.service.js';

// ___DTO___
import { CreateGuestDto } from './dto/create-guest.dto.js';

// ___ENTITY___
import { User } from '../user/entity/user.entity.js';

// ___GUARDS___
import { JwtAuthGuard } from '../../shared/utils/token/jwt-auth.guard.js';

// ___DECORATOR___
import { CurrentUser } from '../../shared/decorators/current-user.decorator.js';

@Controller('house/:houseUuid/guests')
@UseGuards(JwtAuthGuard)
export class GuestController {

    constructor(
        private readonly guestService: GuestService,
        private readonly houseAccessService: HouseAccessService,
    ) {}

    @Get()
    public async list(
        @Param('houseUuid', ParseUUIDPipe) houseUuid: string,
        @CurrentUser() user: User,
    ) {
        await this.houseAccessService.getMembership(houseUuid, user.uuid);

        return await this.guestService.list(houseUuid);
    }

    @Post()
    public async create(
        @Param('houseUuid', ParseUUIDPipe) houseUuid: string,
        @Body() dto: CreateGuestDto,
        @CurrentUser() user: User,
    ) {
        await this.houseAccessService.getMembership(houseUuid, user.uuid);

        return await this.guestService.create(houseUuid, dto);
    }

    @Delete(':guestUuid')
    public async remove(
        @Param('houseUuid', ParseUUIDPipe) houseUuid: string,
        @Param('guestUuid', ParseUUIDPipe) guestUuid: string,
        @CurrentUser() user: User,
    ) {
        await this.houseAccessService.getMembership(houseUuid, user.uuid);

        return await this.guestService.remove(houseUuid, guestUuid);
    }
}
