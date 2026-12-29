import type { Report } from '@dartsapp/shared';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { PagedList } from '@/components/admin/PagedList';
import { AuthForm } from '@/components/AuthForm';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { fetchReports, setReportResolved } from '@/lib/admin';
import { usePages } from '@/lib/usePages';

const nothingSchema = z.object({});

type ReportCardProps = { report: Report; onChange: (report: Report) => void };

const ReportCard = ({ report, onChange }: ReportCardProps) => {
  const { t, i18n } = useTranslation();
  const { id, text, createdAt, isResolved, nick, email } = report;
  const date = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium', timeStyle: 'short' });

  const toggle = async () => {
    const failure = await setReportResolved(id, !isResolved);
    if (!failure) onChange({ ...report, isResolved: !isResolved });
    return failure;
  };

  return (
    <Card>
      <CardContent className='flex flex-col gap-3'>
        <div className='text-sm break-words text-muted-foreground'>
          <b className='text-foreground'>{nick}</b> · {email}
          <p>{date.format(new Date(createdAt))}</p>
        </div>
        <p className='break-words whitespace-pre-wrap'>{text}</p>
        {isResolved && <Badge variant='secondary'>{t('admin.resolved')}</Badge>}
        <AuthForm
          fields={[]}
          schema={nothingSchema}
          variant='secondary'
          submitLabel={t(isResolved ? 'admin.reopen' : 'admin.resolve')}
          onSend={toggle}
        />
      </CardContent>
    </Card>
  );
};

export const ReportList = () => {
  const { t } = useTranslation();
  const pages = usePages(fetchReports);

  return (
    <PagedList pages={pages} empty={t('admin.noReports')}>
      {(reports) => (
        <ul className='grid grid-cols-1 gap-3 xl:grid-cols-2 xl:items-start'>
          {reports.map((report) => (
            <li key={report.id}>
              <ReportCard
                report={report}
                onChange={(changed) => {
                  pages.setPage(
                    (current) =>
                      current && {
                        ...current,
                        items: current.items.map((other) =>
                          other.id === changed.id ? changed : other,
                        ),
                      },
                  );
                }}
              />
            </li>
          ))}
        </ul>
      )}
    </PagedList>
  );
};
