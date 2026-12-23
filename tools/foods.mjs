// 具の強さ。「＋4」＝始めの鍋に4つ足した夜（1つの具としての効き）、「だけ」＝土産を1種類だけにした夜（1種類で足りないか）
// node tools/foods.mjs [夜] [回数] [look]
import { newNight } from '../src/core/game.js';
import { playNight } from '../src/core/bot.js';
import { NIGHTS } from '../src/core/nights.js';
import { POTS, FOODS } from '../src/core/data.js';
import { par, worker } from './par.mjs';
const mean = (a) => Math.exp(a.reduce((x, y) => x + Math.log(Math.max(1, y)), 0) / a.length);
if (!worker(({ night, M, look, gifts, add }) => {
  const N = NIGHTS[night], keep = N.gifts, bag = POTS.plain.bag;
  if (gifts) N.gifts = gifts;
  POTS.plain.bag = add ? { ...bag, [add]: (bag[add] ?? 0) + 4 } : bag;
  const R = []; for (let i = 0; i < M; i++) R.push(playNight(newNight(500 + i * 91, night), { look, seed: i }));
  N.gifts = keep; POTS.plain.bag = bag;
  const B = (r) => r.log.filter((x) => x.phase === 'boss');
  // その具が鍋にあった夜の、串に入った割合（掛け算としての効き目が使われたか）
  return { boss: mean(R.map((r) => B(r).reduce((q, x) => q + x.total, 0))), best: mean(R.map((r) => r.s.best)), served: R.reduce((a, r) => a + r.s.served.length, 0) / M };
})) {
  const night = Number(process.argv[2] ?? 0), M = Number(process.argv[3] ?? 40), look = Number(process.argv[4] ?? 40);
  const kinds = Object.keys(FOODS), J = { night, M, look };
  const gifts = [...kinds.map((k) => [k]), ['+dashi'], ['+stick']];
  const res = await par([J, { ...J, add: 'none' in FOODS ? 'none' : undefined }, ...kinds.map((add) => ({ ...J, add })), ...gifts.map((g) => ({ ...J, gifts: g }))], new URL(import.meta.url));
  const f = (n) => Math.round(n).toLocaleString('ja-JP'), all = res[0];
  console.log('ふつう', f(all.boss), '一番の串', f(all.best), '満腹', all.served.toFixed(1));
  gifts.forEach(([k], i) => { const a = i < kinds.length ? res[2 + i] : null, o = res[2 + kinds.length + i]; console.log(k.padEnd(9), a ? `＋4 ×${(a.boss / all.boss).toFixed(2)}` : '        ', `だけ ×${(o.boss / all.boss).toFixed(2)}（満腹 ${o.served.toFixed(1)}）`); });
}
