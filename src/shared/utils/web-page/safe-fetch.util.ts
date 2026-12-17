import { lookup as dnsLookup } from 'node:dns';
import { request as httpRequest } from 'node:http';
import { request as httpsRequest } from 'node:https';
import { isIP } from 'node:net';
import { createBrotliDecompress, createGunzip, createInflate } from 'node:zlib';
import type { LookupAddress } from 'node:dns';
import type { IncomingMessage } from 'node:http';
import type { Readable } from 'node:stream';

export class UnsafeUrlError extends Error {}
export class PageFetchError extends Error {}

const MAX_BYTES = 1_500_000;
const MAX_REDIRECTS = 3;
const TIMEOUT_MS = 8_000;

/** True for loopback, private, link-local, CGNAT, multicast, metadata and other non-public addresses. */
export function isPrivateAddress(address: string): boolean {
    const mapped = address.toLowerCase().match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) {
        return isPrivateAddress(mapped[1]!);
    }

    if (isIP(address) === 4) {
        const [a, b] = address.split('.').map(Number) as [number, number];
        return a === 0 || a === 10 || a === 127
            || (a === 100 && b >= 64 && b <= 127)
            || (a === 169 && b === 254)
            || (a === 172 && b >= 16 && b <= 31)
            || (a === 192 && b === 168)
            || (a === 192 && b === 0)
            || (a === 198 && (b === 18 || b === 19))
            || a >= 224;
    }

    if (isIP(address) === 6) {
        const lower = address.toLowerCase();
        return lower === '::' || lower === '::1'
            || lower.startsWith('fc') || lower.startsWith('fd')
            || lower.startsWith('fe8') || lower.startsWith('fe9') || lower.startsWith('fea') || lower.startsWith('feb')
            || lower.startsWith('ff');
    }

    return true;
}

/** Only plain public http(s) URLs: no credentials, no odd ports, no IP literals that point inward. */
export function assertPublicUrl(raw: string): URL {
    let url: URL;
    try {
        url = new URL(raw);
    } catch {
        throw new UnsafeUrlError('This is not a valid link');
    }

    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
        throw new UnsafeUrlError('Only http and https links are supported');
    }
    if (url.username || url.password) {
        throw new UnsafeUrlError('Links with a username or password are not supported');
    }
    if (url.port && url.port !== '80' && url.port !== '443') {
        throw new UnsafeUrlError('This port is not supported');
    }

    const host = url.hostname.replace(/^\[|\]$/g, '');
    if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) {
        throw new UnsafeUrlError('This address is not allowed');
    }
    if (isIP(host) && isPrivateAddress(host)) {
        throw new UnsafeUrlError('This address is not allowed');
    }

    return url;
}

/**
 * DNS lookup that refuses non-public addresses. Used as the socket's own `lookup`, so the address that is
 * checked is the address that is connected to (no gap for DNS rebinding between check and connect).
 */
function publicLookup(
    hostname: string,
    options: { all?: boolean },
    callback: (error: NodeJS.ErrnoException | null, address?: string | LookupAddress[], family?: number) => void,
) {
    dnsLookup(hostname, { ...options, all: true }, (error, addresses) => {
        if (error) {
            callback(error);
            return;
        }
        const list = addresses as LookupAddress[];
        if (list.length === 0 || list.some((entry) => isPrivateAddress(entry.address))) {
            callback(new UnsafeUrlError('This address is not allowed') as NodeJS.ErrnoException);
            return;
        }
        if (options.all) {
            callback(null, list);
        } else {
            callback(null, list[0]!.address, list[0]!.family);
        }
    });
}

function decode(response: IncomingMessage): Readable {
    switch ((response.headers['content-encoding'] ?? '').toLowerCase()) {
        case 'gzip': return response.pipe(createGunzip());
        case 'deflate': return response.pipe(createInflate());
        case 'br': return response.pipe(createBrotliDecompress());
        default: return response;
    }
}

function get(url: URL): Promise<{ status: number; location?: string; contentType: string; body: string }> {
    return new Promise((resolve, reject) => {
        const send = url.protocol === 'https:' ? httpsRequest : httpRequest;
        const req = send(url, {
            method: 'GET',
            lookup: publicLookup as never,
            timeout: TIMEOUT_MS,
            headers: {
                'User-Agent': 'Mozilla/5.0 (compatible; CohouseRecipeReader/1.0)',
                Accept: 'text/html,application/xhtml+xml',
                'Accept-Encoding': 'gzip, deflate, br',
                'Accept-Language': 'nl,en;q=0.8',
            },
        }, (response) => {
            const status = response.statusCode ?? 0;
            const contentType = String(response.headers['content-type'] ?? '');

            if (status >= 300 && status < 400) {
                response.resume();
                resolve({ status, location: response.headers.location, contentType, body: '' });
                return;
            }

            const chunks: Buffer[] = [];
            let size = 0;
            const stream = decode(response);
            stream.on('data', (chunk: Buffer) => {
                size += chunk.length;
                if (size > MAX_BYTES) {
                    req.destroy(new PageFetchError('This page is too large'));
                    return;
                }
                chunks.push(chunk);
            });
            stream.on('end', () => resolve({ status, contentType, body: Buffer.concat(chunks).toString('utf8') }));
            stream.on('error', reject);
        });

        req.on('timeout', () => req.destroy(new PageFetchError('The page took too long to load')));
        req.on('error', reject);
        req.end();
    });
}

/** Downloads a public web page as text. Redirects are followed (max 3), each hop validated again. */
export async function fetchPublicPage(raw: string): Promise<string> {
    let url = assertPublicUrl(raw);

    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
        let result;
        try {
            result = await get(url);
        } catch (error) {
            if (error instanceof UnsafeUrlError || error instanceof PageFetchError) {
                throw error;
            }
            throw new PageFetchError('The page could not be loaded');
        }

        if (result.status >= 300 && result.status < 400 && result.location) {
            url = assertPublicUrl(new URL(result.location, url).toString());
            continue;
        }
        if (result.status < 200 || result.status >= 300) {
            throw new PageFetchError(`The page answered with status ${result.status}`);
        }
        if (!/html|xml|text\/plain/i.test(result.contentType)) {
            throw new PageFetchError('This link is not a web page');
        }

        return result.body;
    }

    throw new PageFetchError('Too many redirects');
}
