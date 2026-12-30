// Aparência dos inimigos na versão do portal, para 12 anos: rosto coberto, sem sangue, ferimento ou dor.
// Se o portal recusar os soldados, a troca é aqui: CORPO aponta para outro modelo em m2/, com os mesmos ossos
export {CORPO, VISUAL} from '../jogo/aparencia.js?v=24';

export const REACAO = {
  mascara: 0x1b1d1e,
  faisca: [5, 0xfff0c4], // faísca clara do colete
  frente: 0.17,
  branca: true, // nada de laranja ou vermelho no acerto
  poeira: 0xb9ad99,
  som: {corpo: 'placa', cabeca: 'capacete'},
  some: [1, 1.5], // some em até 2 segundos de relógio, mesmo em aparelho a 15 quadros por segundo
};
