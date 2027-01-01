"""Lança-granadas de tambor do portal, modelado por código no Blender. Desenho próprio, sem copiar arma real.

Uso:  pip install bpy
      python ferramentas/pecas/lancador2.py portal/fp/lancador.glb

Espaço da arma no jogo: cano para -Z, altura em Y, origem na empunhadura (veja VIEW, em portal/fp.js).
Aqui no Blender: cano para +Y, altura em Z. A exportação converte.
"""
import math
import sys

import bpy  # precisa vir antes do bmesh
import bmesh
from mathutils import Euler, Matrix, Vector

PI = math.pi
TUDO = {'metal': [], 'punho': [], 'luz': []}
ACO, CORPO, LARANJA, CLARO, ESCURO = (.20, .21, .225), (.27, .29, .20), (.80, .24, .05), (.52, .52, .50), (.03, .03, .033)
BORRACHA = (.06, .06, .063)


def poe(bm, cor, pos=(0, 0, 0), rot=(0, 0, 0), chanfro=0, m='metal', seg=3, liso=.62):
    if chanfro:
        bmesh.ops.bevel(bm, geom=[e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > .5], offset=chanfro, segments=seg, affect='EDGES', clamp_overlap=True)
    bm.normal_update()
    camada = bm.loops.layers.color.new('Col')
    for f in bm.faces:
        f.smooth = True
        for l in f.loops:
            l[camada] = (*cor, 1)
    for e in bm.edges:
        e.smooth = len(e.link_faces) == 2 and e.calc_face_angle(3) < liso
    bm.transform(Matrix.Translation(pos) @ Euler(rot).to_matrix().to_4x4())
    TUDO[m].append(bm)


def caixa(x, y, z, topo=(1, 1), frente=(1, 1)):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        a, b, c = v.co
        if v.co.z > 0:
            a, b = a * topo[0], b * topo[1]
        if v.co.y > 0:
            a, c = a * frente[0], c * frente[1]
        v.co = (a * x, b * y, c * z)
    return bm


def torno(perfil, n=40, fecha=True):
    """Gira o perfil [(y, raio)] em volta do eixo do cano."""
    bm = bmesh.new()
    an = [[bm.verts.new((r * math.cos(2 * PI * i / n), y, r * math.sin(2 * PI * i / n))) for i in range(n)] for y, r in perfil]
    for a, b in zip(an, an[1:]):
        for i in range(n):
            k = (i + 1) % n
            bm.faces.new((a[i], b[i], b[k], a[k]))
    if fecha:
        bm.faces.new(an[0])
        bm.faces.new(an[-1][::-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def manga(secoes, n=28):
    """Corpo liso que passa por seções ovais: (x, y, z, meia largura, meia altura, inclinação, quanto é quadrado)."""
    bm = bmesh.new()
    an = []
    for x, y, z, a, b, inc, q in secoes:
        M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(inc, 4, 'X')
        v = []
        for i in range(n):
            t = 2 * PI * i / n
            c, s = math.cos(t), math.sin(t)
            v.append(bm.verts.new(M @ Vector((a * abs(c) ** (2 / q) * (1 if c >= 0 else -1), b * abs(s) ** (2 / q) * (1 if s >= 0 else -1), 0))))
        an.append(v)
    for a, b in zip(an, an[1:]):
        for i in range(n):
            k = (i + 1) % n
            bm.faces.new((a[i], a[k], b[k], b[i]))
    bm.faces.new(an[0][::-1])
    bm.faces.new(an[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def cano(pontos, r, n=14):
    """Tubo dobrado por uma linha de pontos."""
    bm = bmesh.new()
    P = [Vector(p) for p in pontos]
    an = []
    for i, p in enumerate(P):
        d = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized()
        u = d.cross(Vector((1, 0, 0)))
        u = (u if u.length > .01 else Vector((0, 0, 1))).normalized()
        w = d.cross(u)
        an.append([bm.verts.new(p + u * r * math.cos(2 * PI * k / n) + w * r * math.sin(2 * PI * k / n)) for k in range(n)])
    for a, b in zip(an, an[1:]):
        for i in range(n):
            k = (i + 1) % n
            bm.faces.new((a[i], a[k], b[k], b[i]))
    bm.faces.new(an[0][::-1])
    bm.faces.new(an[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def parafuso(x, y, z, r=.0045):
    s = 1 if x > 0 else -1
    poe(torno([(0, r * 1.05), (.0018, r), (.0028, r * .8)], 18), CLARO, (x, y, z), (0, 0, -s * PI / 2))
    poe(caixa(r * 1.5, .0008, r * .32), ESCURO, (x + s * .0029, y, z), (0, .7 * s, s * PI / 2))


Z = .082  # eixo do cano de cima
T = Z - .034  # eixo do tambor
R = .058  # raio do tambor
# cano: tubo largo com anéis, boca chanfrada e furo escuro
poe(torno([(.135, .0285), (.15, .030), (.155, .0305), (.385, .0285), (.388, .0325), (.392, .0335), (.418, .0335), (.424, .0315), (.424, .0262), (.40, .0245)], 48, False), ACO, (0, 0, Z))
poe(torno([(.39, .0246), (.392, .001)], 32, False), ESCURO, (0, 0, Z))
poe(torno([(.3995, .0339), (.4005, .0345), (.4075, .0345), (.4085, .0339)], 48, False), LARANJA, (0, 0, Z))
for y in (.20, .285):
    poe(torno([(y, .0305), (y + .002, .0335), (y + .012, .0335), (y + .014, .0305)], 48, False), ACO, (0, 0, Z))
# capa ventilada em volta do cano
poe(manga([(0, .165, Z - .006, .036, .041, PI / 2, 2.6), (0, .17, Z - .006, .038, .043, PI / 2, 2.8), (0, .262, Z - .006, .036, .041, PI / 2, 2.8), (0, .268, Z - .006, .033, .038, PI / 2, 2.6)], 40), CORPO)
for i in range(4):
    for s in (-1, 1):
        poe(manga([(s * .033, .182 + i * .021, Z - .002, .0055, .0135, 0, 2)] and [(s * .0352, .184 + i * .021, Z - .012, .0045, .0055, 0, 2), (s * .0352, .184 + i * .021, Z + .012, .0045, .0055, 0, 2)], 16), ESCURO)
# tambor com seis câmaras: cintura, gomos e a ponta das granadas à vista
bm = bmesh.new()
n = 96
pf = [(.008, R * .9), (.012, R), (.030, R), (.036, R * .965), (.085, R * .965), (.091, R), (.112, R), (.116, R * .93)]
an = []
for y, r in pf:
    v = []
    for i in range(n):
        a = 2 * PI * i / n
        g = max(0, math.cos(6 * a)) ** 3 * (.0085 if .03 < y < .1 else .002)
        v.append(bm.verts.new(((r - g) * math.cos(a), y, (r - g) * math.sin(a))))
    an.append(v)
for a, b in zip(an, an[1:]):
    for i in range(n):
        k = (i + 1) % n
        bm.faces.new((a[i], b[i], b[k], a[k]))
bm.faces.new(an[0])
bm.faces.new(an[-1][::-1])
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
poe(bm, ACO, (0, 0, T))
for i in range(6):
    a = PI / 2 + i * PI / 3
    x, z = .0345 * math.cos(a), T + .0345 * math.sin(a)
    poe(torno([(.1165, .0155), (.1178, .0150), (.1178, .0132), (.112, .0130)], 24, False), CLARO, (x, 0, z))
    poe(torno([(.112, .0128), (.1185, .0118), (.1225, .0085), (.1245, .004), (.1248, .0005)], 24, False), LARANJA, (x, 0, z))
    poe(torno([(.0055, .0155), (.0042, .0150), (.0042, .003), (.0052, .0025)], 24, False), (.45, .30, .09), (x, 0, z))
poe(torno([(.1165, .012), (.126, .011), (.128, .008), (.128, .0005)], 24, False), CLARO, (0, 0, T))
# armação: placa de trás, ponte de cima e suporte da frente
poe(manga([(0, -.004, Z - .030, .040, .052, PI / 2, 3.2), (0, .004, Z - .030, .041, .053, PI / 2, 3.2)], 44), CORPO)
poe(manga([(0, -.062, Z - .020, .027, .034, PI / 2, 3), (0, -.045, Z - .021, .031, .040, PI / 2, 3), (0, -.004, Z - .026, .034, .045, PI / 2, 3)], 40), CORPO)
poe(manga([(0, -.060, Z + .037, .017, .0095, PI / 2, 3.4), (0, -.030, Z + .038, .020, .011, PI / 2, 3.4), (0, .140, Z + .038, .020, .011, PI / 2, 3.4), (0, .175, Z + .034, .018, .010, PI / 2, 3.4)], 32), CORPO)
poe(manga([(0, .122, Z - .022, .034, .046, PI / 2, 2.8), (0, .136, Z - .020, .035, .046, PI / 2, 2.8), (0, .160, Z - .008, .034, .040, PI / 2, 2.6)], 40), CORPO)
for s in (-1, 1):
    for y, z in ((-.040, Z - .006), (-.016, Z - .040), (.146, Z - .014)):
        parafuso(s * (.0305 if y < -.03 else .0333), y, z)
    parafuso(s * .0195, .020, Z + .038, .0036)
    parafuso(s * .0195, .100, Z + .038, .0036)
# alavanca que solta o tambor
poe(manga([(-.036, -.030, Z - .030, .003, .006, .5, 2.4), (-.041, -.034, Z - .044, .003, .007, .5, 2.4), (-.042, -.040, Z - .058, .003, .005, .5, 2.2)], 18), LARANJA)
# empunhadura de borracha, com dedos marcados
poe(manga([(0, -.006, .036, .0150, .0230, -.32, 2.6), (0, -.016, .014, .0158, .0235, -.32, 2.5), (0, -.022, -.004, .0150, .0215, -.32, 2.5), (0, -.029, -.022, .0160, .0232, -.32, 2.5), (0, -.035, -.040, .0152, .0215, -.32, 2.5), (0, -.041, -.058, .0162, .0235, -.32, 2.5), (0, -.047, -.076, .0165, .0245, -.32, 2.6), (0, -.049, -.082, .0150, .0225, -.32, 2.6)], 32), BORRACHA, m='punho')
for i in range(7):
    for s in (-1, 1):
        poe(caixa(.0022, .026, .0022), BORRACHA, (s * .0158, -.0225 - i * .0032, .002 - i * .0095), (-.32, 0, 0), .0008, 'punho', 2)
# gatilho e guarda em arco
poe(cano([(0, .014, .030), (0, .017, .020), (0, .0155, .010), (0, .011, .002)], .0034), CLARO)
poe(cano([(0, -.004, -.012), (0, .012, -.0135), (0, .028, -.0125), (0, .040, -.006), (0, .046, .005), (0, .046, .018), (0, .042, .028)], .0036), ACO)
# punho da frente, embaixo do tambor: é onde a mão esquerda segura
poe(manga([(0, -.006, T - R - .004, .017, .007, PI / 2, 2.8), (0, .004, T - R - .010, .021, .012, PI / 2, 2.8), (0, .060, T - R - .012, .022, .014, PI / 2, 2.8), (0, .118, T - R - .008, .020, .012, PI / 2, 2.8), (0, .130, T - R - .002, .016, .007, PI / 2, 2.8)], 32), BORRACHA, m='punho')
for i in range(8):
    poe(manga([(0, .014 + i * .0125, T - R - .0118, .0232, .0150, PI / 2, 2.8), (0, .019 + i * .0125, T - R - .0118, .0232, .0150, PI / 2, 2.8)], 32), BORRACHA, chanfro=.0012, m='punho', seg=2)
poe(manga([(0, .124, T - R + .006, .012, .006, PI / 2, 2.6), (0, .150, Z - .056, .016, .012, PI / 2, 2.6), (0, .170, Z - .042, .018, .010, PI / 2, 2.6)], 24), CORPO)
# coronha de tubos com apoio de borracha
for s in (-1, 1):
    poe(cano([(s * .010, -.050, Z + .012), (s * .012, -.10, Z + .014), (s * .012, -.19, Z + .012), (s * .012, -.27, Z + .004), (s * .011, -.300, Z - .004)], .0062), ACO)
poe(cano([(0, -.056, Z - .034), (0, -.10, Z - .044), (0, -.19, Z - .070), (0, -.29, Z - .088)], .0062), ACO)
poe(manga([(0, -.145, Z + .020, .020, .013, PI / 2, 2.6), (0, -.15, Z + .0215, .022, .0145, PI / 2, 2.6), (0, -.225, Z + .019, .021, .0135, PI / 2, 2.6), (0, -.232, Z + .016, .018, .011, PI / 2, 2.6)], 28), BORRACHA, m='punho')
poe(manga([(0, -.300, Z + .026, .013, .010, 0, 2.8), (0, -.304, Z + .016, .0185, .0135, 0, 2.8), (0, -.306, Z - .035, .0195, .0145, 0, 2.8), (0, -.304, Z - .090, .0185, .0135, 0, 2.8), (0, -.299, Z - .101, .013, .010, 0, 2.8)], 28), BORRACHA, m='punho')
# trilho, alça de mira e poste com ponto aceso, na mesma altura de antes
for i in range(10):
    poe(caixa(.0225, .0052, .006, (.86, 1)), ACO, (0, -.030 + i * .0105, Z + .051), chanfro=.0009, seg=2)
poe(caixa(.016, .112, .005), ACO, (0, .0175, Z + .0475), chanfro=.001, seg=2)
poe(manga([(0, -.047, Z + .0485, .0165, .006, PI / 2, 3.5), (0, -.062, Z + .0485, .0165, .006, PI / 2, 3.5)], 24), ACO)
for s in (-1, 1):
    poe(manga([(s * .0125, -.055, Z + .050, .0032, .006, 0, 3), (s * .0125, -.055, Z + .078, .0027, .0048, 0, 3), (s * .0125, -.055, Z + .0855, .0018, .003, 0, 2.6)], 18), ACO)
poe(manga([(0, .330, Z + .028, .010, .008, 0, 3), (0, .332, Z + .047, .0055, .006, 0, 2.8), (0, .334, Z + .060, .0019, .0030, 0, 2.6), (0, .334, Z + .0745, .0016, .0024, 0, 2.6)], 20), ACO)
poe(caixa(.0045, .004, .005), (1, .42, .08), (0, .3315, Z + .0755), m='luz')
# argola da bandoleira
poe(cano([(.0, -.3 + .0, Z - .10)] and [(.018 * math.cos(a) * .6, .165, Z - .062 - .010 * (1 - math.sin(a))) for a in [i * 2 * PI / 20 for i in range(21)]], .0016, 8), CLARO)

bpy.ops.wm.read_factory_settings(use_empty=True)
cena = bpy.context.scene.collection
tri = 0
for nome, metal, rugoso, brilho in (('metal', .6, .42, 0), ('punho', 0, .78, 0), ('luz', 0, .4, 2.2)):
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rugoso
    c = m.node_tree.nodes.new('ShaderNodeVertexColor')
    c.layer_name = 'Col'
    m.node_tree.links.new(c.outputs['Color'], b.inputs['Base Color'])
    if brilho:
        b.inputs['Emission Color'].default_value = (1, .42, .08, 1)
        b.inputs['Emission Strength'].default_value = brilho
    bm = bmesh.new()
    for q in TUDO[nome]:
        t = bpy.data.meshes.new('t')
        q.to_mesh(t)
        bm.from_mesh(t)
        q.free()
    me = bpy.data.meshes.new(nome)
    bm.to_mesh(me)
    me.materials.append(m)
    o = bpy.data.objects.new(nome, me)
    cena.objects.link(o)
    o.select_set(True)
    me.calc_loop_triangles()
    tri += len(me.loop_triangles)
print('lancador:', tri, 'triangulos')
bpy.ops.export_scene.gltf(filepath=sys.argv[1], use_selection=True, export_animations=False, export_vertex_color='MATERIAL', export_draco_mesh_compression_enable=False)
