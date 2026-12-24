// でたらめに押し続けて、止まらないか・決まりが壊れないかを見る。node tools/monkey.mjs [秒] [種]（4つの夜を同時に）
import { launch, attach, sleep } from './cdp.mjs'; import { serve } from './serve.mjs'; import { tmpdir } from 'node:os';
const sec = +(process.argv[2] ?? 35), seed0 = +(process.argv[3] ?? 1), s = await serve(5397), c = await launch({ port: 9397, userDataDir: `${tmpdir()}/odmk${Date.now()}` }), errors = new Map(), stat = [];
const err = (k, m) => errors.set(`${k}: ${m}`, (errors.get(`${k}: ${m}`) ?? 0) + 1);
try {
  await Promise.all(['first', 'play', 'boss-gasha', 'lobby'].map(async (sc, n) => {
    const { targetId } = await c.send('Target.createTarget', { url: 'about:blank', newWindow: true }), p = await attach(c, targetId); await p.send('Runtime.enable');
    c.on((m) => { if (m.sessionId && p.sessionId && m.sessionId !== p.sessionId) return; if (m.method === 'Runtime.exceptionThrown') err(sc, m.params.exceptionDetails.exception?.description?.slice(0, 300)); });
    const W = n % 2 ? 1366 : 812, H = n % 2 ? 657 : 375; await p.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false }); await p.send('Page.navigate', { url: `http://localhost:5397/?test=${sc}` });
    for (let i = 0; i < 400 && !(await p.evaluate('window.__ready===true').catch(() => 0)); i++) await sleep(50); await p.evaluate('window.__fast=8;1');
    let r = seed0 * 977 + n * 131; const rnd = () => { r = (r * 1103515245 + 12345) % 2147483648; return r / 2147483648; }, M = (type, x, y, b = 'left', o = {}) => p.send('Input.dispatchMouseEvent', { type, x, y, button: b, buttons: type === 'mouseReleased' || b === 'none' ? 0 : 1, clickCount: 1, ...o });
    const end = Date.now() + sec * 1000, keys = [' ', 'Enter', 'Escape', 'e', 'q', 'z', '1', '2', '3', 'ArrowLeft', 'ArrowUp', 'Tab', 'a', 'd', 'w', 's', 'r', 'h']; let k = 0, stuck = 0, last = '', shots = 0;
    while (Date.now() < end) { k++; const t = rnd(), x = rnd() * W, y = rnd() * H;
      if (t < 0.4) { await M('mouseMoved', x, y, 'none'); await M('mousePressed', x, y, rnd() < 0.1 ? 'right' : 'left'); await M('mouseReleased', x, y); }
      else if (t < 0.55) { await M('mousePressed', x, y); for (let i = 0; i < 4; i++) await M('mouseMoved', x + rnd() * 200 - 100, y + rnd() * 200 - 100); if (rnd() < 0.9) await M('mouseReleased', x, y); }
      else if (t < 0.72) await p.evaluate(`(()=>{const l=[...document.querySelectorAll('button:not(:disabled),[data-act]:not(:disabled)')].filter(b=>!/wipe|export|save/.test(b.dataset.act??''));const b=l[Math.floor(${rnd()}*l.length)];b?.click();return 1})()`);
      else if (t < 0.9) { const key = keys[Math.floor(rnd() * keys.length)]; await p.send('Input.dispatchKeyEvent', { type: 'keyDown', key, code: key }); await p.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key }); }
      else if (t < 0.94) await M('mouseWheel', x, y, 'none', { deltaX: 0, deltaY: rnd() * 400 - 200 });
      else await p.evaluate(`(()=>{const ids=__oden.s?.pot?.map(p=>p.id);if(ids?.length&&__oden.mode==='night'&&!__oden.busy){__oden.lock=ids[Math.floor(${rnd()}*ids.length)];}document.querySelector('[data-act=go]')?.click();return 1})()`);
      if (k % 12 === 0) { const q = JSON.parse(await p.evaluate(`JSON.stringify({m:__oden.mode,b:__oden.busy,t:__oden.s?.turn,n:__oden.s?.pot?.length,st:__oden.s?.sticks,items:__view.items.size,bad:[...document.querySelectorAll('body *')].filter(e=>!e.children.length&&/NaN|undefined|null|Infinity/.test(e.textContent)&&!/SCRIPT|STYLE/.test(e.tagName)).map(e=>e.textContent.slice(0,60)).slice(0,2),u:Math.hypot(...__view.u)})`)); if (q.bad.length) err(sc, `変な字 ${q.bad.join('/')}`); if (q.m === 'night' && !q.b && q.n !== q.items) err(sc, `具の数が合わない ${q.n}≠${q.items}`); if (q.m === 'night' && q.st < 0) err(sc, '串が負'); if (!(Math.abs(q.u - 1) < 0.01)) err(sc, `向きが壊れた ${q.u}`); const now = `${q.m}${q.b}`; stuck = q.b && now === last ? stuck + 1 : 0; last = now; if (stuck > 40) { err(sc, `演出が終わらない ${now}`); stuck = 0; } shots = Math.max(shots, q.t ?? 0); }
    }
    stat.push(`${sc} ${k}回 手番${shots}`); }));
} finally { await c.close(); s.close(); }
console.log(stat.join('／')); console.log(errors.size ? [...errors].map(([m, n]) => `× ${m}（${n}回）`).join('\n') : '○ 変な所なし'); process.exitCode = errors.size ? 1 : 0;
