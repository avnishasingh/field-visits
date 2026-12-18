import { VisitRepo, isToday } from '../src/core/repo';
import { backoffMs, syncPending } from '../src/core/sync';
import { KV, SendVisit } from '../src/core/types';

const memoryKV = (): KV & { data: Map<string, string> } => {
  const data = new Map<string, string>();
  return {
    data,
    getItem: async (k) => data.get(k) ?? null,
    setItem: async (k, v) => void data.set(k, v),
  };
};
const sample = { shopName: ' Sharma Store ', outcome: 'sale' as const, note: 'ordered 10 boxes' };

describe('storage', () => {
  it('visits survive an app restart (new repo, same storage)', async () => {
    const kv = memoryKV();
    await new VisitRepo(kv).add(sample);
    const afterRestart = await new VisitRepo(kv).list();
    expect(afterRestart).toHaveLength(1);
    expect(afterRestart[0]).toMatchObject({ shopName: 'Sharma Store', syncStatus: 'pending' });
  });

  it('corrupt storage does not crash', async () => {
    const kv = memoryKV();
    kv.data.set('visits.v1', '{not json');
    expect(await new VisitRepo(kv).list()).toEqual([]);
  });

  it('isToday compares calendar days', () => {
    const now = new Date(2026, 11, 18, 10).getTime();
    expect(isToday(new Date(2026, 11, 18, 1).getTime(), now)).toBe(true);
    expect(isToday(new Date(2026, 11, 17, 23).getTime(), now)).toBe(false);
  });
});

describe('sync and retry', () => {
  it('marks visits synced on success', async () => {
    const repo = new VisitRepo(memoryKV());
    await repo.add(sample);
    const res = await syncPending(repo, async () => {});
    expect(res.sent).toBe(1);
    expect((await repo.list())[0].syncStatus).toBe('synced');
  });

  it('keeps the visit pending on failure, backs off, then succeeds on retry', async () => {
    const repo = new VisitRepo(memoryKV());
    await repo.add(sample);
    let online = false;
    const send: SendVisit = async () => {
      if (!online) throw new Error('Network request failed');
    };
    let t = 1_000_000;
    const now = () => t;

    expect((await syncPending(repo, send, { now })).failed).toBe(1);
    let v = (await repo.list())[0];
    expect(v).toMatchObject({ syncStatus: 'pending', attempts: 1, lastError: 'Network request failed' });
    expect(v.nextAttemptAt).toBe(t + backoffMs(1));

    // too early: skipped, send is not even called
    online = true;
    expect((await syncPending(repo, send, { now })).skipped).toBe(1);

    t += backoffMs(1) + 1; // backoff elapsed
    expect((await syncPending(repo, send, { now })).sent).toBe(1);
    v = (await repo.list())[0];
    expect(v.syncStatus).toBe('synced');
  });

  it('force ignores backoff (Sync now button)', async () => {
    const repo = new VisitRepo(memoryKV());
    await repo.add(sample);
    let fail = true;
    const send: SendVisit = async () => {
      if (fail) throw new Error('x');
    };
    await syncPending(repo, send);
    fail = false;
    expect((await syncPending(repo, send, { force: true })).sent).toBe(1);
  });

  it('backoff grows and is capped', () => {
    expect(backoffMs(1)).toBe(5_000);
    expect(backoffMs(2)).toBe(10_000);
    expect(backoffMs(30)).toBe(300_000);
  });

  it('overlapping syncs send each visit only once', async () => {
    const repo = new VisitRepo(memoryKV());
    await repo.add(sample);
    const send = jest.fn(async () => {
      await new Promise((r) => setTimeout(r, 20));
    });
    await Promise.all([syncPending(repo, send), syncPending(repo, send)]);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('a visit saved while a sync is running is not lost', async () => {
    const repo = new VisitRepo(memoryKV());
    await repo.add(sample);
    const send: SendVisit = async () => {
      await new Promise((r) => setTimeout(r, 20));
    };
    const syncing = syncPending(repo, send);
    await repo.add({ ...sample, shopName: 'Second shop' });
    await syncing;
    const all = await repo.list();
    expect(all).toHaveLength(2);
    expect(all.find((v) => v.shopName === 'Second shop')?.syncStatus).toBe('pending');
  });
});

describe('photo and fake server', () => {
  it('keeps the photo path with the visit across a restart', async () => {
    const kv = memoryKV();
    await new VisitRepo(kv).add({ ...sample, photoUri: 'file:///photos/1.jpg' });
    expect((await new VisitRepo(kv).list())[0].photoUri).toBe('file:///photos/1.jpg');
  });

  it('fake server rejects while offline and stores each visit once when retried', async () => {
    const { createFakeApi } = await import('../src/core/fakeApi');
    let online = false;
    const api = createFakeApi(() => online, 0);
    const repo = new VisitRepo(memoryKV());
    const visit = await repo.add(sample);
    await expect(api.send(visit)).rejects.toThrow('Network request failed');
    online = true;
    await api.send(visit);
    await api.send(visit); // duplicate delivery must not create a second record
    expect(api.received.size).toBe(1);
  });
});
