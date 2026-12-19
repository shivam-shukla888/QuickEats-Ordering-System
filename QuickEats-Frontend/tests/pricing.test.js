import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateOrder } from '../src/utils/pricing.js';

const total = (price, coupon, tip) => calculateOrder([{price, quantity: 1}], coupon, tip).grandTotal;
test('empty bags have no extra charges', () => assert.equal(calculateOrder([], '', 20).grandTotal, 0));
test('free delivery starts at ₹299', () => {
  assert.equal(total(298.99), 354.94);
  assert.equal(total(299), 325.95);
  assert.equal(total(99, 'FREEDEL'), 115.95);
});
test('coupon caps, odd paise, tips and quantity changes', () => {
  assert.equal(total(329, 'WELCOME50'), 257.45);
  assert.equal(total(99, 'QUICKEATS', 20), 114.95);
  assert.equal(total(0.09, 'WELCOME50'), 41.04);
  assert.equal(calculateOrder([{price: 12.5, quantity: 2}]).grandTotal, 67.25);
});
test('reject invalid cart values', () => {
  assert.throws(() => total(1, 'FAKE'));
  assert.throws(() => total(1, '', -1));
  assert.throws(() => total(NaN));
});
