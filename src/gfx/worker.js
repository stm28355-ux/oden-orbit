// 立体を裏で作る（画面を止めない）。{ kind, name, n } → 網目
import { mesh } from './sdf.js';
import { foodMesh } from './foods.js';
import { yokaiSpec } from './yokai.js';
import { glyphMesh } from './glyphs.js';
export function build({ kind, name, q = 1 }) {
  if (kind === 'food') return foodMesh(name, Math.round(52 * q));
  if (kind === 'glyph') return glyphMesh(name);
  const y = yokaiSpec(name);
  const m = mesh(y.sdf, { min: y.b[0], max: y.b[1], n: Math.round(y.n * q), aoLen: y.big ? 0.5 : 0.32, ao: 0.6, slack: 1.6 });
  return { ...m, eyes: y.eyes, flip: !!y.flip, big: !!y.big, glow: y.glow ?? 0, box: y.b };
}
if (typeof self !== 'undefined' && typeof window === 'undefined' && self.postMessage && typeof process === 'undefined') self.onmessage = (e) => { const m = build(e.data); self.postMessage({ key: `${e.data.kind}:${e.data.name}`, m }, [m.position.buffer, m.normal.buffer, m.color.buffer, m.index.buffer]); };
