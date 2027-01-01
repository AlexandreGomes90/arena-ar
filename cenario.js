// Locais de combate: peças com textura real e luz calculada antes, para rodar leve no celular
import {TX} from './jogo/textos.js?v=24';
import * as T from 'three';
import {BRILHA, TAPA} from './jogo/base.js?v=24';
const M = {
  piso: ['concrete036', 0.62, 0, 1, 1],
  pisog: ['concrete036', 0.42, 0, 0.62, 0.6],
  tijolo: ['bricks097', 0.9, 0, 0.9, 1.3],
  tijolo2: ['bricks085', 0.9, 0, 0.7, 1.2],
  chapa: ['corrugatedsteel005', 0.5, 0.35, 0.9, 1],
  ripa: ['corrugatedsteel009', 0.5, 0.35, 1.25, 1.6],
  ripav: ['corrugatedsteel009', 0.5, 0.35, 1.25, 1.6],
  metal: ['metalplates008', 0.45, 0.5, 0.8, 1],
  metale: ['metalplates004', 0.5, 0.5, 1, 1],
  reboco: ['plaster007', 0.92, 0, 0.85, 1],
  reboco2: ['paintedplaster006', 0.92, 0, 0.7, 1],
  concreto: ['concrete034', 0.85, 0, 0.85, 1],
  madeira: ['planks039', 0.85, 0, 0.85, 1.2],
  liso: ['paintedplaster017', 0.6, 0, 1, 0.5],
  asfalto: ['asphalt031', 0.55, 0, 0.55, 1],
  pedra: ['pavingstones150', 0.7, 0, 0.75, 1.3],
  fachada: ['facade018a', 0.6, 0, 0.75, 1],
  // Só nos locais do portal: tinta sobre concreto e lona
  tinta: ['paintedplaster017', 0.7, 0, 1, 0.6],
  lona: ['paintedplaster017', 0.82, 0, 1, 0.9],
};
const C0 = T.ShaderChunk,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Desliga as luzes dos personagens nas peças fixas: a luz delas já está pronta na textura
const noLights = C0.lights_fragment_begin
  .replace(/NUM_(POINT|SPOT|DIR|RECT_AREA|HEMI)_LIGHTS > 0/g, '0 > 0')
  .replace('getAmbientLightIrradiance( ambientLightColor )', 'vec3( 0.0 )');
const maps = `
  vec4 lmT = texture2D( lightMap, vLightMapUv ); vec3 lmD = texture2D( tDir, vLightMapUv ).xyz * 2.0 - 1.0; vec3 lmV = normalize( ( viewMatrix * vec4( lmD, 0.0 ) ).xyz );
  float lmF = clamp( ( dot( normal, lmV ) + .3 ) / ( max( dot( nonPerturbedNormal, lmV ), 0.0 ) + .3 ), .25, 1.9 );
  irradiance += lmT.rgb * lightMapIntensity * lmF; float lmL = dot( lmT.rgb, vec3( .3, .59, .11 ) ) * lightMapIntensity / PI;
  radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness ) * clamp( lmL * uEsp, 0.0, 1.0 );
  for ( int i = 0; i < 2; i ++ ) { vec3 cd = ( viewMatrix * vec4( uCla[ i ].xyz, 1.0 ) ).xyz + vViewPosition; float cq = dot( cd, cd );
    irradiance += vec3( 1.0, .62, .3 ) * uCla[ i ].w * ( max( dot( normal, cd ) * inversesqrt( cq ), 0.0 ) + .12 ) / ( cq + .5 ); }`;
// Clarão de tiro e de explosão nas paredes: duas luzes de mentira no próprio desenho da parede, sem luz nova na cena.
// Lugar 0: arma do jogador. Lugar 1: inimigos e explosões. Quem pede menos movimento no aparelho não recebe o piscar
const uCla = {value: [new T.Vector4(0, 0, 0, 0), new T.Vector4(0, 0, 0, 0)]},
  apaga = [0, 0];
export const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
export function clarao(i, p, forca, dura = 0.05) {
  const c = uCla.value[i];
  if (calmo || forca < c.w) return;
  c.set(p.x, p.y, p.z, forca);
  apaga[i] = 1 / dura;
}
export const forcaClarao = i => uCla.value[i].w;
// Quanto os dois clarões iluminam um ponto: para os inimigos, que não usam o desenho das paredes
export const claraoEm = (x, y, z) =>
  uCla.value.reduce((s, c) => (c.w ? s + c.w / ((c.x - x) ** 2 + (c.y - y) ** 2 + (c.z - z) ** 2 + 0.8) : s), 0);
// Do que é feita cada superfície, para a marca, a lasca e o som do tiro
const FEITO = {madeira: 'madeira', tijolo: 'tijolo', tijolo2: 'tijolo'};
for (const m of ['chapa', 'ripa', 'ripav', 'metal', 'metale', 'liso']) FEITO[m] = 'metal';
export function stepClarao(dt) {
  uCla.value.forEach((c, i) => (c.w = c.w < 0.05 ? 0 : c.w * Math.exp(-dt * apaga[i])));
}
export function createPlaces(R, quality) {
  const L = new T.TextureLoader(),
    cache = {},
    url = f => 'locais/' + f;
  let now = null;
  const tex = (f, srgb, rep = true, an = 4) =>
    cache[f] ||
    (cache[f] = L.loadAsync(url(f)).then(t => {
      if (srgb) t.colorSpace = T.SRGBColorSpace;
      if (rep) t.wrapS = t.wrapT = T.RepeatWrapping;
      t.anisotropy = an;
      return t;
    }).catch(e => {
      delete cache[f]; // falhou a rede: a próxima tentativa baixa de novo
      throw e;
    }));
  // Arquivos de cada local, todos ao mesmo tempo. Um de cada vez, a rua levava uma ida e volta à rede por material
  const baixas = {};
  // O arquivo maior conta aos poucos, para a barra andar também em rede lenta
  async function aosPoucos(r, conta) {
    const total = +r.headers.get('content-length');
    if (!total || !r.body || !r.body.getReader) return r.arrayBuffer();
    const le = r.body.getReader(),
      partes = [];
    let n = 0;
    for (let q; !(q = await le.read()).done; conta(Math.min(0.95, n / total))) {
      partes.push(q.value);
      n += q.value.length;
    }
    conta(0); // daqui em diante ele entra na conta dos prontos
    const b = new Uint8Array(n);
    partes.reduce((i, p) => (b.set(p, i), i + p.length), 0);
    return b.buffer;
  }
  function baixa(nome) {
    if (baixas[nome]) return baixas[nome].tudo;
    const q = (baixas[nome] = {feitos: 0, total: 0, bin: 0}),
      conta = p => {
        q.total++;
        return p.then(v => (q.feitos++, v));
      };
    q.tudo = (async () => {
      const resto = [
          conta(L.loadAsync(url(nome + '-luz.jpg?v=24'))),
          conta(L.loadAsync(url(nome + '-dir.jpg?v=24'))),
          conta(tex('sinais' + TX.placas + (TX.folha || '.png') + '?v=24', true, false)),
        ],
        bin = conta(
          fetch(url(nome + '.bin?v=24')).then(r => {
            if (!r.ok) throw Error('local ' + nome);
            return aosPoucos(r, v => (q.bin = v));
          }),
        );
      resto.forEach(p => p.catch(() => {})); // se o primeiro falhar, os outros não viram erro solto
      const buf = await bin,
        n = new Uint32Array(buf, 0, 1)[0],
        h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
      for (const {m} of h.grupos) {
        if (m === 'neon') resto.push(conta(tex('neon' + TX.placas + '.jpg?v=24', true, false)));
        if (M[m]) resto.push(conta(tex('t/' + M[m][0] + '.jpg', true)), conta(tex('t/' + M[m][0] + '-n.jpg', false)));
        if (m === 'fachada') resto.push(conta(tex('t/janelas.jpg', true)));
      }
      const [luz, dir, sinais] = await Promise.all(resto);
      return {buf, base: 4 + n, h, luz, dir, sinais};
    })().catch(e => {
      delete baixas[nome];
      throw e;
    });
    return q.tudo;
  }
  async function load(nome) {
    const {buf, base, h, luz, dir, sinais} = await baixa(nome),
      g = new T.Group(),
      gls = new T.Group(),
      uEsp = {value: h.espelho ? 2.2 : 1.1};
    g.add(gls);
    luz.colorSpace = T.SRGBColorSpace;
    luz.channel = 1;
    for (const t of [luz, dir]) {
      t.generateMipmaps = false;
      t.minFilter = T.LinearFilter;
    }
    const mats = [];
    for (const q of h.grupos) {
      const geo = new T.BufferGeometry(),
        A = (o, C, s, k) => new T.BufferAttribute(new C(buf, base + o, q.n * s), s === 4 && k ? 4 : s, !!k);
      geo.setAttribute('position', A(q.p, Float32Array, 3));
      geo.setAttribute('normal', A(q.nm, Int8Array, 4, 1));
      geo.setAttribute('uv', A(q.uv, Float32Array, 2));
      geo.setAttribute('uv1', A(q.l, Float32Array, 2));
      geo.setAttribute('color', A(q.c, Uint8Array, 4, 1));
      if (q.e !== undefined) geo.setAttribute('borda', A(q.e, Uint16Array, 4)); // milímetros até as quinas: só nos locais do portal
      geo.setIndex(new T.BufferAttribute(new Uint16Array(buf, base + q.ix, q.i), 1));
      let m;
      if (q.m === 'luz') m = new T.MeshBasicMaterial({vertexColors: true, color: new T.Color(1.5, 1.5, 1.5)});
      else if (q.m === 'neon')
        m = new T.MeshBasicMaterial({
          map: await tex('neon' + TX.placas + '.jpg?v=24', true, false),
          blending: T.AdditiveBlending,
          transparent: true,
          depthWrite: false,
          color: new T.Color(1.35, 1.35, 1.35),
        });
      else {
        const s = q.m === 'sinais',
          i = s ? null : M[q.m],
          [map, nm] = s
            ? [sinais, null]
            : await Promise.all([tex('t/' + i[0] + '.jpg', true), tex('t/' + i[0] + '-n.jpg', false)]);
        m = new T.MeshStandardMaterial({
          map,
          normalMap: nm,
          vertexColors: true,
          lightMap: luz,
          lightMapIntensity: h.luzMax * Math.PI,
          roughness: s ? 0.7 : i[1],
          metalness: s ? 0 : i[2],
          envMapIntensity: 1,
        });
        m.color.setScalar(s ? 1.6 : i[3] * 1.6);
        if (nm) m.normalScale.setScalar(i[4]);
        if (s) {
          m.transparent = true;
          m.depthWrite = false;
          m.polygonOffset = true;
          m.polygonOffsetFactor = -2;
        }
        if (q.m === 'fachada') {
          m.emissiveMap = await tex('t/janelas.jpg', true);
          m.emissive = new T.Color(1, 1, 1);
          m.emissiveIntensity = 1.1;
        }
        mats.push(m);
        m.nome = q.m;
        m.onBeforeCompile = sh => {
          sh.uniforms.tDir = {value: dir};
          sh.uniforms.uEsp = uEsp;
          sh.uniforms.uCla = uCla;
          let f = sh.fragmentShader
            .replace('#include <lights_fragment_begin>', noLights)
            .replace(
              '#include <lights_fragment_maps>',
              '#if defined( RE_IndirectDiffuse )\n#ifndef USE_ENVMAP\n#define getIBLRadiance( a, b, c ) vec3( 0.0 )\n#endif\n' +
                maps +
                '\n#endif',
            );
          if (!nm) f = f.replace(maps, maps.replace('dot( nonPerturbedNormal, lmV )', 'dot( normal, lmV )'));
          sh.fragmentShader = 'uniform sampler2D tDir; uniform float uEsp; uniform vec4 uCla[ 2 ];\n' + f;
        };
        m.customProgramCacheKey = () => 'local' + (nm ? 1 : 0) + q.m.startsWith('fach');
      }
      const o = new T.Mesh(geo, m);
      o.matrixAutoUpdate = false;
      o.grupo = q.m;
      // Pintura do chão, marca de tiro e sombra vêm antes de tudo o que é solto no ar: com número maior, apareciam por cima da fumaça
      if (q.m === 'sinais') o.renderOrder = -0.5;
      if (q.m === 'neon') {
        o.renderOrder = -0.2;
        o.layers.enable(BRILHA);
      } else if (q.m !== 'luz' && q.m !== 'sinais') o.layers.enable(TAPA);
      gls.add(o);
    }
    // Reflexo do próprio lugar nas superfícies
    const pm = new T.PMREMGenerator(R),
      tmp = new T.Scene();
    tmp.background = new T.Color(...(h.ceu || [0.05, 0.05, 0.05]));
    gls.position.y = -1.5;
    tmp.add(gls);
    const env = pm.fromScene(tmp, 0.02, 0.05, 60).texture;
    gls.position.y = 0;
    g.add(gls);
    for (const m of mats) {
      m.envMap = env;
      m.needsUpdate = true;
    }
    pm.dispose();
    const place = {nome, g, h, env, B: h.B, L: h.L, t: 0};
    // Chão molhado: o lugar inteiro refletido por baixo, visto através do piso
    if (h.espelho && quality > 0) {
      const esp = new T.Group();
      esp.scale.y = -1;
      for (const o of gls.children)
        if (!['asfalto', 'pedra', 'pisog', 'sinais'].includes(o.grupo)) {
          const c = new T.Mesh(o.geometry, o.material);
          c.renderOrder = o.grupo === 'neon' ? -1 : -2;
          esp.add(c);
        }
      g.add(esp);
      place.esp = esp;
      for (const o of gls.children)
        if (['asfalto', 'pedra', 'pisog'].includes(o.grupo)) {
          const m = o.material;
          m.transparent = true;
          o.renderOrder = -0.6;
          const k = h.espelho,
            oc = m.onBeforeCompile;
          m.onBeforeCompile = sh => {
            oc(sh);
            sh.vertexShader = sh.vertexShader
              .replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
              .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = position;');
            sh.fragmentShader =
              'varying vec3 vWP;\nfloat hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}\n' +
              sh.fragmentShader.replace(
                '#include <opaque_fragment>',
                `float poca = smoothstep(.42,.72,ns(vWP.xz*.55)*.65+ns(vWP.xz*1.7)*.35); float fr = pow(1.-clamp(dot(normalize(vViewPosition),nonPerturbedNormal),0.,1.),2.5); float gr = dot(diffuseColor.rgb,vec3(3.)); diffuseColor.a = 1.-clamp((${k.toFixed(2)}*(.35+.65*fr))*mix(.35,1.25,poca)*(1.15-gr*.35),0.,.9); outgoingLight *= mix(1.,.62,poca*${k.toFixed(2)});\n#include <opaque_fragment>`,
              );
          };
          m.customProgramCacheKey = () => 'molhado' + k;
        }
    }
    // Raios de sol pelas claraboias
    if (h.raios && quality > 0) {
      const c = document.createElement('canvas');
      c.width = 64;
      c.height = 128;
      const x = c.getContext('2d'),
        a = x.createLinearGradient(0, 0, 0, 128);
      a.addColorStop(0, 'rgba(255,240,210,.55)');
      a.addColorStop(1, 'rgba(255,235,200,0)');
      x.fillStyle = a;
      x.fillRect(0, 0, 64, 128);
      x.globalCompositeOperation = 'destination-in';
      const b = x.createLinearGradient(0, 0, 64, 0);
      b.addColorStop(0, 'rgba(0,0,0,0)');
      b.addColorStop(0.5, 'rgba(0,0,0,1)');
      b.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = b;
      x.fillRect(0, 0, 64, 128);
      const t = new T.CanvasTexture(c);
      t.colorSpace = T.SRGBColorSpace;
      const m = new T.MeshBasicMaterial({
          map: t,
          transparent: true,
          depthWrite: false,
          side: 2,
          blending: T.AdditiveBlending,
          opacity: 0.2,
          fog: false,
        }),
        s = V(...h.sol.slice(0, 3)).normalize(),
        y0 = h.L[4];
      for (const [X, Z] of h.raios)
        for (const r of [0, 1.05, 2.1]) {
          const len = y0 / s.y,
            o = new T.Mesh(new T.PlaneGeometry(2.1, len), m),
            top = V(X, y0, Z);
          o.position.copy(top).addScaledVector(s, -len / 2);
          o.quaternion.setFromUnitVectors(V(0, 1, 0), s);
          o.rotateY(r);
          o.renderOrder = 3;
          g.add(o);
        }
    }
    if (h.neon) {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const x = c.getContext('2d'),
        a = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      a.addColorStop(0, 'rgba(255,255,255,.6)');
      a.addColorStop(0.35, 'rgba(255,255,255,.16)');
      a.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = a;
      x.fillRect(0, 0, 64, 64);
      const t = new T.CanvasTexture(c);
      place.halo = [];
      for (const [X, Y, Z, r, G, b, w] of h.neon) {
        const s = new T.Sprite(
          new T.SpriteMaterial({
            map: t,
            color: new T.Color(r, G, b),
            blending: T.AdditiveBlending,
            transparent: true,
            depthWrite: false,
            opacity: 0.5,
            fog: false,
          }),
        );
        s.position.set(X, Y, Z);
        s.scale.setScalar(w * 2.1);
        s.renderOrder = 5;
        g.add(s);
        place.halo.push(s);
      }
    }
    // Chuva: riscos que acompanham o jogador
    if (h.chuva) {
      const N = quality > 0 ? 700 : 300,
        p = new Float32Array(N * 6),
        v = [];
      for (let i = 0; i < N; i++)
        v.push([Math.random() * 16 - 8, Math.random() * 8, Math.random() * 16 - 8, 9 + Math.random() * 4]);
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.BufferAttribute(p, 3));
      const o = new T.LineSegments(
        geo,
        new T.LineBasicMaterial({color: 0x9fb2d8, transparent: true, opacity: 0.2, depthWrite: false}),
      );
      o.frustumCulled = false;
      o.renderOrder = 6;
      g.add(o);
      place.rain = (dt, q) => {
        for (let i = 0; i < N; i++) {
          const a = v[i];
          a[1] -= a[3] * dt;
          if (a[1] < 0) {
            a[1] += 8;
            a[0] = Math.random() * 16 - 8;
            a[2] = Math.random() * 16 - 8;
          }
          const x = q.x + a[0],
            z = q.z + a[2];
          p[i * 6] = x;
          p[i * 6 + 1] = a[1];
          p[i * 6 + 2] = z;
          p[i * 6 + 3] = x + 0.02;
          p[i * 6 + 4] = a[1] + 0.22;
          p[i * 6 + 5] = z;
        }
        geo.attributes.position.needsUpdate = true;
      };
    }
    // Luz em cada ponto do lugar, para os personagens e a arma
    const s = h.sonda_,
      P = h.sonda;
    place.light = (x, z, o = [0, 0, 0]) => {
      const a = clamp((x - s.x0) / s.st, 0, s.nx - 1.001),
        b = clamp((z - s.z0) / s.st, 0, s.nz - 1.001),
        i = a | 0,
        j = b | 0,
        u = a - i,
        w = b - j;
      for (let k = 0; k < 3; k++) {
        const q = (X, Z) => P[(Z * s.nx + X) * 3 + k];
        o[k] =
          (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - w) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * w;
      }
      return o;
    };
    // Material no ponto p, com a superfície virada para n. As faces ficam separadas por metro cúbico: a busca olha só as de perto
    const caixas = new Map(),
      duros = gls.children.filter(o => !['luz', 'neon', 'sinais'].includes(o.grupo)),
      cubo = (x, y, z) => ((x + 64) * 128 + y + 64) * 128 + z + 64,
      raio = new T.Ray(),
      va = V(),
      vb = V(),
      vc = V(),
      bate = V();
    duros.forEach((o, m) => {
      const p = o.geometry.attributes.position.array,
        ix = o.geometry.index.array;
      for (let t = 0; t < ix.length; t += 3) {
        const f = (k, g) => Math.floor(g(p[ix[t] * 3 + k], p[ix[t + 1] * 3 + k], p[ix[t + 2] * 3 + k]));
        for (let x = f(0, Math.min); x <= f(0, Math.max); x++)
          for (let y = f(1, Math.min); y <= f(1, Math.max); y++)
            for (let z = f(2, Math.min); z <= f(2, Math.max); z++) {
              const c = cubo(x, y, z);
              (caixas.get(c) || caixas.set(c, []).get(c)).push(m, t);
            }
      }
    });
    place.feito = (p, n) => {
      if (h.chuva && n.y > 0.5 && p.y < 0.05) return 'agua';
      raio.origin.copy(p).addScaledVector(n, 0.25);
      raio.direction.copy(n).negate();
      let perto = 0.7,
        m = '';
      for (const c of new Set([0.25, 0, -0.45].map(d => cubo(Math.floor(p.x + n.x * d), Math.floor(p.y + n.y * d), Math.floor(p.z + n.z * d))))) {
        const l = caixas.get(c) || [];
        for (let i = 0; i < l.length; i += 2) {
          const g = duros[l[i]].geometry,
            a = g.attributes.position,
            ix = g.index.array,
            t = l[i + 1];
          va.fromBufferAttribute(a, ix[t]);
          vb.fromBufferAttribute(a, ix[t + 1]);
          vc.fromBufferAttribute(a, ix[t + 2]);
          if (!raio.intersectTriangle(va, vb, vc, true, bate)) continue;
          const d = bate.distanceTo(raio.origin);
          if (d < perto) {
            perto = d;
            m = duros[l[i]].grupo;
          }
        }
      }
      return FEITO[m] || 'concreto';
    };
    place.leve = () => {
      if (place.esp) place.esp.visible = false;
    };
    place.step = (dt, q) => {
      place.t += dt;
      if (place.rain) place.rain(dt, q);
    };
    // Pontos de passagem: chão livre em volta das peças
    const W = [];
    for (let x = h.L[0] + 0.7; x <= h.L[1] - 0.6; x += 1.1)
      for (let z = h.L[2] + 0.7; z <= h.L[3] - 0.6; z += 1.1)
        if (
          !h.B.some(b => b[1] < 1.6 && x > b[0] - 0.5 && x < b[3] + 0.5 && z > b[2] - 0.5 && z < b[5] + 0.5)
        )
          W.push([x, z]);
    place.WP = W;
    return place;
  }
  const all = {};
  return {
    get now() {
      return now;
    },
    async get(n) {
      return (
        all[n] ||
        (all[n] = load(n).catch(e => {
          delete all[n];
          throw e;
        }))
      );
    },
    use(p) {
      now = p;
    },
    // Só os arquivos, sem montar nada: pode rodar no meio de uma partida. quanto: de 0 a 1
    baixa,
    quanto: n => {
      const q = baixas[n];
      return q ? (q.feitos + q.bin) / Math.max(q.total, 16) : 0; // antes de ler o arquivo maior, não se sabe quantos são
    },
    all,
  };
}
