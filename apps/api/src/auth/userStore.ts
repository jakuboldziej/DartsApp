import { hash, verify } from '@node-rs/argon2';
import type { AdminUser, Credentials, Locale, Page, Registration, User } from '@dartsapp/shared';
import { MongoServerError, ObjectId, type Db, type WithId } from 'mongodb';
import { escapePattern } from '@/escapePattern';
import { timestampedCollection, type Timestamps } from '@/timestamps';

type UserDocument = Timestamps & {
  email: string;
  nick: string;
  passwordHash: string;
  emailVerifiedAt?: Date;
  locale?: Locale;
  role?: 'admin';
  blockedAt?: Date;
};

const DUPLICATE_KEY = 11000;
const MAX_FOUND_NICKS = 5;
const PAGE_SIZE = 20;

const toUser = ({
  _id,
  email,
  nick,
  emailVerifiedAt,
  locale,
  role,
}: WithId<UserDocument>): User => ({
  id: _id.toHexString(),
  email,
  nick,
  isEmailVerified: emailVerifiedAt !== undefined,
  locale,
  role,
});

const toAdminUser = (user: WithId<UserDocument>): AdminUser => ({
  ...toUser(user),
  createdAt: user.createdAt.toISOString(),
  isBlocked: user.blockedAt !== undefined,
});

const NICK_COLLATION = { locale: 'pl', strength: 2 };

const isDuplicate = (error: unknown): error is MongoServerError =>
  error instanceof MongoServerError && error.code === DUPLICATE_KEY;

export const createUserStore = async (db: Db) => {
  const users = await timestampedCollection<UserDocument>(db, 'users', 'createdAt');
  await users.createIndex({ email: 1 }, { unique: true }, {});
  await users.createIndex({ nick: 1 }, { unique: true, collation: NICK_COLLATION }, {});
  const unknownUserHash = await hash('unknown user');

  return {
    register: async (
      { email, nick, password }: Registration,
      locale: Locale,
    ): Promise<User | 'email-taken' | 'nick-taken'> => {
      const now = new Date();
      const user = {
        _id: new ObjectId(),
        email,
        nick,
        passwordHash: await hash(password),
        locale,
        createdAt: now,
        updatedAt: now,
      };
      try {
        await users.insertOne(user);
      } catch (error) {
        if (!isDuplicate(error)) throw error;
        const { email: isEmail } = error.keyPattern as { email?: number };
        return isEmail ? 'email-taken' : 'nick-taken';
      }
      return toUser(user);
    },

    logIn: async ({ email, password }: Credentials): Promise<User | 'account-blocked' | null> => {
      const user = await users.findOne({ email });
      const isValid = await verify(user?.passwordHash ?? unknownUserHash, password);
      if (!user || !isValid) return null;
      return user.blockedAt ? 'account-blocked' : toUser(user);
    },

    get: async (id: string): Promise<User | null> => {
      const user = await users.findOne({ _id: new ObjectId(id) });
      return user && toUser(user);
    },

    getActive: async (id: string): Promise<User | null> => {
      const user = await users.findOne({ _id: new ObjectId(id), blockedAt: { $exists: false } });
      return user && toUser(user);
    },

    find: async (id: string): Promise<User | null> => {
      const user = ObjectId.isValid(id) && (await users.findOne({ _id: new ObjectId(id) }));
      return user ? toUser(user) : null;
    },

    list: async (search: string, offset: number): Promise<Page<AdminUser>> => {
      const pattern = new RegExp(escapePattern(search), 'i');
      const filter = search ? { $or: [{ nick: pattern }, { email: pattern }] } : {};
      const [found, total] = await Promise.all([
        users.find(filter).sort({ createdAt: -1, _id: 1 }).skip(offset).limit(PAGE_SIZE).toArray(),
        users.countDocuments(filter),
      ]);
      return { items: found.map(toAdminUser), total };
    },

    findByEmail: async (email: string): Promise<User | null> => {
      const user = await users.findOne({ email });
      return user && toUser(user);
    },

    findByNicks: async (nicks: string[]): Promise<User[]> => {
      const found = await users
        .find({ nick: { $in: nicks } }, { collation: NICK_COLLATION })
        .toArray();
      return found.map(toUser);
    },

    searchNicks: async (prefix: string): Promise<string[]> => {
      const found = await users
        .find({ nick: { $gte: prefix, $lt: `${prefix}\uffff` } }, { collation: NICK_COLLATION })
        .sort({ nick: 1 })
        .limit(MAX_FOUND_NICKS)
        .toArray();
      return found.map(({ nick }) => nick);
    },

    hasPassword: async (id: string, password: string): Promise<boolean> => {
      const user = await users.findOne({ _id: new ObjectId(id) });
      return user !== null && verify(user.passwordHash, password);
    },

    setPassword: async (id: string, password: string) => {
      const passwordHash = await hash(password);
      await users.updateOne({ _id: new ObjectId(id) }, { $set: { passwordHash } });
    },

    setEmail: async (id: string, email: string): Promise<'changed' | 'email-taken'> => {
      try {
        await users.updateOne(
          { _id: new ObjectId(id), email: { $ne: email } },
          { $set: { email }, $unset: { emailVerifiedAt: '' } },
        );
        return 'changed';
      } catch (error) {
        if (!isDuplicate(error)) throw error;
        return 'email-taken';
      }
    },

    setBlocked: async (id: string, isBlocked: boolean) => {
      await users.updateOne(
        { _id: new ObjectId(id) },
        isBlocked ? { $set: { blockedAt: new Date() } } : { $unset: { blockedAt: '' } },
      );
    },

    setLocale: async (id: string, locale: Locale) => {
      await users.updateOne({ _id: new ObjectId(id) }, { $set: { locale } });
    },

    confirmEmail: async (
      id: string,
      from: string,
      to: string,
    ): Promise<'confirmed' | 'invalid-token' | 'email-taken'> => {
      try {
        const { matchedCount } = await users.updateOne(
          { _id: new ObjectId(id), email: from },
          { $set: { email: to, emailVerifiedAt: new Date() } },
        );
        return matchedCount === 1 ? 'confirmed' : 'invalid-token';
      } catch (error) {
        if (!isDuplicate(error)) throw error;
        return 'email-taken';
      }
    },

    remove: async (id: string) => {
      await users.deleteOne({ _id: new ObjectId(id) });
    },
  };
};

export type UserStore = Awaited<ReturnType<typeof createUserStore>>;
