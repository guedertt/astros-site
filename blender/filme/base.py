"""Utilitários da cena do filme (materiais com texturas do Poly Haven, caixas rápidas, importar modelos, instâncias).

As texturas usam projeção de caixa nas coordenadas do objeto (não precisam de UV), em metros: `escala` = quantas
vezes a textura se repete por metro. Os modelos vêm de blender/quarto/polyhaven/ (scripts/filme/baixar.py).
"""
import math
import pathlib
import random

import bpy
import bmesh
from mathutils import Matrix, Vector

AQUI = pathlib.Path(__file__).resolve().parent
PH = AQUI.parent / 'quarto' / 'polyhaven'


def no(arvore, tipo, x=0, y=0):
    n = arvore.nodes.new(tipo)
    n.location = (x, y)
    return n


def mapa_de(pasta, sufixo):
    arqs = sorted((PH / pasta).glob(f'*_{sufixo}_*.jpg')) or sorted((PH / pasta).glob(f'*_{sufixo}*.jpg'))
    return arqs[0] if arqs else None


def pbr(nome, pasta, escala=1.0, matiz=None, rug=None, rug_mult=1.0, normal=1.0, coat=0.0, coat_rug=0.2,
        metal=0.0, sheen=0.0, transl=0.0, contraste=1.0, sujeira=0.0, coords='Object'):
    """Material com os mapas do Poly Haven em projeção de caixa. matiz multiplica a cor; contraste < 1 lava a
    textura (fica mais uniforme); sujeira escurece de leve com um ruído grande (manchas de uso/tempo)."""
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    t = m.node_tree
    b = t.nodes['Principled BSDF']
    coord = no(t, 'ShaderNodeTexCoord', -1300, 0)
    mapa = no(t, 'ShaderNodeMapping', -1100, 0)
    mapa.inputs['Scale'].default_value = (escala, escala, escala)
    t.links.new(coord.outputs[coords], mapa.inputs['Vector'])

    def img(sufixo, y, dados=False):
        arq = mapa_de(pasta, sufixo)
        if arq is None:
            return None
        n = no(t, 'ShaderNodeTexImage', -800, y)
        n.image = bpy.data.images.load(str(arq), check_existing=True)
        n.image.colorspace_settings.name = 'Non-Color' if dados else 'sRGB'
        n.projection = 'BOX'
        n.projection_blend = 0.25
        t.links.new(mapa.outputs['Vector'], n.inputs['Vector'])
        return n

    dif = img('diff', 300)
    cor = dif.outputs['Color'] if dif else None
    if cor is not None and contraste != 1.0:
        bc = no(t, 'ShaderNodeBrightContrast', -500, 380)
        bc.inputs['Contrast'].default_value = (contraste - 1.0) * 100 * 0.5
        t.links.new(cor, bc.inputs['Color'])
        # contraste < 1: mistura com a média (cinza) da própria cor
        mx = no(t, 'ShaderNodeMix', -350, 380)
        mx.data_type = 'RGBA'
        mx.inputs['Factor'].default_value = 1.0 - contraste
        t.links.new(cor, mx.inputs[6])
        mx.inputs[7].default_value = (0.5, 0.5, 0.5, 1)
        cor = mx.outputs[2]
    if matiz is not None:
        mul = no(t, 'ShaderNodeMix', -250, 300)
        mul.data_type = 'RGBA'
        mul.blend_type = 'MULTIPLY'
        mul.inputs['Factor'].default_value = 1.0
        if cor is not None:
            t.links.new(cor, mul.inputs[6])
        else:
            mul.inputs[6].default_value = (1, 1, 1, 1)
        mul.inputs[7].default_value = (*matiz, 1)
        cor = mul.outputs[2]
    if sujeira > 0 and cor is not None:
        ns = no(t, 'ShaderNodeTexNoise', -600, 600)
        ns.inputs['Scale'].default_value = 0.35
        ns.inputs['Detail'].default_value = 4
        t.links.new(coord.outputs['Object'], ns.inputs['Vector'])
        rp = no(t, 'ShaderNodeMapRange', -400, 600)
        rp.inputs['From Min'].default_value = 0.35
        rp.inputs['From Max'].default_value = 0.7
        rp.inputs['To Min'].default_value = 1.0 - sujeira
        rp.inputs['To Max'].default_value = 1.0
        t.links.new(ns.outputs['Fac'], rp.inputs['Value'])
        mul2 = no(t, 'ShaderNodeMix', -150, 450)
        mul2.data_type = 'RGBA'
        mul2.blend_type = 'MULTIPLY'
        mul2.inputs['Factor'].default_value = 1.0
        t.links.new(cor, mul2.inputs[6])
        cmb = no(t, 'ShaderNodeCombineColor', -250, 600)
        for i in range(3):
            t.links.new(rp.outputs['Result'], cmb.inputs[i])
        t.links.new(cmb.outputs['Color'], mul2.inputs[7])
        cor = mul2.outputs[2]
    if cor is not None:
        t.links.new(cor, b.inputs['Base Color'])
    if rug is None:
        r = img('rough', 0, True)
        if r is not None and rug_mult != 1.0:
            mm = no(t, 'ShaderNodeMath', -400, 0)
            mm.operation = 'MULTIPLY'
            mm.inputs[1].default_value = rug_mult
            t.links.new(r.outputs['Color'], mm.inputs[0])
            t.links.new(mm.outputs[0], b.inputs['Roughness'])
        elif r is not None:
            t.links.new(r.outputs['Color'], b.inputs['Roughness'])
    else:
        b.inputs['Roughness'].default_value = rug
    nrm = img('nor_gl', -300, True)
    if nrm is not None and normal > 0:
        nm = no(t, 'ShaderNodeNormalMap', -400, -300)
        nm.inputs['Strength'].default_value = normal
        t.links.new(nrm.outputs['Color'], nm.inputs['Color'])
        t.links.new(nm.outputs['Normal'], b.inputs['Normal'])
    b.inputs['Metallic'].default_value = metal
    if coat:
        b.inputs['Coat Weight'].default_value = coat
        b.inputs['Coat Roughness'].default_value = coat_rug
    if sheen:
        b.inputs['Sheen Weight'].default_value = sheen
    if transl:
        b.inputs['Subsurface Weight'].default_value = 0.0
        b.inputs['Transmission Weight'].default_value = transl
        b.inputs['Roughness'].default_value = 0.8
    return m


def liso(nome, cor, rug=0.5, metal=0.0, emissao=None, forca=0.0, transm=0.0, coat=0.0, alfa=1.0):
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*cor, 1)
    b.inputs['Roughness'].default_value = rug
    b.inputs['Metallic'].default_value = metal
    if transm:
        b.inputs['Transmission Weight'].default_value = transm
        b.inputs['IOR'].default_value = 1.5
    if coat:
        b.inputs['Coat Weight'].default_value = coat
    if emissao is not None:
        b.inputs['Emission Color'].default_value = (*emissao, 1)
        b.inputs['Emission Strength'].default_value = forca
    if alfa < 1.0:
        b.inputs['Alpha'].default_value = alfa
    return m


def emissivo(nome, cor, forca, amostrar=True):
    """Só emissão (lâmpada, janela acesa, ponto de luz de longe). amostrar=False: não vira fonte de luz para o
    Cycles (só aparece quando um raio bate; barato para milhares de pontos de longe)."""
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    t = m.node_tree
    for n in list(t.nodes):
        t.nodes.remove(n)
    e = no(t, 'ShaderNodeEmission', 0, 0)
    e.inputs['Color'].default_value = (*cor, 1)
    e.inputs['Strength'].default_value = forca
    o = no(t, 'ShaderNodeOutputMaterial', 250, 0)
    t.links.new(e.outputs['Emission'], o.inputs['Surface'])
    if not amostrar:
        m.cycles.emission_sampling = 'NONE'
    return m


def malha(nome, vs, fs, mat=None, colecao=None):
    me = bpy.data.meshes.new(nome)
    me.from_pydata(vs, [], fs)
    me.update()
    o = bpy.data.objects.new(nome, me)
    (colecao or bpy.context.scene.collection).objects.link(o)
    if mat is not None:
        o.data.materials.append(mat)
    return o


class Acumulador:
    """Caixas alinhadas aos eixos, acumuladas numa malha por material (milhares de peças sem operador do Blender)."""

    def __init__(self, prefixo):
        self.prefixo = prefixo
        self.grupos = {}

    def caixa(self, a, b, mat, faces=None):
        x0, x1 = sorted((a[0], b[0])); y0, y1 = sorted((a[1], b[1])); z0, z1 = sorted((a[2], b[2]))
        if x1 - x0 < 1e-5 or y1 - y0 < 1e-5 or z1 - z0 < 1e-5:
            return
        _, vs, fs = self.grupos.setdefault(mat.name, (mat, [], []))
        i = len(vs)
        vs += [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
        todas = [(i, i + 3, i + 2, i + 1), (i + 4, i + 5, i + 6, i + 7), (i, i + 1, i + 5, i + 4),
                 (i + 1, i + 2, i + 6, i + 5), (i + 2, i + 3, i + 7, i + 6), (i + 3, i, i + 4, i + 7)]
        fs += todas if faces is None else [todas[k] for k in faces]

    def quad(self, p, mat):
        _, vs, fs = self.grupos.setdefault(mat.name, (mat, [], []))
        i = len(vs)
        vs += list(p)
        fs.append(tuple(range(i, i + len(p))))

    def fechar(self, colecao=None):
        objs = []
        for nome, (mat, vs, fs) in self.grupos.items():
            objs.append(malha(f'{self.prefixo} {nome}', vs, fs, mat, colecao))
        self.grupos = {}
        return objs


def caixa_bevel(nome, centro, tam, mat, chanfro=0.0, seg=3, colecao=None):
    """Caixa com chanfro de verdade (modificador), para móveis vistos de perto."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bm.transform(Matrix.Diagonal((*tam, 1.0)))
    me = bpy.data.meshes.new(nome)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(nome, me)
    (colecao or bpy.context.scene.collection).objects.link(o)
    o.location = centro
    o.data.materials.append(mat)
    if chanfro:
        bv = o.modifiers.new('chanfro', 'BEVEL')
        bv.width = chanfro
        bv.segments = seg
        bv.limit_method = 'ANGLE'
        bv.harden_normals = True
        for p in o.data.polygons:
            p.use_smooth = True
    return o


def importar(ident, local, giro=0.0, escala=1.0, so=None, colecao=None):
    """Importa um modelo do Poly Haven (glTF) sob um vazio. so: fica só com objetos cujo nome contém isso."""
    antes = set(bpy.data.objects)
    arq = next((PH / ident).glob('*.gltf'), None)
    if arq is None:
        arq = next((PH / ident).glob('*.blend'))
        with bpy.data.libraries.load(str(arq)) as (de, para):
            para.objects = de.objects
        for o in para.objects:
            if o is not None:
                bpy.context.scene.collection.objects.link(o)
    else:
        bpy.ops.import_scene.gltf(filepath=str(arq))
    novos = [o for o in bpy.data.objects if o not in antes]
    if so:
        for o in [o for o in novos if so not in o.name and o.type == 'MESH']:
            bpy.data.objects.remove(o, do_unlink=True)
        novos = [o for o in bpy.data.objects if o not in antes]
    raiz = bpy.data.objects.new(ident, None)
    (colecao or bpy.context.scene.collection).objects.link(raiz)
    for o in novos:
        if o.parent is None:
            o.parent = raiz
        if colecao is not None:
            for c in list(o.users_collection):
                c.objects.unlink(o)
            colecao.objects.link(o)
    raiz.location = local
    raiz.rotation_euler = (0, 0, giro)
    raiz.scale = (escala, escala, escala)
    return raiz


def tamanho(raiz):
    """Caixa envolvente (no mundo) de um vazio com filhos de malha."""
    bpy.context.view_layer.update()
    pts = []
    for o in raiz.children_recursive:
        if o.type == 'MESH':
            pts += [o.matrix_world @ Vector(c) for c in o.bound_box]
    if not pts:
        return Vector((0, 0, 0)), Vector((0, 0, 0))
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    return lo, hi


def colecao(nome, pai=None):
    c = bpy.data.collections.get(nome) or bpy.data.collections.new(nome)
    if c.name not in [x.name for x in (pai or bpy.context.scene.collection).children]:
        (pai or bpy.context.scene.collection).children.link(c)
    return c


def instancias(nome, origem_col, pontos, atributos=None, colecao_destino=None):
    """Instâncias de uma coleção nos pontos [(x, y, z, giro_z, escala), ...] com Geometry Nodes (milhares de cópias
    leves). atributos: {nome: [valores float ou (r,g,b)]} viram atributos das instâncias (o material lê com o nó
    Attribute, tipo 'Instancer')."""
    vs = [(p[0], p[1], p[2]) for p in pontos]
    me = bpy.data.meshes.new(nome + ' pontos')
    me.from_pydata(vs, [], [])
    me.update()
    giro = me.attributes.new('giro', 'FLOAT', 'POINT')
    giro.data.foreach_set('value', [p[3] for p in pontos])
    esc = me.attributes.new('escala', 'FLOAT', 'POINT')
    esc.data.foreach_set('value', [p[4] for p in pontos])
    for an, vals in (atributos or {}).items():
        if vals and isinstance(vals[0], (tuple, list)):
            a = me.attributes.new(an, 'FLOAT_VECTOR', 'POINT')
            a.data.foreach_set('vector', [c for v in vals for c in v])
        else:
            a = me.attributes.new(an, 'FLOAT', 'POINT')
            a.data.foreach_set('value', vals)
    o = bpy.data.objects.new(nome, me)
    (colecao_destino or bpy.context.scene.collection).objects.link(o)
    ng = bpy.data.node_groups.new(nome + ' gn', 'GeometryNodeTree')
    ng.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry')
    ng.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
    ent = ng.nodes.new('NodeGroupInput')
    sai = ng.nodes.new('NodeGroupOutput')
    pts = ng.nodes.new('GeometryNodeMeshToPoints')
    col = ng.nodes.new('GeometryNodeCollectionInfo')
    col.inputs['Collection'].default_value = origem_col
    col.inputs['Separate Children'].default_value = False
    col.inputs['Reset Children'].default_value = True
    col.transform_space = 'ORIGINAL'
    inst = ng.nodes.new('GeometryNodeInstanceOnPoints')
    rg = ng.nodes.new('GeometryNodeInputNamedAttribute'); rg.data_type = 'FLOAT'; rg.inputs['Name'].default_value = 'giro'
    re = ng.nodes.new('GeometryNodeInputNamedAttribute'); re.data_type = 'FLOAT'; re.inputs['Name'].default_value = 'escala'
    comb = ng.nodes.new('ShaderNodeCombineXYZ')
    ng.links.new(rg.outputs['Attribute'], comb.inputs['Z'])
    ng.links.new(ent.outputs['Geometry'], pts.inputs['Mesh'])
    ng.links.new(pts.outputs['Points'], inst.inputs['Points'])
    ng.links.new(col.outputs['Instances'], inst.inputs['Instance'])
    ng.links.new(comb.outputs['Vector'], inst.inputs['Rotation'])
    ng.links.new(re.outputs['Attribute'], inst.inputs['Scale'])
    ng.links.new(inst.outputs['Instances'], sai.inputs['Geometry'])
    md = o.modifiers.new('instancias', 'NODES')
    md.node_group = ng
    return o


def pseudo(semente):
    return random.Random(semente)


def cor_kelvin(k):
    """Cor aproximada (linear) de uma lâmpada de k kelvin."""
    t = k / 100.0
    if t <= 66:
        r = 1.0
        g = max(0.0, min(1.0, (99.4708025861 * math.log(t) - 161.1195681661) / 255))
        b = 0.0 if t <= 19 else max(0.0, min(1.0, (138.5177312231 * math.log(t - 10) - 305.0447927307) / 255))
    else:
        r = max(0.0, min(1.0, 329.698727446 * ((t - 60) ** -0.1332047592) / 255))
        g = max(0.0, min(1.0, 288.1221695283 * ((t - 60) ** -0.0755148492) / 255))
        b = 1.0
    return tuple(c ** 2.2 for c in (r, g, b))
