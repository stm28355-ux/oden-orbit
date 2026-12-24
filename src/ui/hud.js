// 夜の間の画面（HUD）。立体の上に、皿・串の値・湯気の吹き出しを重ねる。押された時に何をするかは main.js が渡す
import { $, img, ICON, giftPic, GIFT_NAME, opText, opClass, xText, FOODS, GUESTS, num } from './parts.js';
import { FOOD_WORDS, WISH_ICON, WISH_SHORT, WISH_WORDS, SKY_WORDS } from './words.js';
import { NIGHTS } from '../core/nights.js';
import { wishNow, dashiMul } from '../core/game.js';

let root, act, last = {};
const put = (key, el, html) => { if (last[key] === html) return; last[key] = html; el.innerHTML = html; };
export function buildHud(el, on) {
  root = el; act = on; last = {};
  root.innerHTML = `<div class="seats"></div><div class="corner"><button class="dish" data-act="book" aria-label="おしながき">${ICON.book}</button><button class="dish" data-act="settings" aria-label="設定">${ICON.gear}</button></div>
  <div class="sticks sh"></div><div class="bubble" hidden></div><div class="say" hidden></div><div class="strip"><div class="ops"></div><div class="tip sh"></div></div><div class="found"></div><div class="total sh"></div><div class="hand"></div><button class="dish go" data-act="go" disabled><span>打つ</span></button><div class="pops"></div><div class="toast"></div>`;
  root.onclick = (e) => { const b = e.target.closest('[data-act]'); if (b) act(b.dataset.act, b.dataset.v); };
}
export const clearHud = () => { last = {}; if (!root) return; root.innerHTML = ''; root.onclick = null; last = {}; };

// 席の小皿：輪は、食べた分（金）と、この串で食べる分（だいだい）
export function seats(s, a) {
  const boss = s.phase !== 'guests';
  put('seats', $('.seats', root), s.seats.map((g, i) => {
    if (!g) return '';
    const on = a && a.seat === i, ate = 1 - g.hp / g.max, add = on ? Math.min(g.hp, a.total) / g.max : 0, w = wishNow(s, g), left = on ? Math.max(0, g.hp - a.total) : g.hp;
    return `<button class="seat ${on ? 'on' : ''} ${boss ? 'boss' : ''}" data-act="seat" data-v="${i}" aria-label="${GUESTS[g.id].name}"><span class="face" style="--now:${(ate * 100).toFixed(1)}%;--fill:${((ate + add) * 100).toFixed(1)}%">${img(g.id)}</span>${g.gift ? `<span class="gift">${giftPic(g.gift)}${g.gift[0] === '+' ? '' : '<u>×2</u>'}</span>` : ''}
    <span class="info sh"><span class="hp">${left ? `あと ${num(left)}` : '満腹！'}</span><span class="wish">${WISH_ICON[w]}<span>${WISH_SHORT[w]}</span></span>${boss ? '' : `<span class="pat ${g.pat <= 2 ? 'few' : ''}" title="待てる手番">${'<b></b>'.repeat(g.pat)}</span>`}</span></button>`;
  }).join(''));
}
export function corner(s) {
  const N = NIGHTS[s.night], all = s.phase === 'guests' ? N.turns : N.bossTurns + (s.spare ?? 0);
  put('sticks', $('.sticks', root), `<div>${N.name}${N.endless ? ` ${s.level + 1}` : ''}<span class="sky">${s.sky.filter((k) => k !== 'hot').map((k) => img(k, SKY_WORDS[k][0])).join('')}${s.sky.includes('hot') ? '強火' : ''}</span></div><div>串 <b>${s.sticks}</b></div><div class="bar">${Array.from({ length: all }, (_, i) => `<i class="${i < all - s.sticks ? 'gone' : ''}"></i>`).join('')}</div>${s.dashi ? `<div class="dashi">だし <b>×${dashiMul(s.dashi).toFixed(1)}</b></div>` : ''}<div class="next"><small>次に入る</small>${s.next.slice(0, 5).map((k) => img(k, FOODS[k].name)).join('')}</div>`);
}
// 手の土産
export function hand(s, held, canUndo) {
  const kinds = [...new Set(s.hand)];
  put('hand', $('.hand', root), `${s.hand.length ? `<p class="sh">${held ? FOODS[held].name : '土産'}</p>` : ''}${kinds.map((k) => `<button class="dish ${held === k ? 'held' : ''}" data-act="hold" data-v="${k}" aria-label="${GIFT_NAME(k)}">${img(k)}<u>${s.hand.filter((x) => x === k).length}</u></button>`).join('')}${canUndo ? `<button class="dish undo" data-act="undo" aria-label="入れた具を戻す">${ICON.undo}</button>` : ''}`);
}
// 見つけた串（客ごとに一番よい物）
export function found(list, a) {
  put('found', $('.found', root), list.map((f, i) => !f ? '<span class="none"></span>' : `<button data-act="found" data-v="${i}" class="${a && f.key === a.key ? 'now' : ''}" aria-label="見つけた串 ${num(f.total)}"><span>${num(f.total)}</span>${img(f.gid)}</button>`).join(''));
}
// 今の串：値と合計。xs は立体の見本の、横の位置
export function strip(a, xs, gap) {
  const fs = Math.max(0.72, Math.min(1.12, gap / 62));
  put('ops', $('.ops', root), !a ? '' : `${a.steps.map((q, i) => { const j = a.wishId === 'reverse' ? a.steps.length - 1 - i : i; return `<span class="op sh ${opClass(q.op)}" style="left:${xs[j].toFixed(1)}px;font-size:max(11px, ${fs.toFixed(2)}em)${gap < 38 && i % 2 ? ';margin-bottom:-1.25em' : ''}">${opText(q.op)}</span>`; }).join('')}<span class="side sh" style="left:${xs[0] - gap / 2 - 26}px">手前</span><span class="side sh" style="left:${xs.at(-1) + gap / 2 + 22}px">奥</span>`);
}
export function total(a) {
  const el = $('.total', root); el.style.fontSize = ''; el.className = `total sh ${a ? (a.wish.x === 0 ? 'zero' : a.wish.x > 1 ? 'good' : '') : ''}`;
  put('total', el, !a ? '' : `${a.wish.x === 0 ? '<span class="x">食べてくれない</span>' : a.wish.x !== 1 ? `<span class="x">${num(a.base)} ${xText(a.wish.x)}</span>` : ''}<b>${num(a.total)}</b>`);
  if (a) { const e = parseFloat(getComputedStyle(el).fontSize), room = innerWidth > 760 ? 21 * e : innerWidth - 9.4 * e, w = el.offsetWidth; if (w > room) el.style.fontSize = `${(e * room / w).toFixed(1)}px`; }
}
// 指した具の一言（玉の外、左に出す）
export function say(k) { const el = $('.say', root); el.hidden = !k; if (k) put('say', el, `${img(k)}<span><b>${FOODS[k].name}</b>${FOOD_WORDS[k][0]}</span>`); }
export function goButton(on, ready) { const b = $('.go', root); b.disabled = !on; b.classList.toggle('ready', !!ready); }
export function tip(text, lead) { const t = $('.tip', root); t.classList.toggle('lead', !!lead); put('tip', t, text); }
// 奥の客の好み（湯気の吹き出し）
export function bubble(s, a, g, pos) {
  const el = $('.bubble', root); if (!g || !pos) { el.hidden = true; return; } el.hidden = false;
  const w = a?.wishId ?? wishNow(s, g), on = a?.wish.on && a.wish.x !== 1; el.classList.toggle('on', !!on);
  let t = `<span>${on ? WISH_SHORT[w] : WISH_WORDS[w]}</span>`;
  if (w === 'newlen') { const used = g.used ?? []; t = `<span class="many">${Array.from({ length: Math.max(8, a?.wish.n ?? 0, ...used) }, (_, i) => `<i class="${used.includes(i + 1) ? 'done' : a && a.wish.n === i + 1 ? 'hit' : ''}">${i + 1}</i>`).join('')}</span>`; }
  else if (w === 'rise') t = `<span>${g.last ? `前の ${num(g.last)} より大きい串だけ` : '前の串より、大きい串だけ食べる'}</span>`;
  else if (w === 'nine') { const left = g.tails ?? a?.wish.left ?? ['long', 'round', 'fish', 'hot', 'three', 'above', 'mixed', 'fresh', 'span']; t = `<span class="many">${left.map((k) => `<i class="${a?.wish.got?.includes(k) ? 'hit' : ''}" title="${WISH_SHORT[k]}">${WISH_ICON[k]}</i>`).join('')}</span>${left.length ? '' : '<span>尾は全部おなかいっぱい</span>'}`; }
  put('bubble', el, `${WISH_ICON[w]}${t}${on ? `<b>${xText(a.wish.x)}</b>` : ''}`);
  const W = el.offsetWidth, side = innerWidth > 760; el.style.left = `${Math.round(side ? Math.min(innerWidth - W - 170, pos.side + 14) : Math.min(innerWidth - W - 6, Math.max(6, pos.x - W / 2)))}px`; el.style.top = `${Math.round(side ? Math.max(10, pos.y - el.offsetHeight * 0.7) : pos.ball - el.offsetHeight * 0.8)}px`;
}
export function pop(text, cls, { x, y }) { const d = document.createElement('div'); d.className = `pop sh ${cls}`; d.textContent = text; d.style.left = `${x}px`; d.style.top = `${y}px`; $('.pops', root)?.append(d); setTimeout(() => d.remove(), 800); }
export function toast(html) { const d = document.createElement('div'); d.innerHTML = html; $('.toast', root)?.append(d); setTimeout(() => d.remove(), 2650); }
export { FOODS };
