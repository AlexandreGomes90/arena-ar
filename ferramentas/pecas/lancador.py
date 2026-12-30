"""Lança-granadas em primeira pessoa, modelado por código no Blender. Desenho próprio, sem copiar arma real.

Uso:  pip install bpy
      python ferramentas/pecas/lancador.py fp/lancador.glb

Espaço da arma no jogo: cano para -Z, altura em Y, origem na empunhadura (veja VIEW, em fp/fp.js).
Aqui no Blender: cano para +Y, altura em Z. A exportação converte.
"""
import math
import random
import sys

import bpy  # precisa vir antes do bmesh
import bmesh
from mathutils import Euler, Matrix, Vector, noise

H = math.pi / 2
random.seed(11)
TUDO = []
ACO, CORPO, BORRACHA, LARANJA, CLARO = (.21, .22, .235), (.33, .35, .285), (.055, .055, .06), (.80, .24, .05), (.50, .51, .52)
LUZ = (1, .42, .08)


def peca(bm, cor, pos, rot=(0, 0, 0), chanfro=0, luz=False, gasto=1.0, seg=2):
    borda = set()
    if chanfro:
        borda = set(bmesh.ops.bevel(bm, geom=list(bm.edges), offset=chanfro, segments=seg, affect='EDGES', clamp_overlap=True)['faces'])
    camada = bm.loops.layers.color.new('Col')
    bm.normal_update()
    M = Matrix.Translation(pos) @ Euler(rot).to_matrix().to_4x4()
    tom = random.uniform(.93, 1.07)
    for f in bm.faces:
        for l in f.loops:
            p = M @ l.vert.co
            n = noise.noise(p * 38) * .5 + noise.noise(p * 130) * .5
            c = Vector(cor) * tom
            if not luz:
                c = c * (1 + .28 * n)
                if f in borda:
                    c = c.lerp(Vector((.40, .39, .37)), min(.6, gasto * max(0, .32 + n) * .8))  # quina gasta
            l[camada] = (*[max(0, min(1, x)) for x in c], 1)
        f.material_index = 1 if luz else 0
        f.smooth = True
    for e in bm.edges:
        e.smooth = len(e.link_faces) == 2 and e.calc_face_angle(3) < .6
    bm.transform(M)
    TUDO.append(bm)


def caixa(x, y, z, topo=(1, 1), frente=(1, 1)):
    """Caixa x por y por z; topo afina x e y em cima, frente afina x e z na ponta do cano."""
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


def tubo(r, h, n=20, furo=0):
    """Cilindro deitado no eixo do cano. Com furo, vira anel."""
    bm = bmesh.new()
    if not furo:
        bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r, depth=h)
    else:
        v = []
        for i in range(n):
            a = 2 * math.pi * i / n
            for rr, z in ((r, -h / 2), (r, h / 2), (furo, h / 2), (furo, -h / 2)):
                v.append(bm.verts.new((rr * math.cos(a), rr * math.sin(a), z)))
        for i in range(n):
            for j in range(4):
                a, b, k = i * 4 + j, i * 4 + (j + 1) % 4, ((i + 1) % n) * 4
                bm.faces.new((v[a], v[k + j], v[k + (j + 1) % 4], v[b]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.transform(Matrix.Rotation(-H, 4, 'X'))
    return bm


Z = .082  # altura do cano
# cano largo, com boca aberta e anéis
peca(tubo(.036, .30, 24, .027), ACO, (0, .27, Z))
peca(tubo(.043, .045, 24, .027), CORPO, (0, .405, Z), chanfro=.003)
peca(tubo(.0445, .010, 24, .030), LARANJA, (0, .372, Z), chanfro=.001)
peca(tubo(.027, .004, 24), BORRACHA, (0, .16, Z))
# capa do cano, de oito lados, com frestas
peca(tubo(.047, .17, 8, .037), CORPO, (0, .245, Z), (0, math.pi / 8, 0), .003)
for i in range(4):
    for s in (-1, 1):
        peca(caixa(.004, .022, .012), BORRACHA, (s * .0445, .185 + i * .038, Z + .004))
# corpo
peca(caixa(.074, .235, .092, (.8, .98), (.96, 1)), CORPO, (0, .035, Z - .004), chanfro=.007)
peca(caixa(.050, .20, .012, (.8, .97)), ACO, (0, .035, Z + .046), chanfro=.002)
peca(caixa(.066, .05, .078, (.8, .9)), ACO, (0, -.098, Z - .006), chanfro=.007)
# tampa lateral com três luzes: uma por granada no pente
for s in (-1, 1):
    peca(caixa(.006, .115, .046), ACO, (s * .0365, .045, Z - .012), (0, -s * .07, 0), .003)
    for i in range(3):
        peca(caixa(.004, .016, .008), LUZ, (s * .0402, .010 + i * .034, Z - .004), (0, -s * .07, 0), luz=True)
# parafusos e alavanca
for s in (-1, 1):
    for y in (-.052, .125):
        b = tubo(.0052, .006, 8)
        peca(b, CLARO, (s * .036, y, Z + .018), (0, 0, H))
peca(caixa(.010, .040, .010), LARANJA, (-.041, -.055, Z - .024), (.35, 0, 0), .002)
# pente curvo embaixo, à frente da mão
peca(caixa(.052, .085, .080, (1.04, 1.06), (.96, 1)), ACO, (0, .078, Z - .080), (.12, 0, 0), .007)
peca(caixa(.055, .088, .014), LARANJA, (0, .073, Z - .122), (.12, 0, 0), .004)
# empunhadura, gatilho e guarda
peca(caixa(.033, .046, .115, (1.05, 1.1)), BORRACHA, (0, -.030, -.026), (-.30, 0, 0), .009, gasto=.1)
peca(caixa(.007, .010, .028), CLARO, (0, .012, .014), (.3, 0, 0), .002)
peca(caixa(.012, .060, .005), ACO, (0, .012, -.012), chanfro=.0015)
peca(caixa(.012, .005, .036), ACO, (0, .040, .004), chanfro=.0015)
# punho da frente
peca(caixa(.036, .125, .030, (1.1, 1)), BORRACHA, (0, .235, Z - .054), chanfro=.008, gasto=.1)
for i in range(6):
    peca(caixa(.040, .007, .024), BORRACHA, (0, .185 + i * .020, Z - .056), chanfro=.003, gasto=.1)
# coronha: haste e apoio de ombro
peca(tubo(.0165, .13, 14), ACO, (0, -.180, Z + .004))
peca(caixa(.042, .085, .105, (.8, 1), (.75, .55)), CORPO, (0, -.262, Z - .022), chanfro=.009)
peca(caixa(.044, .020, .118, (.85, 1)), BORRACHA, (0, -.311, Z - .024), chanfro=.007, gasto=.1)
# trilho e mira: alça atrás, poste na frente
for i in range(9):
    peca(caixa(.024, .008, .008), ACO, (0, -.045 + i * .020, Z + .055), chanfro=.001)
for s in (-1, 1):
    peca(caixa(.005, .012, .030, (.8, .8)), ACO, (s * .0125, -.055, Z + .070), chanfro=.0012)
peca(caixa(.030, .012, .007), ACO, (0, -.055, Z + .058), chanfro=.0012)
peca(caixa(.020, .014, .016), ACO, (0, .335, Z + .042), chanfro=.002)
peca(caixa(.0035, .006, .030), ACO, (0, .335, Z + .060))
peca(caixa(.0045, .004, .005), LUZ, (0, .3315, Z + .0755), luz=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
mats = []
for nome, metal, rugoso, brilho in (('corpo', .5, .5, 0), ('luz', 0, .4, 2.2)):
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rugoso
    c = m.node_tree.nodes.new('ShaderNodeVertexColor')
    c.layer_name = 'Col'
    m.node_tree.links.new(c.outputs['Color'], b.inputs['Base Color'])
    if brilho:
        b.inputs['Emission Color'].default_value = (*LUZ, 1)
        b.inputs['Emission Strength'].default_value = brilho
    mats.append(m)
bm = bmesh.new()
for q in TUDO:
    t = bpy.data.meshes.new('t')
    q.to_mesh(t)
    bm.from_mesh(t)
    q.free()
me = bpy.data.meshes.new('lancador')
bm.to_mesh(me)
for m in mats:
    me.materials.append(m)
o = bpy.data.objects.new('lancador', me)
bpy.context.scene.collection.objects.link(o)
me.calc_loop_triangles()
print('lancador:', len(me.loop_triangles), 'triangulos')
o.select_set(True)
bpy.ops.export_scene.gltf(filepath=sys.argv[1], use_selection=True, export_animations=False, export_vertex_color='MATERIAL')
