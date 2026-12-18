import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { createFakeApi } from '../core/fakeApi';
import { VisitRepo } from '../core/repo';
import { syncPending } from '../core/sync';
import { NewVisit, Visit } from '../core/types';

const RETRY_CHECK_MS = 5_000;

export function useVisits() {
  const repo = useMemo(() => new VisitRepo(AsyncStorage), []);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [deviceOnline, setDeviceOnline] = useState(true);
  const [simulateOffline, setSimulateOffline] = useState(false);

  // The fake server reads these through refs, so toggling the switch takes
  // effect immediately, even for a request that is already in flight.
  const onlineRef = useRef(true);
  onlineRef.current = deviceOnline && !simulateOffline;
  const api = useMemo(() => createFakeApi(() => onlineRef.current), []);

  const refresh = useCallback(async () => setVisits(await repo.list()), [repo]);

  const sync = useCallback(
    async (force = false) => {
      setSyncing(true);
      try {
        await syncPending(repo, api.send, { force });
      } finally {
        setSyncing(false);
        await refresh();
      }
    },
    [repo, api, refresh],
  );

  // Load saved visits on start, then try to send anything left from last time.
  useEffect(() => {
    (async () => {
      await refresh();
      setLoaded(true);
      sync();
    })();
  }, [refresh, sync]);

  // Sync as soon as the phone gets signal back.
  useEffect(() => {
    return NetInfo.addEventListener((state) => {
      const up = state.isConnected !== false && state.isInternetReachable !== false;
      setDeviceOnline(up);
      if (up) sync();
    });
  }, [sync]);

  // Retry visits whose backoff has run out.
  useEffect(() => {
    const t = setInterval(() => sync(), RETRY_CHECK_MS);
    return () => clearInterval(t);
  }, [sync]);

  const addVisit = useCallback(
    async (input: NewVisit) => {
      await repo.add(input); // saved to the phone first, always
      await refresh();
      sync(); // then try to send; failure just leaves it pending
    },
    [repo, refresh, sync],
  );

  const setOffline = useCallback(
    (value: boolean) => {
      setSimulateOffline(value);
      onlineRef.current = deviceOnline && !value;
      if (!value) sync(true);
    },
    [deviceOnline, sync],
  );

  return {
    visits,
    loaded,
    syncing,
    online: deviceOnline && !simulateOffline,
    simulateOffline,
    setOffline,
    addVisit,
    syncNow: () => sync(true),
    serverCount: () => api.received.size,
  };
}
