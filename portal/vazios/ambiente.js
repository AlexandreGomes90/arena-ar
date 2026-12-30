// Sem câmera não há ambiente para ler: o espaço é sempre o do local pronto
import * as T from 'three';

const nada = () => {};
export const campo = {
    base: [0, 0],
    perfil: {tipo: 'aberto', perto: 1.4, alcance: 8, limite: 9},
    at: () => Infinity,
    pisa: () => true,
    cai: () => false,
    ocupado: () => false,
  },
  luz = {c: new T.Color(1, 1, 1), at: () => 1, read: nada},
  corB = new T.Color(),
  moveis = [],
  sabe = {},
  fita = {},
  regua = {k: 1};
export const aviso = nada,
  readEnv = nada,
  semMoveis = nada;
