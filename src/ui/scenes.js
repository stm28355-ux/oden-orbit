// 確かめのための場面（?test=名前）。本番では登録するだけで、何も動かさない
import { scene, TEST } from './test.js';
import { newNight, shoot } from '../core/game.js';
import { choose, placeAll } from '../core/bot.js';
import { FEATS } from '../core/feats.js';

export function setup({ G, V, setNight, title, lobby, look, act, endNight, rec }) {
  if (!TEST) return;
  const run = (seed, night, turns, opt = { look: 10, seed: 3 }, level = 0) => { let s = newNight(seed, night, null, level); const go = (q) => { q = placeAll(q, opt); const c = choose(q, opt); return shoot(q, c.u, c.id).s; }; for (let i = 0; i < turns && s.phase !== 'end'; i++) s = go(s); return s; };
  const toBoss = (seed, night, more = 0) => { let s = newNight(seed, night); const opt = { look: 14, seed: 5 }; let n = 0; while (s.phase !== 'end' && (s.phase !== 'boss' || n++ < more)) { s = placeAll(s, opt); const c = choose(s, opt); s = shoot(s, c.u, c.id).s; } return s; };
  const point = (s, look2 = 'all') => { const c = choose(s, { look: look2, seed: 2 }); V.u = [...c.u]; G.lock = c.id; G.a = null; look(); };
  const settleView = () => { for (let i = 0; i < 30; i++) V.frame(0.05); };
  const past = () => { rec.counts = { shots: 128, full: 41, win: 3 }; rec.max = { shot: 48600, len: 11 }; rec.bestSeq = ['daikon', 'konnyaku', 'tsumire', 'tsumire', 'chikuwa', 'egg', 'naruto']; rec.nights = { n1: { play: 2, win: 1, best: 2140 }, n2: { play: 3, win: 1, best: 18400 }, n3: { play: 1, win: 0, best: 48600 } }; rec.playSec = 5210; for (const f of FEATS.slice(0, 7)) rec.feats[f.id] = 1; rec.guests = { kappa: 9, daruma: 12, zashiki: 7 }; };
  scene('start', '始まり', () => title());
  scene('first', '初めての夜の始め', () => { rec.counts = {}; setNight(newNight(11, 0), { instant: true }); settleView(); look(); });
  scene('play', '夜の途中で、串をねらっている', () => { past(); setNight(run(21, 1, 6), { instant: true }); point(G.s); settleView(); look(); });
  scene('one', '軸を決めた所', () => { rec.counts = {}; const s = newNight(11, 0); setNight(s, { instant: true }); G.lock = s.pot[2].id; look(); settleView(); });
  scene('hand', '土産を持っている', () => { past(); const s = run(5, 4, 5); s.hand = ['chikuwa', 'chikuwa', 'tako', 'tako', 'kinchaku']; setNight(s, { instant: true }); act('hold', 'tako'); G.at = [innerWidth / 2 + 40, innerHeight / 2]; settleView(); look(); });
  scene('long', '長い串と大きな数', () => { past(); const s = run(33, 5, 14, { look: 20, seed: 1 }); s.dashi = 9; const c = choose(s, { look: 'all' }); for (const h of c.a.seq) { const p = s.pot.find((q) => q.id === h.id); p.age = 9; } const L = c.a.line, ks = ['tsumire', 'egg', 'daikon', 'chikuwa', 'kinchaku', 'naruto', 'konnyaku', 'egg']; s.pot.slice(0, 10).forEach((p, i) => { const t = 17.6 + i * 0.78; Object.assign(p, { k: ks[i % 8], age: 9, x: L.o[0] + L.d[0] * t, y: L.o[1] + L.d[1] * t, z: L.o[2] + L.d[2] * t, ax: L.d }); }); setNight(s, { instant: true }); V.u = [...c.u]; G.lock = s.pot[0].id; look(); settleView(); });
  for (const [n, night, name] of [['onyudo', 0, '大入道'], ['akaoni', 1, '赤鬼'], ['gasha', 3, 'がしゃどくろ'], ['kyubi', 5, '九尾の狐']]) scene(`boss-${n}`, `大物：${name}`, () => { past(); setNight(toBoss(4, night, n === 'akaoni' ? 1 : 0), { instant: true }); if (G.s.phase !== 'end') point(G.s, 30); settleView(); look(); });
  scene('lobby', '夜を選ぶ', () => { past(); lobby(); });
  scene('lobby-lock', 'まだ開いていない夜', () => { past(); lobby(5); });
  const end = (win) => { past(); const s = toBoss(9, 1, 3); s.phase = 'end'; s.win = win; if (!win) s.seats[0].hp = Math.round(s.seats[0].max * 0.31); else { s.seats[0].hp = 0; s.served.push(s.seats[0].id); } setNight(s, { instant: true }); G.feats = FEATS.slice(3, 5); settleView(); endNight(); };
  scene('win', '夜の終わり（勝ち）', () => end(true)); scene('lose', '夜の終わり（負け）', () => end(false));
  for (const [k, n] of [['how', '遊び方'], ['food', '具'], ['guest', '客'], ['feat', '名物串'], ['rec', '記録']]) scene(`book-${k}`, `おしながき：${n}`, () => { past(); setNight(run(21, 1, 6), { instant: true }); settleView(); act('book'); document.querySelector(`[data-tab=${k}]`).click(); });
  scene('settings', '設定', () => { past(); setNight(run(21, 1, 6), { instant: true }); settleView(); act('settings'); });
}
