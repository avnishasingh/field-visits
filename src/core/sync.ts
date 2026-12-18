import { VisitRepo } from './repo';
import { SendVisit } from './types';

const BASE_DELAY_MS = 5_000;
const MAX_DELAY_MS = 5 * 60_000;

/** 5s, 10s, 20s ... capped at 5 minutes. */
export function backoffMs(attempts: number): number {
  return Math.min(BASE_DELAY_MS * 2 ** Math.max(0, attempts - 1), MAX_DELAY_MS);
}

export interface SyncResult {
  sent: number;
  failed: number;
  skipped: number; // pending but still waiting out their backoff
}

let inflight: Promise<SyncResult> | null = null;

/**
 * Tries to send every pending visit once. A failure keeps the visit pending and
 * schedules the next try. `force` ignores the backoff (the "Sync now" button).
 * Overlapping calls share one run, so a visit is never sent twice in parallel.
 */
export function syncPending(
  repo: VisitRepo,
  send: SendVisit,
  opts: { now?: () => number; force?: boolean } = {},
): Promise<SyncResult> {
  if (inflight) return inflight;
  inflight = run(repo, send, opts).finally(() => {
    inflight = null;
  });
  return inflight;
}

async function run(repo: VisitRepo, send: SendVisit, opts: { now?: () => number; force?: boolean }) {
  const now = opts.now ?? Date.now;
  const result: SyncResult = { sent: 0, failed: 0, skipped: 0 };
  const pending = (await repo.list()).filter((v) => v.syncStatus === 'pending');

  for (const visit of pending) {
    if (!opts.force && visit.nextAttemptAt > now()) {
      result.skipped++;
      continue;
    }
    try {
      await send(visit);
      await repo.update(visit.id, { syncStatus: 'synced', lastError: undefined });
      result.sent++;
    } catch (e) {
      const attempts = visit.attempts + 1;
      await repo.update(visit.id, {
        attempts,
        nextAttemptAt: now() + backoffMs(attempts),
        lastError: e instanceof Error ? e.message : String(e),
      });
      result.failed++;
    }
  }
  return result;
}
