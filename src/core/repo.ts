import { KV, NewVisit, Visit } from './types';

const KEY = 'visits.v1';

/**
 * Persists visits. Every write re-reads storage and goes through a queue, so a
 * sync finishing while the agent saves a new visit can never overwrite it.
 */
export class VisitRepo {
  private queue: Promise<unknown> = Promise.resolve();
  constructor(private kv: KV, private now: () => number = Date.now) {}

  async list(): Promise<Visit[]> {
    await this.queue.catch(() => undefined);
    return this.read();
  }

  add(input: NewVisit): Promise<Visit> {
    return this.mutate(async (all) => {
      const visit: Visit = {
        id: `${this.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`,
        shopName: input.shopName.trim(),
        outcome: input.outcome,
        note: input.note.trim(),
        photoUri: input.photoUri,
        createdAt: this.now(),
        syncStatus: 'pending',
        attempts: 0,
        nextAttemptAt: 0,
      };
      all.push(visit);
      return visit;
    });
  }

  update(id: string, patch: Partial<Visit>): Promise<void> {
    return this.mutate(async (all) => {
      const v = all.find((x) => x.id === id);
      if (v) Object.assign(v, patch);
    });
  }

  private async read(): Promise<Visit[]> {
    const raw = await this.kv.getItem(KEY);
    if (!raw) return [];
    try {
      return JSON.parse(raw) as Visit[];
    } catch {
      return []; // corrupt data should not brick the app
    }
  }

  private mutate<T>(fn: (all: Visit[]) => Promise<T>): Promise<T> {
    const run = async () => {
      const all = await this.read();
      const result = await fn(all);
      await this.kv.setItem(KEY, JSON.stringify(all));
      return result;
    };
    const next = this.queue.then(run, run);
    this.queue = next.catch(() => undefined);
    return next;
  }
}

export function isToday(ts: number, now: number = Date.now()): boolean {
  return new Date(ts).toDateString() === new Date(now).toDateString();
}
