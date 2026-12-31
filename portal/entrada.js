// Porta de entrada da versão do portal: primeiro o idioma, porque os textos são lidos quando cada arquivo carrega
import {idioma} from './sdk.js?v=24';

window.IDIOMA = await idioma();
const {abre} = await import('./abre.js?v=24');
await abre();
