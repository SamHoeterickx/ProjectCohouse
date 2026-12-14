import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';

// ___SERVICE___
import { ActivityService } from '../activity/activity.service.js';

// ___CONST___
import { E_ACTIVITY_ACTION } from '../../shared/const/enum.js';

/** One notification per person per window, instead of one per checked item. */
export const CHECKED_DIGEST_WINDOW_MS = 5 * 60 * 1000;
/** Names are only listed for small batches; the activity row stays small. */
const MAX_NAMES = 3;

interface Batch {
    houseUuid: string;
    userUuid: string;
    names: string[];
    timer: NodeJS.Timeout;
}

/**
 * Collects checked items in memory and logs a single activity when the window ends.
 * Trade-off: the buffer lives in this process, so a restart inside the window drops that
 * digest. The checks themselves are already saved and logged (silently); only the push is lost.
 */
@Injectable()
export class CheckedDigestService implements OnModuleDestroy {
    private readonly logger = new Logger(CheckedDigestService.name);
    private readonly batches = new Map<string, Batch>();

    constructor(private readonly activityService: ActivityService) {}

    public record(houseUuid: string, userUuid: string, itemName: string) {
        const key = this.key(houseUuid, userUuid);
        let batch = this.batches.get(key);

        if (!batch) {
            // The window starts at the first check and is not extended, so the news is never later than 5 minutes.
            const timer = setTimeout(() => void this.flush(key), CHECKED_DIGEST_WINDOW_MS);
            timer.unref();
            batch = { houseUuid, userUuid, names: [], timer };
            this.batches.set(key, batch);
        }

        batch.names.push(itemName);
    }

    /** Un-checking within the window takes the item back out, so "Sam vinkte melk af" is never sent for a mistake. */
    public cancel(houseUuid: string, userUuid: string, itemName: string) {
        const batch = this.batches.get(this.key(houseUuid, userUuid));
        const index = batch?.names.lastIndexOf(itemName) ?? -1;

        if (batch && index !== -1) {
            batch.names.splice(index, 1);
        }
    }

    public onModuleDestroy() {
        for (const batch of this.batches.values()) {
            clearTimeout(batch.timer);
        }
        this.batches.clear();
    }

    private async flush(key: string) {
        const batch = this.batches.get(key);
        this.batches.delete(key);

        if (!batch || batch.names.length === 0) {
            return;
        }

        try {
            await this.activityService.log(batch.houseUuid, batch.userUuid, E_ACTIVITY_ACTION.SHOPPING_ITEMS_CHECKED, null, {
                count: batch.names.length,
                names: batch.names.length <= MAX_NAMES ? batch.names : [],
            });
        } catch (error) {
            this.logger.error(`Could not log checked digest for house ${batch.houseUuid}`, error instanceof Error ? error.stack : String(error));
        }
    }

    private key(houseUuid: string, userUuid: string) {
        return `${houseUuid}:${userUuid}`;
    }
}
