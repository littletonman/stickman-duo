import assert from 'node:assert/strict';
import { test } from 'node:test';
import { balance } from '../balance.js';
import { OFFENSE } from '../site/data.js';

test('all weapons are represented in the matchup matrix without dominating the roster', () => {
  const seeds = 3;
  const {rounds, rates, pairs} = balance(seeds);
  assert.equal(pairs.length, OFFENSE.length * (OFFENSE.length - 1) / 2);
  assert.equal(rounds, pairs.length * seeds * 2);
  for (const {id} of OFFENSE) {
    assert.ok(rates[id] >= .20 && rates[id] <= .80, `${id}: ${rates[id]}`);
  }
});
