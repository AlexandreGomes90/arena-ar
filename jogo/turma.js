// Modo Em grupo: cada um enfrenta inimigos na própria tela, com placar comum. Ninguém precisa reconhecer ninguém pela câmera
import {$, LINK} from './base.js?v=23';
import {E, P, xr, liga} from './estado.js?v=23';
import {C} from './ajustes.js?v=23';
import {tone, toca} from './som.js?v=23';
import {say, put} from './interface.js?v=23';
import {call} from './inimigos.js?v=23';
import {clean, home, place} from './fluxo.js?v=23';
import {abreCanal, novoId} from './canal.js?v=23';

const MAX = 8,
  DURA = 180000,
  CONTAGEM = 4000,
  SUMIU = 9000,
  PONTOS = {assalto: 10, invasor: 10, atirador: 15},
  // Nível para quem nunca jogou: erra mais, demora mais para atirar e tira menos vida
  NIVEL = {hit: 0.28, dano: 0.65, react: 1.6, hp: 0.8, vel: 0.85};
const MODOS = {
  disputa: 'Disputa: quem faz mais pontos em 3 minutos. A cada 3 abates, o líder recebe uma surpresa.',
  juntos: 'Juntos: a turma soma abates para bater a meta, com vidas divididas.',
};
const PESO = {tempo: 0, perdeu: 1, ganhou: 2};
const num = (v, a, b) => (typeof v === 'number' && isFinite(v) ? Math.max(a, Math.min(b, Math.floor(v))) : a),
  limpo = v =>
    String(v ?? '')
      .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e]/g, '')
      .trim()
      .slice(0, 10);
let eu = '';
try {
  eu = sessionStorage.getItem('arena-eu') || '';
} catch (e) {}
if (!/^[0-9a-f]{12}$/.test(eu)) eu = novoId();
try {
  sessionStorage.setItem('arena-eu', eu);
} catch (e) {}

export const turma = {
  nivel: NIVEL,
  eu,
  nome: '',
  codigo: '',
  rede: false,
  ouvi: 0, // quando a primeira mensagem de outra pessoa chegou
  serie: 0, // número da partida mais nova já vista: só cresce, então a mais nova sempre vence
  trocas: 0, // o mesmo, para a escolha do modo
  aviso: '',
  modo: 'disputa',
  gente: new Map(),
  jogo: null,
  pontos: 0,
  abates: 0,
  quedas: 0,
  mandados: [],
  // Cada celular mostra dois inimigos por vez, para o tamanho do cômodo não decidir a disputa
  limite: () => (xr.on && !liga.cabe() ? 0 : 2),
  get jogando() {
    const j = turma.jogo,
      t = performance.now();
    return !!j && !j.fim && t >= j.ate - DURA && t < j.ate;
  },
  hud() {
    const j = turma.jogo;
    if (!j) return '';
    const s = Math.max(0, Math.ceil((j.ate - performance.now()) / 1000)),
      t = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    if (j.modo === 'disputa') return `${t}  ·  ${turma.pontos} pontos`;
    const q = soma();
    return `${t}  ·  ${q.abates} de ${j.meta}  ·  vidas ${Math.max(0, j.vidas - q.quedas)}`;
  },
};
try {
  turma.nome = limpo(localStorage.getItem('arena-nome'));
} catch (e) {}
let canal = null,
  relogio = 0,
  ultimaSurpresa = -1e9,
  nSurpresa = Date.now(),
  contagem = -1,
  mostrado = '';

const vivos = () => [...turma.gente.values()].filter(q => performance.now() - q.visto < SUMIU);
function placar() {
  const j = turma.jogo,
    l = [...turma.gente.values()].filter(q => j && q.jogo === j.id);
  return [{id: eu, nome: turma.nome, pontos: turma.pontos, abates: turma.abates, quedas: turma.quedas, eu: true}, ...l].sort(
    (a, b) => b.pontos - a.pontos || a.quedas - b.quedas || (a.id < b.id ? -1 : 1),
  );
}
const soma = () => placar().reduce((s, q) => ({abates: s.abates + q.abates, quedas: s.quedas + q.quedas}), {abates: 0, quedas: 0});

// ---- pontos
// Guarda a própria pontuação: quem recarrega a página no meio volta com ela
function anota() {
  try {
    sessionStorage.setItem('arena-turma', JSON.stringify([turma.jogo.id, turma.pontos, turma.abates, turma.quedas]));
  } catch (e) {}
}
function lembra(id) {
  try {
    const a = JSON.parse(sessionStorage.getItem('arena-turma') || '[]');
    if (a[0] === id) return {pontos: num(a[1], 0, 99999), abates: num(a[2], 0, 9999), quedas: num(a[3], 0, 999)};
  } catch (e) {}
  return {pontos: 0, abates: 0, quedas: 0};
}
liga.abate = (b, cabeca) => {
  if (!E.turma || !turma.jogando) return false;
  const p = (PONTOS[b.tipo] || 10) + (cabeca ? 5 : 0);
  turma.pontos += p;
  turma.abates++;
  anota();
  say((cabeca ? 'Tiro na cabeça' : b.n + ' eliminado') + '  +' + p, 1.2);
  if (turma.jogo.modo === 'disputa' && turma.abates % 3 === 0) {
    const alvo = placar().find(q => !q.eu && vivos().includes(q));
    if (alvo) {
      turma.mandados = [
        ...turma.mandados,
        {i: ++nSurpresa, p: alvo.id, t: Math.random() < 0.5 ? 'clarao' : 'reforco'},
      ].slice(-4);
      say('Surpresa enviada para ' + alvo.nome, 1.6);
      envia();
    }
  }
  return true;
};
liga.queda = () => {
  if (!E.turma || !turma.jogando) return;
  turma.quedas++;
  if (turma.jogo.modo === 'disputa') turma.pontos = Math.max(0, turma.pontos - 5);
  anota();
};
function surpresa(q, t) {
  const agora = performance.now();
  if (!turma.jogando || !E.run || E.cal !== null || P.dead || agora - ultimaSurpresa < 8000) return;
  ultimaSurpresa = agora;
  if (t === 'clarao') {
    P.blind = P.blindMax = Math.min(1.5, C.flDur);
    P.blindK = 1;
    tone(5000, 300, 0.35, '', 0.4, 0, true);
  } else call('invasor');
  say('Surpresa de ' + q.nome + (t === 'clarao' ? ': clarão' : ': reforço inimigo'), 2);
}

// ---- partida
// O número vem do relógio: mesmo que todos saiam e entrem de novo, a partida velha de quem ficou com a tela bloqueada perde da nova
const proxima = n => Math.max(n + 1, Math.floor(Date.now() / 1000));
// Ninguém manda no grupo: qualquer um começa. Cada celular carrega a partida atual e a repete para os outros;
// se alguém some, bloqueia a tela ou recarrega, a partida continua nos demais e ele a recebe ao voltar
function comeca(modo) {
  // Sem ouvir a turma não começa: pode haver partida em andamento
  if (!vivos().length) return say('Procurando a turma...', 1.6);
  if (turma.jogo && !turma.jogo.fim) return;
  const n = vivos().length + 1;
  inicia({id: novoId(), s: proxima(turma.serie), modo, ate: performance.now() + DURA + CONTAGEM, meta: 12 * n, vidas: 2 * n + 1, fim: ''});
  envia();
}
function inicia(j) {
  turma.jogo = j;
  turma.serie = j.s;
  Object.assign(turma, lembra(j.id), {mandados: []});
  contagem = -1;
  $('fim').hidden = true;
  if (E.run && E.cal === null) {
    clean();
    home();
    place();
  }
}
function termina(como) {
  const j = turma.jogo;
  if (!j) return;
  if (j.fim) {
    // Dois celulares podem fechar a conta no mesmo instante: vale o melhor resultado, em todos
    if (PESO[como] > PESO[j.fim]) {
      j.fim = como;
      if (!$('fim').hidden) resultado(true);
    }
    return;
  }
  j.fim = como;
  E.firing = false;
  envia();
  // Espera os últimos pontos chegarem antes de mostrar o resultado
  setTimeout(() => {
    if (turma.jogo !== j) return;
    // Quem entrou no fim pode ainda estar preparando a tela. O próximo pulso tenta de novo.
    j.resultadoPendente = true;
    tela();
  }, 1300);
}
function resultado(refaz) {
  const j = turma.jogo,
    l = placar(),
    q = soma(),
    d = document.createElement('div'),
    h = document.createElement('h2'),
    ol = document.createElement('ol'),
    p = document.createElement('p'),
    ln = document.createElement('div');
  h.textContent =
    j.modo === 'juntos'
      ? j.fim === 'ganhou'
        ? 'Vocês venceram'
        : 'Não foi desta vez'
      : l[0].pontos === (l[1] || {}).pontos
        ? 'Empate na frente'
        : l[0].eu
          ? 'Você venceu'
          : l[0].nome + ' venceu';
  p.textContent =
    j.modo === 'juntos'
      ? `A turma fez ${q.abates} de ${j.meta} abates e perdeu ${Math.min(q.quedas, j.vidas)} de ${j.vidas} vidas.`
      : `${q.abates} inimigos derrubados pela turma toda.`;
  for (const a of l) {
    const li = document.createElement('li');
    li.className = a.eu ? 'on' : '';
    li.textContent = `${a.nome}: ${j.modo === 'juntos' ? a.abates + ' abates' : a.pontos + ' pontos'}, ${a.quedas} ${a.quedas === 1 ? 'queda' : 'quedas'}`;
    ol.append(li);
  }
  ln.className = 'ln';
  const bt = (t, f, c) => {
    const b = document.createElement('button');
    b.textContent = t;
    b.className = c || '';
    b.onclick = f;
    ln.append(b);
  };
  bt('Jogar de novo', () => comeca(turma.modo), 'main');
  bt('Trocar o modo', () => (($('fim').hidden = true), tela()));
  d.append(h, ol, p, ln);
  $('fim').replaceChildren(d);
  $('fim').hidden = false;
  if (!refaz) tone(420, 880, 0.5, 'triangle', 0.14);
}

// ---- rede
function envia() {
  if (!canal) return;
  const j = turma.jogo;
  canal.manda({
    nome: turma.nome,
    pr: E.run && E.cal === null ? 1 : 0,
    e: j ? j.id : '',
    p: turma.pontos,
    k: turma.abates,
    m: turma.quedas,
    at: turma.mandados,
    mo: [turma.trocas, turma.modo],
    j: j ? {id: j.id, s: j.s, modo: j.modo, r: Math.round(j.ate - performance.now()), meta: j.meta, vidas: j.vidas, fim: j.fim} : null,
  });
}
function chega(id, d) {
  const agora = performance.now();
  turma.ouvi = turma.ouvi || agora;
  let q = turma.gente.get(id);
  if (!q) {
    if (turma.gente.size >= 24) return;
    // Quem chega com a turma cheia é que sai, não quem já estava
    if (vivos().length >= MAX - 1) {
      if (agora - turma.ouvi < 4000) sai('Esse grupo já tem 8 pessoas.');
      return;
    }
    q = {id, surpresas: Math.max(0, ...(Array.isArray(d.at) ? d.at.map(a => num(a && a.i, 0, 1e15)) : [0]))};
    turma.gente.set(id, q);
  }
  const antes = q.pontos + ':' + q.abates + ':' + q.quedas;
  Object.assign(q, {
    nome: limpo(d.nome) || 'Jogador',
    pronto: d.pr === 1,
    jogo: typeof d.e === 'string' ? d.e.slice(0, 24) : '',
    pontos: num(d.p, 0, 99999),
    abates: num(d.k, 0, 9999),
    quedas: num(d.m, 0, 999),
    visto: agora,
  });
  for (const a of Array.isArray(d.at) ? d.at.slice(0, 6) : []) {
    const i = num(a && a.i, 0, 1e15);
    if (i <= q.surpresas) continue;
    q.surpresas = i;
    if (a.p === eu) surpresa(q, a.t === 'clarao' ? 'clarao' : 'reforco');
  }
  if (Array.isArray(d.mo) && MODOS[d.mo[1]]) {
    const n = num(d.mo[0], 0, 1e12);
    if (n > turma.trocas || (n === turma.trocas && d.mo[1] > turma.modo)) [turma.trocas, turma.modo] = [n, d.mo[1]];
  }
  if (d.j && typeof d.j === 'object') partida(d.j, agora);
  if (!$('fim').hidden && turma.jogo && turma.jogo.fim && q.jogo === turma.jogo.id && antes !== q.pontos + ':' + q.abates + ':' + q.quedas)
    resultado(true); // os últimos pontos chegaram depois do resultado
}
// A partida que outro celular está jogando
function partida(d, agora) {
  if (typeof d.id !== 'string' || !d.id || !MODOS[d.modo]) return;
  const id = d.id.slice(0, 24),
    s = num(d.s, 0, 1e12),
    ate = agora + num(d.r, -1e7, DURA + CONTAGEM),
    j = turma.jogo,
    fim = d.fim in PESO ? d.fim : '';
  if (j && j.id === id) {
    // Atraso de rede e celular que dormiu só empurram o fim para depois: o menor é o certo
    if (!j.fim && ate < j.ate) j.ate = ate;
    if (fim) termina(fim);
    return;
  }
  // Dois toques em Começar ao mesmo tempo dão o mesmo número: o maior id vale em todos
  if (s < turma.serie || (s === turma.serie && j && id < j.id)) return;
  turma.serie = s;
  if (!fim && ate > agora) inicia({id, s, modo: d.modo, ate, meta: num(d.meta, 1, 9999), vidas: num(d.vidas, 1, 999), fim: ''});
  else if (j && !j.fim) turma.jogo = null; // fiquei em uma partida que a turma já deixou para trás
}
function pulso() {
  const agora = performance.now(),
    j = turma.jogo;
  if (j && !j.fim) {
    if (j.modo === 'juntos' && turma.jogando) {
      const q = soma();
      if (q.abates >= j.meta) termina('ganhou');
      else if (q.quedas >= j.vidas) termina('perdeu');
    }
    if (agora >= j.ate) termina(j.modo === 'juntos' && soma().abates >= j.meta ? 'ganhou' : 'tempo');
  }
  envia();
  tela();
}
// Contagem precisa de mais ritmo que a rede
setInterval(() => {
  const j = turma.jogo;
  if (!E.turma || !j || j.fim) return;
  const c = Math.ceil((j.ate - DURA - performance.now()) / 1000);
  if (c === contagem) return;
  if (c > 0 && c <= 3) tone(600, 600, 0.12, 'sine', 0.12);
  if (c === 0 && contagem > 0) {
    tone(900, 1200, 0.3, 'triangle', 0.14);
    say(j.modo === 'juntos' ? 'Valendo! Todos juntos' : 'Valendo!', 1.6);
  }
  contagem = Math.max(0, c);
  tela();
}, 100);
// Voltou do bloqueio de tela: ouve a turma antes de poder começar qualquer coisa
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) for (const q of turma.gente.values()) q.visto = -1e9;
});
export function entra(codigo) {
  sai();
  turma.nome = limpo($('tnome').value) || turma.nome;
  if (!turma.nome) {
    turma.aviso = 'Escreva seu nome primeiro.';
    return tela();
  }
  if (!window.mqtt || !window.crypto || !crypto.subtle) {
    turma.aviso = 'A conexão não carregou. Recarregue a página.';
    return tela();
  }
  try {
    localStorage.setItem('arena-nome', turma.nome);
  } catch (e) {}
  Object.assign(turma, {codigo, ouvi: 0, serie: 0, trocas: 0, modo: 'disputa', aviso: '', rede: false, jogo: null});
  turma.gente.clear();
  canal = abreCanal({codigo, eu, onMsg: chega, onRede: v => ((turma.rede = v), envia(), tela())});
  relogio = setInterval(pulso, 400);
  tela();
}
export function sai(aviso = '') {
  clearInterval(relogio);
  if (canal) canal.fecha();
  canal = null;
  Object.assign(turma, {codigo: '', rede: false, jogo: null, aviso, pontos: 0, abates: 0, quedas: 0, mandados: []});
  turma.gente.clear();
  if (E.turma && E.run) $('exit').click();
  tela();
}
liga.turmaPode = () => {
  if (turma.codigo) return true;
  turma.aviso = 'Crie um grupo ou entre com o código primeiro.';
  tela();
  return false;
};

// ---- tela
function tela() {
  const v = vivos(),
    on = !!E.turma,
    j = turma.jogo;
  if (on && E.run && E.cal === null && j?.resultadoPendente) {
    j.resultadoPendente = false;
    resultado();
  }
  $('turma').hidden = !on;
  $('tfora').hidden = !!turma.codigo;
  $('tdentro').hidden = !turma.codigo;
  put('tcodigo', turma.codigo);
  put(
    'tmsg',
    turma.aviso ||
      (!turma.codigo
        ? 'Um cria o grupo. Os outros entram com o código, de 2 a 8 celulares.'
        : !turma.rede && !v.length
          ? 'Conectando. Confira a internet deste celular.'
          : 'No grupo: ' + [turma.nome, ...v.map(q => q.nome)].join(', ') + '.'),
  );
  for (const m in MODOS) $('t' + m).setAttribute('aria-pressed', turma.modo === m);
  put('texplica', MODOS[turma.modo]);
  const espera = on && E.run && E.cal === null && !turma.jogando && $('fim').hidden;
  $('tespera').hidden = !espera;
  if (espera) {
    const n = v.filter(q => q.pronto).length + 1,
      conta = j && !j.fim;
    put('ttitulo', conta ? String(Math.max(1, contagem)) : j && j.fim ? 'Fim' : n === 1 ? 'Esperando a turma' : n + ' prontos');
    put(
      'ttexto',
      conta
        ? MODOS[j.modo]
        : v.length
          ? (v.some(q => !q.pronto)
              ? 'Faltam: ' + v.filter(q => !q.pronto).map(q => q.nome).join(', ') + '. '
              : 'Todos prontos. ') + MODOS[turma.modo]
          : turma.gente.size
            ? 'Procurando a turma...'
            : 'Ninguém entrou ainda. Código ' + turma.codigo,
    );
    $('tcomeca').hidden = !!conta || !v.length;
    $('ttroca').hidden = !!conta;
    put('ttroca', turma.modo === 'disputa' ? 'Mudar para Juntos' : 'Mudar para Disputa');
  }
  const mostra = on && E.run && turma.jogando;
  $('tplaca').hidden = !mostra;
  if (mostra) {
    const l = placar(),
      i = l.findIndex(q => q.eu),
      t = l
        .map((q, k) => [k, q])
        .filter(([k]) => k < 3 || k === i)
        .map(([k, q]) => `${k + 1}. ${q.nome} ${j.modo === 'juntos' ? q.abates : q.pontos}`)
        .join('\n');
    if (t !== mostrado) $('tplaca').textContent = mostrado = t;
  }
}
export function setTurma(on) {
  E.turma = on ? turma : null;
  $('vg').setAttribute('aria-pressed', on);
  if (on) $('intro').hidden = true;
  if (on) {
    $('vb').setAttribute('aria-pressed', false);
    $('tnome').value = $('tnome').value || turma.nome;
  } else if (turma.codigo) sai();
  tela();
}
$('tcria').onclick = () => entra(String((crypto.getRandomValues(new Uint32Array(1))[0] % 900000) + 100000));
$('tentra').onclick = () => {
  const c = $('tcod').value.replace(/\D/g, '');
  document.activeElement && document.activeElement.blur();
  if (c.length !== 6) {
    turma.aviso = 'O código tem 6 números.';
    return tela();
  }
  entra(c);
};
$('tsai').onclick = () => sai();
$('tinv').onclick = async () => {
  const u = LINK + '#g' + turma.codigo;
  try {
    if (navigator.share) await navigator.share({title: 'Arena AR', text: 'Entre no meu grupo do Arena AR', url: u});
    else {
      await navigator.clipboard.writeText(u);
      $('tinv').textContent = 'Convite copiado';
    }
  } catch (e) {
    if (e.name !== 'AbortError') $('tinv').textContent = u;
  }
  setTimeout(() => ($('tinv').textContent = 'Convidar'), 4000);
};
function troca(m) {
  if (m === turma.modo) return;
  turma.modo = m;
  turma.trocas = proxima(turma.trocas);
  envia();
  tela();
}
for (const m in MODOS) $('t' + m).onclick = () => troca(m);
$('ttroca').onclick = () => troca(turma.modo === 'disputa' ? 'juntos' : 'disputa');
$('tcomeca').onclick = () => {
  toca('por', {vol: 0.5});
  comeca(turma.modo);
};
