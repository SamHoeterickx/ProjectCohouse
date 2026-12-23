import { describe, expect, it, vi } from 'vitest';
import { ShoppingListService } from './shopping-list.service.js';

describe('ShoppingListService.reorder', () => {
    it('places the named items first, keeps the others behind and ignores unknown ids', async () => {
        const find = vi.fn().mockResolvedValue([{ uuid: 'a' }, { uuid: 'b' }, { uuid: 'c' }]);
        const update = vi.fn();
        const service = new ShoppingListService({ find, update } as never, {} as never, {} as never);

        await service.reorder('house', ['b', 'foreign', 'a']);

        expect(update.mock.calls).toEqual([['b', { position: 0 }], ['a', { position: 1 }], ['c', { position: 2 }]]);
    });
});
