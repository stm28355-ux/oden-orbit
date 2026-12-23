// 立体を裏の4人（Worker）で作り、できた順に渡す。使えないブラウザでは、その場で作る
import { toGeo } from './kit.js';
const done = new Map(), wait = new Map(), queue = [];
let pool = null, q = 1;
export const setQuality = (v) => { q = v; };
function start() {
  pool = [];
  for (let i = 0; i < Math.min(4, Math.max(2, (navigator.hardwareConcurrency ?? 4) - 1)); i++) {
    const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    w.job = null;
    w.onmessage = (e) => { finish(e.data.key, e.data.m); w.job = null; pump(); };
    w.onerror = () => { const j = w.job; pool = pool.filter((x) => x !== w); if (j) queue.unshift(j); if (!pool.length) here(); else pump(); };
    pool.push(w);
  }
}
async function here() { const { build } = await import('./worker.js'); while (queue.length) { const j = queue.shift(); finish(`${j.kind}:${j.name}`, build(j)); await new Promise((r) => setTimeout(r)); } }
function finish(key, m) { const o = { ...m, geo: toGeo(m) }; done.set(key, o); wait.get(key)?.res(o); }
function pump() { for (const w of pool) if (!w.job && queue.length) { w.job = queue.shift(); w.postMessage(w.job); } }
export function load(kind, name) {
  const key = `${kind}:${name}`;
  if (done.has(key)) return Promise.resolve(done.get(key));
  if (!wait.has(key)) { let res; const p = new Promise((r) => { res = r; }); wait.set(key, { p, res }); queue.push({ kind, name, q }); try { if (!pool) start(); pool.length ? pump() : here(); } catch { pool = []; here(); } }
  return wait.get(key).p;
}
export const got = (kind, name) => done.get(`${kind}:${name}`);
