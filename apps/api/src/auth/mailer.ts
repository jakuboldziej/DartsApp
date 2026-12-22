import { createTransport } from 'nodemailer';
import { logger } from '@/logger';

export type Mail = { to: string; subject: string; text: string };
export type SendMail = (mail: Mail) => Promise<void>;

export const createSmtpMailer = (url: string, from: string): SendMail => {
  const transport = createTransport(url);

  return async (mail) => {
    await transport.sendMail({ from, ...mail });
  };
};

export const logMail: SendMail = ({ to, subject, text }) => {
  logger.info({ to, subject }, text);
  return Promise.resolve();
};
