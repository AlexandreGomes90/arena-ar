// Textos neutros da versão do portal
import {E} from '../jogo/estado.js?v=24';

export const TX = {
  critico: 'Acerto crítico',
  fora: nome => nome + ' fora de combate',
  contagem: n => n + ' fora de combate',
  recarga: () => (E.entrada === 'mouse' ? 'Aperte R de novo' : 'Toque na arma') + ' quando a marca entrar na faixa',
  juntos: 'Vencer os dois',
  missoes: {
    c1m1: 'Tire 8 inimigos de combate',
    c1m3: 'Vença o comandante',
    c2m3: 'Vença Martelo e Raio',
  },
};
