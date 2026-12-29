import test from 'node:test';
import assert from 'node:assert/strict';
import { view } from '../index.js';

test('view shows an empty-state message instead of an empty table when a wallet holds no memecoins', () => {
  const out = view({ wallet: 'AEjQP2gxyVrrtJqUw5dCoNLgfjXhoTreJY8sTKar6dPv', value_usd: 0, count: 0, holdings: [] });
  assert.match(out, /No memecoin holdings found\./);
  assert.doesNotMatch(out, /MINT|-{3,}/, 'expected no table header or separator line');
});
