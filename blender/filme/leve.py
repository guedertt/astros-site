"""Gera blender/filme/filme-leve.blend: o filme.blend sem a cidade do Blender (2026-12-03).

Desde 2026-12-02 a cidade do filme é a do site (as "placas", scripts/filme/placas.mjs); o Blender só faz o quarto, o
prédio e os vizinhos. A cidade dele (~108 mil cópias de casas, árvores, carros, 1.884 postes) não aparece mais, mas
era montada ao abrir o arquivo e o PC ficava sem memória (o Claude Code parou o render duas vezes). Esta cópia leva só
o chão ('C Chao', que ilumina os prédios por baixo). O filme.blend original não muda.

Uso: blender -b blender/filme/filme.blend -P blender/filme/leve.py
Depois: renderizar.py com o filme-leve.blend no lugar do filme.blend (modo --placas ou --leve).
"""
import pathlib

import bpy

AQUI = pathlib.Path(__file__).resolve().parent
cid = bpy.data.collections.get('Cidade')
tirados = 0
for o in [x for x in (list(cid.all_objects) if cid else []) if x is not None]:
    if o.name == 'C Chao' or o.type not in ('MESH', 'LIGHT'):
        continue
    bpy.data.objects.remove(o, do_unlink=True)
    tirados += 1
# os modelos que só as cópias usavam (casas, poste, árvore, carro) também saem
mod = bpy.data.collections.get('Modelos da cidade')
for o in [x for x in (list(mod.all_objects) if mod else []) if x is not None]:
    bpy.data.objects.remove(o, do_unlink=True)
    tirados += 1
bpy.data.orphans_purge(do_local_ids=True, do_linked_ids=True, do_recursive=True)
# (2026-12-03, noite) os consertos do quarto (caneca com boca, mouse com botões e rodinha, livros nas tábuas) entram
# aqui: o filme-leve.blend, de onde sai o render, nasce sempre consertado (o filme.blend, enorme, não é aberto para
# isso; consertos_quarto.py não roda duas vezes no mesmo arquivo)
import runpy  # noqa: E402
runpy.run_path(str(AQUI / 'consertos_quarto.py'))
destino = AQUI / 'filme-leve.blend'
bpy.ops.wm.save_as_mainfile(filepath=str(destino), copy=True, compress=False)
print(f'LEVE: {tirados} objetos fora; salvo em {destino}', flush=True)
