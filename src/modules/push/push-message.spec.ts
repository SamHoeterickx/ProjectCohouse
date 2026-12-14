import { buildPushMessage, pushTarget } from './push-message.js';
import { E_ACTIVITY_ACTION } from '../../shared/const/enum.js';

describe('buildPushMessage', () => {
    it('names the actor and the item', () => {
        const message = buildPushMessage({
            houseName: 'Kot',
            houseUuid: 'h1',
            actorName: 'Sam',
            action: E_ACTIVITY_ACTION.SHOPPING_ITEM_ADDED,
            entityUuid: 'i1',
            payload: { name: 'melk' },
        });

        expect(message).toEqual({ title: 'Kot', body: 'Sam zette "melk" op de boodschappenlijst', url: '/h/h1/shopping-list' });
    });

    it('capitalises when nobody did it (recurring expense)', () => {
        const message = buildPushMessage({
            houseName: 'Kot',
            houseUuid: 'h1',
            actorName: null,
            action: E_ACTIVITY_ACTION.EXPENSE_CREATED,
            entityUuid: 'e1',
            payload: { title: 'Huur' },
        });

        expect(message.body).toBe('Voegde "Huur" toe');
        expect(message.url).toBe('/h/h1/expenses/e1');
    });
});

describe('checked digest', () => {
    const build = (payload: Record<string, unknown>) => buildPushMessage({
        houseName: 'Kot', houseUuid: 'h1', actorName: 'Sam', action: E_ACTIVITY_ACTION.SHOPPING_ITEMS_CHECKED, entityUuid: null, payload,
    });

    it('names a few items, counts many', () => {
        expect(build({ count: 1, names: ['melk'] }).body).toBe('Sam vinkte "melk" af');
        expect(build({ count: 3, names: ['melk', 'brood', 'kaas'] }).body).toBe('Sam vinkte "melk", "brood" en "kaas" af');
        expect(build({ count: 8, names: [] }).body).toBe('Sam vinkte 8 items af');
        expect(build({ count: 8, names: [] }).url).toBe('/h/h1/shopping-list');
    });
});

describe('pushTarget', () => {
    it('opens the recipe, or the list when it was deleted', () => {
        expect(pushTarget('h1', E_ACTIVITY_ACTION.RECIPE_COOKED, 'r1')).toBe('/h/h1/recipes/r1');
        expect(pushTarget('h1', E_ACTIVITY_ACTION.RECIPE_DELETED, 'r1')).toBe('/h/h1/recipes');
        expect(pushTarget('h1', E_ACTIVITY_ACTION.RECIPE_LISTED, 'r1')).toBe('/h/h1/shopping-list');
    });

    it('falls back to the notifications page', () => {
        expect(pushTarget('h1', E_ACTIVITY_ACTION.MEMBER_JOINED, null)).toBe('/h/h1/notifications');
    });
});
