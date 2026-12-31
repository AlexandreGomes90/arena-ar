// Inimigos: soldado realista (Microsoft Rocketbox, MIT) segurando as mesmas armas do jogador.
import * as T from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {makeArms, VIEW, ADD} from './fp.js?v=24';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Como cada arma fica no corpo: posição da empunhadura e do ombro
const HOLD = {
  Pistol_2: [0.03, 1.42, -0.42],
  SMG_2: [0.1, 1.39, -0.25],
  AR_3: [0.105, 1.4, -0.2],
  AR_1: [0.105, 1.39, -0.2],
  Sniper_1: [0.105, 1.4, -0.2],
  Grenade_1: [0.13, 1.42, -0.2],
};
// Junta a armadura em duas malhas, placas e luzes, cada peça presa a um osso só: dois desenhos por inimigo em vez de onze
const juntas = new Map();
function armadura(cena, ossos) {
  if (juntas.has(cena)) return juntas.get(cena);
  const r = {},
    partes = []; // cada peça com o seu osso: é onde o tiro confere
  cena.updateMatrixWorld(true);
  cena.traverse(o => {
    if (!o.isMesh) return;
    const osso = (/^peca_/.test(o.parent.name) ? o.parent : o).name.replace(/^peca_|_\d+$/g, ''),
      // O quadril do corpo não move a pele: quem move é a bacia
      i = ossos.findIndex(b => b.name === (osso === 'Hips' ? 'Bip01_Pelvis' : osso)),
      g = o.geometry.clone().applyMatrix4(o.matrixWorld),
      n = g.attributes.position.count,
      peso = new Float32Array(n * 4);
    if (i < 0) throw new Error('Armadura sem osso: ' + osso);
    partes.push([i, o.geometry.clone().applyMatrix4(o.matrixWorld)]);
    for (let v = 0; v < n; v++) peso[v * 4] = 1;
    g.setAttribute('skinIndex', new T.BufferAttribute(new Uint16Array(n * 4).map((_, v) => (v % 4 ? 0 : i)), 4));
    g.setAttribute('skinWeight', new T.BufferAttribute(peso, 4));
    const q = (r[o.material.name] = r[o.material.name] || {m: o.material, l: []});
    q.l.push(g);
  });
  for (const q of Object.values(r)) {
    q.g = mergeGeometries(q.l);
    q.g.computeBoundingSphere();
    delete q.l;
  }
  const tudo = {malhas: r, partes};
  juntas.set(cena, tudo);
  return tudo;
}
export function soldierKit(gltf, fp) {
  // O avanço do passo sai da animação: quem move o inimigo é o jogo
  for (const c of gltf.animations)
    for (const t of c.tracks)
      if (t.name.endsWith('.position'))
        for (let i = 0; i < t.values.length; i += 3) {
          t.values[i] = 0;
          t.values[i + 2] = 0;
        }
  const clip = n => gltf.animations.find(a => a.name === n),
    blob = (() => {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const g = c.getContext('2d'),
        r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      r.addColorStop(0, 'rgba(0,0,0,.85)');
      r.addColorStop(0.45, 'rgba(0,0,0,.45)');
      r.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = r;
      g.fillRect(0, 0, 64, 64);
      return new T.CanvasTexture(c);
    })(),
    blobG = new T.PlaneGeometry(1, 1),
    glow = (() => {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const g = c.getContext('2d');
      g.translate(32, 32);
      for (let i = 0; i < 9; i++) {
        g.rotate(0.7);
        const q = g.createLinearGradient(0, 0, 30, 0);
        q.addColorStop(0, 'rgba(255,220,150,.8)');
        q.addColorStop(1, 'rgba(255,110,20,0)');
        g.fillStyle = q;
        g.beginPath();
        g.moveTo(0, -4);
        g.lineTo(18 + Math.random() * 13, 0);
        g.lineTo(0, 4);
        g.fill();
      }
      const r = g.createRadialGradient(0, 0, 0, 0, 0, 18);
      r.addColorStop(0, 'rgba(255,250,225,1)');
      r.addColorStop(1, 'rgba(255,140,40,0)');
      g.fillStyle = r;
      g.fillRect(-32, -32, 64, 64);
      const t = new T.CanvasTexture(c);
      t.colorSpace = T.SRGBColorSpace;
      return t;
    })();
  // cor: farda, colete e capacete; k: tamanho do corpo
  return function make({
    cor = [0x8a9070, 0x5c6150, 0x5c6150],
    arma = 'AR_3',
    k = 1,
    ghost = null,
    luz = 0xff7a3c,
    pecas = null, // armadura rígida, feita em ferramentas/pecas/pecas.py: uma malha por osso
    mascara = null, // cor da máscara que cobre nariz e boca
    guardada = false, // a armadura vem escondida: g.veste(true) troca o corpo comum por ela
  } = {}) {
    const g = new T.Group();
    g.rotation.order = 'YXZ';
    const mats = [],
      capacete = [],
      placas = [], // malhas da armadura
      acesas = [], // luzes: somem com o corpo, mas não escurecem com o lugar
      rig = {scene: clone(gltf.scene)},
      A = makeArms(rig),
      body = A.root;
    g.add(body);
    rig.scene.traverse(o => {
      if (!o.isMesh) return;
      o.castShadow = !ghost;
      o.receiveShadow = false;
      if (ghost) {
        o.material = ghost;
        return;
      }
      const m = (o.material = o.material.clone()),
        n = m.name;
      // A armadura traz o próprio capacete
      if (pecas && /helmet/.test(n)) {
        capacete.push(o);
        o.visible = guardada;
      }
      m.color.set(
        /head/.test(n) ? cor[3] || cor[1] : /body/.test(n) ? cor[0] : /helmet/.test(n) ? cor[2] : cor[1],
      );
      m.roughness = /helmet/.test(n) ? 0.7 : 0.92;
      m.envMapIntensity = 0.75;
      if (/head/.test(n)) m.normalScale.setScalar(0.55);
      mats.push([m, m.color.clone(), 0.75]);
    });
    const bone = n => rig.scene.getObjectByName(n),
      chest = bone('Chest'),
      gun = new T.Group();
    body.add(gun);
    let luzes = null,
      oculos = null;
    if (pecas && !ghost) {
      let pele = null;
      rig.scene.traverse(o => (pele = pele || (o.isSkinnedMesh && o)));
      const m = {},
        {malhas, partes} = armadura(pecas, pele.skeleton.bones);
      for (const [nome, geo] of Object.entries(malhas)) {
        const q = new T.SkinnedMesh(geo.g, (m[nome] = geo.m.clone()));
        q.name = 'peca';
        q.position.copy(pele.position);
        q.quaternion.copy(pele.quaternion);
        q.scale.copy(pele.scale);
        q.castShadow = nome === 'pecas';
        q.bind(pele.skeleton, pele.bindMatrix);
        // Folga para o corpo agachado ou caindo não sumir na beira da tela
        q.boundingSphere = geo.g.boundingSphere.clone();
        q.boundingSphere.radius *= 1.5;
        pele.parent.add(q);
        placas.push(q);
      }
      m.pecas.envMapIntensity = 0.9;
      m.luz.emissive.set(luz);
      m.luz.emissiveIntensity = 1.6;
      mats.push([m.pecas, m.pecas.color.clone(), 0.9]);
      acesas.push(m.luz);
      luzes = m.luz;
      // Tiro na armadura que não passou pelo corpo: devolve a distância, ou infinito. Só se usa depois de o corpo falhar
      const alvo = new T.Mesh(partes[0][1], m.pecas),
        raio = new T.Raycaster();
      g.placa = (o, d, max) => {
        if (!placas[0].visible) return Infinity;
        g.updateMatrixWorld(true);
        raio.set(o, d);
        let perto = max;
        for (const [i, geo] of partes) {
          alvo.geometry = geo;
          alvo.matrixWorld.multiplyMatrices(pele.skeleton.bones[i].matrixWorld, pele.skeleton.boneInverses[i]).multiply(pele.bindMatrix);
          raio.far = perto;
          for (const q of raio.intersectObject(alvo, false)) perto = Math.min(perto, q.distance);
        }
        return perto < max ? perto : Infinity;
      };
    }
    if ((!pecas || guardada) && !ghost) {
      // Óculos com a cor do tipo de inimigo: cobre o rosto e ajuda a achar o alvo no escuro
      const hb = bone('Head'),
        G = new T.Group(),
        eye = (o =>
          V()
            .addVectors(bone('Bip01_REye').getWorldPosition(V()), bone('Bip01_LEye').getWorldPosition(o))
            .multiplyScalar(0.5))(V());
      rig.scene.updateMatrixWorld(true);
      const lens = new T.Mesh(
          new T.CylinderGeometry(0.092, 0.088, 0.052, 20, 1, false, Math.PI - 1.02, 2.04),
          new T.MeshStandardMaterial({
            color: 0x101214,
            roughness: 0.12,
            metalness: 0.5,
            emissive: luz,
            emissiveIntensity: 0.7,
          }),
        ),
        rim = new T.Mesh(
          new T.CylinderGeometry(0.0905, 0.0865, 0.07, 20, 1, false, Math.PI - 1.1, 2.2),
          new T.MeshStandardMaterial({color: 0x17191a, roughness: 0.8}),
        );
      G.add(rim, lens);
      if (mascara !== null) {
        const pano = new T.MeshStandardMaterial({color: mascara, roughness: 0.85}),
          concha = new T.Mesh(new T.CylinderGeometry(0.089, 0.071, 0.098, 22, 1, false, Math.PI - 1.35, 2.7), pano),
          filtro = new T.Mesh(new T.CylinderGeometry(0.021, 0.024, 0.018, 14), pano);
        concha.position.set(0, -0.078, 0.002);
        filtro.position.set(0, -0.086, -0.083);
        filtro.rotation.x = Math.PI / 2 - 0.16;
        G.add(concha, filtro);
        mats.push([pano, pano.color.clone(), 1]);
      }
      G.position.copy(eye).add(V(0, 0.002, 0.036));
      body.add(G);
      G.updateMatrixWorld(true);
      hb.attach(G);
      oculos = G;
      mats.push([rim.material, rim.material.color.clone(), 1]);
      g.lens = lens.material;
      acesas.push(lens.material);
    }
    // Com e sem armadura, no mesmo corpo
    g.veste = v => {
      if (!placas.length) return;
      placas.forEach(q => (q.visible = v));
      capacete.forEach(q => (q.visible = !v));
      if (oculos) oculos.visible = !v;
      g.lens = v ? luzes : oculos.children[1].material;
    };
    // Cor das placas e das luzes. As placas saem claras do modelo para isto
    g.tinge = (placa, luz) => {
      const m = mats.find(q => q[0] === placas[0].material);
      m[1].set(placa);
      m[0].color.copy(m[1]);
      luzes.color.set(luz).multiplyScalar(0.4);
      luzes.emissive.set(luz);
      g.lit = -1;
    };
    if (pecas && !ghost) g.lens = luzes;
    if (pecas && guardada && !ghost) g.veste(false);
    body.scale.setScalar(k);
    const mix = new T.AnimationMixer(rig.scene),
      walk = mix.clipAction(clip('walk')),
      run = mix.clipAction(clip('run'));
    let wW = 0,
      wR = 0,
      t = Math.random() * 9,
      hit = 0,
      kick = 0,
      pitch = 0;
    const legs = ['ThighL', 'CalfL', 'FootL', 'ThighR', 'CalfR', 'FootR', 'Spine0', 'Spine1', 'Hips']
      .map(n => {
        const b = bone(n);
        return b && [b, b.quaternion.clone(), b.position.clone()];
      })
      .filter(Boolean);
    const rest = () =>
        legs.forEach(([b, q, p]) => {
          b.quaternion.copy(q);
          b.position.copy(p);
        }),
      chestQ = chest.quaternion.clone(),
      headB = bone('Head'),
      headQ = headB.quaternion.clone(),
      ax = new T.Quaternion(),
      XX = V(1, 0, 0);
    walk.play();
    run.play();
    walk.setEffectiveWeight(0);
    run.setEffectiveWeight(0);
    const flash = new T.Sprite(
      new T.SpriteMaterial({map: glow, transparent: true, depthWrite: false, toneMapped: false, ...ADD}),
    );
    flash.visible = false;
    let braco = null,
      erguido = false;
    g.mao = o => A.S.L.f[1][0].getWorldPosition(o);
    let fl = 0,
      muz = V(0, 0.05, -0.6);
    const sh = new T.Mesh(
      blobG,
      new T.MeshBasicMaterial({map: blob, transparent: true, depthWrite: false, toneMapped: false}),
    );
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.012;
    sh.renderOrder = -0.3;
    sh.scale.set(1.05 * k, 0.85 * k, 1);
    sh.visible = !ghost;
    g.add(sh);
    // Empunha a arma: mãos na posição certa de cada modelo, tudo preso ao tronco
    g.arm = async id => {
      const w = await fp.load(id).then(() => fp.W[id]),
        v = VIEW[id];
      rest();
      chest.quaternion.copy(chestQ);
      const keep = [g.position.clone(), g.rotation.clone(), g.scale.clone(), g.parent, body.scale.x];
      g.position.set(0, 0, 0);
      g.rotation.set(0, 0, 0);
      g.scale.setScalar(1);
      body.scale.setScalar(1);
      if (keep[3]) keep[3].remove(g);
      if (gun.parent !== body) body.attach(gun);
      gun.clear();
      gun.position.set(...HOLD[id]);
      gun.rotation.set(0, 0.04, 0);
      gun.scale.setScalar(1);
      const m = w.g.clone(true);
      m.visible = true;
      m.traverse(o => {
        if (!o.isMesh) return;
        o.frustumCulled = false;
        o.castShadow = !ghost;
        if (ghost) {
          o.material = ghost;
          return;
        }
        const c = (o.material = o.material.clone());
        mats.push([c, c.color.clone(), 1]);
      });
      gun.add(m, flash);
      muz = w.mz.clone();
      flash.position.copy(muz).add(V(0, 0, -0.06));
      g.updateMatrixWorld(true);
      const H = p => gun.localToWorld(V(...p)),
        D = d => V(...d).applyQuaternion(gun.getWorldQuaternion(new T.Quaternion())),
        at = s => A.S[s].U.getWorldPosition(V());
      A.pose('R', at('R'), H(v.R.p), D(v.R.d), D(v.R.n), v.R.c, v.R.t, V(0.9, -1, 0.25));
      A.pose('L', at('L'), H(v.L.p), D(v.L.d), D(v.L.n), v.L.c, v.L.t, V(-0.7, -1, 0.1));
      chest.attach(gun);
      body.scale.setScalar(keep[4]);
      g.position.copy(keep[0]);
      g.rotation.copy(keep[1]);
      g.scale.copy(keep[2]);
      if (keep[3]) keep[3].add(g);
      g.weapon = id;
      braco = A.S.L.U.quaternion.clone();
      g.lit = -1;
      return g;
    };
    // Onde o tiro pega: cada parte segue o osso animado, então vale agachado, andando ou com o braço erguido. [parte, de, até, raio]
    const osso = n => bone(n).getWorldPosition(V());
    g.corpo = () => {
      g.updateMatrixWorld(true);
      const h = osso('Head'),
        p = osso('Neck'),
        q = osso('Hips'),
        cima = h.clone().sub(p).normalize(),
        o = [
          // O osso da cabeça fica na nuca: o meio do capacete está 9 cm acima
          ['cabeca', h.clone().addScaledVector(cima, 0.03 * k), h.clone().addScaledVector(cima, 0.13 * k), 0.135 * k],
          ['tronco', q, osso('Chest'), 0.19 * k],
          ['tronco', osso('Chest'), p, 0.17 * k],
          ['tronco', osso('UpperArmL'), osso('UpperArmR'), 0.1 * k],
        ];
      for (const s of ['L', 'R']) {
        const c = osso('LowerArm' + s),
          j = osso('Calf' + s);
        o.push(['braco', osso('UpperArm' + s), c, 0.07 * k], ['braco', c, osso('Wrist' + s), 0.06 * k]);
        o.push(['perna', osso('Thigh' + s), j, 0.105 * k], ['perna', j, osso('Foot' + s), 0.08 * k]);
      }
      return o;
    };
    g.muzzle = o => gun.localToWorld(o.copy(muz));
    g.fire = () => {
      fl = 0.06;
      kick = 1;
      flash.material.rotation = Math.random() * 6;
      flash.scale.setScalar(0.3 + Math.random() * 0.16);
    };
    g.flinch = v => {
      hit = Math.max(hit, v);
    };
    // Luz medida na câmera, no ponto da imagem em que o inimigo aparece
    g.light = (l, c) => {
      if (Math.abs(l - (g.lit || 0)) < 0.015) return;
      g.lit = l;
      for (const [m, b, e] of mats) {
        m.color.copy(b).multiplyScalar(l);
        if (c) m.color.multiply(c);
        m.envMapIntensity = e * l;
      }
      sh.material.opacity = clamp(0.35 + l * 0.5, 0.35, 0.85);
    };
    g.fade = v => {
      for (const m of [...mats.map(q => q[0]), ...acesas]) {
        // Sem o aviso, o motor segue com o programa opaco e o corpo não some: as duas formas já saem prontas do aquece.js
        if (m.transparent !== v < 1) {
          m.transparent = v < 1;
          m.needsUpdate = true;
        }
        m.opacity = v;
        m.depthWrite = v > 0.5;
      }
      sh.material.opacity = 0.7 * v;
      sh.scale.set(1.05 * k, 0.85 * k, 1);
    };
    // speed em m/s; dead de 0 a 1 é a queda; low é agachar
    g.step = (dt, speed, {dead = 0, aim = 0, low = 0, ergue = 0} = {}) => {
      t += dt;
      const go = dead ? 0 : speed,
        f = 1 - Math.exp(-dt * 9),
        r = clamp((go - 1.5) / 0.7, 0, 1),
        w = clamp(go / 0.35, 0, 1);
      wW += (w * (1 - r) - wW) * f;
      wR += (w * r - wR) * f;
      walk.setEffectiveWeight(wW);
      run.setEffectiveWeight(wR);
      walk.setEffectiveTimeScale(clamp(go / (1.35 * k), 0.5, 1.6));
      run.setEffectiveTimeScale(clamp(go / (2.6 * k), 0.6, 1.4));
      rest();
      mix.update(dt);
      const idle = 1 - Math.min(1, wW + wR);
      hit = Math.max(0, hit - dt * 4);
      kick *= Math.exp(-dt * 16);
      pitch += (aim - pitch) * f;
      const tw = (b, x, y = 0, z = 0) => {
        b.quaternion.multiply(ax.setFromEuler(new T.Euler(x, y, z)));
      };
      const w0 = (b, axis, a) => {
        const p = b.parent.getWorldQuaternion(new T.Quaternion()),
          G = body.getWorldQuaternion(new T.Quaternion()),
          n = axis.clone().applyQuaternion(G).applyQuaternion(p.invert());
        b.quaternion.premultiply(ax.setFromAxisAngle(n, a));
      };
      chest.quaternion.copy(chestQ);
      headB.quaternion.copy(headQ);
      w0(bone('Spine0'), XX, Math.sin(t * 1.7) * 0.012 * idle - low * 0.25 + dead * 0.3);
      w0(chest, XX, pitch + kick * 0.05 + hit * 0.22 - 0.04);
      if (hit) w0(chest, V(0, 1, 0), hit * 0.18);
      // Braço esquerdo erguido, para arremessar
      if (braco && (ergue > 0.01 || erguido)) {
        const U = A.S.L.U;
        U.quaternion.copy(braco);
        w0(U, XX, ergue * 1.75);
        erguido = ergue > 0.01;
      }
      const kn = Math.max(low, idle * 0.12, dead * 0.3);
      if (kn > 0.01)
        for (const s of ['L', 'R']) {
          const q = kn * (s === 'L' ? 1 : 0.75);
          w0(bone('Thigh' + s), XX, q * 0.85);
          w0(bone('Calf' + s), XX, -q * 1.5);
          w0(bone('Foot' + s), XX, q * 0.65);
        }
      if (kn > 0.01) {
        const h = bone('Hips');
        // Coxa e canela dobradas encurtam a perna: o quadril desce o mesmo tanto, e o pé fica no chão
        h.position.y -= 0.42 * (2 - Math.cos(kn * 0.75) - Math.cos(kn * 0.57));
      }
      fl = Math.max(0, fl - dt);
      flash.visible = fl > 0;
    };
    if (ghost) sh.visible = false;
    return g;
  };
}
