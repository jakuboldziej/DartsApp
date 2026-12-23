import { gameSides, type Match } from '@dartsapp/shared';
import { ChartColumn, ChevronDown, Play } from 'lucide-react';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MatchDetails } from '@/components/GameDetails';
import { MatchDialog } from '@/components/MatchDialog';
import { MatchReplay } from '@/components/MatchReplay';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const items = [
  { view: 'replay', Icon: Play },
  { view: 'details', Icon: ChartColumn },
] as const;

export const MatchMenu = ({ match }: { match: Match }) => {
  const { t } = useTranslation();
  const [view, setView] = useState<'replay' | 'details'>('replay');
  const [isOpen, setIsOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button ref={trigger} variant='outline'>
            {t('match.menu')}
            <ChevronDown aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          {items.map(({ view: item, Icon }) => (
            <DropdownMenuItem
              key={item}
              className='min-h-11 gap-2 px-3 text-base'
              onSelect={() => {
                setView(item);
                setIsOpen(true);
              }}
            >
              <Icon aria-hidden />
              {t(`match.${item}`)}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <MatchDialog
        title={t(`match.${view}`)}
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          trigger.current?.focus();
        }}
      >
        {view === 'replay' ? (
          <MatchReplay match={match} />
        ) : (
          <MatchDetails game={{ ...match, sides: gameSides(match) }} />
        )}
      </MatchDialog>
    </>
  );
};
