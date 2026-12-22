import { hash, verify } from '@node-rs/argon2';
import type { Credentials, Registration, User } from '@dartsapp/shared';
import { MongoServerError, ObjectId, type Db, type WithId } from 'mongodb';

type UserDocument = {
  email: string;
  nick: string;
  passwordHash: string;
  createdAt: Date;
};

const DUPLICATE_KEY = 11000;

const toUser = ({ _id, email, nick }: WithId<UserDocument>): User => ({
  id: _id.toHexString(),
  email,
  nick,
});

export const createUserStore = async (db: Db) => {
  const users = db.collection<UserDocument>('users');
  await users.createIndex({ email: 1 }, { unique: true }, {});
  await users.createIndex(
    { nick: 1 },
    { unique: true, collation: { locale: 'pl', strength: 2 } },
    {},
  );
  const unknownUserHash = await hash('unknown user');

  return {
    register: async ({
      email,
      nick,
      password,
    }: Registration): Promise<User | 'email-taken' | 'nick-taken'> => {
      const user = {
        _id: new ObjectId(),
        email,
        nick,
        passwordHash: await hash(password),
        createdAt: new Date(),
      };
      try {
        await users.insertOne(user);
      } catch (error) {
        if (!(error instanceof MongoServerError) || error.code !== DUPLICATE_KEY) throw error;
        const { email: isEmail } = error.keyPattern as { email?: number };
        return isEmail ? 'email-taken' : 'nick-taken';
      }
      return toUser(user);
    },

    logIn: async ({ email, password }: Credentials): Promise<User | null> => {
      const user = await users.findOne({ email });
      const isValid = await verify(user?.passwordHash ?? unknownUserHash, password);
      return user && isValid ? toUser(user) : null;
    },

    get: async (id: string): Promise<User | null> => {
      const user = await users.findOne({ _id: new ObjectId(id) });
      return user && toUser(user);
    },
  };
};

export type UserStore = Awaited<ReturnType<typeof createUserStore>>;
