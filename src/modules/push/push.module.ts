import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';

// ___SERVICE___
import { PushService } from './push.service.js';

// ___CONTROLLER___
import { PushController } from './push.controller.js';

// ___ENTITY___
import { PushSubscription } from './entity/push-subscription.entity.js';

@Module({
    imports: [
        PassportModule.register({ defaultStrategy: 'jwt' }),
        TypeOrmModule.forFeature([PushSubscription]),
    ],
    controllers: [PushController],
    providers: [PushService],
    exports: [PushService],
})
export class PushModule {}
