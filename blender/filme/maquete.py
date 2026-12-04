"""A maquete do filme (2026-12-03): a forma do prédio, do quarto e dos vizinhos, simplificada, numa malha só.

Para que serve: o site mistura dois quadros vizinhos do filme quando o scroll para entre eles (src/abertura/filme.ts).
Olhando o quarto de fora, pela janela, a fachada fica perto e o quarto longe: nenhum plano alinha os dois, e o quarto
aparecia dobrado (o teclado e o mouse duas vezes) e a tela do monitor "solta" (Guilherme, 03/12). Com a maquete, o
site sabe a distância de cada pixel na câmera do meio e lê o ponto certo em cada um dos dois quadros.

Só a forma (sem cor, sem vidro, sem luz): o vidro fica de fora para o quarto atrás dele ter a distância dele. As peças
pesadas (plantas, edredom, cortinas) são simplificadas: a maquete só precisa acertar a distância por alguns cm.

Uso: "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b blender/filme/filme-leve.blend
       -P blender/filme/maquete.py
Saída: public/ativos/filme/maquete.glb (coordenadas do three, como o camera.json e o oclusores.glb).
"""
import pathlib

import bmesh
import bpy
from mathutils import Vector

AQUI = pathlib.Path(__file__).resolve().parent
SAIDA = AQUI.parents[1] / 'public' / 'ativos' / 'filme' / 'maquete.glb'
JANELA = Vector((96.0, 129.3, 24.5))   # a janela do quarto (no Blender; no three: 96, 24.5, -129.3)
RAIO = 40.0          # além disso a câmera anda pouco perto da distância, e o plano do par basta
MENOR = 0.08         # peças menores que isso (diagonal, m) ficam de fora: teclas, canetas (a distância delas é a da mesa)


def teto(o):
    """faces que uma peça pode ter, pelo tamanho dela: as caixas (fachada, batentes, 6-100 faces) ficam inteiras, que a
    beira delas tem que bater; as orgânicas (plantas, edredom, cortinas, cadeira: milhares) são simplificadas. Os
    vizinhos (a 15-40 m, onde 10 cm de relevo não mudam nada) e os andares de cima e de baixo (vistos de passagem, pela
    janela deles) ficam mais grosseiros."""
    n = 120 + 250 * Vector(o.dimensions).length
    z = (o.matrix_world @ Vector(sum((Vector(c) for c in o.bound_box), Vector()) / 8)).z
    if o.name.startswith('G '):
        return 1 << 30         # o prédio do quarto (fachada, caixilhos): inteiro
    if o.name.startswith('V'):
        n *= 0.04
    elif z > 25.95 or z < 23.1:
        n *= 0.12
    return int(max(40, n))
FORA = ('Vidro', 'N Cartao', 'N Nuvem', 'C Chao', 'Lua')


def entra(o):
    if o.type != 'MESH' or any(p in o.name for p in FORA):
        return False
    return not o.hide_render and o.visible_camera


# as faces contadas depois dos modificadores (subdivisão, chanfro): é o que a maquete recebe
bpy.context.scene.frame_set(100)
dg0 = bpy.context.evaluated_depsgraph_get()
for o in bpy.data.objects:
    if not entra(o):
        continue
    ev = o.evaluated_get(dg0)
    try:
        n = len(ev.to_mesh().polygons)
    finally:
        ev.to_mesh_clear()
    if n > teto(o):
        m = o.modifiers.new('maquete', 'DECIMATE')
        m.ratio = max(0.002, teto(o) / n)

bpy.context.scene.frame_set(100)
dg = bpy.context.evaluated_depsgraph_get()
todos = bmesh.new()
pecas = 0
pesos = []
for inst in dg.object_instances:
    ob = inst.object
    if not entra(ob.original):
        continue
    mw = inst.matrix_world.copy()
    centro = mw @ (sum((Vector(c) for c in ob.bound_box), Vector()) / 8)
    if (centro - JANELA).length > RAIO:
        continue
    cantos = [mw @ Vector(c) for c in ob.bound_box]
    diag = (Vector((max(p.x for p in cantos), max(p.y for p in cantos), max(p.z for p in cantos)))
            - Vector((min(p.x for p in cantos), min(p.y for p in cantos), min(p.z for p in cantos)))).length
    if diag < MENOR:
        continue
    me = ob.to_mesh()
    me.transform(mw)
    pesos.append((len(me.polygons), ob.name))
    todos.from_mesh(me)
    ob.to_mesh_clear()
    pecas += 1

bmesh.ops.triangulate(todos, faces=todos.faces[:])
malha = bpy.data.meshes.new('Maquete')
todos.to_mesh(malha)
todos.free()
obj = bpy.data.objects.new('Maquete', malha)
bpy.context.scene.collection.objects.link(obj)
bpy.ops.object.select_all(action='DESELECT')
obj.select_set(True)
bpy.context.view_layer.objects.active = obj
for n, nome in sorted(pesos, reverse=True)[:12]:
    print(f'MAQUETE pesada: {n:7d} {nome}', flush=True)
print(f'MAQUETE: {pecas} peças, {len(malha.polygons)} triângulos, {len(malha.vertices)} vértices', flush=True)
bpy.ops.export_scene.gltf(
    filepath=str(SAIDA), export_format='GLB', use_selection=True, export_apply=True, export_yup=True,
    export_texcoords=False, export_normals=False, export_materials='NONE', export_cameras=False,
    export_lights=False, export_animations=False,
    # comprimida (Draco, 16 bits por coordenada: ~1 mm no tamanho da maquete, que também tapa a tela do monitor);
    # o site abre com o DRACOLoader do three
    export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7,
    export_draco_position_quantization=16,
)
print(f'MAQUETE: {SAIDA} ({SAIDA.stat().st_size / 1e6:.2f} MB)', flush=True)
