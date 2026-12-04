"""O prédio do quarto, realista, no lugar dele na cidade (2026-12-02).

- Materiais de verdade no lugar das cores chapadas (reboco texturizado com marcas de tempo, pastilha cerâmica, concreto,
  granito; o vidro continua vidro).
- Tudo o que blender/quarto/montar.py fez (o quarto e o prédio, em coordenadas do quarto) vai para as coordenadas da
  cidade do site: x para leste, y para o NORTE (= -z do site), z para cima. A janela do quarto fica em (96, 129,16) no
  8º andar (z = 23,2 m): o mesmo lugar do prédio em src/sites/centro.ts.
- Para a saída B (atravessando o teto): os quatro apartamentos de cima (o mesmo quarto, empilhado; um deles com o
  monitor ligado) no lugar das janelas genéricas da coluna do quarto.
"""
import math

import bpy
from mathutils import Vector

import base
from base import pbr, liso

ORIGEM = Vector((96.0, 129.16, 23.2))   # o (0,0,0) do quarto, na cidade
FH = 2.9


def materiais():
    rep = {
        'F Reboco': pbr('P Reboco', 'white_stucco', 0.45, matiz=(0.78, 0.71, 0.60), contraste=0.85, sujeira=0.22, normal=0.8),
        'F Pastilha': pbr('P Pastilha', 'rectangular_facade_tiles', 1.0, matiz=(0.42, 0.48, 0.60), rug_mult=0.6, normal=0.9),
        'F Concreto': pbr('P Concreto', 'concrete_wall_008', 0.5, matiz=(0.62, 0.62, 0.62), normal=0.7),
        'F Granito': pbr('P Granito', 'granite_tile', 2.0, matiz=(0.45, 0.45, 0.47), rug_mult=0.5, normal=0.4),
        'F Manta da cobertura': pbr('P Manta', 'asphalt_02', 0.6, matiz=(0.30, 0.30, 0.32), normal=0.6),
        'F Condensador': liso('P Condensador', (0.62, 0.62, 0.60), 0.45),
    }
    for velho, novo in rep.items():
        m = bpy.data.materials.get(velho)
        if m is None:
            continue
        for o in bpy.data.objects:
            if o.type == 'MESH':
                for s in o.material_slots:
                    if s.material == m:
                        s.material = novo
    return rep


def para_cidade():
    """Põe tudo o que está solto na cena (o quarto, o prédio, as luzes do quarto) sob um vazio na origem do quarto."""
    raiz = bpy.data.objects.new('Predio do quarto', None)
    bpy.context.scene.collection.objects.link(raiz)
    raiz.location = ORIGEM
    for o in list(bpy.context.scene.objects):
        if o is raiz or o.parent is not None or o.type == 'CAMERA':
            continue
        o.parent = raiz
    return raiz


def coluna_do_quarto(raiz, andares=(1, 2, 3, 4), ligado=2, imagem_ligada=None):
    """Os apartamentos de cima: tira as janelas genéricas da coluna do quarto (vão 0, andares 1..4) e põe cópias do
    quarto (linkadas: a mesma malha) empilhadas a cada 2,9 m. As luzes do quarto não vão (estão apagados), menos a da
    janela; no andar `ligado`, o monitor está aceso com outro site (alguém mais está no computador)."""
    # as peças da fachada que ocupam o vão do quarto nos andares de cima (janela genérica, cortina, vidro, peitoril)
    for o in list(bpy.data.objects):
        if not o.name.startswith('F ') or o.type != 'MESH' or o.parent is not raiz:
            continue
        if o.name.startswith(('F Fachada', 'F Faixa', 'F Laje', 'F Platibanda', 'F Rufo', 'F Casa', 'F Caixa', 'F Antena', 'F Luz', 'F Manta')):
            continue
        c = o.matrix_local.translation if o.data is None else None
        bb = [o.matrix_local @ Vector(v) for v in o.bound_box]
        cx = sum(p.x for p in bb) / 8
        cz = sum(p.z for p in bb) / 8
        cy = sum(p.y for p in bb) / 8
        if abs(cx) < 0.9 and cy < 0.6 and any(k * FH < cz < (k + 1) * FH for k in andares):
            bpy.data.objects.remove(o, do_unlink=True)
    pecas = [o for o in raiz.children if not o.name.startswith(('F ', 'G ', 'Fachada', 'Resto', 'Apartamento')) and o.type in ('MESH', 'EMPTY')]
    copias = []

    def copiar(o, pai):
        c = o.copy()   # linkada: mesma malha, mesmo material
        bpy.context.scene.collection.objects.link(c)
        c.parent = pai
        c.matrix_parent_inverse = o.matrix_parent_inverse.copy()
        copias.append(c)
        for filho in o.children:
            if filho.type in ('MESH', 'EMPTY'):
                copiar(filho, c)
        return c

    for k in andares:
        grupo = bpy.data.objects.new(f'Apartamento {k}', None)
        bpy.context.scene.collection.objects.link(grupo)
        grupo.parent = raiz
        grupo.location = (0, 0, k * FH)
        for o in pecas:
            copiar(o, grupo)
        if k == ligado and imagem_ligada:
            tela = next((c for c in copias if c.parent is grupo and c.name.startswith('Tela')), None)
            if tela is not None:
                tela.data = tela.data.copy()
                m = bpy.data.materials.new('P Tela vizinho')
                m.use_nodes = True
                t = m.node_tree
                for n in list(t.nodes):
                    t.nodes.remove(n)
                img = base.no(t, 'ShaderNodeTexImage', -300, 0)
                img.image = bpy.data.images.load(imagem_ligada, check_existing=True)
                e = base.no(t, 'ShaderNodeEmission', 0, 0)
                e.inputs['Strength'].default_value = 1.4
                t.links.new(img.outputs['Color'], e.inputs['Color'])
                out = base.no(t, 'ShaderNodeOutputMaterial', 250, 0)
                t.links.new(e.outputs[0], out.inputs['Surface'])
                tela.data.materials.clear()
                tela.data.materials.append(m)
        else:
            # a tela apagada: vidro preto
            tela = next((c for c in copias if c.parent is grupo and c.name.startswith('Tela')), None)
            if tela is not None:
                tela.data = tela.data.copy()
                tela.data.materials.clear()
                tela.data.materials.append(liso('P Tela apagada', (0.01, 0.01, 0.012), 0.08))
    return copias
