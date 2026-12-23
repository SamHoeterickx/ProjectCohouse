import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Put, UseGuards } from '@nestjs/common';

// ___SERVICE___
import { ShoppingListService } from './shopping-list.service.js';
import { HouseAccessService } from '../../shared/utils/house-access/house-access.service.js';

// ___DTO___
import { CreateShoppingItemDto } from './dto/create-shopping-item.dto.js';
import { UpdateShoppingItemDto } from './dto/update-shopping-item.dto.js';
import { CheckShoppingItemDto } from './dto/check-shopping-item.dto.js';
import { ReorderShoppingItemsDto } from './dto/reorder-shopping-items.dto.js';

// ___ENTITY___
import { User } from '../user/entity/user.entity.js';

// ___GUARDS___
import { JwtAuthGuard } from '../../shared/utils/token/jwt-auth.guard.js';

// ___DECORATOR___
import { CurrentUser } from '../../shared/decorators/current-user.decorator.js';

@Controller('house/:houseUuid/shopping-list')
@UseGuards(JwtAuthGuard)
export class ShoppingListController {

    constructor(
        private readonly shoppingListService: ShoppingListService,
        private readonly houseAccessService: HouseAccessService,
    ) {}

    @Get()
    public async list(
        @Param('houseUuid', ParseUUIDPipe) houseUuid: string,
        @CurrentUser() user: User,
    ) {
        await this.houseAccessService.getMembership(houseUuid, user.uuid);

        return await this.shoppingListService.list(houseUuid);
    }

    @Post()
    public async create(
        @Param('houseUuid', ParseUUIDPipe) houseUuid: string,
        @Body() dto: CreateShoppingItemDto,
        @CurrentUser() user: User,
    ) {
        await this.houseAccessService.getMembership(houseUuid, user.uuid);

        return await this.shoppingListService.create(houseUuid, dto, user.uuid);
    }

    // Static segment: declared before ':itemUuid' so it is never read as an id.
    @Delete('checked')
    public async clearChecked(
        @Param('houseUuid', ParseUUIDPipe) houseUuid: string,
        @CurrentUser() user: User,
    ) {
        await this.houseAccessService.getMembership(houseUuid, user.uuid);

        return await this.shoppingListService.clearChecked(houseUuid, user.uuid);
    }

    // Also static: before ':itemUuid'.
    @Put('order')
    public async reorder(
        @Param('houseUuid', ParseUUIDPipe) houseUuid: string,
        @Body() dto: ReorderShoppingItemsDto,
        @CurrentUser() user: User,
    ) {
        await this.houseAccessService.getMembership(houseUuid, user.uuid);

        return await this.shoppingListService.reorder(houseUuid, dto.uuids);
    }

    @Put(':itemUuid')
    public async update(
        @Param('houseUuid', ParseUUIDPipe) houseUuid: string,
        @Param('itemUuid', ParseUUIDPipe) itemUuid: string,
        @Body() dto: UpdateShoppingItemDto,
        @CurrentUser() user: User,
    ) {
        await this.houseAccessService.getMembership(houseUuid, user.uuid);

        return await this.shoppingListService.update(houseUuid, itemUuid, dto, user.uuid);
    }

    @Patch(':itemUuid/check')
    public async check(
        @Param('houseUuid', ParseUUIDPipe) houseUuid: string,
        @Param('itemUuid', ParseUUIDPipe) itemUuid: string,
        @Body() dto: CheckShoppingItemDto,
        @CurrentUser() user: User,
    ) {
        await this.houseAccessService.getMembership(houseUuid, user.uuid);

        return await this.shoppingListService.setChecked(houseUuid, itemUuid, dto.checked, user.uuid);
    }

    @Delete(':itemUuid')
    public async remove(
        @Param('houseUuid', ParseUUIDPipe) houseUuid: string,
        @Param('itemUuid', ParseUUIDPipe) itemUuid: string,
        @CurrentUser() user: User,
    ) {
        await this.houseAccessService.getMembership(houseUuid, user.uuid);

        return await this.shoppingListService.remove(houseUuid, itemUuid, user.uuid);
    }
}
