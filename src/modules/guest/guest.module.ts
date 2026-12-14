import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';

// ___SERVICE___
import { GuestService } from './guest.service.js';

// ___CONTROLLER___
import { GuestController } from './guest.controller.js';

// ___MODULE___
import { HouseAccessModule } from '../../shared/utils/house-access/house-access.module.js';

// ___ENTITY___
import { User } from '../user/entity/user.entity.js';
import { ExpenseSplit } from '../expense/entity/expense-split.entity.js';
import { Settlement } from '../settlement/entity/settlement.entity.js';

@Module({
    imports: [
        PassportModule.register({ defaultStrategy: 'jwt' }),
        TypeOrmModule.forFeature([User, ExpenseSplit, Settlement]),
        HouseAccessModule,
    ],
    controllers: [GuestController],
    providers: [GuestService],
})
export class GuestModule {}
