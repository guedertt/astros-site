"""O ritmo do scroll do filme da abertura (2026-12-02), sem Blender (só contas).

Guilherme: "quando vai com o scroll p baixo ele demora muito pra subir pras nuvens, pode ser linear, scrolla sai do
quarto, sobe, cidade de cima, ja sobe com o scroll passa pelas nuvens e etc."

Para cada quadro: quanto a imagem muda até o próximo (o deslocamento da câmera dividido pela distância do que ela
olha, mais o giro do olhar e a troca de lente, tudo em radianos). A página (src/abertura/pagina.ts, montarPesos)
distribui o scroll por isso: cada pixel de scroll mexe a imagem mais ou menos o mesmo tanto, do quarto às nuvens.
A parada vendo a cidade de cima, onde a câmera quase não anda, fica com o mínimo que a página dá (um momento curto).

Uso: python blender/filme/ritmo.py   (grava "ritmo" em public/ativos/filme/<a|b>/camera.json, se existir)
O exportador (renderizar.py --exportar) também grava.
"""
import json
import math
import pathlib

import camera

PUBLICO = pathlib.Path(__file__).resolve().parents[2] / 'public' / 'ativos' / 'filme'


def _norma(v):
    return math.sqrt(sum(x * x for x in v))


def ritmo(ps):
    out = []
    for f in range(len(ps) - 1):
        (p0, a0, fov0), (p1, a1, fov1) = ps[f], ps[f + 1]
        d0 = [a0[i] - p0[i] for i in range(3)]
        d1 = [a1[i] - p1[i] for i in range(3)]
        dist = max(0.6, _norma(d0))
        n0, n1 = _norma(d0), _norma(d1)
        cosg = sum(x * y for x, y in zip(d0, d1)) / max(1e-9, n0 * n1)
        giro = math.acos(max(-1.0, min(1.0, cosg)))
        anda = _norma([p1[i] - p0[i] for i in range(3)]) / dist
        lente = abs(math.log(math.tan(math.radians(fov1) / 2) / math.tan(math.radians(fov0) / 2)))
        out.append(round(anda + giro + lente, 5))
    out.append(out[-1] if out else 0.0)
    return out


def gravar(variante):
    arq = PUBLICO / variante / 'camera.json'
    if not arq.exists():
        print('sem', arq)
        return
    dado = json.loads(arq.read_text(encoding='utf8'))
    ps, _ = camera.poses(variante)
    if len(ps) != dado['quadros']:
        raise SystemExit(f'{variante}: camera.json tem {dado["quadros"]} quadros e o caminho tem {len(ps)}')
    dado['ritmo'] = ritmo(ps)
    arq.write_text(json.dumps(dado, separators=(',', ':')), encoding='utf8')
    print('ritmo gravado', variante, len(dado['ritmo']), 'total', round(sum(dado['ritmo']), 2))


if __name__ == '__main__':
    for v in ('a', 'b'):
        gravar(v)
