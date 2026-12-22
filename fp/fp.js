// Arma em primeira pessoa: modelos realistas, mãos com luvas, coice, clarão, cápsula, fumaça e recarga.
import * as T from 'three';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion();
// Espaço da arma: cano para -Z, origem na empunhadura. at/yaw/s: lugar na tela. mz: boca do cano. ej: janela de ejeção
// Mão: p pulso, d direção dos dedos, n para onde olha a palma, c dobra dos dedos [indicador, médio, anelar, mínimo], t polegar
export const VIEW = {
  Pistol_2: {f: 'pistol', sy: .083, at: [.048, -.104, -.36], yaw: .05, s: 1.12, part: b => b.min.y > .05 && b.min.z > -.12, ej: [.012, .065, -.02], kick: .055, up: .2, fl: .11,
    R: {p: [.024, -.006, .082], d: [-.1, -.1, -1], n: [-1, 0, .1], c: [[.35, .75, .45], [1, 1.2, .7], [1.05, 1.2, .7], [1.1, 1.2, .7]], t: [-.75, -.35, -.1]},
    L: {p: [-.05, -.036, .062], d: [.42, -.2, -1], n: [.95, 0, .35], c: [[.8, 1, .6], [.85, 1, .6], [.9, 1, .6], [.9, 1, .6]], t: [-.1, .1, .1]}, rl: 'pente'},
  SMG_2: {f: 'smg', sy: .207, at: [.095, -.16, -.42], yaw: .045, s: .66, ej: [.04, .07, -.1], kick: .022, up: .035, fl: .13,
    R: {p: [.03, .012, .11], d: [-.1, -.2, -1], n: [-1, 0, .1], c: [[.35, .75, .45], [1, 1.2, .7], [1.05, 1.2, .7], [1.1, 1.2, .7]], t: [-.75, -.35, -.1]},
    L: {p: [-.05, -.02, -.2], d: [.35, -.1, -1], n: [1, 0, .3], c: [[1, 1.1, .6], [1.05, 1.1, .6], [1.05, 1.1, .6], [1.05, 1.1, .6]], t: [-.1, .1, .1]}, rl: 'pente'},
  AR_3: {f: 'rifle_ak', sy: .1485, at: [.09, -.15, -.38], yaw: .05, s: .86, part: b => b.min.y < -.05 && b.max.z < 0, ej: [.035, .07, -.07], kick: .035, up: .05, fl: .17,
    R: {p: [.026, .012, .085], d: [-.1, -.25, -1], n: [-1, 0, .1], c: [[.35, .75, .45], [1, 1.2, .7], [1.05, 1.2, .7], [1.1, 1.2, .7]], t: [-.75, -.35, -.1]},
    L: {p: [-.035, -.002, -.17], d: [.22, .08, -1], n: [.3, 1, .05], c: [[.75, .75, .35], [.8, .8, .35], [.85, .8, .35], [.85, .8, .35]], t: [-.1, .1, .1]}, rl: 'pente'},
  AR_1: {f: 'shotgun', sy: .131, at: [.09, -.155, -.38], yaw: .05, s: .86, ej: [.03, .06, -.06], kick: .1, up: .14, fl: .25,
    R: {p: [.026, .03, .1], d: [-.1, -.3, -1], n: [-1, 0, .1], c: [[.35, .75, .45], [1, 1.2, .7], [1.05, 1.2, .7], [1.1, 1.2, .7]], t: [-.75, -.35, -.1]},
    L: {p: [-.035, -.012, -.21], d: [.22, .08, -1], n: [.3, 1, .05], c: [[.75, .75, .35], [.8, .8, .35], [.85, .8, .35], [.85, .8, .35]], t: [-.1, .1, .1]}, rl: 'bomba'},
  Sniper_1: {f: 'sniper', sy: .135, scope: true, at: [.09, -.155, -.38], yaw: .045, s: .84, part: b => b.max.x > .035 && b.max.z < 0, ej: [.03, .06, -.04], kick: .1, up: .13, fl: .21,
    R: {p: [.026, .03, .1], d: [-.1, -.3, -1], n: [-1, 0, .1], c: [[.35, .75, .45], [1, 1.2, .7], [1.05, 1.2, .7], [1.1, 1.2, .7]], t: [-.75, -.35, -.1]},
    L: {p: [-.035, -.028, -.2], d: [.22, .08, -1], n: [.3, 1, .05], c: [[.75, .75, .35], [.8, .8, .35], [.85, .8, .35], [.85, .8, .35]], t: [-.1, .1, .1]}, rl: 'pente'},
  Grenade_1: {f: 'rpg', sy: .16, at: [.12, -.18, -.4], yaw: .05, s: .8, ej: null, kick: .12, up: .1, fl: .2,
    R: {p: [.026, .03, .085], d: [-.1, -.2, -1], n: [-1, 0, .1], c: [[.35, .75, .45], [1, 1.2, .7], [1.05, 1.2, .7], [1.1, 1.2, .7]], t: [-.75, -.35, -.1]},
    L: {p: [-.04, .022, .06], d: [.25, .08, -1], n: [.35, 1, .05], c: [[.75, .75, .35], [.8, .8, .35], [.85, .8, .35], [.85, .8, .35]], t: [-.1, .1, .1]}, rl: 'bomba'}
};
const FING = ['Index', 'Middle', 'Ring', 'Pinky'];
export function makeArms(gltf) {
  const root = new T.Group(), rig = gltf.scene; rig.rotation.y = Math.PI; root.add(rig); root.updateMatrixWorld(true);
  const B = n => rig.getObjectByName(n), wp = b => b.getWorldPosition(V()); rig.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = false; o.material.color.setScalar(.6); o.material.roughness = 1; } });
  const S = {};
  for (const s of ['R', 'L']) {
    const U = B('UpperArm' + s), W = B('Wrist' + s), d = wp(B('Middle1' + s)).sub(wp(W)).normalize(), side = wp(B('Index1' + s)).sub(wp(B('Pinky1' + s))), n = side.clone().cross(d).normalize();
    if (n.x * (s === 'R' ? -1 : 1) < 0) n.negate();
    const bones = []; U.traverse(b => { if (b.isBone) bones.push([b, b.quaternion.clone()]); });
    S[s] = {s, U, L: B('LowerArm' + s), W, d, n, qw: W.getWorldQuaternion(Q()), bones, f: FING.map(f => [1, 2, 3].map(k => B(f + k + s))), t: [1, 2, 3].map(k => B('Thumb' + k + s)), a: wp(U).distanceTo(wp(B('LowerArm' + s))), b: wp(B('LowerArm' + s)).distanceTo(wp(W))};
  }
  const basis = (d, n) => { const y = n.clone().addScaledVector(d, -n.dot(d)).normalize(); return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(d, y, d.clone().cross(y))); };
  const turnW = (b, q) => { const p = b.parent.getWorldQuaternion(Q()); b.quaternion.premultiply(p.clone().invert().multiply(q).multiply(p)); b.updateWorldMatrix(false, true); };
  const aim = (b, c, to) => { const o = wp(b); turnW(b, Q().setFromUnitVectors(wp(c).sub(o).normalize(), to.clone().sub(o).normalize())); };
  // Posiciona um braço: ombro, pulso, orientação da mão e dobra dos dedos, tudo em coordenadas do mundo
  function pose(s, sh, p, d, n, c, t, pole) {
    const h = S[s]; for (const [b, q] of h.bones) b.quaternion.copy(q);
    const loc = h.U.parent.worldToLocal(sh.clone()); h.U.position.copy(loc); h.U.updateWorldMatrix(true, true);
    const v = p.clone().sub(sh), l = Math.min(v.length(), (h.a + h.b) * .998); v.normalize(); const w = sh.clone().addScaledVector(v, l), x = (h.a * h.a - h.b * h.b + l * l) / (2 * l), y = Math.sqrt(Math.max(0, h.a * h.a - x * x)), up = pole.clone().addScaledVector(v, -pole.dot(v)).normalize();
    aim(h.U, h.L, sh.clone().addScaledVector(v, x).addScaledVector(up, y)); aim(h.L, h.W, w);
    const D = d.clone().normalize(), N = n.clone().addScaledVector(D, -n.dot(D)).normalize(), want = basis(D, N).multiply(basis(h.d, h.n).invert()).multiply(h.qw), cur = h.W.getWorldQuaternion(Q()), rel = want.clone().multiply(cur.clone().invert());
    // Metade da torção da mão vai para o antebraço, como num braço de verdade
    const ax = w.clone().sub(wp(h.L)).normalize(), k = V(rel.x, rel.y, rel.z).dot(ax), tw = 2 * Math.atan2(k, rel.w); turnW(h.L, Q().setFromAxisAngle(ax, (Math.atan2(Math.sin(tw), Math.cos(tw))) * .5));
    turnW(h.W, want.clone().multiply(h.W.getWorldQuaternion(Q()).invert()));
    const A = D.clone().cross(N).normalize(); h.f.forEach((f, i) => f.forEach((b, j) => turnW(b, Q().setFromAxisAngle(A, c[i][j]))));
    h.t.forEach((b, j) => turnW(b, Q().setFromAxisAngle(A, t[j])));
  }
  return {root, pose, S};
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, win = (u, a, b, c, d) => ease((u - a) / (b - a)) * (1 - ease((u - c) / (d - c)));
// Separa as peças soltas da malha (ferrolho, carregador) para poderem se mover
function split(mesh, rule) {
  const g = mesh.geometry, P = g.attributes.position, I = g.index.array, key = new Map(), id = new Int32Array(P.count), par = [];
  for (let i = 0; i < P.count; i++) { const k = P.getX(i).toFixed(5) + P.getY(i).toFixed(5) + P.getZ(i).toFixed(5); let n = key.get(k); if (n === undefined) { n = par.length; par.push(n); key.set(k, n); } id[i] = n; }
  const f = x => { while (par[x] !== x) x = par[x] = par[par[x]]; return x; };
  for (let i = 0; i < I.length; i += 3) { const a = f(id[I[i]]); par[f(id[I[i + 1]])] = a; par[f(id[I[i + 2]])] = a; }
  const box = {}, v = V(); for (let i = 0; i < P.count; i++) { const k = f(id[i]); (box[k] = box[k] || new T.Box3()).expandByPoint(v.fromBufferAttribute(P, i)); }
  const A = [], B = []; for (let i = 0; i < I.length; i += 3) (rule(box[f(id[I[i]])]) ? B : A).push(I[i], I[i + 1], I[i + 2]);
  if (!B.length) return null; const h = new T.BufferGeometry(); for (const n in g.attributes) h.setAttribute(n, g.attributes[n]); h.setIndex(B); g.setIndex(A); const m = new T.Mesh(h, mesh.material); mesh.parent.add(m); m.position.copy(mesh.position); m.quaternion.copy(mesh.quaternion); m.scale.copy(mesh.scale); return m;
}
const canvasTex = (n, draw) => { const c = document.createElement('canvas'); c.width = c.height = n; draw(c.getContext('2d'), n); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
const flashTex = () => canvasTex(256, (g, n) => { g.translate(n / 2, n / 2); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + Math.random() * .9, l = n * (.16 + Math.random() ** 2 * .3), w = n * (.035 + Math.random() * .05); g.save(); g.rotate(a); const q = g.createLinearGradient(0, 0, l, 0); q.addColorStop(0, 'rgba(255,236,190,.95)'); q.addColorStop(.35, 'rgba(255,170,70,.6)'); q.addColorStop(1, 'rgba(255,90,10,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(0, -w); g.quadraticCurveTo(l * .5, -w * .9, l, 0); g.quadraticCurveTo(l * .5, w * .9, 0, w); g.fill(); g.restore(); }
  const q = g.createRadialGradient(0, 0, 0, 0, 0, n * .3); q.addColorStop(0, 'rgba(255,255,240,1)'); q.addColorStop(.25, 'rgba(255,225,150,.85)'); q.addColorStop(.6, 'rgba(255,140,40,.28)'); q.addColorStop(1, 'rgba(255,90,0,0)'); g.fillStyle = q; g.fillRect(-n / 2, -n / 2, n, n); });
const tongueTex = () => canvasTex(128, (g, n) => { g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 26; i++) { const x = i / 26, r = n * (.05 + .13 * Math.sin(Math.PI * Math.min(1, x * 1.25 + .1))) * (.7 + Math.random() * .5), y = n / 2 + (Math.random() - .5) * n * .09, q = g.createRadialGradient(x * n * .86 + 8, y, 0, x * n * .86 + 8, y, r * 1.5), a = .5 * (1 - x); q.addColorStop(0, `rgba(255,${230 - x * 110 | 0},${150 - x * 130 | 0},${a})`); q.addColorStop(1, 'rgba(255,90,0,0)'); g.fillStyle = q; g.fillRect(0, 0, n, n); } });
const puffTex = () => canvasTex(128, (g, n) => { for (let i = 0; i < 26; i++) { const a = Math.random() * 6.283, d = Math.random() * n * .22, r = n * (.12 + Math.random() * .16), x = n / 2 + Math.cos(a) * d, y = n / 2 + Math.sin(a) * d, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.13)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, n, n); } });

// Soma luz sem mexer na transparência: sobre a câmera, o brilho aditivo comum escurecia e mudava a cor do vídeo
export const ADD = {blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor};
export async function createFP(loader, env) {
  // Cena própria, desenhada por cima da câmera: a arma não corta nos móveis nem muda com a lente
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(42, 2, .01, 10); scene.environment = env; const hemi = new T.HemisphereLight(0xfff4e2, 0x59544c, .7); scene.add(hemi); const amb = {c: new T.Color(1, 1, 1), l: 1, to: new T.Color(1, 1, 1), tl: 1}; const sun = new T.DirectionalLight(0xffe6c0, 1.7); sun.position.set(-3, 5, 2); scene.add(sun);
  const piv = V(.07, -.24, -.12), kick = new T.Group(), body = new T.Group(); kick.position.copy(piv); body.position.copy(piv).negate(); kick.add(body); scene.add(kick);
  const arms = makeArms(await loader.loadAsync('fp/arms_military.glb')); body.add(arms.root); const hold = new T.Group(); body.add(hold);
  const W = {}, st = {ads: 0, adsT: 0, wp: 0, wa: 0, gl: 0, id: null, want: null, eq: 1, re: 0, reT: 0, act: 1, actT: 1, dip: 0, z: 0, x: 0, r: 0, sx: 0, sy: 0, t: 0, pq: null};
  const add = (map, o = {}) => new T.SpriteMaterial({map, transparent: true, depthWrite: false, toneMapped: false, ...ADD, ...o});
  const star = [0, 1].map(() => new T.Sprite(add(flashTex(), {depthTest: false}))), tMat = new T.MeshBasicMaterial({map: tongueTex(), transparent: true, depthWrite: false, toneMapped: false, side: 2, ...ADD}), tongue = new T.Group(); for (const a of [0, Math.PI / 2]) { const m = new T.Mesh(new T.PlaneGeometry(1, .42), tMat); m.rotation.set(0, Math.PI / 2, 0); const h = new T.Group(); h.rotation.z = a; m.position.z = -.5; h.add(m); tongue.add(h); }
  const glow = new T.PointLight(0xffa04a, 0, 2.5, 1.6), muz = new T.Group(); muz.add(...star, tongue, glow); hold.add(muz); let fl = 0;
  const puffs = [], pt = puffTex(); for (let i = 0; i < 10; i++) { const m = new T.Sprite(new T.SpriteMaterial({map: pt, color: 0xcfcac2, transparent: true, depthWrite: false, opacity: 0})); m.visible = false; scene.add(m); puffs.push({m, t: 0, v: V()}); }
  const cg = new T.CylinderGeometry(.0045, .0045, .022, 10), cm = new T.MeshStandardMaterial({color: 0xd9a441, metalness: 1, roughness: .28}), cases = []; for (let i = 0; i < 8; i++) { const m = new T.Mesh(cg, cm); m.visible = false; scene.add(m); cases.push({m, t: 0, v: V(), w: V()}); }
  const VV = a => V(...a);
  async function load(id) {
    if (W[id]) return W[id].p; const v = VIEW[id], w = W[id] = {v}; w.p = (async () => {
      const g = (await loader.loadAsync('fp/' + v.f + '.glb')).scene; g.updateMatrixWorld(true); const ms = []; g.traverse(o => { if (o.isMesh) ms.push(o); });
      let zmin = 9; const q = V(), all = []; for (const m of ms) { const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i++) { q.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); all.push([q.x, q.y, q.z]); zmin = Math.min(zmin, q.z); } }
      const tip = all.filter(p => p[2] < zmin + .008), c = tip.reduce((a, p) => [a[0] + p[0], a[1] + p[1]], [0, 0]); w.mz = V(c[0] / tip.length, c[1] / tip.length, zmin - .004);
      if (v.part) for (const m of ms) { const s = split(m, v.part); if (s) { w.part = s; break; } }
      if (v.f === 'smg') w.part = ms.find(m => m.material.name === 'Magazine'); if (v.f === 'shotgun') w.part = ms.find(m => m.material.name === 'Forend');
      for (const m of ms) m.material.envMapIntensity = 1.25; w.g = g; g.visible = false; hold.add(g); w.ok = true; return w; })(); return w.p;
  }
  // Mão esquerda e peças móveis conforme a ação: u de 0 a 1 na recarga, a de 0 a 1 depois de cada tiro
  function hands(w, u, a) {
    const v = w.v, re = u > 0 && u < 1, H = p => hold.localToWorld(VV(p)), D = d => VV(d).applyQuaternion(hold.getWorldQuaternion(Q())), wb = p => body.localToWorld(VV(p)); let lp = [...v.L.p], away = 0, part = V(), rp = [...v.R.p];
    if (re) { if (v.rl === 'pente') { away = win(u, .1, .3, .56, .74); if (w.part && v.f !== 'pistol' && v.f !== 'sniper') part.y = -.34 * win(u, .14, .32, .5, .7); } else { const n = 3, k = (u * n) % 1; away = u < .97 ? .55 * win(k, .02, .42, .55, .98) : 0; } }
    if (a < 1) { const s = v.f; if (s === 'pistol' && w.part) part.z = .032 * (a < .12 ? a / .12 : 1 - ease((a - .12) / .35)); if (s === 'shotgun') { const b = win(a, .22, .45, .5, .8); part.z = .085 * b; lp[2] += .085 * b; } if (s === 'sniper') { const b = win(a, .3, .5, .55, .8); part.z = .08 * b; const k = win(a, .12, .3, .8, .97); rp = [rp[0] + .04 * k, rp[1] + .045 * k, rp[2] - .1 * k + .08 * b]; } }
    if (w.part) w.part.position.copy(part.applyQuaternion(w.part.parent.getWorldQuaternion(Q()).invert().multiply(hold.getWorldQuaternion(Q()))));
    const lt = H(lp).lerp(wb([-.05, -.52, -.12]), away);
    arms.pose('R', wb([.2, -.3, .02]), H(rp), D(v.R.d), D(v.R.n), v.R.c, v.R.t, wb([.8, -1.2, .2]).sub(wb([.2, -.2, 0])));
    arms.pose('L', wb([-.14, -.34, -.06]), lt, D(v.L.d), D(v.L.n), v.L.c, v.L.t, wb([-.8, -1.2, .2]).sub(wb([-.2, -.2, 0])));
  }
  let dirty = true;
  const api = {scene, cam, W, load, get id() { return st.id; }, get ready() { return !!st.id; },
    async show(id) { st.want = id; const w = await load(id); if (st.want !== id) return; for (const k in W) if (W[k].g) W[k].g.visible = k === id; st.id = id; st.eq = 0; st.re = 0; st.act = 1; hold.position.set(...w.v.at); hold.rotation.set(0, w.v.yaw, 0); hold.scale.setScalar(w.v.s); muz.position.copy(w.mz); dirty = true; },
    fire() { const w = W[st.id]; if (!w) return; const v = w.v, j = Math.random() - .5; st.z += v.kick; st.xv = (st.xv || 0) + v.up * 27; st.r += j * v.up * .7; st.act = 0; st.actT = v.f === 'shotgun' ? .75 : v.f === 'sniper' ? 1.1 : .16; fl = .055;
      star.forEach((s, i) => { s.material.rotation = Math.random() * 6.283; s.scale.setScalar(v.fl * (i ? 1.35 : .9) * (.85 + Math.random() * .35) / v.s); }); tongue.scale.set(1, 1, 1).multiplyScalar(v.fl * (1 + Math.random() * .5) / v.s); tongue.rotation.z = Math.random() * 3;
      for (let k = 0; k < (v.kick > .08 ? 3 : 1); k++) { const p = puffs.find(p => p.t <= 0); if (p) { p.t = p.T = .5 + Math.random() * .4; hold.localToWorld(p.m.position.copy(w.mz)); p.v.set((Math.random() - .5) * .12, .07 + Math.random() * .08, -.35 - Math.random() * .3); p.s = .05 + v.fl * .35; p.m.material.rotation = Math.random() * 6; } }
      const eject = () => { const c = cases.find(c => c.t <= 0); if (c && v.ej) { c.t = .6; hold.localToWorld(c.m.position.set(...v.ej)); c.v.set(.8 + Math.random() * .5, .8 + Math.random() * .4, .05 + Math.random() * .3); c.w.set(Math.random() * 25, Math.random() * 25, Math.random() * 25); c.m.scale.setScalar(v.f === 'pistol' || v.f === 'smg' ? .45 : v.f === 'shotgun' ? 1 : .68); } }; v.f === 'shotgun' ? setTimeout(eject, 260) : v.f === 'sniper' ? setTimeout(eject, 480) : eject(); },
    reload(sec) { st.re = 1e-4; st.reT = sec; }, toss() { st.dip = 1; }, aim(v) { st.adsT = v ? 1 : 0; }, get ads() { return ease(st.ads); }, get scope() { return !!(W[st.id] && W[st.id].v.scope) && st.ads > .85; }, flashLight(v) { st.gl = Math.max(st.gl, v); }, ambient(r, g, b) { const l = Math.max(.02, r * .3 + g * .59 + b * .11); amb.to.setRGB(r / l, g / l, b / l); amb.tl = clamp(Math.pow(l * 2.1, .85), .22, 1.35); }, cancel() { if (st.re) { st.re = 0; dirty = true; } },
    // Onde a boca do cano aparece na tela, para o traço do tiro sair dali
    muzzle(o) { const w = W[st.id]; if (!w) return null; hold.updateWorldMatrix(true, false); return hold.localToWorld(o.copy(w.mz)).project(cam); },
    step(dt, q, aspect, walk = 0) { const w = W[st.id]; if (!w) return; if (cam.aspect !== aspect) { cam.aspect = aspect; cam.updateProjectionMatrix(); } st.t += dt; st.eq = Math.min(1, st.eq + dt / .32); st.dip = Math.max(0, st.dip - dt / .4);
      const e = Math.exp(-dt * 13), e2 = Math.exp(-dt * 10); st.z *= e; st.xv = (st.xv || 0) + (-st.x * 260 - (st.xv || 0) * 22) * dt; st.x += st.xv * dt; st.r *= e2;
      // A arma atrasa um pouco em relação ao giro do celular, o que dá peso
      if (q) { if (st.pq) { const d = st.pq.clone().invert().multiply(q), s = d.w < 0 ? -1 : 1; st.sx = clamp(st.sx + d.y * s * 1.1, -.12, .12); st.sy = clamp(st.sy + d.x * s * 1.1, -.1, .1); } st.pq = (st.pq || Q()).copy(q); } st.sx *= Math.exp(-dt * 9); st.sy *= Math.exp(-dt * 9);
      st.ads += clamp(st.adsT - st.ads, -dt / .16, dt / .2); const A = ease(st.ads); hold.position.set(w.v.at[0] * (1 - A), w.v.at[1] * (1 - A) - (w.v.sy * w.v.s + .004) * A, w.v.at[2] - .02 * A); hold.rotation.y = w.v.yaw * (1 - A); if (st.ads > 0 && st.ads < 1) dirty = true;
      // Luz do ambiente medida na câmera: em quarto escuro a arma escurece e pega a cor da luz
      amb.c.lerp(amb.to, 1 - Math.exp(-dt * 3)); amb.l += (amb.tl - amb.l) * (1 - Math.exp(-dt * 3)); hemi.color.copy(amb.c); hemi.intensity = .75 * amb.l; sun.color.copy(amb.c); sun.intensity = 1.7 * amb.l; if (Math.abs(amb.l - (amb.e || 0)) > .02) { amb.e = amb.l; kick.traverse(o => { if (o.isMesh && o.material.isMeshStandardMaterial) o.material.envMapIntensity = 1.2 * amb.l; }); }
      // Passos: o balanço segue o movimento real do celular
      st.wa += (walk - st.wa) * (1 - Math.exp(-dt * 6)); st.wp += dt * (7 + st.wa * 5); const wb1 = st.wa * (1 - A * .75), bx = Math.sin(st.wp) * .011 * wb1, by = -Math.abs(Math.cos(st.wp)) * .013 * wb1; st.gl *= Math.exp(-dt * 11);
      let u = 0; if (st.re) { st.re += dt / st.reT; if (st.re >= 1) { st.re = 0; dirty = true; } u = st.re; } if (st.act < 1) { st.act = Math.min(1, st.act + dt / st.actT); }
      const tilt = u ? win(u, .02, .2, .78, .98) : 0, jolt = u ? win(u, .66, .7, .72, .8) : 0, work = st.act < 1 && st.actT > .5 ? win(st.act, .1, .35, .65, 1) : 0, dn = 1 - ease(st.eq), thr = Math.sin(Math.PI * ease(st.dip));
      kick.position.set(piv.x + Math.sin(st.t * 1.1) * .0015 * (1 - A) + bx, piv.y + Math.sin(st.t * 1.7) * .0018 * (1 - A * .8) + by - dn * .26 - tilt * .02 - thr * .16 + jolt * .012, piv.z + st.z); kick.rotation.set(st.x * (1 - A * .55) - st.sy - dn * .7 + tilt * .16 - thr * .5 + jolt * .05 + work * .04, -st.sx + tilt * .12, st.r - st.sx * .6 + Math.sin(st.wp) * .02 * wb1 + tilt * .34 + work * .1);
      kick.updateMatrixWorld(true); if (dirty || u || st.act < 1) { hands(w, u, st.act); dirty = st.act < 1 || u > 0; }
      fl = Math.max(0, fl - dt); const on = fl > 0; muz.visible = true; star.forEach(s => s.visible = on); tongue.visible = on; glow.intensity = (on ? 1.6 : 0) + st.gl;
      for (const p of puffs) { if (p.t <= 0) { p.m.visible = false; continue; } p.t -= dt; const k = 1 - p.t / p.T; p.m.visible = p.t > 0; p.v.multiplyScalar(Math.exp(-dt * 3)); p.m.position.addScaledVector(p.v, dt); p.m.scale.setScalar(p.s * (1 + k * 2.6)); p.m.material.opacity = .42 * (1 - k) * Math.min(1, k * 8); p.m.material.color.setRGB(.81, .79, .76).multiplyScalar(clamp(amb.l * .8, .12, 1)); }
      for (const c of cases) { if (c.t <= 0) { c.m.visible = false; continue; } c.t -= dt; c.m.visible = c.t > 0; c.v.y -= 4.5 * dt; c.m.position.addScaledVector(c.v, dt); c.m.rotation.x += c.w.x * dt; c.m.rotation.y += c.w.y * dt; c.m.rotation.z += c.w.z * dt; } },
    // Miniatura de perfil para o menu
    thumb(R, id, env) { const w = W[id], sc = new T.Scene(), g = w.g.clone(true), b = new T.Box3(); g.visible = true; sc.environment = env; const l = new T.DirectionalLight(0xffffff, 3); l.position.set(3, 3, 1); sc.add(l, g, new T.HemisphereLight(0xffffff, 0x888888, 1.4)); b.setFromObject(g); const z = b.getSize(V()), c = b.getCenter(V()), h = Math.max(z.z / 2.6, z.y) * .53, k = new T.OrthographicCamera(-h * 2.6, h * 2.6, h, -h, .01, 10); k.position.copy(c).add(V(4, .3, 0)); k.lookAt(c); R.render(sc, k); return R.domElement.toDataURL(); }};
  return api;
}
