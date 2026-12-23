import { describe, expect, it } from 'vitest';
import { toInstructions } from './recipe-steps.js';

describe('toInstructions', () => {
    it('puts every step on its own line', () => {
        expect(toInstructions(['Snij de ui.', ' Bak de ui. '])).toBe('Snij de ui.\nBak de ui.');
    });

    it('splits numbered steps that arrive as one paragraph', () => {
        expect(toInstructions('1. Snij de ui. 2. Bak ze 5 min. 3) Voeg water toe.'))
            .toBe('Snij de ui.\nBak ze 5 min.\nVoeg water toe.');
    });

    it('leaves quantities inside a step alone', () => {
        expect(toInstructions(['Voeg 1.5 l water toe en kook op stand 6. Laat 10 min staan.']))
            .toBe('Voeg 1.5 l water toe en kook op stand 6. Laat 10 min staan.');
    });

    it('ignores anything that is not text', () => {
        expect(toInstructions(undefined)).toBe('');
        expect(toInstructions([1, null, 'Klaar.'])).toBe('Klaar.');
    });
});
