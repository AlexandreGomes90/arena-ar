// As seis missões sem câmera, jogadas por um jogador que acerta, desvia e ataca primeiro quem está sem escudo, e por um que fica parado
import {test, expect, LIBERADO} from './apoio.js';

// Roda dentro da página. Simula em passos fixos, sem depender da velocidade do computador
function partida({missao, nivel, atira, semente}) {
  const A = window.arena, P = A.P, c = A.car;
  window.semear(semente); c.S.nivel = nivel; c.sel = missao;
  return (async () => {
    await A.vai(c.local()); A.setMode('sala'); c.start(); A.pick(2);
    const dentro = (o, d, b) => { let a = 0, z = 1; const O = [o.x, o.y, o.z], D = [d.x, d.y, d.z]; for (let i = 0; i < 3; i++) { if (Math.abs(D[i]) < 1e-9) { if (O[i] < b[i] || O[i] > b[i + 3]) return false; continue; } let p = (b[i] - O[i]) / D[i], q = (b[i + 3] - O[i]) / D[i]; if (p > q) [p, q] = [q, p]; a = Math.max(a, p); z = Math.min(z, q); } return a < z; };
    const antes = c.S.partidas.length; let t = 0;
    for (; t < 400 && !c.fim; t += 1 / 40) {
      if (atira) A.mover(Math.floor(t / 1.2) % 2 ? 1 : -1, 0); // passo para um lado e para o outro
      if (atira && !P.dead) {
        let alvo = null, md = 1e9;
        for (const b of A.bots) { if (b.off || b.dead || b.fora) continue; const d = {x: b.p.x - P.p.x, y: 1.2 - P.p.y, z: b.p.z - P.p.z}, m = Math.hypot(d.x, d.z) + (b.escudo ? 50 : 0); if (m < md && !A.B.some(q => dentro(P.p, d, q))) { md = m; alvo = d; } }
        if (alvo) { P.yaw = Math.atan2(-alvo.x, -alvo.z); P.pitch = Math.atan2(alvo.y, Math.hypot(alvo.x, alvo.z)); A.cam.position.copy(P.p); A.cam.rotation.set(P.pitch, P.yaw, 0); A.cam.updateMatrixWorld(); P.trig = true; A.shoot(); }
      }
      A.cam.parent.updateMatrixWorld(true), A.step(1 / 40);
    }
    const p = c.S.partidas.at(-1), novo = c.S.partidas.length - antes; A.mover(0, 0); c.stop();
    return {fim: novo === 1, venceu: !!(p && p.ok), segundos: Math.round(t), precisao: p && p.p};
  })();
}
const NOMES = ['Primeiro contato', 'Cerco', 'Titã', 'Munição contada', 'Proteja o ponto', 'Dupla de elite'], NIVEIS = ['Recruta', 'Soldado', 'Veterano'];
for (let m = 0; m < 6; m++) test(`${NOMES[m]}: quem acerta vence, quem fica parado perde`, async ({jogo}) => {
  const p = await jogo({guardado: {'arena-carreira': LIBERADO}, parado: true});
  // As armas dos inimigos chegam em segundo plano: espera todas, para a partida sair sempre igual
  await p.waitForFunction(() => window.arena.ai.every(b => b.g.weapon === window.arena.TIPO[b.tipo].arma));
  for (let n = 0; n < 3; n++) for (const semente of [11, 22, 33]) {
    const parado = await p.evaluate(partida, {missao: m, nivel: n, atira: false, semente});
    expect.soft(parado, `parado, ${NIVEIS[n]}, semente ${semente}`).toMatchObject({fim: true, venceu: false});
    const bom = await p.evaluate(partida, {missao: m, nivel: n, atira: true, semente});
    expect.soft(bom, `acerta, ${NIVEIS[n]}, semente ${semente}`).toMatchObject({fim: true, venceu: true});
    console.log(NOMES[m], NIVEIS[n], semente, 'parado', JSON.stringify(parado), 'acerta', JSON.stringify(bom));
  }
});
