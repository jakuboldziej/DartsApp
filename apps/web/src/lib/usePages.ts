import type { Page } from '@dartsapp/shared';
import { useEffect, useState } from 'react';

export const usePages = <T>(load: (offset: number) => Promise<Page<T>>) => {
  const [page, setPage] = useState<Page<T> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    load(0)
      .then((loaded) => {
        if (isCurrent) setPage(loaded);
      })
      .catch(() => {
        if (isCurrent) setHasFailed(true);
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });
    return () => {
      isCurrent = false;
    };
  }, [load]);

  const loadMore = async () => {
    setIsLoading(true);
    setHasFailed(false);
    try {
      const older = await load(page?.items.length ?? 0);
      setPage({ items: [...(page?.items ?? []), ...older.items], total: older.total });
    } catch {
      setHasFailed(true);
    }
    setIsLoading(false);
  };

  return { page, setPage, isLoading, hasFailed, loadMore };
};
