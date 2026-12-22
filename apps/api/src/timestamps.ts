import type { Db, Filter, UpdateFilter, UpdateOptions } from 'mongodb';

export type Timestamps = { createdAt: Date; updatedAt: Date };

const stamp = <T extends Timestamps>(update: UpdateFilter<T>) => {
  const now = new Date();
  return {
    ...update,
    $set: { ...update.$set, updatedAt: now },
    $setOnInsert: { ...update.$setOnInsert, createdAt: now },
  } as UpdateFilter<T>;
};

export const timestampedCollection = async <T extends Timestamps>(
  db: Db,
  name: string,
  knownDate: keyof T & string,
) => {
  const collection = db.collection<T>(name);
  const updateOne = collection.updateOne.bind(collection);
  const updateMany = collection.updateMany.bind(collection);

  await db.collection(name).updateMany({ updatedAt: { $exists: false } }, [
    {
      $set: {
        createdAt: { $ifNull: ['$createdAt', `$${knownDate}`] },
        updatedAt: `$${knownDate}`,
      },
    },
  ]);

  return Object.assign(collection, {
    updateOne: (filter: Filter<T>, update: UpdateFilter<T>, options?: UpdateOptions) =>
      updateOne(filter, stamp(update), options),
    updateMany: (filter: Filter<T>, update: UpdateFilter<T>, options?: UpdateOptions) =>
      updateMany(filter, stamp(update), options),
  });
};
