import test from 'node:test';
import assert from 'node:assert/strict';
import { newNight, aim, shoot, place, reckon, seatOf, eyeFor, dirOf, azel, alignDir, offLine, wishOf, SEATS } from '../src/core/game.js';
import { choose, placeAll, playNight } from '../src/core/bot.js';
import { SOAK, HIT, FOODS, R_IN, GAP, EL } from '../src/core/data.js';
import { NIGHTS } from '../src/core/nights.js';

const h = (k, o = {}) => ({ id: Math.random(), k, age: 0, ...o });
const V = (list, o) => reckon(list.map((x) => (typeof x === 'string' ? h(x) : x)), o).V;

test('足す・掛ける：説明の文の通りの数になる', () => {
  assert.equal(V([h('daikon', { age: 0 })]), SOAK[0]);
  assert.equal(V([h('daikon', { age: 99 })]), 64);
  assert.equal(V([h('daikon', { age: 8 }), 'egg']), 128);
  assert.equal(V([h('daikon', { age: 8 }), h('egg', { age: 6 })]), 192);
  assert.equal(V(['egg', h('daikon', { age: 8 })]), 64, '手前の掛け算は、掛ける物がない');
  assert.equal(V(['tsumire', 'tsumire', 'tsumire']), 10 + 30 + 90);
  assert.equal(V([h('daikon', { age: 8 }), 'konnyaku']), 128);
  assert.equal(V(['tsumire', 'egg', 'konnyaku']), 40);
  assert.equal(V(['tsumire', h('chikuwa', { hole: true })]), 50);
  assert.equal(V(['tsumire', h('chikuwa', { hole: false })]), 20);
  assert.equal(V(['tsumire', h('daikon', { age: 0 }), 'kinchaku']), 13 * 3, '巾着は、自分も1種類に数える');
  assert.equal(V([h('potato', { age: 0 })]), 70);
  assert.equal(V([h('potato', { age: 9 })]), 6);
  assert.equal(V(['tsumire', 'snow']), 5);
  assert.equal(V(['tsumire', 'karashi']), 30);
  assert.equal(V([h('ganmo', { sip: 200 })]), 208);
  assert.equal(V(['tsumire', 'egg', 'naruto']), (10 * 2) * 2 + 10, 'なるとは、奥から手前へもう一度');
});
test('だしは、足す数だけを増やす。がんもの吸った分は、二重に増えない', () => {
  assert.equal(V(['tsumire'], { dashi: 10 }), 23);
  assert.equal(V(['tsumire', 'egg'], { dashi: 10 }), 46);
  assert.equal(V([h('ganmo', { sip: 992 })], { dashi: 10 }), 1000);
});
test('逆から食べる客・手前を3回食べる客', () => {
  assert.equal(V(['egg', 'tsumire'], { reverse: true }), 20);
  assert.equal(V(['tsumire', 'egg'], { thrice: true }), 60);
});
test('客の席：その客を奥に見る向きなら、必ずその席に届く', () => {
  for (let i = 0; i < SEATS; i++) for (const el of [EL.min, 0, 0.5, EL.max]) assert.equal(seatOf(eyeFor(i, el)), i);
});
test('見えている重なりだけが刺さる（線からの遠さで決まる）', () => {
  for (let seed = 1; seed < 30; seed++) {
    const s = newNight(seed, seed % 6); const u = dirOf(seed, 0.2), m = s.pot[seed % s.pot.length];
    const a = aim(s, u, m.id);
    assert.ok(a.seq.some((q) => q.id === m.id), '軸は必ず刺さる');
    for (const p of s.pot) { const near = offLine(a.line, p)[0] <= (FOODS[p.k].hit ?? HIT); const q = a.seq.find((x) => x.id === p.id); assert.equal(!!q && !q.grabbed, near); }
  }
});
test('見本の値と、打った結果が同じ。打つ前の state は変わらない', () => {
  let s = newNight(3, 1);
  for (let i = 0; i < 12; i++) {
    const c = choose(s, { look: 12, seed: 1 }), before = JSON.stringify(s), a = aim(s, c.u, c.id), { s: n, ev } = shoot(s, c.u, c.id);
    assert.equal(JSON.stringify(s), before);
    assert.equal(ev.total, a.total);
    if (ev.fed) assert.equal(ev.fed.after, Math.max(0, ev.fed.before - a.total));
    s = n;
  }
});
test('具の数は減らない（刺した数だけ、刺した側から入る）', () => {
  let s = newNight(5, 0); const count = (q) => [...q.pot.map((p) => p.k), ...q.next, ...q.out].filter((k) => !FOODS[k].junk).length, n0 = count(s), pot0 = s.pot.length;
  for (let i = 0; i < 10; i++) { const c = choose(s, { look: 8, seed: 2 }); const { s: n, ev } = shoot(s, c.u, c.id); for (const id of ev.entered) { const p = n.pot.find((q) => q.id === id); assert.ok(p); } s = n; assert.equal(count(s), n0); assert.equal(s.pot.length, pot0); }
});
test('具どうしは重ならず、玉の中にある', () => {
  for (let seed = 1; seed < 12; seed++) { const s = newNight(seed, 0); for (const p of s.pot) assert.ok(Math.hypot(p.x, p.y, p.z) <= R_IN + 1e-6); let bad = 0; for (let i = 0; i < s.pot.length; i++) for (let j = 0; j < i; j++) { const a = s.pot[i], b = s.pot[j]; if (Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < GAP * 0.72) bad++; } assert.equal(bad, 0, `種 ${seed}`); }
});
test('同じ種・同じ打ち方なら同じ夜。記録に残す丸めた向きで、組み立て直せる', () => {
  const run = () => { let s = newNight(77, 5); const log = []; for (let i = 0; i < 9; i++) { s = placeAll(s, { seed: 4 }); const c = choose(s, { look: 10, seed: 4 }); const l = Math.hypot(...c.u.map((x) => Math.round(x * 1e4) / 1e4)), u = c.u.map((x) => Math.round(x * 1e4) / 1e4 / l); const r = shoot(s, u, c.id); log.push(r.ev?.total); s = r.s; } return JSON.stringify([log, s]); };
  assert.equal(run(), run());
});
test('どの夜も、最後まで進んで終わる（行き止まりがない）', () => {
  for (let n = 0; n < NIGHTS.length; n++) for (const seed of [1, 2, 3]) { const { s, log } = playNight(newNight(seed, n), { look: 4, seed }); assert.equal(s.phase, 'end'); assert.ok(log.length >= NIGHTS[n].turns); assert.equal(s.win, s.seats[0].hp === 0); }
});
test('大物の決まり：赤鬼は同じ長さを食べない・がしゃどくろは前より大きい串だけ・九尾は合った数だけ倍々', () => {
  const seq = (n) => Array.from({ length: n }, () => ({ ...h('daikon'), p: { x: 0, y: 0, z: 0 } }));
  assert.equal(wishOf('newlen', { seq: seq(3), g: { used: [3, 4] } }).x, 0);
  assert.equal(wishOf('newlen', { seq: seq(5), g: { used: [3, 4] } }).x, 3);
  assert.equal(wishOf('rise', { seq: seq(1), V: 100, g: { last: 100 } }).x, 0);
  assert.equal(wishOf('rise', { seq: seq(1), V: 101, g: { last: 100, streak: 2 } }).x, 3);
  assert.equal(wishOf('once', { seq: seq(1), V: 39, g: { hp: 40 } }).x, 0);
});
test('土産を入れる：見ている面に置かれ、ちくわの穴は目の方を向く', () => {
  const s = { ...newNight(2, 0), hand: ['chikuwa', 'chikuwa'] }, u = dirOf(1, 0.3), n = place(s, u, [0, 0, 0]);
  assert.equal(n.hand.length, 1); assert.equal(n.pot.length, s.pot.length + 1); assert.equal(s.hand.length, 2);
  const c = n.pot.at(-1); const a = aim(n, u, c.id); assert.equal(a.seq.find((q) => q.id === c.id).hole, true);
});
test('重なる向きの計算：a が手前、b が奥で、両方が刺さる', () => {
  const s = newNight(9, 0); let n = 0;
  for (const a of s.pot) for (const b of s.pot) { if (a === b) continue; const u = alignDir(a, b); if (!u) continue; n++; const q = aim(s, u, a.id).seq.map((x) => x.id); assert.ok(q.indexOf(a.id) >= 0 && q.indexOf(a.id) < q.indexOf(b.id)); assert.ok(azel(u).el <= EL.max + 1e-9); }
  assert.ok(n > 100);
});
test('氷：串はそこで止まり、奥の具は刺さらない。たこ足は氷をつかまない', () => {
  const s = newNight(1, 0); const mk = (id, k, z) => ({ id, k, x: 0, y: 0, z, ax: [0, 0, 1], age: 0 }); s.pot = [mk(1, 'tsumire', 3), mk(2, 'ice', 1), mk(3, 'egg', -1), mk(4, 'tako', -3)];
  assert.deepEqual(aim(s, dirOf(0, 0), 1).seq.map((q) => q.k), ['tsumire', 'ice']);
  assert.equal(aim(s, dirOf(0, 0), 1).base, 10);
  assert.ok(!aim(s, dirOf(Math.PI, 0), 1).seq.some((q) => q.id === 1), '逆から打つと、氷の手前まで');
  assert.equal(aim(s, dirOf(0, 0), 1).wish.n ?? 1, 1, '氷は長さに数えない');
});
