import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateOrder } from '../src/utils/pricing.js';

const total = (price, coupon, tip) => calculateOrder([{price, quantity: 1}], coupon, tip).grandTotal;
test('empty bags have no extra charges', () => assert.equal(calculateOrder([], '', 20).grandTotal, 0));
test('free delivery starts above ₹20', () => {
  assert.equal(total(20), 24.98);
  assert.equal(total(20.01), 22);
  assert.equal(total(19.99, 'FREEDEL'), 21.98);
});
test('coupon caps, odd paise, tips and quantity changes', () => {
  assert.equal(total(14.99, 'WELCOME50'), 14.72);
  assert.equal(total(9.99, 'QUICKEATS', 20), 31.47);
  assert.equal(total(0.09, 'WELCOME50'), 4.02);
  assert.equal(calculateOrder([{price: 12.5, quantity: 2}]).grandTotal, 27.24);
});
test('reject invalid cart values', () => {
  assert.throws(() => total(1, 'FAKE'));
  assert.throws(() => total(1, '', -1));
  assert.throws(() => total(NaN));
});
