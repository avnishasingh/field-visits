export type Outcome = 'sale' | 'follow_up' | 'no_interest' | 'shop_closed';

export interface Visit {
  id: string; // generated on the phone; also the idempotency key for the server
  shopName: string;
  outcome: Outcome;
  note: string;
  photoUri?: string; // copy of the shop-front photo kept in app storage
  createdAt: number; // epoch ms
  syncStatus: 'pending' | 'synced';
  attempts: number; // failed sync attempts so far
  nextAttemptAt: number; // don't retry before this time (backoff)
  lastError?: string;
}

export type NewVisit = Pick<Visit, 'shopName' | 'outcome' | 'note' | 'photoUri'>;

/** Anything that can store strings: AsyncStorage on the phone, a Map in tests. */
export interface KV {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}

/** Sends one visit to the server. Must throw if it did not get a success response. */
export type SendVisit = (visit: Visit) => Promise<void>;
