import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import NetInfo from '@react-native-community/netinfo';

import {
  getCachedDealsBar,
  getCachedSearchEntries,
  getCachedUpdates,
  getSyncMeta,
  syncLiveContent,
} from './repository';

export const SYNC_QUERY_KEY = ['avhishek-live-sync'] as const;

export function useLiveContent() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: SYNC_QUERY_KEY,
    queryFn: ({ signal }) => syncLiveContent(signal),
    initialData: () => ({
      ok: true,
      updates: getCachedUpdates(),
      dealsBar: getCachedDealsBar(),
      searchEntries: getCachedSearchEntries(),
      meta: getSyncMeta(),
    }),
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 60,
    retry: 1,
    refetchOnReconnect: true,
  });

  // Trigger a polite conditional refresh when network reconnects.
  useEffect(() => {
    const unsub = NetInfo.addEventListener((state) => {
      if (state.isConnected && state.isInternetReachable !== false) {
        queryClient.invalidateQueries({ queryKey: SYNC_QUERY_KEY });
      }
    });
    return () => unsub();
  }, [queryClient]);

  return query;
}
