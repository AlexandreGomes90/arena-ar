"""Armaduras do Titã, do granadeiro e da dupla de elite, modeladas por código no Blender. Sem gerador de 3D e sem serviço pago.

Uso:  pip install bpy
      python ferramentas/pecas/pecas.py m2/soldado.glb m2 tita   (ou granadeiro, ou elite)

Gera m2/<nome>.glb: uma malha por osso, com cor e desgaste nos vértices, e dois materiais (pecas e luz).
O jogo junta tudo e prende cada peça ao osso de mesmo nome (veja armadura, em fp/soldado.js).
Limites por inimigo: 4 mil triângulos e 300 KB. testes/armaduras.spec.js confere.
Pose de repouso do soldado: a frente é -X, a largura é Y, a altura é Z, em metros. L fica em Y positivo ou negativo conforme o osso.
"""
import math
import random
import sys

import bpy  # precisa vir antes do bmesh
import bmesh
from mathutils import Euler, Matrix, Vector, noise

ENTRADA, SAIDA, NOME = sys.argv[1:4]
H = math.pi / 2
random.seed(7)
OSSOS = {}  # osso -> [(bmesh, cor, metal gasto, luz)]


def peca(osso, bm, cor, pos, rot=(0, 0, 0), chanfro=0, luz=False, gasto=1.0):
    antes = set(bm.faces)
    if chanfro:
        r = bmesh.ops.bevel(bm, geom=list(bm.edges), offset=chanfro, segments=1, affect='EDGES', clamp_overlap=True)
        borda = set(r['faces'])
    else:
        borda = set()
    camada = bm.loops.layers.color.new('Col')
    bm.normal_update()
    M = Matrix.Translation(pos) @ Euler(rot).to_matrix().to_4x4()
    zs = [v.co.z for v in bm.verts]
    z0, z1 = min(zs), max(zs)
    tom = random.uniform(.9, 1.1)
    for f in bm.faces:
        for l in f.loops:
            p = M @ l.vert.co
            n = noise.noise(p * 9) * .5 + noise.noise(p * 31) * .5
            c = Vector(cor) * tom
            if not luz:
                # sujeira embaixo, desgaste claro nas quinas
                c = c * (.72 + .28 * (l.vert.co.z - z0) / max(.001, z1 - z0)) * (1 + .35 * n)
                if f in borda:
                    k = gasto * max(0, .55 + n)
                    c = c.lerp(Vector((.42, .41, .39)), min(.75, k * .7))
            l[camada] = (*[max(0, min(1, x)) for x in c], 1)
        f.material_index = 1 if luz else 0
        f.smooth = True
    for e in bm.edges:
        # Curva fica lisa, quina fica viva
        e.smooth = len(e.link_faces) == 2 and e.calc_face_angle(3) < .75
    bm.transform(M)
    OSSOS.setdefault(osso, []).append(bm)


def caixa(d, topo=(1, 1), frente=(1, 1)):
    """Caixa de tamanho d; topo afina x e y, frente afina y e z da face -X."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        x, y, z = v.co
        if v.co.z > 0:
            x, y = x * topo[0], y * topo[1]
        if v.co.x < 0:
            y, z = y * frente[0], z * frente[1]
        v.co = (x * d[0], y * d[1], z * d[2])
    return bm


def cilindro(r, h, n=10, r2=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=h)
    return bm


def cupula(r, s, corte=-.35, n=14):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=n, v_segments=9, radius=r)
    for v in bm.verts:
        v.co = (v.co.x * s[0], v.co.y * s[1], max(v.co.z, corte * r) * s[2])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.002)
    return bm


def casca(r, esp, alt, a0, a1, n=8, abre=1.0):
    """Placa curva em pé: arco de a0 a a1 (0 é a frente, -X), espessura esp, altura alt. abre alarga o topo."""
    bm = bmesh.new()
    v = []
    for i in range(n + 1):
        a = a0 + (a1 - a0) * i / n
        for rr, z in ((r, 0), (r + esp, 0), ((r + esp) * abre, alt), (r * abre, alt)):
            v.append(bm.verts.new((-rr * math.cos(a), rr * math.sin(a), z)))
    for i in range(n):
        for j in range(4):
            a, b = i * 4 + j, i * 4 + (j + 1) % 4
            bm.faces.new((v[a], v[b], v[b + 4], v[a + 4]))
    bm.faces.new(v[3::-1])
    bm.faces.new(v[-4:])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def ponto(osso):
    return arm.matrix_world @ arm.data.bones[osso].head_local


def meio(osso, t=.5):
    b = arm.data.bones[osso]
    return ponto(osso).lerp(arm.matrix_world @ b.children[0].head_local, t)


def lado(osso):
    return 1 if ponto(osso).y > 0 else -1


def tita():
    ACO, PLACA, PRETO, LUZ = (.17, .175, .195), (.40, .065, .04), (.03, .03, .035), (1, .16, .03)
    # 1. capacete fechado, sem pescoço: a cabeça some dentro da gola
    peca('Head', cupula(.172, (1.12, .94, 1.08), n=18), ACO, (-.04, 0, 1.70))
    peca('Head', caixa((.15, .23, .15), (1, 1.1), (.45, .8)), ACO, (-.145, 0, 1.615), chanfro=.014)
    # visor em cunha: duas fendas inclinadas e um olho no meio da testa
    for s in (-1, 1):
        peca('Head', caixa((.03, .10, .026)), LUZ, (-.213, s * .058, 1.70), (s * .34, 0, s * -.42), luz=True)
        peca('Head', caixa((.10, .035, .12), (.8, .8)), PLACA, (-.10, s * .125, 1.62), (0, 0, s * -.25), .01)
    peca('Head', cilindro(.022, .03, 10), LUZ, (-.215, 0, 1.775), (0, H, 0), luz=True)
    peca('Head', caixa((.26, .10, .045), (.75, .7)), PLACA, (-.05, 0, 1.885), (0, .12, 0), .014)
    # 2. gola alta, aberta na frente
    for a, b in ((.62, 2.5), (-2.5, -.62)):
        peca('Chest', casca(.215, .035, .17, a, b, 8, 1.2), PLACA, (-.01, 0, 1.485), chanfro=.007)
    # peito, com o reator aceso
    for s in (-1, 1):
        peca('Chest', caixa((.10, .23, .27), (1, .95), (.9, .85)), PLACA, (-.225, s * .122, 1.345), (0, .1, s * .16), .016)
    peca('Chest', caixa((.20, .46, .10), (.75, .7)), ACO, (0, 0, 1.515), chanfro=.02)
    # reator na barriga: no peito, o braço da arma escondia a luz
    peca('Spine0', caixa((.09, .36, .23), (1, 1.12)), ACO, (-.215, 0, 1.095), chanfro=.02)
    peca('Spine0', cilindro(.082, .03, 18), PLACA, (-.262, 0, 1.095), (0, H, 0), .006)
    peca('Spine0', cilindro(.058, .036, 18), LUZ, (-.268, 0, 1.095), (0, H, 0), luz=True)
    # 3. mochila com duas chaminés, visíveis por cima dos ombros
    peca('Chest', caixa((.20, .42, .46), (.8, .85)), ACO, (.255, 0, 1.30), chanfro=.028)
    for s in (-1, 1):
        peca('Chest', cilindro(.068, .56), PLACA, (.27, s * .25, 1.36), (s * -.14, 0, 0), .01)
        peca('Chest', cilindro(.046, .16, 10, .062), PRETO, (.27, s * .302, 1.70), (s * -.14, 0, 0))
        peca('Chest', cilindro(.044, .012, 10), LUZ, (.27, s * .3145, 1.785), (s * -.14, 0, 0), luz=True)
        peca('Chest', caixa((.02, .05, .26)), LUZ, (.36, s * .09, 1.32), luz=True)
    # 4. ombreiras em três lâminas, a parte mais larga do corpo
    # A de cima é presa ao tronco: não some quando ele levanta a arma
    for n in ('UpperArmL', 'UpperArmR'):
        h, s = ponto(n), lado(n)
        peca('Chest', caixa((.33, .27, .15), (.68, .6)), PLACA, (h.x + .01, h.y + s * .055, h.z + .095), (-s * .30, 0, 0), .028)
        peca('Chest', caixa((.34, .05, .045)), ACO, (h.x + .01, h.y + s * .165, h.z + .035), (-s * .30, 0, 0), .012)
        peca(n, caixa((.23, .20, .10), (.92, .85)), ACO, (h.x, h.y + s * .13, h.z - .03), (-s * .62, 0, 0), .018)
        peca(n, caixa((.20, .17, .08), (.92, .85)), PLACA, (h.x, h.y + s * .21, h.z - .115), (-s * .74, 0, 0), .016)
    # 5. saiote, coxas, joelhos e canelas
    peca('Hips', caixa((.06, .17, .22), (1, 1.15)), PLACA, (-.18, 0, .86), (0, .08, 0), .014)
    for s in (-1, 1):
        peca('Hips', caixa((.20, .06, .20), (1, 1)), ACO, (0, s * .205, .88), (s * .16, 0, 0), .014)
    for n in ('ThighL', 'ThighR', 'CalfL', 'CalfR'):
        coxa = n.startswith('Thigh')
        c = meio(n)
        peca(n, caixa((.08, .18 if coxa else .15, .30 if coxa else .33), (1, 1.12), (.75, .92)), ACO,
             (c.x - (.10 if coxa else .08), c.y, c.z), chanfro=.015)
        if not coxa:
            j = ponto(n)
            peca(n, caixa((.09, .15, .13), (.8, .8), (.7, .7)), PLACA, (j.x - .10, j.y, j.z + .01), chanfro=.02)


def granadeiro():
    ACO, PANO, PRETO = (.17, .19, .14), (.30, .24, .13), (.03, .03, .034)
    VERDE, AMARELO, LUZ = (.16, .25, .08), (.70, .42, .04), (1, .55, .05)
    # 1. capacete de aba larga e máscara de gás com dois olhos redondos
    peca('Head', cupula(.172, (1.05, .98, .95), .1, 16), ACO, (-.02, 0, 1.70))
    peca('Head', cilindro(.26, .026, 18, .195), ACO, (-.02, 0, 1.712))
    peca('Head', caixa((.17, .21, .19), (1, 1), (.7, .85)), PRETO, (-.16, 0, 1.615), chanfro=.014, gasto=.2)
    for s in (-1, 1):
        peca('Head', cilindro(.05, .025, 12), ACO, (-.25, s * .055, 1.655), (0, H, 0))
        peca('Head', cilindro(.038, .032, 12), LUZ, (-.256, s * .055, 1.655), (0, H, 0), luz=True)
        peca('Head', cilindro(.05, .09, 12), ACO, (-.235, s * .098, 1.56), (0, H, s * .55))
        peca('Head', cilindro(.036, .012, 12), PRETO, (-.276, s * .124, 1.56), (0, H, s * .55))
    # 2. gola acolchoada de esquadrão antibomba
    peca('Chest', casca(.19, .05, .10, -2.6, 2.6, 10, 1.1), PANO, (-.02, 0, 1.475), chanfro=.012, gasto=.1)
    # 3. granadas grandes atravessadas no peito, sobre uma cinta
    for i in range(6):
        t = i / 5
        osso = 'Chest' if i < 4 else 'Spine0'
        x, y, z = -.235 - .03 * math.sin(t * math.pi), .185 - .37 * t, 1.45 - .36 * t
        peca(osso, cilindro(.043, .115, 8), VERDE, (x, y, z), (.8, 0, 0), .010)
        peca(osso, cilindro(.0445, .018, 8), AMARELO, (x, y + .012, z - .012), (.8, 0, 0))
        peca(osso, cilindro(.026, .03, 6, .018), LUZ, (x, y - .052, z + .05), (.8, 0, 0), luz=True)
    peca('Spine0', caixa((.06, .32, .22), (1, 1.1)), PANO, (-.20, .01, 1.02), chanfro=.02, gasto=.1)
    # 4. tubo do lançador atravessado nas costas, passando bem acima do ombro
    peca('Chest', caixa((.18, .36, .38), (.85, .9)), PANO, (.235, .02, 1.22), chanfro=.032, gasto=.1)
    q, eixo = .62, Vector((0, -math.sin(.62), math.cos(.62)))
    c = Vector((.275, -.10, 1.50))
    peca('Chest', cilindro(.098, .74, 14), ACO, c, (q, 0, 0), .008)
    for d, r in ((.34, .122), (.10, .112), (-.30, .118)):
        peca('Chest', cilindro(r, .055, 14), PRETO if d > 0 else AMARELO, c + eixo * d, (q, 0, 0))
    peca('Chest', cilindro(.08, .012, 14), LUZ, c + eixo * .372, (q, 0, 0), luz=True)
    # 5. três ogivas de reserva e bolsas largas na cintura
    for i in range(3):
        y = -.02 + i * .105
        peca('Chest', cilindro(.05, .30, 8), VERDE, (.365, y, 1.24))
        peca('Chest', cilindro(.05, .10, 8, .008), AMARELO, (.365, y, 1.44))
    for s in (-1, 1):
        peca('Hips', caixa((.21, .12, .20), (.9, .9)), PANO, (-.02, s * .235, .90), chanfro=.024, gasto=.1)
        peca('Hips', caixa((.215, .125, .05), (1, 1)), ACO, (-.02, s * .235, .985), chanfro=.01)
    for n in ('UpperArmL', 'UpperArmR'):
        h, s = ponto(n), lado(n)
        peca(n, caixa((.20, .15, .13), (.85, .8)), PANO, (h.x, h.y + s * .06, h.z + .01), (-s * .5, 0, 0), .03, gasto=.1)
    for n in ('CalfL', 'CalfR'):
        c, j = meio(n), ponto(n)
        peca(n, caixa((.07, .14, .30), (1, 1.1), (.8, .92)), PANO, (c.x - .08, c.y, c.z), chanfro=.02, gasto=.1)
        peca(n, caixa((.07, .14, .11), (.8, .8), (.75, .75)), ACO, (j.x - .095, j.y, j.z), chanfro=.018)


def elite():
    """Dupla de elite: placas claras, para o jogo pintar cada um de uma cor."""
    ACO, PLACA, PRETO, LUZ = (.20, .205, .22), (.62, .62, .62), (.03, .03, .035), (1, 1, 1)
    # 1. capacete com crista alta e fenda única
    peca('Head', cupula(.165, (1.12, .92, 1.05), n=16), PLACA, (-.03, 0, 1.70))
    peca('Head', caixa((.13, .20, .14), (1, 1.1), (.4, .8)), ACO, (-.14, 0, 1.61), chanfro=.012)
    peca('Head', caixa((.03, .20, .03), (1, 1), (.9, 1)), LUZ, (-.20, 0, 1.70), luz=True)
    peca('Head', caixa((.36, .028, .17), (.62, .5)), PLACA, (.0, 0, 1.92), (0, -.12, 0), .008)
    peca('Head', caixa((.30, .034, .02)), LUZ, (.0, 0, 1.845), (0, -.12, 0), luz=True)
    # 2. peito em cunha
    for s in (-1, 1):
        peca('Chest', caixa((.09, .22, .29), (1, .95), (.85, .85)), PLACA, (-.22, s * .117, 1.335), (0, .1, s * .22), .015)
    peca('Chest', caixa((.03, .05, .20)), LUZ, (-.262, 0, 1.33), luz=True)
    peca('Chest', caixa((.18, .42, .08), (.75, .7)), ACO, (0, 0, 1.51), chanfro=.018)
    peca('Chest', caixa((.13, .32, .36), (.8, .8)), ACO, (.215, 0, 1.30), chanfro=.024)
    # 3. ombreiras em ponta, viradas para cima: a marca da dupla
    for n in ('UpperArmL', 'UpperArmR'):
        h, s = ponto(n), lado(n)
        peca('Chest', caixa((.24, .20, .13), (.7, .5)), PLACA, (h.x, h.y + s * .05, h.z + .08), (-s * .25, 0, 0), .022)
        peca('Chest', caixa((.15, .035, .34), (.15, 1)), PLACA, (h.x + .01, h.y + s * .15, h.z + .22), (-s * .34, 0, 0), .008)
        peca('Chest', caixa((.03, .045, .20), (.4, 1)), LUZ, (h.x - .045, h.y + s * .135, h.z + .15), (-s * .34, 0, 0), luz=True)
        peca(n, caixa((.18, .16, .12), (.9, .85)), ACO, (h.x, h.y + s * .14, h.z - .06), (-s * .66, 0, 0), .016)
    # 4. cintura, coxas e canelas
    peca('Hips', caixa((.05, .16, .20), (1, 1.2)), PLACA, (-.175, 0, .87), (0, .08, 0), .012)
    for n in ('ThighL', 'ThighR', 'CalfL', 'CalfR'):
        coxa = n.startswith('Thigh')
        c = meio(n)
        peca(n, caixa((.07, .16 if coxa else .14, .26 if coxa else .33), (1, 1.12), (.7, .92)), ACO if coxa else PLACA,
             (c.x - (.10 if coxa else .08), c.y, c.z), chanfro=.014)
        if not coxa:
            j = ponto(n)
            peca(n, caixa((.08, .13, .12), (.8, .8), (.7, .7)), ACO, (j.x - .10, j.y, j.z + .01), chanfro=.018)


def materiais():
    out = []
    for nome, metal, rugoso, brilho in (('pecas', .45, .55, 0), ('luz', 0, .4, 5)):
        m = bpy.data.materials.new(nome)
        m.use_nodes = True
        a = m.node_tree
        b = a.nodes['Principled BSDF']
        b.inputs['Metallic'].default_value = metal
        b.inputs['Roughness'].default_value = rugoso
        c = a.nodes.new('ShaderNodeVertexColor')
        c.layer_name = 'Col'
        a.links.new(c.outputs['Color'], b.inputs['Base Color'])
        if brilho:
            b.inputs['Emission Color'].default_value = (1, .16, .03, 1) if NOME == 'tita' else (1, .5, .05, 1)
            b.inputs['Emission Strength'].default_value = brilho
        out.append(m)
    return out


def junta():
    """Uma malha por osso, na pose de repouso. O nome da malha é o nome do osso."""
    objs, mats = [], materiais()
    for osso, l in OSSOS.items():
        bm = bmesh.new()
        me = bpy.data.meshes.new('peca_' + osso)
        for q in l:
            t = bpy.data.meshes.new('t')
            q.to_mesh(t)
            bm.from_mesh(t)
            q.free()
        bm.to_mesh(me)
        bm.free()
        for m in mats:
            me.materials.append(m)
        o = bpy.data.objects.new('peca_' + osso, me)
        bpy.context.scene.collection.objects.link(o)
        objs.append(o)
    return objs


bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=ENTRADA)
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
arm.data.pose_position = 'REST'
bpy.context.view_layer.update()
{'tita': tita, 'granadeiro': granadeiro, 'elite': elite}[NOME]()
PECAS = junta()
tri = 0
for o in PECAS:
    o.data.calc_loop_triangles()
    tri += len(o.data.loop_triangles)
print(f'{NOME}: {len(PECAS)} malhas, {tri} triangulos')
# As peças saem no espaço da pele do soldado: é nele que o jogo guarda o repouso de cada osso
pele = next(o for o in bpy.data.objects if o.type == 'MESH' and o.find_armature())
for o in PECAS:
    o.matrix_world = pele.matrix_world.inverted()
bpy.ops.object.select_all(action='DESELECT')
for o in PECAS:
    o.select_set(True)
bpy.ops.export_scene.gltf(filepath=f'{SAIDA}/{NOME}.glb', use_selection=True, export_animations=False, export_vertex_color='MATERIAL')
