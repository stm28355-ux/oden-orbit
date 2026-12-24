// 単調さの記録：夜ごとに「人がしたこと」（届けた客の好み・列の決め手）を数える。node tools/mono.mjs <出力.json>
import { writeFileSync } from 'node:fs';
import { newNight, shoot, aim } from '../src/core/game.js';
import { choose, placeAll } from '../src/core/bot.js';
import { NIGHTS } from '../src/core/nights.js';
import { par, worker } from './par.mjs';
const act = (a) => {
  const st = a.steps, has = (f) => st.some(f), n = (k) => st.filter((x) => x.k === k).length;
  if (has((x) => x.k === 'ice')) return '氷で止める';
  if (has((x) => x.k === 'karashi')) return 'からしを取る';
  if (has((x) => x.op.t === 'echo' && x.op.n > 0)) return 'うずまきで折り返す';
  if (has((x) => x.k === 'chikuwa' && x.op.t === '*' && !x.op.copy)) return '穴を通す';
  if (has((x) => x.grabbed)) return 'たこでつかむ';
  if (n('tsumire') >= 2) return 'だんごをそろえる';
  if (has((x) => x.k === 'kinchaku' && x.op.v >= 3)) return '混ぜて巾着';
  if (a.dashi) return 'だしを育てる';
  if (has((x) => x.k === 'ganmo' && x.op.v >= 20)) return 'がんもに吸わせる';
  if (has((x) => x.k === 'potato' && x.op.v >= 30)) return '新しいいも';
  if (has((x) => x.k === 'daikon' && x.op.v >= 18)) return 'しみた大根';
  return '足して掛ける';
};
if (!worker(({ night, look, M }) => { const A = {}; for (let i = 0; i < M; i++) { let s = newNight(300 + i * 53, night); while (s.phase !== 'end') { s = placeAll(s, { look, seed: i, put: look >= 40 }); const c = choose(s, { look, seed: i }); const a = aim(s, c.u, c.id); const w = a.wish.on ? `好み：${a.wishId}` : '好みなし'; A[act(a)] = (A[act(a)] ?? 0) + 1; A[w] = (A[w] ?? 0) + 1; s = shoot(s, c.u, c.id).s; } } return A; })) {
  const res = await par(NIGHTS.map((_, night) => ({ night, look: 30, M: 16 })), new URL(import.meta.url));
  writeFileSync(process.argv[2], JSON.stringify({ game: 'Oden Orbit', unit: '夜', segments: NIGHTS.map((N, i) => ({ name: N.name, actions: res[i] })) }));
}
