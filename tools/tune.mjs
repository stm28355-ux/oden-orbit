// 釣り合いの測り。node tools/tune.mjs [回数] [鍋（なければ -）] [夜の番号 3,4,5]：夜×腕前ごとに、満腹にした客・串の値の移り・大物へ入れた合計・勝ち
import { newNight } from '../src/core/game.js';
import { playNight } from '../src/core/bot.js';
import { NIGHTS } from '../src/core/nights.js';
import { par, worker } from './par.mjs';
const mid = (a, q = 0.5) => { const b = [...a].sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(b.length * q))] ?? 0; };
const WHO = [['いそぐ人 6', { look: 6 }], ['ふつう 15', { look: 15 }], ['よく見る 40', { look: 40, put: true }], ['全部見る', { look: 'all', put: true }], ['先も考える', { look: 'all', plan: 8, put: true }]];
if (!worker(({ night, who, from, m, pot }) => { const R = []; for (let i = from; i < from + m; i++) { const r = playNight(newNight(1000 + i * 37, night, pot), { ...WHO[who][1], seed: i + 1 }); R.push({ served: r.s.served.length, win: r.s.win, best: r.s.best, log: r.log.map((x) => ({ t: x.t, b: x.phase === 'boss', total: x.total, n: x.n, on: x.on, full: x.full })) }); } return R; })) {
  const M = Number(process.argv[2] ?? 24), pot = process.argv[3] && process.argv[3] !== '-' ? process.argv[3] : null, only = process.argv[4]?.split(',').map(Number);
  const f = (n) => Math.round(n).toLocaleString('ja-JP');
  const jobs = [], key = [];
  NIGHTS.forEach((_, night) => (only && !only.includes(night)) || WHO.forEach((w, who) => { const m = who === 4 ? Math.min(M, 8) : M; const c = who === 4 ? 2 : who === 3 ? 8 : m; for (let i = 0; i < m; i += c) { jobs.push({ night, who, from: i, m: Math.min(c, m - i), pot }); key.push([night, who]); } }));
  const res = await par(jobs, new URL(import.meta.url));
  NIGHTS.forEach((N, night) => { console.log(`${N.name}（${N.turns}＋${N.bossTurns}手番・大物 ${f(N.boss)}）`); WHO.forEach(([name], who) => {
    const R = res.filter((_, i) => key[i][0] === night && key[i][1] === who).flat(), L = R.flatMap((r) => r.log);
    const at = [0, 3, 6, 9, 12, 15, 18].filter((x) => x < N.turns).map((x) => f(mid(L.filter((y) => !y.b && y.t >= x && y.t < x + 3).map((y) => y.total))));
    const B = R.map((r) => r.log.filter((x) => x.b).reduce((a, x) => a + x.total, 0));
    console.log(`  ${name.padEnd(8, '　')} 満腹 ${String(mid(R.map((r) => r.served))).padStart(2)}／${N.turns}  ${at.join('→')}  大物へ ${f(mid(B, 0.25))}〜${f(mid(B))}〜${f(mid(B, 0.75))}  勝ち ${Math.round(100 * R.filter((r) => r.win).length / R.length)}%  一番 ${f(mid(R.map((r) => r.best)))}  長さ ${(L.reduce((a, x) => a + x.n, 0) / L.length).toFixed(1)}  好み ${Math.round(100 * L.filter((x) => x.on).length / L.length)}%`); }); });
}
