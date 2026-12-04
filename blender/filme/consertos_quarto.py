"""Consertos de modelos do quarto (2026-12-03, noite; Guilherme, vendo o filme: "alguns modelos do quarto estão
estranhos, a caneca não tem burao pra por o liquido, o mouse nao tem scroll e a divisao dos dois clicks [...], os
livros parecem que atravessam a estante").

- Caneca: o cilindro tinha tampa em cima (a casca do SOLIDIFY fechava a boca). Sai a tampa; dentro, café (um disco
  escuro e brilhante a ~3/4 da altura).
- Mouse: era um elipsoide liso. Agora tem a divisão dos dois botões (um sulco de 1,4 mm no meio, da ponta até o fim dos
  botões, e outro atravessado separando os botões da palma) e a rodinha (borracha cinza-escura, num rasgo).
- Livros: estavam nas alturas 0,42 e 0,84 m do piso, mas as tábuas da estante (steel_frame_shelves_03 do Poly Haven,
  na escala 0,85) ficam em 0,26, 0,56, 0,92, 1,12, 1,49 e 1,96 m: a 1ª fila flutuava e atravessava a tábua de 0,56 e a
  2ª atravessava a de 0,92. Agora a 1ª fila fica em cima da tábua de 0,56 e a 2ª em cima da de 1,12.

As malhas da caneca e do mouse são as mesmas nos 5 andares (o quarto e os 4 apartamentos de cima): o conserto vale
para todos. Os livros de cada andar sobem o mesmo tanto. Roda uma vez por arquivo (marca na cena).

Uso: "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b blender/filme/filme-leve.blend
       -P blender/filme/consertos_quarto.py -- --salvar
(sem --salvar, só confere e imprime). leve.py chama antes de salvar: o filme-leve.blend, de onde sai o render,
nasce sempre consertado. O filme.blend (a cidade inteira; abrir e avaliar estoura a memória do PC) não foi mexido.
"""
import math
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
cena = bpy.context.scene
MARCA = 'consertos_quarto_2026_12_03'


def material(nome, cor, rug, especular=0.5, coat=0.0):
    m = bpy.data.materials.get(nome) or bpy.data.materials.new(nome)
    m.use_nodes = True
    p = m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value = (*cor, 1.0)
    p.inputs['Roughness'].default_value = rug
    if 'Specular IOR Level' in p.inputs:
        p.inputs['Specular IOR Level'].default_value = especular
    if coat and 'Coat Weight' in p.inputs:
        p.inputs['Coat Weight'].default_value = coat
    return m


def elipsoide(nome, a, b, c, seg=64, aneis=32):
    me = bpy.data.meshes.new(nome)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=aneis, radius=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * a, v.co.y * b, v.co.z * c))
    bm.to_mesh(me)
    bm.free()
    return me


def caixa(nome, x0, x1, y0, y1, z0, z1):
    me = bpy.data.meshes.new(nome)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((x0 if v.co.x < 0 else x1, y0 if v.co.y < 0 else y1, z0 if v.co.z < 0 else z1))
    bm.to_mesh(me)
    bm.free()
    return me


temporarios = []


def objeto(me):
    o = bpy.data.objects.new(me.name, me)
    cena.collection.objects.link(o)
    temporarios.append(o)
    return o


def menos(base_me, *cortadores):
    """base - cortadores (booleano exato), devolve uma malha nova."""
    b = objeto(base_me)
    for c in cortadores:
        md = b.modifiers.new('menos', 'BOOLEAN')
        md.operation = 'DIFFERENCE'
        md.solver = 'EXACT'
        md.object = objeto(c) if isinstance(c, bpy.types.Mesh) else c
    dg = bpy.context.evaluated_depsgraph_get()
    return bpy.data.meshes.new_from_object(b.evaluated_get(dg))


def caneca():
    alvo = bpy.data.objects.get('Caneca')
    if not alvo:
        print('CONSERTO: sem caneca')
        return
    me = alvo.data
    bm = bmesh.new()
    bm.from_mesh(me)
    zmax = max(v.co.z for v in bm.verts)
    tampa = [f for f in bm.faces if f.normal.z > 0.9 and f.calc_center_median().z > zmax - 1e-4]
    bmesh.ops.delete(bm, geom=tampa, context='FACES_ONLY')
    # o café: um disco dentro, a 3/4 da altura (a parede tem 5 mm; o disco fica 0,5 mm longe dela)
    raio_dentro = max(math.hypot(v.co.x, v.co.y) for v in bm.verts) - 0.005 - 0.0005
    altura = zmax - min(v.co.z for v in bm.verts)
    z_cafe = zmax - 0.22 * altura
    d = bmesh.ops.create_circle(bm, cap_ends=True, segments=32, radius=raio_dentro)
    faces_cafe = list({f for v in d['verts'] for f in v.link_faces})
    for v in d['verts']:
        v.co.z = z_cafe
    for f in faces_cafe:
        f.normal_update()
    if len(me.materials) < 2:
        me.materials.append(material('Cafe', (0.030, 0.014, 0.006), 0.06, especular=0.6))
    for f in faces_cafe:
        f.material_index = 1
        f.smooth = False
        if f.normal.z < 0:
            f.normal_flip()
    bm.to_mesh(me)
    bm.free()
    print(f'CONSERTO: caneca sem tampa ({len(tampa)} face), café a {z_cafe:.3f} (raio {raio_dentro:.4f}); usada por {me.users} objetos')


def mouse():
    usados = [o for o in bpy.data.objects if o.type == 'MESH' and o.name.split('.')[0] == 'Mouse']
    if not usados:
        print('CONSERTO: sem mouse')
        return
    velho = usados[0].data
    vs = [v.co for v in velho.vertices]
    a = (max(v.x for v in vs) - min(v.x for v in vs)) / 2
    b = (max(v.y for v in vs) - min(v.y for v in vs)) / 2
    c = (max(v.z for v in vs) - min(v.z for v in vs)) / 2
    # (a malha velha guarda o lugar do mouse nos próprios pontos: a origem do objeto é a do prédio; a nova nasce em volta
    # de zero e vai para o mesmo centro no fim)
    centro = Vector(((max(v.x for v in vs) + min(v.x for v in vs)) / 2, (max(v.y for v in vs) + min(v.y for v in vs)) / 2,
                     (max(v.z for v in vs) + min(v.z for v in vs)) / 2))
    # (o mouse olha para +y: os botões ficam do lado do monitor; a palma, do lado de quem senta)
    corpo = elipsoide('Mouse corpo', a, b, c)
    dentro = objeto(elipsoide('Mouse dentro', a - 0.002, b - 0.002, c - 0.002))
    fim_botoes = -0.07 * b
    sulco_meio = menos(caixa('Sulco meio', -0.0007, 0.0007, fim_botoes, b + 0.01, 0.0, c + 0.01), dentro)
    sulco_tras = menos(caixa('Sulco atravessado', -a - 0.01, a + 0.01, fim_botoes - 0.0007, fim_botoes + 0.0007, 0.0, c + 0.01), dentro)
    yr = 0.37 * b   # a rodinha, perto da frente
    zs = c * math.sqrt(max(0.0, 1 - (yr / b) ** 2))   # a altura da casca ali
    rasgo = caixa('Rasgo', -0.0042, 0.0042, yr - 0.011, yr + 0.011, zs - 0.0065, c + 0.01)
    novo = menos(corpo, sulco_meio, sulco_tras, rasgo)
    novo.name = 'Mouse'
    # a rodinha: borracha, 6 mm de largura, raio 8,5 mm, saindo ~3 mm da casca
    bm = bmesh.new()
    bm.from_mesh(novo)
    r = 0.0085
    rod = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=32, radius1=r, radius2=r, depth=0.006,
                                matrix=Matrix.Translation((0.0, yr, zs + 0.003 - r)) @ Matrix.Rotation(math.pi / 2, 4, 'Y'))
    for f in {f for v in rod['verts'] for f in v.link_faces}:
        f.material_index = 1
    bm.to_mesh(novo)
    bm.free()
    novo.materials.clear()
    novo.materials.append(velho.materials[0] if velho.materials else material('Plastico preto', (0.02, 0.02, 0.022), 0.4))
    novo.materials.append(material('Borracha da rodinha', (0.055, 0.055, 0.06), 0.75, especular=0.3))
    for p in novo.polygons:
        p.use_smooth = True
    novo.set_sharp_from_angle(angle=math.radians(35))
    novo.transform(Matrix.Translation(centro))
    for o in usados:
        o.data = novo
    print(f'CONSERTO: mouse ({2 * a * 100:.1f} x {2 * b * 100:.1f} x {2 * c * 100:.1f} cm) com divisão dos botões e rodinha; '
          f'{len(novo.polygons)} faces; {len(usados)} objetos')


def livros():
    # as tábuas do andar do quarto (medidas na estante do Poly Haven, em cima): a 1ª fila vai para a de 23,759 e a 2ª
    # para a de 24,320; nos andares de cima, o mesmo +2,9 m por andar
    ANDAR, BASES, TABUAS = 2.9, (23.62, 24.04), (23.759, 24.320)
    movidos = 0
    for o in bpy.data.objects:
        if o.type != 'MESH' or o.name.split('.')[0] != 'Livro':
            continue
        base = min((o.matrix_world @ Vector(cn)).z for cn in o.bound_box)
        k = round((base - BASES[0]) / ANDAR)
        rel = base - k * ANDAR
        fila = min(range(2), key=lambda i: abs(rel - BASES[i]))
        if abs(rel - BASES[fila]) > 0.02:
            print(f'CONSERTO: livro fora do esperado, fica onde está: {o.name} base {base:.3f}')
            continue
        delta = TABUAS[fila] + 0.0015 + k * ANDAR - base
        mw = o.matrix_world.copy()
        mw.translation.z += delta
        o.matrix_world = mw
        movidos += 1
    print(f'CONSERTO: {movidos} livros em cima das tábuas')


if cena.get(MARCA):
    print('CONSERTO: este arquivo já foi consertado; nada a fazer')
else:
    caneca()
    mouse()
    livros()
    for o in temporarios:
        me = o.data
        bpy.data.objects.remove(o, do_unlink=True)
        if me.users == 0:
            bpy.data.meshes.remove(me)
    cena[MARCA] = 1
    if '--salvar' in argv:
        bpy.ops.wm.save_mainfile()
        print(f'CONSERTO: salvo {bpy.data.filepath}')
