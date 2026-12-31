import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { categoryDescription, jsonLd, productDescription, shareImage, shorten } from '../lib/seo.ts';
import { toShareImage } from '../lib/share-image.ts';

const id = 'a'.repeat(24);

test('photo de partage : version légère pour les photos en base, inchangée pour les autres', () => {
  assert.equal(shareImage(`/api/product-images/${id}?v=12`), `/api/product-images/${id}/partage?v=12`);
  assert.equal(shareImage('/gallery/refonte/soin-01.jpg'), '/gallery/refonte/soin-01.jpg');
  assert.equal(shareImage(''), '/logo-yodi-k.png');
});

test('photo de partage : 1200 × 630 et moins de 300 Ko, même pour une photo très chargée', async () => {
  const width = 900, height = 1200, noise = Buffer.alloc(width * height * 3);
  for (let i = 0, seed = 1; i < noise.length; i++) { seed = (seed * 48271) % 2147483647; noise[i] = seed % 256; }
  const heavy = await sharp(noise, { raw: { width, height, channels: 3 } }).png().toBuffer();
  assert.ok(heavy.length > 600_000);
  const image = await toShareImage(heavy);
  const { format, width: w, height: h } = await sharp(image).metadata();
  assert.deepEqual([format, w, h], ['jpeg', 1200, 630]);
  assert.ok(image.length < 300_000, `${image.length} octets`);
});

test('descriptions : vrais noms et prix remisés, coupées entre deux mots', () => {
  assert.equal(categoryDescription([]), undefined);
  const text = categoryDescription([{ title: 'HUILE LOCKS', price: 8000 }, { title: 'HUILE DE BARBE', price: 7989, discount: 15 }]);
  assert.match(text, /^Huile Locks, Huile de Barbe\. Dès 6 791 FCFA/);
  assert.match(productDescription({ description: 'Nourrit la barbe.', price: 8000, discount: 5 }), /^7 600 FCFA, paiement à la livraison\. Nourrit la barbe\.$/);
  assert.equal(shorten('un deux trois quatre', 12), 'un deux…');
  assert.ok(shorten('mot '.repeat(100)).length <= 160);
});

test('données pour Google : un texte de produit ne peut pas fermer la balise script', () => {
  assert.ok(!jsonLd({ name: '</script><script>alert(1)</script>' }).includes('<'));
});
