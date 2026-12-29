import { useTranslation } from 'react-i18next';
import { AllGames } from '@/components/admin/AllGames';
import { ReportList } from '@/components/admin/ReportList';
import { UserList } from '@/components/admin/UserList';
import { TabLinks } from '@/components/TabLinks';

const views = { users: UserList, games: AllGames, reports: ReportList };

export const AdminPage = ({ view }: { view: keyof typeof views }) => {
  const { t } = useTranslation();
  const View = views[view];

  return (
    <div className='mx-auto flex max-w-xl flex-col gap-5 xl:max-w-5xl'>
      <h1 className='font-display text-2xl font-semibold'>{t('admin.title')}</h1>
      <TabLinks
        label={t('admin.sections')}
        tabs={[
          { to: '/admin', label: t('admin.users') },
          { to: '/admin/games', label: t('admin.games') },
          { to: '/admin/reports', label: t('admin.reports') },
        ]}
      />
      <View />
    </div>
  );
};
