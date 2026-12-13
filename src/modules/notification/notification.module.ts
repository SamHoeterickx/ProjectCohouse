import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';

// ___SERVICE___
import { NotificationService } from './notification.service.js';

// ___CONTROLLER___
import { NotificationController } from './notification.controller.js';

// ___MODULE___
import { HouseAccessModule } from '../../shared/utils/house-access/house-access.module.js';

// ___ENTITY___
import { Notification } from './entity/notification.entity.js';

// Must not import ActivityModule: ActivityModule imports this one to fan out notifications.
@Module({
    imports: [
        PassportModule.register({ defaultStrategy: 'jwt' }),
        TypeOrmModule.forFeature([Notification]),
        HouseAccessModule,
    ],
    controllers: [NotificationController],
    providers: [NotificationService],
    exports: [NotificationService],
})
export class NotificationModule {}
