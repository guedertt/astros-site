"""Calcula a luz do prédio por fora numa textura e exporta para o site (2026-12-01; o quarto continua o de assar.py).

Abre blender/quarto/quarto.blend (gerado por montar.py), põe a noite de fora (ceu_fora.py: céu azul-noite e o brilho
da cidade lá embaixo), junta tudo o que é do prédio ('F ...') numa malha só ("Fachada"), abre um UV de luz e assa a
cor de cada ponto já iluminada (direta + rebatida + cor). As cortinas acesas e a tela do quarto iluminam a fachada
em volta das janelas. O quarto fica na cena só para fazer sombra e mandar a luz da tela pela janela.

Ficam de fora da junção (vão ao site à parte): os vidros, as cortinas (o site as desenha sem conta de luz: as acesas
brilham, as apagadas ficam escuras) e a luz vermelha (pisca no site).

Saída: public/ativos/quarto/fachada.glb, fachada-luz.webp (a frente perto do quarto), resto-luz.webp (o resto do
prédio, 2026-12-01) e fachada.json (os fatores, como em assar.py).
Uso: blender -b -P blender/quarto/assar_fachada.py -- [--res 4096] [--amostras 48]
"""
import json
import math
import pathlib
import subprocess
import sys
import time

import bpy
import numpy as np

AQUI = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI))
import ceu_fora  # noqa: E402

SAIDA = AQUI.parents[1] / 'public' / 'ativos' / 'quarto'
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(nome, padrao):
    return type(padrao)(argv[argv.index(nome) + 1]) if nome in argv else padrao
RES = arg('--res', 4096)
AMOSTRAS = arg('--amostras', 48)

bpy.ops.wm.open_mainfile(filepath=str(AQUI / 'quarto.blend'))
cena = bpy.context.scene
ceu_fora.aplicar(cena)
malhas = [o for o in cena.objects if o.type == 'MESH']
APARTE = ('F Vidro', 'F Cortina', 'F Luz vermelha', 'G Vidro', 'G Cortina', 'G Portaria')
aparte = [o for o in malhas if o.name.startswith(APARTE)]
cena.render.engine = 'CYCLES'
cena.cycles.device = 'CPU'
cena.cycles.samples = AMOSTRAS
cena.render.bake.margin = 8
# (2026-12-01) dois grupos, cada um com a sua textura: a frente perto do quarto (F, vista de perto) e o resto do prédio
# até o chão (G, visto de mais longe)
GRUPOS = [('F ', 'Fachada', RES, 'fachada-luz'), ('G ', 'Resto', max(1024, RES // 2), 'resto-luz')]
fatores, assados = {}, []
for prefixo, nome, res, arq in GRUPOS:
    juntar = [o for o in cena.objects if o.type == 'MESH' and o.name.startswith(prefixo) and o not in aparte and o.name != 'F Brilho de baixo']
    print(f'{nome}: {len(juntar)} objetos para juntar')
    bpy.ops.object.select_all(action='DESELECT')
    for o in juntar:
        o.select_set(True)
    bpy.context.view_layer.objects.active = juntar[0]
    bpy.ops.object.convert(target='MESH')
    bpy.ops.object.join()
    obj = bpy.context.view_layer.objects.active
    obj.name = nome
    me = obj.data
    print('faces', len(me.polygons))
    original = me.uv_layers.active.name if me.uv_layers.active else None
    uv = me.uv_layers.new(name='luz')
    me.uv_layers.active = uv
    if original:
        me.uv_layers[original].active_render = True
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.0015, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    img = bpy.data.images.new(arq, res, res, float_buffer=True)
    for slot in obj.material_slots:
        m = slot.material
        if m is None:
            continue
        n = m.node_tree.nodes.new('ShaderNodeTexImage')
        n.image = img
        for x in m.node_tree.nodes:
            x.select = False
        n.select = True
        m.node_tree.nodes.active = n
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    t0 = time.time()
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT', 'COLOR'}, target='IMAGE_TEXTURES', use_clear=True)
    print(f'{nome} assado em {time.time() - t0:.0f} s')
    # os materiais são compartilhados entre os grupos: o nó de destino sai antes do próximo grupo
    for slot in obj.material_slots:
        if slot.material:
            for x in [x for x in slot.material.node_tree.nodes if x.type == 'TEX_IMAGE' and x.image == img]:
                slot.material.node_tree.nodes.remove(x)
    px = np.array(img.pixels[:], dtype=np.float32).reshape(-1, 4)[:, :3]
    fator = float(max(np.percentile(px.max(axis=1), 99.7), 1e-4))
    print(nome, 'fator', fator)
    exr = AQUI / f'{arq}.exr'
    img.filepath_raw = str(exr)
    img.file_format = 'OPEN_EXR'
    img.save()
    subprocess.run([bpy.app.binary_path, '-b', '-P', str(AQUI / 'limpar.py'), '--', str(exr), str(SAIDA / f'{arq}.webp'), str(fator)], check=True)
    fatores[nome] = fator
    assados.append(obj)
(SAIDA / 'fachada.json').write_text(json.dumps({'fator': fatores['Fachada'], 'fatorResto': fatores['Resto'], 'res': RES, 'amostras': AMOSTRAS}, indent=2), encoding='utf8')

for obj in assados:
    me = obj.data
    for l in [l for l in me.uv_layers if l.name != 'luz']:
        me.uv_layers.remove(l)
    me.materials.clear()

bpy.ops.object.select_all(action='DESELECT')
for o in [*assados, *aparte]:
    o.select_set(True)
bpy.ops.export_scene.gltf(
    filepath=str(SAIDA / 'fachada.glb'), export_format='GLB', use_selection=True, export_apply=True, export_yup=True,
    export_texcoords=True, export_normals=False, export_materials='EXPORT', export_image_format='WEBP',
    export_cameras=False, export_lights=False,
)
print('exportado', SAIDA / 'fachada.glb')
