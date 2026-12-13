import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';

// ___SERVICE___
import { PushService } from './push.service.js';

// ___DTO___
import { SubscribePushDto } from './dto/subscribe-push.dto.js';
import { UnsubscribePushDto } from './dto/unsubscribe-push.dto.js';

// ___ENTITY___
import { User } from '../user/entity/user.entity.js';

// ___GUARDS___
import { JwtAuthGuard } from '../../shared/utils/token/jwt-auth.guard.js';

// ___DECORATOR___
import { CurrentUser } from '../../shared/decorators/current-user.decorator.js';

@Controller('push')
@UseGuards(JwtAuthGuard)
export class PushController {

    constructor(private readonly pushService: PushService) {}

    @Get('public-key')
    public getPublicKey() {
        return this.pushService.getPublicKey();
    }

    @Post('subscribe')
    public async subscribe(@Body() dto: SubscribePushDto, @CurrentUser() user: User) {
        return await this.pushService.subscribe(user.uuid, dto);
    }

    @Post('unsubscribe')
    public async unsubscribe(@Body() dto: UnsubscribePushDto, @CurrentUser() user: User) {
        return await this.pushService.unsubscribe(user.uuid, dto.endpoint);
    }
}
