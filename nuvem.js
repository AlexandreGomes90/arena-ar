// Memória dos pontos lidos pela câmera. O rastreio erra uma parte deles, e pessoas passam pela frente.
// Guardar tudo para sempre fecha o lugar aos poucos: em 90 segundos, um quintal vira "sem espaço livre".
// Regra: se a câmera enxerga através de um ponto antigo, ali não há nada, e ele é esquecido.
export const TETO = 5000;
const PASSO = (3 * Math.PI) / 180, // tamanho da casa de direção
  AZ = Math.round((Math.PI * 2) / PASSO),
  chave = (x, y, z, l) => Math.floor(x / l) * 73856093 + Math.floor(y / l) * 19349663 + Math.floor(z / l) * 83492791;

// Um quadro: k passa a unidade do rastreio para metros, e chao é a altura do chão lida
export function ve(pts, lista, k, chao, agora) {
  for (const w of lista) {
    const p = pts.get(w.id) || {n: 0, v: 0};
    p.x = w.position.x * k;
    p.y = w.position.y * k - chao;
    p.z = w.position.z * k;
    p.n++;
    p.v = 0;
    p.t = agora;
    pts.delete(w.id); // volta para o fim da fila: o mais novo fica por último
    pts.set(w.id, p);
  }
}
const casa = (p, o) => {
  const x = p.x - o.x,
    y = p.y - o.y,
    z = p.z - o.z,
    h = Math.hypot(x, z);
  return {
    d: Math.hypot(h, y),
    a: Math.floor((Math.atan2(x, -z) + Math.PI) / PASSO) % AZ,
    e: Math.floor((Math.atan2(y, h) + Math.PI / 2) / PASSO),
  };
};
// Esquece o que foi desmentido e devolve só os pontos confiáveis. desde: hora da limpeza anterior
export function limpa(pts, olho, desde) {
  const vistos = new Map();
  for (const p of pts.values()) {
    if (p.t < desde || p.n < 2) continue;
    const c = casa(p, olho),
      i = c.a * 100 + c.e;
    vistos.has(i) ? vistos.get(i).push(c.d) : vistos.set(i, [c.d]);
  }
  for (const [id, p] of pts) {
    if (p.t >= desde || p.y < 0.2) continue;
    const c = casa(p, olho);
    if (c.d > 6) continue;
    let alem = 0;
    for (let a = -1; a < 2; a++)
      for (let e = -1; e < 2; e++)
        for (const d of vistos.get(((c.a + a + AZ) % AZ) * 100 + c.e + e) || []) if (d > c.d + 0.45) alem++;
    // Moldura de porta de vidro foi vista muitas vezes: some só se for desmentida muitas vezes
    if (alem >= 2 && ++p.v >= (p.n > 25 ? 5 : 2)) pts.delete(id);
  }
  enxuga(pts, olho.x, olho.z);
  // Obstáculo de verdade tem vizinhos. Ponto sozinho no ar é erro de leitura
  const cubos = new Map();
  for (const p of pts.values()) {
    const k = chave(p.x, p.y, p.z, 0.3);
    cubos.set(k, (cubos.get(k) || 0) + 1);
  }
  const o = [];
  for (const p of pts.values()) {
    if (p.n < 2) continue;
    if (p.y >= 0.2) {
      let n = 0;
      for (let i = -1; i < 2 && n < 3; i++)
        for (let j = -1; j < 2 && n < 3; j++)
          for (let k = -1; k < 2 && n < 3; k++) n += cubos.get(chave(p.x + i * 0.3, p.y + j * 0.3, p.z + k * 0.3, 0.3)) || 0;
      if (n < 3) continue;
    }
    o.push(p);
  }
  return o;
}
// Ficou sem espaço: esquece o que está perto e não é visto há alguns segundos, e lê de novo
export function esquece(pts, olho, antes) {
  for (const [id, p] of pts) if (p.t < antes && p.y >= 0.2 && Math.hypot(p.x - olho.x, p.z - olho.z) < 3.5) pts.delete(id);
}
// Altura do chão, perto de zero. Parede também tem pontos em toda altura, então só vale um pico nítido:
// bem mais cheio do que as faixas logo acima, e quase nada embaixo. Sem isso, devolve null
export function chaoLido(pts) {
  const f = new Uint16Array(32),
    soma = (a, b) => {
      let s = 0;
      for (let i = Math.max(0, a); i <= Math.min(31, b); i++) s += f[i];
      return s;
    };
  for (const p of pts.values()) {
    const i = Math.floor((p.y + 0.8) / 0.05);
    if (i >= 0 && i < 32) f[i]++;
  }
  let m = 0,
    q = 0;
  for (let i = 8; i < 24; i++) {
    const s = soma(i - 1, i + 1);
    if (s > m) [m, q] = [s, i];
  }
  if (m < 40 || m < 2.5 * soma(q + 3, q + 5) || soma(0, q - 3) > m * 0.25) return null;
  return ((f[q - 1] * (q - 0.5) + f[q] * (q + 0.5) + f[q + 1] * (q + 1.5)) / m) * 0.05 - 0.8;
}
// Acima do limite, fica o ponto mais novo de cada cubinho, e some o que está longe demais para importar
let folga = TETO;
export function enxuga(pts, x, z) {
  if (pts.size <= folga) return;
  for (const lado of [0.1, 0.16, 0.25]) {
    const cubos = new Set();
    for (const [id, p] of [...pts].reverse()) {
      const k = chave(p.x, p.y, p.z, lado);
      if (cubos.has(k) || p.y > 2.3 || Math.hypot(p.x - x, p.z - z) > 14) pts.delete(id);
      else cubos.add(k);
    }
    if (pts.size <= TETO) break;
  }
  folga = Math.max(TETO, pts.size * 1.3);
}
// Quem joga sentado à mesa mostra primeiro o tampo, e o rastreio acha que ele é o chão. O chão de verdade é uma superfície bem mais baixa,
// vista em volta da mesa. Devolve a altura dela (negativa), ou null
export function chaoFundo(pts, olho) {
  const p = olho.y / 28, // casas proporcionais: a escala ainda pode estar errada
    f = new Uint16Array(120);
  let n = 0;
  for (const q of pts.values()) {
    if (q.y > -0.25 * olho.y || q.n < 2) continue;
    const i = Math.floor(-q.y / p);
    if (i < 120) {
      f[i]++;
      n++;
    }
  }
  if (n < 30) return null;
  let m = 0,
    k = 0;
  for (let i = 1; i < 119; i++) {
    const s = f[i - 1] + f[i] + f[i + 1];
    if (s > m) [m, k] = [s, i];
  }
  let baixo = 0;
  for (let i = k + 3; i < 120; i++) baixo += f[i];
  // Fora desta faixa não é mesa com cadeira: é o jardim visto da varanda, ou o andar de baixo
  const y = k * p,
    parte = y / (olho.y + y);
  if (parte < 0.5 || parte > 0.76) return null;
  return m >= 24 && baixo < m * 0.25 ? -((f[k - 1] * (k - 0.5) + f[k] * (k + 0.5) + f[k + 1] * (k + 1.5)) / m) * p : null;
}
// Em quantas direções, de 12, há superfície nesta altura em volta da pessoa. Chão cerca; tampo de mesa fica só na frente.
// Parede também tem ponto nesta altura, mas tem outros tantos logo acima
export function cerca(pts, olho, y, folga, minimo = 4) {
  const s = new Uint16Array(12),
    acima = new Uint16Array(12);
  for (const q of pts.values()) {
    const d = q.y - y;
    if (d < -folga || d > 3 * folga || Math.hypot(q.x - olho.x, q.z - olho.z) < folga * 3) continue;
    const k = Math.floor((Math.atan2(q.x - olho.x, olho.z - q.z) / (Math.PI * 2) + 1) * 12) % 12;
    d < folga ? s[k]++ : acima[k]++;
  }
  return s.filter((n, k) => n >= minimo && n > 2.5 * acima[k]).length;
}
