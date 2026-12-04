"""A noite de fora do prédio (2026-12-01): um céu azul-noite fraco e o brilho quente da cidade lá embaixo.
Usado pela prévia de fora (montar.py --vista fora|telhado) e por assar_fachada.py. O quarto não usa: ele foi assado só
com a luz da tela."""
import bpy


def aplicar(cena, ceu=2.2, cidade=2.2):
    # (2,2: o site mostra com exposição +0,4; assim a fachada fica escura mas legível, como na prévia fora-02 a +1,5)
    f = cena.world.node_tree.nodes['Background']
    f.inputs['Color'].default_value = (0.030, 0.040, 0.075, 1)
    f.inputs['Strength'].default_value = ceu
    if 'F Brilho de baixo' not in bpy.data.objects:
        bpy.ops.mesh.primitive_plane_add(size=600, location=(0, 0, -70))
        o = bpy.context.object
        o.name = 'F Brilho de baixo'
        m = bpy.data.materials.new('F Brilho de baixo')
        m.use_nodes = True
        b = m.node_tree.nodes['Principled BSDF']
        b.inputs['Base Color'].default_value = (0, 0, 0, 1)
        b.inputs['Emission Color'].default_value = (0.55, 0.38, 0.22, 1)
        b.inputs['Emission Strength'].default_value = 0.35 * cidade
        o.data.materials.append(m)
        o.visible_camera = False
    # os planos de céu de antes (vistos de dentro, pela janela) ficam fora da conta de fora
    for nome in ('Ceu', 'Brilho da cidade'):
        if nome in bpy.data.objects:
            bpy.data.objects[nome].hide_render = True
