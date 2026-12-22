import { randomBytes } from 'node:crypto';
import { createSmtpMailer, logMail } from '@/auth/mailer';
import { logger } from '@/logger';
import { startServer } from '@/startServer';

const { env } = process;

const setting = (name: string, developmentValue: string) => {
  const value = env[name];
  if (value) return value;
  if (env.NODE_ENV === 'production') throw new Error(`${name} is required`);
  return developmentValue;
};

const port = Number(env.PORT ?? 3000);
const smtpUrl = env.SMTP_URL;

await startServer({
  port,
  redisUrl: setting('REDIS_URL', 'redis://localhost:6379/1'),
  mongoUrl: setting('MONGO_URL', 'mongodb://127.0.0.1:27017/dartsapp'),
  jwtSecret: setting('JWT_SECRET', randomBytes(32).toString('hex')),
  appUrl: setting('APP_URL', 'http://localhost:5173'),
  sendMail: smtpUrl
    ? createSmtpMailer(smtpUrl, setting('MAIL_FROM', 'DartsApp <dartsapp@localhost>'))
    : logMail,
  trustedProxies: Number(env.TRUSTED_PROXIES ?? 0),
  webDir: env.WEB_DIR,
});
if (!smtpUrl) logger.warn('SMTP_URL is not set, mails are written to this log');
logger.info({ port }, 'API is listening');
