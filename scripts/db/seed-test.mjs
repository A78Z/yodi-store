// Remplit la base de TEST avec des produits fictifs. Refuse toute autre base.
//   node --env-file=.env scripts/db/seed-test.mjs
import mongoose from "mongoose";
import { openDatabase, option } from "./connect.mjs";
import { testCurrency, testProducts } from "./test-products.mjs";

const name = option("base") ?? "yodi_test";
if (!name.endsWith("_test")) throw new Error("Refusé : le nom de la base doit finir par _test");
const { client, db } = await openDatabase(name);
try {
  const now = Date.now();
  await db.collection("products").bulkWrite(testProducts.map(({ key, ...product }, index) => ({
    replaceOne: {
      filter: { _id: new mongoose.mongo.ObjectId(key) }, upsert: true,
      replacement: { ...product, createdAt: new Date(now - index * 60000), updatedAt: new Date(now) },
    },
  })));
  await db.collection("currencies").replaceOne({ name: testCurrency.name }, testCurrency, { upsert: true });
  console.log(`${name} : ${testProducts.length} produits fictifs prêts`);
} finally { await client.close(); }
