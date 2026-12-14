import { CHECKED_DIGEST_WINDOW_MS, CheckedDigestService } from './checked-digest.service.js';
import { E_ACTIVITY_ACTION } from '../../shared/const/enum.js';

describe('CheckedDigestService', () => {
    const log = vi.fn();
    let service: CheckedDigestService;

    beforeEach(() => {
        vi.useFakeTimers();
        log.mockReset();
        service = new CheckedDigestService({ log } as never);
    });

    afterEach(() => {
        service.onModuleDestroy();
        vi.useRealTimers();
    });

    it('sends one digest after the window, however many items were checked', async () => {
        service.record('h', 'u', 'melk');
        service.record('h', 'u', 'brood');

        await vi.advanceTimersByTimeAsync(CHECKED_DIGEST_WINDOW_MS - 1);
        expect(log).not.toHaveBeenCalled();

        await vi.advanceTimersByTimeAsync(1);
        expect(log).toHaveBeenCalledTimes(1);
        expect(log).toHaveBeenCalledWith('h', 'u', E_ACTIVITY_ACTION.SHOPPING_ITEMS_CHECKED, null, { count: 2, names: ['melk', 'brood'] });
    });

    it('lists no names for large batches', async () => {
        for (const name of ['a', 'b', 'c', 'd']) service.record('h', 'u', name);

        await vi.advanceTimersByTimeAsync(CHECKED_DIGEST_WINDOW_MS);

        expect(log).toHaveBeenCalledWith('h', 'u', E_ACTIVITY_ACTION.SHOPPING_ITEMS_CHECKED, null, { count: 4, names: [] });
    });

    it('keeps people and houses apart', async () => {
        service.record('h', 'sam', 'melk');
        service.record('h', 'eva', 'kaas');

        await vi.advanceTimersByTimeAsync(CHECKED_DIGEST_WINDOW_MS);

        expect(log).toHaveBeenCalledTimes(2);
    });

    it('drops an item that was un-checked within the window, and sends nothing when none are left', async () => {
        service.record('h', 'u', 'melk');
        service.cancel('h', 'u', 'melk');

        await vi.advanceTimersByTimeAsync(CHECKED_DIGEST_WINDOW_MS);

        expect(log).not.toHaveBeenCalled();
    });

    it('starts a new window after a digest was sent', async () => {
        service.record('h', 'u', 'melk');
        await vi.advanceTimersByTimeAsync(CHECKED_DIGEST_WINDOW_MS);
        service.record('h', 'u', 'kaas');
        await vi.advanceTimersByTimeAsync(CHECKED_DIGEST_WINDOW_MS);

        expect(log).toHaveBeenCalledTimes(2);
    });

    it('does not throw when logging fails', async () => {
        log.mockRejectedValue(new Error('db down'));
        service.record('h', 'u', 'melk');

        await expect(vi.advanceTimersByTimeAsync(CHECKED_DIGEST_WINDOW_MS)).resolves.not.toThrow();
    });
});
