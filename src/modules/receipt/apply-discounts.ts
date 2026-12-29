interface IDiscountedItem {
    price: number;
    discount_in_cents: number;
}

/**
 * The scan sometimes returns prices from before the discount. That is certain when the items
 * only add up to the receipt total after taking the discounts off, and only then do we correct it:
 * otherwise the difference would be spread over everyone instead of whoever had the discounted item.
 */
export function applyDiscounts<T extends IDiscountedItem>(items: T[], total: number): T[] {
    const sum = items.reduce((result, item) => result + item.price, 0);
    const discounts = items.reduce((result, item) => result + item.discount_in_cents, 0);

    if (discounts === 0 || sum - discounts !== total) {
        return items;
    }

    return items.map((item) => ({ ...item, price: item.price - item.discount_in_cents }));
}
