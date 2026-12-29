import type { Locale } from '@dartsapp/shared';
import type { SendMail } from '@/auth/mailer';

const RESET_PATH = '/reset-password';

const texts = {
  pl: {
    confirm: {
      subject: 'Potwierdź adres e-mail w DartsApp',
      text: 'Otwórz link, żeby potwierdzić ten adres. Link działa 24 godziny:',
    },
    reset: {
      subject: 'Nowe hasło w DartsApp',
      text: 'Otwórz link, żeby ustawić nowe hasło. Link działa 30 minut:',
    },
    ignore: 'Jeśli to nie Ty, zignoruj tę wiadomość.',
    changed: {
      subject: 'Zmiana adresu e-mail w DartsApp',
      text: 'Ktoś poprosił o zmianę adresu e-mail Twojego konta. Jeśli to nie Ty, zresetuj hasło na stronie logowania.',
    },
  },
  en: {
    confirm: {
      subject: 'Confirm your email address in DartsApp',
      text: 'Open the link to confirm this address. The link works for 24 hours:',
    },
    reset: {
      subject: 'New DartsApp password',
      text: 'Open the link to set a new password. The link works for 30 minutes:',
    },
    ignore: 'If this was not you, ignore this message.',
    changed: {
      subject: 'Email address change in DartsApp',
      text: 'Someone asked to change the email address of your account. If this was not you, reset your password on the login page.',
    },
  },
} satisfies Record<Locale, unknown>;

export const createAccountMails = (sendMail: SendMail, appUrl: string) => {
  const linkTo = (path: string, token: string) => new URL(`${path}#${token}`, appUrl).href;

  const sendLink =
    (kind: 'confirm' | 'reset', path: string) => (to: string, token: string, locale: Locale) => {
      const { subject, text } = texts[locale][kind];
      return sendMail({
        to,
        subject,
        text: `${text}\n\n${linkTo(path, token)}\n\n${texts[locale].ignore}`,
      });
    };

  return {
    sendConfirmation: sendLink('confirm', '/verify-email'),
    sendReset: sendLink('reset', RESET_PATH),
    resetLink: (token: string) => linkTo(RESET_PATH, token),
    sendChangeNotice: (to: string, locale: Locale) => sendMail({ to, ...texts[locale].changed }),
  };
};

export type AccountMails = ReturnType<typeof createAccountMails>;
