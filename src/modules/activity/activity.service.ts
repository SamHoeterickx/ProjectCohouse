import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

// ___ENTITY___
import { Activity } from './entity/activity.entity.js';

// ___SERVICE___
import { NotificationService } from '../notification/notification.service.js';
import { PushService } from '../push/push.service.js';

// ___PUSH___
import { buildPushMessage } from '../push/push-message.js';

// ___CONST___
import { E_ACTIVITY_ACTION } from '../../shared/const/enum.js';

// ___MAPPER___
import { toPublicUser } from '../../shared/mappers/user.mapper.js';

@Injectable()
export class ActivityService {

    private readonly logger = new Logger(ActivityService.name);

    constructor(
        @InjectRepository(Activity) private readonly activityRepository: Repository<Activity>,
        private readonly notificationService: NotificationService,
        private readonly pushService: PushService,
    ) {}

    public async log(
        houseUuid: string,
        userUuid: string | null,
        action: E_ACTIVITY_ACTION,
        entityUuid?: string | null,
        payload?: Record<string, unknown>,
        /** Limits who is notified to these users; the activity itself stays visible to the whole house. */
        audience?: string[],
    ) {
        const activity = await this.activityRepository.save(this.activityRepository.create({
            house: { uuid: houseUuid },
            user: userUuid ? { uuid: userUuid } : null,
            action,
            entity_uuid: entityUuid ?? null,
            payload: payload ?? null,
        }));

        // A failed notification must never roll back or fail the action that was just performed.
        try {
            const recipientUuids = await this.notificationService.notifyHouse(houseUuid, activity.uuid, userUuid, action, audience);
            await this.push(activity, recipientUuids);
        } catch (error) {
            this.logger.error(`Could not notify house ${houseUuid} about ${action}`, error instanceof Error ? error.stack : String(error));
        }
    }

    /** Awaited on purpose: a serverless function may be frozen the moment the response is sent. */
    private async push(activity: Activity, recipientUuids: string[]) {
        if (recipientUuids.length === 0) {
            return;
        }

        const full = await this.activityRepository.findOne({
            where: { uuid: activity.uuid },
            relations: { house: true, user: true },
        });

        if (!full) {
            return;
        }

        await this.pushService.sendToUsers(recipientUuids, buildPushMessage({
            houseName: full.house.name,
            houseUuid: full.house.uuid,
            actorName: full.user?.name ?? null,
            action: full.action,
            entityUuid: full.entity_uuid,
            payload: full.payload,
        }), await this.notificationService.unreadTotals(recipientUuids));
    }

    public async list(houseUuid: string, page: number, limit: number) {
        const [activities, total] = await this.activityRepository.findAndCount({
            where: { house: { uuid: houseUuid } },
            relations: { user: true },
            order: { created_at: 'DESC' },
            skip: (page - 1) * limit,
            take: limit,
        });

        return {
            message: 'Activity retrieved successfully',
            data: {
                items: activities.map((activity) => ({
                    uuid: activity.uuid,
                    action: activity.action,
                    entity_uuid: activity.entity_uuid,
                    payload: activity.payload,
                    user: toPublicUser(activity.user),
                    created_at: activity.created_at,
                })),
                total,
                page,
                limit,
            },
        };
    }
}
