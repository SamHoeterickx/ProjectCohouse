import { ShoppingListService } from './shopping-list.service.js';

const dto = { uuid: 'item-1', name: 'melk' };
const existing = { uuid: 'item-1', name: 'havermelk', house: { uuid: 'house-1' }, added_by: null, checked_by: null };

describe('ShoppingListService create with a client uuid', () => {
    const findOne = vi.fn();
    const insert = vi.fn();
    const log = vi.fn();
    const service = new ShoppingListService(
        { findOne, insert, create: (item: object) => item } as never,
        { log } as never,
        {} as never,
    );

    beforeEach(() => {
        findOne.mockReset();
        insert.mockReset();
        log.mockReset();
    });

    it('returns the current item on a repeat, without adding or notifying again', async () => {
        findOne.mockResolvedValue(existing);

        const result = await service.create('house-1', dto, 'user-1');

        expect(result.data.name).toBe('havermelk');
        expect(insert).not.toHaveBeenCalled();
        expect(log).not.toHaveBeenCalled();
    });

    it('refuses an id that belongs to another house', async () => {
        findOne.mockResolvedValue(existing);

        await expect(service.create('house-2', dto, 'user-1')).rejects.toThrow('already exists');
        expect(insert).not.toHaveBeenCalled();
    });

    it('inserts with the chosen id when it is free', async () => {
        findOne.mockResolvedValueOnce(null).mockResolvedValueOnce(existing);

        await service.create('house-1', dto, 'user-1');

        expect(insert).toHaveBeenCalledWith(expect.objectContaining({ uuid: 'item-1' }));
        expect(log).toHaveBeenCalledTimes(1);
    });
});
