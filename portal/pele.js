// Acabamento do que fica perto da câmera no portal: metal gasto na quina, risco, veio da madeira, trama do pano, costura, parafuso,
// e a luz de contorno dos inimigos. A textura de desgaste é a mesma das paredes (portal/locais/gasto.jpg)
import * as T from 'three';

export const uDet = {value: 1}, // 0 desliga o acabamento em aparelho que não acompanha, sem compilar nada
  tGas = {value: null};
let indo = null;
const L = new T.TextureLoader();
export const pega = async (f, srgb) => {
  const t = await L.loadAsync(f);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 4;
  if (srgb) t.colorSpace = T.SRGBColorSpace;
  return t;
};
export const gasto = () => (indo ??= pega('locais/gasto.jpg?v=24').then(t => (tGas.value = t)));
// Relevo fino a partir de uma altura, em metros
export const BUMP = `vec3 gBump( vec3 n, float h ) { vec3 sx = dFdx( - vViewPosition ), sy = dFdy( - vViewPosition ), r1 = cross( sy, n ), r2 = cross( n, sx ); float d = dot( sx, r1 );
  return normalize( abs( d ) * n - sign( d ) * ( dFdx( h ) * r1 + dFdy( h ) * r2 ) ); }
`;

// ---- Distância até a quina viva mais próxima, guardada em cada triângulo: a borda gasta tem a mesma largura em peça grande ou pequena
export function quina(geo, viva = 0.62) {
  const g = geo.index ? geo.toNonIndexed() : geo,
    P = g.attributes.position,
    n = P.count,
    chave = new Map(),
    id = new Int32Array(n),
    a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3(),
    N = [],
    lados = new Map();
  for (let i = 0; i < n; i++) {
    const k = Math.round(P.getX(i) * 2e4) + ',' + Math.round(P.getY(i) * 2e4) + ',' + Math.round(P.getZ(i) * 2e4);
    let q = chave.get(k);
    if (q === undefined) chave.set(k, (q = chave.size));
    id[i] = q;
  }
  for (let t = 0; t < n; t += 3) {
    a.fromBufferAttribute(P, t);
    b.fromBufferAttribute(P, t + 1);
    c.fromBufferAttribute(P, t + 2);
    N.push(b.clone().sub(a).cross(c.clone().sub(a)).normalize());
    for (let k = 0; k < 3; k++) {
      const i = id[t + k],
        j = id[t + ((k + 1) % 3)],
        e = i < j ? i * 1e6 + j : j * 1e6 + i;
      (lados.get(e) || lados.set(e, []).get(e)).push(t / 3, t + ((k + 2) % 3));
    }
  }
  const Q = new Float32Array(n * 3).fill(1),
    m = [a, b, c];
  for (let t = 0; t < n; t += 3)
    for (let k = 0; k < 3; k++) {
      const i = id[t + k],
        j = id[t + ((k + 1) % 3)],
        l = lados.get(i < j ? i * 1e6 + j : j * 1e6 + i);
      let corte = false;
      for (let q = 0; q < l.length; q += 2)
        if (l[q] !== t / 3 && N[l[q]].dot(N[t / 3]) < Math.cos(viva)) {
          // só quina para fora: canto para dentro junta sujeira, não gasta
          a.fromBufferAttribute(P, l[q + 1]).sub(b.fromBufferAttribute(P, t + k));
          if (a.dot(N[t / 3]) < 1e-5) corte = true;
        }
      if (!corte) continue;
      m.forEach((v, q) => v.fromBufferAttribute(P, t + q));
      const base = m[k].distanceTo(m[(k + 1) % 3]) || 1e-9,
        alt = b.clone().sub(a).cross(c.clone().sub(a)).length() / base;
      Q[(t + k) * 3 + k] = Q[(t + ((k + 1) % 3)) * 3 + k] = 0;
      Q[(t + ((k + 2) % 3)) * 3 + k] = alt;
    }
  // Onde não há quina, um número igual nos três cantos
  g.setAttribute('quina', new T.BufferAttribute(Q, 3));
  return g;
}

const ARMA = `
  float g = texture2D( tGas, gP.zy * 9. + gP.x * 5. ).g, g2 = texture2D( tGas, gP.zy * 3.1 + gP.x * 2. ).r, d = min( gQ.x, min( gQ.y, gQ.z ) );
  float e = smoothstep( .1, .75, ( 1. - d / .0021 ) + ( g2 - .62 ) * 1.7 + ( g - .5 ) * .5 ) * step( d, .006 ), mt = smoothstep( .2, .55, metalnessFactor );
  float ma = ( 1. - mt ) * smoothstep( 1.5, 2.3, diffuseColor.r / max( diffuseColor.b, .004 ) ) * smoothstep( .02, .05, diffuseColor.r );
  float ri = smoothstep( .9, .97, texture2D( tGas, vec2( gP.z * 1.3 + gP.y * 5., gP.y * 31. + gP.x * 23. ) ).g ) * smoothstep( .45, .75, g2 );
  float ve = texture2D( tGas, vec2( gP.z * .8 + gP.x, gP.y * 11. + gP.x * 9. ) ).r, vf = texture2D( tGas, vec2( gP.z * 2., gP.y * 60. + gP.x * 40. ) ).g;
  diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( .92, 1.06, .9 ) * ( .55 + .75 * ve ) * ( .8 + .4 * vf ), ma );
  diffuseColor.rgb *= 1. + ( g - .5 ) * .28 * ( 1. - ma );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .4, .39, .37 ), mt * clamp( e * .8 + ri * .4, 0., 1. ) );
  diffuseColor.rgb += ( 1. - mt ) * ( e * mix( .035, .07, ma ) + ri * .02 );
  roughnessFactor = clamp( mix( roughnessFactor + ( g - .5 ) * .2, .3, mt * e * .8 ) + ( 1. - g2 ) * .1, .12, 1. ); metalnessFactor = mix( metalnessFactor, 1., mt * e * .7 );
  normal = gBump( normal, ( g - .5 ) * .00005 - ma * ( .5 - vf ) * .00008 );`;
// Pano: trama cruzada, pontos de costura e poeira. f: fios por unidade de textura
const PANO = (f, pele = 0) => `
  float pn = ${pele ? '1. - smoothstep( 1.25, 1.6, diffuseColor.r / max( diffuseColor.b, .004 ) )' : '1.'};
  vec2 fu = vMapUv * ${f}.; float fw = 1. - smoothstep( .25, .75, max( fwidth( fu.x ), fwidth( fu.y ) ) );
  float tr = sin( fu.x * 6.283 ) * sin( fu.y * 6.283 ), g = texture2D( tGas, vMapUv * 7. ).g, g2 = texture2D( tGas, vMapUv * 2.3 ).r;
  tr *= pn; diffuseColor.rgb *= ( 1. + tr * ${pele ? '.1' : '.16'} * fw ) * ( .84 + .32 * g2 ) * ( 1. + ( g - .5 ) * .3 * pn ); roughnessFactor = clamp( roughnessFactor + .06 - tr * .08 * fw, .3, 1. );
  normal = gBump( normal, tr * fw * ${pele ? '.00012' : '.00035'} + ( g - .5 ) * ${pele ? '.0002' : '.0006'} * pn );`;
const MANGA = `
  float fx = gC.x * 300., fy = gC.y * 300., fw = 1. - smoothstep( .25, .8, max( fwidth( fx ), fwidth( fy ) ) ), tr = sin( fx * 3.1416 ) * sin( fy * 3.1416 );
  float g = texture2D( tGas, gC.xy * 6. ).g, g2 = texture2D( tGas, gC.xy * 2.1 ).r, do1 = texture2D( tGas, vec2( gC.x * .9, gC.y * 2.6 ) ).r;
  float cs = abs( gC.x - .012 ), pt = step( .45, fract( gC.y * 170. ) ) * ( 1. - smoothstep( .0008, .0014, abs( cs - .0042 ) ) ), bar = 1. - smoothstep( .0009, .0016, abs( gC.y - .016 ) );
  float p2 = step( .45, fract( gC.x * 170. ) ) * ( 1. - smoothstep( .0008, .0014, abs( gC.y - .019 ) ) );
  diffuseColor.rgb *= ( 1. + tr * .2 * fw ) * ( .7 + .6 * do1 ) * ( .9 + .2 * g2 ) * ( 1. - .5 * ( 1. - smoothstep( .0004, .0016, cs ) ) ) * ( 1. - .45 * bar ); diffuseColor.rgb += max( pt, p2 ) * vec3( .11, .11, .085 );
  normal = gBump( normal, tr * fw * .0002 + do1 * .006 + ( g - .5 ) * .0004 - ( 1. - smoothstep( .0, .0022, cs ) ) * .0012 - bar * .0009 + max( pt, p2 ) * .0005 );`;

// ---- Contorno dos inimigos: um fio de luz na beirada, da cor do lugar, mais forte de longe e no celular
const fino = matchMedia('(pointer:fine)').matches;
export const CONTORNO = {neutro: [1, 1, 1], galpao: [1, 0.87, 0.62], rua: [0.86, 0.6, 1], garagem: [0.72, 1, 0.86]};
const FORCA = fino ? 0.34 : 0.62;
export const contorno = {padrao: FORCA, cor: {value: new T.Color(1, 1, 1)}, forca: {value: FORCA}};
const BORDA = `{ float fr = pow( 1. - clamp( dot( normalize( vViewPosition ), normal ), 0., 1. ), 2.4 ), lg = smoothstep( 1.5, 11., length( vViewPosition ) );
  outgoingLight += uBor * uFor * fr * ( .28 + .72 * lg ) + diffuseColor.rgb * uBor * uFor * lg * .22; }
`;
const CORPOS = {arma: ARMA, luva: PANO(420, 1), farda: PANO(260), manga: MANGA};
export function veste(m, tipo, borda = false) {
  if (m.vestida) return m;
  m.vestida = true;
  gasto();
  const antes = m.onBeforeCompile,
    chave = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    antes.call(m, sh, r);
    Object.assign(sh.uniforms, {uDet, tGas, uBor: contorno.cor, uFor: contorno.forca});
    const arma = tipo === 'arma',
      manga = tipo === 'manga';
    if (arma || manga)
      sh.vertexShader = (arma ? 'attribute vec3 quina; varying vec3 gP; varying vec3 gQ;\n' : 'attribute vec2 pano; varying vec2 gC;\n') + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (arma ? 'gP = position; gQ = quina;' : 'gC = pano;'));
    let f = sh.fragmentShader
      .replace('void main() {', `uniform float uDet; uniform sampler2D tGas; uniform vec3 uBor; uniform float uFor; ${arma ? 'varying vec3 gP; varying vec3 gQ;' : manga ? 'varying vec2 gC;' : ''}\n${BUMP}void main() {`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nif ( uDet > 0. ) {${CORPOS[tipo]}\n}`);
    if (borda) f = f.replace('#include <opaque_fragment>', BORDA + '#include <opaque_fragment>');
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => chave + 'v' + tipo + (borda ? 1 : 0);
  m.needsUpdate = true;
  return m;
}

// ---- Parafusos: encostam na lateral da arma. lugares: [altura, profundidade], dos dois lados
const PA = new T.MeshStandardMaterial({color: 0x8b8a86, metalness: 1, roughness: 0.36}),
  PE = new T.MeshStandardMaterial({color: 0x0c0c0d, metalness: 0.4, roughness: 0.7});
export function parafusos(g, malhas, lugares, r = 0.0032) {
  g.updateMatrixWorld(true);
  const raio = new T.Raycaster(),
    Z = new T.Vector3(0, 0, 1),
    ca = new T.CylinderGeometry(r * 0.86, r, 0.0016, 16).rotateX(Math.PI / 2),
    fe = new T.BoxGeometry(r * 1.45, r * 0.3, 0.0004);
  for (const [y, z] of lugares)
    for (const s of [-1, 1]) {
      raio.set(new T.Vector3(s * 0.3, y, z), new T.Vector3(-s, 0, 0));
      const q = raio.intersectObjects(malhas, false)[0];
      if (!q || Math.abs(q.face.normal.x) < 0.8 || Math.abs(q.point.x) < 0.008) continue;
      const c = new T.Group(),
        f = new T.Mesh(fe, PE);
      c.add(new T.Mesh(ca, PA), f);
      f.position.z = 0.0009;
      c.position.copy(q.point).addScaledVector(q.face.normal, 0.0004);
      c.quaternion.setFromUnitVectors(Z, new T.Vector3(s, 0, 0));
      f.rotation.z = (y * 900 + z * 700) % 3;
      g.add(c);
    }
}

// ---- Manga da farda no antebraço, que vinha nu: pele copiada para fora, com dobras, barra e costura, presa aos mesmos ossos
export function manga(pele, cor = 0x3b4030) {
  const o = pele.geometry,
    P = o.attributes.position,
    I = o.index.array,
    sk = o.attributes.skinIndex,
    sw = o.attributes.skinWeight,
    ossos = pele.skeleton.bones,
    inv = pele.skeleton.boneInverses,
    volta = pele.bindMatrix.clone().invert(), // bindMatrixInverse não serve: acompanha o giro do braço na cena
    grupo = new T.Group();
  for (const s of ['L', 'R']) {
    const ach = n => ossos.findIndex(b => b.name === n + s),
      mundo = i => new T.Vector3().setFromMatrixPosition(inv[i].clone().invert()).applyMatrix4(volta),
      cot = mundo(ach('LowerArm')),
      pul = mundo(ach('Wrist')),
      omb = mundo(ach('UpperArm')),
      eixo = cot.clone().sub(pul),
      ante = eixo.length(),
      v = new T.Vector3(),
      usa = new Map(),
      pos = [],
      pano = [],
      si = [],
      sp = [],
      idx = [];
    eixo.normalize();
    const u0 = new T.Vector3(0, 1, 0).cross(eixo).normalize(),
      w0 = eixo.clone().cross(u0),
      braco = cot.distanceTo(omb),
      lado = pul.x - 0;
    // Anéis próprios, lisos, em volta do braço: a malha da pele é grossa demais para dobrar
    const AN = 34,
      VO = 30,
      pontos = [];
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i);
      if (Math.sign(v.x - 0) !== Math.sign(lado)) continue;
      const t = v.clone().sub(pul).dot(eixo);
      if (t < -0.02 || t > ante + braco * 0.4) continue;
      const q = v.clone().sub(pul).addScaledVector(eixo, -t);
      if (q.length() > 0.075) continue;
      pontos.push([t, Math.atan2(q.dot(w0), q.dot(u0)), q.length(), i]);
    }
    for (let a = 0; a <= AN; a++) {
      const t = 0.03 + (a / AN) * (ante + braco * 0.3 - 0.03);
      for (let k = 0; k <= VO; k++) {
        const th = (k / VO) * Math.PI * 2 - Math.PI;
        // Raio da pele ali perto: média com peso pelos vértices vizinhos, um pouco para fora
        let sr = 0,
          sp0 = 0,
          perto = null,
          pd = 9;
        for (const [pt, pa, pr, pi] of pontos) {
          const dt = (pt - t) / 0.022,
            da = Math.atan2(Math.sin(pa - th), Math.cos(pa - th)) / 0.55,
            d2 = dt * dt + da * da;
          if (d2 < pd) {
            pd = d2;
            perto = pi;
          }
          if (d2 > 6) continue;
          const p = Math.exp(-d2);
          sr += pr * p;
          sp0 += p;
        }
        const dobra = Math.sin(t * 92 + 1.7 * Math.sin(th * 2 + t * 31)) * 0.5 + Math.sin(t * 171 - th * 2.1 + 2) * 0.3 + Math.sin(th * 3 + t * 47) * 0.3,
          solta = Math.min(1, a / 3),
          r = (sp0 > 0.02 ? sr / sp0 : 0.045) + 0.0075 + 0.0032 * solta + 0.0026 * dobra * solta + (a === 0 ? -0.004 : a === 1 ? 0.0018 : 0);
        v.copy(pul).addScaledVector(eixo, t).addScaledVector(u0, Math.cos(th) * r).addScaledVector(w0, Math.sin(th) * r);
        pos.push(v.x, v.y, v.z);
        pano.push(th * 0.045, t - 0.03);
        // Osso: antebraço até o cotovelo, e passa para o braço
        const m = Math.min(1, Math.max(0, (t - ante + 0.045) / 0.09));
        si.push(ach('LowerArm'), ach('UpperArm'), 0, 0);
        sp.push(1 - m, m, 0, 0);
        if (a < AN && k < VO) {
          const q = a * (VO + 1) + k;
          idx.push(q, q + 1, q + VO + 1, q + 1, q + VO + 2, q + VO + 1);
        }
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('pano', new T.Float32BufferAttribute(pano, 2));
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new T.Float32BufferAttribute(sp, 4));
    g.setIndex(idx);
    g.computeVertexNormals();
    // Emenda: a primeira e a última coluna usam a mesma normal
    const Nn = g.attributes.normal;
    for (let a = 0; a <= AN; a++) {
      const i = a * (VO + 1),
        j = i + VO,
        x = Nn.getX(i) + Nn.getX(j),
        y = Nn.getY(i) + Nn.getY(j),
        z = Nn.getZ(i) + Nn.getZ(j),
        l = Math.hypot(x, y, z) || 1;
      for (const q of [i, j]) Nn.setXYZ(q, x / l, y / l, z / l);
    }
    const m = new T.SkinnedMesh(g, veste(new T.MeshStandardMaterial({color: cor, roughness: 0.94, side: 2}), 'manga'));
    m.name = 'manga' + s;
    m.frustumCulled = false;
    m.position.copy(pele.position);
    m.quaternion.copy(pele.quaternion);
    m.scale.copy(pele.scale);
    m.bind(pele.skeleton, pele.bindMatrix);
    grupo.add(m);
  }
  while (grupo.children.length) pele.parent.add(grupo.children[0]);
}
