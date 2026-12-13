import { E_ACTIVITY_ACTION } from '../../shared/const/enum.js';

/** Actions that stay in the activity feed but would only add noise as a notification. */
const SILENT_ACTIONS = new Set<E_ACTIVITY_ACTION>([
    // Ticking items off happens in bursts while someone is in the store.
    E_ACTIVITY_ACTION.SHOPPING_ITEM_CHECKED,
    E_ACTIVITY_ACTION.SHOPPING_ITEM_UNCHECKED,
    // Typo fixes and quantity tweaks are not worth a ping.
    E_ACTIVITY_ACTION.SHOPPING_ITEM_UPDATED,
    // Editing a recipe's wording is not news.
    E_ACTIVITY_ACTION.RECIPE_UPDATED,
]);

/**
 * Decides whether an activity is worth pushing to the other housemates.
 * Every action is logged in the activity feed; this only controls the notification fan-out.
 */
export function shouldNotify(action: E_ACTIVITY_ACTION): boolean {
    return !SILENT_ACTIONS.has(action);
}
