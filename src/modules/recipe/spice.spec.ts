import { describe, expect, it } from 'vitest';
import { isSpice } from './spice.js';

describe('isSpice', () => {
    it.each(['zout', 'Zwarte peper', 'cayennepeper', 'Italiaanse kruiden', 'paprikapoeder', 'komijn', 'currypoeder', 'tijm', 'knoflookpoeder', 'chilivlokken'])('%s is a spice', (name) => {
        expect(isSpice(name)).toBe(true);
    });

    it.each(['paprika', 'ui', 'knoflook', 'tomaat', 'bakpoeder', 'kipfilet', 'gember', 'koriander', 'pasta', 'room'])('%s is not a spice', (name) => {
        expect(isSpice(name)).toBe(false);
    });
});
