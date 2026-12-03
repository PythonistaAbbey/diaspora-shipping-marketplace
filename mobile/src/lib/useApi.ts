import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { api } from './api';
import { useSession } from './session';

/** Fetch an endpoint whenever the screen comes into focus; pull-to-refresh calls reload. */
export function useApi<T>(path: string | null) {
  // Wait until the saved sign-in has been restored, and refetch when the user changes.
  const { ready, user } = useSession();
  const uid = user?.id ?? null;
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(
    async (pull = false) => {
      if (!path || !ready) return;
      if (pull) setRefreshing(true);
      else setLoading(true);
      try {
        const d = await api<T>(path);
        setData(d);
        setError(null);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [path, ready, uid],
  );

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return { data, setData, error, loading, refreshing, reload: () => load(true) };
}
