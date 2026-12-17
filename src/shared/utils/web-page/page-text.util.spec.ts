import { describe, expect, it } from 'vitest';
import { pageToRecipeText } from './page-text.util.js';

describe('pageToRecipeText', () => {
    it('prefers the schema.org recipe when the page has one', () => {
        const html = `<html><head><script type="application/ld+json">${JSON.stringify({
            '@graph': [{ '@type': 'WebSite' }, {
                '@type': ['Recipe'],
                name: 'Pasta &amp; pesto',
                recipeYield: '4',
                recipeIngredient: ['200 g pasta', '3 el pesto'],
                recipeInstructions: [{ '@type': 'HowToStep', text: 'Kook de pasta.' }, { '@type': 'HowToSection', itemListElement: [{ '@type': 'HowToStep', text: 'Meng met pesto.' }] }],
            }],
        })}</script></head><body>noise</body></html>`;

        const text = pageToRecipeText(html)!;
        expect(text).toContain('Pasta & pesto');
        expect(text).toContain('- 200 g pasta');
        expect(text).toContain('1. Kook de pasta.');
        expect(text).toContain('2. Meng met pesto.');
        expect(text).not.toContain('noise');
    });

    it('falls back to the visible text without scripts and styles', () => {
        const html = `<html><head><title>Soep</title><style>.a{}</style></head><body><nav>Menu</nav><script>var x=1</script>
            <h1>Tomatensoep</h1><ul><li>1 kg tomaten</li><li>1 ui</li></ul><p>Snijd alles fijn en laat een half uur sudderen op laag vuur, serveer warm.</p></body></html>`;

        const text = pageToRecipeText(html)!;
        expect(text).toContain('Tomatensoep');
        expect(text).toContain('1 kg tomaten');
        expect(text).not.toContain('var x');
        expect(text).not.toContain('Menu');
    });

    it('returns null for an empty app shell', () => {
        expect(pageToRecipeText('<html><head><title>Check out this chat</title></head><body><a href="/">Check out this chat</a></body></html>')).toBeNull();
    });
});
