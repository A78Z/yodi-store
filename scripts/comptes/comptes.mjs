// npm run test:comptes : compile la boutique, la démarre sur une base en mémoire avec une fausse messagerie,
// puis essaie inscription, connexion et mot de passe oublié. Aucune donnée réelle, aucun email envoyé.
import test, { after, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:http';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server-core';

const NEXT = 'node_modules/next/dist/bin/next';
const EMAIL = 'cliente@yodi-demo.test';
const OLD = 'ancien-fictif', NEW = 'nouveau-fictif';
const profile = { firstname: 'Awa', lastname: 'Démo', phone: '+221770000001', address: 'Fictif', city: 'Dakar', zip: '', country: 'Sénégal' };
let mongo, mail, child, url, logs = '', emails = [];
const collection = name => mongoose.connection.db.collection(name);

const post = async (path, body) => {
  const response = await fetch(`${url}/api/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: typeof body === 'string' ? body : JSON.stringify(body) });
  return { status: response.status, ...(await response.json()) };
};
const lastCode = () => emails.at(-1).html.replace(/<[^>]*>/g, ' ').match(/\b\d{6}\b/)[0];
const other = code => String(code === '999999' ? 100000 : Number(code) + 1);
const passwordIs = async (value, email = EMAIL) => bcrypt.compare(value, (await collection('users').findOne({ email })).password);
async function signIn(body) {
  const csrf = await fetch(`${url}/api/auth/csrf`); const { csrfToken } = await csrf.json();
  const response = await fetch(`${url}/api/auth/callback/credentials`, { method: 'POST', redirect: 'manual', body: JSON.stringify({ csrfToken, json: true, ...body }),
    headers: { 'Content-Type': 'application/json', cookie: csrf.headers.getSetCookie().map(value => value.split(';')[0]).join('; ') } });
  return response.headers.getSetCookie().some(value => value.startsWith('next-auth.session-token='));
}

before(async () => {
  mongo = await MongoMemoryServer.create({ binary: { version: '8.3.16' } });
  await mongoose.connect(mongo.getUri('comptes'));
  mail = createServer(async (request, response) => {
    let body = ''; for await (const chunk of request) body += chunk;
    emails.push(JSON.parse(body)); response.setHeader('Content-Type', 'application/json').end('{"id":"fictif"}');
  }).listen(0, '127.0.0.1'); await once(mail, 'listening');
  const probe = createServer().listen(0); await once(probe, 'listening'); const { port } = probe.address(); probe.close(); await once(probe, 'close');
  url = `http://localhost:${port}`;
  // Valeurs fixées ici : un éventuel fichier .env ne peut pas les remplacer.
  const env = { PATH: process.env.PATH, HOME: process.env.HOME, NODE_ENV: 'production', NEXT_TELEMETRY_DISABLED: '1',
    MONGO_URI_IBYTRADE_GOAPI: mongo.getUri('comptes'), NEXTAUTH_SECRET: 'secret-fictif', NEXTAUTH_URL: url,
    RESEND_API_KEY: 'fictif', RESEND_BASE_URL: `http://127.0.0.1:${mail.address().port}` };
  if (spawnSync(process.execPath, [NEXT, 'build', '--turbopack'], { env, stdio: 'inherit' }).status !== 0) throw new Error('Le build a échoué');
  child = spawn(process.execPath, [NEXT, 'start', '-p', String(port)], { env });
  for (const stream of [child.stdout, child.stderr]) stream.on('data', chunk => { logs += chunk; });
  for (let attempt = 0; ; attempt++) {
    if (child.exitCode !== null || attempt > 100) throw new Error(`Serveur non démarré :\n${logs}`);
    try { await fetch(`${url}/api/auth/csrf`); break; } catch { await new Promise(resolve => setTimeout(resolve, 200)); }
  }
}, { timeout: 300_000 });
after(async () => {
  if (child?.exitCode === null) { child.kill(); await once(child, 'exit'); }
  mail?.close(); await mongoose.disconnect(); await mongo?.stop();
});
beforeEach(async () => {
  emails = [];
  await collection('verifications').deleteMany({}); await collection('users').deleteMany({});
  await collection('users').insertOne({ ...profile, email: EMAIL, password: await bcrypt.hash(OLD, 4) });
});

test('mot de passe oublié : parcours normal, code utilisable une seule fois', async () => {
  assert.equal((await post('forgot-password', { email: EMAIL })).status, 200);
  const code = lastCode();
  assert.equal((await post('reset-password', { email: EMAIL, code, password: NEW })).status, 200);
  assert.equal(await passwordIs(NEW), true);
  assert.equal((await post('reset-password', { email: EMAIL, code, password: OLD })).status, 400);
  assert.equal(await signIn({ email: EMAIL, password: NEW }), true);
  assert.equal(await signIn({ email: EMAIL, password: OLD }), false);
});
test('mot de passe oublié : seuls des textes sont acceptés', async () => {
  await post('forgot-password', { email: EMAIL });
  const code = lastCode();
  for (const wrong of [{ a: 1 }, [code], Number(code), true, null, '', `${code}\n`, '12345'])
    assert.equal((await post('reset-password', { email: EMAIL, code: wrong, password: NEW })).status, 400, JSON.stringify(wrong));
  for (const email of [{ a: 1 }, [EMAIL], 'sans-arobase', null]) assert.equal((await post('reset-password', { email, code, password: NEW })).status, 400);
  for (const password of [{ a: 1 }, ['x'], 12, '']) assert.equal((await post('reset-password', { email: EMAIL, code, password })).status, 400);
  for (const body of ['pas du json', 'null', '[]']) assert.equal((await post('reset-password', body)).status, 400);
  assert.equal(await passwordIs(OLD), true);
  assert.equal((await post('reset-password', { email: EMAIL, code, password: NEW })).status, 200, 'le vrai code marche encore');
});
test('autres formulaires : un objet est refusé, sans email ni compte créé', async () => {
  for (const email of [{ a: 1 }, [EMAIL], null]) {
    for (const path of ['forgot-password', 'resend-code']) assert.equal((await post(path, { email })).status, 400, path);
    assert.equal((await post('verify', { email, code: '123456' })).status, 400);
    assert.equal((await post('register', { ...profile, email, password: NEW })).status, 400);
    assert.equal(await signIn({ email, password: OLD }), false);
  }
  assert.equal((await post('verify', { email: EMAIL, code: { a: 1 } })).status, 400);
  assert.equal((await post('register', { ...profile, firstname: { a: 1 }, email: 'b@yodi-demo.test', password: NEW })).status, 400);
  assert.equal(emails.length, 0); assert.equal(await collection('users').countDocuments(), 1); assert.equal(await collection('verifications').countDocuments(), 0);
});
test('cinq essais, même simultanés, puis le bon code est refusé', async () => {
  await post('forgot-password', { email: EMAIL });
  const code = lastCode();
  const results = await Promise.all(Array.from({ length: 20 }, () => post('reset-password', { email: EMAIL, code: other(code), password: NEW })));
  assert.ok(results.every(({ status }) => status === 400));
  assert.equal((await collection('verifications').findOne({ email: EMAIL })).attempts, 5);
  assert.equal((await post('reset-password', { email: EMAIL, code, password: NEW })).status, 400);
  assert.equal(await passwordIs(OLD), true);
  await post('forgot-password', { email: EMAIL });
  assert.equal((await post('reset-password', { email: EMAIL, code: lastCode(), password: NEW })).status, 200, 'un nouveau code débloque');
});
test('quatre erreurs de frappe, puis le bon code : accepté', async () => {
  await post('forgot-password', { email: EMAIL });
  const code = lastCode();
  for (let i = 0; i < 4; i++) assert.equal((await post('reset-password', { email: EMAIL, code: other(code), password: NEW })).status, 400);
  assert.equal((await post('reset-password', { email: EMAIL, code, password: NEW })).status, 200);
});
test('un code expiré ou remplacé est refusé', async () => {
  await post('forgot-password', { email: EMAIL }); const first = lastCode();
  await post('forgot-password', { email: EMAIL }); const second = lastCode();
  if (first !== second) assert.equal((await post('reset-password', { email: EMAIL, code: first, password: NEW })).status, 400);
  await collection('verifications').updateMany({}, { $set: { expiresAt: new Date(Date.now() - 1000) } });
  assert.equal((await post('reset-password', { email: EMAIL, code: second, password: NEW })).status, 400);
  assert.equal(await passwordIs(OLD), true);
});
test('cinq codes par demi-heure au maximum', async () => {
  for (let i = 0; i < 5; i++) assert.equal((await post('forgot-password', { email: EMAIL })).status, 200);
  assert.equal((await post('forgot-password', { email: EMAIL })).status, 429);
  assert.equal(emails.length, 5);
  assert.equal((await post('reset-password', { email: EMAIL, code: lastCode(), password: NEW })).status, 200, 'le dernier code reste valable');
});
test('inscription : code renvoyé, compte créé avec les bonnes informations, connexion', async () => {
  const email = 'nouvelle@yodi-demo.test';
  assert.equal((await post('register', { ...profile, email, password: NEW })).status, 201);
  const first = lastCode();
  assert.equal((await post('resend-code', { email })).status, 200);
  const second = lastCode();
  if (first !== second) assert.equal((await post('verify', { email, code: first })).status, 400);
  assert.equal(await signIn({ email, password: NEW }), false, 'pas de compte avant vérification');
  assert.equal((await post('verify', { email, code: second })).status, 200);
  const user = await collection('users').findOne({ email });
  assert.deepEqual([user.firstname, user.phone, user.country], [profile.firstname, profile.phone, profile.country]);
  assert.equal(await signIn({ email, password: NEW }), true);
  assert.equal((await post('register', { ...profile, email, password: NEW })).status, 400);
});
test('un code de mot de passe ne valide pas une inscription, et inversement', async () => {
  await post('forgot-password', { email: EMAIL });
  assert.equal((await post('verify', { email: EMAIL, code: lastCode() })).status, 400);
  const email = 'autre@yodi-demo.test';
  await post('register', { ...profile, email, password: NEW });
  assert.equal((await post('reset-password', { email, code: lastCode(), password: OLD })).status, 400);
});
