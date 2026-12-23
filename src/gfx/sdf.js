// 立体を「中までの距離」の式で書き、溶かしてつないで網目にする道具（Surface Nets）。
// 図形を並べると継ぎ目が見えるので、smin で溶かして1枚の皮にする。陰（AO）も同じ式から取る。
export const len = Math.hypot;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// ---- 形（p から面までの距離。中はマイナス） ----
export const sphere = (cx, cy, cz, r) => (x, y, z) => len(x - cx, y - cy, z - cz) - r;
export const ellip = (cx, cy, cz, rx, ry, rz) => (x, y, z) => {
  const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz;
  const k0 = len(a, b, c), k1 = len(a / rx, b / ry, c / rz);
  return k1 < 1e-6 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
};
export const capsule = (a, b, r1, r2 = r1) => {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], L = bx * bx + by * by + bz * bz || 1e-9;
  return (x, y, z) => {
    const px = x - a[0], py = y - a[1], pz = z - a[2];
    const h = clamp((px * bx + py * by + pz * bz) / L);
    return len(px - bx * h, py - by * h, pz - bz * h) - mix(r1, r2, h);
  };
};
export const box = (cx, cy, cz, hx, hy, hz, r = 0) => (x, y, z) => {
  const a = Math.abs(x - cx) - hx + r, b = Math.abs(y - cy) - hy + r, c = Math.abs(z - cz) - hz + r;
  return len(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - r;
};
export const cyl = (cx, cy, cz, R, h, r = 0) => (x, y, z) => { // 縦の筒（高さの半分 h）
  const a = len(x - cx, z - cz) - R + r, b = Math.abs(y - cy) - h + r;
  return len(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r;
};
export const torus = (cx, cy, cz, R, r, ax = 'y') => (x, y, z) => {
  const [u, v, w] = ax === 'y' ? [x - cx, z - cz, y - cy] : ax === 'x' ? [y - cy, z - cz, x - cx] : [x - cx, y - cy, z - cz];
  return len(len(u, v) - R, w) - r;
};
// 平たい角丸の多角形を押し出す（pts は xy、厚みは z の半分 h）
export const prism = (pts, h, r = 0) => (x, y, z) => {
  let d = 1e9, s = 1;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const ex = pts[j][0] - pts[i][0], ey = pts[j][1] - pts[i][1], wx = x - pts[i][0], wy = y - pts[i][1];
    const t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey));
    d = Math.min(d, (wx - ex * t) ** 2 + (wy - ey * t) ** 2);
    const c1 = y >= pts[i][1], c2 = y < pts[j][1], c3 = ex * wy > ey * wx;
    if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s;
  }
  const a = s * Math.sqrt(d) + r, b = Math.abs(z) - h + r;
  return len(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r;
};
export const smin = (a, b, k) => { if (k <= 0) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
// 決まった粒の模様（乱数を使わない）
export const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
export const noise = (x, y, z) => {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let u = x - X, v = y - Y, w = z - Z;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const h = (i, j, k) => hash(X + i, Y + j, Z + k);
  return mix(mix(mix(h(0, 0, 0), h(1, 0, 0), u), mix(h(0, 1, 0), h(1, 1, 0), u), v), mix(mix(h(0, 0, 1), h(1, 0, 1), u), mix(h(0, 1, 1), h(1, 1, 1), u), v), w);
};
export const hex = (s) => { const n = parseInt(s.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
export const cmix = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

// 部品の並び [{ d, c（#色 か 関数）, k（溶かす幅）, cut }] を1つの式にまとめる
export function blend(parts) {
  const P = parts.map((p) => ({ ...p, col: typeof p.c === 'function' ? p.c : (() => { const h = hex(p.c ?? '#ffffff'); return () => h; })() }));
  const d = (x, y, z) => { let r = 1e9; for (const p of P) { const v = p.d(x, y, z); r = p.cut ? smax(r, -v, p.k ?? 0.03) : smin(r, v, p.k ?? 0.05); } return r; };
  const color = (x, y, z) => {
    let W = 0, R = 0, G = 0, B = 0;
    for (const p of P) { if (p.cut && !p.c) continue; const v = p.cut ? Math.abs(p.d(x, y, z)) : p.d(x, y, z); const w = Math.exp(-Math.max(0, v) / (p.soft ?? 0.018)) * (p.w ?? 1) + 1e-9; const c = p.col(x, y, z); W += w; R += w * c[0]; G += w * c[1]; B += w * c[2]; }
    return [R / W, G / W, B / W];
  };
  return { d, color };
}
// 網目にする。b = [小さい角, 大きい角]、n = 一番長い辺の分け方。遠い塊は調べずに飛ばす
export function mesh({ d, color }, { min, max, n = 48, slack = 1.35, ao = 0.55, aoLen = 0.28 } = {}) {
  const S = Math.max(max[0] - min[0], max[1] - min[1], max[2] - min[2]) / n;
  const nx = Math.ceil((max[0] - min[0]) / S) + 1, ny = Math.ceil((max[1] - min[1]) / S) + 1, nz = Math.ceil((max[2] - min[2]) / S) + 1;
  const F = new Float32Array(nx * ny * nz).fill(9), id = (i, j, k) => i + nx * (j + ny * k);
  const B = 6, half = (B * S * Math.sqrt(3)) / 2; let evals = 0;
  for (let k0 = 0; k0 < nz; k0 += B) for (let j0 = 0; j0 < ny; j0 += B) for (let i0 = 0; i0 < nx; i0 += B) {
    const c = d(min[0] + (i0 + B / 2) * S, min[1] + (j0 + B / 2) * S, min[2] + (k0 + B / 2) * S); evals++;
    const far = Math.abs(c) > half * slack + S;
    for (let k = k0; k < Math.min(nz, k0 + B); k++) for (let j = j0; j < Math.min(ny, j0 + B); j++) for (let i = i0; i < Math.min(nx, i0 + B); i++) {
      if (far) { F[id(i, j, k)] = c; continue; }
      F[id(i, j, k)] = d(min[0] + i * S, min[1] + j * S, min[2] + k * S); evals++;
    }
  }
  const vid = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const f = [F[id(i, j, k)], F[id(i + 1, j, k)], F[id(i, j + 1, k)], F[id(i + 1, j + 1, k)], F[id(i, j, k + 1)], F[id(i + 1, j, k + 1)], F[id(i, j + 1, k + 1)], F[id(i + 1, j + 1, k + 1)]];
    let m = 0; for (let q = 0; q < 8; q++) if (f[q] < 0) m++;
    if (m === 0 || m === 8) continue;
    let sx = 0, sy = 0, sz = 0, c = 0;
    const E = (a, b, ax, ay, az, bx, by, bz) => { if ((f[a] < 0) === (f[b] < 0)) return; const t = f[a] / (f[a] - f[b]); sx += ax + (bx - ax) * t; sy += ay + (by - ay) * t; sz += az + (bz - az) * t; c++; };
    E(0, 1, 0, 0, 0, 1, 0, 0); E(2, 3, 0, 1, 0, 1, 1, 0); E(4, 5, 0, 0, 1, 1, 0, 1); E(6, 7, 0, 1, 1, 1, 1, 1);
    E(0, 2, 0, 0, 0, 0, 1, 0); E(1, 3, 1, 0, 0, 1, 1, 0); E(4, 6, 0, 0, 1, 0, 1, 1); E(5, 7, 1, 0, 1, 1, 1, 1);
    E(0, 4, 0, 0, 0, 0, 0, 1); E(1, 5, 1, 0, 0, 1, 0, 1); E(2, 6, 0, 1, 0, 0, 1, 1); E(3, 7, 1, 1, 0, 1, 1, 1);
    vid[id(i, j, k)] = pos.length / 3;
    pos.push(min[0] + (i + sx / c) * S, min[1] + (j + sy / c) * S, min[2] + (k + sz / c) * S);
  }
  const quad = (a, b, c, e, flip) => { if (a < 0 || b < 0 || c < 0 || e < 0) return; flip ? idx.push(a, c, b, b, c, e) : idx.push(a, b, c, b, e, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const f = F[id(i, j, k)] < 0;
    if (f !== F[id(i + 1, j, k)] < 0) quad(vid[id(i, j - 1, k - 1)], vid[id(i, j, k - 1)], vid[id(i, j - 1, k)], vid[id(i, j, k)], !f);
    if (f !== F[id(i, j + 1, k)] < 0) quad(vid[id(i - 1, j, k - 1)], vid[id(i - 1, j, k)], vid[id(i, j, k - 1)], vid[id(i, j, k)], !f);
    if (f !== F[id(i, j, k + 1)] < 0) quad(vid[id(i - 1, j - 1, k)], vid[id(i, j - 1, k)], vid[id(i - 1, j, k)], vid[id(i, j, k)], !f);
  }
  const N = pos.length / 3, nor = new Float32Array(N * 3), col = new Float32Array(N * 3), e = S * 0.35;
  const P = new Float32Array(pos);
  for (let i = 0; i < N; i++) {
    let x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], gx, gy, gz;
    for (let it = 0; it < 2; it++) {
      gx = d(x + e, y, z) - d(x - e, y, z); gy = d(x, y + e, z) - d(x, y - e, z); gz = d(x, y, z + e) - d(x, y, z - e);
      const g = len(gx, gy, gz) || 1; gx /= g; gy /= g; gz /= g;
      if (it === 0) { const v = clamp(d(x, y, z), -S, S) * 0.8; x -= gx * v; y -= gy * v; z -= gz * v; }
    }
    P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; nor.set([gx, gy, gz], i * 3);
    let o = 0; if (ao) for (let q = 1; q <= 4; q++) { const h = (aoLen * q) / 4; o += Math.max(0, h - d(x + gx * h, y + gy * h, z + gz * h)) / h / 4; }
    const a = 1 - ao * clamp(o * 1.4), c = color(x, y, z);
    col.set([c[0] * a, c[1] * mix(a, 1, 0.0), c[2] * a], i * 3);
  }
  return { position: P, normal: nor, color: col, index: N > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), evals };
}
