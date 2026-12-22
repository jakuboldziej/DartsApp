import { useTranslation } from 'react-i18next';

export const DartCount = ({ value }: { value: number }) => {
  const { t } = useTranslation();

  return (
    <span className='whitespace-nowrap tabular-nums'>
      <svg
        viewBox='0 0 24 24'
        fill='none'
        stroke='currentColor'
        strokeWidth='2'
        strokeLinecap='round'
        strokeLinejoin='round'
        aria-hidden='true'
        className='mr-[0.25em] inline-block size-[1em] align-[-0.125em]'
      >
        <path d='M2 22 15 9' />
        <path d='M7 17l6-6' strokeWidth='5' />
        <path d='M15 9V5l4-4v4h4l-4 4z' />
      </svg>
      <span className='sr-only'>{t('game.dartsInLeg')} </span>
      {value}
    </span>
  );
};
