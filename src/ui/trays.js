// お盆（窓）：おしながき・設定・夜の終わり
import { openDialog, closeDialog, setDialogFace } from './dialog.js';
import { $, img, ICON, PIC, GIFT_NAME, FOODS, GUESTS, POTS, NIGHTS, num } from './parts.js';
import { FOOD_WORDS, WISH_WORDS, WISH_SHORT, WISH_ICON, GUEST_WORDS, SKY_WORDS } from './words.js';
import { FEATS } from '../core/feats.js';
import { SOAK } from '../core/data.js';
import { time } from './format.js';
import { exportText, importText } from './store.js';
import { exportPlaylog } from './playlog.js';
import { VERSION } from '../version.js';

setDialogFace(({ title }) => `<h2>${title}</h2><button class="dish shut" data-act="close" aria-label="閉じる">${ICON.close}</button><div data-dlg="body"></div><div data-dlg="foot"></div>`);

// 遊びのひとまわりの図（写真を並べて描く）
const pic = (k, x, y, r, extra = '') => `<image href="${PIC[k] ?? ''}" x="${x - r}" y="${y - r}" width="${r * 2}" height="${r * 2}" ${extra}/>`;
const ball = '<circle cx="125" cy="104" r="78" fill="#dd9238"/><circle cx="125" cy="104" r="78" fill="none" stroke="#ffd98a" stroke-width="3"/>';
const frame = (x) => `<svg class="pic" viewBox="0 0 250 200">${x}</svg>`;
const ring = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#ffcf3a" stroke-width="5"/>`;
export const howPics = () => [
  [frame(`${ball}${pic('egg', 78, 80, 25)}${pic('konnyaku', 172, 84, 26)}${pic('daikon', 118, 132, 29)}${ring(118, 132, 32)}<path d="M150 178l-14-30 32 8-13 6z" fill="#fff" stroke="#39305a" stroke-width="3"/>`), '具を1つ押す。串は、必ずここを通る'],
  [frame(`${ball}${pic('egg', 142, 92, 21)}${pic('konnyaku', 134, 104, 24)}${pic('daikon', 120, 122, 30)}<path d="M40 176c50 22 120 22 168 0" fill="none" stroke="#fff" stroke-width="5"/><path d="M200 164l16 8-10 15M50 187l-14-14 17-7" fill="none" stroke="#fff" stroke-width="5"/>`), '玉を回す。重なって見える具は、全部刺さる'],
  [frame(`<path d="M12 90H236" stroke="#e8c98a" stroke-width="7"/><path d="M234 82l14 8-14 8z" fill="#e8c98a"/>${pic('daikon', 60, 90, 33)}${pic('konnyaku', 125, 90, 31)}${pic('egg', 190, 90, 30)}<g fill="#fff" font-size="24" font-weight="800" text-anchor="middle"><text x="60" y="152">＋26</text><text x="125" y="152">＋26</text><text x="190" y="152" fill="#ffd45e">×2</text><text x="20" y="40" font-size="17">手前</text><text x="228" y="40" font-size="17">奥</text></g>`), '手前から順に足して、掛ける。もう一度押すと打つ'],
  [frame(`${pic('kappa', 125, 62, 60)}${ball.replaceAll('104', '160')}<path d="M125 196V96" stroke="#e8c98a" stroke-width="6"/><path d="M116 98l9-16 9 16z" fill="#e8c98a"/>${pic('egg', 125, 128, 19)}${pic('konnyaku', 125, 152, 21)}${pic('daikon', 125, 180, 24)}`), '奥に見えている客に届く。好みに合うと、倍率が付く'],
];
const HOW = () => `<div class="how">${howPics().map(([p, t]) => `<figure>${p}<figcaption>${t}</figcaption></figure>`).join('')}</div><div class="how2"><p>打つと、まわりの具が串の跡へ寄る。刺した側から、同じ数の新しい具が入る。</p><p>満腹になった客は土産をくれる。土産の具は、玉の好きな所へ入れられる。</p><p>串がなくなると大物が来る。残りの串で、大物を満腹にすれば勝ち。</p></div>`;
const foodCard = (k) => { const soak = k === 'daikon' ? `<div class="soaks">${[0, 3, 5, 8].map((i) => `<span>${img(`daikon${i}`)}<u>${SOAK[i]}</u></span>`).join('')}</div>` : k === 'egg' ? `<div class="soaks"><span>${img('egg')}<u>×2</u></span><span>${img('egg6')}<u>×3</u></span></div>` : ''; return `<div class="card">${img(k)}<div><b>${FOODS[k].name}</b>${FOOD_WORDS[k].map((t) => `<p>${t}</p>`).join('')}${soak}</div></div>`; };
const guestCard = (k, n) => { const w = GUESTS[k].wish; return `<div class="card">${img(k)}<div><b>${GUESTS[k].name}</b> <small>${n ? `満腹 ${num(n)}回` : ''}</small><p class="k">${WISH_ICON[w === 'boss' ? 'long' : w]}<span>${w === 'boss' ? '好みが1本ごとに変わる' : WISH_WORDS[w]}</span></p><p>${GUEST_WORDS[k]}</p></div></div>`; };
const TABS = {
  how: ['遊び方', HOW],
  food: ['具', () => `<div class="cards">${Object.keys(FOODS).map(foodCard).join('')}</div>`],
  guest: ['客', (r) => `<div class="cards">${Object.keys(GUESTS).map((k) => guestCard(k, r.guests?.[k])).join('')}</div>`],
  feat: ['名物串', (r) => `<div class="cards">${FEATS.map((f) => `<div class="card feat ${r.feats?.[f.id] ? 'got' : ''}"><i>${r.feats?.[f.id] ? '達' : ''}</i><div><b>${f.name}</b><p>${f.hint}</p></div></div>`).join('')}</div>`],
  rec: ['記録', (r) => { const c = r.counts, m = r.max; return `<div class="recs"><div>一番の串<b>${num(m.shot ?? 0)}</b></div><div>一番長い串<b>${num(m.len ?? 0)}</b></div><div>打った串<b>${num(c.shots ?? 0)}</b></div><div>満腹にした客<b>${num(c.full ?? 0)}</b></div><div>大物に勝った夜<b>${num(c.win ?? 0)}</b></div><div>名物串<b>${Object.keys(r.feats ?? {}).length}</b></div><div>百鬼夜行の深さ<b>${num(r.deep ?? 0)}</b></div><div>遊んだ時間<b>${time(r.playSec)}</b></div></div>${r.bestSeq?.length ? `<p>一番の串</p><div class="line">${r.bestSeq.map((k) => img(k)).join('')}</div>` : ''}`; }],
};
let tab = 'how';
export function openBook(rec, want = tab, onClose) {
  tab = want;
  const body = openDialog({ title: 'おしながき', kind: 'book', onClose, body: '<div class="tabs" role="tablist"></div><div class="page"></div>' });
  const draw = () => { $('.tabs', body).innerHTML = Object.entries(TABS).map(([k, [n]]) => `<button role="tab" data-tab="${k}" aria-selected="${k === tab}">${n}</button>`).join(''); $('.page', body).innerHTML = TABS[tab][1](rec); body.scrollTop = 0; };
  body.addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) { tab = b.dataset.tab; draw(); } });
  draw();
}
export function openSettings({ set, onSet, data, onImport, onWipe, home, onClose }) {
  const body = openDialog({ title: '設定', kind: 'set', onClose, buttons: home ? [{ label: '夜を選ぶ画面へ', act: 'home', onClick: home }] : [], body: `<div class="set">
  <label><span>効果音</span><input type="range" min="0" max="1" step=".05" data-k="volume" value="${set.volume}"></label><label><span>流れる音</span><input type="range" min="0" max="1" step=".05" data-k="bgm" value="${set.bgm}"></label>
  <label><span>音を切る</span><input type="checkbox" data-k="mute" ${set.mute ? 'checked' : ''}></label><label><span>軽い絵にする</span><input type="checkbox" data-k="low" ${set.low ? 'checked' : ''}></label>
  <div><span>記録と続き</span><button data-act="export">書き出す</button><button data-act="import">読み込む</button><input type="file" accept=".json" hidden></div><div><span>操作の記録</span><button data-act="playlog">書き出す</button></div><div><span>記録を全部消す</span><button data-act="wipe">消す</button></div><small>Oden Orbit ${VERSION}</small></div>` });
  body.addEventListener('input', (e) => { const k = e.target.dataset.k; if (k) onSet({ [k]: e.target.type === 'checkbox' ? e.target.checked : +e.target.value }); });
  let armed = -1e9; const file = $('input[type=file]', body);
  body.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const a = b.dataset.act;
    if (a === 'playlog') exportPlaylog();
    if (a === 'export') { const l = document.createElement('a'); l.href = URL.createObjectURL(new Blob([exportText(data())], { type: 'application/json' })); l.download = 'oden-orbit-記録.json'; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 1000); }
    if (a === 'import') file.click();
    if (a === 'wipe') { if (performance.now() - armed < 4000) { closeDialog('wipe'); onWipe(); } else { armed = performance.now(); b.textContent = 'もう一度押すと消える'; setTimeout(() => { b.textContent = '消す'; }, 4000); } } });
  file.addEventListener('change', async () => { try { onImport(importText(await file.files[0].text())); closeDialog('import'); } catch (err) { body.querySelector('small').textContent = err.message; } });
}
// 夜の終わり
export function openEnd({ s, rec, feats, news, sec, next, opened, onNext, onAgain, onLobby, onClose }) {
  const g = s.seats[0], N = NIGHTS[s.night], name = GUESTS[g.id].name;
  const served = s.served.slice(0, s.win ? -1 : undefined);
  openDialog({ title: `${N.name}${N.endless ? ` ${s.level + 1}` : ''}`, kind: 'end', onClose, buttons: [...(next && s.win ? [{ label: next, main: true, act: 'next', onClick: onNext }] : []), { label: s.win ? 'もう一度' : 'もう一度挑む', main: !next || !s.win, act: 'again', onClick: onAgain }, ...(next && !s.win ? [{ label: next, act: 'next', onClick: onNext }] : []), { label: '夜を選ぶ', act: 'lobby', onClick: onLobby }],
    body: `<div class="end"><div class="who">${img(g.id)}<div><b>${s.win ? `${name}、満腹！` : `${name}は、まだ食べ足りない`}</b>${s.win ? '' : `<p>${num(g.max)} のうち、${num(g.max - g.hp)} まで食べた</p>`}</div></div>
    <p>今夜の一番の串${news.best ? '<em>新記録</em>' : ''}</p><div class="big">${num(s.best)}</div><div class="line">${s.bestSeq.map((k) => img(k, FOODS[k].name)).join('')}</div>
    <p>満腹にした客 ${served.length}人</p><div class="faces">${served.map((k) => img(k, GUESTS[k].name)).join('')}</div>${feats.length ? `<p>新しい名物串</p><p class="feats">${feats.map((f) => `<em>${f.name}</em>`).join('')}</p>` : ''}${opened ? `<p class="open">${opened}</p>` : ''}</div>` });
}
export { GIFT_NAME, POTS, SKY_WORDS, WISH_SHORT };
