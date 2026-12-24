// 具の立体。1つの目盛り＝だしの玉の中の長さ。大きさは半径 0.7 くらいにそろえる
import { sphere, ellip, capsule, box, cyl, torus, prism, smin, smax, noise, hash, hex, cmix, clamp, smooth, mix, len, blend, mesh } from './sdf.js';
const one = (d, c) => ({ d, color: typeof c === 'function' ? c : () => hex(c) });
const ngon = (n, r, rot = 0) => Array.from({ length: n }, (_, i) => [Math.cos(rot + i / n * 6.2832) * r, Math.sin(rot + i / n * 6.2832) * r]);
export const FOOD = {
  daikon: () => {
    const b = cyl(0, 0, 0, 0.74, 0.34, 0.13);
    return [one(b, (x, y, z) => { const r = len(x, z), a = Math.atan2(z, x); let c = hex('#fbf3dc'); if (Math.abs(y) > 0.3) { c = cmix(c, hex('#e9d6a4'), smooth(0.03, 0, Math.abs(r - 0.6)) * 0.9); c = cmix(c, hex('#f1e2b8'), 0.5 * smooth(0.2, 0.55, r) * smooth(0.6, 1, Math.abs(Math.cos(a * 11)))); } return c; }), 0.8];
  },
  egg: () => [one((x, y, z) => { const t = 1 + 0.16 * y; return (len(x * t, y * 0.8, z * t) - 0.62) * 0.8; }, '#fffaf0'), 0.86],
  chikuwa: () => {
    const f = (x, y, z) => smax(cyl(0, 0, 0, 0.47 + 0.025 * noise(x * 4, y * 4, z * 4), 0.86, 0.1)(x, y, z), 0.21 - len(x, z), 0.08);
    return [one(f, (x, y, z) => { const r = len(x, z); if (r < 0.3) return hex('#fff0d2'); const g = smooth(0.72, 0.5, Math.abs(y)) * (0.45 + 0.75 * noise(x * 5 + 3, y * 3.2, z * 5)); return cmix(hex('#fff0d2'), hex('#c07a34'), clamp(g)); }), 1.0];
  },
  konnyaku: () => {
    const t = prism([[-0.82, -0.52], [0.82, -0.52], [0, 0.86]], 0.24, 0.1);
    const f = (x, y, z) => { const s = Math.min(Math.abs(((x + y) * 3.1 + 40.5) % 1 - 0.5), Math.abs(((x - y) * 3.1 + 40.5) % 1 - 0.5)); return t(x, y, z) + 0.035 * smooth(0.09, 0, s); };
    return [one(f, (x, y, z) => cmix(hex('#8f8f9d'), hex('#55555f'), smooth(0.7, 0.86, noise(x * 17, y * 17, z * 17)))), 1.02];
  },
  hanpen: () => {
    const t = prism([[-0.62, -0.62], [0.62, -0.62], [0.62, 0.62], [-0.62, 0.62]], 0.1, 0.09);
    const f = (x, y, z) => (t(x, y, z * 0.9) - 0.16 * smooth(0.95, 0, len(x, y)) - 0.05) * 0.85;
    return [one(f, (x, y, z) => cmix(hex('#ffffff'), hex('#f6eedd'), noise(x * 6, y * 6, z * 6) * 0.5)), 0.95];
  },
  kinchaku: () => {
    const o = blend([
      { d: ellip(0, -0.18, 0, 0.66, 0.56, 0.66), c: (x, y, z) => cmix(hex('#e2a349'), hex('#f0bd6a'), noise(x * 7, y * 7, z * 7)), k: 0.1 },
      { d: (x, y, z) => { const a = Math.atan2(z, x), r = len(x, z); return Math.max(Math.abs(y - 0.58) - 0.2, r - 0.2 - (y - 0.35) * 0.62 - 0.05 * Math.cos(a * 7)) * 0.7; }, c: '#eab45c', k: 0.16 },
      { d: torus(0, 0.36, 0, 0.2, 0.075), c: '#f7ead0', k: 0.02, w: 3 },
      { d: sphere(0.24, 0.36, 0.1, 0.1), c: '#f7ead0', k: 0.03, w: 3 }]);
    return [{ d: (x, y, z) => o.d(x, y, z) + 0.02 * Math.cos(Math.atan2(z, x) * 9) * smooth(-0.3, 0.35, y) * smooth(0.6, 0.3, y), color: o.color }, 1.0];
  },
  konbu: () => {
    const P = []; for (let i = 0; i <= 40; i++) { const t = i / 40 * Math.PI * 2; P.push([(Math.sin(t) + 2 * Math.sin(2 * t)) * 0.21, (Math.cos(t) - 2 * Math.cos(2 * t)) * 0.21, -Math.sin(3 * t) * 0.22]); }
    const f = (x, y, z) => { let d = 9; for (let i = 0; i < 40; i++) { const a = P[i], b = P[i + 1], bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2]; const h = clamp(((x - a[0]) * bx + (y - a[1]) * by + (z - a[2]) * bz) / (bx * bx + by * by + bz * bz)); const dx = x - a[0] - bx * h, dy = y - a[1] - by * h, dz = z - a[2] - bz * h; d = Math.min(d, len(dx, dy, dz * 0.62)); } return (d - 0.165) * 0.8; };
    return [one(f, (x, y, z) => cmix(hex('#2f5a3a'), hex('#4c8050'), noise(x * 5, y * 5, z * 9))), 1.0];
  },
  tsumire: () => [one((x, y, z) => (len(x, y, z) - 0.54 - 0.07 * noise(x * 4.5 + 9, y * 4.5, z * 4.5) - 0.03 * noise(x * 11, y * 11, z * 11)) * 0.75, (x, y, z) => cmix(cmix(hex('#b98663'), hex('#d8ac84'), noise(x * 5, y * 5, z * 5)), hex('#5f8a4a'), smooth(0.8, 0.88, noise(x * 13 + 4, y * 13, z * 13)))), 0.75],
  tako: () => {
    const p = []; for (let i = 0; i <= 15; i++) { const t = i / 15, a = -0.5 + t * 6.0, r = 0.62 * (1 - t * 0.78); p.push([Math.cos(a) * r - 0.02, Math.sin(a) * r, 0, 0.25 * (1 - t * 0.72)]); }
    const parts = []; for (let i = 0; i < 15; i++) parts.push({ d: capsule(p[i], p[i + 1], p[i][3], p[i + 1][3]), c: '#c8455c', k: 0.06 });
    for (let i = 0; i < 12; i++) { const q = p[i], q2 = p[i + 1], a = Math.atan2(q[1], q[0]); for (const s of [-1, 1]) parts.push({ d: sphere((q[0] + q2[0]) / 2 + Math.cos(a) * q[3] * 0.72, (q[1] + q2[1]) / 2 + Math.sin(a) * q[3] * 0.72, s * q[3] * 0.52, 0.32 * q[3]), c: '#ffdccf', k: 0.012, w: 2.5 }); }
    return [blend(parts), 1.0];
  },
  ganmo: () => [one((x, y, z) => (ellip(0, 0, 0, 0.74, 0.42, 0.74)(x, y, z) - 0.05 * noise(x * 6, y * 6, z * 6)) * 0.8, (x, y, z) => { let c = cmix(hex('#b5742f'), hex('#d79a4c'), noise(x * 5, y * 5, z * 5)); const n = noise(x * 8 + 7, y * 8, z * 8); c = cmix(c, hex('#e9743a'), smooth(0.8, 0.86, n)); return cmix(c, hex('#4e8c45'), smooth(0.82, 0.88, noise(x * 8, y * 8 + 5, z * 8))); }), 0.9],
  naruto: () => {
    const f = (x, y, z) => { const a = Math.atan2(z, x); return (cyl(0, 0, 0, 0.7 + 0.045 * Math.cos(a * 14), 0.2, 0.07)(x, y, z)) * 0.9; };
    return [one(f, (x, y, z) => { const r = len(x, z), a = Math.atan2(z, x); const s = ((r * 3.1 - a / 6.2832) % 1 + 1) % 1; return cmix(hex('#fffaf4'), hex('#ff7fa0'), r < 0.56 && r > 0.06 ? smooth(0.17, 0.1, Math.abs(s - 0.5)) : 0); }), 0.85];
  },
  potato: () => [one((x, y, z) => (ellip(0, 0, 0, 0.7, 0.56, 0.6)(x, y, z) - 0.09 * noise(x * 2.4 + 2, y * 2.4, z * 2.4)) * 0.85, (x, y, z) => cmix(hex('#f7d66a'), hex('#e6b948'), noise(x * 6, y * 6, z * 6))), 0.85],
  shirataki: () => {
    const f = (x, y, z) => { const w = 0.5 - 0.17 * smooth(0.22, 0, Math.abs(y)); const a = Math.atan2(z, x); return (cyl(0, 0, 0, w + 0.03 * Math.cos(a * 16 + y * 5), 0.56, 0.24)(x, y, z)) * 0.7; };
    return [blend([{ d: f, c: (x, y, z) => cmix(hex('#e8f1f3'), hex('#b8cdd6'), 0.5 + 0.5 * Math.cos(Math.atan2(z, x) * 16 + y * 5 + 3.1)), k: 0.02 }, { d: torus(0, 0, 0, 0.36, 0.085), c: '#d9e6ea', k: 0.03 }]), 0.95];
  },
};
FOOD.snow = () => [one((x, y, z) => (len(x, y, z) - 0.56 - 0.05 * noise(x * 3, y * 3, z * 3)) * 0.85, (x, y, z) => cmix(hex('#ffffff'), hex('#cfe2ff'), smooth(0.2, -0.6, y))), 0.7];
FOOD.ice = () => [one((x, y, z) => Math.max(box(0, 0, 0, 0.46, 0.46, 0.46, 0.1)(x, y, z), (Math.abs(x) + Math.abs(y) + Math.abs(z)) * 0.577 - 0.62) + 0.02 * noise(x * 4, y * 4, z * 4), (x, y, z) => cmix(hex('#7fd0ff'), hex('#eafaff'), smooth(0.35, 0.8, noise(x * 4 + 3, y * 4, z * 4) + 0.25 * y))), 0.72];
FOOD.karashi = () => [blend([ // 小皿に盛ったからし
  { d: (x, y, z) => smax(ellip(0, 0.2, 0, 0.72, 0.52, 0.72)(x, y, z), -ellip(0, 0.36, 0, 0.62, 0.42, 0.62)(x, y, z), 0.04) * 0.9 + (y > 0.08 ? (y - 0.08) * 0.9 : 0), c: (x, y, z) => hex(Math.abs(len(x, z) - 0.6) < 0.05 ? '#3f77c4' : '#ffffff'), k: 0.02 },
  { d: ellip(0, 0.05, 0, 0.42, 0.3, 0.42), c: (x, y, z) => cmix(hex('#ffe03a'), hex('#f5b400'), noise(x * 6, y * 6, z * 6)), k: 0.03, w: 2 }]), 0.8];
export function foodMesh(name, n = 56) { const [o, r] = FOOD[name](); return mesh(o, { min: [-r, -r, -r], max: [r, r, r], n, aoLen: 0.2, ao: 0.6 }); }
