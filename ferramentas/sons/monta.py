"""Monta sons/sons.wav e jogo/sons.js a partir das gravações. Origem de cada uma em fp/CREDITOS.md.

Uso: python3 ferramentas/sons/monta.py PASTA
PASTA contém: smokeem/ (src/audio/samples), obh/ (shot_dmr.wav), kenney/ (impact-sounds). Precisa de ffmpeg e numpy.
Tudo vai em um arquivo só, mono: um pedido de rede, e WAV toca sem atraso no Safari e no Chrome.
"""
import subprocess, sys, wave, os
import numpy as np
P = sys.argv[1]; R = 32000
S, O, K = P + '/smokeem/', P + '/obh/', P + '/kenney/'
# nome: [(arquivo, início, duração, tom, pico)]
M = {
  'pistola': [(S + f'pistol-{i}.wav', 0, .42, 1, .9) for i in (1, 2, 3)],
  'smg': [(S + f'smg-{i}.wav', 0, .36, 1, .85) for i in (1, 2, 3)],
  'rifle': [(S + f'shot-{i}.wav', 0, .55, 1, .92) for i in (1, 2, 3, 4)],
  'escopeta': [(S + f'shotgun-{i}.wav', 0, .8, 1, .95) for i in (1, 2)],
  'precisao': [(O + 'shot_dmr.wav', 0, 1.4, 1, .95)],
  'lanca': [(S + 'launch.wav', 0, .9, 1, .8)],
  'explosao': [(S + 'boom-1.wav', 0, 1.6, 1, .95), (S + 'boom-2.wav', 0, 1.3, 1, .95)],
  'bomba': [(S + 'pump.wav', 0, .45, 1, .7)],
  'cartucho': [(S + 'shell-1.wav', 0, .32, 1, .6), (S + 'shell-2.wav', 0, .3, 1, .6)],
  'tirar': [(S + 'reload.wav', .85, .16, 1, .6)],
  'por': [(S + 'reload.wav', 1.02, .3, 1, .75)],
  'tirarp': [(S + 'reloadPistol.wav', .09, .2, 1, .5)],
  'porp': [(S + 'reloadPistol.wav', 1.06, .3, 1, .7)],
  'capsula': [(K + f'impactMetal_light_00{i}.ogg', 0, .22, 1.9, .6) for i in (0, 1, 3)],
  'passo': [(S + f'step-{i}.wav', 0, .26, 1, .7) for i in (1, 2, 3, 4)],
  'parede': [(K + f'impactMining_00{i}.ogg', 0, .22, 1.5, .8) for i in (0, 1, 2)],
  'corpo': [(K + f'impactPunch_medium_00{i}.ogg', 0, .22, 1.35, .85) for i in (0, 1, 2)],
  'cabeca': [(K + f'impactPlate_light_00{i}.ogg', 0, .25, 1.3, .85) for i in (0, 1)],
  # Versão do portal: impacto em placa de colete e em capacete, no lugar de corpo e cabeca
  'placa': [(K + f'impactPlate_medium_00{i}.ogg', 0, .24, 1.1, .8) for i in (0, 1, 2)],
  'capacete': [(K + f'impactMetal_medium_00{i}.ogg', 0, .25, 1.2, .8) for i in (0, 3)],
}
# Alto-falante de celular não toca grave e engole estalo curto. força: quanto o corpo do som sobe perto do ataque; ganho: saturação, que devolve o grave como médio
CORPO = {'pistola': (.5, 1.6), 'smg': (.5, 1.6), 'rifle': (.52, 2), 'escopeta': (.5, 2.4), 'precisao': (.42, 2.6), 'lanca': (.1, 1.2), 'explosao': (.2, 2.6), 'parede': (.3, 2), 'corpo': (.2, 2.4), 'cabeca': (.45, 1.2), 'placa': (.3, 1.3), 'capacete': (.4, 1.2), 'capsula': (.4, 1), 'tirar': (.35, 1), 'por': (.3, 1), 'tirarp': (.35, 1), 'porp': (.2, 1), 'cartucho': (.3, 1), 'passo': (.25, 1.6)}
CORTE = {'escopeta': 160, 'explosao': 120, 'precisao': 120, 'parede': 180, 'corpo': 110, 'capsula': 900, 'tirar': 250, 'por': 250, 'tirarp': 250, 'porp': 250, 'cabeca': 300, 'placa': 260, 'capacete': 420}
def encorpa(x, nome):
    corte = CORTE.get(nome, 70); F = np.fft.rfft(x, len(x) * 2); f = np.fft.rfftfreq(len(x) * 2, 1 / R); x = np.fft.irfft(F * (f / corte) ** 4 / (1 + (f / corte) ** 4))[:len(x)]
    c, g = CORPO.get(nome, (0, 1)); e = np.empty(len(x)); v = 0; k = np.exp(-1 / (.09 * R))
    for i, a in enumerate(np.abs(x)): v = max(a, v * k); e[i] = v
    m = e.max(); piso = .012 * m   # ruído de fundo da gravação não sobe junto
    x = x * (np.maximum(e, piso) / m) ** -c * np.clip(e / piso, 0, 1)
    x = x / np.abs(x).max(); return np.tanh(x * g) / np.tanh(g)
def le(f, ini, dur, tom):
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-af', f'atrim={ini}:{ini + dur * tom},asetpts=PTS-STARTPTS,aresample=48000,asetrate={int(48000 * tom)},aresample={R}', '-ac', '1', '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(b, np.float32).copy()
faixa, mapa, t = [], {}, 0
vazio = np.zeros(int(.03 * R), np.float32)
for nome, tomadas in M.items():
    mapa[nome] = []
    for f, ini, dur, tom, pico in tomadas:
        x = le(f, ini, dur, tom); x = encorpa(x / np.abs(x).max(), nome)
        a = np.abs(x); i0 = max(0, int(np.argmax(a > a.max() * .06)) - 32)   # começa no ataque, sem silêncio antes
        x = x[i0:]; fim = len(x) - int(np.argmax(np.abs(x[::-1]) > a.max() * .004)); x = x[:max(fim, 800)]
        x *= pico / np.abs(x).max(); n = min(len(x) // 3, int(.06 * R)); x[-n:] *= np.linspace(1, 0, n) ** 2; x[:16] *= np.linspace(0, 1, 16)
        mapa[nome].append([round(t / R, 4), round(len(x) / R, 4)]); faixa += [x, vazio]; t += len(x) + len(vazio)
y = (np.concatenate(faixa) * 32767).astype('<i2')
with wave.open('sons/sons.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes(y.tobytes())
with open('jogo/sons.js', 'w', encoding='utf-8') as g:
    g.write('// Onde cada gravação está em sons/sons.wav: [início, duração] em segundos. Gerado por ferramentas/sons/monta.py\nexport const FAIXAS = {\n')
    for n, v in mapa.items(): g.write(f'  {n}: [{", ".join(f"[{a}, {b}]" for a, b in v)}],\n')
    g.write('};\n')
print(round(t / R, 1), 's', os.path.getsize('sons/sons.wav'), 'bytes')
