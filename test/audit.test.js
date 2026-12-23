// 見せる物の総点検（手順22）：名前・文・絵・印がそろっているか、出てこない物がないか、文の数が決まりと合うか
import test from 'node:test';
import assert from 'node:assert/strict';
import { FOODS, GUESTS, POTS, SOAK, EGG_SOAK, DASHI } from '../src/core/data.js';
import { NIGHTS } from '../src/core/nights.js';
import { FEATS } from '../src/core/feats.js';
import { TAILS } from '../src/core/game.js';
import { FOOD_WORDS, GUEST_WORDS, WISH_WORDS, WISH_SHORT, WISH_ICON, SKY_WORDS } from '../src/ui/words.js';

test('具・客・好み・天気に、名前と文と印がある', () => {
  for (const k of Object.keys(FOODS)) { assert.ok(FOODS[k].name, k); assert.ok(FOOD_WORDS[k]?.length >= 1, k); }
  for (const [k, g] of Object.entries(GUESTS)) { assert.ok(GUEST_WORDS[k], k); if (g.wish !== 'boss') for (const W of [WISH_WORDS, WISH_SHORT, WISH_ICON]) assert.ok(W[g.wish], `${k}:${g.wish}`); }
  for (const k of TAILS) assert.ok(WISH_ICON[k] && WISH_SHORT[k], k);
  const names = [...Object.values(FOODS), ...Object.values(GUESTS), ...Object.values(POTS), ...FEATS].map((x) => x.name); assert.equal(new Set(names).size, names.length);
});
test('文の出だしが同じ物を作らない（似た文は読まれない）', () => {
  const heads = [...Object.values(FOOD_WORDS).map((w) => w[0]), ...Object.values(GUEST_WORDS), ...Object.values(WISH_WORDS)]; assert.equal(new Set(heads).size, heads.length);
});
test('夜の表：客・土産・鍋・大物・天気がある物だけ。どの具も客も、どこかの夜に出る', () => {
  const foods = new Set(), guests = new Set();
  for (const n of NIGHTS) {
    assert.ok(POTS[n.pot], n.id); Object.keys(POTS[n.pot].bag).forEach((k) => foods.add(k));
    for (const g of n.guests) { assert.ok(GUESTS[g] && !GUESTS[g].big, g); guests.add(g); }
    for (const g of n.gifts) { assert.ok(g === '+dashi' || g === '+stick' || FOODS[g], g); foods.add(g); }
    for (const b of [n.big].flat()) { assert.ok(GUESTS[b].big); guests.add(b); if (n.bosses) assert.ok(n.bosses[b]); }
    for (const k of n.sky) { assert.ok(SKY_WORDS[k], k); foods.add(k); }
  }
  for (const k of Object.keys(FOODS)) assert.ok(foods.has(k), `${k} が出ない`);
  for (const k of Object.keys(GUESTS)) assert.ok(guests.has(k), `${k} が出ない`);
});
test('文に書いた数が、決まりの数と同じ', () => {
  assert.ok(FOOD_WORDS.daikon.join().includes(`${SOAK[0]} から ${SOAK.at(-1)}`)); assert.ok(FOOD_WORDS.egg.join().includes(`${EGG_SOAK}手番`)); assert.ok(FOOD_WORDS.konbu.join().includes(`${Math.round(DASHI * 100)}%`));
  assert.ok(FOOD_WORDS.snow.join().includes(`${FOODS.snow.melt}手番`)); assert.ok(FOOD_WORDS.karashi.join().includes(`${FOODS.karashi.melt}手番`));
});
test('名物串は、名前が15字まで・出し方の文がある', () => { for (const f of FEATS) { assert.ok(f.name.length <= 15 && f.hint.length <= 20, f.id); } });
