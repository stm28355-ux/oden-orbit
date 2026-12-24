// 画面の小さな部品：写真・数の書き方・印。HUD・お盆・おしながきが同じ物を使う
import { FOODS, GUESTS, POTS } from '../core/data.js';
import { NIGHTS } from '../core/nights.js';
import { num } from './format.js';

export const $ = (q, r = document) => r.querySelector(q);
export const PIC = {}; // 名前 → 写真（読み込みのときに main.js が入れる）
export const img = (k, alt = '') => `<img src="${PIC[k] ?? ''}" alt="${alt}" draggable="false">`;
const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${d}</g></svg>`;
export const ICON = {
  dashi: svg('<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z" fill="#f2a53c"/>'),
  stick: svg('<path d="M4 20L20 4" stroke-width="3.4"/>'),
  book: svg('<path d="M4 5c3-1.500 6-1.500 8 .5 2-2 5-2 8-.5v14c-3-1.500-6-1.500-8 .5-2-2-5-2-8-.5zM12 5.500v14"/>'),
  gear: svg('<circle cx="12" cy="12" r="3.400"/><path d="M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3M5.300 5.300l2.100 2.100M16.600 16.600l2.100 2.100M18.700 5.300l-2.100 2.100M7.400 16.600l-2.100 2.100"/>'),
  back: svg('<path d="M14 5l-7 7 7 7M7 12h13"/>'), close: svg('<path d="M6 6l12 12M18 6L6 18"/>'), undo: svg('<path d="M8 5L4 9l4 4M4 9h10a5 5 0 0 1 0 10h-3"/>'), home: svg('<path d="M4 11l8-7 8 7M6.500 10v9h11v-9"/>'),
};
export const GIFT_NAME = (g) => (g === '+dashi' ? 'だし' : g === '+stick' ? '串' : FOODS[g].name);
export const giftPic = (g) => (g === '+dashi' ? ICON.dashi : g === '+stick' ? ICON.stick : img(g, FOODS[g].name));
// 足す・掛けるの書き方（串の下・演出・おしながきで同じ）
export function opText(op) {
  if (op.t === 'stop') return '止まる';
  const t = op.t === '+' ? `＋${num(op.v)}` : op.t === '*' ? (op.v < 1 ? '半分' : `×${op.v}`) : `↺${op.n}`;
  return op.times ? `${t} 3回` : t;
}
export const opClass = (op) => (op.t === '+' ? '' : op.t === '*' ? (op.v < 1 ? 'bad' : 'mul') : op.t === 'stop' ? 'bad' : 'echo');
export const xText = (x) => `×${Number.isInteger(x) ? num(x) : x.toFixed(1)}`;
export { FOODS, GUESTS, POTS, NIGHTS, num };
