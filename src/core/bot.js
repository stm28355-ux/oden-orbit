// 人のつもりのボット。心臓部と同じ関数だけで遊ぶ。
// look：1手番に、何通りの向きを見るか（人は 8〜40。全部見るボットは all）。plan：次の手まで考えるか
import { aim, alignDir, shoot, place, azel, dirOf, norm, clampEl } from './game.js';
import { EL as LIM, R_IN } from './data.js';
import { rand } from './rng.js';

const rng = (seed) => { let q = seed >>> 0; return () => { const [v, n] = rand(q); q = n; return v; }; };
const turnDir = (u, da, de) => { const { az, el } = azel(u); return dirOf(az + da, Math.max(LIM.min, Math.min(LIM.max, el + de))); };

// 全部の組（手前 a・奥 b）の向き
export function* allAims(s) { for (const a of s.pot) for (const b of s.pot) { if (a === b) continue; const u = alignDir(a, b); if (u) yield [u, a.id]; } }

// この串のうれしさ：腹をどれだけ満たすか（入りすぎは数えない）。客の土産と、帰りそうかも少し見る
export function worth(s, a, w = {}) {
  if (!a.guest) return 0;
  const g = a.guest;
  if (s.phase === 'boss') { // 赤鬼は、短い串で済む長さから使わない。がしゃどくろは、始めに大きすぎる串を出すと後が続かない
    if (g.id === 'gasha' && s.sticks > 1 && a.total) return Math.min(a.total, Math.max(1.6 * (g.last ?? 0), g.hp * 0.12)) + a.total * 0.02;
    return a.total;
  }
  const fill = Math.min(a.total, g.hp) / g.max;
  const done = a.total >= g.hp;
  return fill + (done ? 0.6 + (g.gift === '+dashi' ? 0.2 : 0) : 0) - (done ? 0 : g.pat <= 1 ? fill * 0.9 : 0) + Math.min(0.15, a.dashi * 0.08) - 0.012 * a.seq.length + 1e-9 * a.total + (w.bias ?? 0);
}
export function choose(s, { look = 12, seed = 1, plan = 0 } = {}) {
  const r = rng(seed * 7919 + s.turn * 104729 + 13);
  let best = null;
  const cand = [];
  const see = (u, id) => { const a = aim(s, u, id); if (!a.seq.length) return; const v = worth(s, a); if (plan) cand.push([v, u, id]); if (!best || v > best.v) best = { v, u, id, a }; return v; };
  if (look === 'all') for (const [u, id] of allAims(s)) see(u, id);
  else {
    // 人：目立つ具を1つ押して軸にし、客の向きを中心に回して、重なりを見つけた所で止める
    let n = 0;
    let guard = 0;
    while (n < look || (!best && guard++ < 200)) {
      const m = s.pot[Math.floor(r() * s.pot.length)];
      if (m.k === 'chikuwa') { for (const q of [1, -1]) { const e = clampEl([m.ax[0] * q, m.ax[1] * q, m.ax[2] * q]); see(e, m.id); n++; } } // 穴がのぞける向き
      const spins = Math.max(1, Math.min(look - n, 4 + Math.floor(r() * 4)));
      for (let i = 0; i < spins; i++, n++) {
        const b = s.pot[Math.floor(r() * s.pot.length)];
        if (b === m) continue;
        const u = alignDir(m, b);
        if (!u) continue;
        see(turnDir(u, (r() - 0.5) * 0.05, (r() - 0.5) * 0.05), m.id);
      }
    }
  }
  if (plan && cand.length) {
    cand.sort((a, b) => b[0] - a[0]);
    let top = null;
    for (const [v, u, id] of cand.slice(0, plan)) {
      const n = shoot(s, u, id).s;
      let f = 0;
      if (n.phase !== 'end') for (const [u2, id2] of allAims(n)) { const w = worth(n, aim(n, u2, id2)); if (w > f) f = w; }
      const tot = s.phase === 'boss' ? v + f : v + 0.9 * f;
      if (!top || tot > top.tot) top = { tot, v, u, id };
    }
    best = { ...top, a: aim(s, top.u, top.id) };
  }
  return best;
}
// もらった具：真ん中の近くへ入れる（だれでもする）。線の上に置く人は、一番よい線の途中へ
export function placeAll(s, { seed = 1, put = false, look = 12 } = {}) {
  while (s.hand.length) {
    const r = rng(seed * 31 + s.turn * 17 + s.hand.length);
    if (put) { // 今見つけている一番の列の、手前・途中・奥のどこかへ置いてみて、よくなる所に
      const c = choose(s, { look, seed });
      const { o, d } = c.a.line, ts = c.a.seq.map((h) => h.t).sort((x, y) => x - y), base = -(o[0] * d[0] + o[1] * d[1] + o[2] * d[2]);
      let top = null;
      for (const T of [ts[0] - 1.3, ...ts.map((x) => x + 0.75), ts.at(-1) + 1.4]) {
        const p = [o[0] + d[0] * T, o[1] + d[1] * T, o[2] + d[2] * T];
        if (Math.hypot(...p) > R_IN * 0.95) continue;
        for (const ax of [c.u, dirOf(0, 0)]) { const q = place(s, ax, p); const v = worth(q, aim(q, c.u, q.pot.at(-1).id)); if (!top || v > top.v) top = { v, q }; }
      }
      if (top) { s = top.q; continue; }
    }
    const u = dirOf(r() * 6.28, 0.2), a = r() * 6.28, d = r() * R_IN * 0.6;
    const right = norm([u[2], 0, -u[0]]);
    s = place(s, u, [right[0] * Math.cos(a) * d, Math.sin(a) * d, right[2] * Math.cos(a) * d]);
  }
  return s;
}
export function playNight(s, opt = {}) {
  const log = [];
  while (s.phase !== 'end') {
    s = placeAll(s, opt);
    const c = choose(s, opt);
    const { s: n, ev } = shoot(s, c.u, c.id);
    log.push({ t: s.turn, phase: s.phase, guest: ev.guest?.id, need: ev.guest?.hp, n: ev.seq.length, total: ev.total, base: ev.base, on: ev.wish.on, full: ev.fed?.full, once: ev.fed?.once, kinds: ev.seq.map((h) => h.k), dashi: s.dashi });
    s = n;
  }
  return { s, log };
}
