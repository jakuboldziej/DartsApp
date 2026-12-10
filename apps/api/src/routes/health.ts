import { Router } from 'express';
import { SUPPORTED_LOCALES } from '@dartsapp/shared';

export const healthRouter = Router();

healthRouter.get('/', (_req, res) => {
  res.json({ status: 'ok', locales: SUPPORTED_LOCALES });
});
