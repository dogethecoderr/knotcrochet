// Run with: node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { clean, count, total, money, MAX_EACH } from './cart.js';

test('totals add up in whole cents', () => {
  const cart = clean({ capybara: 1, chickens: 2, 'jumbo-jellyfish': 3 });
  assert.equal(count(cart), 6);
  assert.equal(total(cart), 500 + 2 * 700 + 3 * 1500);
  assert.equal(money(total(cart)), '$64');
  assert.equal(money(1250), '$12.50');
});

test('bad stored data is dropped, not trusted', () => {
  assert.deepEqual(clean(null), {});
  assert.deepEqual(clean('nope'), {});
  assert.deepEqual(clean({ capybara: -3, chickens: 1.5, octos: 1, handbag: 2 }), {});
  assert.deepEqual(clean({ capybara: 999 }), { capybara: MAX_EACH });
  assert.equal(total(clean({})), 0);
});
