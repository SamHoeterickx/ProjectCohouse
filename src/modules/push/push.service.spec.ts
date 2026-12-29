import { PushService } from './push.service.js';

const sendNotification = vi.fn();
vi.mock('web-push', () => ({
    setVapidDetails: vi.fn(),
    sendNotification: (...args: unknown[]) => sendNotification(...args),
}));

const config = (values: Record<string, string>) => ({ get: (key: string) => values[key] }) as never;
const keys = { VAPID_PUBLIC_KEY: 'pub', VAPID_PRIVATE_KEY: 'priv', VAPID_SUBJECT: 'mailto:a@b.be' };
const message = { title: 'Kot', body: 'Sam deed iets', url: '/h/1' };

describe('PushService', () => {
    const find = vi.fn();
    const remove = vi.fn();

    beforeEach(() => {
        sendNotification.mockReset();
        find.mockReset();
        remove.mockReset();
    });

    it('does nothing without VAPID keys', async () => {
        const service = new PushService({ find, delete: remove } as never, config({}));

        await service.sendToUsers(['u1'], message);

        expect(find).not.toHaveBeenCalled();
        expect(service.getPublicKey().data).toEqual({ enabled: false, public_key: null });
    });

    it('sends to every device of the recipients', async () => {
        find.mockResolvedValue([
            { uuid: 's1', endpoint: 'https://push/1', p256dh: 'k1', auth: 'a1' },
            { uuid: 's2', endpoint: 'https://push/2', p256dh: 'k2', auth: 'a2' },
        ]);
        const service = new PushService({ find, delete: remove } as never, config(keys));

        await service.sendToUsers(['u1', 'u2'], message);

        expect(sendNotification).toHaveBeenCalledTimes(2);
        expect(sendNotification.mock.calls[0][1]).toBe(JSON.stringify(message));
    });

    it('adds the unread total of the receiver as badge', async () => {
        find.mockResolvedValue([
            { uuid: 's1', endpoint: 'https://push/1', p256dh: 'k1', auth: 'a1', user: { uuid: 'u1' } },
            { uuid: 's2', endpoint: 'https://push/2', p256dh: 'k2', auth: 'a2', user: { uuid: 'u2' } },
        ]);
        const service = new PushService({ find, delete: remove } as never, config(keys));

        await service.sendToUsers(['u1', 'u2'], message, new Map([['u1', 3]]));

        expect(sendNotification.mock.calls[0][1]).toBe(JSON.stringify({ ...message, badge: 3 }));
        expect(sendNotification.mock.calls[1][1]).toBe(JSON.stringify(message));
    });

    it('drops a subscription the push service reports as gone, and survives other failures', async () => {
        find.mockResolvedValue([
            { uuid: 'gone', endpoint: 'https://push/1', p256dh: 'k1', auth: 'a1' },
            { uuid: 'flaky', endpoint: 'https://push/2', p256dh: 'k2', auth: 'a2' },
        ]);
        sendNotification
            .mockRejectedValueOnce(Object.assign(new Error('gone'), { statusCode: 410 }))
            .mockRejectedValueOnce(Object.assign(new Error('boom'), { statusCode: 500 }));
        const service = new PushService({ find, delete: remove } as never, config(keys));

        await expect(service.sendToUsers(['u1'], message)).resolves.toBeUndefined();

        expect(remove).toHaveBeenCalledTimes(1);
        expect(remove).toHaveBeenCalledWith('gone');
    });
});
