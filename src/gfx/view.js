// 立体の画面。心臓部の state を受け取って描く（決まりは持たない）。カメラ・具・客・下の串の見本・打つ演出
import { T, clay, outline, eyes, envMap } from './kit.js';
import { load, got, setQuality } from './assets.js';
import { buildStall, buildBroth } from './stall.js';
import { glyphW } from './glyphs.js';
import { EYE, R_POT, SOAK } from '../core/data.js';
import { azel, dirOf, seatAz, SEATS } from '../core/game.js';

const V3 = T.Vector3, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const ez = { out: (t) => 1 - (1 - t) ** 3, inout: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2), back: (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, lin: (t) => t };
const RING = 12.6;

export class View {
  constructor(canvas) {
    this.canvas = canvas;
    const R = (this.R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }));
    R.toneMapping = T.NeutralToneMapping; R.autoClear = false; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
    const S = (this.S = new T.Scene());
    this.env = envMap(R); S.environment = this.env; S.environmentIntensity = 0.62; S.fog = new T.Fog('#2c3468', 45, 185);
    this.cam = new T.PerspectiveCamera(44, 1, 0.5, 420); S.add(this.cam);
    S.add(new T.HemisphereLight('#b9c4ff', '#ffb870', 0.72));
    const key = (this.key = new T.DirectionalLight('#ffe6bd', 2.1)); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 40 }); key.shadow.radius = 5; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.05; key.shadow.intensity = 0.55; S.add(key, key.target);
    const pl = (this.pl = new T.PointLight('#ffa850', 260, 70, 1.55)); pl.position.set(0, -1, 0); S.add(pl);
    this.stall = buildStall(S); this.broth = buildBroth(R_POT); S.add(this.broth);
    this.pot = new T.Group(); S.add(this.pot);
    this.items = new Map(); this.guests = [null, null, null]; this.leaving = [];
    this.u = dirOf(0.3, 0.18); this.dist = EYE; this.look = new V3(); this.shake = 0; this.hit = 0; this.time = 0; this.tweens = []; this.speed = 1; this.lift = 0;
    this.S2 = new T.Scene(); this.S2.environment = this.env; this.S2.environmentIntensity = 0.85; const k2 = new T.DirectionalLight('#fff0d8', 2.2); k2.position.set(-3, 6, 8); this.S2.add(k2, new T.HemisphereLight('#cfd6ff', '#ffc890', 0.9)); this.cam2 = new T.OrthographicCamera(0, 1, 1, 0, -500, 500); this.strip = new T.Group(); this.S2.add(this.strip);
    this.shade = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, vertexShader: 'varying float y;void main(){y=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float y;void main(){gl_FragColor=vec4(.035,.05,.17,.80*smoothstep(1.,.42,y));}' })); this.shade.renderOrder = -9; this.shade.position.z = -300; this.shade.visible = false; this.S3 = new T.Scene(); this.S3.add(this.shade);
    this.stickM = new T.MeshStandardMaterial({ color: '#e8c98a', roughness: 0.6 }); this.stickG = new T.CylinderGeometry(1, 1, 1, 14); this.tipG = new T.ConeGeometry(1, 1, 14);
    this.num = new T.Group(); this.num.position.set(0, 0, -12); this.cam.add(this.num);
    this.ring = new T.Mesh(new T.TorusGeometry(0.98, 0.035, 10, 48), new T.MeshBasicMaterial({ color: '#ffdf6a', transparent: true, depthTest: false, toneMapped: false })); this.ring.renderOrder = 9; this.ring.visible = false; S.add(this.ring);
    this.ghost = null; this.low = false; this.resize();
  }
  resize() {
    const w = innerWidth, h = innerHeight; this.w = w; this.h = h; this.ratio = Math.min(this.low ? 0.75 : 2, devicePixelRatio || 1);
    this.R.setPixelRatio(this.ratio); this.R.setSize(w, h, false);
    const asp = w / h, need = 0.262; // だしの玉が横幅にも収まる広さ
    this.cam.aspect = asp; this.cam.fov = Math.max(44, 2 * Math.atan(need / asp) * 180 / Math.PI); this.cam.updateProjectionMatrix();
    this.tan = Math.tan(this.cam.fov * Math.PI / 360);
    this.cam2.right = w; this.cam2.top = h; this.cam2.updateProjectionMatrix(); this.stall.size(h * this.ratio);
  }
  setLow(v) { if (this.low === v) return; this.low = v; this.R.shadowMap.enabled = !v; this.key.castShadow = !v; this.S.traverse((o) => { if (o.material?.needsUpdate !== undefined) o.material.needsUpdate = true; }); this.resize(); }
  // ---- 動き（世界の時間で進める） ----
  tw(dur, fn, e = ez.inout) { return new Promise((res) => this.tweens.push({ t: 0, dur, fn, e, res })); }
  wait(d) { return this.tw(d, () => {}); }
  // ---- 具 ----
  food(k, { fog = 1, low = this.low } = {}) { const a = got('food', k); const m = new T.Mesh(a.geo, clay({ fog, low, rough: k === 'konbu' || k === 'egg' ? 0.42 : 0.6 })); return m; }
  sync(s, { instant = false, enter = [] } = {}) {
    const live = new Set();
    s.pot.forEach((p) => {
      live.add(p.id);
      let it = this.items.get(p.id);
      if (!it) {
        const m = this.food(p.k); m.castShadow = m.receiveShadow = !this.low; const o = new T.Mesh(m.geometry, outline()); o.visible = false; m.add(o);
        it = { m, o, k: p.k, pos: new V3(p.x, p.y, p.z), sc: instant ? 1 : 0, phase: p.id * 1.7, r: got('food', p.k).geo.boundingSphere.radius };
        m.position.copy(it.pos);
        if (!instant) { const up = ['snow', 'karashi', 'ice'].includes(p.k); m.position.multiplyScalar(up ? 1 : 1.18); if (up) m.position.y += 6; }
        if (p.k === 'chikuwa') m.quaternion.setFromUnitVectors(new V3(0, 1, 0), new V3(...p.ax)); else if (p.k === 'karashi') m.rotation.set(0.35, 0, 0); else m.rotation.set(Math.sin(p.id * 2.1) * 0.9 + 0.35, p.id * 1.3, Math.cos(p.id * 1.7) * 0.6);
        this.pot.add(m); this.items.set(p.id, it);
      }
      it.pos.set(p.x, p.y, p.z); it.p = p; if (instant) m0(it);
      const soak = p.k === 'daikon' ? clamp(p.age / (SOAK.length - 1)) : p.k === 'egg' ? (p.age >= 6 ? 0.85 : p.age * 0.06) : p.k === 'ganmo' ? clamp(Math.log10(1 + (p.sip ?? 0)) / 4) * 0.7 : 0;
      it.soak = soak; it.big = p.k === 'potato' ? Math.max(0.62, 1.08 - 0.075 * p.age) : p.k === 'ganmo' ? 1 + clamp(Math.log10(1 + (p.sip ?? 0)) / 4) * 0.28 : p.k === 'ice' ? 1.02 - 0.07 * p.age : (p.k === 'snow' || p.k === 'karashi') ? 1.05 - 0.14 * p.age : 1;
    });
    function m0(it) { it.m.position.copy(it.pos); }
    for (const [id, it] of this.items) if (!live.has(id)) { this.items.delete(id); if (instant) this.drop(it); else { it.gone = 1; this.leaving.push(it); } }
  }
  drop(it) { it.m.parent?.remove(it.m); it.m.material.dispose(); it.o?.material.dispose(); }
  clearPot() { for (const it of [...this.items.values(), ...this.leaving]) it.guest ? this.S.remove(it.guest.G) : this.drop(it); this.items.clear(); this.leaving = []; }
  // 刺さる具の印。aim は心臓部の aim() の結果
  mark(aim, markId, locked) {
    const on = new Map(aim?.seq.map((h, i) => [h.id, h]) ?? []);
    for (const [id, it] of this.items) { const h = on.get(id); it.on = !!h; it.dimTo = aim && !h ? 0.62 : 0; it.o.visible = !!h; if (h) it.o.material.color.set(id === markId ? '#ffc21a' : h.grabbed ? '#ff8fa8' : '#fffbe8'); }
    this.markId = aim ? markId : null; this.locked = locked;
  }
  // ---- 客 ----
  setGuest(i, g, { instant = false } = {}) {
    const old = this.guests[i];
    if (old && g && old.n === g.n) { old.g = g; return; }
    if (old) { old.bye = 1; this.leaving.push({ guest: old }); }
    this.guests[i] = null;
    if (!g) return;
    const a = got('yokai', g.id); const G = new T.Group(), B = new T.Group(); G.add(B);
    const m = new T.Mesh(a.geo, clay({ glow: a.glow, low: this.low })); B.add(m, eyes(a.eyes)); const hgt = a.box[1][1], base = g.id === 'rokuro' ? 1.62 : a.big ? 2.25 : 2.1;
    if (a.flip) { B.rotation.z = Math.PI; B.position.y = hgt * 0.96; }
    if (a.glow > 0.3) { const h = new T.Sprite(new T.SpriteMaterial({ map: this.stall.dot, color: '#ff9a4a', transparent: true, opacity: 0.4, depthWrite: false, blending: T.AdditiveBlending })); h.scale.setScalar(5); h.position.y = 1.4; G.add(h); }
    this.S.add(G); this.guests[i] = { g, n: g.n, id: g.id, G, B, m, hgt, base, eye: (a.flip ? hgt * 0.96 - a.eyes[0][1] : a.eyes[0][1]) * base, wide: a.box[1][0] * base, sc: instant ? 1 : 0, hop: 0, eat: 0, az: seatAz(i), seat: i, big: !!a.big, pupils: B.getObjectsByProperty('name', 'pupil') };
  }
  // ---- 目と世界 ----
  camUpdate() {
    const c = this.cam, d = this.dist;
    if (this.free) { c.position.copy(this.free.pos); c.up.set(0, 1, 0); c.lookAt(this.free.at); } else { c.position.set(this.u[0] * d, this.u[1] * d, this.u[2] * d); c.lookAt(this.look); }
    if (this.shake > 0) { c.position.x += Math.sin(this.time * 71) * this.shake; c.position.y += Math.sin(this.time * 87) * this.shake; }
    c.updateMatrixWorld(); this.stall.near(c.position.x, c.position.z, c.position.y);
    const r = new V3(1, 0, 0).applyQuaternion(c.quaternion), up = new V3(0, 1, 0).applyQuaternion(c.quaternion), b = new V3(0, 0, 1).applyQuaternion(c.quaternion);
    this.key.position.set(0, 0, 0).addScaledVector(r, -5).addScaledVector(up, 10).addScaledVector(b, 9);
  }
  project(v) { const p = (v.isVector3 ? v.clone() : new V3(...v)).project(this.cam); return { x: (p.x + 1) / 2 * this.w, y: (1 - p.y) / 2 * this.h, z: p.z }; }
  rayAt(x, y) { const o = this.cam.position.clone(), d = new V3(x / this.w * 2 - 1, 1 - y / this.h * 2, 0.5).unproject(this.cam).sub(o).normalize(); return { o, d }; }
  pick(x, y) { const { o, d } = this.rayAt(x, y); let best = null; for (const [id, it] of this.items) { const w = it.m.position.clone().sub(o), t = w.dot(d), q = Math.sqrt(Math.max(0, w.lengthSq() - t * t)); if (q < 0.78 && (!best || t < best.t)) best = { id, t }; } return best?.id ?? null; }
  onPlane(x, y) { const { o, d } = this.rayAt(x, y), n = new V3(...this.u), t = -o.dot(n) / d.dot(n); const p = o.addScaledVector(d, t); return [p.x, p.y, p.z]; }
  hold(k) { if (this.ghost) { this.S.remove(this.ghost); this.ghost = null; } if (k) { const g = this.food(k, { fog: 0 }); g.material.transparent = true; g.material.opacity = 0.8; if (k === 'chikuwa') g.quaternion.setFromUnitVectors(new V3(0, 1, 0), new V3(...this.u)); else g.rotation.set(0.4, 0.4, 0); g.visible = false; this.ghost = g; this.S.add(g); } }
  // ---- 下の串の見本 ----
  band(h) { this.shade.visible = h > 0; if (h) { this.shade.scale.set(this.w, h, 1); this.shade.position.set(this.w / 2, h / 2, -300); } } // 下の、串を置く暗い帯
  setStrip(list, { x0, x1, y, size }) {
    this.strip.clear();
    if (!list.length) return [];
    const n = list.length, gap = Math.min(size * 1.2, (x1 - x0) / n), W = gap * n, xs = []; x0 = Math.min(x1 - W, Math.max(x0, this.w / 2 - W / 2)); // 真ん中に寄せる
    const mk = (g, x, len, r) => { const m = new T.Mesh(g, this.stickM); m.rotation.z = -Math.PI / 2; m.scale.set(r, len, r); m.position.set(x, y, 0); this.strip.add(m); };
    mk(this.stickG, x0 + W / 2 - 4, W + size * 0.7, 2.6); mk(this.tipG, x0 + W + size * 0.33, 16, 2.6);
    list.forEach((h, i) => { const x = x0 + gap * (i + 0.5); xs.push(x); const m = this.food(h.k, { fog: 0 }); const k = Math.min(size, gap * 1.12) / 1.75; m.scale.setScalar(k * (h.big ?? 1)); m.position.set(x, y, 0); if (h.k === 'chikuwa' && h.hole) m.rotation.set(0, 0.25, Math.PI / 2 - 0.12); else if (h.k === 'naruto' || h.k === 'daikon') m.rotation.set(1.05, 0.2, 0.1); else if (h.k === 'konnyaku' || h.k === 'hanpen') m.rotation.set(0.15, 0.45, 0); else m.rotation.set(0.3, 0.3, 0); m.material.userData.U.uSoak.value = h.soak ?? 0; this.strip.add(m); });
    return xs;
  }
  // ---- 立体の数字（目の前に浮かぶ） ----
  number(str, { size = 1, y = 0, color = '#fff3d6', glow = 0.12 } = {}) {
    const key = str + color; if (this.num.key !== key) { this.num.key = key; this.num.clear(); let x = 0; const ms = []; for (const ch of str) { const a = got('glyph', ch); if (!a) continue; const m = new T.Mesh(a.geo, this.numM(color, glow)); m.position.x = x; x += glyphW(ch); ms.push(m); this.num.add(m); } for (const m of ms) m.position.x -= x / 2 - 0.04; this.num.wid = x; }
    const fit = Math.min(size, (this.tan * this.cam.aspect * 12 * 1.7) / Math.max(1, this.num.wid)); this.num.scale.setScalar(fit); this.num.position.y = y * this.tan * 12 - fit * 0.5; this.num.visible = true;
  }
  numM(c, g) { this.nm ??= {}; return (this.nm[c] ??= new T.MeshPhysicalMaterial({ color: c, emissive: c, emissiveIntensity: g, roughness: 0.35, clearcoat: 0.6, depthTest: true })); }
  // ---- 打つ演出。cb：note(i,step) 音と数、done など ----
  async fire(aim, ev, cb) {
    const d = new V3(...aim.line.d), o = new V3(...aim.line.o); const n = new V3().crossVectors(d, new V3(0, 1, 0)).normalize(); if (!isFinite(n.x) || n.lengthSq() < 0.5) n.set(1, 0, 0);
    this.mark(null); const seq = aim.seq.map((h) => ({ h, it: this.items.get(h.id) })).filter((x) => x.it);
    for (const { it } of seq) { it.fly = true; it.dimTo = 0; }
    for (const it of this.items.values()) if (!it.fly) { it.dimTo = 0.3; it.quiet = 1; }
    // 並べ直した位置（間を最低 1.2 あける）
    let last = -1e9; const at = seq.map(({ h }) => { const t = Math.max(h.t, last + 1.22); last = t; return t; }); const mid = (at[0] + at.at(-1)) / 2, shift = (seq.reduce((a, { h }) => a + h.t, 0) / seq.length) - mid; for (let i = 0; i < at.length; i++) at[i] += shift;
    // いつも左が手前・右が奥（下の串の見本と同じ向き）
    const out = { k: 0 }, P = (t) => o.clone().addScaledVector(d, t).addScaledVector(n, 4.4 * out.k); const center = P((at[0] + at.at(-1)) / 2).multiplyScalar(0.55).addScaledVector(d, 2.6);
    const from = this.cam.position.clone(), D = clamp(22 / Math.min(1, this.cam.aspect * 0.8), 22, 40), to = center.clone().addScaledVector(n, D).add(new V3(0, 3.2, 0)), a0 = this.look.clone();
    const sF = from.clone().normalize(), sT = to.clone().normalize(), lF = from.length(), lT = to.length(), ang = sF.angleTo(sT), axis = new V3().crossVectors(sF, sT).normalize(); this.free = { pos: from.clone(), at: a0.clone() };
    const stick = new T.Group(), sk = new T.Mesh(this.stickG, this.stickM), tip = new T.Mesh(this.tipG, this.stickM); const L = Math.max(9, at.at(-1) - at[0] + 5.5); sk.scale.set(0.085, L, 0.085); tip.scale.set(0.085, 0.5, 0.085); tip.position.y = L / 2 + 0.25; stick.add(sk, tip); stick.quaternion.setFromUnitVectors(new V3(0, 1, 0), d); this.S.add(stick);
    const setTip = (t) => { stick.position.copy(P(t - L / 2)); }; setTip(at[0] - 15);
    await this.tw(0.5, (k) => { this.free.pos.copy(sF).applyAxisAngle(axis, ang * k).multiplyScalar(lerp(lF, lT, k)); this.free.at.lerpVectors(a0, center, k); out.k = k; seq.forEach(({ it }, i) => it.m.position.lerpVectors(it.p0 ??= it.m.position.clone(), P(at[i]), k)); setTip(at[0] - 15 + 8 * k); }, ez.inout);
    let tipAt = at[0] - 7;
    for (let i = 0; i < seq.length; i++) {
      const { h, it } = seq[i]; const T1 = at[i] + 0.6, dur = Math.max(0.075, (i ? 0.17 : 0.2) * 0.93 ** i), t0 = tipAt, p0 = it.m.position.clone(), p1 = P(at[i]), q0 = it.m.quaternion.clone(), qT = h.hole ? new T.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d) : q0;
      await this.tw(dur, (k) => { setTip(lerp(t0, T1, k)); it.m.position.lerpVectors(p0, p1, clamp(k * 1.25)); it.m.quaternion.slerpQuaternions(q0, qT, k); }, ez.lin);
      tipAt = T1; it.flash = 1; it.pop = 1; this.hit = Math.min(1, this.hit + 0.5); cb.note(i, aim.steps[i], this.project(p1)); it.away = { t: at[i] };
    }
    const end = at.at(-1) + 1.6, t1 = tipAt; await this.tw(0.12, (k) => setTip(lerp(t1, end, k)), ez.out);
    await cb.sum(this);
    // 客へ飛ぶ
    const gu = this.guests[aim.seat]; const carry = new T.Group(); this.S.add(carry); const hub = P((at[0] + at.at(-1)) / 2); carry.position.copy(hub); carry.attach(stick); for (const { it } of seq) carry.attach(it.m);
    if (gu) {
      const mouth = this.mouth(gu); const mv = mouth.clone().sub(hub); const f0 = this.free.at.clone(), p0 = this.free.pos.clone();
      await this.tw(0.42, (k) => { carry.position.copy(hub).addScaledVector(mv, k); carry.position.y += Math.sin(Math.PI * k) * 2.2; carry.scale.setScalar(1 - 0.72 * k * k); this.free.at.lerpVectors(f0, mouth, k * 0.45); this.free.pos.lerpVectors(p0, p0.clone().addScaledVector(d, 3.5), k); }, ez.inout);
      gu.eat = 1; cb.eat(this.project(mouth)); if (ev.fed?.full) gu.hop = 1;
    }
    for (const { h, it } of seq) { this.items.delete(h.id); this.drop(it); } this.S.remove(carry); this.S.remove(stick); sk.geometry = null;
    await this.wait(gu ? 0.42 : 0.1);
  }
  mouth(gu) { return gu.G.position.clone().add(new V3(0, gu.hgt * gu.base * (gu.big ? 0.47 : 0.55), 0)).multiplyScalar(0.96); }
  async back() { // いつもの目へ戻る
    if (!this.free) return; const p0 = this.free.pos.clone(), a0 = this.free.at.clone(), t = new V3(...this.u).multiplyScalar(this.dist); const s0 = p0.clone().normalize(), s1 = t.clone().normalize(), ang = s0.angleTo(s1), ax = new V3().crossVectors(s0, s1).normalize(), l0 = p0.length();
    await this.tw(0.5, (k) => { this.free.pos.copy(s0).applyAxisAngle(ax, ang * k).multiplyScalar(lerp(l0, this.dist, k)); this.free.at.lerpVectors(a0, this.look, k); }, ez.inout); this.free = null;
  }
  // ---- 毎フレーム ----
  frame(dt) {
    dt = Math.min(0.1, dt) * this.speed; this.time += dt; const t = this.time;
    for (const w of [...this.tweens]) { w.t += dt; const k = clamp(w.t / w.dur); w.fn(w.e(k)); if (k >= 1) { this.tweens.splice(this.tweens.indexOf(w), 1); w.res(); } }
    this.hit = Math.max(0, this.hit - dt * 2); this.shake = Math.max(0, this.shake - dt * 0.9);
    this.stall.tick(t); this.broth.userData.tick(t, this.hit); this.camUpdate();
    const f = 1 - Math.exp(-dt * 7), all = [...this.items.values()];
    for (const it of all) {
      const m = it.m, U = m.material.userData.U; it.sc = lerp(it.sc, 1, f); it.pop = Math.max(0, (it.pop ?? 0) - dt * 3.2); it.flash = Math.max(0, (it.flash ?? 0) - dt * 4);
      if (!it.fly) { m.position.lerp(it.pos, 1 - Math.exp(-dt * 4.5)); if (it.k !== 'chikuwa') m.rotateY(dt * 0.12 * (it.phase % 2 < 1 ? 1 : -1)); }
      it.q = lerp(it.q ?? 1, it.quiet && this.free ? 0.55 : 1, 1 - Math.exp(-dt * 8)); if (!this.free) it.quiet = 0;
      m.scale.setScalar(Math.max(0.001, it.sc * it.q * (it.big ?? 1) * (1 + 0.32 * Math.sin(Math.PI * it.pop) + (it.on ? 0.045 : 0)))); U.uDim.value = lerp(U.uDim.value, it.dimTo ?? 0, 1 - Math.exp(-dt * 12)); U.uSoak.value = lerp(U.uSoak.value, it.soak ?? 0, f); U.uFlash.value = it.flash * 0.45; U.uFog.value = it.fly ? 0 : 1;
    }
    this.leaving = this.leaving.filter((it) => {
      if (it.guest) { const g = it.guest; g.bye -= dt * 1.5; g.sc = Math.max(0, g.bye); this.pose(g, dt); if (g.bye <= 0) { this.S.remove(g.G); return false; } return true; }
      it.gone -= dt * 3; it.m.scale.setScalar(Math.max(0.001, it.gone * (it.big ?? 1))); if (it.gone <= 0) { this.drop(it); return false; } return true;
    });
    for (const g of this.guests) if (g) { g.sc = Math.min(1, g.sc + dt * 1.6); this.pose(g, dt); }
    const mk = this.markId != null ? this.items.get(this.markId) : null; this.ring.visible = !!mk && !this.free; if (mk) { this.ring.position.copy(mk.m.position); this.ring.quaternion.copy(this.cam.quaternion); this.ring.scale.setScalar((this.locked ? 1.02 : 0.96) + 0.05 * Math.sin(t * 6)); this.ring.material.opacity = this.locked ? 1 : 0.55; }
    if (this.num.visible) { this.num.rotation.y = Math.sin(t * 2) * 0.08; }
    const R = this.R; R.setViewport(0, 0, this.w, this.h); R.clear(); R.render(this.S, this.cam); if ((this.strip.children.length || this.shade.visible) && !this.free) { R.clearDepth(); R.render(this.S3, this.cam2); R.render(this.S2, this.cam2); }
  }
  pose(g, dt) { // 客は玉の上からのぞく高さに浮く。目の近くに来たら隠れる。大物は1人なので、いつも玉の向こうへ回ってくる
    const c = this.cam.position; if (g.big && !this.free && !g.bye) { const want = Math.atan2(-c.x, -c.z); if (g.sc < 0.05) g.az = want; const df = ((want - g.az + Math.PI * 3) % (Math.PI * 2)) - Math.PI; g.az += df * (1 - Math.exp(-dt * 5)); }
    const L = Math.hypot(c.x, c.z) || 1, dir = [Math.sin(g.az), Math.cos(g.az)], front = (dir[0] * c.x + dir[1] * c.z) / L, { el } = azel([c.x / c.length(), c.y / c.length(), c.z / c.length()]);
    const rad = g.big ? 14.2 : RING, D = c.length(), H = g.hgt * g.base, k = this.tan * (g.big ? 0.72 : 0.7), ce = Math.cos(el), se = Math.sin(el), back = -front * rad; let y = (k * (D + back * ce) - back * se) / (ce + k * se) - g.eye; if (this.free) y = lerp(g.y ?? y, -1.5 - H * 0.28, 1 - Math.exp(-dt * 6)); y = clamp(y, -9, 30); g.y = this.free ? y : lerp(g.y ?? y, y, 1 - Math.exp(-dt * 9));
    const vis = this.free ? 1 : clamp((0.18 - front) / 0.14); g.vis = vis; const t = this.time + g.seat * 2.1; g.hop = Math.max(0, g.hop - dt * 0.9); g.eat = Math.max(0, g.eat - dt * 2.4); const hop = Math.abs(Math.sin(g.hop * Math.PI * 3)) * 1.6 * g.hop, sq = 1 + 0.16 * Math.sin(g.eat * Math.PI * 4) * g.eat;
    g.G.position.set(dir[0] * rad, g.y + Math.sin(t * 1.4) * 0.22 + hop, dir[1] * rad); const s = Math.max(0.001, g.base * vis * ez.back(clamp(g.sc))); g.G.scale.set(s * (2 - sq), s * sq, s * (2 - sq));
    const face = Math.atan2(c.x - g.G.position.x, c.z - g.G.position.z), home = g.az + Math.PI; let df = ((face - home + Math.PI * 3) % (Math.PI * 2)) - Math.PI; g.G.rotation.set(0, home + clamp(df, -1.1, 1.1) * (this.free ? 0.35 : 0.85) + Math.sin(t * 0.8) * 0.05, Math.sin(t * 1.1) * 0.03); if (!this.free) g.G.rotation.x = -clamp(el, -0.3, 0.95) * 0.75; // 見下ろされたら、顔を上げる
    g.G.rotation.order = 'YXZ'; g.G.visible = s > 0.01;
  }
  headOf(i) { const g = this.guests[i]; if (!g || g.vis < 0.5) return null; const p = g.G.position.clone().add(new V3(0, g.eye, 0)), a = this.project(p), b = this.project(p.add(new V3(1, 0, 0).applyQuaternion(this.cam.quaternion).multiplyScalar(g.wide))); return { x: a.x, y: a.y, side: b.x, ball: this.h / 2 * (1 - R_POT / (this.tan * Math.sqrt(this.dist ** 2 - R_POT ** 2))) }; }
}
// 顔や具の小さな写真（小皿・用語集に使う）
export async function thumbs(list, size = 144) {
  const c = document.createElement('canvas'); c.width = c.height = size; const R = new T.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true }); R.toneMapping = T.NeutralToneMapping; const env = envMap(R), out = {};
  for (const [kind, name, o = {}] of list) {
    const a = await load(kind, name); const S = new T.Scene(); S.environment = env; S.environmentIntensity = 0.95; const k = new T.DirectionalLight('#fff0d8', 2.4); k.position.set(-3, 6, 8); S.add(k, new T.HemisphereLight('#dfe4ff', '#ffc890', 1)); const g = new T.Group(), m = new T.Mesh(a.geo, clay({ glow: a.glow ?? 0 })); m.material.userData.U.uSoak.value = o.soak ?? 0; g.add(m); if (a.eyes) g.add(eyes(a.eyes)); S.add(g); a.geo.computeBoundingBox(); const b = a.geo.boundingBox, cy = (b.min.y + b.max.y) / 2, H = b.max.y - b.min.y, W = b.max.x - b.min.x;
    const cam = new T.PerspectiveCamera(22, 1, 0.1, 100);
    if (kind === 'yokai') { const ey = a.eyes[0][1], r = Math.min(H * 0.5, Math.max(1.15, W * 0.42)); if (a.flip) { g.rotation.z = Math.PI; cam.position.set(0, -ey + 0.1, r * 5.6); cam.lookAt(0, -ey + 0.1, 0); } else { cam.position.set(0, ey + 0.15, r * 5.6 + b.max.z * 0.4); cam.lookAt(0, ey - r * 0.12, 0); } } else { g.rotation.set(name === 'naruto' || name === 'daikon' ? 0.95 : 0.4, 0.45, name === 'chikuwa' ? -0.75 : 0); cam.position.set(0, cy, Math.max(W, H) * 3.35); cam.lookAt(0, cy, 0); }
    R.setClearColor(0, 0); R.clear(); R.render(S, cam); out[o.key ?? name] = c.toDataURL('image/png'); m.material.dispose();
  }
  R.dispose(); R.forceContextLoss?.(); return out;
}
export { load, got, setQuality, SEATS };
