// Porta de entrada. É o único arquivo que espera carregamento no topo: o Safari pode errar a ordem quando vários fazem isso
import {carregar} from './carga.js?v=21';

await carregar();
await import('./inicio.js?v=21');
