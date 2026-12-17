import { describe, expect, it } from 'vitest';
import { assertPublicUrl, isPrivateAddress, UnsafeUrlError } from './safe-fetch.util.js';

describe('isPrivateAddress', () => {
    it.each(['127.0.0.1', '10.1.2.3', '172.16.0.1', '172.31.255.255', '192.168.1.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '224.0.0.1', '::1', 'fd12::1', 'fe80::1', '::ffff:127.0.0.1', '::ffff:10.0.0.1'])('%s is private', (address) => {
        expect(isPrivateAddress(address)).toBe(true);
    });

    it.each(['8.8.8.8', '1.1.1.1', '172.32.0.1', '93.184.216.34', '2606:4700:4700::1111'])('%s is public', (address) => {
        expect(isPrivateAddress(address)).toBe(false);
    });
});

describe('assertPublicUrl', () => {
    it('accepts a normal https page', () => {
        expect(assertPublicUrl('https://example.com/recept/pasta?x=1').hostname).toBe('example.com');
    });

    it.each([
        'ftp://example.com/x',
        'file:///etc/passwd',
        'http://localhost:3000',
        'http://127.0.0.1/admin',
        'http://[::1]/',
        'http://169.254.169.254/latest/meta-data',
        'http://10.0.0.5',
        'https://user:pass@example.com',
        'https://example.com:8443',
        'http://printer.local',
        'not a url',
    ])('rejects %s', (link) => {
        expect(() => assertPublicUrl(link)).toThrow(UnsafeUrlError);
    });
});
