// Imagem do portal: correção de cor por local, brilho em volta do neon e do clarão do tiro, e bordas mais lisas.
// A cor sai pronta do desenho de cada peça, sem passo extra. O brilho e as bordas saem sozinhos se o aparelho não acompanhar
import * as T from 'three';
import {E, bots, liga} from '../jogo/estado.js?v=24';
import {R, scene, cam} from '../jogo/cena.js?v=24';
import {fp} from '../jogo/carga.js?v=24';
import {calmo} from '../cenario.js?v=24';
import {BRILHA, TAPA, CORPO} from '../jogo/base.js?v=24';
import {contorno, CONTORNO, uDet} from './pele.js?v=24';

// ---- Cor: sombra e luz puxam para tons diferentes; o preto continua preto. [sombra r g b, luz r g b, contraste, saturação, ganho]
export const CORES = {
  neutro: [0, 0, 0, 0, 0, 0, 0, 1, 1],
  galpao: [-0.05, 0, 0.07, 0.03, 0.015, -0.03, 0.18, 1.08, 1.05],
  rua: [-0.08, 0, 0.06, 0.04, 0, 0.02, 0.2, 1.06, 1.07],
  garagem: [-0.04, 0.01, 0.05, 0.04, 0.02, -0.04, 0.22, 1.08, 1.07],
};
// Sombra aberta: o detalhe no escuro continua visível, e o preto continua preto. No celular, ao ar livre, um pouco mais
const ERGUE = matchMedia('(pointer:fine)').matches ? 0.42 : 0.62;
const cor = new Float32Array(CORES.neutro); // um só para todos os materiais: a biblioteca guarda a referência
for (const k in T.ShaderLib) if (T.ShaderLib[k].uniforms) Object.assign(T.ShaderLib[k].uniforms, {uCor: {value: cor}, uErgue: {value: ERGUE}});
T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace(
  'vec3 CustomToneMapping( vec3 color ) { return color; }',
  `uniform mat3 uCor; uniform float uErgue;
vec3 CustomToneMapping( vec3 color ) {
  vec3 s = sqrt( ACESFilmicToneMapping( color ) );
  float l = dot( s, vec3( .3, .59, .11 ) );
  s = mix( vec3( l ), s, uCor[ 2 ].y );
  s = mix( s, s * s * ( 3. - 2. * s ), uCor[ 2 ].x );
  s *= ( 1. + mix( uCor[ 0 ], uCor[ 1 ], l ) ) * uCor[ 2 ].z;
  s = clamp( s, 0., 1. );
  s = mix( s, pow( s, vec3( .74 ) ), uErgue * ( 1. - l ) * ( 1. - l ) );
  return s * s;
}`,
);
R.toneMapping = T.CustomToneMapping;

// ---- Bordas: em tela comum, desenha um pouco maior e reduz. O antisserrilhado de sempre continua ligado
const fino = matchMedia('(pointer:fine)').matches,
  NITIDO = 1.4;
export const extra = {nitidez: fino && devicePixelRatio < NITIDO, brilho: true};
if (extra.nitidez) R.setPixelRatio(NITIDO);
// m: segundos por quadro na última medida. Tira um extra por vez, antes de mexer no resto. Devolve true se tirou
liga.folga = m => {
  if (m < (fino ? 0.0195 : 0.027)) return false;
  if (extra.nitidez) {
    extra.nitidez = false;
    R.setPixelRatio(Math.min(devicePixelRatio, 2));
    return true;
  }
  if (extra.brilho) {
    extra.brilho = false;
    return true;
  }
  // Por último, o acabamento das superfícies. Não conta quem está travado em 30 quadros por segundo, como o iPhone com Pouca Energia
  if (uDet.value && m > (fino ? 0.026 : 0.038)) {
    uDet.value = 0;
    return true;
  }
  return false;
};

// ---- Brilho: só o que emite luz, em um quadro pequeno, borrado e somado por cima
const alvo = () => new T.WebGLRenderTarget(4, 4, {depthBuffer: false, generateMipmaps: false}),
  fonte = new T.WebGLRenderTarget(4, 4, {generateMipmaps: false}),
  [a1, a2, b1, b2] = [alvo(), alvo(), alvo(), alvo()],
  // Um preto para as paredes e outro para os corpos: a biblioteca escolhe o programa pela primeira peça desenhada,
  // e com um só ele mudava no meio da partida, conforme quem aparecia antes
  [preto, pretoCorpo] = [0, 1].map(() => new T.MeshBasicMaterial({color: 0, fog: false, toneMapped: false})),
  plano = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1),
  quadro = new T.Mesh(new T.PlaneGeometry(2, 2)),
  passo = (frag, uniforms, o = {}) =>
    new T.ShaderMaterial({
      uniforms,
      vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = vec4( position.xy, 0., 1. ); }',
      fragmentShader: 'varying vec2 u; ' + frag,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      ...o,
    }),
  borra = passo(
    `uniform sampler2D t; uniform vec2 d; void main() { vec3 c = texture2D( t, u ).rgb * .227;
    c += ( texture2D( t, u + d * 1.385 ).rgb + texture2D( t, u - d * 1.385 ).rgb ) * .316;
    c += ( texture2D( t, u + d * 3.231 ).rgb + texture2D( t, u - d * 3.231 ).rgb ) * .0703; gl_FragColor = vec4( c, 1. ); }`,
    {t: {value: null}, d: {value: new T.Vector2()}},
  ),
  // Soma sem estourar: onde a tela já é clara, entra menos
  soma = passo(
    'uniform sampler2D a; uniform sampler2D b; uniform float k; void main() { gl_FragColor = vec4( min( ( texture2D( a, u ).rgb * .9 + texture2D( b, u ).rgb * 1.5 ) * k, vec3( .6 ) ), 0. ); }',
    {a: {value: a1.texture}, b: {value: b1.texture}, k: {value: 1}},
    {transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcColorFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor},
  ),
  tam = new T.Vector2(),
  caixa = new T.Frustum(),
  mt = new T.Matrix4();
quadro.frustumCulled = false;
const pinta = (m, para) => {
    quadro.material = m;
    R.setRenderTarget(para);
    R.render(quadro, plano);
  },
  borrar = (de, x, y, w, h) => {
    x.setSize(w, h);
    y.setSize(w, h);
    borra.uniforms.t.value = de.texture;
    borra.uniforms.d.value.set(1 / w, 0);
    pinta(borra, y);
    borra.uniforms.t.value = y.texture;
    borra.uniforms.d.value.set(0, 1 / h);
    pinta(borra, x);
  };
let tem = false,
  forca = false;
export const brilho = {
  usos: 0,
  get tem() {
    return tem;
  },
  // Antes da cena: desenha pequeno o que brilha, com o lugar em preto na frente para nada vazar pela parede
  antes(arma) {
    tem = false;
    if (!extra.brilho || !E.lugar || E.mode !== 'sala') return;
    const lugar = E.lugar,
      tiro = forca || (!calmo && arma && fp.clareia);
    let neon = false;
    if (lugar.halo) {
      cam.updateMatrixWorld();
      caixa.setFromProjectionMatrix(mt.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      neon = forca || lugar.halo.some(s => caixa.intersectsSprite(s));
    }
    if (!neon && !tiro) return;
    R.getDrawingBufferSize(tam);
    const w = Math.max(64, Math.round(270 * (tam.x / tam.y))),
      h = 270,
      fundo = scene.background,
      limpa = R.autoClear,
      sombra = R.shadowMap.needsUpdate,
      m1 = cam.layers.mask,
      m2 = fp.cam.layers.mask;
    fonte.setSize(w, h);
    // Os inimigos também tapam o neon. O corpo chega depois do jogo aberto: confere de vez em quando
    if (neon && (forca || brilho.usos % 40 === 0)) for (const b of bots) if (b.g) b.g.traverse(o => o.isSkinnedMesh && o.layers.enable(CORPO));
    try {
      R.shadowMap.needsUpdate = false;
      R.setRenderTarget(fonte);
      R.autoClear = false;
      R.setClearColor(0, 1);
      R.clear();
      if (neon) {
        scene.background = null;
        scene.overrideMaterial = preto;
        cam.layers.set(TAPA);
        R.render(scene, cam);
        scene.overrideMaterial = pretoCorpo;
        cam.layers.set(CORPO);
        R.render(scene, cam);
        scene.overrideMaterial = null;
        cam.layers.set(BRILHA);
        R.render(scene, cam);
      }
      if (tiro) {
        fp.cam.layers.set(BRILHA);
        R.render(fp.scene, fp.cam);
      }
      R.autoClear = true;
      borrar(fonte, a1, a2, w >> 1, h >> 1);
      borrar(a1, b1, b2, w >> 3, h >> 3);
      tem = true;
      brilho.usos++;
    } finally {
      R.setRenderTarget(null);
      scene.overrideMaterial = null;
      scene.background = fundo;
      cam.layers.mask = m1;
      fp.cam.layers.mask = m2;
      R.autoClear = limpa;
      R.shadowMap.needsUpdate = sombra;
    }
  },
  // Antes da partida: compila tudo com um inimigo e o neon na conta, sem mostrar nada
  prepara() {
    const b = bots.find(b => b.g),
      volta = [];
    // Inclui o clarão da arma dele, que só aparece quando atira
    for (const g of [b && b.g, E.lugar && E.lugar.g].filter(Boolean))
      g.traverse(o => {
        volta.push([o, o.visible, o.frustumCulled]);
        if (b && g === b.g) o.visible = true;
        o.frustumCulled = false;
      });
    forca = true;
    brilho.antes(true);
    brilho.depois();
    forca = false;
    for (const [o, v, c] of volta) {
      o.visible = v;
      o.frustumCulled = c;
    }
  },
  depois() {
    if (!tem) return;
    const l = R.autoClear;
    R.autoClear = false;
    pinta(soma, null);
    R.autoClear = l;
  },
};
liga.brilho = brilho;
// Trocou de local: troca a cor
liga.cor = n => {
  cor.set(CORES[n] || CORES.neutro);
  contorno.cor.value.setRGB(...(CONTORNO[n] || CONTORNO.neutro));
};
if (E.lugar) liga.cor(E.lugar.nome);
