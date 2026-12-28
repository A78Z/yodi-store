import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import ProductModel from '../lib/models/product.ts';
import { HIDE_DEMO, demoHidden } from '../lib/demo-products.ts';
import { testProducts } from './db/test-products.mjs';

// Base temporaire en mémoire : aucune donnée réelle.
let mongo;
const real = new mongoose.Types.ObjectId();
before(async () => {
  mongo = await MongoMemoryServer.create({ binary: { version: '8.3.16' } });
  await mongoose.connect(mongo.getUri('demo_test'));
  await mongoose.connection.collection('products').insertMany([
    ...testProducts.map(({ key, ...product }) => ({ _id: new mongoose.Types.ObjectId(key), ...product })),
    { _id: real, title: 'Démoniaque Baume', category: 'baume', price: 1000, stock: 1 },
  ]);
});
after(async () => { delete process.env.VERCEL_ENV; await mongoose.disconnect(); await mongo.stop(); });

const readAll = async () => ({
  list: (await ProductModel.find({ stock: { $gte: 0 } }).lean()).map(product => product.title),
  count: await ProductModel.countDocuments({}),
  groups: (await ProductModel.aggregate([{ $group: { _id: '$category' } }])).length,
  sheet: await ProductModel.findById(testProducts[0].key).lean(),
});

test('tous les produits fictifs sont reconnus à leur nom', () => {
  for (const { title } of testProducts) assert.match(title, HIDE_DEMO.title.$not);
});

test('en production, un produit « Démo » est introuvable, même présent dans la base', async () => {
  process.env.VERCEL_ENV = 'production';
  assert.equal(demoHidden(), true);
  assert.deepEqual(await readAll(), { list: ['Démoniaque Baume'], count: 1, groups: 1, sheet: null });
  assert.equal(await ProductModel.countDocuments({ title: /huile/i }), 0, 'la recherche ne contourne pas la règle');
});

test('en prévisualisation, les produits « Démo » restent visibles', async () => {
  process.env.VERCEL_ENV = 'preview';
  const { count, sheet } = await readAll();
  assert.equal(count, testProducts.length + 1);
  assert.equal(sheet.title, testProducts[0].title);
});
