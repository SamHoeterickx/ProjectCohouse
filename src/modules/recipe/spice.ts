/**
 * Recognises spices, dried herbs and seasoning mixes by ingredient name, so "add recipe to shopping list"
 * can leave out what people already have in the cupboard. Mirrors the frontend's `features/recipes/spice.ts`.
 */
const SPICE_WORDS = [
    'zout', 'zeezout', 'fleur de sel', 'peper', 'kruid', 'kruiden', 'kruidenmix', 'specerij', 'specerijen',
    'komijn', 'kurkuma', 'kaneel', 'nootmuskaat', 'oregano', 'tijm', 'rozemarijn', 'laurier', 'laurierblad',
    'kerrie', 'curry', 'saffraan', 'kardemom', 'kruidnagel', 'steranijs', 'venkelzaad', 'korianderzaad',
    'mosterdzaad', 'ras el hanout', 'garam masala', 'za\'atar', 'sumak', 'piment', 'gedroogde peterselie',
];

const SPICE_POWDERS = ['paprika', 'chili', 'cayenne', 'knoflook', 'ui', 'uien', 'curry', 'kerrie', 'kurkuma', 'kaneel', 'gember', 'komijn', 'koriander'];

const SPICE_PATTERN = new RegExp(
    `(?<![a-z])(?:[a-z]*peper|[a-z]*kruiden|(?:${SPICE_POWDERS.join('|')})(?:poeder|vlokken)|${SPICE_WORDS.join('|')})(?![a-z])`,
);

export function isSpice(name: string): boolean {
    return SPICE_PATTERN.test(name.trim().toLowerCase());
}
