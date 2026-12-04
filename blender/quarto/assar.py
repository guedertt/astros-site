"""Calcula a luz do quarto numa textura ("assar") e exporta o quarto para o site (abertura nova, 2026-11-26).

Abre blender/quarto/quarto.blend (gerado por montar.py), junta tudo o que não se mexe numa malha só ("Quarto"), abre
um mapa de UV próprio ("luz") e pinta nele a cor de cada ponto já iluminada pela tela (luz direta e rebatida, no
Cycles). No site a malha é desenhada com essa textura e nenhuma conta de luz: roda leve em qualquer placa.

Fica de fora da junção: a tela (no site ela mostra o túnel ao vivo), os vidros da janela (transparentes), o céu de
fora, e a planta (as folhas são recortadas pela transparência da textura; vai à parte, com a textura original).

Saída: public/ativos/quarto/quarto.glb (malhas) e public/ativos/quarto/quarto-luz.webp (a luz assada). A textura é
gravada dividida por um fator (para caber em 8 bits sem estourar perto da tela); o fator vai para quarto.json e o
site multiplica de volta.

Uso: blender -b -P blender/quarto/assar.py -- [--res 4096] [--amostras 64]
"""
import json
import math
import pathlib
import sys
import time

import bpy
import numpy as np

AQUI = pathlib.Path(__file__).resolve().parent
SAIDA = AQUI.parents[1] / 'public' / 'ativos' / 'quarto'
SAIDA.mkdir(parents=True, exist_ok=True)
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(nome, padrao):
    return type(padrao)(argv[argv.index(nome) + 1]) if nome in argv else padrao
RES = arg('--res', 4096)
AMOSTRAS = arg('--amostras', 64)

bpy.ops.wm.open_mainfile(filepath=str(AQUI / 'quarto.blend'))
cena = bpy.context.scene
FORA = {'Ceu', 'Brilho da cidade', 'Tela', 'Vidro esq', 'Vidro dir'}
malhas = [o for o in cena.objects if o.type == 'MESH']
planta = [o for o in malhas if o.name.startswith('calathea')]
# (o prédio, 'F ...', é assado à parte: assar_fachada.py)
juntar = [o for o in malhas if o.name not in FORA and o not in planta and not o.name.startswith('F ')]
print(f'{len(juntar)} objetos para juntar')

# ---- junta tudo numa malha só (aplicando chanfros, espessuras etc.)
bpy.ops.object.select_all(action='DESELECT')
for o in juntar:
    o.select_set(True)
base = bpy.data.objects['Piso']
bpy.context.view_layer.objects.active = base
bpy.ops.object.convert(target='MESH')
bpy.ops.object.join()
quarto = bpy.context.view_layer.objects.active
quarto.name = 'Quarto'
me = quarto.data
print('faces', len(me.polygons))

# ---- o mapa de UV da luz (o original fica como o de render, que as texturas dos modelos usam)
original = me.uv_layers.active.name if me.uv_layers.active else None
uv = me.uv_layers.new(name='luz')
me.uv_layers.active = uv
if original:
    me.uv_layers[original].active_render = True
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.0015, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
bpy.ops.object.mode_set(mode='OBJECT')

# ---- assar: cada material ganha o nó da imagem de destino (ativo)
img = bpy.data.images.new('quarto_luz', RES, RES, float_buffer=True)
for slot in quarto.material_slots:
    m = slot.material
    if m is None:
        continue
    n = m.node_tree.nodes.new('ShaderNodeTexImage')
    n.image = img
    for x in m.node_tree.nodes:
        x.select = False
    n.select = True
    m.node_tree.nodes.active = n
cena.render.engine = 'CYCLES'
cena.cycles.device = 'CPU'
cena.cycles.samples = AMOSTRAS
cena.render.bake.margin = 8
t0 = time.time()
bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT', 'COLOR'}, target='IMAGE_TEXTURES', use_clear=True)
print(f'assado em {time.time() - t0:.0f} s')

# ---- grava em 8 bits: divide por um fator que põe quase tudo abaixo de 1 (o que passa disso é só o brilho junto da tela)
px = np.array(img.pixels[:], dtype=np.float32).reshape(-1, 4)[:, :3]
fator = float(max(np.percentile(px.max(axis=1), 99.7), 1e-4))
print('fator', fator)
# a luz sai em float (EXR), passa pelo filtro de ruído (limpar.py, outro processo do Blender) e só então vira webp
exr = AQUI / 'quarto-luz.exr'
img.filepath_raw = str(exr)
img.file_format = 'OPEN_EXR'
img.save()
import subprocess
subprocess.run([bpy.app.binary_path, '-b', '-P', str(AQUI / 'limpar.py'), '--', str(exr), str(SAIDA / 'quarto-luz.webp'), str(fator)], check=True)
(SAIDA / 'quarto.json').write_text(json.dumps({'fator': fator, 'res': RES, 'amostras': AMOSTRAS}, indent=2), encoding='utf8')

# ---- só o mapa da luz fica, e sem material (o site põe o dele)
for l in [l for l in me.uv_layers if l.name != 'luz']:
    me.uv_layers.remove(l)
me.materials.clear()

# ---- a planta sai da hierarquia (o exportador grava a posição no mundo)
bpy.ops.object.select_all(action='DESELECT')
for o in planta:
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')

# ---- exporta: o quarto, a tela, os vidros e a planta
bpy.ops.object.select_all(action='DESELECT')
for o in [quarto, *planta, *(bpy.data.objects[n] for n in ('Tela', 'Vidro esq', 'Vidro dir'))]:
    o.select_set(True)
bpy.ops.export_scene.gltf(
    filepath=str(SAIDA / 'quarto.glb'), export_format='GLB', use_selection=True, export_apply=True, export_yup=True,
    export_texcoords=True, export_normals=False, export_materials='EXPORT', export_image_format='WEBP',
    export_cameras=False, export_lights=False,
)
print('exportado', SAIDA / 'quarto.glb')
