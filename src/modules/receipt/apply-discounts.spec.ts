import { applyDiscounts } from './apply-discounts.js';

const item = (price: number, discount_in_cents = 0) => ({ price, discount_in_cents });

describe('applyDiscounts', () => {
    it('takes the discounts off when only that makes the items match the total', () => {
        const items = [item(1437, 958), item(229, 34), item(100)];

        expect(applyDiscounts(items, 774).map((entry) => entry.price)).toEqual([479, 195, 100]);
    });

    it('leaves prices that already include the discount', () => {
        const items = [item(479, 958), item(100)];

        expect(applyDiscounts(items, 579)).toEqual(items);
    });

    it('does not guess when neither way adds up, e.g. with a discount on the whole receipt', () => {
        const items = [item(1437, 958), item(100)];

        expect(applyDiscounts(items, 500)).toEqual(items);
    });
});
