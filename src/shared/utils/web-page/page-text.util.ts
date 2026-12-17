const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'", '#x27': "'" };

function decodeEntities(value: string) {
    return value
        .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
        .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => String.fromCodePoint(parseInt(code, 16)))
        .replace(/&([a-z0-9#]+);/gi, (match, name: string) => ENTITIES[name.toLowerCase()] ?? match);
}

function asArray<T>(value: T | T[] | undefined | null): T[] {
    return value === undefined || value === null ? [] : Array.isArray(value) ? value : [value];
}

function isRecipe(node: unknown): node is Record<string, unknown> {
    if (!node || typeof node !== 'object') return false;
    const type = (node as Record<string, unknown>)['@type'];
    return asArray(type as string | string[]).some((entry) => String(entry).toLowerCase() === 'recipe');
}

function findRecipe(node: unknown): Record<string, unknown> | null {
    if (isRecipe(node)) return node;
    if (Array.isArray(node)) {
        for (const entry of node) {
            const found = findRecipe(entry);
            if (found) return found;
        }
    } else if (node && typeof node === 'object') {
        const graph = (node as Record<string, unknown>)['@graph'];
        if (graph) return findRecipe(graph);
    }
    return null;
}

function instructionLines(value: unknown): string[] {
    return asArray(value as unknown[]).flatMap((entry) => {
        if (typeof entry === 'string') return [decodeEntities(entry.replace(/<[^>]+>/g, ' ')).trim()];
        if (entry && typeof entry === 'object') {
            const step = entry as Record<string, unknown>;
            if (step.itemListElement) return instructionLines(step.itemListElement);
            if (typeof step.text === 'string') return [decodeEntities(step.text).trim()];
            if (typeof step.name === 'string') return [decodeEntities(step.name).trim()];
        }
        return [];
    }).filter(Boolean);
}

/** Recipe sites describe the recipe as schema.org JSON-LD; when present it is far cleaner than the page text. */
function recipeFromJsonLd(html: string): string | null {
    const blocks = html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi);

    for (const block of blocks) {
        let data: unknown;
        try {
            data = JSON.parse(block[1]!.trim());
        } catch {
            continue;
        }

        const recipe = findRecipe(data);
        if (!recipe) continue;

        const text = (value: unknown) => (typeof value === 'string' ? decodeEntities(value).trim() : '');
        const lines = [
            text(recipe.name),
            recipe.recipeYield ? `Personen: ${asArray(recipe.recipeYield as string[]).join(', ')}` : '',
            recipe.totalTime || recipe.prepTime ? `Tijd: ${text(recipe.totalTime) || text(recipe.prepTime)}` : '',
            'Ingrediënten:',
            ...asArray(recipe.recipeIngredient as string[]).map((ingredient) => `- ${text(ingredient)}`),
            'Bereiding:',
            ...instructionLines(recipe.recipeInstructions).map((step, index) => `${index + 1}. ${step}`),
        ].filter(Boolean);

        if (lines.length > 4) return lines.join('\n');
    }

    return null;
}

/** Visible text of an HTML page, without scripts, styles and page chrome. */
function visibleText(html: string): string {
    const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '';

    const body = html
        .replace(/<!--[\s\S]*?-->/g, ' ')
        .replace(/<(script|style|noscript|svg|head|nav|footer|header|form|iframe)[\s\S]*?<\/\1>/gi, ' ')
        .replace(/<\/(p|div|li|ul|ol|h[1-6]|tr|section|article|br)>|<br\s*\/?>/gi, '\n')
        .replace(/<[^>]+>/g, ' ');

    return decodeEntities(`${title}\n${body}`)
        .split('\n')
        .map((line) => line.replace(/\s+/g, ' ').trim())
        .filter(Boolean)
        .join('\n');
}

/**
 * Text of a web page that can be read as a recipe. Returns null when there is nothing to read,
 * e.g. pages that only fill in their content with JavaScript.
 */
export function pageToRecipeText(html: string, maxLength = 10000): string | null {
    const text = (recipeFromJsonLd(html) ?? visibleText(html)).slice(0, maxLength).trim();

    return text.length >= 80 ? text : null;
}
