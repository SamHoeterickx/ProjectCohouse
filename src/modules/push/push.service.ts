import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { sendNotification, setVapidDetails } from 'web-push';

// ___ENTITY___
import { PushSubscription } from './entity/push-subscription.entity.js';

// ___DTO___
import { SubscribePushDto } from './dto/subscribe-push.dto.js';

// ___MESSAGE___
import { IPushMessage } from './push-message.js';

/** A push service that does not answer within this time is skipped: the request that triggered it is waiting. */
const SEND_TIMEOUT_MS = 5000;
/** How long a push service may hold a message for a phone that is off or out of range. */
const TTL_SECONDS = 60 * 60;

@Injectable()
export class PushService {
    private readonly logger = new Logger(PushService.name);
    private readonly publicKey: string | null;

    constructor(
        @InjectRepository(PushSubscription) private readonly subscriptionRepository: Repository<PushSubscription>,
        configService: ConfigService,
    ) {
        const publicKey = configService.get<string>('VAPID_PUBLIC_KEY');
        const privateKey = configService.get<string>('VAPID_PRIVATE_KEY');
        const subject = configService.get<string>('VAPID_SUBJECT');

        if (publicKey && privateKey && subject) {
            setVapidDetails(subject, publicKey, privateKey);
            this.publicKey = publicKey;
        } else {
            this.publicKey = null;
            this.logger.warn('VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY or VAPID_SUBJECT is not set: push notifications are disabled');
        }
    }

    public getPublicKey() {
        return {
            message: 'Push key retrieved successfully',
            data: { enabled: this.publicKey !== null, public_key: this.publicKey },
        };
    }

    /** Idempotent per device: a device that switches account is moved to the new user. */
    public async subscribe(userUuid: string, dto: SubscribePushDto) {
        await this.subscriptionRepository.upsert(
            {
                user: { uuid: userUuid },
                endpoint: dto.endpoint,
                p256dh: dto.keys.p256dh,
                auth: dto.keys.auth,
            },
            ['endpoint'],
        );

        return { message: 'Push notifications enabled on this device' };
    }

    public async unsubscribe(userUuid: string, endpoint: string) {
        // Scoped to the owner so nobody can unsubscribe someone else's device.
        await this.subscriptionRepository.delete({ endpoint, user: { uuid: userUuid } });

        return { message: 'Push notifications disabled on this device' };
    }

    /** Sends one message to every device of the given users. Never throws: a push must not break the action behind it. */
    public async sendToUsers(userUuids: string[], message: IPushMessage, badges?: Map<string, number>) {
        if (!this.publicKey || userUuids.length === 0) {
            return;
        }

        const subscriptions = await this.subscriptionRepository.find({
            where: { user: { uuid: In(userUuids) } },
            relations: { user: true },
        });

        await Promise.allSettled(subscriptions.map(async (subscription) => {
            try {
                // The badge differs per person, so the body is built per device.
                const badge = subscription.user && badges?.get(subscription.user.uuid);
                const body = JSON.stringify(badge === undefined ? message : { ...message, badge });

                await sendNotification(
                    { endpoint: subscription.endpoint, keys: { p256dh: subscription.p256dh, auth: subscription.auth } },
                    body,
                    { TTL: TTL_SECONDS, timeout: SEND_TIMEOUT_MS },
                );
            } catch (error) {
                const status = (error as { statusCode?: number }).statusCode;

                // 404/410: the device unsubscribed or the app was removed. Keeping it would fail forever.
                if (status === 404 || status === 410) {
                    await this.subscriptionRepository.delete(subscription.uuid);
                    return;
                }

                this.logger.warn(`Push to ${subscription.uuid} failed${status ? ` (${status})` : ''}: ${error instanceof Error ? error.message : String(error)}`);
            }
        }));
    }
}
