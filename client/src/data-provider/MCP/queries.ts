import { useRecoilValue } from 'recoil';
import { useQuery } from '@tanstack/react-query';
import type { QueryObserverResult, UseQueryOptions } from '@tanstack/react-query';
import store from '~/store';
import { logger } from '~/utils';

export const useMCPSetupQuery = (config?: UseQueryOptions<any>): QueryObserverResult<any> => {
  const queriesEnabled = useRecoilValue<boolean>(store.queriesEnabled);
  return useQuery<any>(
    ['mcp', 'setup'],
    async () => {
      try {
        const res = await fetch('/api/mcp/setup', { credentials: 'include' });
        if (!res.ok) {
          let err: any = {};
          try {
            err = await res.json();
          } catch {}
          throw new Error(err?.error || `HTTP ${res.status}`);
        }
        return res.json();
      } catch (e) {
        logger.error('[useMCPSetupQuery]', String(e));
        throw e;
      }
    },
    {
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      refetchOnMount: true,
      ...(config as any),
      enabled: ((config as any)?.enabled ?? true) === true && queriesEnabled,
    },
  );
};


