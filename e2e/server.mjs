// Démarre une base MongoDB temporaire, y met les produits fictifs, puis lance le site.
import { spawn } from "node:child_process";
import { rm } from "node:fs/promises";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import { testCurrency, testProducts } from "../scripts/db/test-products.mjs";

const port = process.argv[2] ?? "3210";
const mongo = await MongoMemoryServer.create({ binary: { version: "8.3.16" }, instance: { dbName: "yodi_e2e_test", port: Number(port) + 1 } });
const uri = mongo.getUri("yodi_e2e_test");
await mongoose.connect(uri);
const now = Date.now();
await mongoose.connection.collection("products").insertMany(testProducts.map(({ key, ...product }, index) => ({
  _id: new mongoose.Types.ObjectId(key), ...product, createdAt: new Date(now - index * 60000), updatedAt: new Date(now),
})));
await mongoose.connection.collection("currencies").insertOne(testCurrency);
await mongoose.disconnect();

// Rayons gardés par un lancement précédent sur une autre base : à oublier.
await rm(".next/cache/fetch-cache", { recursive: true, force: true });

const site = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--port", port], {
  stdio: "inherit",
  env: { ...process.env, MONGO_URI_IBYTRADE_GOAPI: uri, VERCEL_ENV: "" },
});
const stop = async () => { site.kill(); await mongo.stop(); process.exit(); };
process.on("SIGTERM", stop);
process.on("SIGINT", stop);
