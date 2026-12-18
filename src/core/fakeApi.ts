import { SendVisit, Visit } from './types';

/**
 * Stand-in for the real backend. `isOnline` is wired to a switch in the UI so
 * you can demo "no signal". The server dedupes by visit id, which is what makes
 * retrying safe when a request succeeded but the response never came back.
 */
export function createFakeApi(isOnline: () => boolean, latencyMs = 500) {
  const received = new Map<string, Visit>();
  const send: SendVisit = async (visit) => {
    await new Promise((r) => setTimeout(r, latencyMs));
    if (!isOnline()) throw new Error('Network request failed');
    received.set(visit.id, visit);
  };
  return { send, received };
}
