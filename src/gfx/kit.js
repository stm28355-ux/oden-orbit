// 立体の部品：網目 → three の形、ねんどの質感、目、輪郭（刺さる具の印）
import * as T from '../vendor/three.module.js';
export { T };
const c0 = new T.Color();
export function toGeo(m) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(m.position, 3));
  g.setAttribute('normal', new T.BufferAttribute(m.normal, 3));
  const c = new Float32Array(m.color.length);
  for (let i = 0; i < c.length; i += 3) { c0.setRGB(m.color[i], m.color[i + 1], m.color[i + 2], T.SRGBColorSpace); c[i] = c0.r; c[i + 1] = c0.g; c[i + 2] = c0.b; }
  g.setAttribute('color', new T.BufferAttribute(c, 3));
  g.setIndex(new T.BufferAttribute(m.index, 1));
  g.computeBoundingSphere();
  return g;
}
// だしの玉の中で奥ほど金色にかすむ（fog）、しみた色（soak）、薄くする（dim）、光る（glow）
export function clay({ fog = 0, glow = 0, rough = 0.6, low = false } = {}) {
  const U = { uFog: { value: fog }, uDim: { value: 0 }, uSoak: { value: 0 }, uGlow: { value: glow }, uFlash: { value: 0 }, uNear: { value: 16.6 }, uFar: { value: 25.2 } };
  const m = low ? new T.MeshStandardMaterial({ vertexColors: true, roughness: rough }) : new T.MeshPhysicalMaterial({ vertexColors: true, roughness: rough, clearcoat: 0.28, clearcoatRoughness: 0.38 });
  m.userData.U = U;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uFog,uDim,uSoak,uGlow,uFlash,uNear,uFar;')
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 soaked=diffuseColor.rgb*vec3(.66,.27,.07);diffuseColor.rgb=mix(diffuseColor.rgb,soaked,uSoak);')
      .replace('#include <opaque_fragment>', `float rim=pow(1.-saturate(dot(normal,normalize(vViewPosition))),2.6);
        outgoingLight+=diffuseColor.rgb*vec3(1.,.66,.36)*rim*.55+diffuseColor.rgb*vec3(1.,.74,.5)*.10;
        outgoingLight+=diffuseColor.rgb*(uGlow+vec3(1.,.62,.32)*.30*uFog);
        float dz=smoothstep(uNear,uFar,vViewPosition.z);
        outgoingLight=mix(outgoingLight,vec3(.93,.41,.06),dz*.42*uFog);
        outgoingLight=mix(outgoingLight,vec3(.80,.35,.05),uDim*.62);
        outgoingLight+=uFlash*vec3(1.,.9,.7);
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `clay${low}`;
  return m;
}
export function outline(color = '#fffbe8', w = 0.075) {
  const m = new T.MeshBasicMaterial({ color, side: T.BackSide, toneMapped: false });
  const u = { uW: { value: w } };
  m.userData.U = u;
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uW;').replace('#include <begin_vertex>', 'vec3 transformed=position+normal*uW;'); };
  m.customProgramCacheKey = () => 'outline';
  return m;
}
export function envMap(R) {
  const E = new T.Scene();
  E.background = new T.Color('#2a3568');
  const card = (c, i, x, y, z, s) => { const m = new T.Mesh(new T.SphereGeometry(s, 16, 12), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i) })); m.position.set(x, y, z); E.add(m); };
  card('#ffd9a0', 9, 6, 7, 5, 2.2); card('#ff9a4a', 5, -8, 3, 4, 2); card('#9fc0ff', 4, 0, 8, -8, 3); card('#ffe6b0', 2.4, 0, -9, 0, 5); card('#ffd9a0', 4, -5, 8, -6, 2);
  const p = new T.PMREMGenerator(R);
  const t = p.fromScene(E, 0.05).texture;
  p.dispose();
  return t;
}
const EYE = () => ({ black: new T.MeshPhysicalMaterial({ color: '#1c1420', roughness: 0.12, clearcoat: 1 }), white: new T.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.25, clearcoat: 0.6 }), shine: new T.MeshBasicMaterial({ color: '#ffffff' }), glow: new T.MeshBasicMaterial({ color: '#7df0ff' }), gold: new T.MeshPhysicalMaterial({ color: '#ffd23a', roughness: 0.2, clearcoat: 1 }), lid: new T.MeshStandardMaterial({ color: '#a3a7b4', roughness: 0.7 }) });
let eyeM = null;
const ball = new T.SphereGeometry(1, 28, 20);
const put = (g, mat, x, y, z, a, b, c) => { const m = new T.Mesh(ball, mat); m.position.set(x, y, z); m.scale.set(a, b, c); g.add(m); return m; };
// 目：0 黒目／1 白目に黒目／2 眠そう／3 光る／4 金の猫目
export function eyes(list) {
  eyeM ??= EYE();
  const G = new T.Group();
  for (const [x, y, z, r, k] of list) {
    const g = new T.Group();
    g.position.set(x, y, z);
    g.rotation.y = Math.max(-0.5, Math.min(0.5, x * 0.55));
    if (k === 0) { put(g, eyeM.black, 0, 0, 0, r * 0.82, r * 1.2, r * 0.6); put(g, eyeM.shine, -r * 0.25, r * 0.5, r * 0.5, r * 0.28, r * 0.32, r * 0.14); put(g, eyeM.shine, r * 0.25, -r * 0.42, r * 0.5, r * 0.13, r * 0.13, r * 0.1); }
    if (k === 1 || k === 2) { put(g, eyeM.white, 0, 0, 0, r, r * 1.05, r * 0.6); const p = put(g, eyeM.black, 0, -r * 0.04, r * 0.3, r * 0.55, r * 0.6, r * 0.36); p.name = 'pupil'; put(g, eyeM.shine, -r * 0.18, r * 0.24, r * 0.64, r * 0.17, r * 0.2, r * 0.08); if (k === 2) put(g, eyeM.lid, 0, r * 0.38, -r * 0.02, r * 1.12, r * 0.78, r * 0.72); }
    if (k === 3) { put(g, eyeM.glow, 0, 0, 0, r, r, r * 0.8); put(g, eyeM.shine, 0, 0, r * 0.45, r * 0.5, r * 0.5, r * 0.45); }
    if (k === 4) { put(g, eyeM.gold, 0, 0, 0, r * 0.95, r * 1.05, r * 0.6); put(g, eyeM.black, 0, 0, r * 0.35, r * 0.3, r * 0.8, r * 0.34); put(g, eyeM.shine, -r * 0.26, r * 0.4, r * 0.58, r * 0.2, r * 0.22, r * 0.1); }
    G.add(g);
  }
  return G;
}
