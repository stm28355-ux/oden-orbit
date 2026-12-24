// 入口：始まり → 夜を選ぶ → 夜（回す・重ねる・打つ）→ 夜の終わり
import { View, load, setQuality, thumbs } from '../gfx/view.js';
import { newNight, aim, shoot, place, azel, dirOf, norm, clampEl, eyeFor, seatOf, alignDir } from '../core/game.js';
import { newFeats } from '../core/feats.js';
import { TEST, SCENE, SCENES, loop } from './test.js';
import * as store from './store.js';
import { note, startPlaylog } from './playlog.js';
import { onDrag } from './pointer.js';
import { dialogOpen } from './dialog.js';
import { setAudio, wake, play } from './audio.js';
import { startSong, setMood } from './sound.js';
import { $, PIC, img, ICON, giftPic, GIFT_NAME, opText, opClass, xText, FOODS, GUESTS, POTS, NIGHTS, num } from './parts.js';
import * as H from './hud.js';
import { openBook, openSettings, openEnd, SKY_WORDS, WISH_SHORT } from './trays.js';

const V = new View($('#view')), hud = $('#hud'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let set = store.loadSettings(), rec = { nights: {}, feats: {}, guests: {}, deep: 0, ...store.loadRecords() };
const G = { mode: 'load', s: null, lock: null, hover: null, held: null, a: null, busy: false, found: new Map(), undo: [], keys: new Set(), vel: [0, 0], moved: false, sel: 0, pot: null, feats: [], t0: 0, off: null };
window.__oden = G; window.__view = V;
const face = (m) => { G.mode = m; document.body.dataset.screen = m; if (m !== 'night') V.band(0); };
const saveRec = () => store.saveRecords(rec);
const em = () => parseFloat(getComputedStyle(document.body).fontSize);

// ---------- 今の向きと軸から、起きることを出す ----------
function look() {
  if (G.mode !== 'night' || G.busy) return;
  const s = G.s, ids = new Set(s.pot.map((p) => p.id)); if (!ids.has(G.lock)) G.lock = null; if (!ids.has(G.hover)) G.hover = null;
  const id = G.lock ?? (G.held ? null : G.hover), a = id == null ? null : aim(s, V.u, id), was = G.a;
  if (a) { a.key = a.seq.map((h) => h.id).join() + ':' + a.seat; a.mark = id; a.u = [...V.u]; }
  G.a = a; V.mark(a, id, G.lock != null);
  const now = a ? `${a.key}|${a.total}` : '-';
  if (now !== G.shown) { G.shown = now; // G.shown を空にすると、次に必ず描き直す（打った後・戻した後）
    if (a && G.lock != null && a.seq.length > (was?.mark === id ? was.seq.length : 0)) play('tick', a.seq.length - 1);
    if (a && a.guest && a.wish.x > 0) { const k = s.phase === 'boss' ? a.key : a.seat, f = G.found.get(k); if (!f || a.total > f.total) G.found.set(k, { u: a.u, mark: id, total: a.total, gid: a.guest.id, key: a.key }); }
    H.total(a); drawStrip(a); H.seats(s, a);
  }
  H.found(foundList(), a); H.goButton(!!a, G.lock != null && a?.seq.length > 1);
  H.say(id == null ? null : s.pot.find((p) => p.id === id).k); tips();
}
// 今の画面を文字で返す（自動の確かめ用）
window.describeUI = () => JSON.stringify({ 画面: G.mode, 演出中: G.busy, 手番: G.s?.turn, 串: G.s?.sticks, 軸: G.lock, 今の串: G.a && { 具: G.a.seq.map((h) => FOODS[h.k].name), 値: G.a.total, 客: G.a.guest && GUESTS[G.a.guest.id].name, 好み: G.a.wish.on }, 土産: G.s?.hand, 押せる物: [...document.querySelectorAll('[data-act]:not(:disabled)')].map((b) => b.dataset.act + (b.dataset.v ?? '')) });
// 見つけた串の並び。客がいる間は席ごとに決まった場所、大物の時は大きい順（回している間に押す所が動かない）
const foundList = () => (G.s.phase === 'guests' ? [0, 1, 2].map((i) => G.found.get(i) ?? null) : ((l) => [0, 1, 2].map((i) => l[i] ?? null))([...G.found.values()].sort((x, y) => y.total - x.total)));
function drawStrip(a) {
  const e = em(), wide = innerWidth > 760, tall = innerHeight > 460; V.band((wide ? (tall ? 10 : 8.5) : 16) * e);
  if (!a) { V.setStrip([], {}); H.strip(null); return; }
  const box = (q) => $(q, hud).getBoundingClientRect(), x0 = wide ? Math.max(box('.hand').right, 0) + 3 * e : 8, x1 = wide ? Math.min(box('.total').left, innerWidth - 17 * e) - 3 * e : innerWidth - 8, y = (wide ? (tall ? 5.1 : 4.7) : 11.9) * e, size = (wide ? 4.3 : 3.4) * e;
  const list = a.seq.map((h) => { const it = V.items.get(h.id); return { k: h.k, hole: h.hole, soak: it?.soak, big: it?.big }; });
  const xs = V.setStrip(list, { x0, x1, y, size }); H.strip(a, xs, xs.length > 1 ? xs[1] - xs[0] : Math.min(size * 1.2, x1 - x0));
}
function tips() {
  const s = G.s, a = G.a, n = rec.counts.shots ?? 0; let t = '', lead = false;
  if (G.held) t = '玉の中を押して入れる';
  else if (!a && s.hand.length && (rec.counts.put ?? 0) < 1) { t = '左下の土産を押すと、玉の好きな所へ入れられる'; lead = true; }
  else if (!a) { t = '具を1つ押す'; lead = n < 3; }
  else if (n < 4 && G.lock != null && a.seq.length < 2) { t = '回して、奥の具と重ねる'; lead = true; }
  else if (n < 2 && G.lock != null) { t = '「打つ」を押すか、もう一度押す'; lead = true; }
  H.tip(t, lead);
}
const tellHand = () => H.hand(G.s, G.held, G.undo.length > 0);
function drawAll() { const s = G.s; H.corner(s); H.seats(s, null); H.total(null); tellHand(); G.a = G.shown = null; drawStrip(null); look(); }

// ---------- 向き ----------
function turn(daz, del) { const { az, el } = azel(V.u); V.u = clampEl(dirOf(az + daz, el + del)); G.moved = true; }
let turning = 0;
function turnTo(u, dur = 0.42) { const a = azel(V.u), b = azel(clampEl(u)); let d = b.az - a.az; d = ((d + Math.PI * 3) % (Math.PI * 2)) - Math.PI; const me = ++turning; G.vel = [0, 0]; return V.tw(dur, (k) => { if (me !== turning) return; V.u = k >= 1 ? clampEl(u) : dirOf(a.az + d * k, a.el + (b.el - a.el) * k); look(); }); }
// 離したとき：すぐ近く（3.5度まで）に、もっとよい重なりがあれば吸い付く。自分で外した所へは戻さない
function snap() {
  if (G.mode !== 'night' || G.busy || G.lock == null || !G.a) return; const s = G.s, m = s.pot.find((p) => p.id === G.lock), cur = G.a; if (!m) return;
  const lim = Math.cos(0.061), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; if (G.off && dot(G.off, V.u) > Math.cos(0.09)) return;
  const cand = []; for (const p of s.pot) if (p !== m) for (const u of [alignDir(m, p), alignDir(p, m)]) if (u && dot(u, V.u) > lim) cand.push(u);
  const { az, el } = azel(V.u); for (const r of [0.02, 0.04, 0.058]) for (let i = 0; i < 10; i++) cand.push(clampEl(dirOf(az + Math.cos(i * 0.628) * r / Math.cos(el), el + Math.sin(i * 0.628) * r)));
  let best = null; for (const u of cand) { const a = aim(s, u, G.lock); if (a.seat === cur.seat && a.total > cur.total * 1.02 && (!best || a.total > best.a.total)) best = { a, u }; }
  if (best) { G.off = best.u; turnTo(best.u, 0.16); }
}

// ---------- 打つ ----------
const pic = (g) => (g[0] === '+' ? `<i class="ic">${giftPic(g)}</i>` : giftPic(g));
async function fire() {
  if (G.mode !== 'night' || G.busy || !G.a?.seq.length) return;
  const s = G.s, u = norm(V.u.map((x) => Math.round(x * 1e4) / 1e4)), id = G.a.mark, r = shoot(s, u, id), ev = r.ev; if (!ev) return;
  const a = aim(s, u, id); G.busy = true; V.u = u; G.vel = [0, 0]; turning++;
  note('盤', `打つ:${id}:${u.map((x) => x.toFixed(4)).join('/')}:${a.seq.length}:${a.total}:${a.guest?.id ?? ''}`);
  G.lock = G.hover = G.held = null; V.hold(null); G.found.clear(); G.undo = []; G.a = G.shown = null; document.body.classList.add('firing'); V.setStrip([], {}); play('swing');
  const rev = a.wishId === 'reverse', tone = (x) => (x.t === '+' ? '#fff3d6' : x.t === 'stop' || x.v < 1 ? '#a9c8ff' : '#ffd45e');
  await V.fire(a, ev, {
    note: (i, step, pos) => { const q = rev ? a.steps[a.steps.length - 1 - i] : step; play('stab', i); H.pop(q.op.t === 'echo' ? 'もう一度！' : opText(q.op), opClass(q.op), pos); if (!rev) V.number(num(q.v), { y: 0.66, size: 1 + Math.min(0.7, i * 0.08), color: tone(q.op) }); if (q.op.t !== '+' && !calm) V.shake = Math.max(V.shake, 0.1); },
    sum: async () => {
      if (rev) for (let i = 0; i < a.steps.length; i++) { V.number(num(a.steps[i].v), { y: 0.66, size: 1.1, color: tone(a.steps[i].op) }); play('tick', i); await V.wait(Math.max(0.06, 0.16 * 0.9 ** i)); }
      if (a.wish.x === 0) { V.number('0', { y: 0.62, size: 1.5, color: '#a9c8ff' }); play('no'); await V.wait(0.5); return; }
      if (a.wish.x !== 1) { await V.wait(0.18); play('wish'); H.pop(`${WISH_SHORT[a.wishId] ?? '好み'} ${xText(a.wish.x)}`, 'mul', { x: innerWidth / 2, y: innerHeight * 0.36 }); if (!calm) V.shake = 0.3; }
      V.number(num(a.total), { y: 0.62, size: Math.min(2.6, 1.35 + Math.log10(1 + a.total) * 0.24), color: a.wish.x > 1 ? '#ffcf4a' : '#fff3d6', glow: 0.2 }); if (a.total >= 1000) play('big'); await V.wait(0.42 + (a.wish.x > 1 ? 0.2 : 0));
    },
    eat: () => { V.num.visible = false; play(ev.fed ? 'eat' : 'drop'); G.s = { ...s, seats: r.s.seats.map((g, i) => (ev.came.includes(i) && s.seats[i] ? { ...s.seats[i], hp: i === ev.fed?.seat ? ev.fed.after : s.seats[i].hp } : g ?? s.seats[i])) }; H.seats(G.s, null); if (ev.fed?.full) { setTimeout(() => play('full'), 260); if (ev.gift) { H.toast(`${img(ev.fed.id)}<b>${GUESTS[ev.fed.id].name}、満腹！</b>${pic(ev.gift)}<span>${GIFT_NAME(ev.gift)}${ev.gift[0] === '+' ? '' : ' 2つ'}</span>`); setTimeout(() => play('gift'), 620); } } },
  });
  record(s, a, r);
  G.s = r.s; V.sync(r.s); for (const l of ev.left) { play('bye'); H.toast(`${img(l.id)}<span>${GUESTS[l.id].name}は、待ちきれずに帰った</span>`); }
  if (ev.boss) for (let i = 0; i < 3; i++) V.setGuest(i, null); else r.s.seats.forEach((g, i) => V.setGuest(i, g));
  document.body.classList.remove('firing'); H.corner(r.s); H.seats(r.s, null); H.total(null); tellHand();
  await V.back();
  if (ev.boss) await bossIn(r.s);
  if (r.s.phase === 'end') { endNight(); return; }
  store.save(r.s); V.speed = 1; G.busy = false; look();
}
async function bossIn(s) { const g = s.seats[0]; play('boss'); setMood(1); V.setGuest(0, g); if (!calm) V.shake = 0.7; H.toast(`${img(g.id)}<b>${GUESTS[g.id].name}が来た。残りの串は ${s.sticks}本</b>`); await V.wait(1); }
function record(s, a, r) {
  const c = rec.counts; c.shots = (c.shots ?? 0) + 1; store.setMax(rec, 'len', a.seq.length); if (a.total > (rec.max.shot ?? 0)) { rec.max.shot = a.total; rec.bestSeq = a.seq.map((h) => h.k); G.newBest = true; }
  if (r.ev.fed?.full) { c.full = (c.full ?? 0) + 1; rec.guests[r.ev.fed.id] = (rec.guests[r.ev.fed.id] ?? 0) + 1; }
  for (const f of newFeats(a, rec.feats)) { rec.feats[f.id] = 1; G.feats.push(f); H.toast(`<i class="ic">${ICON.stick}</i><b>名物串「${f.name}」</b>`); }
  saveRec();
}

// ---------- 夜の始まりと終わり ----------
function setNight(s, { instant = false } = {}) {
  closeAll(); face('night'); G.s = s; G.lock = G.hover = G.held = G.a = G.shown = null; G.found.clear(); G.undo = []; G.busy = false; G.off = null; V.num.visible = false; V.free = null; V.speed = 1; V.dist = 21; V.look.set(0, 0, 0); V.clearPot(); V.hold(null); [0, 1, 2].forEach((i) => V.setGuest(i, null)); V.u = [...eyeFor(0, 0.2)];
  V.stall.G.visible = true; H.buildHud(hud, act); V.sync(s, { instant }); s.seats.forEach((g, i) => V.setGuest(i, g, { instant })); setMood(s.phase === 'boss' ? 1 : 0); drawAll(); G.t0 = performance.now();
}
function begin(night, pot = null, seed = (Math.random() * 4294967296) >>> 0) {
  const level = NIGHTS[night].endless ? rec.deep : 0, s = newNight(seed, night, pot, level); G.feats = []; G.newBest = false; note('盤', `始める:${NIGHTS[night].id}:${seed}:${s.potId}:${level}`); store.save(s); setNight(s); play('plate');
  if (s.sky.length) H.toast(s.sky.map((k) => `${k === 'hot' ? '' : img(k)}<span><b>${SKY_WORDS[k][0]}</b> ${SKY_WORDS[k][1]}</span>`).join('</div><div>'));
}
const played = (i) => rec.nights[NIGHTS[i].id] ?? { play: 0, win: 0, best: 0 };
export const isOpen = (i) => i === 0 || played(i - 1).win > 0 || (played(i - 1).play >= 3 && i < NIGHTS.length - 1);
function endNight() {
  const s = G.s, i = s.night, N = NIGHTS[i], was = i + 1 < NIGHTS.length && isOpen(i + 1), p = { ...played(i) }; p.play++; if (s.win) p.win++; const best = s.best > p.best; p.best = Math.max(p.best, s.best); rec.nights[N.id] = p; if (s.win) rec.counts.win = (rec.counts.win ?? 0) + 1; if (s.win && N.endless) rec.deep = Math.max(rec.deep, s.level + 1); saveRec(); store.wipe(); note('盤', `終わる:${N.id}:${s.win ? '勝ち' : '負け'}:${s.best}`);
  face('end'); play(s.win ? 'win' : 'lose'); setMood(0); showEnd({ best, opened: !was && i + 1 < NIGHTS.length && isOpen(i + 1) ? `${NIGHTS[i + 1].name}が開いた` : '' });
}
let ending = null;
function showEnd(news) {
  const s = (G.s), i = s.night; ending = news; G.busy = true; hud.innerHTML = ''; H.clearHud(); V.setStrip([], {}); V.num.visible = false;
  const next = NIGHTS[i].endless ? (s.win ? 'もっと深い夜へ' : '') : i + 1 < NIGHTS.length && isOpen(i + 1) ? `${NIGHTS[i + 1].name}へ` : ''; let went = false; const go = (f) => () => { went = true; f(); };
  openEnd({ s, rec, feats: G.feats, news, next, opened: news.opened, onNext: go(() => begin(NIGHTS[i].endless ? i : i + 1)), onAgain: go(() => begin(i, s.potId)), onLobby: go(lobby), onClose: () => setTimeout(() => { if (went || G.mode !== 'end') return; hud.innerHTML = `<div class="after"><button class="dish" data-act="end">${ICON.undo}<small>結果</small></button><button class="dish" data-act="lobby"><span>次へ</span></button></div>`; hud.onclick = (e) => { const b = e.target.closest('[data-act]'); if (b) b.dataset.act === 'end' ? showEnd(ending) : lobby(); }; }) });
}

// ---------- 始まり・夜を選ぶ ----------
function title() {
  closeAll(); face('title'); G.s = null; V.clearPot(); [0, 1, 2].forEach((i) => V.setGuest(i, null)); V.setStrip([], {}); V.free = null; V.u = dirOf(0.25, 0.1); V.dist = 34; V.look.set(0, 0.2, 0); H.clearHud();
  const show = newNight(7, 1); show.pot = show.pot.slice(0, 14); V.sync(show, { instant: true }); V.number('おでん', { y: 0.6, size: 2.5, color: '#fff0cf', glow: 0.16 });
  hud.innerHTML = `<div class="title sh"><button class="dish" data-act="enter"><span>のれんを<br>くぐる</span></button><h1>ODEN ORBIT</h1><p>回して、重ねて、串を一本。</p></div>`; hud.onclick = (e) => { if (e.target.closest('[data-act=enter]')) enter(); };
}
async function enter() {
  if (G.mode !== 'title' || G.busy) return; G.busy = true; wake(); startSong(); play('whoosh'); hud.innerHTML = ''; V.num.visible = false; const d0 = V.dist, y0 = V.look.y; await V.tw(calm ? 0.01 : 1.1, (k) => { V.dist = d0 + (21 - d0) * k; V.look.y = y0 * (1 - k); }); G.busy = false;
  const s = store.load(); if (s && s.phase !== 'end') { setNight(s); note('盤', `続き:${NIGHTS[s.night].id}:${s.seed0}:${s.potId}`); } else if (!rec.nights.n1) begin(0); else lobby();
}
function lobby(sel = null) {
  closeAll(); G.busy = false; G.s = null; face('lobby'); H.clearHud(); V.free = null; V.dist = 26; V.num.visible = false; V.clearPot(); [0, 1, 2].forEach((i) => V.setGuest(i, null)); V.setStrip([], {}); setMood(0);
  if (sel == null) { sel = 0; for (let i = 0; i < NIGHTS.length; i++) if (isOpen(i) && !played(i).win) { sel = i; break; } else if (isOpen(i)) sel = i; } G.sel = sel; G.pot = NIGHTS[sel].pot; drawLobby();
}
function drawLobby() {
  V.clearPot(); V.sync(newNight(7, G.sel, G.pot)); // 選んだ鍋の具を、玉に浮かべる
  const N = NIGHTS[G.sel], big = N.endless ? null : N.big, cur = store.load(), pots = Object.entries(POTS);
  hud.innerHTML = `<div class="lobby"><button class="dish back" data-act="title" aria-label="始めの画面へ">${ICON.back}</button><div class="book"><button class="dish" data-act="book" aria-label="おしながき">${ICON.book}</button><button class="dish" data-act="settings" aria-label="設定">${ICON.gear}</button></div>
  <div class="row nights">${NIGHTS.map((n, i) => { const o = isOpen(i), p = played(i); return `<button class="night sh ${o ? '' : 'lock'} ${i === G.sel ? 'sel' : ''}" data-act="night" data-v="${i}"><span class="dish">${n.endless ? `<span class="four">${n.big.map((k) => img(k)).join('')}</span>` : img(n.big)}${p.win ? '<i class="stamp">満</i>' : ''}</span>${n.name}<small>${n.endless && rec.deep ? `${rec.deep}つめまで` : p.best ? `最高 ${num(p.best)}` : ''}</small></button>`; }).join('')}</div>
  <p class="about sh">${isOpen(G.sel) ? `最後に来る大物は <b>${big ? GUESTS[big].name : '毎晩ちがう'}</b><br>${N.skies ? '天気も毎晩ちがう。勝つたびに、客も大物も大食いになる' : N.sky.length ? N.sky.map((k) => `<b>${SKY_WORDS[k][0]}</b> ${SKY_WORDS[k][1]}`).join('<br>') : `大物が来るまでに、串は ${N.turns}本`}` : `${NIGHTS[G.sel - 1].name}の大物を満腹にすると開く${G.sel < NIGHTS.length - 1 ? '<br>3回遊んでも開く' : ''}`}</p>
  <div class="row pots">${pots.map(([k, p]) => `<button class="pot ${G.pot === k ? 'sel' : ''}" data-act="pot" data-v="${k}"><div>${Object.keys(p.bag).map((f) => img(f, FOODS[f].name)).join('')}</div>${p.name}</button>`).join('')}</div>
  <button class="dish enter" data-act="begin" ${isOpen(G.sel) ? '' : 'disabled'}><span>始める</span></button>${cur ? `<button class="resume" data-act="resume">${NIGHTS[cur.night].name}の続きから</button>` : ''}</div>`;
  hud.onclick = (e) => { const b = e.target.closest('[data-act]'); if (!b) return; const { act: k, v } = b.dataset; wake(); startSong(); if (k === 'night') { G.sel = +v; G.pot = NIGHTS[+v].pot; play('plate'); drawLobby(); } else if (k === 'pot') { G.pot = v; play('plate'); drawLobby(); } else if (k === 'begin') begin(G.sel, G.pot); else if (k === 'resume') setNight(store.load()); else if (k === 'title') title(); else act(k); };
}
function closeAll() { $('#dialog-root .dlg [data-act=close]')?.click(); }

// ---------- 押す ----------
function act(k, v) {
  if (k === 'book') return openBook(rec, undefined);
  if (k === 'settings') return openSettings({ set, onSet: (o) => { set = { ...set, ...o }; store.saveSettings(set); setAudio(set); if ('low' in o) V.setLow(o.low); if ('volume' in o) play('tick', 2); }, data: () => ({ v: 1, rec, night: store.load() }), onImport: (o) => { rec = o.rec; saveRec(); if (o.night) store.save(o.night); else store.wipe(); title(); }, onWipe: () => { rec = { counts: {}, max: {}, playSec: 0, laps: [], nights: {}, feats: {}, guests: {}, deep: 0 }; saveRec(); store.wipe(); title(); }, home: G.mode === 'night' ? () => { if (!G.busy) lobby(G.s.night); } : null });
  if (G.mode !== 'night') return;
  if (G.busy) { V.speed = 3; return; }
  if (k === 'go') fire();
  if (k === 'seat' && G.s.phase === 'guests') { play('whoosh'); G.off = null; turnTo(eyeFor(+v, azel(V.u).el)); }
  if (k === 'found') { const f = foundList()[+v]; if (f) { G.lock = f.mark; G.held = null; V.hold(null); G.off = f.u; play('lock'); turnTo(f.u, 0.35); tellHand(); } }
  if (k === 'hold') { G.held = G.held === v ? null : v; G.lock = null; V.hold(G.held); play(G.held ? 'plate' : 'no'); tellHand(); look(); }
  if (k === 'undo') undo();
}
function undo() { const p = G.undo.pop(); if (!p) return; note('盤', '戻す'); G.s = p; V.sync(p); G.lock = null; G.found.clear(); G.a = G.shown = null; play('drop'); store.save(p); tellHand(); look(); }
function put(x, y) {
  const at = V.onPlane(x, y), i = G.s.hand.indexOf(G.held); if (i < 0) return; if (Math.hypot(...at) > 4.7) { G.held = null; V.hold(null); tellHand(); look(); return; }
  const u = norm(V.u.map((q) => Math.round(q * 1e4) / 1e4)), xy = at.map((q) => Math.round(q * 1e3) / 1e3); V.u = u; G.undo.push(G.s); note('盤', `入れる:${G.held}:${xy.join('/')}:${u.map((q) => q.toFixed(4)).join('/')}`);
  G.s = place(G.s, u, xy, i); rec.counts.put = (rec.counts.put ?? 0) + 1; saveRec(); G.held = null; V.hold(null); V.sync(G.s); G.found.clear(); G.a = G.shown = null; G.lock = G.s.pot.at(-1).id; play('drop'); store.save(G.s); tellHand(); look();
}
function tap(x, y, touch) {
  if (G.busy) { V.speed = 3; return; } if (G.mode !== 'night') { if (G.mode === 'title') enter(); return; }
  if (G.held) return put(x, y);
  const id = V.pick(x, y);
  if (id == null) { if (G.lock != null) { G.lock = null; play('no'); note('盤', '軸を外す'); } } else if (id === G.lock) return fire(); else { G.lock = id; G.off = null; play('lock'); note('盤', `軸:${id}:${G.s.pot.find((p) => p.id === id).k}`); }
  look();
}
const rate = () => 1 / (4.6 / (V.tan * V.dist) * innerHeight / 2 / Math.min(1, (innerWidth / innerHeight) / 0.0001)); // 玉の表をつかんで回すのと同じ速さ
let D = null;
onDrag(V.canvas, {
  start: (e) => { wake(); if (G.mode !== 'load') startSong(); D = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, far: false, t: performance.now() }; G.vel = [0, 0]; turning++; },
  move: (e) => { const dx = e.clientX - D.x, dy = e.clientY - D.y; if (!D.far && Math.hypot(e.clientX - D.x0, e.clientY - D.y0) < (e.pointerType === 'touch' ? 9 : 6)) return; if (!D.far) { D.far = true; V.canvas.classList.add('drag'); D.x = e.clientX; D.y = e.clientY; return; } D.x = e.clientX; D.y = e.clientY; if (G.mode !== 'night' || G.busy) return; const r = rate(), t = performance.now(), dt = Math.max(8, t - D.t) / 1000; D.t = t; turn(-dx * r, dy * r); G.vel = [G.vel[0] * 0.6 - dx * r / dt * 0.4, G.vel[1] * 0.6 + dy * r / dt * 0.4]; look(); },
  end: (e, cancel) => { const d = D; D = null; V.canvas.classList.remove('drag'); if (!d || cancel) { G.vel = [0, 0]; return; } if (!d.far) return tap(e.clientX, e.clientY, e.pointerType === 'touch'); if (performance.now() - d.t > 90) G.vel = [0, 0]; if (Math.hypot(...G.vel) < 0.25) { G.vel = [0, 0]; snap(); } },
});
V.canvas.addEventListener('pointermove', (e) => { if (D || e.pointerType === 'touch' || G.mode !== 'night' || G.busy) return; G.at = [e.clientX, e.clientY]; const id = V.pick(e.clientX, e.clientY); V.canvas.classList.toggle('pick', id != null || !!G.held); if (id !== G.hover) { G.hover = id; if (G.lock == null) look(); } });
V.canvas.addEventListener('pointerleave', () => { G.at = null; if (G.hover != null) { G.hover = null; if (!G.busy) look(); } });
V.canvas.addEventListener('contextmenu', (e) => { e.preventDefault(); if (G.mode === 'night' && !G.busy) { if (G.held) act('hold', G.held); else if (G.undo.length) undo(); } });
const MOVE = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1], a: [-1, 0], d: [1, 0], w: [0, 1], s: [0, -1] };
document.addEventListener('keydown', (e) => {
  if (dialogOpen() || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (MOVE[k]) { if (G.mode === 'night') { G.keys.add(k); e.preventDefault(); } return; } if (e.repeat) return;
  if (k === ' ' || k === 'Enter') { if (document.activeElement?.closest('button')) return; e.preventDefault(); if (G.mode === 'title') enter(); else if (G.busy) V.speed = 3; else if (G.mode === 'night') fire(); else if (G.mode === 'lobby') $('[data-act=begin]:not(:disabled)', hud)?.click(); }
  if (G.mode !== 'night' || G.busy) return;
  if ('123'.includes(k) && G.s.seats[+k - 1]) act('seat', k - 1);
  if (k === 'Escape') { if (G.held) act('hold', G.held); else if (G.lock != null) { G.lock = null; look(); } }
  if (k === 'z') undo();
  if (k === 'q' || k === 'e') { const l = [...V.items].map(([id, it]) => [id, V.project(it.m.position).x]).sort((x, y) => x[1] - y[1]).map((x) => x[0]), i = l.indexOf(G.lock); G.lock = l[(i + (k === 'e' ? 1 : -1) + l.length) % l.length]; play('lock'); look(); }
});
// マウスで押したボタンに印を残さない（残ると、次のスペースがそのボタンを押す）
document.addEventListener('click', (e) => { if (e.detail) document.activeElement?.closest?.('button')?.blur(); });
document.addEventListener('keyup', (e) => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (G.keys.delete(k) && !G.keys.size) snap(); });
window.addEventListener('blur', () => G.keys.clear());
window.addEventListener('resize', () => { V.resize(); if (G.mode === 'night' && !G.busy) { const a = G.a; G.a = G.shown = null; if (a) look(); } });

// ---------- 毎フレーム ----------
let slow = 0, frames = 0, secs = 0;
function tick(ms) {
  if (document.hidden && !TEST) return; const dt = ms / 1000;
  if (G.mode === 'night' && !G.busy) {
    if (G.keys.size) { let x = 0, y = 0; for (const k of G.keys) { x += MOVE[k][0]; y += MOVE[k][1]; } turn(x * dt * 1.5, y * dt * 1.1); look(); }
    if (!D && (G.vel[0] || G.vel[1])) { turn(G.vel[0] * dt, G.vel[1] * dt); const f = Math.exp(-dt * 6); G.vel = G.vel.map((v) => v * f); if (Math.hypot(...G.vel) < 0.12) { G.vel = [0, 0]; look(); snap(); } else look(); }
    if (V.ghost) { V.ghost.visible = !!G.at; if (G.at) { const p = V.onPlane(...G.at); V.ghost.position.set(...p); V.ghost.visible = Math.hypot(...p) < 4.7; } }
    secs += dt; if (secs > 5) { rec.playSec += secs; secs = 0; saveRec(); }
  } else if (G.mode === 'title' || G.mode === 'lobby') { const { az, el } = azel(V.u); V.u = dirOf(az + dt * 0.05, G.mode === 'title' ? el : 0.16); }
  if (!window.__hold) for (let i = 0; i < (window.__fast ?? 1); i++) V.frame(dt); // __hold・__fast は確かめの道具だけが使う
  if (G.mode === 'night' && !G.busy) { const i = G.a?.seat ?? (G.s.phase === 'boss' ? 0 : seatOf(V.u)); H.bubble(G.s, G.a, G.s.seats[i], V.headOf(i)); } else if (G.mode === 'night') H.bubble(null, null, null, null);
  if (!TEST && !set.low && G.mode === 'night') { frames++; slow += ms; if (frames === 120) { if (slow / frames > 30) { set.low = true; V.setLow(true); store.saveSettings(set); } frames = slow = 0; } }
}

// ---------- 読み込み ----------
async function boot() {
  setAudio(set); if (set.low) { setQuality(0.75); V.setLow(true); } startPlaylog(); const p = $('#veil i'); let n = 0;
  const all = [...'0123456789,x+おでん'].map((c) => ['glyph', c]).concat(Object.keys(FOODS).map((k) => ['food', k]), Object.keys(GUESTS).map((k) => ['yokai', k]));
  await Promise.all(all.map(([k, x]) => load(k, x).then(() => p.style.setProperty('--p', `${(++n / all.length * 100).toFixed(0)}%`))));
  Object.assign(PIC, await thumbs([...Object.keys(FOODS).map((k) => ['food', k, { soak: k === 'daikon' ? 0.3 : 0 }]), ...[0, 3, 5, 8].map((i) => ['food', 'daikon', { soak: i / 8, key: `daikon${i}` }]), ['food', 'egg', { soak: 0.85, key: 'egg6' }], ...Object.keys(GUESTS).map((k) => ['yokai', k])], 160));
  title(); await import('./scenes.js').then((m) => m.setup({ G, V, setNight, title, lobby, look, act, turnTo, endNight, rec, begin, drawLobby }));
  const T = TEST && SCENES[SCENE]; if (TEST) $('#veil').style.transition = 'none'; if (T) await T.setup(); window.__go = async (k) => { V.speed = 1; await SCENES[k].setup(); }; window.__scenes = Object.entries(SCENES).map(([name, v]) => ({ name, note: v.note })); loop(tick); $('#veil').classList.add('off'); setTimeout(() => { V.frame(0); window.__ready = true; }, 60);
}
boot();
