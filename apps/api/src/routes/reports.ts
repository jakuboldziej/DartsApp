import { sendReportSchema } from '@dartsapp/shared';
import { Router } from 'express';
import { createHttpSession, readBody, type AuthServices } from '@/auth/http';

export const createReportsRouter = (services: AuthServices) => {
  const session = createHttpSession(services);
  const router = Router();

  router.post('/', async (req, res) => {
    const input = readBody(sendReportSchema, req, res);
    const user = input && (await session.requireUser(req, res));
    if (!user || (await session.isLimited(res, 'report', user.id))) return;

    await services.reports.add(user.id, input.text);
    res.status(204).end();
  });

  return router;
};
