// Oden Orbit の決まり（描かない・時計を見ない・乱数は種つき）。画面もボットもテストも、同じ関数を使う。
// 1. 見えている重なりが、そのまま刺さる（目から具へのまっすぐな線）
// 2. 手前から順に計算する（裏から見ると順が逆）
// 3. 奥に座っている客に届く。串の跡へ、まわりの具が寄る。刺した側から新しい具が入る
import { rand } from './rng.js';
import { FOODS, GUESTS, POTS, R_IN, GAP, EYE, HIT, PULL, EL, SOAK, EGG_SOAK, HOLE, TAKO, DASHI, SIP } from './data.js';
import { NIGHTS } from './nights.js';

export const SAVE_VERSION = 1;
export const TAU = Math.PI * 2;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dirOf = (az, el) => [Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)];
export const azel = (u) => ({ az: Math.atan2(u[0], u[2]), el: Math.asin(Math.max(-1, Math.min(1, u[1]))) });
export const clampEl = (u) => { const { az, el } = azel(u); return dirOf(az, Math.max(EL.min, Math.min(EL.max, el))); };

// ---- 乱数（state.seed を進める） ----
const roll = (s) => { const [v, n] = rand(s.seed); s.seed = n; return v; };
const pick = (s, a) => a[Math.floor(roll(s) * a.length)];
const shuffle = (s, a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(roll(s) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const rndDir = (s) => { const c = roll(s) * 2 - 1, a = roll(s) * TAU, r = Math.sqrt(1 - c * c); return [r * Math.cos(a), c, r * Math.sin(a)]; };

// ---- 客の席：真ん中から見た向き（目の反対側にいる客へ届く） ----
export const SEATS = 3;
export const seatAz = (i) => (i * TAU) / SEATS;
export const seatOf = (u) => { // u：真ん中から目への向き。奥は -u
  const a = Math.atan2(-u[0], -u[2]);
  return ((Math.round(a / (TAU / SEATS)) % SEATS) + SEATS) % SEATS;
};
// その席へ届く、真ん中の向き
export const eyeFor = (seat, el = 0.2) => dirOf(seatAz(seat) + Math.PI, el);

// ---- 具の効き目 ----
export const soakLv = (age) => Math.min(SOAK.length - 1, Math.floor(age));
export const dashiMul = (d) => 1 + d * DASHI; // だし1つごとに、足す味が増える

// 並び（手前から）を順に計算する。返すのは、1つずつの「足す・掛ける」と、その時の値
export function reckon(seq, { dashi = 0, reverse = false, thrice = false } = {}) {
  const D = dashiMul(dashi);
  const list = reverse ? [...seq].reverse() : seq;
  const steps = [];
  let V = 0, balls = 0;
  const kinds = new Set();
  const run = (op) => { if (op.t === '+') V += op.v; else if (op.t === '*') V *= op.v; };
  list.forEach((h, i) => {
    const plus = (v) => ({ t: '+', v: Math.round(v * D) });
    const times = (v) => ({ t: '*', v });
    let op;
    switch (h.k) {
      case 'daikon': op = plus(SOAK[soakLv(h.age)]); break;
      case 'egg': op = times(h.age >= EGG_SOAK ? 3 : 2); break;
      case 'konnyaku': { const p = steps[i - 1]; op = p && p.op.t !== 'echo' ? { ...p.op, copy: true } : p ? times(2) : plus(3); break; }
      case 'hanpen': op = plus(4 + 5 * i); break;
      case 'tsumire': op = plus(10 * 3 ** balls); balls++; break;
      case 'chikuwa': op = h.hole ? times(5) : plus(10); break;
      case 'tako': op = plus(6 + 4 * (h.grab ?? 0)); break;
      case 'konbu': op = { ...plus(4), dashi: 1 }; break;
      case 'ganmo': op = plus((8 + (h.sip ?? 0)) / D); break; // 吸った分は、もう味がついている
      case 'kinchaku': op = kinds.size ? times(new Set([...kinds, h.k]).size) : plus(6); break;
      case 'potato': op = plus(Math.max(6, 70 - 11 * h.age)); break;
      case 'naruto': op = { t: 'echo', n: i }; break;
      case 'snow': op = times(0.5); break;
      case 'karashi': op = times(3); break;
      case 'ice': op = { t: 'stop' }; break;
      default: op = plus(1);
    }
    if (op.t === 'echo') { // うずまき：手前の具を、奥から手前へもう一度
      const from = V;
      for (let j = i - 1; j >= 0; j--) if (steps[j].op.t !== 'echo') run(steps[j].op);
      op.from = from;
      if (!i) { V += Math.round(5 * D); op = { t: '+', v: Math.round(5 * D) }; }
    } else run(op);
    if (thrice && i === 0) { run(op); run(op); op = { ...op, times: 3 }; }
    V = Math.round(V);
    if (!FOODS[h.k].junk) kinds.add(h.k);
    steps.push({ id: h.id, k: h.k, op, v: V, grabbed: h.grabbed ?? false });
  });
  return { V, steps, kinds: kinds.size, dashi: steps.filter((x) => x.op.dashi).length };
}

// 目から具（mark）への線。u は真ん中から目への向き
export function lineOf(s, u, markId) {
  const m = s.pot.find((p) => p.id === markId);
  const o = [u[0] * EYE, u[1] * EYE, u[2] * EYE];
  const t = m ? [m.x, m.y, m.z] : [0, 0, 0];
  return { o, d: norm([t[0] - o[0], t[1] - o[1], t[2] - o[2]]) };
}
export function offLine({ o, d }, p) { // [線からの遠さ, 線に沿った位置]
  const w = [p.x - o[0], p.y - o[1], p.z - o[2]];
  const t = dot(w, d);
  return [Math.hypot(w[0] - d[0] * t, w[1] - d[1] * t, w[2] - d[2] * t), t];
}

const lineDist = (p, a, b) => { // 点と線分
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [p.x - a[0], p.y - a[1], p.z - a[2]];
  const t = Math.max(0, Math.min(1, dot(w, ab) / (dot(ab, ab) || 1)));
  return Math.hypot(w[0] - ab[0] * t, w[1] - ab[1] * t, w[2] - ab[2] * t);
};

// 今ここから打つと何が起きるか（画面の見本もボットもこれを使う。state は変えない）
export function aim(s, u, markId) {
  const line = lineOf(s, u, markId);
  const hits = [];
  for (const p of s.pot) {
    const [d, t] = offLine(line, p);
    if (d <= (FOODS[p.k].hit ?? HIT)) hits.push({ id: p.id, k: p.k, age: p.age, sip: p.sip, t, p, hole: p.k === 'chikuwa' && Math.abs(dot(p.ax, line.d)) >= HOLE });
  }
  hits.sort((a, b) => a.t - b.t);
  const wall = hits.findIndex((h) => h.k === 'ice'); // 氷：串はそこで止まる
  if (wall >= 0) hits.length = wall + 1;
  // たこ足：近くの具をつかんで、自分のすぐ奥に並べる（つかんだたこ足も、つかむ）
  const seen = new Set(hits.map((h) => h.id));
  const seq = [];
  const put = (h) => {
    seq.push(h);
    if (h.k !== 'tako') return;
    const near = s.pot.filter((q) => !seen.has(q.id) && q.k !== 'ice').map((q) => [dist([q.x, q.y, q.z], [h.p.x, h.p.y, h.p.z]), q]).filter(([d]) => d <= TAKO.r).sort((a, b) => a[0] - b[0] || a[1].id - b[1].id).slice(0, TAKO.n);
    const got = [];
    for (const [, q] of near) if (seen.size < TAKO.max) { seen.add(q.id); got.push(q); }
    h.grab = got.length;
    for (const q of got) put({ id: q.id, k: q.k, age: q.age, sip: q.sip, t: h.t, p: q, hole: false, grabbed: true });
  };
  hits.forEach(put);
  const seat = s.phase === 'boss' ? 0 : seatOf(u);
  const g = s.seats[seat];
  const G = g ? GUESTS[g.id] : null;
  const wishId = g ? wishNow(s, g) : null;
  const r = reckon(seq, { dashi: s.dashi, reverse: wishId === 'reverse', thrice: wishId === 'first' });
  const w = g ? wishOf(wishId, { seq, u, line, r, V: r.V, g }) : { x: 1, on: false };
  const total = Math.round(r.V * w.x);
  return { seq, line, seat, guest: g, wish: w, wishId, base: r.V, total, steps: r.steps, dashi: r.dashi, kinds: r.kinds, G };
}

// ---- 客の好み。x：掛かる倍率、on：好みに合ったか、n：あといくつ など ----
const BOSS_WISH = ['long', 'mixed', 'above', 'three', 'round', 'hot'];
export const TAILS = ['long', 'round', 'fish', 'hot', 'three', 'above', 'mixed', 'fresh', 'span'];
export const wishNow = (s, g) => (g.id === 'onyudo' ? BOSS_WISH[(s.bossTurn ?? 0) % BOSS_WISH.length] : GUESTS[g.id].wish);
const WISH_X = { long: 2, round: 1.5, hot: 2, three: 3, fish: 1.5, above: 2, mixed: 3, fresh: 1.5, span: 2 };
export function wishOf(w, { seq, u, line, r, V, g }) {
  const n = seq.filter((h) => !FOODS[h.k].junk).length;
  const pow = (k) => ({ x: Math.round(WISH_X[w] ** k * 100) / 100, on: k > 0, n: k });
  switch (w) {
    case 'long': return n >= 6 ? { x: 4, on: true, n } : { x: n >= 4 ? 2 : 1, on: n >= 4, n };
    case 'round': return pow(seq.filter((h) => FOODS[h.k].round).length);
    case 'fish': return pow(seq.filter((h) => FOODS[h.k].fish).length);
    case 'fresh': return pow(seq.filter((h) => h.age <= 1).length);
    case 'hot': { const c = -dot(line.o, line.d); const p = [line.o[0] + line.d[0] * c, line.o[1] + line.d[1] * c, line.o[2] + line.d[2] * c]; const q = Math.hypot(...p); return { x: q <= 0.8 ? 2.5 : 1, on: q <= 0.8, n: q }; }
    case 'three': return { x: n === 3 ? 3 : 1, on: n === 3, n };
    case 'above': { const { el } = azel(u); return { x: el >= 0.6 ? 2.5 : 1, on: el >= 0.6, n: el }; }
    case 'mixed': return { x: n >= 3 && r.kinds === n ? 3 : 1, on: n >= 3 && r.kinds === n, n: r.kinds };
    case 'span': { const L = n >= 2 ? dist([seq[0].p.x, seq[0].p.y, seq[0].p.z], [seq[n - 1].p.x, seq[n - 1].p.y, seq[n - 1].p.z]) : 0; return { x: L >= 5 ? 2.5 : 1, on: L >= 5, n: L }; }
    case 'nine': { // 尾ごとの好み。残っている尾をいくつ同時に満たすかで、倍々になる
      const left = g.tails ?? TAILS;
      const got = left.filter((k) => { const q = wishOf(k, { seq, u, line, r, V, g }); return ['round', 'fish', 'fresh'].includes(k) ? q.n >= 2 : q.on; });
      return { x: 2 ** got.length, on: got.length > 0, n: got.length, got, left };
    }
    case 'newlen': { const used = g.used ?? []; const ok = !used.includes(n); return { x: ok ? 1 + used.length : 0, on: ok, n, used }; }
    case 'rise': { const ok = V > (g.last ?? 0); return { x: ok ? 1 + (g.streak ?? 0) : 0, on: ok, n: g.last ?? 0 }; }
    case 'once': { const ok = V >= g.hp; return { x: ok ? 1 : 0, on: ok, n: g.hp }; }
    default: return { x: 1, on: w === 'reverse' || w === 'first', n: 0 };
  }
}

// ---- 夜の始まり ----
export function newNight(seed = 1, night = 0, pot = null, level = 0) {
  const N = NIGHTS[night];
  pot ??= N.pot;
  const s = { v: SAVE_VERSION, seed: seed >>> 0, seed0: seed >>> 0, night, level, potId: pot, nid: 1, turn: 0, bossTurn: 0, phase: 'guests', dashi: 0, pot: [], next: [], out: [], hand: [], seats: [null, null, null], queue: [], sticks: N.turns, served: [], score: 0, best: 0, bestSeq: [], sky: N.sky };
  if (N.skies) s.sky = shuffle(s, [...N.sky]).slice(0, N.skies); // 百鬼夜行：天気は毎晩ちがう
  const all = shuffle(s, Object.entries(POTS[pot].bag).flatMap(([k, n]) => Array(n).fill(k)));
  s.next = all.splice(0, 5);
  for (const k of all) s.pot.push(make(s, k, rndDir(s).map((x) => x * R_IN * Math.cbrt(roll(s)))));
  for (const p of s.pot) p.age = Math.floor(roll(s) * 3);
  settle(s.pot);
  // 客の並び：同じ客が続かないように、袋から順に
  let bag = [];
  let prev = null;
  while (s.queue.length < N.turns * 4) {
    if (!bag.length) bag = shuffle(s, [...N.guests]);
    const g = bag[0] === prev && bag.length > 1 ? bag.splice(1, 1)[0] : bag.shift();
    prev = g;
    s.queue.push(g);
  }
  s.giftBag = [];
  for (let i = 0; i < SEATS; i++) seatNext(s, i, N.start?.[i]);
  return s;
}
function make(s, k, [x, y, z], ax = null) {
  return { id: s.nid++, k, x, y, z, ax: ax ?? rndDir(s), age: 0, ...(k === 'ganmo' ? { sip: 0 } : {}) };
}
function giftFor(s) {
  const N = NIGHTS[s.night];
  if (!s.giftBag.length) s.giftBag = shuffle(s, [...N.gifts]);
  return s.giftBag.shift();
}
export const hungerAt = (s, t) => { const N = NIGHTS[s.night]; return Math.round(N.hp * 1.25 ** (s.level ?? 0) * N.grow ** t); };
export const bigOf = (s) => { const N = NIGHTS[s.night]; return Array.isArray(N.big) ? N.big[(s.seed0 + s.level) % N.big.length] : N.big; };
export const bossHp = (s) => { const N = NIGHTS[s.night]; return Math.round((N.bosses?.[bigOf(s)] ?? N.boss) * 1.7 ** (s.level ?? 0)); };
function seatNext(s, i, fixed) {
  const N = NIGHTS[s.night];
  if (s.phase !== 'guests') { s.seats[i] = null; return; }
  const seated = s.seats.filter(Boolean).map((g) => g.id);
  let j = s.queue.findIndex((g) => !seated.includes(g));
  if (j < 0) j = 0;
  const id = fixed?.id ?? s.queue.splice(j, 1)[0];
  const hp = Math.max(8, Math.round(hungerAt(s, s.turn) * (0.75 + 0.5 * roll(s)) * (N.scale?.[id] ?? 1)));
  s.seats[i] = { id, hp, max: hp, pat: N.pat + Math.floor(roll(s) * 3), gift: fixed?.gift ?? giftFor(s), n: s.nid++ };
}

// ---- 具を押しのけ合わせて落ち着かせる（決まった回数だけ） ----
export function settle(pot, fixed = null) {
  for (let it = 0; it < 48; it++) {
    let moved = 0;
    for (let i = 0; i < pot.length; i++) for (let j = i + 1; j < pot.length; j++) {
      const a = pot[i], b = pot[j];
      let dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
      let d = Math.hypot(dx, dy, dz);
      if (d >= GAP) continue;
      if (d < 1e-4) { dx = 0.01 * (a.id % 3 - 1) + 0.003; dy = 0.01; dz = 0.01 * (b.id % 3 - 1); d = Math.hypot(dx, dy, dz); }
      const m = (GAP - d) / d * 0.5 * 0.7;
      const wa = a.id === fixed ? 0 : 1, wb = b.id === fixed ? 0 : 1;
      a.x -= dx * m * wa; a.y -= dy * m * wa; a.z -= dz * m * wa; b.x += dx * m * wb; b.y += dy * m * wb; b.z += dz * m * wb;
      moved++;
    }
    for (const p of pot) { const r = Math.hypot(p.x, p.y, p.z); if (r > R_IN) { const k = R_IN / r; p.x *= k; p.y *= k; p.z *= k; } }
    if (!moved) break;
  }
  return pot;
}

// ---- 打つ ----
export function shoot(s0, u, markId) {
  const a = aim(s0, u, markId);
  if (s0.phase === 'end' || !a.seq.length) return { s: s0, ev: null };
  const s = structuredClone(s0);
  const N = NIGHTS[s.night];
  const ids = new Set(a.seq.map((h) => h.id));
  const ev = { ...a, moved: [], fed: null, left: [], came: [], entered: [], boss: false };
  // がんもは、そばを通った串の味を吸う
  const first = a.seq[0].p, last = a.seq.at(-1).p;
  const A = [first.x, first.y, first.z], B = [last.x, last.y, last.z];
  for (const p of s.pot) if (p.k === 'ganmo' && !ids.has(p.id) && lineDist(p, A, B) <= SIP.r) { const sip = Math.round(a.base * SIP.k); if (sip) { p.sip = Math.min(1e12, p.sip + sip); ev.moved.push({ id: p.id, sip }); } }
  s.pot = s.pot.filter((p) => !ids.has(p.id));
  s.out.push(...a.seq.map((h) => h.k).filter((k) => !FOODS[k].junk));
  s.dashi += a.dashi;
  s.score += a.total;
  if (a.total > s.best) { s.best = a.total; s.bestSeq = a.seq.map((h) => h.k); }
  // 串の跡へ寄る
  for (const p of s.pot) {
    const [d, t] = offLine(a.line, p);
    if (d > PULL.r || d < 1e-3) continue;
    const foot = [a.line.o[0] + a.line.d[0] * t, a.line.o[1] + a.line.d[1] * t, a.line.o[2] + a.line.d[2] * t];
    const k = PULL.k * (1 - 0.35 * d / PULL.r);
    p.x += (foot[0] - p.x) * k; p.y += (foot[1] - p.y) * k; p.z += (foot[2] - p.z) * k;
  }
  const fast = s.sky.includes('hot') ? 2 : 1;
  for (const p of s.pot) p.age += FOODS[p.k].junk ? 1 : fast;
  ev.melted = s.pot.filter((p) => p.age >= (FOODS[p.k].melt ?? 1e9)).map((p) => p.id);
  s.pot = s.pot.filter((p) => !ev.melted.includes(p.id));
  // 刺した側から、新しい具が入る
  const c = norm(u);
  const inN = a.seq.filter((h) => !FOODS[h.k].junk).length;
  for (let i = 0; i < inN; i++) {
    if (!s.next.length) refill(s);
    if (!s.next.length) break;
    let q;
    do q = rndDir(s); while (dot(q, c) < 0.25);
    const r = R_IN * (0.55 + 0.45 * roll(s));
    const p = make(s, s.next.shift(), q.map((x) => x * r));
    s.pot.push(p);
    ev.entered.push(p.id);
  }
  refill(s);
  weather(s, ev);
  settle(s.pot);
  s.turn++;
  if (s.phase === 'guests') {
    const g = s.seats[a.seat];
    if (g) {
      const before = g.hp;
      g.hp = Math.max(0, g.hp - a.total);
      ev.fed = { seat: a.seat, id: g.id, before, after: g.hp, full: g.hp === 0, once: before === g.max && g.hp === 0 };
      if (g.hp === 0) {
        s.served.push(g.id);
        ev.gift = g.gift;
        take(s, g.gift);
        seatNext(s, a.seat);
        ev.came.push(a.seat);
      }
    }
    s.seats.forEach((q, i) => {
      if (!q || ev.came.includes(i)) return;
      q.pat--;
      if (q.pat <= 0) { ev.left.push({ seat: i, id: q.id }); seatNext(s, i); ev.came.push(i); }
    });
    s.sticks--;
    if (s.sticks <= 0) startBoss(s, ev);
  } else {
    const g = s.seats[0];
    const before = g.hp;
    g.hp = Math.max(0, g.hp - a.total);
    if (a.wish.on && g.id === 'akaoni') g.used = [...(g.used ?? []), a.wish.n]; // 食べた長さは、もう食べない。種類が増えるほど倍率が上がる
    if (g.id === 'kyubi') g.tails = (g.tails ?? TAILS).filter((k) => !a.wish.got.includes(k));
    if (a.wish.on && g.id === 'gasha') { g.last = a.base; g.streak = (g.streak ?? 0) + 1; } // 前より大きい串だけ食べる。続くほど倍率が上がる
    s.bossTurn++;
    s.sticks--;
    ev.fed = { seat: 0, id: g.id, before, after: g.hp, full: g.hp === 0, once: false };
    if (g.hp === 0 || s.sticks <= 0) { s.phase = 'end'; s.win = g.hp === 0; ev.end = true; if (s.win) s.served.push(g.id); }
  }
  return { s, ev };
}
// 天気：雪玉は上から1つずつ（多くて4つ）、氷は3つまで、からしは2手番に1つ
function weather(s, ev) {
  const drop = (k) => { const a = roll(s) * TAU, r = R_IN * 0.75 * Math.sqrt(roll(s)); const p = make(s, k, [Math.cos(a) * r, R_IN * (0.2 + 0.6 * roll(s)), Math.sin(a) * r]); s.pot.push(p); ev.entered.push(p.id); };
  const n = (k) => s.pot.filter((p) => p.k === k).length;
  if (s.sky.includes('snow') && n('snow') < 4) drop('snow');
  if (s.sky.includes('ice') && n('ice') < 3) drop('ice');
  if (s.sky.includes('karashi') && s.turn % 2 === 0) drop('karashi');
}
function refill(s) { if (s.next.length < 5 && s.out.length) { s.next.push(...shuffle(s, s.out)); s.out = []; } }
function take(s, gift) {
  if (gift === '+dashi') s.dashi++;
  else if (gift === '+stick') s.spare = (s.spare ?? 0) + 1;
  else s.hand.push(gift, gift); // 具の土産は2つずつ
}
function startBoss(s, ev) {
  const N = NIGHTS[s.night];
  s.phase = 'boss';
  s.bossTurn = 0;
  s.sticks = N.bossTurns + (s.spare ?? 0);
  const hp = bossHp(s);
  s.seats = [{ id: bigOf(s), hp, max: hp, pat: 99, gift: null, n: s.nid++ }, null, null];
  ev.boss = true;
}

// ---- もらった具を入れる：見ている向きに直角な、玉の真ん中の面に置く。ちくわの穴は見ている向き ----
export function place(s0, u, xy, i = 0) {
  if (!s0.hand[i] || s0.phase === 'end') return s0;
  const s = structuredClone(s0);
  const k = s.hand.splice(i, 1)[0];
  const l = Math.hypot(...xy), m = l > R_IN * 0.95 ? (R_IN * 0.95) / l : 1;
  const p = make(s, k, [xy[0] * m, xy[1] * m, xy[2] * m], norm(u));
  s.pot.push(p);
  settle(s.pot, p.id);
  return s;
}
export function decline(s0, i = 0) { const s = structuredClone(s0); s.hand.splice(i, 1); return s; }

// 具 a の奥に具 b が重なる、目の向き（なければ null）
export function alignDir(a, b) {
  const d = norm([a.x - b.x, a.y - b.y, a.z - b.z]);
  const B = a.x * d[0] + a.y * d[1] + a.z * d[2], C = a.x * a.x + a.y * a.y + a.z * a.z - EYE * EYE;
  const t = -B + Math.sqrt(B * B - C);
  const u = norm([a.x + d[0] * t, a.y + d[1] * t, a.z + d[2] * t]);
  const { el } = azel(u);
  return el < EL.min || el > EL.max ? null : u;
}
