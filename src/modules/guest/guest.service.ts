import { randomUUID } from 'node:crypto';
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

// ___ENTITY___
import { User } from '../user/entity/user.entity.js';
import { ExpenseSplit } from '../expense/entity/expense-split.entity.js';
import { Settlement } from '../settlement/entity/settlement.entity.js';

// ___SERVICE___
import { HouseAccessService } from '../../shared/utils/house-access/house-access.service.js';

// ___DTO___
import { CreateGuestDto } from './dto/create-guest.dto.js';

/**
 * Guests are people who eat along now and then. They are stored as login-less users bound to one house,
 * so they can take part in expense splits and settlements and show up in the balances.
 */
@Injectable()
export class GuestService {

    constructor(
        @InjectRepository(User) private readonly userRepository: Repository<User>,
        @InjectRepository(ExpenseSplit) private readonly splitRepository: Repository<ExpenseSplit>,
        @InjectRepository(Settlement) private readonly settlementRepository: Repository<Settlement>,
        private readonly houseAccessService: HouseAccessService,
    ) {}

    public async list(houseUuid: string) {
        const guests = await this.houseAccessService.getGuests(houseUuid);

        return {
            message: 'Guests retrieved successfully',
            data: guests.map((guest) => ({ uuid: guest.uuid, name: guest.name })),
        };
    }

    public async create(houseUuid: string, dto: CreateGuestDto) {
        const name = dto.name.trim();
        const guests = await this.houseAccessService.getGuests(houseUuid);

        // Re-adding a name that already exists returns that guest instead of a lookalike.
        const existing = guests.find((guest) => guest.name.toLowerCase() === name.toLowerCase());
        if (existing) {
            return { message: 'Guest already exists', data: { uuid: existing.uuid, name: existing.name } };
        }

        const saved = await this.userRepository.save(this.userRepository.create({
            name,
            // Unusable credentials: the placeholder address is not a valid mailbox and '!' is not a password hash.
            email: `guest-${randomUUID()}@guest.invalid`,
            password: '!',
            is_guest: true,
            guest_house: { uuid: houseUuid },
        }));

        return { message: 'Guest created successfully', data: { uuid: saved.uuid, name: saved.name } };
    }

    /** A guest that already appears in expenses or settlements stays, so history and balances keep adding up. */
    public async remove(houseUuid: string, guestUuid: string) {
        const guest = await this.userRepository.findOne({
            where: { uuid: guestUuid, is_guest: true, guest_house: { uuid: houseUuid } },
        });

        if (!guest) {
            throw new NotFoundException(`No guest found with uuid: ${guestUuid}`);
        }

        const [splits, settlements] = await Promise.all([
            this.splitRepository.count({ where: { user: { uuid: guestUuid } } }),
            this.settlementRepository.count({ where: [{ from_user: { uuid: guestUuid } }, { to_user: { uuid: guestUuid } }] }),
        ]);

        if (splits + settlements > 0) {
            throw new ConflictException('This guest is part of expenses or settlements and cannot be removed');
        }

        await this.userRepository.delete(guest.uuid);

        return { message: 'Guest deleted successfully' };
    }
}
