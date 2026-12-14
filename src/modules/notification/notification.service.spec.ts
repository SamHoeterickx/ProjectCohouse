import { NotificationService } from './notification.service.js';
import { E_ACTIVITY_ACTION } from '../../shared/const/enum.js';

describe('NotificationService', () => {
    const insert = vi.fn();
    const getMembers = vi.fn();
    let service: NotificationService;

    beforeEach(() => {
        insert.mockReset();
        getMembers.mockReset();
        service = new NotificationService({ insert } as never, { getMembers } as never);
    });

    it('notifies every housemate except the actor', async () => {
        getMembers.mockResolvedValue([
            { user: { uuid: 'actor' } },
            { user: { uuid: 'mate-1' } },
            { user: { uuid: 'mate-2' } },
        ]);

        await service.notifyHouse('house', 'activity', 'actor', E_ACTIVITY_ACTION.SHOPPING_ITEM_ADDED);

        expect(insert).toHaveBeenCalledWith([
            { user: { uuid: 'mate-1' }, house: { uuid: 'house' }, activity: { uuid: 'activity' } },
            { user: { uuid: 'mate-2' }, house: { uuid: 'house' }, activity: { uuid: 'activity' } },
        ]);
    });

    it('does not insert when the actor is the only member', async () => {
        getMembers.mockResolvedValue([{ user: { uuid: 'actor' } }]);

        await service.notifyHouse('house', 'activity', 'actor', E_ACTIVITY_ACTION.EXPENSE_CREATED);

        expect(insert).not.toHaveBeenCalled();
    });

    it('notifies all members when the activity has no actor', async () => {
        getMembers.mockResolvedValue([{ user: { uuid: 'mate-1' } }]);

        await service.notifyHouse('house', 'activity', null, E_ACTIVITY_ACTION.RECURRING_CREATED);

        expect(insert).toHaveBeenCalledTimes(1);
    });

    it('only notifies the audience when one is given', async () => {
        getMembers.mockResolvedValue([
            { user: { uuid: 'actor' } },
            { user: { uuid: 'jannes' } },
            { user: { uuid: 'eva' } },
        ]);

        const notified = await service.notifyHouse('house', 'activity', 'actor', E_ACTIVITY_ACTION.EXPENSE_UPDATED, ['actor', 'jannes']);

        expect(notified).toEqual(['jannes']);
        expect(insert).toHaveBeenCalledWith([
            { user: { uuid: 'jannes' }, house: { uuid: 'house' }, activity: { uuid: 'activity' } },
        ]);
    });

    it('notifies nobody for an empty audience', async () => {
        getMembers.mockResolvedValue([{ user: { uuid: 'jannes' } }]);

        await service.notifyHouse('house', 'activity', 'actor', E_ACTIVITY_ACTION.EXPENSE_UPDATED, []);

        expect(insert).not.toHaveBeenCalled();
    });
});
