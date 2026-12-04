"""O quarto da abertura nova, montado por código no Blender (Guilherme, 2026-11-26, VEREDITOS.md).

Um quarto comum à noite, num andar alto de um prédio, iluminado só pelo monitor (o túnel de sites na tela). A mesa
fica encostada na parede da frente; a janela fica na parede de trás, atrás de quem olha a tela (a câmera da abertura
recua em linha reta e atravessa a janela de costas). Cama à esquerda, armário e estante à direita.

Objetos do Poly Haven (CC0; baixar com scripts/quarto/baixar-polyhaven.py): luminária, almofadas, planta, estante,
e as texturas de parede, piso, teto e tecidos. O resto é modelado aqui (monitor, teclado, mouse, mesa, cama,
cadeira, armário, janela, caneca, livros).

Eixos do Blender: Z para cima. O quarto vai de x -1,6 a 1,6, y 0 (parede da janela) a 3,4 (parede da mesa), z 0 a 2,6.

Uso: blender -b -P blender/quarto/montar.py -- [--previa ARQUIVO.png] [--amostras N] [--largura L --altura A]
     Salva blender/quarto/quarto.blend; com --previa, renderiza a vista da câmera de prévia (Cycles).
"""
import math
import pathlib
import random
import sys

import bpy
import bmesh
from mathutils import Vector

AQUI = pathlib.Path(__file__).resolve().parent
PH = AQUI / 'polyhaven'
random.seed(7)

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(nome, padrao=None):
    return argv[argv.index(nome) + 1] if nome in argv else padrao

LARG, FUNDO, ALTO = 3.2, 3.4, 2.6
X0, X1 = -LARG / 2, LARG / 2


# ---------------------------------------------------------------- cena limpa
bpy.ops.wm.read_factory_settings(use_empty=True)
cena = bpy.context.scene
cena.render.engine = 'CYCLES'
cena.unit_settings.system = 'METRIC'
mundo = bpy.data.worlds.new('Noite')
cena.world = mundo
mundo.use_nodes = True
fundo = mundo.node_tree.nodes['Background']
fundo.inputs['Color'].default_value = (0.0006, 0.0008, 0.0015, 1)
fundo.inputs['Strength'].default_value = 1.0


# ---------------------------------------------------------------- materiais
def no(arvore, tipo, x=0, y=0):
    n = arvore.nodes.new(tipo)
    n.location = (x, y)
    return n


def pbr(nome, pasta, escala=1.0, cor=None, rugosidade=None, normal=1.0, matiz=None):
    """Material com os mapas do Poly Haven, em projeção de caixa (não precisa de UV para o render)."""
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    t = m.node_tree
    b = t.nodes['Principled BSDF']
    coord = no(t, 'ShaderNodeTexCoord', -1200, 0)
    mapa = no(t, 'ShaderNodeMapping', -1000, 0)
    mapa.inputs['Scale'].default_value = (escala, escala, escala)
    t.links.new(coord.outputs['Object'], mapa.inputs['Vector'])
    def img(sufixo, y, cor_dados=False):
        arq = next((PH / pasta).glob(f'*_{sufixo}_2k.jpg'))
        n = no(t, 'ShaderNodeTexImage', -700, y)
        n.image = bpy.data.images.load(str(arq), check_existing=True)
        n.image.colorspace_settings.name = 'Non-Color' if cor_dados else 'sRGB'
        n.projection = 'BOX'
        n.projection_blend = 0.2
        t.links.new(mapa.outputs['Vector'], n.inputs['Vector'])
        return n
    dif = img('diff', 300)
    saida = dif.outputs['Color']
    if matiz is not None:
        mix = no(t, 'ShaderNodeMix', -300, 300)
        mix.data_type = 'RGBA'
        mix.blend_type = 'MULTIPLY'
        mix.inputs['Factor'].default_value = 1.0
        # o nó Mix tem uma entrada A/B para cada tipo; as de cor são as de índice 6 e 7, e a saída de cor a 2
        t.links.new(saida, mix.inputs[6])
        mix.inputs[7].default_value = (*matiz, 1)
        saida = mix.outputs[2]
    if cor is None:
        t.links.new(saida, b.inputs['Base Color'])
    else:
        b.inputs['Base Color'].default_value = (*cor, 1)
    if rugosidade is None:
        t.links.new(img('rough', 0, True).outputs['Color'], b.inputs['Roughness'])
    else:
        b.inputs['Roughness'].default_value = rugosidade
    nm = no(t, 'ShaderNodeNormalMap', -300, -300)
    nm.inputs['Strength'].default_value = normal
    t.links.new(img('nor_gl', -300, True).outputs['Color'], nm.inputs['Color'])
    t.links.new(nm.outputs['Normal'], b.inputs['Normal'])
    return m


def liso(nome, cor, rug=0.5, metal=0.0, emissao=None, forca=0.0, transm=0.0):
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*cor, 1)
    b.inputs['Roughness'].default_value = rug
    b.inputs['Metallic'].default_value = metal
    if transm:
        b.inputs['Transmission Weight'].default_value = transm
        b.inputs['IOR'].default_value = 1.5
    if emissao is not None:
        b.inputs['Emission Color'].default_value = (*emissao, 1)
        b.inputs['Emission Strength'].default_value = forca
    return m


M = {
    'parede': pbr('Parede', 'plastered_wall_04', 0.6, matiz=(0.92, 0.91, 0.88), normal=0.4),
    'piso': pbr('Piso', 'laminate_floor_02', 0.55),
    'teto': pbr('Teto', 'ceiling_interior', 0.5, normal=0.3),
    # tecidos: a trama e o relevo vêm da textura; a cor é fixa (as cores originais eram amarelas/berrantes)
    'edredom': pbr('Edredom', 'waffle_pique_cotton', 7.0, cor=(0.16, 0.18, 0.22), rugosidade=0.9),
    'lencol': pbr('Lencol', 'cotton_jersey', 2.5, cor=(0.40, 0.41, 0.44), rugosidade=0.9),
    'manta': pbr('Manta', 'knitted_fleece', 2.0, cor=(0.16, 0.18, 0.23)),
    'couro': pbr('Couro', 'fabric_leather_02', 3.0, matiz=(0.12, 0.12, 0.13)),
    'mdf_branco': liso('MDF branco', (0.50, 0.49, 0.47), 0.45),   # branco-gelo: branco puro estoura no escuro
    'mdf_carvalho': liso('MDF carvalho', (0.36, 0.24, 0.15), 0.32),   # um pouco de brilho: a tela reflete no tampo
    'plastico_preto': liso('Plastico preto', (0.018, 0.018, 0.02), 0.38),
    'plastico_fosco': liso('Plastico fosco', (0.03, 0.03, 0.033), 0.6),
    'metal_escuro': liso('Metal escuro', (0.06, 0.06, 0.065), 0.32, 1.0),
    'aluminio': liso('Aluminio', (0.80, 0.80, 0.82), 0.3, 1.0),
    'vidro': liso('Vidro', (0.95, 0.97, 1.0), 0.02, transm=1.0),
    'ceramica': liso('Ceramica', (0.85, 0.84, 0.80), 0.15),
    'cinza_tecla': liso('Tecla', (0.05, 0.05, 0.055), 0.55),
}


# ---------------------------------------------------------------- geometria
def caixa(nome, centro, tam, mat, chanfro=0.0, seg=3):
    bpy.ops.mesh.primitive_cube_add(location=centro)
    o = bpy.context.object
    o.name = nome
    o.scale = (tam[0] / 2, tam[1] / 2, tam[2] / 2)
    bpy.ops.object.transform_apply(scale=True)
    if chanfro:
        bv = o.modifiers.new('chanfro', 'BEVEL')
        bv.width = chanfro
        bv.segments = seg
        bv.limit_method = 'ANGLE'
    o.data.materials.append(mat)
    if chanfro:
        # liso nas quinas chanfradas, reto nas faces (como um móvel de verdade)
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(40))
    return o


def cilindro(nome, centro, raio, altura, mat, eixo='Z', vert=32):
    rot = {'Z': (0, 0, 0), 'X': (0, math.pi / 2, 0), 'Y': (math.pi / 2, 0, 0)}[eixo]
    bpy.ops.mesh.primitive_cylinder_add(vertices=vert, radius=raio, depth=altura, location=centro, rotation=rot)
    o = bpy.context.object
    o.name = nome
    o.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    return o


def importar(ident, local, giro=0.0, escala=1.0, so=None):
    """Importa um modelo do Poly Haven sob um vazio; so='nome' fica só com esse objeto (alguns vêm com variantes)."""
    antes = set(bpy.data.objects)
    arq = next((PH / ident).glob('*.gltf'), None) or next((PH / ident).glob('*.blend'))
    if arq.suffix == '.gltf':
        bpy.ops.import_scene.gltf(filepath=str(arq))
    else:
        with bpy.data.libraries.load(str(arq)) as (de, para):
            para.objects = de.objects
        for o in para.objects:
            if o is not None:
                cena.collection.objects.link(o)
    novos = [o for o in bpy.data.objects if o not in antes]
    if so:
        for o in [o for o in novos if o.name != so]:
            bpy.data.objects.remove(o, do_unlink=True)
        novos = [bpy.data.objects[so]]
        novos[0].location = (0, 0, 0)
    raiz = bpy.data.objects.new(ident, None)
    cena.collection.objects.link(raiz)
    for o in novos:
        if o.parent is None:
            o.parent = raiz
    raiz.location = local
    raiz.rotation_euler = (0, 0, giro)
    raiz.scale = (escala, escala, escala)
    return raiz


# ---- o quarto: piso, teto e as quatro paredes (a de trás com o vão da janela)
E = 0.12   # espessura das paredes
caixa('Piso', (0, FUNDO / 2, -0.05), (LARG + 2 * E, FUNDO + 2 * E, 0.1), M['piso'])
caixa('Teto', (0, FUNDO / 2, ALTO + 0.05), (LARG + 2 * E, FUNDO + 2 * E, 0.1), M['teto'])
caixa('Parede frente', (0, FUNDO + E / 2, ALTO / 2), (LARG + 2 * E, E, ALTO), M['parede'])
caixa('Parede esquerda', (X0 - E / 2, FUNDO / 2, ALTO / 2), (E, FUNDO, ALTO), M['parede'])
caixa('Parede direita', (X1 + E / 2, FUNDO / 2, ALTO / 2), (E, FUNDO, ALTO), M['parede'])
JX0, JX1, JZ0, JZ1 = -0.8, 0.8, 0.95, 2.15     # o vão da janela (1,6 x 1,2 m, peitoril a 95 cm)
caixa('Parede tras baixo', (0, -E / 2, JZ0 / 2), (LARG + 2 * E, E, JZ0), M['parede'])
caixa('Parede tras cima', (0, -E / 2, (JZ1 + ALTO) / 2), (LARG + 2 * E, E, ALTO - JZ1), M['parede'])
caixa('Parede tras esq', ((X0 - E + JX0) / 2, -E / 2, (JZ0 + JZ1) / 2), (JX0 - X0 + E, E, JZ1 - JZ0), M['parede'])
caixa('Parede tras dir', ((JX1 + X1 + E) / 2, -E / 2, (JZ0 + JZ1) / 2), (X1 + E - JX1, E, JZ1 - JZ0), M['parede'])
# rodapé
for nome, c, t in [('Rodape frente', (0, FUNDO - 0.006, 0.04), (LARG, 0.012, 0.08)),
                   ('Rodape esq', (X0 + 0.006, FUNDO / 2, 0.04), (0.012, FUNDO, 0.08)),
                   ('Rodape dir', (X1 - 0.006, FUNDO / 2, 0.04), (0.012, FUNDO, 0.08))]:
    caixa(nome, c, t, M['mdf_branco'], 0.002, 2)

# ---- a janela: caixilho de alumínio branco de correr, duas folhas, peitoril de granito
BR = liso('Aluminio branco', (0.82, 0.82, 0.80), 0.35, 0.2)
P = 0.045
caixa('Peitoril', (0, -E / 2 + 0.01, JZ0 - 0.012), (JX1 - JX0 + 0.1, E + 0.06, 0.025), liso('Granito', (0.10, 0.10, 0.10), 0.2), 0.003)
for nome, c, t in [('Caixilho baixo', (0, -E / 2, JZ0 + P / 2), (JX1 - JX0, 0.07, P)),
                   ('Caixilho cima', (0, -E / 2, JZ1 - P / 2), (JX1 - JX0, 0.07, P)),
                   ('Caixilho esq', (JX0 + P / 2, -E / 2, (JZ0 + JZ1) / 2), (P, 0.07, JZ1 - JZ0)),
                   ('Caixilho dir', (JX1 - P / 2, -E / 2, (JZ0 + JZ1) / 2), (P, 0.07, JZ1 - JZ0)),
                   ('Caixilho meio', (0.0, -E / 2 + 0.015, (JZ0 + JZ1) / 2), (0.035, 0.03, JZ1 - JZ0 - 2 * P))]:
    caixa(nome, c, t, BR, 0.004, 2)
# as duas folhas de vidro (a da direita meio aberta, correndo por trás)
caixa('Vidro esq', (JX0 / 2 + P / 4, -E / 2 + 0.012, (JZ0 + JZ1) / 2), (-JX0 - P, 0.006, JZ1 - JZ0 - 2 * P), M['vidro'])
caixa('Vidro dir', (JX1 / 2 - 0.25, -E / 2 - 0.012, (JZ0 + JZ1) / 2), (JX1 - P, 0.006, JZ1 - JZ0 - 2 * P), M['vidro'])
# lá fora: um céu de cidade à noite (a cidade de verdade vem do site; aqui é só a luz que entra)
ceu = liso('Ceu de cidade', (0, 0, 0), 1.0, emissao=(0.05, 0.08, 0.16), forca=0.08)
caixa('Ceu', (0, -25, 4), (60, 0.1, 30), ceu)
cid = liso('Brilho da cidade', (0, 0, 0), 1.0, emissao=(0.35, 0.22, 0.10), forca=0.04)
caixa('Brilho da cidade', (0, -24.9, -6), (60, 0.1, 12), cid)
for nome in ('Ceu', 'Brilho da cidade'):   # visto pela janela, mas não ilumina o quarto (só a tela ilumina)
    bpy.data.objects[nome].visible_diffuse = False
    bpy.data.objects[nome].visible_glossy = False
    bpy.data.objects[nome].visible_transmission = False   # nem atravessando o vidro

# ---- a mesa (MDF carvalho, pés de metal preto), encostada na parede da frente
MX, MY, MZ = 0.50, FUNDO - 0.33, 0.74   # (a mesa não pode encostar na cama, que vai até x = -0,18)
caixa('Tampo', (MX, MY, MZ - 0.0125), (1.30, 0.62, 0.025), M['mdf_carvalho'], 0.003)
for dx in (-0.61, 0.61):
    for dy in (-0.26, 0.26):
        caixa('Pe mesa', (MX + dx, MY + dy, (MZ - 0.025) / 2), (0.04, 0.04, MZ - 0.025), M['metal_escuro'], 0.004)
    caixa('Travessa', (MX + dx, MY, 0.06), (0.04, 0.52, 0.03), M['metal_escuro'], 0.004)

# ---- o monitor (27", 16:9): a tela é o túnel de sites (a única luz forte do quarto)
TW, TH = 0.597, 0.336
TX, TY, TZ = MX, MY + 0.12, MZ + 0.10 + TH / 2 + 0.012
caixa('Monitor corpo', (TX, TY + 0.014, TZ), (TW + 0.016, 0.022, TH + 0.03), M['plastico_preto'], 0.004)
caixa('Monitor costas', (TX, TY + 0.045, TZ - 0.02), (TW * 0.6, 0.05, TH * 0.55), M['plastico_fosco'], 0.02)
caixa('Monitor pescoco', (TX, TY + 0.07, MZ + 0.12), (0.06, 0.025, 0.24), M['plastico_fosco'], 0.008)
caixa('Monitor base', (TX, TY + 0.02, MZ + 0.006), (0.25, 0.18, 0.012), M['plastico_fosco'], 0.004)
bpy.ops.mesh.primitive_plane_add(size=1, location=(TX, TY + 0.0025, TZ + 0.004), rotation=(math.pi / 2, 0, 0))
tela = bpy.context.object
tela.name = 'Tela'
tela.scale = (TW, TH, 1)
bpy.ops.object.transform_apply(scale=True)
mt = bpy.data.materials.new('Tela')
mt.use_nodes = True
tt = mt.node_tree
for n in list(tt.nodes):
    tt.nodes.remove(n)
im = no(tt, 'ShaderNodeTexImage', -400, 0)
im.image = bpy.data.images.load(str(AQUI / 'tela-tunel.png'))
em = no(tt, 'ShaderNodeEmission', -100, 0)
em.inputs['Strength'].default_value = float(arg('--tela', 0.55))   # o brilho que se vê; a luz que sai é a luz de área
sai = no(tt, 'ShaderNodeOutputMaterial', 200, 0)
tt.links.new(im.outputs['Color'], em.inputs['Color'])
tt.links.new(em.outputs['Emission'], sai.inputs['Surface'])
tela.data.materials.append(mt)   # o plano olha para -y (para dentro do quarto); +x da imagem fica à direita

# ---- teclado, mouse, mousepad, caneca, celular
KX, KY = MX - 0.04, MY - 0.14
caixa('Mousepad', (MX + 0.05, KY + 0.01, MZ + 0.0015), (0.80, 0.30, 0.003), liso('Mousepad', (0.03, 0.03, 0.035), 0.85), 0.002)
caixa('Teclado', (KX, KY, MZ + 0.003 + 0.011), (0.44, 0.135, 0.022), M['plastico_preto'], 0.004)
xc = lambda c: KX - 0.183 + c * 0.0262
for fila in range(5):
    y = KY + 0.05 - fila * 0.0255          # fila 0 = a de cima (longe de quem digita)
    teclas = range(15) if fila < 4 else (0, 1, 2, 3, 10, 11, 12, 13)
    for c in teclas:
        caixa('Tecla', (xc(c) + (fila % 2) * 0.006, y, MZ + 0.003 + 0.026), (0.0175, 0.0175, 0.009), M['cinza_tecla'], 0.0025, 2)
    if fila == 4:   # a barra de espaço
        caixa('Espaco', ((xc(4) + xc(9)) / 2, y, MZ + 0.003 + 0.026), (xc(9) - xc(4) + 0.0175, 0.0175, 0.009), M['cinza_tecla'], 0.0025, 2)
bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(MX + 0.32, KY + 0.01, MZ + 0.003 + 0.017))
mouse = bpy.context.object
mouse.name = 'Mouse'
mouse.scale = (0.032, 0.06, 0.02)
bpy.ops.object.transform_apply(scale=True)
mouse.data.materials.append(M['plastico_preto'])
bpy.ops.object.shade_smooth()
caneca = cilindro('Caneca', (MX - 0.48, MY - 0.12, MZ + 0.05), 0.041, 0.10, M['ceramica'])
sol = caneca.modifiers.new('parede', 'SOLIDIFY')
sol.thickness = 0.005
bpy.ops.mesh.primitive_torus_add(major_radius=0.026, minor_radius=0.006, location=(MX - 0.48 + 0.045, MY - 0.12, MZ + 0.05), rotation=(math.pi / 2, 0, 0))
alca = bpy.context.object
alca.name = 'Alca'
alca.data.materials.append(M['ceramica'])
bpy.ops.object.shade_smooth()
caixa('Celular', (MX + 0.45, MY + 0.05, MZ + 0.004), (0.075, 0.155, 0.008), M['plastico_preto'], 0.006)

# ---- poly haven na mesa: a luminária (apagada) e a planta
importar('desk_lamp_arm_01', (MX - 0.55, MY + 0.22, MZ), giro=math.radians(-35))
# a planta: uma muda só (o arquivo traz cinco variantes lado a lado), num vaso de cerâmica escura
VX, VY = MX + 0.53, MY + 0.17
vaso = cilindro('Vaso', (VX, VY, MZ + 0.06), 0.065, 0.12, liso('Vaso', (0.12, 0.11, 0.10), 0.5))
importar('calathea_orbifolia_01', (VX, VY, MZ + 0.115), giro=math.radians(30), escala=0.75, so='calathea_orbifolia_01_b')

# ---- a cadeira de escritório, puxada um pouco para o lado (como se alguém tivesse acabado de levantar)
CX, CY = MX + 0.28, MY - 0.72
cad = []
cad.append(caixa('Assento', (CX, CY, 0.48), (0.50, 0.48, 0.08), M['couro'], 0.03, 4))
cad.append(caixa('Encosto', (CX, CY - 0.26, 0.82), (0.46, 0.07, 0.52), M['couro'], 0.03, 4))
cad.append(caixa('Haste encosto', (CX, CY - 0.24, 0.52), (0.05, 0.03, 0.12), M['metal_escuro'], 0.008))
cad.append(cilindro('Pistao', (CX, CY, 0.30), 0.025, 0.30, M['metal_escuro']))
for i in range(5):
    a = i * 2 * math.pi / 5 + 0.3
    p = caixa('Pe cadeira', (CX + math.cos(a) * 0.16, CY + math.sin(a) * 0.16, 0.09), (0.32, 0.045, 0.035), M['plastico_fosco'], 0.008)
    p.rotation_euler = (0, 0, a)
    cad.append(p)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.025, location=(CX + math.cos(a) * 0.31, CY + math.sin(a) * 0.31, 0.03))
    r = bpy.context.object
    r.data.materials.append(M['plastico_preto'])
    bpy.ops.object.shade_smooth()
    cad.append(r)
for o in cad:   # gira a cadeira inteira em volta do pistão
    o.select_set(True)
pivo = bpy.data.objects.new('Cadeira', None)
cena.collection.objects.link(pivo)
pivo.location = (CX, CY, 0)
bpy.context.view_layer.update()
for o in cad:
    o.parent = pivo
    o.matrix_parent_inverse = pivo.matrix_world.inverted()
pivo.rotation_euler = (0, 0, math.radians(80))   # virada para a direita: o encosto fica do lado, não na frente da tela

# ---- a cama de casal à esquerda, cabeceira na parede da frente
BX0, BX1, BY0, BY1 = X0, X0 + 1.42, FUNDO - 2.02, FUNDO
caixa('Cama base', ((BX0 + BX1) / 2, (BY0 + BY1) / 2, 0.17), (BX1 - BX0, BY1 - BY0, 0.30), M['mdf_branco'], 0.01)
caixa('Colchao', ((BX0 + BX1) / 2, (BY0 + BY1) / 2, 0.44), (BX1 - BX0 - 0.04, BY1 - BY0 - 0.04, 0.24), M['lencol'], 0.05, 5)
caixa('Cabeceira', ((BX0 + BX1) / 2, FUNDO - 0.03, 0.85), (BX1 - BX0 + 0.06, 0.06, 1.0), liso('Cabeceira', (0.20, 0.21, 0.24), 0.8), 0.02, 4)
# o edredom: uma placa grossa e mole, puxada para trás, com dobras (deslocamento de ruído)
bpy.ops.mesh.primitive_grid_add(x_subdivisions=60, y_subdivisions=80, size=1, location=((BX0 + BX1) / 2 + 0.02, BY0 + 0.65, 0.615))
ed = bpy.context.object
ed.name = 'Edredom'
ed.scale = (BX1 - BX0 + 0.12, 1.45, 1)
bpy.ops.object.transform_apply(scale=True)
bm = bmesh.new()
bm.from_mesh(ed.data)
for v in bm.verts:
    # cai pelas bordas da cama
    bx = abs(v.co.x) - (BX1 - BX0) / 2 + 0.02
    if bx > 0:
        v.co.z -= min(0.30, bx * 3.0)
        v.co.x -= math.copysign(min(0.06, bx), v.co.x) * 0.5
    by = -v.co.y - 0.70
    if by > 0:
        v.co.z -= min(0.30, by * 3.0)
    # dobras
    v.co.z += 0.012 + 0.012 * math.sin(v.co.x * 11 + v.co.y * 3) * math.sin(v.co.y * 7) + 0.006 * math.sin(v.co.x * 23 + 1.3)
bm.to_mesh(ed.data)
bm.free()
s = ed.modifiers.new('grossura', 'SOLIDIFY')
s.thickness = 0.04
ed.modifiers.new('suave', 'SUBSURF').levels = 1
ed.data.materials.append(M['edredom'])
bpy.ops.object.shade_smooth()
# a manta dobrada no pé da cama
caixa('Manta', ((BX0 + BX1) / 2, BY0 + 0.25, 0.62), (BX1 - BX0 - 0.1, 0.32, 0.06), M['manta'], 0.025, 4)
# travesseiros e almofadas
for i, dx in enumerate((-0.33, 0.33)):
    t = caixa('Travesseiro', ((BX0 + BX1) / 2 + dx, FUNDO - 0.32, 0.61), (0.62, 0.40, 0.14), M['lencol'], 0.06, 6)
    t.rotation_euler = (math.radians(-12), 0, math.radians(random.uniform(-4, 4)))
# (as almofadas do Poly Haven saíram: estampa laranja berrante demais para o quarto)
# (sem criado-mudo: entre a cama e a mesa não sobra lugar)

# ---- à direita: o armário (MDF branco, duas portas) e a estante
AY0, AY1 = 0.30, 1.70
caixa('Armario', (X1 - 0.29, (AY0 + AY1) / 2, 1.10), (0.58, AY1 - AY0, 2.20), M['mdf_branco'], 0.006)
for i in range(1, 4):
    caixa('Fresta', (X1 - 0.579, AY0 + (AY1 - AY0) * i / 4, 1.10), (0.004, 0.004, 2.12), M['plastico_preto'])
for i in range(4):
    y = AY0 + (AY1 - AY0) * (i + 0.5) / 4 + (0.17 if i % 2 == 0 else -0.17)
    caixa('Puxador', (X1 - 0.585, y, 1.10), (0.012, 0.012, 0.30), M['aluminio'], 0.004)
importar('steel_frame_shelves_03', (X1 - 0.20, 2.15, 0.0), giro=math.pi / 2, escala=0.85)
# livros na estante (lombadas de cores sóbrias)
cores = [(0.12, 0.16, 0.25), (0.30, 0.10, 0.08), (0.75, 0.72, 0.66), (0.10, 0.18, 0.14), (0.05, 0.05, 0.05), (0.55, 0.42, 0.20)]
for prat in (0.42, 0.84):
    y = 1.95
    while y < 2.45:
        w = random.uniform(0.02, 0.045)
        h = random.uniform(0.18, 0.26)
        caixa('Livro', (X1 - 0.22, y + w / 2, prat + h / 2), (0.16, w, h), liso('Livro', random.choice(cores), 0.6), 0.002, 1)
        y += w + 0.002

# ---- tapete ao lado da cama
caixa('Tapete', (BX1 + 0.55, 1.6, 0.006), (1.2, 1.7, 0.012), pbr('Tapete', 'knitted_fleece', 3.0, matiz=(0.45, 0.45, 0.47)), 0.004)

# ---------------------------------------------------------------- o prédio, visto de fora (2026-12-01)
# Guilherme: "residencial brasileiro", "algumas [janelas] acesas com luz de tela", a câmera "sobe rente à fachada".
# Tudo o que é do prédio tem o nome começando por 'F ' (assar.py deixa de fora; assar_fachada.py assa à parte).
# A fachada é uma casca na frente da parede do quarto (y de -0,16 a -0,12), em módulos: cada vão (BW de largura) em
# cada andar (FH de altura) é um retângulo de reboco com o buraco da janela; entre os andares, uma faixa de pastilha.
# O quarto é o vão 0 do andar 0. Vãos ±1: sala com porta de vidro e varanda; os outros: janela de quarto, como a dele.
rf = random.Random(11)
FE = 0.04                      # espessura da casca de reboco
YF = -E - FE                   # a face de fora da fachada
BW, FH = LARG + 2 * E, 2.9     # largura do vão; altura do andar (pé-direito 2,6 + laje 0,3)
VAOS, ANDARES = range(-3, 4), range(-3, 5)
TOPO = (max(ANDARES) + 1) * FH # a laje da cobertura
FUNDO_PREDIO = 13.0

def reboco_mat(nome, matiz):
    return pbr(nome, 'plastered_wall_04', 0.35, matiz=matiz, normal=0.6)

def pastilha_mat():
    """Pastilha cerâmica 5x5 cm com rejunte, em projeção pela face (os módulos são todos verticais, de frente)."""
    m = bpy.data.materials.new('F Pastilha')
    m.use_nodes = True
    t = m.node_tree
    b = t.nodes['Principled BSDF']
    coord = no(t, 'ShaderNodeTexCoord', -900, 0)
    mapa = no(t, 'ShaderNodeMapping', -700, 0)
    mapa.inputs['Rotation'].default_value = (math.pi / 2, 0, 0)   # o plano xz da fachada vira o xy do tijolo
    t.links.new(coord.outputs['Object'], mapa.inputs['Vector'])
    tj = no(t, 'ShaderNodeTexBrick', -450, 0)
    tj.offset = 0.0
    tj.inputs['Scale'].default_value = 1.0
    tj.inputs['Brick Width'].default_value = 0.05
    tj.inputs['Row Height'].default_value = 0.05
    tj.inputs['Mortar Size'].default_value = 0.004
    tj.inputs['Color1'].default_value = (0.10, 0.13, 0.17, 1)
    tj.inputs['Color2'].default_value = (0.08, 0.10, 0.14, 1)
    tj.inputs['Mortar'].default_value = (0.35, 0.35, 0.34, 1)
    t.links.new(mapa.outputs['Vector'], tj.inputs['Vector'])
    t.links.new(tj.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.25
    return m

MF = {
    'reboco': reboco_mat('F Reboco', (0.78, 0.74, 0.66)),
    'pastilha': pastilha_mat(),
    'concreto': pbr('F Concreto', 'plastered_wall_04', 0.5, matiz=(0.42, 0.42, 0.42), normal=0.8),
    'manta': liso('F Manta da cobertura', (0.07, 0.07, 0.075), 0.8),
    'aluminio': liso('F Aluminio branco', (0.80, 0.80, 0.78), 0.35, 0.2),
    'aluminio_escuro': liso('F Aluminio escuro', (0.10, 0.10, 0.11), 0.4, 0.6),
    'granito': liso('F Granito', (0.10, 0.10, 0.10), 0.2),
    'vidro': liso('F Vidro', (0.95, 0.97, 1.0), 0.02, transm=1.0),
    'condensador': liso('F Condensador', (0.70, 0.70, 0.68), 0.5),
    'grade': liso('F Grade', (0.04, 0.04, 0.045), 0.6),
    'interior': liso('F Interior escuro', (0.02, 0.02, 0.022), 0.9),
}
CORTINAS = [(0.55, 0.52, 0.46), (0.62, 0.62, 0.60), (0.35, 0.36, 0.40), (0.50, 0.44, 0.36)]

def furo(nome, x0, x1, z0, z1, ox0, ox1, oz0, oz1, mat, y0=YF, y1=YF + FE):
    """O retângulo [x0,x1]x[z0,z1] de casca, com o buraco [ox0,ox1]x[oz0,oz1] (quatro caixas)."""
    yc, ey = (y0 + y1) / 2, y1 - y0
    if oz0 > z0 + 1e-4:
        caixa(nome, ((x0 + x1) / 2, yc, (z0 + oz0) / 2), (x1 - x0, ey, oz0 - z0), mat)
    if z1 > oz1 + 1e-4:
        caixa(nome, ((x0 + x1) / 2, yc, (oz1 + z1) / 2), (x1 - x0, ey, z1 - oz1), mat)
    if ox0 > x0 + 1e-4:
        caixa(nome, ((x0 + ox0) / 2, yc, (oz0 + oz1) / 2), (ox0 - x0, ey, oz1 - oz0), mat)
    if x1 > ox1 + 1e-4:
        caixa(nome, ((ox1 + x1) / 2, yc, (oz0 + oz1) / 2), (x1 - ox1, ey, oz1 - oz0), mat)

def janela_vizinha(x0, x1, z0, z1, porta=False, acesa=None):
    """Caixilho de correr (duas folhas), o vão revestido até o fundo da parede, e atrás uma cortina: acesa (a luz de
    uma tela atrás dela) ou apagada. A cortina vai ao site à parte (o site a desenha sem conta de luz)."""
    P = 0.045
    # o vão: as quatro faces de dentro (da face da fachada até a cortina)
    for c, t in [(((x0 + x1) / 2, (YF + 0.0) / 2, z0 + 0.005), (x1 - x0, -YF, 0.01)),
                 (((x0 + x1) / 2, (YF + 0.0) / 2, z1 - 0.005), (x1 - x0, -YF, 0.01)),
                 ((x0 + 0.005, (YF + 0.0) / 2, (z0 + z1) / 2), (0.01, -YF, z1 - z0)),
                 ((x1 - 0.005, (YF + 0.0) / 2, (z0 + z1) / 2), (0.01, -YF, z1 - z0))]:
        caixa('F Vao', c, t, MF['reboco'])
    if not porta:
        caixa('F Peitoril', ((x0 + x1) / 2, YF + 0.02, z0 - 0.012), (x1 - x0 + 0.1, FE + 0.08, 0.025), MF['granito'], 0.003)
    yj = -E / 2
    for c, t in [(((x0 + x1) / 2, yj, z0 + P / 2), (x1 - x0, 0.07, P)),
                 (((x0 + x1) / 2, yj, z1 - P / 2), (x1 - x0, 0.07, P)),
                 ((x0 + P / 2, yj, (z0 + z1) / 2), (P, 0.07, z1 - z0)),
                 ((x1 - P / 2, yj, (z0 + z1) / 2), (P, 0.07, z1 - z0)),
                 (((x0 + x1) / 2, yj + 0.015, (z0 + z1) / 2), (0.035, 0.03, z1 - z0 - 2 * P))]:
        caixa('F Caixilho', c, t, MF['aluminio'], 0.004, 2)
    meio = (x0 + x1) / 2
    abre = rf.uniform(0.0, 0.35) * (x1 - x0) / 2
    caixa('F Vidro', ((x0 + meio) / 2 + P / 4, yj + 0.012, (z0 + z1) / 2), (meio - x0 - P, 0.006, z1 - z0 - 2 * P), MF['vidro'])
    caixa('F Vidro', ((meio + x1) / 2 - abre, yj - 0.012, (z0 + z1) / 2), (x1 - meio - P, 0.006, z1 - z0 - 2 * P), MF['vidro'])
    # a cortina: um pano franzido 12 cm atrás do caixilho, um pouco maior que o vão
    sorteio = rf.random() < 0.15
    acesa = sorteio if acesa is None else acesa
    bm = bmesh.new()
    n, w, h = 48, x1 - x0 + 0.2, z1 - z0 + 0.1
    fase = rf.uniform(0, 6)
    vs = [[bm.verts.new((x0 - 0.1 + w * i / n, 0.12 + 0.025 * math.sin(i * 1.7 + fase), z0 - 0.05 + h * j))
           for j in (0, 1)] for i in range(n + 1)]
    for i in range(n):
        bm.faces.new((vs[i][0], vs[i + 1][0], vs[i + 1][1], vs[i][1]))
    me = bpy.data.meshes.new('cortina')
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new('F Cortina acesa' if acesa else 'F Cortina', me)
    cena.collection.objects.link(o)
    cor = rf.choice(CORTINAS)
    if acesa:
        # brilho frio de monitor atravessando o pano (a cor do pano tinge um pouco)
        tom = (0.55 + 0.25 * cor[0], 0.66 + 0.2 * cor[1], 1.0)
        o.data.materials.append(liso('F Cortina acesa', cor, 0.9, emissao=tom, forca=rf.uniform(0.6, 1.4)))
    else:
        o.data.materials.append(liso('F Cortina', tuple(c * 0.25 for c in cor), 0.9))

# no caminho da câmera (ela vê os vãos -1, 0 e 1 subindo do andar 0 ao 4) a escolha não fica no sorteio: algumas
# acesas, outras não; no resto do prédio, 15% acesas
ACESAS = {(0, 1): False, (0, 2): True, (0, 3): False, (0, 4): False, (1, 1): True, (-1, 1): False,
          (1, 2): False, (-1, 2): False, (1, 3): False, (-1, 3): True, (1, 4): False, (-1, 4): False}
for k in ANDARES:
    zb = k * FH
    for i in VAOS:
        cx = i * BW
        x0, x1 = cx - BW / 2, cx + BW / 2
        sala = abs(i) == 1
        if sala:
            ox0, ox1, oz0, oz1 = cx - 1.2, cx + 1.2, zb + 0.0, zb + 2.2
        else:
            ox0, ox1, oz0, oz1 = cx + JX0, cx + JX1, zb + JZ0, zb + JZ1
        furo('F Fachada', x0, x1, zb, zb + FH, ox0, ox1, oz0, oz1, MF['reboco'])
        if k == 0 and i == 0:
            # o quarto: a janela é a dele (montada acima); por fora, só o revestimento do vão até o caixilho (sem ele
            # aparecia a parede do quarto, assada sem luz de fora: uma moldura preta)
            yv0, yv1 = YF, -E / 2 - 0.036
            for c, t in [(((ox0 + ox1) / 2, (yv0 + yv1) / 2, oz0 + 0.004), (ox1 - ox0, yv1 - yv0, 0.008)),
                         (((ox0 + ox1) / 2, (yv0 + yv1) / 2, oz1 - 0.004), (ox1 - ox0, yv1 - yv0, 0.008)),
                         ((ox0 + 0.004, (yv0 + yv1) / 2, (oz0 + oz1) / 2), (0.008, yv1 - yv0, oz1 - oz0)),
                         ((ox1 - 0.004, (yv0 + yv1) / 2, (oz0 + oz1) / 2), (0.008, yv1 - yv0, oz1 - oz0))]:
                caixa('F Vao', c, t, MF['reboco'])
            # (4 mm abaixo do peitoril de dentro, que ele encosta: no mesmo plano, os dois piscariam)
            caixa('F Peitoril', ((ox0 + ox1) / 2, YF - 0.01, oz0 - 0.016), (ox1 - ox0 + 0.1, 0.10, 0.025), MF['granito'], 0.003)
            continue
        janela_vizinha(ox0, ox1, oz0, oz1, porta=sala, acesa=ACESAS.get((i, k)))
        if sala:
            # varanda: laje em balanço, guarda-corpo de vidro com corrimão de alumínio
            vy0, vy1 = YF - 1.2, YF
            caixa('F Varanda laje', (cx, (vy0 + vy1) / 2, zb - 0.08), (BW - 0.3, vy1 - vy0, 0.16), MF['concreto'], 0.01)
            caixa('F Varanda piso', (cx, (vy0 + vy1) / 2, zb + 0.005), (BW - 0.34, vy1 - vy0 - 0.02, 0.01), MF['granito'])
            for c, t in [((cx, vy0 + 0.02, zb + 0.55), (BW - 0.34, 0.012, 1.0)),
                         ((cx - BW / 2 + 0.17, (vy0 + vy1) / 2, zb + 0.55), (0.012, vy1 - vy0, 1.0)),
                         ((cx + BW / 2 - 0.17, (vy0 + vy1) / 2, zb + 0.55), (0.012, vy1 - vy0, 1.0))]:
                caixa('F Vidro', c, t, MF['vidro'])
            for c, t in [((cx, vy0 + 0.02, zb + 1.07), (BW - 0.3, 0.05, 0.04)),
                         ((cx - BW / 2 + 0.17, (vy0 + vy1) / 2, zb + 1.07), (0.05, vy1 - vy0, 0.04)),
                         ((cx + BW / 2 - 0.17, (vy0 + vy1) / 2, zb + 1.07), (0.05, vy1 - vy0, 0.04))]:
                caixa('F Corrimao', c, t, MF['aluminio_escuro'], 0.008)
        elif rf.random() < 0.45:
            # o condensador do ar-condicionado num suporte, ao lado e abaixo da janela
            lado = rf.choice((-1, 1))
            ax, az = cx + lado * 1.15, zb + 0.55
            caixa('F Condensador', (ax, YF - 0.17, az), (0.78, 0.30, 0.55), MF['condensador'], 0.01)
            cilindro('F Grade', (ax - 0.1, YF - 0.325, az), 0.2, 0.01, MF['grade'], eixo='Y')
            for dx in (-0.3, 0.3):
                caixa('F Suporte', (ax + dx, YF - 0.2, az - 0.3), (0.03, 0.38, 0.03), MF['aluminio_escuro'])
    # a faixa de pastilha na altura da laje, saltada 2 cm da fachada
    caixa('F Faixa', (0, YF - 0.01, zb + FH - 0.13), (len(VAOS) * BW, 0.02, 0.36), MF['pastilha'])

# a cobertura: platibanda, manta, casa de máquinas com a caixa d'água e a luz de balizamento
LX0, LX1 = min(VAOS) * BW - BW / 2, max(VAOS) * BW + BW / 2
caixa('F Laje da cobertura', ((LX0 + LX1) / 2, FUNDO_PREDIO / 2 + YF, TOPO - 0.15), (LX1 - LX0, FUNDO_PREDIO, 0.3), MF['concreto'])
caixa('F Manta', ((LX0 + LX1) / 2, FUNDO_PREDIO / 2 + YF, TOPO + 0.01), (LX1 - LX0 - 0.3, FUNDO_PREDIO - 0.3, 0.02), MF['manta'])
caixa('F Platibanda', ((LX0 + LX1) / 2, YF + 0.075, TOPO + 0.55), (LX1 - LX0, 0.15, 1.1), MF['reboco'])
caixa('F Platibanda', ((LX0 + LX1) / 2, YF + FUNDO_PREDIO - 0.075, TOPO + 0.55), (LX1 - LX0, 0.15, 1.1), MF['reboco'])
for x in (LX0 + 0.075, LX1 - 0.075):
    caixa('F Platibanda', (x, YF + FUNDO_PREDIO / 2, TOPO + 0.55), (0.15, FUNDO_PREDIO, 1.1), MF['reboco'])
caixa('F Rufo', ((LX0 + LX1) / 2, YF + 0.075, TOPO + 1.115), (LX1 - LX0 + 0.04, 0.2, 0.03), MF['aluminio_escuro'])
# (fora do centro: no meio do quadro, por cima do telhado, é onde a cidade aparece)
CMX = -7.5
caixa('F Casa de maquinas', (CMX, YF + 8.0, TOPO + 1.4), (4.0, 3.6, 2.8), MF['reboco'])
caixa('F Caixa dagua', (CMX, YF + 8.0, TOPO + 3.45), (3.6, 3.0, 1.3), MF['concreto'], 0.02)
caixa('F Antena', (CMX + 1.6, YF + 7.0, TOPO + 5.1), (0.05, 0.05, 2.0), MF['aluminio_escuro'])
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.07, location=(CMX + 1.6, YF + 7.0, TOPO + 6.15))
lv = bpy.context.object
lv.name = 'F Luz vermelha'
lv.data.materials.append(liso('F Luz vermelha', (0.3, 0.0, 0.0), 0.5, emissao=(1.0, 0.05, 0.02), forca=4.0))

# ---------------------------------------------------------------- o resto do prédio, até o chão (2026-12-01)
# Guilherme: o prédio fica "no centro da cidade" e a câmera sobe vendo ele inteiro. Tudo 'G ...': os andares de baixo
# da frente (até o térreo, com a portaria e a garagem), as laterais e os fundos. Assado à parte (textura menor: é visto
# de mais longe). Montado direto em malha (sem o operador do Blender por peça: são milhares de peças).
ANDAR_CHAO = -8                              # o térreo: o quarto fica no 8º andar
CHAO = ANDAR_CHAO * FH                       # a cota da rua (z do Blender)
rg = random.Random(23)
_acum = {}

def bloco(nome, a, b, mat):
    """Caixa alinhada aos eixos de a=(x0,y0,z0) a b=(x1,y1,z1), acumulada numa malha por (nome, material)."""
    x0, x1 = sorted((a[0], b[0])); y0, y1 = sorted((a[1], b[1])); z0, z1 = sorted((a[2], b[2]))
    if x1 - x0 < 1e-5 or y1 - y0 < 1e-5 or z1 - z0 < 1e-5:
        return
    vs, fs = _acum.setdefault((nome, mat.name), (mat, [], []))[1:]
    i = len(vs)
    vs += [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
    fs += [(i, i + 3, i + 2, i + 1), (i + 4, i + 5, i + 6, i + 7), (i, i + 1, i + 5, i + 4),
           (i + 1, i + 2, i + 6, i + 5), (i + 2, i + 3, i + 7, i + 6), (i + 3, i, i + 4, i + 7)]

def malha(nome, vs, fs, mat):
    me = bpy.data.meshes.new(nome)
    me.from_pydata(vs, [], fs)
    me.update()
    o = bpy.data.objects.new(nome, me)
    cena.collection.objects.link(o)
    o.data.materials.append(mat)
    return o

def fechar_acumulados():
    for (nome, _), (mat, vs, fs) in _acum.items():
        malha(nome, vs, fs, mat)
    _acum.clear()

# materiais compartilhados das cortinas do resto (no site, a cor vem do material)
CORT_APAGADA = [liso('G Cortina', tuple(c * 0.25 for c in cor), 0.9) for cor in CORTINAS]
CORT_ACESA = [liso('G Cortina acesa', cor, 0.9, emissao=(0.55 + 0.25 * cor[0], 0.66 + 0.2 * cor[1], 1.0), forca=1.0)
              for cor in CORTINAS]
PORTARIA = liso('G Portaria', (0.2, 0.18, 0.15), 0.8, emissao=(1.0, 0.78, 0.52), forca=1.6)

class Face:
    """Uma fachada: o plano de fora em `p` no eixo `eixo` ('x' ou 'y'), normal para `s` (+1/-1); u corre ao longo
    dela (no outro eixo horizontal), z é a altura, w sai da parede (w > 0 = fora)."""
    def __init__(self, eixo, p, s):
        self.eixo, self.p, self.s = eixo, p, s
    def m(self, u, z, w):
        q = self.p + self.s * w
        return (u, q, z) if self.eixo == 'y' else (q, u, z)
    def caixa(self, nome, u0, u1, z0, z1, w0, w1, mat):
        bloco(nome, self.m(u0, z0, w0), self.m(u1, z1, w1), mat)
    def cortina(self, u0, u1, z0, z1, acesa):
        n, fase = 20, rg.uniform(0, 6)
        vs, fs = [], []
        for i in range(n + 1):
            u = u0 - 0.1 + (u1 - u0 + 0.2) * i / n
            w = -0.28 + 0.025 * math.sin(i * 1.7 + fase)
            vs += [self.m(u, z0 - 0.05, w), self.m(u, z1 + 0.05, w)]
        fs = [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)]
        mat = rg.choice(CORT_ACESA if acesa else CORT_APAGADA)
        malha('G Cortina acesa' if acesa else 'G Cortina', vs, fs, mat)

def furo_g(f, u0, u1, z0, z1, ou0, ou1, oz0, oz1, mat):
    for a, b, c, d in [(u0, u1, z0, oz0), (u0, u1, oz1, z1), (u0, ou0, oz0, oz1), (ou1, u1, oz0, oz1)]:
        f.caixa('G Fachada', a, b, c, d, -FE, 0.0, mat)

def janela_g(f, ou0, ou1, oz0, oz1, porta=False, acesa=None):
    """O mesmo caixilho de correr da frente, em malha: vão revestido, caixilho, peitoril, vidro e cortina."""
    P, fundo = 0.045, -(E + FE)
    f.caixa('G Fachada', ou0, ou1, oz0, oz0 + 0.01, fundo, 0.0, MF['reboco'])
    f.caixa('G Fachada', ou0, ou1, oz1 - 0.01, oz1, fundo, 0.0, MF['reboco'])
    f.caixa('G Fachada', ou0, ou0 + 0.01, oz0, oz1, fundo, 0.0, MF['reboco'])
    f.caixa('G Fachada', ou1 - 0.01, ou1, oz0, oz1, fundo, 0.0, MF['reboco'])
    wj0, wj1 = -0.135, -0.065
    for a, b, c, d in [(ou0, ou1, oz0, oz0 + P), (ou0, ou1, oz1 - P, oz1), (ou0, ou0 + P, oz0, oz1), (ou1 - P, ou1, oz0, oz1)]:
        f.caixa('G Caixilho', a, b, c, d, wj0, wj1, MF['aluminio'])
    meio = (ou0 + ou1) / 2
    f.caixa('G Caixilho', meio - 0.0175, meio + 0.0175, oz0 + P, oz1 - P, wj0 + 0.02, wj1 + 0.01, MF['aluminio'])
    if not porta:
        f.caixa('G Peitoril', ou0 - 0.05, ou1 + 0.05, oz0 - 0.028, oz0 - 0.003, -0.06, 0.06, MF['granito'])
    f.caixa('G Vidro', ou0 + P, ou1 - P, oz0 + P, oz1 - P, -0.102, -0.096, MF['vidro'])
    f.cortina(ou0, ou1, oz0, oz1, rg.random() < 0.15 if acesa is None else acesa)

def varanda_g(f, u0, u1, zb):
    f.caixa('G Varanda', u0 + 0.15, u1 - 0.15, zb - 0.16, zb, 0.0, 1.2, MF['concreto'])
    f.caixa('G Varanda piso', u0 + 0.17, u1 - 0.17, zb, zb + 0.01, 0.01, 1.19, MF['granito'])
    for a, b, w0, w1 in [(u0 + 0.17, u1 - 0.17, 1.17, 1.19), (u0 + 0.17, u0 + 0.19, 0.0, 1.19), (u1 - 0.19, u1 - 0.17, 0.0, 1.19)]:
        f.caixa('G Vidro', a, b, zb + 0.05, zb + 1.05, w0, w1, MF['vidro'])
    for a, b, w0, w1 in [(u0 + 0.15, u1 - 0.15, 1.155, 1.205), (u0 + 0.155, u0 + 0.205, 0.0, 1.2), (u1 - 0.205, u1 - 0.155, 0.0, 1.2)]:
        f.caixa('G Corrimao', a, b, zb + 1.05, zb + 1.09, w0, w1, MF['aluminio_escuro'])

def condensador_g(f, u, z):
    f.caixa('G Condensador', u - 0.39, u + 0.39, z - 0.275, z + 0.275, 0.02, 0.32, MF['condensador'])
    f.caixa('G Grade', u - 0.3, u + 0.1, z - 0.2, z + 0.2, 0.32, 0.33, MF['grade'])

FRENTE = Face('y', YF, -1)
# a frente, do térreo até o andar de baixo da parte detalhada (-3): o mesmo módulo, vão a vão
for k in range(ANDAR_CHAO, min(ANDARES)):
    zb = k * FH
    for i in VAOS:
        cx = i * BW
        u0, u1 = cx - BW / 2, cx + BW / 2
        if k == ANDAR_CHAO:
            # o térreo: portaria de vidro (acesa) no meio, garagem num canto, o resto parede de pastilha
            if i == 0:
                furo_g(FRENTE, u0, u1, zb, zb + FH, cx - 1.5, cx + 1.5, zb, zb + 2.6, MF['pastilha'])
                janela_g(FRENTE, cx - 1.5, cx + 1.5, zb, zb + 2.6, porta=True, acesa=False)
                bloco('G Portaria', FRENTE.m(cx - 1.4, zb + 0.01, -2.2), FRENTE.m(cx + 1.4, zb + 2.55, -2.25), PORTARIA)
            elif i == 2:
                furo_g(FRENTE, u0, u1, zb, zb + FH, cx - 1.4, cx + 1.4, zb, zb + 2.4, MF['pastilha'])
                FRENTE.caixa('G Portao', cx - 1.4, cx + 1.4, zb, zb + 2.4, -0.2, -0.15, MF['grade'])
            else:
                FRENTE.caixa('G Fachada', u0, u1, zb, zb + FH, -FE, 0.0, MF['pastilha'])
            continue
        sala = abs(i) == 1
        if sala:
            ou0, ou1, oz0, oz1 = cx - 1.2, cx + 1.2, zb + 0.0, zb + 2.2
        else:
            ou0, ou1, oz0, oz1 = cx + JX0, cx + JX1, zb + JZ0, zb + JZ1
        furo_g(FRENTE, u0, u1, zb, zb + FH, ou0, ou1, oz0, oz1, MF['reboco'])
        janela_g(FRENTE, ou0, ou1, oz0, oz1, porta=sala)
        if sala:
            varanda_g(FRENTE, u0, u1, zb)
        elif rg.random() < 0.45:
            condensador_g(FRENTE, cx + rg.choice((-1, 1)) * 1.15, zb + 0.55)
    FRENTE.caixa('G Faixa', LX0, LX1, zb + FH - 0.31, zb + FH + 0.05, 0.0, 0.02, MF['pastilha'])

# as laterais e os fundos, do térreo à cobertura: janelas menores (quartos, banheiros, área de serviço)
LADOS = [
    (Face('x', LX0, -1), YF + FE, YF + FUNDO_PREDIO - FE, [(2.2, 1.2, 1.2, 0.95), (6.5, 0.6, 0.5, 1.75), (10.4, 1.2, 1.2, 0.95)]),
    (Face('x', LX1, +1), YF + FE, YF + FUNDO_PREDIO - FE, [(2.2, 1.2, 1.2, 0.95), (6.5, 0.6, 0.5, 1.75), (10.4, 1.2, 1.2, 0.95)]),
    (Face('y', YF + FUNDO_PREDIO, +1), LX0, LX1,
     [(LX0 + 2.0 + j * (LX1 - LX0 - 4.0) / 6, *((1.2, 1.0, 1.1) if j % 2 == 0 else (0.6, 0.5, 1.75))) for j in range(7)]),
]
for f, a0, a1, janelas in LADOS:
    for k in range(ANDAR_CHAO, max(ANDARES) + 1):
        zb = k * FH
        ocupados = []
        if k > ANDAR_CHAO:
            for (uc, w, h, peit) in janelas:
                u = uc if f.eixo == 'y' else YF + uc   # nos fundos uc já é o x; nas laterais, a distância da frente
                ocupados.append((u - w / 2, u + w / 2, zb + peit, zb + peit + h))
        # a parede do andar, recortada pelas janelas (em faixas: entre janelas, acima e abaixo)
        ocupados.sort()
        cursor = a0
        for (o0, o1, oz0, oz1) in ocupados:
            f.caixa('G Fachada', cursor, o0, zb, zb + FH, -FE, 0.0, MF['reboco'])
            f.caixa('G Fachada', o0, o1, zb, oz0, -FE, 0.0, MF['reboco'])
            f.caixa('G Fachada', o0, o1, oz1, zb + FH, -FE, 0.0, MF['reboco'])
            janela_g(f, o0, o1, oz0, oz1)
            cursor = o1
        f.caixa('G Fachada', cursor, a1, zb, zb + FH, -FE, 0.0, MF['reboco'] if k > ANDAR_CHAO else MF['pastilha'])
        f.caixa('G Faixa', a0, a1, zb + FH - 0.31, zb + FH + 0.05, 0.0, 0.02, MF['pastilha'])
fechar_acumulados()

# ---- luz: a tela (emissiva) ilumina o quarto; uma luz de área do tamanho da tela ajuda o Cycles a achar a luz
#      (ela é invisível à câmera); e um pouco de luz fria de lua/cidade entra pela janela
bpy.ops.object.light_add(type='AREA', location=(TX, TY - 0.01, TZ + 0.004), rotation=(-math.pi / 2, 0, 0))   # emite para -y
la = bpy.context.object
la.name = 'Luz da tela'
la.data.shape = 'RECTANGLE'
la.data.size, la.data.size_y = TW, TH
la.data.color = (0.75, 0.82, 1.0)
la.data.energy = float(arg('--luz', 30))
# uma tela de LCD ilumina mais para a frente que para os lados: o feixe é estreito (a cama e o armário, de lado, ficam
# no escuro; a mesa, a parede atrás e quem está na frente recebem a luz)
la.data.spread = math.radians(float(arg('--feixe', 120)))
la.visible_camera = False
la.visible_glossy = False
bpy.ops.object.light_add(type='AREA', location=(0, -0.3, (JZ0 + JZ1) / 2), rotation=(math.pi / 2, 0, 0))   # emite para +y
lj = bpy.context.object
lj.name = 'Luz da janela'
lj.data.size, lj.data.size_y = JX1 - JX0, JZ1 - JZ0
lj.data.color = (0.45, 0.58, 1.0)
lj.data.energy = float(arg('--janela', 0))   # (2026-11-26: "deixando so a luz do monitor")
lj.visible_camera = False

# ---- a câmera de prévia: perto da janela, olhando a tela
# vistas: 'janela' (de perto da janela, o quarto inteiro) e 'perto' (a 80 cm da tela, onde o recuo começa)
vista = arg('--vista', 'janela')
if vista in ('fora', 'telhado', 'predio'):
    # de fora: o céu da noite e o brilho da cidade lá embaixo (o mesmo que assar_fachada.py usa)
    sys.path.insert(0, str(AQUI))
    import ceu_fora
    ceu_fora.aplicar(cena)
if vista == 'fora':
    bpy.ops.object.camera_add(location=(0.3, -5.5, 2.4))
    alvo = Vector((0.0, 0.0, 1.9))
elif vista == 'telhado':
    bpy.ops.object.camera_add(location=(0.0, -5.5, TOPO + 2.5))
    alvo = Vector((0.0, 10.0, TOPO - 0.4))
elif vista == 'predio':
    # o prédio inteiro, de longe e um pouco de lado (conferência do resto do prédio)
    bpy.ops.object.camera_add(location=(-38.0, -62.0, 22.0))
    alvo = Vector((0.0, 6.0, -6.0))
elif vista == 'perto':
    bpy.ops.object.camera_add(location=(TX - 0.12, TY - 0.85, TZ + 0.05))
    alvo = Vector((TX - 0.02, TY, TZ - 0.07))
else:
    bpy.ops.object.camera_add(location=(MX * 0.75, 0.45, 1.25))
    alvo = Vector((TX - 0.1, TY, TZ - 0.12))
cam = bpy.context.object
cam.name = 'Camera previa'
cam.rotation_euler = (alvo - cam.location).to_track_quat('-Z', 'Y').to_euler()
cam.data.lens = {'perto': 32, 'fora': 33, 'telhado': 33}.get(vista, 28)   # 33 mm ~ os 40° do site na vertical em 16:9
cena.camera = cam

bpy.ops.wm.save_as_mainfile(filepath=str(AQUI / 'quarto.blend'))
print('salvo', AQUI / 'quarto.blend')

previa = arg('--previa')
if previa:
    cena.render.resolution_x = int(arg('--largura', 1280))
    cena.render.resolution_y = int(arg('--altura', 720))
    cena.cycles.samples = int(arg('--amostras', 128))
    cena.cycles.use_denoising = True
    cena.cycles.device = 'CPU'
    cena.view_settings.view_transform = 'AgX'
    cena.view_settings.exposure = float(arg('--exposicao', 0.4))
    cena.view_settings.look = arg('--look', 'AgX - Punchy')   # contraste duro: o que a tela não toca some no escuro
    cena.render.filepath = str(pathlib.Path(previa).resolve())
    bpy.ops.render.render(write_still=True)
    print('previa', previa)
