import { randomUUID } from 'node:crypto';
import type { ErrorRequestHandler } from 'express';
import { pinoHttp } from 'pino-http';
import { logger } from '@/logger';

export const logRequests = pinoHttp({
  logger,
  wrapSerializers: false,
  quietReqLogger: true,
  customAttributeKeys: { reqId: 'requestId' },
  genReqId: (_req, res) => {
    const id = randomUUID();
    res.setHeader('X-Request-Id', id);
    return id;
  },
  customLogLevel: (_req, res, error) => {
    if (error || res.statusCode >= 500) return 'error';
    return res.statusCode >= 400 ? 'warn' : 'info';
  },
  serializers: {
    req: ({ method, originalUrl }: { method: string; originalUrl: string }) => ({
      method,
      path: originalUrl.split('?')[0],
    }),
    res: ({ statusCode }: { statusCode: number }) => ({ statusCode }),
  },
});

const statusOf = (error: unknown) => {
  const status = error instanceof Error && 'status' in error ? Number(error.status) : 500;
  return status >= 400 && status < 500 ? status : 500;
};

export const handleError: ErrorRequestHandler = (error: unknown, _req, res, next) => {
  const status = statusOf(error);
  if (status === 500 && error instanceof Error) res.err = error;
  if (res.headersSent) {
    next(error);
    return;
  }
  res.status(status).json({ error: status === 500 ? 'internal' : 'invalid-request' });
};
