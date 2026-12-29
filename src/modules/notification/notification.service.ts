import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';

// ___ENTITY___
import { Notification } from './entity/notification.entity.js';

// ___SERVICE___
import { HouseAccessService } from '../../shared/utils/house-access/house-access.service.js';

// ___DTO___
import { NotificationFilterDto } from './dto/notification-filter.dto.js';

// ___CONST___
import { E_ACTIVITY_ACTION } from '../../shared/const/enum.js';
import { shouldNotify } from './notification.policy.js';

// ___MAPPER___
import { toPublicUser } from '../../shared/mappers/user.mapper.js';

@Injectable()
export class NotificationService {

    constructor(
        @InjectRepository(Notification) private readonly notificationRepository: Repository<Notification>,
        private readonly houseAccessService: HouseAccessService,
    ) {}

    /**
     * Creates a notification for every housemate except the one who did the action. Returns who was notified.
     * With `audience`, only those housemates are notified (e.g. the people in an expense).
     */
    public async notifyHouse(
        houseUuid: string,
        activityUuid: string,
        actorUuid: string | null,
        action: E_ACTIVITY_ACTION,
        audience?: string[],
    ): Promise<string[]> {
        if (!shouldNotify(action)) {
            return [];
        }

        const members = await this.houseAccessService.getMembers(houseUuid);
        const wanted = audience ? new Set(audience) : null;
        const recipients = members.filter((membership) =>
            membership.user.uuid !== actorUuid && (!wanted || wanted.has(membership.user.uuid)));

        if (recipients.length === 0) {
            return [];
        }

        await this.notificationRepository.insert(recipients.map((membership) => ({
            user: { uuid: membership.user.uuid },
            house: { uuid: houseUuid },
            activity: { uuid: activityUuid },
        })));

        return recipients.map((membership) => membership.user.uuid);
    }

    public async list(userUuid: string, filter: NotificationFilterDto) {
        const [notifications, total] = await this.notificationRepository.findAndCount({
            where: {
                user: { uuid: userUuid },
                ...(filter.house_uuid ? { house: { uuid: filter.house_uuid } } : {}),
                ...(filter.unread ? { read_at: IsNull() } : {}),
            },
            relations: { house: true, activity: { user: true } },
            order: { created_at: 'DESC' },
            skip: (filter.page - 1) * filter.limit,
            take: filter.limit,
        });

        return {
            message: 'Notifications retrieved successfully',
            data: {
                items: notifications.map((notification) => ({
                    uuid: notification.uuid,
                    house: { uuid: notification.house.uuid, name: notification.house.name },
                    action: notification.activity.action,
                    entity_uuid: notification.activity.entity_uuid,
                    payload: notification.activity.payload,
                    actor: toPublicUser(notification.activity.user),
                    read: notification.read_at !== null,
                    read_at: notification.read_at,
                    created_at: notification.created_at,
                })),
                total,
                page: filter.page,
                limit: filter.limit,
            },
        };
    }

    public async unreadCount(userUuid: string, houseUuid?: string) {
        const count = await this.notificationRepository.count({
            where: {
                user: { uuid: userUuid },
                read_at: IsNull(),
                ...(houseUuid ? { house: { uuid: houseUuid } } : {}),
            },
        });

        return {
            message: 'Unread notifications counted successfully',
            data: { count },
        };
    }

    /** Unread total per user over all their houses: the app has one icon, so one number. */
    public async unreadTotals(userUuids: string[]): Promise<Map<string, number>> {
        const totals = await Promise.all(userUuids.map(async (userUuid) => {
            const count = await this.notificationRepository.count({
                where: { user: { uuid: userUuid }, read_at: IsNull() },
            });

            return [userUuid, count] as const;
        }));

        return new Map(totals);
    }

    public async markRead(userUuid: string, uuid: string) {
        // Scoped to the owner so one user can never touch another user's notification.
        const notification = await this.notificationRepository.findOne({
            where: { uuid, user: { uuid: userUuid } },
        });

        if (!notification) {
            throw new NotFoundException(`No notification found with uuid: ${uuid}`);
        }

        if (notification.read_at === null) {
            await this.notificationRepository.update(uuid, { read_at: new Date() });
        }

        return {
            message: 'Notification marked as read',
        };
    }

    public async markAllRead(userUuid: string, houseUuid?: string) {
        const result = await this.notificationRepository.update(
            {
                user: { uuid: userUuid },
                read_at: IsNull(),
                ...(houseUuid ? { house: { uuid: houseUuid } } : {}),
            },
            { read_at: new Date() },
        );

        return {
            message: 'Notifications marked as read',
            data: { updated: result.affected ?? 0 },
        };
    }
}
