"""O quarto do filme, realista (2026-12-02; Guilherme: "o design do quarto [...] ainda ta muito 'animação' [...] as
coisas nao podem ser tao quadradas e nao podem parecer massinha, tem que ter uma boa iluminação principalmente";
escolhas: quarto comum com o realismo da referência; luz = monitor + abajur fraco + cidade).

Parte do quarto de blender/quarto/montar.py (as medidas e o que já está bom: paredes, janela, mesa, monitor, teclado,
estante, armário) e troca o que tinha cara de massinha: piso de madeira com verniz (reflete a tela), parede de pintura
de verdade, cama com estrutura de madeira, cabeceira estofada, colchão, edredom e travesseiros simulados como tecido,
cadeira de verdade, abajur com cúpula de linho na ponta da mesa (a luz quente fraca), cortinas de linho, tapete, quadro,
planta, luminária de teto, o ar-condicionado sobre a janela. Coordenadas do quarto: x de -1,6 a 1,6; y = 0 na parede
da janela, 3,4 na da mesa; z = 0 no piso (blender/quarto/montar.py).
"""
import math

import bpy
import bmesh
from mathutils import Vector

import base
from base import caixa_bevel, importar, liso, pbr, cor_kelvin

X0, X1, FUNDO, ALTO = -1.6, 1.6, 3.4, 2.6
MX, MY, MZ = 0.50, 3.07, 0.74
TX, TY, TZ = 0.50, 3.19, 1.02
TW, TH = 0.597, 0.336
BX0, BX1, BY0, BY1 = X0, X0 + 1.42, FUNDO - 2.02, FUNDO
JX0, JX1, JZ0, JZ1 = -0.8, 0.8, 0.95, 2.15


def remover(prefixos):
    nomes = set()
    for o in bpy.data.objects:
        if any(o.name.startswith(p) for p in prefixos):
            nomes.add(o.name)
            nomes.update(c.name for c in o.children_recursive)
    for n in nomes:
        o = bpy.data.objects.get(n)
        if o is not None:
            bpy.data.objects.remove(o, do_unlink=True)


def trocar_material(nome_antigo, novo):
    velho = bpy.data.materials.get(nome_antigo)
    if velho is None:
        return
    for o in bpy.data.objects:
        if o.type != 'MESH':
            continue
        for s in o.material_slots:
            if s.material == velho:
                s.material = novo


def tecido(nome, chao, quadros=40, pressao=0.0, rigidez=5.0, massa=0.3):
    """Roda a simulação de tecido do objeto `nome` por `quadros` quadros e aplica (fica a forma final)."""
    o = bpy.data.objects[nome]
    pano = o.modifiers.new('pano', 'CLOTH')
    s = pano.settings
    s.quality = 6
    s.mass = massa
    s.tension_stiffness = rigidez
    s.compression_stiffness = rigidez
    s.shear_stiffness = rigidez
    s.bending_stiffness = 0.6
    s.air_damping = 2.0
    if pressao:
        s.use_pressure = True
        s.uniform_pressure_force = pressao
        s.shrink_min = 0.0
    pano.collision_settings.use_self_collision = True
    pano.collision_settings.distance_min = 0.004
    pano.collision_settings.self_distance_min = 0.004
    cena = bpy.context.scene
    pano.point_cache.frame_start = 1
    pano.point_cache.frame_end = quadros
    for f in range(1, quadros + 1):
        cena.frame_set(f)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.modifier_apply(modifier='pano')
    o.select_set(False)
    cena.frame_set(1)
    return o


def colisor(o, espessura=0.006):
    c = o.modifiers.new('colisao', 'COLLISION')
    o.collision.thickness_outer = espessura
    o.collision.cloth_friction = 8.0
    return c


def montar():
    cena = bpy.context.scene
    M = {
        'piso': pbr('Q Piso madeira', 'wood_floor', 0.55, matiz=(0.80, 0.70, 0.60), rug_mult=0.75, coat=0.35, coat_rug=0.18, normal=0.6),
        'parede': pbr('Q Parede', 'painted_plaster_wall', 0.6, matiz=(0.86, 0.84, 0.80), contraste=0.6, normal=0.35),
        'teto': pbr('Q Teto', 'white_plaster_02', 0.5, matiz=(0.9, 0.9, 0.9), contraste=0.6, normal=0.25),
        'tampo': pbr('Q Tampo', 'fine_grained_wood', 1.2, matiz=(0.85, 0.72, 0.58), rug_mult=0.8, coat=0.25, coat_rug=0.25, normal=0.4),
        'madeira_cama': pbr('Q Madeira cama', 'lacquered_cherry_wood', 1.5, matiz=(0.55, 0.45, 0.38), rug_mult=0.9, coat=0.2, normal=0.4),
        'estofado': pbr('Q Estofado', 'wool_boucle', 3.0, matiz=(0.42, 0.40, 0.38), normal=0.8, sheen=0.4),
        'linho': pbr('Q Linho edredom', 'rough_linen', 2.2, matiz=(0.62, 0.60, 0.56), normal=0.7, sheen=0.3),
        'lencol': pbr('Q Lencol', 'rough_linen', 2.5, matiz=(0.82, 0.81, 0.79), normal=0.5, sheen=0.2, contraste=0.7),
        'cortina': pbr('Q Cortina', 'rough_linen', 1.6, matiz=(0.78, 0.74, 0.68), normal=0.5, sheen=0.2),
        'tapete': pbr('Q Tapete', 'poly_wool_herringbone', 2.5, matiz=(0.55, 0.53, 0.50), normal=0.8, sheen=0.3),
        'branco': liso('Q Laca branca', (0.70, 0.69, 0.67), 0.32, coat=0.25),
        'metal': liso('Q Metal preto', (0.03, 0.03, 0.032), 0.35, 1.0),
        'cupula': liso('Q Cupula', (0.85, 0.80, 0.70), 0.8, transm=0.0),
        'plastico': liso('Q Plastico branco', (0.75, 0.75, 0.74), 0.4),
    }
    # a cúpula do abajur: linho que deixa passar a luz (translúcido)
    cb = M['cupula'].node_tree.nodes['Principled BSDF']
    cb.inputs['Subsurface Weight'].default_value = 0.0
    cb.inputs['Transmission Weight'].default_value = 0.35
    cb.inputs['Roughness'].default_value = 0.9
    # cortina: um pouco translúcida (a luz da cidade passa)
    M['cortina'].node_tree.nodes['Principled BSDF'].inputs['Transmission Weight'].default_value = 0.25

    trocar_material('Piso', M['piso'])
    trocar_material('Parede', M['parede'])
    trocar_material('Teto', M['teto'])
    trocar_material('MDF carvalho', M['tampo'])
    trocar_material('MDF branco', M['branco'])
    trocar_material('Tapete', M['tapete'])

    # ---- fora: a cama de caixas, a cadeira de caixas, a luminária de braço (o abajur entra no lugar)
    remover(['Cama base', 'Colchao', 'Cabeceira', 'Edredom', 'Manta', 'Travesseiro', 'throw_pillows', 'Lencol',
             'Assento', 'Encosto', 'Haste encosto', 'Pistao', 'Pe cadeira', 'Rodizio', 'Cadeira', 'desk_lamp_arm_01',
             'Ceu', 'Brilho da cidade', 'Camera previa'])
    for o in list(bpy.data.objects):
        if o.type == 'EMPTY' and not o.children and o.name.startswith(('Pivo', 'cadeira')):
            bpy.data.objects.remove(o, do_unlink=True)

    # ---- a cama: estrutura de madeira, cabeceira estofada na parede da frente, colchão, lençol, edredom, travesseiros
    cx, cy = (BX0 + BX1) / 2, (BY0 + BY1) / 2
    L, P = BX1 - BX0, BY1 - BY0
    caixa_bevel('Q Cama base', (cx, cy, 0.20), (L, P - 0.04, 0.16), M['madeira_cama'], 0.008)
    for dx in (-L / 2 + 0.06, L / 2 - 0.06):
        for dy in (-P / 2 + 0.08, P / 2 - 0.10):
            caixa_bevel('Q Pe cama', (cx + dx, cy + dy, 0.06), (0.05, 0.05, 0.12), M['madeira_cama'], 0.004)
    cab = caixa_bevel('Q Cabeceira', (cx, FUNDO - 0.05, 0.80), (L + 0.10, 0.08, 1.02), M['estofado'], 0.025, 5)
    cab.modifiers.new('suave', 'SUBSURF').levels = 1
    # gomos da cabeceira (painéis verticais estofados)
    for i in range(5):
        x = BX0 - 0.05 + (L + 0.10) * (i + 0.5) / 5
        g = caixa_bevel('Q Gomo', (x, FUNDO - 0.10, 0.84), ((L + 0.10) / 5 - 0.012, 0.05, 0.88), M['estofado'], 0.022, 5)
        g.modifiers.new('suave', 'SUBSURF').levels = 2
    col = caixa_bevel('Q Colchao', (cx, cy - 0.01, 0.38), (L - 0.06, P - 0.10, 0.22), M['lencol'], 0.05, 5)
    col.modifiers.new('suave', 'SUBSURF').levels = 2
    colisor(col)

    # travesseiros: caixas subdivididas infladas (tecido com pressão), encostados na cabeceira
    travs = []
    for i, dx in enumerate((-0.33, 0.33)):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        bmesh.ops.scale(bm, vec=(0.62, 0.38, 0.10), verts=bm.verts)
        bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=8, use_grid_fill=True)
        me = bpy.data.meshes.new('Q Travesseiro')
        bm.to_mesh(me)
        bm.free()
        t = bpy.data.objects.new(f'Q Travesseiro {i}', me)
        cena.collection.objects.link(t)
        t.location = (cx + dx, FUNDO - 0.33, 0.58)
        t.rotation_euler = (math.radians(14), 0, math.radians(2 - 4 * i))
        t.data.materials.append(M['lencol'])
        travs.append(t)
    for t in travs:
        tecido(t.name, col, quadros=18, pressao=6.0, rigidez=8.0, massa=0.15)
        t.modifiers.new('suave', 'SUBSURF').levels = 1
        for p in t.data.polygons:
            p.use_smooth = True
        colisor(t)

    # o edredom: um pano largo que cai sobre o colchão e os travesseiros, dobrado para trás perto da cabeceira
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=70, y_subdivisions=80, size=1, location=(cx + 0.01, cy - 0.28, 0.62))
    ed = bpy.context.object
    ed.name = 'Q Edredom'
    ed.scale = (L + 0.34, P - 0.35, 1)
    bpy.ops.object.transform_apply(scale=True)
    ed.data.materials.append(M['linho'])
    tecido(ed.name, col, quadros=45, rigidez=12.0, massa=0.4)
    sol = ed.modifiers.new('espessura', 'SOLIDIFY')
    sol.thickness = 0.035
    sol.offset = 0.0
    ed.modifiers.new('suave', 'SUBSURF').levels = 1
    for p in ed.data.polygons:
        p.use_smooth = True
    # a manta dobrada no pé da cama
    m2 = caixa_bevel('Q Manta', (cx, BY0 + 0.30, 0.66), (L - 0.04, 0.34, 0.035), M['estofado'], 0.015, 4)
    m2.modifiers.new('suave', 'SUBSURF').levels = 2
    # (sem as almofadas do Poly Haven: a estampa laranja já tinha saído do quarto por ser berrante demais)

    # ---- a cadeira (Poly Haven), puxada para fora da mesa, meio virada
    try:
        importar('modern_arm_chair_01', (MX + 0.30, MY - 0.78, 0.0), giro=math.radians(160), escala=1.0)
    except Exception as e:
        print('cadeira: sem', e)

    # ---- o abajur na ponta esquerda da mesa: base de cerâmica, haste, cúpula de linho; a luz quente fraca
    AX, AY = MX - 0.52, MY + 0.16
    base_ab = bpy.data.objects.new('Q Abajur base', bpy.data.meshes.new('ab'))
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=40, radius1=0.065, radius2=0.05, depth=0.16)
    bm.to_mesh(base_ab.data)
    bm.free()
    cena.collection.objects.link(base_ab)
    base_ab.location = (AX, AY, MZ + 0.08)
    base_ab.data.materials.append(liso('Q Ceramica abajur', (0.55, 0.50, 0.44), 0.25, coat=0.3))
    for p in base_ab.data.polygons:
        p.use_smooth = True
    haste = caixa_bevel('Q Abajur haste', (AX, AY, MZ + 0.24), (0.012, 0.012, 0.18), M['metal'], 0.003)
    cup = bpy.data.objects.new('Q Abajur cupula', bpy.data.meshes.new('cup'))
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=False, segments=48, radius1=0.15, radius2=0.10, depth=0.20)
    bm.to_mesh(cup.data)
    bm.free()
    cena.collection.objects.link(cup)
    cup.location = (AX, AY, MZ + 0.36)
    cup.data.materials.append(M['cupula'])
    so = cup.modifiers.new('espessura', 'SOLIDIFY')
    so.thickness = 0.004
    for p in cup.data.polygons:
        p.use_smooth = True
    bpy.ops.object.light_add(type='POINT', location=(AX, AY, MZ + 0.35))
    lz = bpy.context.object
    lz.name = 'Q Luz abajur'
    lz.data.energy = 4.0
    lz.data.color = cor_kelvin(2600)
    lz.data.shadow_soft_size = 0.03

    # ---- cortinas de linho dos dois lados da janela (abertas), com o trilho
    for lado in (-1, 1):
        n, alt = 60, 2.40
        larg = 0.42
        x0 = (JX0 - 0.30) if lado < 0 else (JX1 - 0.12)
        vs, fs = [], []
        for i in range(n + 1):
            u = i / n
            x = x0 + larg * u
            w = 0.05 + 0.035 * math.sin(u * 26.0 + lado) + 0.01 * math.sin(u * 61.0)
            for j in range(31):
                z = 0.04 + alt * j / 30
                # as dobras abrem um pouco embaixo (o pano pesa)
                vs.append((x + 0.01 * math.sin(j * 0.5 + i) * (1 - j / 30), 0.10 + w * (1.0 + 0.4 * (1 - j / 30)), z))
        for i in range(n):
            for j in range(30):
                a = i * 31 + j
                fs.append((a, a + 31, a + 32, a + 1))
        c = base.malha(f'Q Cortina {lado}', vs, fs, M['cortina'])
        c.modifiers.new('espessura', 'SOLIDIFY').thickness = 0.003
        c.modifiers.new('suave', 'SUBSURF').levels = 1
        for p in c.data.polygons:
            p.use_smooth = True
    trilho = caixa_bevel('Q Trilho', (0, 0.14, 2.47), (2.2, 0.02, 0.02), M['metal'], 0.006)

    # ---- o ar-condicionado sobre a janela (a unidade de dentro), a luminária de teto, o quadro, a planta
    ac = caixa_bevel('Q Ar condicionado', (0.15, 0.13, 2.36), (0.82, 0.22, 0.27), M['plastico'], 0.03, 5)
    ac.modifiers.new('suave', 'SUBSURF').levels = 1
    caixa_bevel('Q Ar saida', (0.15, 0.245, 2.255), (0.70, 0.012, 0.03), liso('Q Grelha', (0.25, 0.25, 0.26), 0.5), 0.004)
    for ident, local, giro, esc in (('modern_ceiling_lamp_01', (0.0, 1.75, ALTO), 0.0, 1.0),
                                    ('hanging_picture_frame_02', (-0.88, FUNDO - 0.03, 1.72), math.pi, 1.0),
                                    ('potted_plant_02', (-1.30, 0.45, 0.0), 0.6, 1.1),
                                    ('alarm_clock_01', (MX - 0.30, MY + 0.20, MZ), 2.6, 1.0)):
        try:
            r = importar(ident, local, giro=giro, escala=esc)
            # a luminária de teto pendurada: o topo no teto
            if ident == 'modern_ceiling_lamp_01':
                lo, hi = base.tamanho(r)
                r.location.z -= (hi.z - ALTO)
        except Exception as e:
            print(ident, 'sem', e)

    # ---- a janela: a folha da direita corrida para a esquerda (o vão da direita fica aberto: por ali a câmera sai)
    vd = bpy.data.objects.get('Vidro dir')
    if vd:
        vd.location.x = -0.38
    # a tela: o túnel (uma imagem do túnel dá a cor da luz; a página põe o túnel ao vivo por cima)
    return M


def luz_e_tela(imagem_tunel=None):
    tela = bpy.data.objects.get('Tela')
    if tela and imagem_tunel:
        m = bpy.data.materials.new('Q Tela tunel')
        m.use_nodes = True
        t = m.node_tree
        for n in list(t.nodes):
            t.nodes.remove(n)
        tc = base.no(t, 'ShaderNodeTexCoord', -600, 0)
        img = base.no(t, 'ShaderNodeTexImage', -350, 0)
        img.image = bpy.data.images.load(imagem_tunel, check_existing=True)
        t.links.new(tc.outputs['UV'], img.inputs['Vector'])
        e = base.no(t, 'ShaderNodeEmission', -50, 0)
        e.inputs['Strength'].default_value = 1.6
        t.links.new(img.outputs['Color'], e.inputs['Color'])
        # o vidro da tela: um reflexo fraco por cima
        g = base.no(t, 'ShaderNodeBsdfGlossy', -50, -200)
        g.inputs['Roughness'].default_value = 0.08
        g.inputs['Color'].default_value = (0.05, 0.05, 0.05, 1)
        ad = base.no(t, 'ShaderNodeAddShader', 200, 0)
        t.links.new(e.outputs[0], ad.inputs[0])
        t.links.new(g.outputs[0], ad.inputs[1])
        o = base.no(t, 'ShaderNodeOutputMaterial', 400, 0)
        t.links.new(ad.outputs[0], o.inputs['Surface'])
        tela.data.materials.clear()
        tela.data.materials.append(m)
        # o UV do plano da tela: (0,0) embaixo à esquerda de quem olha
    lt = bpy.data.objects.get('Luz da tela')
    if lt:
        lt.data.energy = 26.0
        lt.data.color = (0.72, 0.80, 1.0)
        lt.data.spread = math.radians(130)
    lj = bpy.data.objects.get('Luz da janela')
    if lj:
        # o brilho da cidade entrando pela janela (frio em cima, quente de baixo: a rua)
        lj.data.energy = 9.0
        lj.data.color = (0.62, 0.68, 0.85)
        lj.data.size, lj.data.size_y = 1.6, 1.2
        lj.data.spread = math.radians(160)
        lj.visible_camera = False
        lj.visible_glossy = False
