// 本物の大きさの画面写真と、はみ出しの測り（手順34）。?test=場面 を全部、4つの大きさで撮る。
// node tools/shots.mjs <出力フォルダ（scratchpad に）> [--browser chrome|edge] [--only 場面,場面]
// 幅 375 は、ブラウザの画面の大きさの差し替え（スマホ扱い）で撮る。写真は PNG、測りは画面に出す。
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { launch, attach, sleep } from './cdp.mjs';
import { serve } from './serve.mjs';

const args = process.argv.slice(2);
const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const out = args[0] && !args[0].startsWith('--') ? args[0] : join(tmpdir(), `shots-${Date.now()}`);
const browser = arg('--browser', 'chrome');
const only = arg('--only', null)?.split(',');
// 1366×657 は、1366×768 のノートPCでブラウザの枠を引いた中身（Rucksack Relay で、768 では収まり 657 で切れた）
const SIZES = [[1920, 1080, false], [1366, 657, false], [1024, 768, false], [375, 812, true], [812, 375, true]];
const PORT = 5390;
const base = `http://localhost:${PORT}`;
mkdirSync(out, { recursive: true });

// はみ出し・切れた文字・小さすぎる文字
const CHECK = `(() => {
  const out = [];
  const W = innerWidth;
  const H = innerHeight;
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const cls = typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\\s+/).join('.') : '';
    const name = el.tagName.toLowerCase() + cls + (el.dataset.act ? '[' + el.dataset.act + ']' : '');
    const fixed = el.closest('.dlg');
    // 流す欄の中で、流した先にある物（欄の外に隠れている物）は数えない（Glimmer Glade の用語集で、隠れた項目を「窓から出る」と数えた）
    let clip = el.parentElement;
    while (clip && clip !== document.body && !/(auto|scroll|hidden)/.test(getComputedStyle(clip).overflowY + getComputedStyle(clip).overflowX)) clip = clip.parentElement;
    if (clip && clip !== document.body) { const cr = clip.getBoundingClientRect(); if (r.top >= cr.bottom - 1 || r.bottom <= cr.top + 1 || r.left >= cr.right - 1 || r.right <= cr.left + 1) continue; }
    if (r.right > W + 1 || r.left < -1) out.push(name + ' 画面の横から出る');
    if (fixed && !(clip && clip !== document.body) && (r.bottom > H + 1 || r.top < -1)) out.push(name + ' 窓が画面の縦から出る');
    if (['hidden', 'clip'].includes(cs.overflowX) && el.scrollWidth > el.clientWidth + 1 && el.textContent.trim()) out.push(name + ' 文字が切れる');
    // ボタンの文字が、ふち（枠の線の内側）から出ていないか（切れずに重なる字は、上の「文字が切れる」では出ない）
    const btn = el.closest('button');
    if (btn && !el.querySelector('canvas, img')) for (const n of el.childNodes) { if (n.nodeType !== 3 || !n.textContent.trim()) continue; const q = document.createRange(); q.selectNodeContents(n); const t = q.getBoundingClientRect(); const b = btn.getBoundingClientRect(); const c = getComputedStyle(btn); const over = Math.max(b.left + parseFloat(c.borderLeftWidth) - t.left, t.right - (b.right - parseFloat(c.borderRightWidth))); if (over > 0.5) out.push(name + ' 「' + n.textContent.trim() + '」がボタンのふちから出る ' + over.toFixed(1) + 'px'); }
    const fs = parseFloat(cs.fontSize);
    if (fs < 11 && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) out.push(name + ' 文字が小さい ' + fs + 'px');
  }
  return [...new Set(out)].slice(0, 15);
})()`;

async function open(p, url) {
  await p.send('Page.navigate', { url });
  for (let i = 0; i < 400; i++) {
    await sleep(100);
    try { if (await p.evaluate('window.__ready === true && document.readyState === "complete"')) return; } catch { /* 読み込み中 */ }
  }
  throw new Error(`開けない：${url}`);
}

const DLG = `(() => { const d = document.querySelector('[role=dialog]'); return d ? [d.getAttribute('aria-label') ?? '', Math.round(d.getBoundingClientRect().width), Math.round(d.getBoundingClientRect().height)] : null; })()`; // 開いている窓の名前と大きさ
const dlg = new Map(); // 大きさ｜窓 → 場面ごとの幅と高さ。同じ窓が中身（タブ）で大きさを変えていないかを見る（手順27）
const server = await serve(PORT);
const prof = join(tmpdir(), `shots-prof-${Date.now()}`);
const conn = await launch({ browser, headless: true, port: 9390, userDataDir: prof });
try {
  // 大きさごとに1枚ずつページを開き、同時に進める。場面は読み込み直さずに切り替える（立体を作り直さない）
  let bad = 0, count = 0;
  await Promise.all(SIZES.map(async ([w, h, mobile]) => {
    const { targetId } = await conn.send('Target.createTarget', { url: 'about:blank' });
    const p = await attach(conn, targetId);
    await p.send('Page.enable');
    await p.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
    await open(p, `${base}/?test`);
    const scenes = (await p.evaluate('window.__scenes')).filter((s) => !only || only.includes(s.name));
    for (const sc of scenes) {
      await p.evaluate(`window.__go('${sc.name}')`);
      await sleep(700);
      const { data } = await p.send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(join(out, `${w}x${h}-${sc.name}.png`), Buffer.from(data, 'base64'));
      { const q = await p.evaluate(DLG); if (q) { const k = `${w}x${h} 「${q[0]}」`; dlg.set(k, [...(dlg.get(k) ?? []), [sc.name, q[1], q[2]]]); } }
      const issues = await p.evaluate(CHECK);
      bad += issues.length; count++;
      if (issues.length) console.log(`× ${w}x${h} ${sc.name}（${sc.note}）\n    ${issues.join('\n    ')}`);
    }
  }));
  for (const [k, l] of dlg) { const dw = Math.max(...l.map((x) => x[1])) - Math.min(...l.map((x) => x[1])), dh = Math.max(...l.map((x) => x[2])) - Math.min(...l.map((x) => x[2])); if (dw > 2 || dh > 2) { bad++; console.log(`× ${k}：窓の大きさが中身で変わる（幅 ${dw}px・高さ ${dh}px：${l.map((x) => `${x[0]} ${x[1]}×${x[2]}`).join('、')}）`); } }
  console.log(`\n写真：${out}（${count} 枚）。見つかったこと ${bad} 件`);
} finally {
  await conn.close();
  server.close();
  try { rmSync(prof, { recursive: true, force: true }); } catch { /* 使用中 */ }
}
