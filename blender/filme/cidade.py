"""A cidade do filme (2026-12-02): o mesmo traçado do site (src/sites/cidade.ts): ruas a cada 40 m (eixo em y = 40k),
avenidas a cada 192 m (eixo em x = 192k), lotes de 12 m dos dois lados de cada rua, casas recuadas de 7,8 a 12,3 m do
eixo. Perto do prédio (raio PERTO): casas de verdade (telha de barro, reboco colorido, janelas, umas acesas, caixa
d'água azul), postes com luz de verdade, árvores, carros parados; o ginásio do outro lado da rua e o campo iluminado
dois quarteirões atrás. Longe: caixas simples e a luz dos postes pintada no chão (sem conta de luz: barato).
Coordenadas: x leste, y norte, z para cima, metro.
"""
import math
import random

import bpy
import bmesh
from mathutils import Matrix, Vector

import base
from base import Acumulador, colecao, emissivo, importar, instancias, liso, pbr, cor_kelvin

CENTRO = (96.0, 150.0)          # o miolo de prédios
PERTO = 620.0                   # raio das casas de verdade e dos postes com luz
LONGE = (-2600.0, 2800.0, -1800.0, 4200.0)   # x0, x1, y0, y1 das caixas de longe
NXM, S = 192.0, 40.0


def dx_av(x):
    return abs(((x + NXM / 2) % NXM) - NXM / 2)


# os prédios do centro (as caixas que não podem ter casa embaixo) e as quadras especiais
def ocupado(x, y, torres):
    for (x0, x1, z0, z1, *_r) in torres:
        if x0 - 4 < x < x1 + 4 and -z1 - 4 < y < -z0 + 4:
            return True
    if 83 < x < 109 and 126 < y < 143:            # o prédio do quarto
        return True
    if 18 < x < 94 and 86 < y < 114:              # o ginásio
        return True
    if 18 < x < 94 and 206 < y < 234:             # o campo
        return True
    return False


def chao(colecao_destino):
    """O chão inteiro: asfalto nas ruas e avenidas (com faixa), calçada, lotes; longe, a luz dos postes pintada."""
    m = bpy.data.materials.new('C Chao')
    m.use_nodes = True
    t = m.node_tree
    nd = t.nodes
    b = nd['Principled BSDF']
    geo = base.no(t, 'ShaderNodeNewGeometry', -2200, 0)
    sep = base.no(t, 'ShaderNodeSeparateXYZ', -2000, 0)
    t.links.new(geo.outputs['Position'], sep.inputs['Vector'])

    def math_(op, a, bb=None, x=0, y=0):
        n = base.no(t, 'ShaderNodeMath', x, y)
        n.operation = op
        for i, v in enumerate((a, bb)):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                n.inputs[i].default_value = v
            else:
                t.links.new(v, n.inputs[i])
        return n.outputs[0]

    # distância ao eixo da rua (y) e da avenida (x)
    dy = math_('ABSOLUTE', math_('SUBTRACT', math_('FLOORED_MODULO', math_('ADD', sep.outputs['Y'], 20.0), 40.0), 20.0))
    dx = math_('ABSOLUTE', math_('SUBTRACT', math_('FLOORED_MODULO', math_('ADD', sep.outputs['X'], 96.0), 192.0), 96.0))
    rua = math_('MAXIMUM', math_('LESS_THAN', dy, 5.0), math_('LESS_THAN', dx, 10.0))
    calcada = math_('MAXIMUM', math_('LESS_THAN', dy, 7.6), math_('LESS_THAN', dx, 13.6))
    asf = pbr('C Asfalto', 'asphalt_02', 0.25, matiz=(0.42, 0.42, 0.44), normal=0.6)
    cal = pbr('C Calcada', 'concrete_pavement', 0.4, matiz=(0.55, 0.54, 0.52), normal=0.6)

    def cor_de(mat, y):
        # a cor (já com a projeção) de um material pbr: reaproveita o nó de imagem dele
        img = next(n for n in mat.node_tree.nodes if n.type == 'TEX_IMAGE')
        ni = base.no(t, 'ShaderNodeTexImage', -900, y)
        ni.image = img.image
        ni.projection = 'BOX'
        mp = base.no(t, 'ShaderNodeMapping', -1100, y)
        mp.inputs['Scale'].default_value = next(n for n in mat.node_tree.nodes if n.type == 'MAPPING').inputs['Scale'].default_value
        t.links.new(geo.outputs['Position'], mp.inputs['Vector'])
        t.links.new(mp.outputs['Vector'], ni.inputs['Vector'])
        return ni.outputs['Color']

    c_asf = cor_de(asf, 400)
    c_cal = cor_de(cal, 100)
    # lote: grama escura e terra/cimento, misturados por ruído
    ns = base.no(t, 'ShaderNodeTexNoise', -900, -300)
    ns.inputs['Scale'].default_value = 0.08
    ns.inputs['Detail'].default_value = 6
    t.links.new(geo.outputs['Position'], ns.inputs['Vector'])
    rp = base.no(t, 'ShaderNodeValToRGB', -700, -300)
    rp.color_ramp.elements[0].color = (0.035, 0.045, 0.025, 1)
    rp.color_ramp.elements[1].color = (0.16, 0.15, 0.13, 1)
    rp.color_ramp.elements[0].position = 0.45
    rp.color_ramp.elements[1].position = 0.6
    t.links.new(ns.outputs['Fac'], rp.inputs['Fac'])

    def mix(f, a, c, x, y):
        n = base.no(t, 'ShaderNodeMix', x, y)
        n.data_type = 'RGBA'
        t.links.new(f, n.inputs['Factor'])
        t.links.new(a, n.inputs[6])
        t.links.new(c, n.inputs[7])
        return n.outputs[2]

    base_cor = mix(calcada, rp.outputs['Color'], c_cal, -400, -100)
    base_cor = mix(rua, base_cor, c_asf, -250, 0)
    # a faixa do meio da rua (tracejada, amarela) e das avenidas (branca)
    tr = math_('LESS_THAN', math_('FLOORED_MODULO', sep.outputs['X'], 6.0), 3.0)
    faixa_r = math_('MULTIPLY', math_('LESS_THAN', dy, 0.08), math_('MULTIPLY', tr, math_('GREATER_THAN', dx, 10.0)))
    trv = math_('LESS_THAN', math_('FLOORED_MODULO', sep.outputs['Y'], 9.0), 4.5)
    faixa_a = math_('MULTIPLY', math_('LESS_THAN', math_('ABSOLUTE', math_('SUBTRACT', dx, 3.4)), 0.07), math_('MULTIPLY', trv, math_('GREATER_THAN', dy, 5.0)))
    amarelo = base.no(t, 'ShaderNodeRGB', -400, 500); amarelo.outputs[0].default_value = (0.5, 0.36, 0.06, 1)
    branco = base.no(t, 'ShaderNodeRGB', -400, 650); branco.outputs[0].default_value = (0.55, 0.55, 0.55, 1)
    base_cor = mix(faixa_r, base_cor, amarelo.outputs[0], -100, 100)
    base_cor = mix(faixa_a, base_cor, branco.outputs[0], 50, 100)
    t.links.new(base_cor, b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.85
    # longe: a luz dos postes pintada no chão (poças a cada 32 m nos dois lados das ruas), só fora do raio PERTO
    dxl = math_('ABSOLUTE', math_('SUBTRACT', math_('FLOORED_MODULO', sep.outputs['X'], 32.0), 16.0))
    dyl = math_('ABSOLUTE', math_('SUBTRACT', dy, 6.2))
    r2 = math_('ADD', math_('MULTIPLY', dxl, dxl), math_('MULTIPLY', dyl, dyl))
    poca = math_('EXPONENT', math_('MULTIPLY', r2, -1.0 / 70.0))
    cx_ = math_('SUBTRACT', sep.outputs['X'], CENTRO[0])
    cy_ = math_('SUBTRACT', sep.outputs['Y'], CENTRO[1])
    dist = math_('SQRT', math_('ADD', math_('MULTIPLY', cx_, cx_), math_('MULTIPLY', cy_, cy_)))
    longe = math_('SMOOTH_MIN', 1.0, math_('MAXIMUM', 0.0, math_('DIVIDE', math_('SUBTRACT', dist, PERTO - 60), 140.0)), x=-300, y=-600)
    # bairros mais e menos acesos (ruído grande)
    nb = base.no(t, 'ShaderNodeTexNoise', -900, -700)
    nb.inputs['Scale'].default_value = 0.0012
    t.links.new(geo.outputs['Position'], nb.inputs['Vector'])
    bairro = math_('ADD', 0.35, math_('MULTIPLY', nb.outputs['Fac'], 1.3))
    forca = math_('MULTIPLY', math_('MULTIPLY', poca, longe), math_('MULTIPLY', bairro, 1.8))
    sodio = base.no(t, 'ShaderNodeRGB', -400, -800); sodio.outputs[0].default_value = (1.0, 0.62, 0.30, 1)
    t.links.new(sodio.outputs[0], b.inputs['Emission Color'])
    t.links.new(forca, b.inputs['Emission Strength'])
    m.cycles.emission_sampling = 'NONE'

    bpy.ops.mesh.primitive_plane_add(size=1, location=(100, 1200, 0))
    o = bpy.context.object
    o.name = 'C Chao'
    o.scale = (12000, 12000, 1)
    for c in list(o.users_collection):
        c.objects.unlink(o)
    colecao_destino.objects.link(o)
    o.data.materials.append(m)
    return o


def casas_modelos(col_modelos):
    """Os modelos de casa (em tamanho real, a frente para -y): cada um numa coleção própria para as instâncias."""
    telha = pbr('C Telha', 'clay_roof_tiles', 0.9, matiz=(0.72, 0.42, 0.30), normal=0.9)
    reboco = pbr('C Reboco casa', 'white_stucco', 0.5, contraste=0.8, sujeira=0.3, normal=0.7)
    # a cor de cada casa vem da instância (atributo 'cor'): multiplica o reboco
    t = reboco.node_tree
    at = base.no(t, 'ShaderNodeAttribute', -500, 700)
    at.attribute_type = 'INSTANCER'
    at.attribute_name = 'cor'
    b = t.nodes['Principled BSDF']
    lnk = b.inputs['Base Color'].links[0]
    mul = base.no(t, 'ShaderNodeMix', -150, 700)
    mul.data_type = 'RGBA'
    mul.blend_type = 'MULTIPLY'
    mul.inputs['Factor'].default_value = 1.0
    t.links.new(lnk.from_socket, mul.inputs[6])
    t.links.new(at.outputs['Color'], mul.inputs[7])
    t.links.new(mul.outputs[2], b.inputs['Base Color'])
    laje = pbr('C Laje', 'concrete_wall_008', 0.5, matiz=(0.5, 0.5, 0.5), normal=0.6)
    caixa_dagua = liso('C Caixa dagua', (0.05, 0.22, 0.45), 0.4)
    # janela: escura, ou acesa (quente) conforme o atributo 'luz' da instância
    jan = bpy.data.materials.new('C Janela')
    jan.use_nodes = True
    jt = jan.node_tree
    jb = jt.nodes['Principled BSDF']
    jb.inputs['Base Color'].default_value = (0.02, 0.02, 0.025, 1)
    jb.inputs['Roughness'].default_value = 0.15
    ja = base.no(jt, 'ShaderNodeAttribute', -500, -200)
    ja.attribute_type = 'INSTANCER'
    ja.attribute_name = 'luz'
    gt = base.no(jt, 'ShaderNodeMath', -300, -200)
    gt.operation = 'GREATER_THAN'
    gt.inputs[1].default_value = 0.55
    jt.links.new(ja.outputs['Fac'], gt.inputs[0])
    ml = base.no(jt, 'ShaderNodeMath', -150, -200)
    ml.operation = 'MULTIPLY'
    ml.inputs[1].default_value = 2.2
    jt.links.new(gt.outputs[0], ml.inputs[0])
    jb.inputs['Emission Color'].default_value = (1.0, 0.70, 0.42, 1)
    jt.links.new(ml.outputs[0], jb.inputs['Emission Strength'])
    jan.cycles.emission_sampling = 'NONE'
    portao = liso('C Portao', (0.06, 0.06, 0.065), 0.5, 0.6)

    def telhado(ac, x0, x1, y0, y1, z, alt, quatro):
        """Duas águas (cumeeira em x) ou quatro águas, com beiral; em faces (telha)."""
        bm = bmesh.new()
        e = 0.45
        x0 -= e; x1 += e; y0 -= e; y1 += e
        zc = z + alt
        if quatro:
            m_ = min(x1 - x0, y1 - y0) / 2
            v = [bm.verts.new(p) for p in ((x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z),
                                            (x0 + m_, (y0 + y1) / 2, zc), (x1 - m_, (y0 + y1) / 2, zc))]
            for f in ((0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4)):
                bm.faces.new([v[i] for i in f])
        else:
            v = [bm.verts.new(p) for p in ((x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z),
                                            (x0, (y0 + y1) / 2, zc), (x1, (y0 + y1) / 2, zc))]
            for f in ((0, 1, 5, 4), (2, 3, 4, 5)):
                bm.faces.new([v[i] for i in f])
            # as empenas (as paredes triangulares) no reboco
        me = bpy.data.meshes.new('telhado')
        bm.to_mesh(me)
        bm.free()
        return me

    modelos = []
    especs = [
        # (nome, largura, fundo, altura, telhado: 'duas'|'quatro'|'laje', andares)
        ('duas', 8.0, 9.5, 3.0, 'duas', 1), ('quatro', 9.0, 10.0, 3.1, 'quatro', 1), ('sobrado', 8.5, 9.0, 6.0, 'quatro', 2),
        ('laje', 8.0, 10.0, 3.2, 'laje', 1), ('laje2', 9.0, 11.0, 6.2, 'laje', 2), ('predinho', 10.5, 14.0, 11.5, 'laje', 4),
        ('larga', 11.0, 9.0, 3.0, 'duas', 1), ('loja', 10.0, 12.0, 4.2, 'laje', 1),
    ]
    for nome, L, P, H, tp, andares in especs:
        c = bpy.data.collections.new(f'C Modelo {nome}')
        col_modelos.children.link(c)
        ac = Acumulador(f'C {nome}')
        x0, x1, y0, y1 = -L / 2, L / 2, -P / 2, P / 2
        ac.caixa((x0, y0, 0), (x1, y1, H), reboco, faces=[1, 2, 3, 4, 5] if tp != 'laje' else None)
        # janelas e porta na frente (y0) e nos fundos, por andar; as da frente às vezes acesas (atributo)
        for a in range(andares):
            zb = a * 3.0
            for k, fx in enumerate((-0.28, 0.22) if L < 10 else (-0.3, 0.0, 0.3)):
                w = 1.2 if (a > 0 or k > 0) else 1.0
                xc = fx * L
                zj0 = zb + (0.0 if (a == 0 and k == 0 and nome != 'loja') else 1.0)
                zj1 = zb + 2.2
                ac.caixa((xc - w / 2, y0 - 0.02, zj0), (xc + w / 2, y0 + 0.02, zj1), jan if not (a == 0 and k == 0) else portao)
                ac.caixa((xc - w / 2, y1 - 0.02, zb + 1.0), (xc + w / 2, y1 + 0.02, zb + 2.1), jan)
        if nome == 'loja':
            ac.caixa((x0 + 0.5, y0 - 0.03, 0.0), (x1 - 0.5, y0 + 0.01, 3.0), portao)
        if tp == 'laje':
            ac.caixa((x0, y0, H), (x1, y1, H + 0.15), laje)
            ac.caixa((x0, y0, H + 0.15), (x1, y0 + 0.12, H + 0.75), reboco)
            ac.caixa((x0, y1 - 0.12, H + 0.15), (x1, y1, H + 0.75), reboco)
            ac.caixa((x0, y0, H + 0.15), (x0 + 0.12, y1, H + 0.75), reboco)
            ac.caixa((x1 - 0.12, y0, H + 0.15), (x1, y1, H + 0.75), reboco)
        objs = ac.fechar(c)
        if tp != 'laje':
            me = telhado(ac, x0, x1, y0, y1, H, 1.6 if tp == 'duas' else 1.9, tp == 'quatro')
            o = bpy.data.objects.new(f'C {nome} telhado', me)
            c.objects.link(o)
            o.data.materials.append(telha)
            if tp == 'duas':
                # as empenas
                bm = bmesh.new()
                for yy in (y0, y1):
                    vv = [bm.verts.new(p) for p in ((x0, yy, H), (x1, yy, H), (0, yy, H + 1.6))]
                for yy, i0 in ((y0, 0), (y1, 3)):
                    pass
                me2 = bpy.data.meshes.new('empena')
                bm.to_mesh(me2)
                bm.free()
        else:
            # a caixa d'água azul de fibra (muito comum na laje)
            bm = bmesh.new()
            bmesh.ops.create_cone(bm, cap_ends=True, segments=20, radius1=0.62, radius2=0.72, depth=0.95)
            me = bpy.data.meshes.new('caixa')
            bm.to_mesh(me)
            bm.free()
            o = bpy.data.objects.new(f'C {nome} caixa', me)
            c.objects.link(o)
            o.location = (x1 - 1.4, y1 - 1.4, H + 0.15 + 0.48)
            o.data.materials.append(caixa_dagua)
        modelos.append((nome, c, L, P))
    # as caixas de longe: só o volume e o telhado
    c = bpy.data.collections.new('C Modelo longe')
    col_modelos.children.link(c)
    ac = Acumulador('C longe')
    ac.caixa((-4.2, -4.8, 0), (4.2, 4.8, 3.2), reboco)
    ac.fechar(c)
    me = telhado(None, -4.2, 4.2, -4.8, 4.8, 3.2, 1.7, True)
    o = bpy.data.objects.new('C longe telhado', me)
    c.objects.link(o)
    o.data.materials.append(telha)
    modelos.append(('longe', c, 8.4, 9.6))
    return modelos


CORES_CASA = [(1.0, 0.92, 0.70), (0.92, 0.96, 0.88), (1.0, 0.86, 0.80), (0.82, 0.90, 1.0), (1.0, 0.80, 0.62),
              (0.95, 0.95, 0.93), (0.86, 0.96, 0.92), (1.0, 0.95, 0.82), (0.9, 0.78, 0.70)]


def montar(torres):
    raiz = colecao('Cidade')
    col_modelos = bpy.data.collections.new('Modelos da cidade')
    bpy.context.scene.collection.children.link(col_modelos)
    col_modelos.hide_render = True
    col_modelos.hide_viewport = True
    chao(raiz)
    modelos = casas_modelos(col_modelos)
    por_nome = {m[0]: m for m in modelos}
    rnd = random.Random(7)
    pts = {m[0]: [] for m in modelos}
    cor = {m[0]: [] for m in modelos}
    luz = {m[0]: [] for m in modelos}
    x0, x1, y0, y1 = LONGE
    k0, k1 = int(y0 // S), int(y1 // S) + 1
    for k in range(k0, k1):
        yc = k * S
        for s in (-1, 1):
            l0, l1 = int(x0 // 12), int(x1 // 12) + 1
            for l in range(l0, l1):
                xc = (l + 0.5) * 12
                if dx_av(xc) < 14.5:
                    continue
                if rnd.random() < 0.06:
                    continue
                recuo = 7.8 + 4.5 * rnd.random()
                d = math.hypot(xc - CENTRO[0], yc - CENTRO[1])
                if d < PERTO:
                    g = rnd.random()
                    perto_av = dx_av(xc) < 30
                    nome = ('loja' if perto_av and rnd.random() < 0.5 else
                            'predinho' if g < 0.06 else 'sobrado' if g < 0.18 else 'laje2' if g < 0.28 else 'laje' if g < 0.48 else
                            'quatro' if g < 0.68 else 'larga' if g < 0.78 else 'duas')
                else:
                    nome = 'longe'
                _, _, L, P = por_nome[nome]
                yy = yc + s * (recuo + P / 2)
                if ocupado(xc, yy, torres):
                    continue
                giro = 0.0 if s < 0 else math.pi   # a frente (y0 do modelo) virada para a rua
                giro += (rnd.random() - 0.5) * 0.06
                pts[nome].append((xc + (rnd.random() - 0.5) * 1.2, yy, 0.0, giro, 0.9 + 0.2 * rnd.random()))
                cor[nome].append(rnd.choice(CORES_CASA))
                luz[nome].append(rnd.random())
    for nome, (_, col, _, _) in por_nome.items():
        if pts[nome]:
            instancias(f'C Casas {nome}', col, pts[nome], {'cor': cor[nome], 'luz': luz[nome]}, raiz)
    print('casas', {k: len(v) for k, v in pts.items()})
    postes(raiz, torres)
    arvores_e_carros(raiz, torres)
    especiais(raiz)
    return raiz


def postes(raiz, torres):
    """Perto: o poste do Poly Haven com a lâmpada acesa e uma luz de verdade; longe: só o ponto de luz (sem iluminar)."""
    col_p = bpy.data.collections.new('C Modelo poste')
    bpy.data.collections['Modelos da cidade'].children.link(col_p)
    try:
        r = importar('street_lamp_01', (0, 0, 0), colecao=col_p)
        lo, hi = base.tamanho(r)
        alt = hi.z - lo.z
        # o poste do Poly Haven tem ~3 m; o da rua tem ~8: escala
        r.scale = (8.0 / max(alt, 0.1),) * 3
    except Exception as e:
        print('poste: sem modelo', e)
    ponto = bpy.data.collections.new('C Modelo ponto')
    bpy.data.collections['Modelos da cidade'].children.link(ponto)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=6, v_segments=4, radius=0.5)
    me = bpy.data.meshes.new('ponto')
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new('C ponto', me)
    ponto.objects.link(o)
    o.data.materials.append(emissivo('C Lampada longe', (1.0, 0.62, 0.30), 18.0, amostrar=False))
    rnd = random.Random(11)
    perto, longe = [], []
    x0, x1, y0, y1 = LONGE
    luzes = bpy.data.collections.new('C Luzes')
    raiz.children.link(luzes)
    sodio, led = cor_kelvin(2100), cor_kelvin(4300)
    n_luz = 0
    for k in range(int(y0 // S), int(y1 // S) + 1):
        for s in (-1, 1):
            yy = k * S + s * 6.2
            for j in range(int(x0 // 32), int(x1 // 32) + 1):
                xx = j * 32 + 16
                if dx_av(xx) < 12:
                    continue
                d = math.hypot(xx - CENTRO[0], yy - CENTRO[1])
                if d < PERTO:
                    perto.append((xx, yy, 0.0, 0.0 if s < 0 else math.pi, 1.0))
                    trecho = int((xx + 3 * 32) // (6 * 32))
                    cor = led if random.Random(k * 7919 + trecho * 104729).random() > 0.6 else sodio
                    L = bpy.data.lights.new(f'C luz {n_luz}', 'POINT')
                    L.energy = 220.0
                    L.color = cor
                    L.shadow_soft_size = 0.25
                    ol = bpy.data.objects.new(f'C luz {n_luz}', L)
                    ol.location = (xx, yy - s * 1.6, 7.6)
                    luzes.objects.link(ol)
                    n_luz += 1
                else:
                    longe.append((xx, yy, 7.6, 0.0, 1.0))
    if col_p.all_objects:
        instancias('C Postes', col_p, perto, None, raiz)
    instancias('C Pontos de luz', ponto, longe, None, raiz)
    print('postes perto', len(perto), 'longe', len(longe), 'luzes', n_luz)


def arvores_e_carros(raiz, torres):
    rnd = random.Random(19)
    col_a = bpy.data.collections.new('C Modelo arvore')
    bpy.data.collections['Modelos da cidade'].children.link(col_a)
    try:
        importar('jacaranda_tree', (0, 0, 0), colecao=col_a)
    except Exception as e:
        print('arvore: sem', e)
    arv = []
    for k in range(int((CENTRO[1] - PERTO) // S), int((CENTRO[1] + PERTO) // S) + 1):
        for s in (-1, 1):
            yy = k * S + s * 6.9
            x = CENTRO[0] - PERTO
            while x < CENTRO[0] + PERTO:
                x += 14 + rnd.random() * 22
                if dx_av(x) < 15 or ocupado(x, yy, torres) or rnd.random() < 0.45:
                    continue
                if math.hypot(x - CENTRO[0], yy - CENTRO[1]) > PERTO:
                    continue
                arv.append((x, yy, 0.0, rnd.random() * 6.28, 0.55 + 0.35 * rnd.random()))
    if col_a.all_objects:
        instancias('C Arvores', col_a, arv, None, raiz)
    # carros parados junto ao meio-fio: caixa arredondada + cabine de vidro escuro
    col_c = bpy.data.collections.new('C Modelo carro')
    bpy.data.collections['Modelos da cidade'].children.link(col_c)
    pintura = bpy.data.materials.new('C Pintura carro')
    pintura.use_nodes = True
    pt = pintura.node_tree
    pb = pt.nodes['Principled BSDF']
    pa = base.no(pt, 'ShaderNodeAttribute', -400, 200)
    pa.attribute_type = 'INSTANCER'
    pa.attribute_name = 'cor'
    pt.links.new(pa.outputs['Color'], pb.inputs['Base Color'])
    pb.inputs['Metallic'].default_value = 0.6
    pb.inputs['Roughness'].default_value = 0.3
    pb.inputs['Coat Weight'].default_value = 0.8
    vid = liso('C Vidro carro', (0.02, 0.02, 0.025), 0.05)
    car = base.caixa_bevel('C carro corpo', (0, 0, 0.55), (4.2, 1.75, 0.75), pintura, 0.18, 4, col_c)
    cab = base.caixa_bevel('C carro cabine', (-0.2, 0, 1.15), (2.2, 1.55, 0.55), vid, 0.15, 3, col_c)
    for o in (car, cab):
        o.modifiers.new('suave', 'SUBSURF').levels = 1
    carros, cores = [], []
    paleta = [(0.55, 0.55, 0.57), (0.08, 0.08, 0.09), (0.75, 0.75, 0.74), (0.18, 0.2, 0.24), (0.42, 0.06, 0.05), (0.3, 0.32, 0.36)]
    for k in range(int((CENTRO[1] - 450) // S), int((CENTRO[1] + 450) // S) + 1):
        for s in (-1, 1):
            yy = k * S + s * 3.85
            for j in range(int((CENTRO[0] - 450) // 6), int((CENTRO[0] + 450) // 6)):
                xx = j * 6 + 3
                if dx_av(xx) < 14 or rnd.random() < 0.6:
                    continue
                carros.append((xx, yy, 0.0, rnd.choice((0.0, math.pi)), 1.0))
                cores.append(rnd.choice(paleta))
    instancias('C Carros', col_c, carros, {'cor': cores}, raiz)


def especiais(raiz):
    """O ginásio do outro lado da rua (quadra 0,-3 do site) e o campo iluminado (0,-6)."""
    ac = Acumulador('C Ginasio')
    parede = pbr('C Ginasio parede', 'concrete_wall_008', 0.4, matiz=(0.62, 0.60, 0.56), normal=0.6)
    metal = liso('C Telha metalica', (0.45, 0.47, 0.5), 0.35, 0.8)
    ac.caixa((22, 90, 0), (90, 110, 7.5), parede)
    ac.fechar(raiz)
    bm = bmesh.new()
    n = 16
    vs = []
    for i in range(n + 1):
        a = math.pi * i / n
        y = 100 + 10.6 * math.cos(a)
        z = 7.5 + 3.2 * math.sin(a)
        vs.append((bm.verts.new((21.5, y, z)), bm.verts.new((90.5, y, z))))
    for i in range(n):
        bm.faces.new((vs[i][0], vs[i][1], vs[i + 1][1], vs[i + 1][0]))
    me = bpy.data.meshes.new('ginasio telhado')
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new('C Ginasio telhado', me)
    raiz.objects.link(o)
    o.data.materials.append(metal)
    # o campo: gramado listrado com as linhas, e quatro torres de refletor
    g = bpy.data.materials.new('C Gramado')
    g.use_nodes = True
    gt = g.node_tree
    gb = gt.nodes['Principled BSDF']
    wv = base.no(gt, 'ShaderNodeTexWave', -400, 0)
    wv.wave_type = 'BANDS'
    wv.bands_direction = 'X'
    wv.inputs['Scale'].default_value = 0.6
    rp = base.no(gt, 'ShaderNodeValToRGB', -200, 0)
    rp.color_ramp.elements[0].color = (0.03, 0.12, 0.03, 1)
    rp.color_ramp.elements[1].color = (0.05, 0.17, 0.04, 1)
    gt.links.new(wv.outputs['Fac'], rp.inputs['Fac'])
    gt.links.new(rp.outputs['Color'], gb.inputs['Base Color'])
    gb.inputs['Roughness'].default_value = 0.9
    bpy.ops.mesh.primitive_plane_add(size=1, location=(56, 220, 0.03))
    c = bpy.context.object
    c.name = 'C Campo'
    c.scale = (66, 22, 1)
    for col in list(c.users_collection):
        col.objects.unlink(c)
    raiz.objects.link(c)
    c.data.materials.append(g)
    linha = emissivo('C Linha campo', (0.6, 0.6, 0.6), 0.0)
    linha = liso('C Linha', (0.8, 0.8, 0.8), 0.8)
    al = Acumulador('C Linhas')
    for (a, b) in (((23, 209), (89, 209.15)), ((23, 230.85), (89, 231)), ((23, 209), (23.15, 231)), ((88.85, 209), (89, 231)), ((55.92, 209), (56.08, 231))):
        al.caixa((a[0], a[1], 0.03), (b[0], b[1], 0.045), linha)
    al.fechar(raiz)
    for (x, y) in ((20, 206), (92, 206), (20, 234), (92, 234)):
        poste = base.caixa_bevel('C Torre refletor', (x, y, 7.5), (0.35, 0.35, 15), liso('C Torre', (0.3, 0.3, 0.32), 0.5, 0.6), 0.02, 2, raiz)
        L = bpy.data.lights.new('C refletor', 'SPOT')
        L.energy = 60000
        L.color = cor_kelvin(5200)
        L.spot_size = math.radians(70)
        L.spot_blend = 0.6
        L.shadow_soft_size = 0.5
        ol = bpy.data.objects.new('C refletor', L)
        ol.location = (x, y, 15.5)
        raiz.objects.link(ol)
        alvo = Vector((56, 220, 0)) - Vector((x, y, 15.5))
        ol.rotation_euler = alvo.to_track_quat('-Z', 'Y').to_euler()
