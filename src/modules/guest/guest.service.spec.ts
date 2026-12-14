import { ConflictException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { GuestService } from './guest.service.js';

function setup(options: { guests?: { uuid: string; name: string }[]; found?: unknown; splits?: number; settlements?: number } = {}) {
    const userRepository = {
        create: vi.fn((value) => value),
        save: vi.fn(async (value) => ({ uuid: 'new-guest', ...value })),
        findOne: vi.fn(async () => options.found ?? null),
        delete: vi.fn(),
    };
    const splitRepository = { count: vi.fn(async () => options.splits ?? 0) };
    const settlementRepository = { count: vi.fn(async () => options.settlements ?? 0) };
    const houseAccess = { getGuests: vi.fn(async () => options.guests ?? []) };

    const service = new GuestService(userRepository as never, splitRepository as never, settlementRepository as never, houseAccess as never);

    return { service, userRepository };
}

describe('GuestService', () => {
    it('creates a login-less guest bound to the house', async () => {
        const { service, userRepository } = setup();

        const result = await service.create('house-1', { name: '  Tom ' });

        expect(result.data).toEqual({ uuid: 'new-guest', name: 'Tom' });
        const saved = userRepository.save.mock.calls[0]![0];
        expect(saved).toMatchObject({ is_guest: true, guest_house: { uuid: 'house-1' }, password: '!' });
        expect(saved.email).toMatch(/@guest\.invalid$/);
    });

    it('returns the existing guest when the name is already taken', async () => {
        const { service, userRepository } = setup({ guests: [{ uuid: 'g1', name: 'Tom' }] });

        const result = await service.create('house-1', { name: 'tom' });

        expect(result.data.uuid).toBe('g1');
        expect(userRepository.save).not.toHaveBeenCalled();
    });

    it('refuses to remove a guest that is part of an expense', async () => {
        const { service, userRepository } = setup({ found: { uuid: 'g1' }, splits: 2 });

        await expect(service.remove('house-1', 'g1')).rejects.toBeInstanceOf(ConflictException);
        expect(userRepository.delete).not.toHaveBeenCalled();
    });

    it('removes an unused guest and 404s on an unknown one', async () => {
        const unused = setup({ found: { uuid: 'g1' } });
        await unused.service.remove('house-1', 'g1');
        expect(unused.userRepository.delete).toHaveBeenCalledWith('g1');

        await expect(setup().service.remove('house-1', 'nope')).rejects.toBeInstanceOf(NotFoundException);
    });
});
