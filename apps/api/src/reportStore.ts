import type { Page, Report } from '@dartsapp/shared';
import { ObjectId, type Db } from 'mongodb';
import type { UserStore } from '@/auth/userStore';
import { timestampedCollection, type Timestamps } from '@/timestamps';

type ReportDocument = Timestamps & {
  userId: string;
  text: string;
  resolvedAt?: Date;
};

const PAGE_SIZE = 20;

export const createReportStore = async (db: Db, users: UserStore) => {
  const reports = await timestampedCollection<ReportDocument>(db, 'reports', 'createdAt');
  await reports.createIndex({ resolvedAt: 1, createdAt: -1 }, {}, {});

  return {
    add: async (userId: string, text: string) => {
      const now = new Date();
      await reports.insertOne({
        _id: new ObjectId(),
        userId,
        text,
        createdAt: now,
        updatedAt: now,
      });
    },

    list: async (offset: number): Promise<Page<Report>> => {
      const [found, total] = await Promise.all([
        reports
          .find()
          .sort({ resolvedAt: 1, createdAt: -1, _id: 1 })
          .skip(offset)
          .limit(PAGE_SIZE)
          .toArray(),
        reports.countDocuments(),
      ]);
      const items = await Promise.all(
        found.map(async ({ _id, userId, text, createdAt, resolvedAt }) => {
          const author = await users.get(userId);
          return {
            id: _id.toHexString(),
            text,
            createdAt: createdAt.toISOString(),
            isResolved: resolvedAt !== undefined,
            nick: author?.nick ?? '',
            email: author?.email ?? '',
          };
        }),
      );
      return { items, total };
    },

    setResolved: async (id: string, isResolved: boolean): Promise<boolean> => {
      if (!ObjectId.isValid(id)) return false;
      const { matchedCount } = await reports.updateOne(
        { _id: new ObjectId(id) },
        isResolved ? { $set: { resolvedAt: new Date() } } : { $unset: { resolvedAt: '' } },
      );
      return matchedCount === 1;
    },

    removeOf: async (userId: string) => {
      await reports.deleteMany({ userId });
    },
  };
};

export type ReportStore = Awaited<ReturnType<typeof createReportStore>>;
