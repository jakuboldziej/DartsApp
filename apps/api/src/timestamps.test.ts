import { MongoClient } from 'mongodb';
import { afterAll, beforeAll, expect, inject, test } from 'vitest';
import { timestampedCollection, type Timestamps } from '@/timestamps';

type Item = Timestamps & { _id: string; name: string; finishedAt?: Date };

const mongo = new MongoClient(inject('mongoUrl'));
const name = `timestamps-${Date.now()}`;
const longAgo = new Date('2020-01-01');

beforeAll(async () => {
  await mongo.connect();
});

afterAll(async () => {
  await mongo.close();
});

test('every update moves updatedAt and keeps createdAt', async () => {
  const items = await timestampedCollection<Item>(mongo.db(), name, 'finishedAt');
  await items.updateOne({ _id: 'new' }, { $set: { name: 'first' } }, { upsert: true });
  const created = await items.findOne({ _id: 'new' });
  expect(created?.createdAt).toBeInstanceOf(Date);
  expect(created?.updatedAt).toEqual(created?.createdAt);

  await items.insertOne({ _id: 'one', name: 'old', createdAt: longAgo, updatedAt: longAgo });
  await items.updateOne({ _id: 'one' }, { $set: { name: 'changed' } });
  const one = await items.findOne({ _id: 'one' });
  expect(one).toMatchObject({ name: 'changed', createdAt: longAgo });
  expect(one?.updatedAt.getTime()).toBeGreaterThan(longAgo.getTime());

  await items.insertOne({ _id: 'many', name: 'old', createdAt: longAgo, updatedAt: longAgo });
  await items.updateMany({ _id: 'many' }, { $unset: { finishedAt: '' } });
  const many = await items.findOne({ _id: 'many' });
  expect(many?.createdAt).toEqual(longAgo);
  expect(many?.updatedAt.getTime()).toBeGreaterThan(longAgo.getTime());
});

test('documents saved without dates get them once from a date they have', async () => {
  const raw = mongo.db().collection<{ _id: string; finishedAt: Date }>(name);
  await raw.insertOne({ _id: 'legacy', finishedAt: longAgo });

  const items = await timestampedCollection<Item>(mongo.db(), name, 'finishedAt');
  expect(await items.findOne({ _id: 'legacy' })).toEqual({
    _id: 'legacy',
    finishedAt: longAgo,
    createdAt: longAgo,
    updatedAt: longAgo,
  });

  await items.updateOne({ _id: 'legacy' }, { $set: { name: 'changed' } });
  const changed = await items.findOne({ _id: 'legacy' });
  await timestampedCollection<Item>(mongo.db(), name, 'finishedAt');
  expect(await items.findOne({ _id: 'legacy' })).toEqual(changed);
});
