/**
 * Splits "1. Snij … 2. Bak …" into separate steps. Only a text that starts at 1 is treated as a numbered list,
 * and only the next number in line starts a new step, so "kook op stand 6. Laat staan" stays whole.
 */
function splitNumbered(line: string): string[] {
    let rest = line.match(/^(?:stap\s+)?1[.)]\s+(.*)$/i)?.[1];
    if (rest === undefined) return [line];

    const steps: string[] = [];
    for (let next = 2; ; next++) {
        const marker = new RegExp(`\\s+(?:[Ss]tap\\s+)?${next}[.)]\\s+(?=\\p{Lu})`, 'u').exec(rest);
        if (!marker) break;
        steps.push(rest.slice(0, marker.index));
        rest = rest.slice(marker.index + marker[0].length);
    }

    return [...steps, rest];
}

/**
 * Turns the model's steps into stored instructions, one step per line. Also splits an entry that still holds
 * several numbered steps, which models sometimes return despite being asked not to.
 */
export function toInstructions(steps: unknown): string {
    const entries = Array.isArray(steps) ? steps : [steps];

    return entries
        .filter((entry): entry is string => typeof entry === 'string')
        .flatMap((entry) => entry.split('\n'))
        .flatMap((line) => splitNumbered(line.trim()))
        .map((line) => line.trim())
        .filter(Boolean)
        .join('\n');
}
