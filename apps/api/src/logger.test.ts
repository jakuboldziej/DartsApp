import { pino } from 'pino';
import { expect, test } from 'vitest';
import { loggerOptions } from '@/logger';

const logged = (error: unknown) => {
  const lines: string[] = [];
  const log = pino({ ...loggerOptions, level: 'info' }, { write: (line) => lines.push(line) });
  log.error({ err: error }, 'failed');
  return lines.join('');
};

test('an error is logged as JSON without e-mail addresses or extra fields', () => {
  const error = Object.assign(new TypeError('550 <ola.nowak@example.com> is unknown'), {
    code: 'EENVELOPE',
    rejected: ['ola.nowak@example.com'],
  });
  const line = logged(error);

  expect(JSON.parse(line)).toMatchObject({
    level: 'error',
    msg: 'failed',
    err: { type: 'TypeError', code: 'EENVELOPE', message: '550 <[email]> is unknown' },
  });
  expect(line).not.toContain('ola.nowak');
});

test('package versions in a stack stay readable and other values are logged as text', () => {
  const error = new Error('failed');
  error.stack =
    'Error: failed\n    at /node_modules/.pnpm/mongodb@7.10.1/node_modules/mongodb/lib/a.js:1';

  expect(logged(error)).toContain('mongodb@7.10.1');
  expect(logged('ola@example.com')).toContain('"message":"[email]"');
});
