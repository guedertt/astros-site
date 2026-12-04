"""Tira o granulado da luz assada (public/ativos/quarto/quarto-luz.webp) com o filtro de ruído do Blender (OIDN).

Uso: blender -b -P blender/quarto/limpar.py -- ENTRADA SAIDA [FATOR]
FATOR: a imagem sai dividida por ele (o assar.py chama isto sozinho, com o EXR assado e o fator dele).
"""
import sys

import bpy

argv = sys.argv[sys.argv.index('--') + 1:]
entrada, saida = argv[0], argv[1]
import math
fator = float(argv[2]) if len(argv) > 2 else 1.0

cena = bpy.context.scene
img = bpy.data.images.load(entrada)
cena.render.resolution_x, cena.render.resolution_y = img.size
cena.render.resolution_percentage = 100
arvore = bpy.data.node_groups.new('Limpar', 'CompositorNodeTree')
cena.compositing_node_group = arvore
n_img = arvore.nodes.new('CompositorNodeImage')
n_img.image = img
n_den = arvore.nodes.new('CompositorNodeDenoise')
n_out = arvore.nodes.new('NodeGroupOutput')
arvore.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
arvore.links.new(n_img.outputs['Image'], n_den.inputs['Image'])
arvore.links.new(n_den.outputs['Image'], n_out.inputs[0])
cena.render.use_compositing = True
cena.render.use_sequencer = False
# sem câmera e sem camada de render: o render só passa pelo compositor
for vl in cena.view_layers:
    vl.use = True
cena.view_settings.view_transform = 'Standard'
cena.view_settings.look = 'None'
cena.view_settings.exposure = -math.log2(fator)
cena.render.image_settings.quality = 92
cena.render.image_settings.color_mode = 'RGB'
cena.render.image_settings.file_format = 'OPEN_EXR' if saida.endswith('.exr') else 'WEBP'
cena.render.filepath = saida
bpy.ops.render.render(write_still=True)
print('limpo', saida)
