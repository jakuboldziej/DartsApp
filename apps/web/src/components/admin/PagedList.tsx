import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import type { usePages } from '@/lib/usePages';

type PagedListProps<T> = {
  pages: ReturnType<typeof usePages<T>>;
  empty: string;
  children: (items: T[]) => ReactNode;
};

export const PagedList = <T,>({ pages, empty, children }: PagedListProps<T>) => {
  const { t } = useTranslation();
  const { page, isLoading, hasFailed, loadMore } = pages;

  return (
    <div className='flex flex-col gap-3'>
      {page && page.items.length > 0 && children(page.items)}
      {page?.total === 0 && <p className='text-muted-foreground'>{empty}</p>}
      {isLoading && !page && <p className='text-muted-foreground'>{t('admin.loading')}</p>}
      {hasFailed && (
        <Alert variant='destructive'>
          <AlertTitle>{t('admin.failed')}</AlertTitle>
        </Alert>
      )}
      {page && page.items.length < page.total && (
        <Button variant='secondary' disabled={isLoading} onClick={() => void loadMore()}>
          {t('stats.more')}
        </Button>
      )}
    </div>
  );
};
