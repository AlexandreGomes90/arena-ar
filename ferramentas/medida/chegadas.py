# Desenha o mapa das chegadas: python3 ferramentas/medida/chegadas.py antes.json depois.json saida.png
import json, sys
from PIL import Image, ImageDraw, ImageFont
a, d, sai = sys.argv[1:4]
A, D = json.load(open(a)), json.load(open(d))
F = lambda n: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', n)
E, COR = 22, {'perto': (255, 90, 60), 'meio': (255, 194, 61), 'longe': (87, 224, 200)}
NOME = {'galpao': 'Galpão', 'rua': 'Rua', 'garagem': 'Garagem'}
def mapa(o):
    L = o['L']; w, h = int((L['x1'] - L['x0']) * E), int((L['z1'] - L['z0']) * E); im = Image.new('RGB', (w, h), (28, 46, 46)); g = ImageDraw.Draw(im); X = lambda x: (x - L['x0']) * E; Z = lambda z: (z - L['z0']) * E
    for b in o['B']:
        if b[1] < 1.6: g.rectangle((X(b[0]), Z(b[2]), X(b[3]), Z(b[5])), fill=(92, 110, 108) if b[4] > 1.5 else (60, 78, 76))
    for e in o['sai']:
        c = COR['perto' if e['d'] < 6 else 'meio' if e['d'] < 9 else 'longe']; x, z = X(e['x']), Z(e['z']); g.line((X(e['jog'][0]), Z(e['jog'][1]), x, z), fill=tuple(v // 3 for v in c))
    for e in o['sai']: x, z = X(e['jog'][0]), Z(e['jog'][1]); g.ellipse((x - 2, z - 2, x + 2, z + 2), fill=(255, 255, 255))
    for e in o['sai']:
        c = COR['perto' if e['d'] < 6 else 'meio' if e['d'] < 9 else 'longe']; x, z = X(e['x']), Z(e['z']); g.ellipse((x - 5, z - 5, x + 5, z + 5), fill=c, outline=(255, 255, 255) if e['vis'] else (0, 0, 0), width=2 if e['vis'] else 1)
    return im.rotate(90, expand=True) if h > w else im
linhas = [(n, mapa(A[n]), mapa(D[n])) for n in NOME]
W = max(x.width for _, x, _ in linhas); H = sum(x.height + 46 for _, x, _ in linhas) + 70
im = Image.new('RGB', (W * 2 + 60, H), (11, 41, 40)); g = ImageDraw.Draw(im); y = 10
for i, (t, c) in enumerate((('menos de 6 m', COR['perto']), ('6 a 9 m', COR['meio']), ('9 a 16 m', COR['longe']))): x = 20 + i * 210; g.ellipse((x, y + 8, x + 14, y + 22), fill=c); g.text((x + 22, y + 4), t, font=F(17), fill=(255, 246, 230))
g.text((660, y + 4), 'ponto branco: jogador | borda branca: surgiu à vista', font=F(15), fill=(255, 246, 230)); y = 50
for n, x1, x2 in linhas:
    for k, (x, q, o) in enumerate(((20, x1, A[n]), (W + 40, x2, D[n]))):
        s = o['sai']; f = lambda a, b: sum(a <= e['d'] < b for e in s); g.text((x, y), f"{NOME[n]}, {'antes' if k == 0 else 'depois'}: {f(0, 6)} | {f(6, 9)} | {f(9, 99)}", font=F(18), fill=(255, 246, 230)); im.paste(q, (x, y + 28))
    y += x1.height + 46
im.save(sai)
