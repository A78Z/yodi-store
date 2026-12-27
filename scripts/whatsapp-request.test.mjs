import test from 'node:test';
import assert from 'node:assert/strict';
import { buildWhatsAppRequest, parseWhatsAppRequest, WHATSAPP_REQUEST_STATUS } from '../lib/whatsapp-request.ts';
import { databaseName } from '../lib/db-name.ts';

const id = 'a'.repeat(24);
const body = {
  requestId: '3f2b8c1e-1111-4222-8333-444455556666', items: [{ id, quantity: 2 }], currency: 'XOF',
  phoneCountry: 'SN', phone: '77 000 00 00', address: ' Mermoz, Dakar ', deliveryCountry: 'Sénégal', customerName: '', note: '',
};

test('une demande valide est normalisée, sans email ni compte', () => {
  const input = parseWhatsAppRequest(body);
  assert.equal(input.phone, '+221770000000');
  assert.equal(input.address, 'Mermoz, Dakar');
  assert.ok(!('email' in input) && !('userId' in input));
});

test('les données malformées ou les opérateurs MongoDB sont refusés', () => {
  const bad = [
    null, 'texte', {}, { requestId: '1' }, { items: [] }, { items: [{ id: { $ne: null }, quantity: 1 }] },
    { items: [{ id, quantity: 0 }] }, { items: [{ id, quantity: 1.5 }] }, { items: [{ id, quantity: '2' }] }, { items: [null] },
    { phone: { $gt: '' } }, { phone: '77' }, { phoneCountry: 'FR' }, { address: 'a' }, { address: ['x'] }, { deliveryCountry: 'France' },
    { items: Array.from({ length: 101 }, () => ({ id, quantity: 1 })) },
  ];
  for (const change of bad) assert.equal(parseWhatsAppRequest(change && typeof change === 'object' && Object.keys(change).length ? { ...body, ...change } : change), null, JSON.stringify(change));
});

test('le prix vient de la base : un prix envoyé par le navigateur est ignoré', () => {
  const input = parseWhatsAppRequest({ ...body, total: 1, items: [{ id, quantity: 1, price: 1 }, { id, quantity: 1, price: 1 }] });
  const request = buildWhatsAppRequest(input, [{ _id: id, title: 'Huile', price: 8000, discount: 15 }]);
  assert.equal(request.status, WHATSAPP_REQUEST_STATUS);
  assert.deepEqual(request.products, [{ productId: id, title: 'Huile', quantity: 2, price: 8000, discount: 15, unitPrice: 6800, lineTotal: 13600 }]);
  assert.equal(request.productsTotal, 13600);
  assert.equal(request.shippingCost, null);
  assert.ok(!('total' in request), 'une demande ne porte pas de champ de vente');
});

test('aucun produit connu : rien à enregistrer', () => {
  assert.equal(buildWhatsAppRequest(parseWhatsAppRequest(body), []), null);
});

test('une preview Vercel utilise toujours la base de test, la production garde la sienne', () => {
  assert.equal(databaseName('preview'), 'yodi_test');
  assert.equal(databaseName('production'), undefined);
  assert.equal(databaseName(''), undefined);
});
