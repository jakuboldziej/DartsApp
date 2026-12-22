import { useTranslation } from 'react-i18next';

export const useNumberFormat = (digits: number, style: 'decimal' | 'percent' = 'decimal') => {
  const { i18n } = useTranslation();
  return new Intl.NumberFormat(i18n.language, {
    style,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
};
