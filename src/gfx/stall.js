// 景色：雪の夜の丸い屋台。どの向きから見ても絵になるように、ぐるりと置く
import { T } from './kit.js';
import { noise } from './sdf.js';
const rnd = (() => { let s = 77; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const std = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: 0.85, ...o });
const FLOOR = -8.2;
function planks() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const g = c.getContext('2d');
  for (let i = 0; i < 32; i++) { const h = 24 + rnd() * 8, l = 42 + rnd() * 12; g.fillStyle = `hsl(${h} 52% ${l}%)`; g.fillRect(i * 32, 0, 32, 128); g.strokeStyle = 'rgba(70,30,10,.25)'; g.lineWidth = 1; for (let k = 0; k < 5; k++) { g.beginPath(); const x = i * 32 + 4 + rnd() * 24; g.moveTo(x, 0); g.bezierCurveTo(x + 4, 40, x - 4, 80, x + 2, 128); g.stroke(); } g.fillStyle = 'rgba(60,25,8,.7)'; g.fillRect(i * 32, 0, 1.5, 128); }
  const t = new T.CanvasTexture(c); t.wrapS = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.repeat.x = 2; return t;
}
function lantern(ch) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#e23a2e'); gr.addColorStop(0.5, '#ff6a45'); gr.addColorStop(1, '#d6322a'); g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  g.strokeStyle = 'rgba(120,10,10,.35)'; for (let y = 8; y < 256; y += 20) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  g.fillStyle = '#fff2d8'; g.font = '900 150px "BIZ UDPGothic","Yu Gothic",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const x of [128, 384]) g.fillText(ch, x, 134);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; return t;
}
function softDot() { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); }

export function buildStall(S) {
  const G = new T.Group(); S.add(G); const dot = softDot(); const tick = [];
  // 空と星と山
  const sky = new T.Mesh(new T.SphereGeometry(190, 48, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p;float h(vec2 a){return fract(sin(dot(a,vec2(127.1,311.7)))*43758.5);}void main(){float y=p.y;vec3 c=mix(vec3(.17,.20,.44),vec3(.035,.045,.16),smoothstep(-.05,.62,y));c=mix(c,vec3(.42,.27,.42),smoothstep(.20,-.08,y)*.55);vec2 q=vec2(atan(p.x,p.z)*60.,y*62.);vec2 i=floor(q),f=fract(q)-.5;float r=h(i);if(r>.955&&y>.06){float d=length(f-vec2(h(i+3.)-.5,h(i+7.)-.5)*.6);c+=vec3(.9,.93,1.)*smoothstep(.13,.0,d)*(.35+.65*h(i+9.));}vec3 m=normalize(vec3(.55,.42,-.72));float d=distance(p,m);c+=vec3(1.,.95,.8)*smoothstep(.066,.060,d)+vec3(.5,.5,.7)*smoothstep(.42,.05,d)*.28;gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` }));
  sky.frustumCulled = false; sky.renderOrder = -20; G.add(sky);
  for (const [R, hh, col, sd] of [[165, 34, '#2b3166', 3], [128, 20, '#3b437f', 9]]) {
    const n = 180, pos = [], idx = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, q = i % n; const h = hh * (0.35 + 0.95 * noise(q * 0.13 + sd, sd, 1) * noise(q * 0.05 + 4, sd, 5) * 1.7); pos.push(Math.sin(a) * R, FLOOR - 4, Math.cos(a) * R, Math.sin(a) * R, FLOOR + h, Math.cos(a) * R); if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); G.add(new T.Mesh(g, new T.MeshBasicMaterial({ color: col, side: T.DoubleSide, fog: false })));
  }
  // 雪の地面
  const gg = new T.CircleGeometry(150, 96, 0, Math.PI * 2); const fg = new T.PlaneGeometry(260, 260, 110, 110); gg.dispose(); fg.rotateX(-Math.PI / 2);
  const p = fg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z); p.setY(i, r < 18 ? 0 : (noise(x * 0.07 + 40, 2, z * 0.07 + 40) - 0.4) * 5 * Math.min(1, (r - 18) / 22) + noise(x * 0.3 + 90, 5, z * 0.3 + 90) * 0.5); } fg.computeVertexNormals();
  const floor = new T.Mesh(fg, std('#dfe8ff', { roughness: 0.95 })); floor.position.y = FLOOR; G.add(floor);
  // 丸いカウンター（上の板・ふち・紺の布）
  const wood = std('#ffffff', { map: planks(), roughness: 0.55 });
  const V = (a) => a.map(([x, y]) => new T.Vector2(x, y));
  const top = new T.Mesh(new T.LatheGeometry(V([[9.0, -5.95], [9.0, -5.5], [9.15, -5.35], [12.0, -5.35], [12.15, -5.5], [12.15, -5.95]]), 128), wood); G.add(top);
  const cloth = new T.LatheGeometry(V([[11.6, -5.9], [11.75, -6.8], [11.95, FLOOR + 0.1]]), 192); const cp = cloth.attributes.position; for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), z = cp.getZ(i), a = Math.atan2(z, x), k = 1 + 0.012 * Math.cos(a * 40) * (cp.getY(i) < -6 ? 1 : 0.2); cp.setX(i, x * k); cp.setZ(i, z * k); } cloth.computeVertexNormals(); G.add(new T.Mesh(cloth, std('#2b4a9c', { side: T.DoubleSide })));
  const inner = new T.Mesh(new T.CylinderGeometry(9.2, 9.2, 2.6, 96, 1, true), std('#7a4a2a', { side: T.DoubleSide })); inner.position.y = -7.1; G.add(inner);
  // 皿・湯のみ・徳利をカウンターに
  const dish = new T.LatheGeometry(V([[0, 0], [0.55, 0], [0.8, 0.12], [0.86, 0.2], [0.76, 0.17], [0.5, 0.06], [0, 0.05]]), 32), cup = new T.LatheGeometry(V([[0, 0], [0.3, 0], [0.36, 0.7], [0.3, 0.7], [0.26, 0.1], [0, 0.1]]), 24), bottle = new T.LatheGeometry(V([[0, 0], [0.34, 0], [0.42, 0.4], [0.36, 0.85], [0.15, 1.15], [0.22, 1.4], [0.16, 1.38], [0, 1.0]]), 24);
  const wm = std('#ffffff', { roughness: 0.3 }), gm = std('#6fae9a', { roughness: 0.35 }), bm = std('#e9dcc4', { roughness: 0.4 });
  const props = []; for (let i = 0; i < 21; i++) { const a = i / 21 * 6.283 + rnd() * 0.12, r = 9.9 + rnd() * 1.2; const m = new T.Mesh([dish, cup, bottle][i % 3], [wm, gm, bm][i % 3]); m.position.set(Math.sin(a) * r, -5.34, Math.cos(a) * r); G.add(m); props.push([m, a]); }
  // 火鉢と炭火
  const hearth = new T.Mesh(new T.LatheGeometry(V([[0, FLOOR], [2.6, FLOOR], [3.5, FLOOR + 1.1], [3.7, FLOOR + 1.9], [3.3, FLOOR + 1.95], [3.0, FLOOR + 1.3], [0, FLOOR + 1.2]]), 64), std('#4a3a55', { roughness: 0.4, metalness: 0.3 })); G.add(hearth);
  const coal = std('#5a2418', { emissive: '#ff6a1a', emissiveIntensity: 1.6 }); for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 2.7; const m = new T.Mesh(new T.IcosahedronGeometry(0.3 + rnd() * 0.28, 0), coal); m.position.set(Math.cos(a) * r, FLOOR + 1.45 + rnd() * 0.2, Math.sin(a) * r); m.rotation.set(rnd() * 6, rnd() * 6, 0); G.add(m); }
  tick.push((t) => { coal.emissiveIntensity = 1.5 + 0.35 * Math.sin(t * 2.3) + 0.2 * Math.sin(t * 5.1); });
  // 提灯の柱
  const lg = new T.LatheGeometry(V([[0, -1.25], [0.55, -1.25], [0.95, -0.8], [1.12, 0], [0.95, 0.8], [0.55, 1.25], [0, 1.25]]), 32); const lm = ['お', 'で', 'ん'].map((c) => { const t = lantern(c); return new T.MeshStandardMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.95, roughness: 0.7 }); });
  const pole = std('#5a3a28'), cap = std('#2a2030'), snow = std('#f2f6ff'), halo = new T.SpriteMaterial({ map: dot, color: '#ff8a4a', transparent: true, opacity: 0.42, depthWrite: false, blending: T.AdditiveBlending });
  const N = 12, lamps = []; for (let i = 0; i < N; i++) { const a = (i + 0.5) / N * Math.PI * 2, x = Math.sin(a) * 19, z = Math.cos(a) * 19; const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = a + Math.PI; const po = new T.Mesh(new T.CylinderGeometry(0.16, 0.2, 15, 10), pole); po.position.y = FLOOR + 7.5; const arm = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 2.6, 8), pole); arm.rotation.x = Math.PI / 2; arm.position.set(0, 5.9, 1.1); const sn = new T.Mesh(new T.SphereGeometry(0.36, 14, 10), snow); sn.scale.y = 0.6; sn.position.y = 6.85; g.add(po, arm, sn); const L = new T.Group(); L.position.set(0, 4.35, 2.1); const b = new T.Mesh(lg, lm[i % 3]); b.rotation.y = -Math.PI / 2; for (const s of [-1, 1]) { const k = new T.Mesh(new T.CylinderGeometry(0.6, 0.6, 0.2, 24), cap); k.position.y = s * 1.28; L.add(k); } const h = new T.Sprite(halo); h.scale.setScalar(6.4); L.add(b, h); g.add(L); G.add(g); lamps.push([L, i, g, a]); }
  // 提灯をつなぐ小さな灯りの線
  const strings = [], bg = new T.SphereGeometry(0.15, 10, 8), bmm = new T.MeshBasicMaterial({ color: '#ffd98a' }), M = new T.Matrix4(); for (let i = 0; i < N; i++) { const bulbs = []; const a0 = (i + 0.5) / N * 6.2832, a1 = (i + 1.5) / N * 6.2832; for (let k = 1; k < 9; k++) { const t = k / 9, sag = 1.7 * 4 * t * (1 - t); bulbs.push([(Math.sin(a0) * (1 - t) + Math.sin(a1) * t) * 19, 6.4 - sag, (Math.cos(a0) * (1 - t) + Math.cos(a1) * t) * 19]); } const bi = new T.InstancedMesh(bg, bmm, bulbs.length); bulbs.forEach((b, k) => bi.setMatrixAt(k, M.makeTranslation(...b))); bi.computeBoundingSphere(); G.add(bi); strings.push(bi); }
  tick.push((t) => { for (const [L, i] of lamps) L.rotation.z = Math.sin(t * 0.9 + i) * 0.05; });
  // 雪をかぶった松
  const n = 74, tr = [], cn = new T.ConeGeometry(1, 1, 9); for (let i = 0; i < n; i++) { const a = rnd() * 6.28, r = 27 + rnd() ** 0.7 * 62; tr.push([Math.sin(a) * r, Math.cos(a) * r, 0.8 + rnd() * 0.9]); }
  const gr = new T.InstancedMesh(cn, std('#2f5a58'), n * 3), wh = new T.InstancedMesh(cn, snow, n * 3), tk = new T.InstancedMesh(new T.CylinderGeometry(0.3, 0.4, 1, 7), pole, n), Q = new T.Quaternion(), A = new T.Vector3(), B = new T.Vector3();
  tr.forEach(([x, z, s], i) => { tk.setMatrixAt(i, M.compose(A.set(x, FLOOR + s, z), Q, B.set(s, s * 3, s))); for (let k = 0; k < 3; k++) { const w = (3.1 - k * 0.8) * s, h = 4 * s, y = FLOOR + (2.9 + k * 2.3) * s; gr.setMatrixAt(i * 3 + k, M.compose(A.set(x, y, z), Q, B.set(w, h, w))); wh.setMatrixAt(i * 3 + k, M.compose(A.set(x, y + h * 0.17, z), Q, B.set(w * 0.74, h * 0.7, w * 0.74))); } }); G.add(gr, wh, tk);
  // 遠くの家と窓の明かり
  const wall = std('#5b4a63'), win = new T.MeshBasicMaterial({ color: '#ffc766' }); for (let i = 0; i < 15; i++) { const a = i / 15 * 6.283 + rnd() * 0.25, r = 50 + rnd() * 26, w = 6 + rnd() * 4; const h = new T.Group(); h.position.set(Math.sin(a) * r, FLOOR + 1, Math.cos(a) * r); h.rotation.y = a + Math.PI + (rnd() - 0.5) * 0.5; const b = new T.Mesh(new T.BoxGeometry(w, 5, 6), wall); b.position.y = 2.2; const s = new T.Shape(); s.moveTo(-w * 0.64, 0); s.quadraticCurveTo(-w * 0.2, 2.2, 0, 3.8); s.quadraticCurveTo(w * 0.2, 2.2, w * 0.64, 0); const ro = new T.Mesh(new T.ExtrudeGeometry(s, { depth: 7.4, bevelEnabled: true, bevelSize: 0.3, bevelThickness: 0.3, bevelSegments: 2 }), snow); ro.position.set(0, 4.6, -3.7); h.add(b, ro); for (const k of [-1, 1]) { const q = new T.Mesh(new T.PlaneGeometry(1.5, 1.5), win); q.position.set(k * w * 0.24, 2.3, 3.03); h.add(q); } G.add(h); }
  // 降る雪
  const K = 1300, sp = new Float32Array(K * 3); for (let i = 0; i < K; i++) { const a = rnd() * 6.28, r = 7 + rnd() * 58; sp.set([Math.sin(a) * r, rnd() * 44, Math.cos(a) * r], i * 3); } const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3));
  const sm = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, m: { value: dot }, s: { value: 1 } }, vertexShader: `uniform float t,s;void main(){vec3 q=position;q.y=mod(q.y-t*(1.6+fract(position.x*7.3)*1.3),44.)-9.;q.x+=sin(t*.6+position.z)*1.2;q.z+=cos(t*.5+position.x)*1.2;vec4 v=modelViewMatrix*vec4(q,1.);gl_PointSize=min(26.,s*(130.+90.*fract(position.z*3.7))/-v.z);gl_Position=projectionMatrix*v;}`, fragmentShader: 'uniform sampler2D m;void main(){gl_FragColor=vec4(vec3(.93,.96,1.),texture2D(m,gl_PointCoord).a*.8);}' }); const flakes = new T.Points(sg, sm); flakes.frustumCulled = false; G.add(flakes); tick.push((t) => { sm.uniforms.t.value = t; });
  // 湯気
  const puffs = []; for (let i = 0; i < 12; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: dot, color: '#fff0dc', transparent: true, opacity: 0, depthWrite: false })); s.userData.k = i / 12; s.renderOrder = 7; G.add(s); puffs.push(s); }
  tick.push((t) => { for (const s of puffs) { const k = (s.userData.k + t * 0.045) % 1, a = s.userData.k * 40; s.position.set(Math.sin(a + t * 0.2) * (1.5 + k * 2), 4.4 + k * 6, Math.cos(a + t * 0.2) * (1.5 + k * 2)); s.scale.setScalar(2.4 + k * 5); s.material.opacity = 0.13 * Math.sin(Math.PI * k); } });
  // 目の手前に来る柱と灯りは、玉を隠すので消す
  const near = (x, z, y) => { const l = Math.hypot(x, z) || 1; for (const [m, a] of props) m.visible = y > 2 || (Math.sin(a) * x + Math.cos(a) * z) / l < 0.3; for (const [, i, g, a] of lamps) g.visible = (Math.sin(a) * x + Math.cos(a) * z) / l < 0.22; lamps.forEach(([, i, g]) => { strings[i].visible = g.visible && lamps[(i + 1) % N][2].visible; }); };
  return { G, dot, near, size: (h) => { sm.uniforms.s.value = h / 800; }, tick: (t) => { for (const f of tick) f(t); } };
}
// だしの玉。光は曲げない（見えている重なりと、刺さる物をずらさない）
export function buildBroth(R) {
  const mk = (side, frag) => new T.ShaderMaterial({ transparent: true, depthWrite: false, side, uniforms: { t: { value: 0 }, hit: { value: 0 } }, vertexShader: 'varying vec3 n,v;uniform float t,hit;void main(){vec3 p=position;float w=.008*sin(p.y*1.3+t*1.3+p.x)+.007*sin(p.x*1.6-t+p.z*1.2)+hit*.03*sin(p.y*5.-t*16.);vec4 m=modelViewMatrix*vec4(p*(1.+w),1.);n=normalMatrix*normalize(position);v=-m.xyz;gl_Position=projectionMatrix*m;}', fragmentShader: `varying vec3 n,v;uniform float t;void main(){${frag}\n#include <colorspace_fragment>\n}` });
  const back = new T.Mesh(new T.SphereGeometry(R, 96, 64), mk(T.BackSide, 'float f=abs(dot(normalize(n),normalize(v)));vec3 c=mix(vec3(.55,.17,.02),vec3(1.,.47,.07),pow(f,.6));gl_FragColor=vec4(c,.74+.14*f);'));
  const front = new T.Mesh(back.geometry, mk(T.FrontSide, 'vec3 N=normalize(n),V=normalize(v);float f=1.-max(dot(N,V),0.);vec3 R=reflect(-V,N);float s=pow(max(dot(R,normalize(vec3(-.55,.75,.45))),0.),70.)*1.1+pow(max(dot(R,normalize(vec3(.7,.35,.5))),0.),26.)*.22;float rim=pow(f,3.4);vec3 c=vec3(1.,.80,.40)*rim*1.2+vec3(1.,.96,.86)*s;float a=clamp(rim*.8+s,0.,1.);gl_FragColor=vec4(c/max(a,.02),a);'));
  back.renderOrder = -5; front.renderOrder = 5;
  const g = new T.Group(); g.add(back, front); g.userData.tick = (t, hit) => { for (const m of [back, front]) { m.material.uniforms.t.value = t; m.material.uniforms.hit.value = hit; } };
  return g;
}
