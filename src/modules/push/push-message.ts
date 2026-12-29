import { E_ACTIVITY_ACTION } from '../../shared/const/enum.js';

export interface IPushMessage {
    title: string;
    body: string;
    /** Path inside the app that opens when the notification is tapped. */
    url: string;
    /** Unread notifications of the receiver, shown as a number on the app icon. */
    badge?: number;
}

function describeChecked(data: Record<string, unknown>): string {
    const names = Array.isArray(data.names) ? data.names.filter((name): name is string => typeof name === 'string') : [];
    const count = typeof data.count === 'number' ? data.count : names.length;

    // Names are only kept for the first few items; with more, a count reads better.
    if (count > 0 && names.length === count && count <= 3) {
        const quoted = names.map((name) => `"${name}"`);
        const list = quoted.length > 1 ? `${quoted.slice(0, -1).join(', ')} en ${quoted[quoted.length - 1]}` : quoted[0];
        return `vinkte ${list} af`;
    }

    return `vinkte ${count} items af`;
}

/** One-line Dutch summary of an activity, e.g. `zette "melk" op de boodschappenlijst`. */
export function describeActivity(action: E_ACTIVITY_ACTION, payload: Record<string, unknown> | null | undefined): string {
    const data = payload ?? {};
    const item = typeof data.name === 'string' ? `"${data.name}"` : 'een item';
    const title = typeof data.title === 'string' ? `"${data.title}"` : '';

    switch (action) {
        case E_ACTIVITY_ACTION.SHOPPING_ITEM_ADDED: return `zette ${item} op de boodschappenlijst`;
        case E_ACTIVITY_ACTION.SHOPPING_ITEM_UPDATED: return `paste ${item} aan`;
        case E_ACTIVITY_ACTION.SHOPPING_ITEM_CHECKED: return `vinkte ${item} af`;
        case E_ACTIVITY_ACTION.SHOPPING_ITEM_UNCHECKED: return `zette ${item} terug op de lijst`;
        case E_ACTIVITY_ACTION.SHOPPING_ITEM_DELETED: return `haalde ${item} van de lijst`;
        case E_ACTIVITY_ACTION.SHOPPING_LIST_CLEARED: return 'ruimde de afgevinkte items op';
        case E_ACTIVITY_ACTION.SHOPPING_ITEMS_CHECKED: return describeChecked(data);
        case E_ACTIVITY_ACTION.RECIPE_ADDED: return `voegde het recept ${title} toe`;
        case E_ACTIVITY_ACTION.RECIPE_UPDATED: return `paste het recept ${title} aan`;
        case E_ACTIVITY_ACTION.RECIPE_DELETED: return `verwijderde het recept ${title}`;
        case E_ACTIVITY_ACTION.RECIPE_COOKED: return `kookte ${title}`;
        case E_ACTIVITY_ACTION.RECIPE_LISTED: return `zette de ingrediënten van ${title} op de lijst`;
        case E_ACTIVITY_ACTION.EXPENSE_CREATED: return `voegde ${title} toe`;
        case E_ACTIVITY_ACTION.EXPENSE_UPDATED: return `paste ${title} aan`;
        case E_ACTIVITY_ACTION.EXPENSE_DELETED: return `verwijderde ${title}`;
        case E_ACTIVITY_ACTION.SETTLEMENT_CREATED: return 'registreerde een terugbetaling';
        case E_ACTIVITY_ACTION.SETTLEMENT_DELETED: return 'verwijderde een terugbetaling';
        case E_ACTIVITY_ACTION.RECURRING_CREATED: return `maakte de vaste kost ${title} aan`;
        case E_ACTIVITY_ACTION.RECURRING_UPDATED: return `paste de vaste kost ${title} aan`;
        case E_ACTIVITY_ACTION.RECURRING_DELETED: return `stopte de vaste kost ${title}`;
        case E_ACTIVITY_ACTION.HOUSE_CREATED: return 'maakte het huis aan';
        case E_ACTIVITY_ACTION.HOUSE_UPDATED: return 'paste de gegevens van het huis aan';
        case E_ACTIVITY_ACTION.MEMBER_JOINED: return 'kwam in het huis';
        case E_ACTIVITY_ACTION.MEMBER_LEFT: return 'verliet het huis';
        case E_ACTIVITY_ACTION.MEMBER_REMOVED: return 'verwijderde een huisgenoot';
        case E_ACTIVITY_ACTION.MEMBER_ROLE_CHANGED: return 'wijzigde een rol';
    }
}

/** Where tapping the notification should land. Falls back to the notifications page. */
export function pushTarget(houseUuid: string, action: E_ACTIVITY_ACTION, entityUuid: string | null | undefined): string {
    const house = `/h/${houseUuid}`;

    if (action === E_ACTIVITY_ACTION.RECIPE_LISTED || action.startsWith('shopping_')) {
        return `${house}/shopping-list`;
    }
    if (action === E_ACTIVITY_ACTION.RECIPE_DELETED) {
        return `${house}/recipes`;
    }
    if (action.startsWith('recipe_') && entityUuid) {
        return `${house}/recipes/${entityUuid}`;
    }
    if (action === E_ACTIVITY_ACTION.EXPENSE_CREATED || action === E_ACTIVITY_ACTION.EXPENSE_UPDATED) {
        return entityUuid ? `${house}/expenses/${entityUuid}` : house;
    }
    if (action.startsWith('settlement_')) {
        return `${house}/balances`;
    }

    return `${house}/notifications`;
}

export function buildPushMessage(args: {
    houseName: string;
    houseUuid: string;
    actorName: string | null;
    action: E_ACTIVITY_ACTION;
    entityUuid: string | null | undefined;
    payload: Record<string, unknown> | null | undefined;
}): IPushMessage {
    const what = describeActivity(args.action, args.payload);

    return {
        title: args.houseName,
        body: args.actorName ? `${args.actorName} ${what}` : what.charAt(0).toUpperCase() + what.slice(1),
        url: pushTarget(args.houseUuid, args.action, args.entityUuid),
    };
}
