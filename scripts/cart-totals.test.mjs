import test from 'node:test';
import assert from 'node:assert/strict';
import { cartSummary, cartTotals, formatMoney } from '../lib/pricing.ts';

test('cart aggregates quantities and discounts before converting or rounding', () => {
  const totals = cartTotals([
    { price: 7989, discount: 15, quantity: 3 },
    { price: 8000, quantity: 2 },
  ]);
  assert.equal(totals.quantity, 5);
  assert.equal(totals.subtotal, 36371.95);
  assert.ok(Math.abs(totals.savings - 3595.05) < 0.000001);
  assert.equal(formatMoney(totals.subtotal, 'USD', 625), '58.20 USD');
  assert.equal(formatMoney(totals.subtotal, 'XOF', 625).replace(/\s/g, ' '), '36 372 FCFA');
});

test('empty cart has no totals or savings; undiscounted quantities retain their price', () => {
  assert.deepEqual(cartTotals([]), { quantity: 0, subtotal: 0, savings: 0 });
  assert.deepEqual(cartTotals([{ price: 8000, quantity: 2 }]), { quantity: 2, subtotal: 16000, savings: 0 });
});

test('cart summary always adds up on screen: subtotal − discount = total', () => {
  const number = text => Number(text.replace(/[^\d.]/g, ''));
  for (const [currency, rate] of [['XOF', 1], ['USD', 562.33]]) {
    for (let quantity = 1; quantity <= 40; quantity++) {
      const { gross, discount, total } = cartSummary([{ price: 7989, discount: 15, quantity }, { price: 6500, discount: 5, quantity: 3 }], currency, rate);
      assert.ok(Math.abs(number(gross) - number(discount) - number(total)) < 0.001, `${gross} − ${discount} ≠ ${total}`);
    }
  }
  assert.equal(cartSummary([{ price: 8000, quantity: 2 }], 'XOF', 1).discount, null);
});
