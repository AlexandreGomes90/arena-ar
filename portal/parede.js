// Acabamento das paredes, caixas e pisos do portal, por cima do desenho pronto do local (cenario.js):
// reboco que descasca e mostra o tijolo, trinca, sujeira perto do chão, quina gasta, escorrido e grão fino de perto.
// Tudo sai de uma textura só (portal/locais/gasto.jpg) e da distância até a quina, gravada em cada peça. Nenhum triângulo a mais
import {liga} from '../jogo/estado.js?v=24';
import {R} from '../jogo/cena.js?v=24';
import {uDet, tGas, pega, gasto, BUMP} from './pele.js?v=24';

const tTij = {value: null};
export const detalhe = {
  get on() {
    return uDet.value > 0;
  },
  set on(v) {
    uDet.value = v ? 1 : 0;
  },
};
// O que cada material sofre: [descasca (1 mostra tijolo, 2 mostra concreto), trinca, metal pintado, madeira, piso]
const TIPO = {
  reboco: [1, 1, 0, 0, 0], reboco2: [1, 1, 0, 0, 0], concreto: [0, 1, 0, 0, 0], tijolo: [0, 0, 0, 0, 0], tijolo2: [0, 0, 0, 0, 0],
  chapa: [0, 0, 1, 0, 0], ripa: [0, 0, 1, 0, 0], ripav: [0, 0, 1, 0, 0], metal: [0, 0, 1, 0, 0], metale: [0, 0, 1, 0, 0], liso: [0, 0, 1, 0, 0],
  tinta: [2, 0, 0, 0, 0], lona: [0, 0, 0, 0, 0], madeira: [0, 0, 0, 1, 0], piso: [0, 1, 0, 0, 1], pisog: [0, 1, 0, 0, 1], asfalto: [0, 0, 0, 0, 1], pedra: [0, 0, 0, 0, 1],
};
const FUNCOES = `
uniform float uDet; uniform sampler2D tGas; uniform sampler2D tTij; varying vec3 gP; varying vec3 gN; varying vec4 gB;
float gM = 0., gR = 0., gH = 0.;
${BUMP}`;
const cor = ([casca, trinca, metal, madeira, piso]) => `#include <color_fragment>
if ( uDet > 0. ) {
  vec3 an = abs( gN ); float pe = step( an.y, .6 );
  vec2 gu = pe < .5 ? gP.xz : ( an.x > an.z ? gP.zy : gP.xy );
  vec3 g1 = texture2D( tGas, gu * .13 ).rgb, g2 = texture2D( tGas, gu * .83 + .37 ).rgb;
  float perto = 1. - smoothstep( 1.2, 6., length( vViewPosition ) ), gr = texture2D( tGas, gu * 3.7 ).g - .5;
  diffuseColor.rgb *= ( .88 + .24 * g1.r ) * ( 1. + gr * .5 * perto );
  gH += gr * ${metal ? '.0004' : '.0011'} * perto;
  ${casca ? `{ float v = g1.r * .52 + g2.r * .48 + ${casca === 2 ? '.1' : '.16'} * ( 1. - smoothstep( .1, 1.5, gP.y ) ) - ${casca === 2 ? '.05' : '.02'}, m = smoothstep( .665, .68, v ) * pe, b = smoothstep( .61, .665, v ) * ( 1. - m ) * pe;
    ${casca === 2 ? 'vec3 bx = vec3( .25, .25, .235 ) * ( .7 + .6 * g2.g );' : 'vec3 bx = texture2D( tTij, gu / vec2( 2.6, 1.3 ) ).rgb * ( .55 + .3 * g2.g );'}
    diffuseColor.rgb = mix( diffuseColor.rgb * ( 1. + .22 * b ), bx, m );
    gH -= m * .014; gR += m * .1; }` : ''}
  ${trinca ? `{ float t = g1.b * ${piso ? '.45' : '.8'}; diffuseColor.rgb *= 1. - .62 * t; gH -= t * .006; }` : ''}
  ${piso ? 'diffuseColor.rgb *= 1. - .22 * smoothstep( .62, .9, g2.r * .5 + g1.r * .5 );' : `
  float suja = pe * ( 1. - smoothstep( 0., .6, gP.y + ( g2.r - .5 ) * .35 ) ), esc = pe * smoothstep( .6, .95, texture2D( tGas, vec2( gu.x * 1.1, gu.y * .045 ) ).r ) * smoothstep( .4, 3., gP.y );
  diffuseColor.rgb *= ( 1. - .42 * suja ) * ( 1. - ${metal ? '.38' : '.09'} * esc ); gR += .15 * suja;`}
  if ( gB.z > 0. ) {
    vec2 q = min( gB.xy, gB.zw - gB.xy ) * .001; float d = min( q.x, q.y ), lado = min( gB.z, gB.w ) * .001, larg = clamp( lado * .16, .008, .05 );
    float e = smoothstep( .1, .55, ( 1. - d / larg ) + ( g2.r - .62 ) * 2.1 + ( gr ) * .7 ) * step( d, larg * 1.9 );
    ${metal ? `vec3 fe = vec3( .34, .325, .3 ), fg = vec3( .2, .075, .028 ); float an2 = smoothstep( .02, .5, e );
    diffuseColor.rgb = mix( mix( diffuseColor.rgb, fg, an2 * .85 ), fe, smoothstep( .55, 1., e ) * .8 ); gM += .55 * smoothstep( .55, 1., e ); gR += an2 * .2 - .3 * smoothstep( .6, 1., e );` : madeira ? 'diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * 1.55 + .02, e * .75 );' : 'diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * 1.4 + .015, e * .7 );'}
    gH -= e * .003;
  }
  ${metal ? `{ float s = smoothstep( .8, .93, g2.r * .55 + g1.r * .45 ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .17, .068, .028 ) * ( .7 + .8 * g2.g ), s * .8 ); gR += s * .35; }` : ''}
}
`;
// Veste o local recém-carregado
liga.parede = async lugar => {
  if (!tTij.value) [, tTij.value] = await Promise.all([gasto(), pega('locais/t/bricks085.jpg', true)]);
  const max = R.capabilities.getMaxAnisotropy();
  lugar.g.traverse(o => {
    const m = o.material,
      t = m && TIPO[m.nome];
    if (m && m.map) m.map.anisotropy = Math.max(m.map.anisotropy, Math.min(max, 12)); // chão e parede nítidos em ângulo
    if (m && m.normalMap) m.normalMap.anisotropy = Math.max(m.normalMap.anisotropy, Math.min(max, 8));
    if (!t || m.gasto) return;
    m.gasto = true;
    const antes = m.onBeforeCompile,
      chave = m.customProgramCacheKey();
    m.onBeforeCompile = sh => {
      antes(sh);
      Object.assign(sh.uniforms, {uDet, tGas, tTij});
      sh.vertexShader = 'attribute vec4 borda; varying vec3 gP; varying vec3 gN; varying vec4 gB;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ngP = position; gN = normal; gB = borda;');
      sh.fragmentShader = sh.fragmentShader
        .replace('void main() {', FUNCOES + 'void main() {')
        .replace('#include <color_fragment>', cor(t))
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp( roughnessFactor + gR, .2, 1. );')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = clamp( metalnessFactor + gM, 0., 1. );')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif ( uDet > 0. ) normal = gBump( normal, gH );');
    };
    m.customProgramCacheKey = () => chave + 'g' + t.join('');
    m.needsUpdate = true;
  });
};
