// Arma em primeira pessoa: modelos realistas, mãos com luvas, coice, clarão, cápsula, fumaça e recarga.
import * as T from 'three';
import {veste, quina, parafusos, manga} from './pele.js?v=24';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  Q = () => new T.Quaternion();
// Espaço da arma: cano para -Z, origem na empunhadura. at/yaw/s: lugar na tela. mz: boca do cano. ej: janela de ejeção
// L.o: o ombro esquerdo vai à frente para alcançar a telha. L.ta: polegar encostado. Os dedos da mão esquerda saem de um ajuste por contato com o modelo
// Mão: p pulso, d direção dos dedos, n para onde olha a palma, c dobra dos dedos [indicador, médio, anelar, mínimo], t polegar
export const VIEW = {
  Pistol_2: {
    f: 'pistol',
    sy: 0.083,
    at: [0.048, -0.104, -0.36],
    yaw: 0.05,
    s: 1.12,
    part: b => b.min.y > 0.05 && b.min.z > -0.12,
    ej: [0.012, 0.065, -0.02],
    kick: 0.055,
    up: 0.2,
    fl: 0.11,
    R: {
      p: [0.024, -0.006, 0.082],
      d: [-0.1, -0.1, -1],
      n: [-1, 0, 0.1],
      c: [
        [0.16, 0.68, 0.6], // indicador ao lado do gatilho, sem furar a guarda
        [1, 1.2, 0.7],
        [1.05, 1.2, 0.7],
        [1.1, 1.2, 0.7],
      ],
      t: [-0.75, -0.35, -0.1],
    },
    L: {
      p: [-0.0635, -0.0231, 0.0515],
      d: [0.75, -0.1, -0.75],
      n: [0.55, 0.75, 0.1],
      c: [
        [0, 1.25, 0],
        [0, 1.6, 0.2],
        [0, 1.6, 0.55],
        [0, 1.6, 1.1],
      ],
      t: [-0.1, 0.1, 0.1],
      ta: -0.3,
    },
    rl: 'pente',
  },
  SMG_2: {
    f: 'smg',
    sy: 0.207,
    at: [0.095, -0.16, -0.42],
    yaw: 0.045,
    s: 0.66,
    ej: [0.04, 0.07, -0.1],
    kick: 0.022,
    up: 0.035,
    fl: 0.13,
    R: {
      p: [0.04, 0.01, 0.115],
      d: [-0.1, -0.2, -1],
      n: [-1, 0, 0.1],
      c: [
        [0.16, 0.68, 0.6], // indicador ao lado do gatilho, sem furar a guarda
        [1, 1.2, 0.7],
        [1.05, 1.2, 0.7],
        [1.1, 1.2, 0.7],
      ],
      t: [-0.75, -0.35, -0.1],
    },
    L: {
      p: [-0.0802, 0.0244, -0.2461],
      d: [0.6, -0.1, -0.8],
      n: [1, 0.05, 0.5],
      c: [
        [1, 1.6, 0],
        [1.35, 1.45, 0.5],
        [0.4, 1.6, 0.85],
        [0, 1.6, 1.05],
      ],
      t: [-0.1, 0.2, 0.2],
      ta: -0.2,
      o: 0.08,
    },
    rl: 'pente',
  },
  AR_3: {
    f: 'rifle_ak',
    sy: 0.1485,
    at: [0.09, -0.15, -0.38],
    yaw: 0.05,
    s: 0.86,
    part: b => b.min.y < -0.05 && b.max.z < 0,
    ej: [0.035, 0.07, -0.07],
    kick: 0.035,
    up: 0.05,
    fl: 0.17,
    R: {
      p: [0.034, 0.008, 0.09],
      d: [-0.1, -0.25, -1],
      n: [-1, 0, 0.1],
      c: [
        [0.16, 0.68, 0.6], // indicador ao lado do gatilho, sem furar a guarda
        [1, 1.2, 0.7],
        [1.05, 1.2, 0.7],
        [1.1, 1.2, 0.7],
      ],
      t: [-0.75, -0.35, -0.1],
    },
    L: {
      p: [-0.0801, 0.035, -0.1958],
      d: [0.8, 0.2, -0.57],
      n: [-0.1, 1, 0.2],
      c: [
        [0.3, 0.8, 0.15],
        [0.4, 0.9, 0],
        [0.8, 0.2, 0.1],
        [0.7, 0.25, 0],
      ],
      t: [-0.1, 0.1, 0.1],
      ta: -0.45,
    },
    rl: 'pente',
  },
  AR_1: {
    f: 'shotgun',
    sy: 0.131,
    at: [0.09, -0.155, -0.38],
    yaw: 0.05,
    s: 0.86,
    ej: [0.03, 0.06, -0.06],
    kick: 0.1,
    up: 0.14,
    fl: 0.25,
    R: {
      p: [0.032, 0.028, 0.102],
      d: [-0.1, -0.3, -1],
      n: [-1, 0, 0.1],
      c: [
        [0.16, 0.68, 0.6], // indicador ao lado do gatilho, sem furar a guarda
        [1, 1.2, 0.7],
        [1.05, 1.2, 0.7],
        [1.1, 1.2, 0.7],
      ],
      t: [-0.75, -0.35, -0.1],
    },
    L: {
      p: [-0.0801, 0.005, -0.3058],
      d: [0.8, 0.2, -0.57],
      n: [-0.1, 1, 0.2],
      c: [
        [0.2, 0.75, 0.45],
        [0.25, 0.95, 0.35],
        [0.45, 0.5, 0.6],
        [0.45, 0.2, 0.6],
      ],
      t: [-0.1, 0.1, 0.1],
      ta: -0.45,
      o: 0.14,
    },
    rl: 'bomba',
  },
  Sniper_1: {
    f: 'sniper',
    sy: 0.135,
    scope: true,
    at: [0.09, -0.155, -0.38],
    yaw: 0.045,
    s: 0.84,
    part: b => b.max.x > 0.035 && b.max.z < 0,
    ej: [0.03, 0.06, -0.04],
    kick: 0.1,
    up: 0.13,
    fl: 0.21,
    R: {
      p: [0.032, 0.028, 0.102],
      d: [-0.1, -0.3, -1],
      n: [-1, 0, 0.1],
      c: [
        [0.16, 0.68, 0.6], // indicador ao lado do gatilho, sem furar a guarda
        [1, 1.2, 0.7],
        [1.05, 1.2, 0.7],
        [1.1, 1.2, 0.7],
      ],
      t: [-0.75, -0.35, -0.1],
    },
    L: {
      p: [-0.0819, 0.0095, -0.1945],
      d: [0.8, 0.2, -0.57],
      n: [-0.1, 1, 0.2],
      c: [
        [0, 0.4, 0.85],
        [0.5, 0.55, 0.65],
        [0.7, 0.2, 0.2],
        [0.6, 0.1, 0.2],
      ],
      t: [-0.1, 0.1, 0.1],
      ta: -0.4,
    },
    rl: 'pente',
  },
  Grenade_1: {
    f: 'rpg',
    sy: 0.16,
    at: [0.12, -0.18, -0.4],
    yaw: 0.05,
    s: 0.8,
    ej: null,
    kick: 0.12,
    up: 0.1,
    fl: 0.2,
    R: {
      p: [0.032, 0.028, 0.088],
      d: [-0.1, -0.2, -1],
      n: [-1, 0, 0.1],
      c: [
        [0.16, 0.68, 0.6], // indicador ao lado do gatilho, sem furar a guarda
        [1, 1.2, 0.7],
        [1.05, 1.2, 0.7],
        [1.1, 1.2, 0.7],
      ],
      t: [-0.75, -0.35, -0.1],
    },
    L: {
      p: [-0.04, 0.022, 0.06],
      d: [0.25, 0.08, -1],
      n: [0.35, 1, 0.05],
      c: [
        [0.75, 0.75, 0.35],
        [0.8, 0.8, 0.35],
        [0.85, 0.8, 0.35],
        [0.85, 0.8, 0.35],
      ],
      t: [-0.1, 0.1, 0.1],
    },
    rl: 'bomba',
  },
};
// Recarga com carregador. mag: peças soltas que saem juntas. M: a mão esquerda nele. sai: por onde ele desce até fugir da tela
const PEGA = {d: [0.2, 0.25, -0.95], n: [1, 0.15, 0.25], c: [[0.7, 0.9, 0.5], [0.75, 0.95, 0.5], [0.8, 0.95, 0.5], [0.85, 0.95, 0.5]], t: [-0.1, 0.1, 0.1], ta: -0.2};
Object.assign(VIEW.AR_3, {mag: 'part', M: {...PEGA, p: [-0.045, -0.075, -0.035]}});
Object.assign(VIEW.SMG_2, {mag: 'part', M: {...PEGA, p: [-0.055, -0.19, -0.045]}});
Object.assign(VIEW.Sniper_1, {mag: b => b.min.y < 0.02 && b.min.z < -0.12 && b.max.z < -0.05 && b.max.y < 0.065, M: {...PEGA, p: [-0.05, -0.02, -0.01]}});
Object.assign(VIEW.Pistol_2, {mag: 'caixa', M: {...PEGA, d: [0.35, 0.8, -0.5], n: [0.8, -0.2, 0.55], p: [-0.055, -0.125, 0.075]}});
// Cartucho na mão esquerda, entrando por baixo
Object.assign(VIEW.AR_1, {M: {...PEGA, d: [0.35, 0.45, -0.85], n: [0.5, 0.85, 0.2], p: [-0.06, -0.03, 0.0]}, porta: [0, 0.035, -0.085]});
// Parafusos na lateral: [altura, profundidade]
VIEW.AR_3.pf = [[0.062, 0.02], [0.05, -0.1], [0.075, -0.03]];
VIEW.SMG_2.pf = [[0.09, 0.03], [0.06, -0.14]];
VIEW.AR_1.pf = [[0.06, 0.02], [0.062, -0.09]];
VIEW.Pistol_2.pf = [[0.012, 0.018]];
export {PEGA};
const FING = ['Index', 'Middle', 'Ring', 'Pinky'];
export function makeArms(gltf) {
  const root = new T.Group(),
    rig = gltf.scene;
  rig.rotation.y = Math.PI;
  root.add(rig);
  root.updateMatrixWorld(true);
  const B = n => rig.getObjectByName(n),
    wp = b => b.getWorldPosition(V());
  rig.traverse(o => {
    if (o.isMesh) {
      o.frustumCulled = false;
      o.castShadow = o.receiveShadow = false;
      o.material.color.setScalar(0.45);
      o.material.roughness = 1;
    }
  });
  const S = {};
  for (const s of ['R', 'L']) {
    const U = B('UpperArm' + s),
      W = B('Wrist' + s),
      d = wp(B('Middle1' + s))
        .sub(wp(W))
        .normalize(),
      side = wp(B('Index1' + s)).sub(wp(B('Pinky1' + s))),
      n = side.clone().cross(d).normalize();
    if (n.x * (s === 'R' ? -1 : 1) < 0) n.negate();
    const bones = [];
    U.traverse(b => {
      if (b.isBone) bones.push([b, b.quaternion.clone()]);
    });
    S[s] = {
      s,
      U,
      L: B('LowerArm' + s),
      W,
      d,
      n,
      qw: W.getWorldQuaternion(Q()),
      bones,
      f: FING.map(f => [1, 2, 3].map(k => B(f + k + s))),
      t: [1, 2, 3].map(k => B('Thumb' + k + s)),
      a: wp(U).distanceTo(wp(B('LowerArm' + s))),
      b: wp(B('LowerArm' + s)).distanceTo(wp(W)),
    };
  }
  const basis = (d, n) => {
    const y = n.clone().addScaledVector(d, -n.dot(d)).normalize();
    return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(d, y, d.clone().cross(y)));
  };
  const turnW = (b, q) => {
    const p = b.parent.getWorldQuaternion(Q());
    b.quaternion.premultiply(p.clone().invert().multiply(q).multiply(p));
    b.updateWorldMatrix(false, true);
  };
  const aim = (b, c, to) => {
    const o = wp(b);
    turnW(b, Q().setFromUnitVectors(wp(c).sub(o).normalize(), to.clone().sub(o).normalize()));
  };
  // Posiciona um braço: ombro, pulso, orientação da mão e dobra dos dedos, tudo em coordenadas do mundo
  function pose(s, sh, p, d, n, c, t, pole, ta = 0) {
    const h = S[s];
    for (const [b, q] of h.bones) b.quaternion.copy(q);
    const loc = h.U.parent.worldToLocal(sh.clone());
    h.U.position.copy(loc);
    h.U.updateWorldMatrix(true, true);
    const v = p.clone().sub(sh),
      l = Math.min(v.length(), (h.a + h.b) * 0.998);
    v.normalize();
    const w = sh.clone().addScaledVector(v, l),
      x = (h.a * h.a - h.b * h.b + l * l) / (2 * l),
      y = Math.sqrt(Math.max(0, h.a * h.a - x * x)),
      up = pole.clone().addScaledVector(v, -pole.dot(v)).normalize();
    aim(h.U, h.L, sh.clone().addScaledVector(v, x).addScaledVector(up, y));
    aim(h.L, h.W, w);
    const D = d.clone().normalize(),
      N = n.clone().addScaledVector(D, -n.dot(D)).normalize(),
      want = basis(D, N).multiply(basis(h.d, h.n).invert()).multiply(h.qw),
      cur = h.W.getWorldQuaternion(Q()),
      rel = want.clone().multiply(cur.clone().invert());
    // Metade da torção da mão vai para o antebraço, como num braço de verdade
    const ax = w.clone().sub(wp(h.L)).normalize(),
      k = V(rel.x, rel.y, rel.z).dot(ax),
      tw = 2 * Math.atan2(k, rel.w);
    turnW(h.L, Q().setFromAxisAngle(ax, Math.atan2(Math.sin(tw), Math.cos(tw)) * 0.5));
    turnW(h.W, want.clone().multiply(h.W.getWorldQuaternion(Q()).invert()));
    const A = D.clone().cross(N).normalize();
    h.f.forEach((f, i) => f.forEach((b, j) => turnW(b, Q().setFromAxisAngle(A, c[i][j]))));
    h.t.forEach((b, j) => turnW(b, Q().setFromAxisAngle(A, t[j])));
    // ta: o polegar encosta na lateral da arma
    if (ta) h.t.forEach((b, j) => turnW(b, Q().setFromAxisAngle(N, ta * (j ? 0.35 : 1))));
  }
  return {root, pose, S};
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  ease = x => {
    x = clamp(x, 0, 1);
    return x * x * (3 - 2 * x);
  },
  win = (u, a, b, c, d) => ease((u - a) / (b - a)) * (1 - ease((u - c) / (d - c)));
// Separa as peças soltas da malha (ferrolho, carregador) para poderem se mover
function split(mesh, rule) {
  const g = mesh.geometry,
    P = g.attributes.position,
    I = g.index.array,
    key = new Map(),
    id = new Int32Array(P.count),
    par = [];
  for (let i = 0; i < P.count; i++) {
    const k = P.getX(i).toFixed(5) + P.getY(i).toFixed(5) + P.getZ(i).toFixed(5);
    let n = key.get(k);
    if (n === undefined) {
      n = par.length;
      par.push(n);
      key.set(k, n);
    }
    id[i] = n;
  }
  const f = x => {
    while (par[x] !== x) x = par[x] = par[par[x]];
    return x;
  };
  for (let i = 0; i < I.length; i += 3) {
    const a = f(id[I[i]]);
    par[f(id[I[i + 1]])] = a;
    par[f(id[I[i + 2]])] = a;
  }
  const box = {},
    v = V();
  for (let i = 0; i < P.count; i++) {
    const k = f(id[i]);
    (box[k] = box[k] || new T.Box3()).expandByPoint(v.fromBufferAttribute(P, i));
  }
  const A = [],
    B = [];
  for (let i = 0; i < I.length; i += 3) (rule(box[f(id[I[i]])]) ? B : A).push(I[i], I[i + 1], I[i + 2]);
  if (!B.length) return null;
  const h = new T.BufferGeometry();
  for (const n in g.attributes) h.setAttribute(n, g.attributes[n]);
  h.setIndex(B);
  g.setIndex(A);
  const m = new T.Mesh(h, mesh.material);
  mesh.parent.add(m);
  m.position.copy(mesh.position);
  m.quaternion.copy(mesh.quaternion);
  m.scale.copy(mesh.scale);
  return m;
}
const canvasTex = (n, draw) => {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  draw(c.getContext('2d'), n);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
};
const flashTex = () =>
  canvasTex(256, (g, n) => {
    g.translate(n / 2, n / 2);
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * 6.283 + Math.random() * 0.9,
        l = n * (0.16 + Math.random() ** 2 * 0.3),
        w = n * (0.035 + Math.random() * 0.05);
      g.save();
      g.rotate(a);
      const q = g.createLinearGradient(0, 0, l, 0);
      q.addColorStop(0, 'rgba(255,236,190,.95)');
      q.addColorStop(0.35, 'rgba(255,170,70,.6)');
      q.addColorStop(1, 'rgba(255,90,10,0)');
      g.fillStyle = q;
      g.beginPath();
      g.moveTo(0, -w);
      g.quadraticCurveTo(l * 0.5, -w * 0.9, l, 0);
      g.quadraticCurveTo(l * 0.5, w * 0.9, 0, w);
      g.fill();
      g.restore();
    }
    const q = g.createRadialGradient(0, 0, 0, 0, 0, n * 0.3);
    q.addColorStop(0, 'rgba(255,255,240,1)');
    q.addColorStop(0.25, 'rgba(255,225,150,.85)');
    q.addColorStop(0.6, 'rgba(255,140,40,.28)');
    q.addColorStop(1, 'rgba(255,90,0,0)');
    g.fillStyle = q;
    g.fillRect(-n / 2, -n / 2, n, n);
  });
const tongueTex = () =>
  canvasTex(128, (g, n) => {
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i++) {
      const x = i / 26,
        r = n * (0.05 + 0.13 * Math.sin(Math.PI * Math.min(1, x * 1.25 + 0.1))) * (0.7 + Math.random() * 0.5),
        y = n / 2 + (Math.random() - 0.5) * n * 0.09,
        q = g.createRadialGradient(x * n * 0.86 + 8, y, 0, x * n * 0.86 + 8, y, r * 1.5),
        a = 0.5 * (1 - x);
      q.addColorStop(0, `rgba(255,${(230 - x * 110) | 0},${(150 - x * 130) | 0},${a})`);
      q.addColorStop(1, 'rgba(255,90,0,0)');
      g.fillStyle = q;
      g.fillRect(0, 0, n, n);
    }
  });
const puffTex = () =>
  canvasTex(128, (g, n) => {
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * 6.283,
        d = Math.random() * n * 0.22,
        r = n * (0.12 + Math.random() * 0.16),
        x = n / 2 + Math.cos(a) * d,
        y = n / 2 + Math.sin(a) * d,
        q = g.createRadialGradient(x, y, 0, x, y, r);
      q.addColorStop(0, 'rgba(255,255,255,.13)');
      q.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = q;
      g.fillRect(0, 0, n, n);
    }
  });

// Soma luz sem mexer na transparência: sobre a câmera, o brilho aditivo comum escurecia e mudava a cor do vídeo
export const ADD = {
  blending: T.CustomBlending,
  blendEquation: T.AddEquation,
  blendSrc: T.SrcAlphaFactor,
  blendDst: T.OneFactor,
  blendSrcAlpha: T.ZeroFactor,
  blendDstAlpha: T.OneFactor,
};
export async function createFP(loader, env) {
  // Cena própria, desenhada por cima da câmera: a arma não corta nos móveis nem muda com a lente
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(42, 2, 0.01, 10);
  scene.environment = env;
  const hemi = new T.HemisphereLight(0xfff4e2, 0x59544c, 0.7);
  scene.add(hemi);
  const amb = {c: new T.Color(1, 1, 1), l: 1, to: new T.Color(1, 1, 1), tl: 1};
  const sun = new T.DirectionalLight(0xffe6c0, 1.7);
  sun.position.set(-3, 5, 2);
  scene.add(sun);
  const piv = V(0.07, -0.24, -0.12),
    kick = new T.Group(),
    body = new T.Group();
  kick.position.copy(piv);
  body.position.copy(piv).negate();
  kick.add(body);
  scene.add(kick);
  const arms = makeArms(await loader.loadAsync('fp/arms_military.glb'));
  body.add(arms.root);
  {
    let pele = null;
    arms.root.traverse(o => o.isSkinnedMesh && (pele = o));
    pele.skeleton.update();
    manga(pele);
    veste(pele.material, 'luva');
  }
  const hold = new T.Group();
  body.add(hold);
  const W = {},
    st = {
      ads: 0,
      peq: 0,
      adsT: 0,
      wp: 0,
      wa: 0,
      lx: 0, // peso: quanto a arma está atrás do giro, e a velocidade com que volta
      ly: 0,
      vx: 0,
      vy: 0,
      px: 0, // peso ao andar: a arma fica para trás na arrancada e passa do ponto na parada
      pz: 0,
      qx: 0,
      qz: 0,
      mx: 0,
      mz: 0,
      gl: 0,
      id: null,
      want: null,
      eq: 1,
      re: 0,
      reT: 0,
      act: 1,
      actT: 1,
      dip: 0,
      z: 0,
      x: 0,
      r: 0,
      t: 0,
      pq: null,
    };
  const add = (map, o = {}) =>
    new T.SpriteMaterial({map, transparent: true, depthWrite: false, toneMapped: false, ...ADD, ...o});
  const star = [0, 1].map(() => new T.Sprite(add(flashTex(), {depthTest: false}))),
    tMat = new T.MeshBasicMaterial({
      map: tongueTex(),
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      side: 2,
      ...ADD,
    }),
    tongue = new T.Group();
  for (const a of [0, Math.PI / 2]) {
    const m = new T.Mesh(new T.PlaneGeometry(1, 0.42), tMat);
    m.rotation.set(0, Math.PI / 2, 0);
    const h = new T.Group();
    h.rotation.z = a;
    m.position.z = -0.5;
    h.add(m);
    tongue.add(h);
  }
  const glow = new T.PointLight(0xffa04a, 0, 2.5, 1.6),
    muz = new T.Group();
  muz.add(...star, tongue, glow);
  for (const o of [...star, tongue]) o.traverse(q => q.layers.enable(1)); // emite luz: entra no brilho do portal
  hold.add(muz);
  let fl = 0;
  const puffs = [],
    pt = puffTex();
  for (let i = 0; i < 10; i++) {
    const m = new T.Sprite(
      new T.SpriteMaterial({map: pt, color: 0xcfcac2, transparent: true, depthWrite: false, opacity: 0}),
    );
    m.visible = false;
    scene.add(m);
    puffs.push({m, t: 0, v: V()});
  }
  const cg = new T.CylinderGeometry(0.0045, 0.0045, 0.022, 10),
    cm = new T.MeshStandardMaterial({color: 0xd9a441, metalness: 1, roughness: 0.28}),
    cases = [];
  for (let i = 0; i < 8; i++) {
    const m = new T.Mesh(cg, cm);
    m.visible = false;
    scene.add(m);
    cases.push({m, t: 0, v: V(), w: V()});
  }
  const VV = a => V(...a);
  async function load(id) {
    if (W[id]) return W[id].p;
    const v = VIEW[id],
      w = (W[id] = {v});
    w.p = (async () => {
      const g = (await loader.loadAsync('fp/' + v.f + '.glb')).scene;
      g.updateMatrixWorld(true);
      const ms = [];
      g.traverse(o => {
        if (o.isMesh) ms.push(o);
      });
      let zmin = 9;
      const q = V(),
        all = [];
      for (const m of ms) {
        const P = m.geometry.attributes.position;
        for (let i = 0; i < P.count; i++) {
          q.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld);
          all.push([q.x, q.y, q.z]);
          zmin = Math.min(zmin, q.z);
        }
      }
      const tip = all.filter(p => p[2] < zmin + 0.008),
        c = tip.reduce((a, p) => [a[0] + p[0], a[1] + p[1]], [0, 0]);
      w.mz = V(c[0] / tip.length, c[1] / tip.length, zmin - 0.004);
      if (v.part)
        for (const m of ms) {
          const s = split(m, v.part);
          if (s) {
            w.part = s;
            break;
          }
        }
      if (typeof v.mag === 'function')
        for (const m of ms) {
          const q = split(m, v.mag);
          if (q) {
            w.mag = q;
            break;
          }
        }
      // O carregador da pistola mora dentro do punho: só aparece fora dele
      if (v.mag === 'caixa') {
        w.mag = new T.Mesh(new T.BoxGeometry(0.017, 0.088, 0.027), new T.MeshStandardMaterial({color: 0x2b2d2f, metalness: 0.8, roughness: 0.45}));
        w.mag.position.set(0, -0.002, 0.006);
        w.mag.rotation.x = -0.24;
        w.mag.visible = false;
        w.dentro = true;
        g.add(w.mag);
      }
      if (v.porta) {
        w.cartucho = new T.Group();
        const c = new T.Mesh(new T.CylinderGeometry(0.0095, 0.0095, 0.046, 12), new T.MeshStandardMaterial({color: 0xa8321f, roughness: 0.55})),
          l = new T.Mesh(new T.CylinderGeometry(0.0102, 0.0102, 0.014, 12), cm);
        c.position.y = 0.007;
        l.position.y = -0.021;
        w.cartucho.add(c, l);
        w.cartucho.rotation.x = -Math.PI / 2;
        w.cartucho.visible = false;
        g.add(w.cartucho);
      }
      if (v.f === 'smg') w.part = ms.find(m => m.material.name === 'Magazine');
      if (v.f === 'shotgun') w.part = ms.find(m => m.material.name === 'Forend');
      if (v.mag === 'part') w.mag = w.part;
      if (w.mag) w.casa = w.mag.position.clone();
      // Quina gasta, risco, veio e parafuso. As peças soltas já foram separadas
      const todas = [...new Set([...ms, w.part, w.mag].filter(m => m && m.geometry))];
      for (const m of todas) {
        m.geometry = quina(m.geometry);
        if (!m.material.transparent) veste(m.material, 'arma');
        for (const k of ['map', 'normalMap', 'roughnessMap']) if (m.material[k]) m.material[k].anisotropy = 8;
      }
      if (v.pf) parafusos(g, todas, v.pf);
      for (const m of ms) m.material.envMapIntensity = 1.25;
      w.g = g;
      g.visible = false;
      hold.add(g);
      w.ok = true;
      return w;
    })();
    return w.p;
  }
  // Passagem sem corte (inertialization): quando o gesto muda de repente, a diferença até o novo lugar se desfaz aos poucos
  const derrete = (n, w = 17) => {
    const antes = new Float32Array(n),
      dif = new Float32Array(n);
    let t = 9,
      tem = false;
    return {
      corta: () => (t = -1),
      antes,
      get vivo() {
        return t < 0.5;
      },
      passa(a, dt) {
        if (t < 0 && tem) for (let i = 0; i < n; i++) dif[i] = antes[i] - a[i];
        if (t < 0) t = tem ? 0 : 9;
        const k = t < 0.45 ? (1 + w * t) * Math.exp(-w * t) : 0;
        t += dt;
        for (let i = 0; i < n; i++) antes[i] = a[i] += dif[i] * k;
        tem = true;
        return a;
      },
    };
  };
  const maoE = derrete(29),
    corpoA = derrete(6);
  const plano = m => [...m.p, ...m.d, ...m.n, ...m.c.flat(), ...m.t, m.ta || 0],
    mistura = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  // Mão esquerda e peças móveis conforme a ação: u de 0 a 1 na recarga, a de 0 a 1 depois de cada tiro
  function hands(w, u, a, dt) {
    const v = w.v,
      re = u > 0 && u < 1,
      qh = hold.getWorldQuaternion(Q()),
      D = d => d.applyQuaternion(qh),
      wb = p => body.localToWorld(VV(p));
    let L = (w.l0 = w.l0 || plano(v.L)),
      fora = 0, // o carregador, de encaixado (0) a fora da tela (1)
      cart = null,
      part = V(),
      rp = [...v.R.p];
    if (re && v.M) {
      const M = (w.m0 = w.m0 || plano(v.M));
      if (v.porta) {
        // Três cartuchos: busca embaixo, encosta na janela e empurra
        const n = 3,
          k = ((u / 0.88) * n) % 1,
          i = Math.floor((u / 0.88) * n),
          B = [...M];
        B[0] -= 0.05;
        B[1] -= 0.26;
        B[2] += 0.1;
        if (u >= 0.88) L = mistura(M, L, ease((u - 0.88) / 0.12));
        else if (k < 0.34) L = mistura(i ? M : L, B, ease(k / 0.34));
        else {
          const q = ease((k - 0.36) / 0.34),
            e = ease((k - 0.74) / 0.16);
          L = mistura(B, M, q);
          L[2] -= 0.045 * e;
          cart = [v.porta[0] + (L[0] - M[0]), v.porta[1] + (L[1] - M[1]) - 0.018 * (1 - e), v.porta[2] + (L[2] - M[2]) + 0.05, e < 1];
        }
      } else {
        fora = u < 0.5 ? ease((u - 0.22) / 0.22) : u < 0.61 ? 1 - 0.86 * ease((u - 0.5) / 0.11) : 0.14 * (1 - ease((u - 0.635) / 0.04));
        const s = V(-0.09 * fora * fora, -0.12 * Math.min(1, fora * 2.2) - 0.24 * fora * fora, 0.03 * fora + 0.07 * fora * fora);
        part.copy(s);
        L = mistura(L, M, ease((u - 0.03) / 0.15) * (1 - ease((u - 0.73) / 0.2)));
        L[0] += s.x;
        L[1] += s.y;
        L[2] += s.z;
      }
    } else if (re) {
      const k = (u * 3) % 1,
        s = u < 0.97 ? 0.55 * win(k, 0.02, 0.42, 0.55, 0.98) : 0;
      L = [...L];
      L[0] -= 0.02 * s;
      L[1] -= 0.55 * s;
      L[2] += 0.3 * s;
    }
    const mag = part.clone();
    let peca = V();
    if (a < 1) {
      const s = v.f;
      if (s === 'pistol' && w.part) peca.z = 0.032 * (a < 0.12 ? a / 0.12 : 1 - ease((a - 0.12) / 0.35));
      if (s === 'shotgun') {
        const b = win(a, 0.22, 0.45, 0.5, 0.8);
        peca.z = 0.085 * b;
        L = [...L];
        L[2] += 0.085 * b;
      }
      if (s === 'sniper') {
        const b = win(a, 0.3, 0.5, 0.55, 0.8);
        peca.z = 0.08 * b;
        const k = win(a, 0.12, 0.3, 0.8, 0.97);
        rp = [rp[0] + 0.04 * k, rp[1] + 0.045 * k, rp[2] - 0.1 * k + 0.08 * b];
      }
    }
    const x = maoE.passa([...L, mag.x, mag.y, mag.z, fora], dt),
      solta = (m, p) => m.position.copy(p.applyQuaternion(m.parent.getWorldQuaternion(Q()).invert().multiply(qh)));
    if (w.part && w.part !== w.mag) solta(w.part, peca);
    if (w.mag) {
      solta(w.mag, V(x[25], x[26], x[27])).add(w.casa);
      if (w.dentro) w.mag.visible = x[28] > 0.02;
    }
    if (w.cartucho) {
      w.cartucho.visible = !!cart && cart[3];
      if (cart) w.cartucho.position.set(cart[0], cart[1], cart[2]);
    }
    // Na recarga a arma vira e o indicador aparecia esticado no ar: ele se fecha com os outros
    const fecha = re ? win(u, 0.01, 0.13, 0.84, 0.98) : 0;
    arms.pose(
      'R',
      wb([0.2, -0.3, 0.02]),
      hold.localToWorld(VV(rp)),
      D(VV(v.R.d)),
      D(VV(v.R.n)),
      fecha ? [v.R.c[0].map((q, i) => q + ([0.62, 1.05, 0.75][i] - q) * fecha), ...v.R.c.slice(1)] : v.R.c,
      v.R.t,
      wb([0.8, -1.2, 0.2]).sub(wb([0.2, -0.2, 0])),
    );
    arms.pose(
      'L',
      wb([-0.14, -0.34, -0.06 - (v.L.o || 0)]),
      hold.localToWorld(V(x[0], x[1], x[2])),
      D(V(x[3], x[4], x[5])),
      D(V(x[6], x[7], x[8])),
      [0, 1, 2, 3].map(i => [x[9 + i * 3], x[10 + i * 3], x[11 + i * 3]]),
      [x[21], x[22], x[23]],
      wb([-0.8, -1.2, 0.2]).sub(wb([-0.2, -0.2, 0])),
      x[24],
    );
  }
  let dirty = true;
  function poe(id, w) {
    for (const k in W) if (W[k].g) W[k].g.visible = k === id;
    st.id = id;
    st.eq = 0;
    // Recarga pedida enquanto a arma antiga descia é da nova: continua. Qualquer outra acaba, sem corte
    if (st.troca !== id) {
      if (st.re) corpoA.corta();
      st.re = 0;
    }
    st.act = 1;
    hold.position.set(...w.v.at);
    hold.rotation.set(0, w.v.yaw, 0);
    hold.scale.setScalar(w.v.s);
    muz.position.copy(w.mz);
    dirty = true;
    st.troca = null;
    maoE.corta();
    maoE.antes.fill(0, 25); // o carregador que estava na mão era o da outra arma
  }
  const api = {
    scene,
    cam,
    W,
    load,
    get id() {
      return st.id;
    },
    get ready() {
      return !!st.id;
    },
    async show(id) {
      st.want = id;
      const w = await load(id);
      if (st.want !== id) return;
      // A arma antiga desce antes de a nova subir
      if (st.id && st.id !== id && st.eq > 0.3) {
        st.troca = id;
        api.cancel();
        return;
      }
      poe(id, w);
    },
    fire() {
      if (st.troca) poe(st.troca, W[st.troca]); // atirou no meio da troca: a nova já está na mão
      const w = W[st.id];
      if (!w) return;
      const v = w.v,
        j = Math.random() - 0.5;
      st.z += v.kick;
      st.xv = (st.xv || 0) + v.up * 27;
      st.r += j * v.up * 0.7;
      st.act = 0;
      st.actT = v.f === 'shotgun' ? 0.75 : v.f === 'sniper' ? 1.1 : 0.16;
      fl = 0.055;
      star.forEach((s, i) => {
        s.material.rotation = Math.random() * 6.283;
        s.scale.setScalar((v.fl * (i ? 1.35 : 0.9) * (0.85 + Math.random() * 0.35)) / v.s);
      });
      tongue.scale.set(1, 1, 1).multiplyScalar((v.fl * (1 + Math.random() * 0.5)) / v.s);
      tongue.rotation.z = Math.random() * 3;
      for (let k = 0; k < (v.kick > 0.08 ? 3 : 1); k++) {
        const p = puffs.find(p => p.t <= 0);
        if (p) {
          p.t = p.T = 0.5 + Math.random() * 0.4;
          hold.localToWorld(p.m.position.copy(w.mz));
          p.v.set((Math.random() - 0.5) * 0.12, 0.07 + Math.random() * 0.08, -0.35 - Math.random() * 0.3);
          p.s = 0.05 + v.fl * 0.35;
          p.m.material.rotation = Math.random() * 6;
        }
      }
      const eject = () => {
        const c = cases.find(c => c.t <= 0);
        if (c && v.ej) {
          c.t = 0.6;
          hold.localToWorld(c.m.position.set(...v.ej));
          c.v.set(0.8 + Math.random() * 0.5, 0.8 + Math.random() * 0.4, 0.05 + Math.random() * 0.3);
          c.w.set(Math.random() * 25, Math.random() * 25, Math.random() * 25);
          c.m.scale.setScalar(v.f === 'pistol' || v.f === 'smg' ? 0.45 : v.f === 'shotgun' ? 1 : 0.68);
        }
      };
      v.f === 'shotgun' ? setTimeout(eject, 260) : v.f === 'sniper' ? setTimeout(eject, 480) : eject();
    },
    reload(sec) {
      st.re = 1e-4;
      st.reT = sec;
    },
    // Errou a recarga ativa: o gesto continua de onde está, mais devagar
    atrasa(s) {
      if (st.re) st.reT = (st.reT * (1 - st.re) + s) / (1 - st.re);
    },
    toss() {
      st.dip = 1;
    },
    aim(v) {
      st.adsT = v ? 1 : 0;
    },
    // Tela pequena: mirando, a arma desce e encolhe, para não tapar o inimigo. Quem marca o tiro é o ponto na tela
    pequena(v) {
      st.peq = v ? 1 : 0;
    },
    get ads() {
      return ease(st.ads);
    },
    // Há clarão de tiro na tela agora
    get clareia() {
      return fl > 0;
    },
    get scope() {
      return !!(W[st.id] && W[st.id].v.scope) && st.ads > 0.85;
    },
    flashLight(v) {
      st.gl = Math.max(st.gl, v);
    },
    ambient(r, g, b) {
      const l = Math.max(0.02, r * 0.3 + g * 0.59 + b * 0.11);
      amb.to.setRGB(r / l, g / l, b / l);
      amb.tl = clamp(Math.pow(l * 2.1, 0.85), 0.22, 1.35);
    },
    cancel() {
      if (st.re) {
        st.re = 0;
        dirty = true;
        maoE.corta();
        corpoA.corta();
      }
    },
    // Onde a boca do cano aparece na tela, para o traço do tiro sair dali
    muzzle(o) {
      const w = W[st.id];
      if (!w) return null;
      hold.updateWorldMatrix(true, false);
      return hold.localToWorld(o.copy(w.mz)).project(cam);
    },
    // andar: {x, z} é a velocidade em relação à câmera, de -1 a 1; fase: metros andados, para o balanço casar com o som do passo
    step(dt, q, aspect, walk = 0, andar = null) {
      if (st.troca && !(st.eq = Math.max(0, st.eq - dt / 0.11))) poe(st.troca, W[st.troca]);
      const w = W[st.id];
      if (!w) return;
      if (cam.aspect !== aspect) {
        cam.aspect = aspect;
        cam.updateProjectionMatrix();
      }
      st.t += dt;
      if (!st.troca) st.eq = Math.min(1, st.eq + dt / 0.32);
      st.dip = Math.max(0, st.dip - dt / 0.4);
      const e = Math.exp(-dt * 13),
        e2 = Math.exp(-dt * 10);
      st.z *= e;
      st.xv = (st.xv || 0) + (-st.x * 260 - (st.xv || 0) * 22) * dt;
      st.x += st.xv * dt;
      st.r *= e2;
      // Peso: a arma fica um pouco para trás no giro, passa do ponto e assenta. Só o modelo se move; o tiro sai sempre do centro da tela
      if (q) {
        if (st.pq) {
          const d = st.pq.clone().invert().multiply(q),
            s = d.w < 0 ? -1 : 1;
          st.vx += d.y * s * 12;
          st.vy += d.x * s * 12;
        }
        st.pq = (st.pq || Q()).copy(q);
      }
      const an = andar || {x: 0, z: 0},
        n = Math.ceil(dt * 120) || 1,
        h = dt / n;
      for (let i = 0; i < n; i++) {
        st.vx += (-st.lx * 150 - st.vx * 15) * h;
        st.vy += (-st.ly * 150 - st.vy * 15) * h;
        st.lx = clamp(st.lx + st.vx * h, -0.11, 0.11);
        st.ly = clamp(st.ly + st.vy * h, -0.09, 0.09);
        // Andar: segue a velocidade com atraso, por mola pouco amortecida
        st.qx += ((an.x - st.px) * 120 - st.qx * 12) * h;
        st.qz += ((an.z - st.pz) * 120 - st.qz * 12) * h;
        st.px += st.qx * h;
        st.pz += st.qz * h;
      }
      st.ads += clamp(st.adsT - st.ads, -dt / 0.16, dt / 0.2);
      const A = ease(st.ads);
      hold.position.set(
        w.v.at[0] * (1 - A),
        w.v.at[1] * (1 - A) - (w.v.sy * w.v.s + 0.004 + (w.v.scope ? 0 : 0.034 * st.peq)) * A,
        w.v.at[2] - (0.02 + (w.v.scope ? 0 : 0.07 * st.peq)) * A,
      );
      hold.rotation.y = w.v.yaw * (1 - A);
      if (st.ads > 0 && st.ads < 1) dirty = true;
      // Luz do ambiente medida na câmera: em quarto escuro a arma escurece e pega a cor da luz
      amb.c.lerp(amb.to, 1 - Math.exp(-dt * 3));
      amb.l += (amb.tl - amb.l) * (1 - Math.exp(-dt * 3));
      hemi.color.copy(amb.c);
      hemi.intensity = 0.75 * amb.l;
      sun.color.copy(amb.c);
      sun.intensity = 1.7 * amb.l;
      if (Math.abs(amb.l - (amb.e || 0)) > 0.02) {
        amb.e = amb.l;
        kick.traverse(o => {
          if (o.isMesh && o.material.isMeshStandardMaterial) o.material.envMapIntensity = 1.2 * amb.l;
        });
      }
      // Passos: o balanço segue o movimento real do celular
      st.wa += (walk - st.wa) * (1 - Math.exp(-dt * 6));
      st.wp = andar ? (andar.fase * Math.PI) / 1.25 : st.wp + dt * (7 + st.wa * 5);
      const wb1 = st.wa * (1 - A * 0.75),
        bx = Math.sin(st.wp) * 0.011 * wb1,
        by = -Math.abs(Math.cos(st.wp)) * 0.013 * wb1;
      st.gl *= Math.exp(-dt * 11);
      let u = 0;
      if (st.re) {
        st.re += dt / st.reT;
        if (st.re >= 1) {
          st.re = 0;
          dirty = true;
        }
        u = st.troca ? 0 : st.re; // a antiga só desce
      }
      if (st.act < 1) {
        st.act = Math.min(1, st.act + dt / st.actT);
      }
      // Correndo, a arma desce atravessada no corpo; agachado, fecha um pouco; no pulo, atrasa
      st.co = (andar && andar.corre ? ease(andar.corre) : 0) * (1 - A) * (1 - (u ? win(u, 0.02, 0.15, 0.85, 1) : 0) * 0.8);
      st.ba = andar && andar.baixo ? ease(andar.baixo) * (1 - A) : 0;
      st.voo = (st.voo || 0) + ((andar && andar.ar ? clamp(-andar.vh * 0.0075, -0.03, 0.034) : 0) - (st.voo || 0)) * (1 - Math.exp(-dt * 14));
      const tilt = u ? win(u, 0.02, 0.2, 0.78, 0.98) : 0,
        jolt = u ? win(u, 0.635, 0.665, 0.67, 0.78) - 0.5 * win(u, 0.2, 0.24, 0.26, 0.34) : 0,
        work = st.act < 1 && st.actT > 0.5 ? win(st.act, 0.1, 0.35, 0.65, 1) : 0,
        dn = 1 - ease(st.eq),
        thr = Math.sin(Math.PI * ease(st.dip));
      const leve = 1 - 0.88 * A, // mirando, a alça de mira é a referência: quase não atrasa
        rl = w.v.f === 'pistol' ? 0.95 : w.v.rl === 'pente' ? 1 : 0.7,
        x = corpoA.passa(
          [
            piv.x + Math.sin(st.t * 1.1) * 0.0015 * (1 - A) + bx * (1 + 2.6 * st.co) - st.px * 0.012 * leve - tilt * 0.055 * rl + st.co * 0.015 - st.ba * 0.012,
            piv.y + Math.sin(st.t * 1.7) * 0.0018 * (1 - A * 0.8) + by * (1 + 1.5 * st.co) + st.co * 0.02 + st.ba * 0.008 + st.voo * leve - dn * 0.26 + tilt * 0.03 * rl - thr * 0.16 + jolt * 0.009 - Math.abs(st.qz) * 0.0012 * leve,
            piv.z + st.z + st.pz * -0.012 * leve,
            st.x * (1 - A * 0.55) - st.ly * leve - dn * 0.7 + tilt * 0.24 * rl - thr * 0.5 + jolt * 0.035 + work * 0.04 + st.qz * 0.0035 * leve - st.co * 0.11 - st.voo * 1.6 * leve,
            -st.lx * leve + tilt * -0.12 + st.co * 0.46 + Math.sin(st.wp) * 0.05 * st.co,
            st.r - st.lx * 0.7 * leve - st.px * 0.05 * leve + Math.sin(st.wp) * 0.02 * wb1 - tilt * 0.4 * rl + work * 0.1 + st.co * 0.3 + st.ba * 0.07,
          ],
          dt,
        );
      kick.position.set(x[0], x[1], x[2]);
      kick.rotation.set(x[3], x[4], x[5]);
      kick.updateMatrixWorld(true);
      if (dirty || u || st.act < 1 || maoE.vivo) {
        hands(w, u, st.act, dt);
        dirty = st.act < 1 || u > 0 || maoE.vivo; // mais uma vez depois do fim: a peça termina no lugar exato
      }
      fl = Math.max(0, fl - dt);
      const on = fl > 0;
      muz.visible = true;
      star.forEach(s => (s.visible = on));
      tongue.visible = on;
      glow.intensity = (on ? 1.6 : 0) + st.gl;
      for (const p of puffs) {
        if (p.t <= 0) {
          p.m.visible = false;
          continue;
        }
        p.t -= dt;
        const k = 1 - p.t / p.T;
        p.m.visible = p.t > 0;
        p.v.multiplyScalar(Math.exp(-dt * 3));
        p.m.position.addScaledVector(p.v, dt);
        p.m.scale.setScalar(p.s * (1 + k * 2.6));
        p.m.material.opacity = 0.42 * (1 - k) * Math.min(1, k * 8);
        p.m.material.color.setRGB(0.81, 0.79, 0.76).multiplyScalar(clamp(amb.l * 0.8, 0.12, 1));
      }
      for (const c of cases) {
        if (c.t <= 0) {
          c.m.visible = false;
          continue;
        }
        c.t -= dt;
        c.m.visible = c.t > 0;
        c.v.y -= 4.5 * dt;
        c.m.position.addScaledVector(c.v, dt);
        c.m.rotation.x += c.w.x * dt;
        c.m.rotation.y += c.w.y * dt;
        c.m.rotation.z += c.w.z * dt;
      }
    },
    // Miniatura de perfil para o menu
    thumb(R, id, env) {
      const w = W[id],
        sc = new T.Scene(),
        g = w.g.clone(true),
        b = new T.Box3();
      g.visible = true;
      sc.environment = env;
      const l = new T.DirectionalLight(0xffffff, 3);
      l.position.set(3, 3, 1);
      sc.add(l, g, new T.HemisphereLight(0xffffff, 0x888888, 1.4));
      b.setFromObject(g);
      const z = b.getSize(V()),
        c = b.getCenter(V()),
        h = Math.max(z.z / 2.6, z.y) * 0.53,
        k = new T.OrthographicCamera(-h * 2.6, h * 2.6, h, -h, 0.01, 10);
      k.position.copy(c).add(V(4, 0.3, 0));
      k.lookAt(c);
      R.render(sc, k);
      return R.domElement.toDataURL();
    },
  };
  return api;
}
