import { pino, type LoggerOptions } from 'pino';

const { NODE_ENV, LOG_LEVEL } = process.env;

const levels: Record<string, string> = { production: 'info', test: 'silent' };
const EMAIL = /[^\s<>"'/:@]+@[\w.-]+\.[a-z]{2,}/gi;

const withoutEmails = (text: string) => text.replace(EMAIL, '[email]');

export const loggerOptions: LoggerOptions = {
  level: LOG_LEVEL ?? levels[NODE_ENV ?? ''] ?? 'debug',
  base: null,
  timestamp: pino.stdTimeFunctions.isoTime,
  formatters: { level: (level) => ({ level }) },
  serializers: {
    err: (error: unknown) => {
      if (!(error instanceof Error)) return { message: withoutEmails(String(error)) };
      return {
        type: error.name,
        code: 'code' in error ? error.code : undefined,
        message: withoutEmails(error.message),
        stack: error.stack && withoutEmails(error.stack),
      };
    },
  },
};

const isLocal = NODE_ENV !== 'production' && NODE_ENV !== 'test';

export const logger = pino({
  ...loggerOptions,
  ...(isLocal && { transport: { target: 'pino-pretty' } }),
});
