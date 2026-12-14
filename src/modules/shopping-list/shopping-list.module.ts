import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';

// ___SERVICE___
import { ShoppingListService } from './shopping-list.service.js';
import { CheckedDigestService } from './checked-digest.service.js';

// ___CONTROLLER___
import { ShoppingListController } from './shopping-list.controller.js';

// ___MODULE___
import { ActivityModule } from '../activity/activity.module.js';
import { HouseAccessModule } from '../../shared/utils/house-access/house-access.module.js';

// ___ENTITY___
import { ShoppingItem } from './entity/shopping-item.entity.js';

@Module({
    imports: [
        PassportModule.register({ defaultStrategy: 'jwt' }),
        TypeOrmModule.forFeature([ShoppingItem]),
        ActivityModule,
        HouseAccessModule,
    ],
    controllers: [ShoppingListController],
    providers: [ShoppingListService, CheckedDigestService],
    exports: [ShoppingListService],
})
export class ShoppingListModule {}
