import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThan, Repository } from 'typeorm';

// ___ENTITY___
import { ShoppingItem } from './entity/shopping-item.entity.js';

// ___SERVICE___
import { ActivityService } from '../activity/activity.service.js';
import { CheckedDigestService } from './checked-digest.service.js';

// ___DTO___
import { CreateShoppingItemDto } from './dto/create-shopping-item.dto.js';
import { UpdateShoppingItemDto } from './dto/update-shopping-item.dto.js';

// ___CONST___
import { E_ACTIVITY_ACTION } from '../../shared/const/enum.js';

// ___MAPPER___
import { toPublicUser } from '../../shared/mappers/user.mapper.js';

/** Checked items drop off the list (they stay in the database) this long after they were ticked. */
export const CHECKED_ARCHIVE_MS = 2.5 * 60 * 60 * 1000;

@Injectable()
export class ShoppingListService {

    constructor(
        @InjectRepository(ShoppingItem) private readonly shoppingItemRepository: Repository<ShoppingItem>,
        private readonly activityService: ActivityService,
        private readonly checkedDigest: CheckedDigestService,
    ) {}

    /**
     * Stores a hand-picked order for the open items. Unknown ids are ignored; open items that are not
     * named (added by a housemate meanwhile) stay behind the named ones.
     */
    public async reorder(houseUuid: string, uuids: string[]) {
        const open = await this.shoppingItemRepository.find({
            where: { house: { uuid: houseUuid }, checked: false },
            select: { uuid: true, position: true, created_at: true },
            order: { position: { direction: 'ASC', nulls: 'LAST' }, created_at: 'ASC' },
        });

        const openUuids = new Set(open.map((item) => item.uuid));
        const named = uuids.filter((uuid) => openUuids.has(uuid));
        const namedSet = new Set(named);
        const ordered = [...named, ...open.map((item) => item.uuid).filter((uuid) => !namedSet.has(uuid))];

        await Promise.all(ordered.map((uuid, position) => this.shoppingItemRepository.update(uuid, { position })));

        return { message: 'Shopping list reordered successfully' };
    }

    /**
     * Open items first (hand-picked order, then oldest first), checked items after (most recently checked first).
     * Items checked more than CHECKED_ARCHIVE_MS ago are archived: no longer listed or counted.
     */
    public async list(houseUuid: string) {
        const archiveBefore = new Date(Date.now() - CHECKED_ARCHIVE_MS);
        const items = await this.shoppingItemRepository.find({
            where: [
                { house: { uuid: houseUuid }, checked: false },
                { house: { uuid: houseUuid }, checked: true, checked_at: MoreThan(archiveBefore) },
            ],
            relations: { added_by: true, checked_by: true },
            order: { checked: 'ASC', position: { direction: 'ASC', nulls: 'LAST' }, created_at: 'ASC' },
        });

        const open = items.filter((item) => !item.checked);
        const done = items
            .filter((item) => item.checked)
            .sort((a, b) => (b.checked_at?.getTime() ?? 0) - (a.checked_at?.getTime() ?? 0));

        return {
            message: 'Shopping list retrieved successfully',
            data: {
                items: [...open, ...done].map((item) => this.map(item)),
                open_count: open.length,
                checked_count: done.length,
            },
        };
    }

    public async create(houseUuid: string, dto: CreateShoppingItemDto, userUuid: string) {
        if (dto.uuid) {
            // Looked up across all houses: the id is the primary key, and it comes from the client.
            const existing = await this.shoppingItemRepository.findOne({
                where: { uuid: dto.uuid },
                relations: { house: true, added_by: true, checked_by: true },
            });

            if (existing) {
                return this.replayCreate(existing, houseUuid);
            }
        }

        // insert, not save: save would overwrite an existing row that has the same id.
        const item = this.shoppingItemRepository.create({
            uuid: dto.uuid,
            house: { uuid: houseUuid },
            name: dto.name.trim(),
            quantity: dto.quantity ?? 1,
            notes: dto.notes ?? null,
            added_by: { uuid: userUuid },
        });
        await this.shoppingItemRepository.insert(item);

        await this.activityService.log(houseUuid, userUuid, E_ACTIVITY_ACTION.SHOPPING_ITEM_ADDED, item.uuid, {
            name: item.name,
            quantity: item.quantity,
        });

        return {
            message: 'Shopping item created successfully',
            data: this.map(await this.findOneOrFail(houseUuid, item.uuid)),
        };
    }

    /** Answer to a create whose id is already taken, typically an offline add that is sent a second time. */
    private replayCreate(existing: ShoppingItem, houseUuid: string): { message: string; data: ReturnType<ShoppingListService['map']> } {
        // Another house's item is never shown: the caller is only a member of houseUuid.
        if (existing.house.uuid !== houseUuid) {
            throw new ConflictException('A shopping item with this uuid already exists');
        }

        // The current state, even if a housemate changed it since: the first add did succeed.
        // Nothing is logged, so nobody is notified twice.
        return {
            message: 'Shopping item created successfully',
            data: this.map(existing),
        };
    }

    /**
     * Adds several items at once (e.g. a recipe's ingredients) and logs ONE activity, so housemates
     * get one notification instead of one per ingredient. Names already open on the list are skipped.
     */
    public async addMany(
        houseUuid: string,
        entries: { name: string; notes?: string | null }[],
        userUuid: string,
        source: { action: E_ACTIVITY_ACTION; entityUuid: string; payload: Record<string, unknown> },
    ) {
        const open = await this.shoppingItemRepository.find({
            where: { house: { uuid: houseUuid }, checked: false },
            select: { uuid: true, name: true },
        });
        const seen = new Set(open.map((item) => item.name.trim().toLowerCase()));

        const fresh: { name: string; notes: string | null }[] = [];
        for (const entry of entries) {
            const name = entry.name.trim();
            const key = name.toLowerCase();
            if (!name || seen.has(key)) continue;
            seen.add(key);
            fresh.push({ name, notes: entry.notes ?? null });
        }

        if (fresh.length > 0) {
            await this.shoppingItemRepository.insert(fresh.map((entry) => ({
                house: { uuid: houseUuid },
                name: entry.name,
                notes: entry.notes,
                added_by: { uuid: userUuid },
            })));

            await this.activityService.log(houseUuid, userUuid, source.action, source.entityUuid, {
                ...source.payload,
                count: fresh.length,
            });
        }

        return { added: fresh.length, skipped: entries.length - fresh.length };
    }

    public async update(houseUuid: string, uuid: string, dto: UpdateShoppingItemDto, userUuid: string) {
        const item = await this.findOneOrFail(houseUuid, uuid);

        if (dto.name !== undefined) {
            item.name = dto.name.trim();
        }
        if (dto.quantity !== undefined) {
            item.quantity = dto.quantity;
        }
        if (dto.notes !== undefined) {
            item.notes = dto.notes;
        }

        await this.shoppingItemRepository.save(item);

        await this.activityService.log(houseUuid, userUuid, E_ACTIVITY_ACTION.SHOPPING_ITEM_UPDATED, uuid, {
            name: item.name,
            quantity: item.quantity,
        });

        return {
            message: 'Shopping item updated successfully',
            data: this.map(await this.findOneOrFail(houseUuid, uuid)),
        };
    }

    public async setChecked(houseUuid: string, uuid: string, checked: boolean, userUuid: string) {
        const item = await this.findOneOrFail(houseUuid, uuid);

        // Idempotent: two housemates ticking the same item must not log twice.
        if (item.checked !== checked) {
            item.checked = checked;
            item.checked_by = checked ? { uuid: userUuid } as ShoppingItem['checked_by'] : null;
            item.checked_at = checked ? new Date() : null;

            await this.shoppingItemRepository.save(item);

            await this.activityService.log(
                houseUuid,
                userUuid,
                checked ? E_ACTIVITY_ACTION.SHOPPING_ITEM_CHECKED : E_ACTIVITY_ACTION.SHOPPING_ITEM_UNCHECKED,
                uuid,
                { name: item.name },
            );

            if (checked) {
                this.checkedDigest.record(houseUuid, userUuid, item.name);
            } else {
                this.checkedDigest.cancel(houseUuid, userUuid, item.name);
            }
        }

        return {
            message: checked ? 'Shopping item checked' : 'Shopping item unchecked',
            data: this.map(await this.findOneOrFail(houseUuid, uuid)),
        };
    }

    public async remove(houseUuid: string, uuid: string, userUuid: string) {
        const item = await this.findOneOrFail(houseUuid, uuid);

        await this.shoppingItemRepository.delete(item.uuid);

        await this.activityService.log(houseUuid, userUuid, E_ACTIVITY_ACTION.SHOPPING_ITEM_DELETED, uuid, {
            name: item.name,
        });

        return {
            message: 'Shopping item deleted successfully',
        };
    }

    /** Removes every checked item, e.g. after the groceries are put away. */
    public async clearChecked(houseUuid: string, userUuid: string) {
        const result = await this.shoppingItemRepository.delete({
            house: { uuid: houseUuid },
            checked: true,
        });
        const removed = result.affected ?? 0;

        if (removed > 0) {
            await this.activityService.log(houseUuid, userUuid, E_ACTIVITY_ACTION.SHOPPING_LIST_CLEARED, null, {
                count: removed,
            });
        }

        return {
            message: 'Checked items cleared successfully',
            data: { removed },
        };
    }

    private async findOneOrFail(houseUuid: string, uuid: string) {
        const item = await this.shoppingItemRepository.findOne({
            where: { uuid, house: { uuid: houseUuid } },
            relations: { added_by: true, checked_by: true },
        });

        if (!item) {
            throw new NotFoundException(`No shopping item found with uuid: ${uuid}`);
        }

        return item;
    }

    private map(item: ShoppingItem) {
        return {
            uuid: item.uuid,
            name: item.name,
            quantity: item.quantity,
            notes: item.notes,
            checked: item.checked,
            added_by: toPublicUser(item.added_by),
            checked_by: toPublicUser(item.checked_by),
            checked_at: item.checked_at,
            created_at: item.created_at,
            updated_at: item.updated_at,
        };
    }
}
