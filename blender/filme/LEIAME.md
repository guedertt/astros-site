# O filme pré-renderizado da abertura (estado em 2026-12-02, ~01:40, parado por limite de uso)

Pedido do Guilherme (VEREDITOS, 2026-12-02): do monitor até as nuvens, tudo pré-renderizado no Blender (realismo de
maquete eletrônica), tocado quadro a quadro pelo scroll, indo e voltando; o monitor com o túnel ao vivo por cima.
Escolhas dele: pré-renderizar no Blender; luz = monitor + abajur fraco + cidade; quarto comum com o realismo da
referência. Divisão de trabalho: a sessão do site cuida de src/ (player, túnel, Terra); este lado (blender/filme,
scripts/filme) entrega os quadros e os dados do contrato (abaixo).

## O que está pronto

- `scripts/filme/baixar.py`: baixou do Poly Haven (CC0) tudo o que a cena usa (rodou sem falha; os arquivos ficam em
  blender/quarto/polyhaven/, ignorado no git). Créditos: falta acrescentar no CREDITOS (ver "O que falta").
- `base.py`: materiais com as texturas do Poly Haven (projeção de caixa, em metros), caixas rápidas em malha
  (`Acumulador`), importar modelos, instâncias por Geometry Nodes com atributos por cópia (cor, luz acesa).
- `quarto_real.py`: o quarto realista sobre o de blender/quarto/montar.py: piso de madeira com verniz, parede pintada,
  teto, cama nova (estrutura de madeira, cabeceira estofada em gomos, colchão, travesseiros e edredom simulados como
  tecido), cadeira do Poly Haven, abajur com cúpula de linho na ponta esquerda da mesa (a luz quente fraca, 4 W,
  2600 K; não cabe criado-mudo), cortinas de linho, trilho, ar-condicionado sobre a janela, luminária de teto, quadro,
  planta, despertador; a folha da direita da janela corrida (por ali o caminho A sai); a tela com a imagem do túnel
  (`tela-tunel.png`) dando a cor da luz; a luz da janela (a cidade) ligada, 9 W.
- `predio_real.py`: materiais de verdade no prédio (reboco texturizado com manchas, pastilha, concreto, granito, manta);
  tudo vai para as coordenadas da cidade do site (a janela do quarto em x 96, y 129,16, 8º andar, z 23,2); os 4
  apartamentos de cima (o mesmo quarto empilhado, para o caminho B; no 2º acima, o monitor ligado com outro site).
- `vizinhos.py`: os 17 vizinhos de src/sites/centro.ts, com o módulo do prédio do quarto (janelas com cortina, 15%
  acesas, faixa de pastilha, varandas, térreo com portaria acesa e garagem, cobertura com casa de máquinas, caixa
  d'água, antena com luz vermelha), 6 cores de reboco e 4 de pastilha.
- `cidade.py`: o traçado do site (ruas a cada 40 m, avenidas a cada 192 m, lotes de 12 m). Perto (620 m do miolo):
  8 modelos de casa (duas águas, quatro águas, sobrado, laje com caixa d'água azul, laje de 2 andares, predinho,
  casa larga, loja), com cor e janela acesa por cópia; 1.884 postes do Poly Haven com luz de verdade (sódio ou LED por
  trecho de rua); árvores (jacarandá); carros parados; o ginásio do outro lado da rua e o campo iluminado. Longe (até
  ~2,6 km para os lados e 4 km para o norte): ~108 mil casas simples, 49 mil pontos de luz e a luz dos postes pintada
  no chão (sem conta de luz).
- `ceu.py`: céu de noite de cidade, névoa de distância (passe mist + composição), três camadas de nuvem a 1,75-2,24 km
  e o cartão de nuvem preso na câmera (o branco do fim).
- `camera.py` (só contas, sem Blender; `python camera.py` imprime os marcos): os dois caminhos, conferidos quadro a
  quadro (velocidade sem salto, olhar sem tranco; o olhar só desce, nos dois):
  - comum aos dois: quadros 0..36 automáticos (da tela cheia, 0,4615 m, saindo a ~0,35 m/s, até o monitor
    centralizado a 0,68 m, parando);
  - A (sai pela janela): 334 quadros; J (o encontro) = 144; parada (a cidade de cima, deriva lenta: sobe ~10%, gira
    6°) = 205..272; nuvem (branco) a partir de 319;
  - B (atravessa o teto e os 4 andares de cima, sai pela cobertura): 342 quadros; J = 152; parada = 213..280;
    nuvem = 327;
  - de J em diante os dois são o mesmo quadro (rendido uma vez): coordenadas esféricas em volta do prédio e depois do
    miolo, ln(distância) com taxa suave (saída 28 m/s em J, rápido até a cidade de cima, parada, subida exponencial
    até as nuvens), olhar indo de 48,5° a 78° para baixo; lente de 40° (46° de cima).
- `montar_filme.py`: monta tudo e salva `filme.blend` (~30-45 s; ~200 MB, ignorado no git). Rodou e salvou às 01:38.
- `renderizar.py`: prévias, os quatro trabalhos de render (pulam o que já existe) e a exportação do contrato.
- `.gitignore`: blender/filme/quadros/ e blender/filme/*.blend.

## O que estava rodando quando parou

- Prévias de conferência (960x540, 24 amostras): A quadros 0, 36, 72, 88, 110, 144, 205, 250, 300, 322 e B 62, 76, 96,
  118, 130. Gravam em `blender/filme/previas/<a|b>_NNNN.png` (log em `blender/filme/previas.log`). São 15 quadros;
  devem terminar em ~10-20 min. Ninguém olhou ainda: a próxima sessão começa olhando essas prévias.

## O que falta (em ordem)

1. **Olhar as prévias** e corrigir o que estiver feio: exposição (AgX, look Medium High Contrast, exposição 0,55 em
   montar_filme.py), o tecido do edredom/travesseiros (a simulação rodou rápido demais: conferir se caiu), a escala
   dos postes (o modelo é reescalado para 8 m), a cidade de cima, a cor da nuvem (`COR_NUVEM` em ceu.py).
   A composição (névoa + brilho) foi reescrita para o Blender 5.3 (grupo de nós da cena) e ainda não foi vista.
2. **Exportar o contrato** (curto, ~1 min):
   `"C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b blender/filme/filme.blend -P blender/filme/renderizar.py -- --exportar`
   grava `public/ativos/filme/<a|b>/camera.json` (fps 24, quadros, auto, parada, nuvem, j, cam por quadro em three.js
   [px,py,pz,qx,qy,qz,qw,fovVertical], corNuvem sRGB), `public/ativos/filme/tela.json` (os 4 cantos do monitor, ordem
   esq-baixo, dir-baixo, dir-cima, esq-cima) e `public/ativos/filme/oclusores.glb` (o que pode tapar a tela, sem
   material). A corNuvem só sai certa depois do render final do trabalho comum (enquanto isso, [92, 86, 90]).
3. **Rascunho** (640x360, 8 amostras) dos quatro trabalhos, para a sessão do site montar o player:
   `blender -b blender/filme/filme.blend -P blender/filme/renderizar.py -- --trabalho auto --rascunho` e o mesmo com
   `a`, `b`, `comum`. Saída: `blender/filme/quadros/rascunho/<trabalho>/png/NNNN.png`.
4. **Render final** (1920x1080, 64 amostras com guia de caminhos e OIDN, desfoque de movimento 0,5): os mesmos quatro
   trabalhos sem `--rascunho` (saída `blender/filme/quadros/final/...`). São 37 + 108 + 116 + 189 = 450 quadros. Na
   medida de hoje (uma cena externa simples: 49,5 s por quadro a 1080p com 64 amostras), a cena inteira deve levar de
   1 a 2 min por quadro nesta CPU (i7-1255U): ~8 a 15 h. Rodar em segundo plano, um trabalho por vez (cada processo
   usa todos os núcleos); a ordem sugerida é auto, a, comum (o caminho A inteiro) e por último b. `--de N --ate M`
   para dividir.
5. **Montar as sequências e converter**: para cada caminho v, a pasta `blender/filme/quadros/<v>/<forte|fraco>/`
   com os quadros 0..N-1 de: auto (0..36), o trabalho v (37..J) e o comum (J+1 em diante: o comum é numerado a partir
   de 0 = J+1; somar J+1 do caminho). WebP qualidade ~75: forte 1920x1080, fraco 1280x720 (ffmpeg está instalado:
   `C:/Users/gu3de/AppData/Local/Microsoft/WinGet/Packages/Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe/ffmpeg-9.1-full_build/bin/ffmpeg.exe`;
   ex.: `ffmpeg -i png/%04d.png -c:v libwebp -quality 75 forte/%04d.webp`, e com `-vf scale=1280:720:flags=lanczos`
   para o fraco). Meta: o forte de cada caminho com até ~25 MB. A sessão do site faz o vídeo a partir daí
   (scripts/abertura/filme-video.mjs). Este passo ainda não tem script.
6. Créditos do Poly Haven usados (CC0, mas o projeto registra): wood_floor, painted_plaster_wall, white_plaster_02,
   fine_grained_wood, lacquered_cherry_wood, wool_boucle, rough_linen, poly_wool_herringbone, white_stucco,
   rectangular_facade_tiles, concrete_wall_008, granite_tile, asphalt_02, concrete_pavement, clay_roof_tiles;
   modelos modern_arm_chair_01, modern_ceiling_lamp_01, hanging_picture_frame_02, potted_plant_02, alarm_clock_01,
   street_lamp_01, jacaranda_tree (side_table_01, throw_pillows_01, exterior_aircon_unit, island_tree_02 e shrub_02
   foram baixados mas não estão na cena). Acrescentar em blender/quarto/CREDITOS.md.

## Não testado

Nenhum quadro do filme novo foi visto ainda (as prévias estavam rodando). O tempo real de render da cena inteira não
foi medido. O contrato (camera.json, tela.json, oclusores.glb) não foi exportado nem conferido contra o player.

## 2026-12-02, depois das 03:20 (a sessão principal assumiu o Blender)

- O custo real: ~40-55 s por quadro mesmo a 640x360 com 16 amostras. Medido trocando uma coisa por vez: as ~1.900
  luzes de poste de verdade eram o peso (raios de sombra para todas em cada amostra); as árvores e as nuvens não.
- `renderizar.py` ganhou: `--rapido` (sem guia de caminhos, 4 rebotes, sem cáusticas, amostragem adaptativa 0,05, a
  árvore leve e opaca no lugar do jacarandá), `--semruas` (luzes da rua desligadas; as poças de luz dos postes
  pintadas no chão também perto do prédio, menores e mais fracas), `--saida NOME` (outra pasta de quadros),
  `--testar` (aplica os ajustes sem renderizar), a cena mantida entre quadros (persistent data) e `luzes_de_cima()`
  (os apartamentos de cima com luz: cidade pela janela, monitor no 1º e no 2º, abajur no 3º; o B saía preto).
- Resultado: ~10 s por quadro a 640x360/16 e ~55 s a 1280x720/24. Render da noite (log: render-noite.log):
  `--trabalho auto|a|comum --res 1280x720 --amostras 24 --rapido --semruas`, depois o b.
- O vídeo sai direto dos PNG: `node scripts/abertura/filme-video.mjs a` (a sessão do site; não precisa do passo 5 de
  WebP acima).
- Oclusores simplificados: só o andar do quarto e a laje de cima, peças maiores que 12 cm, malhas reduzidas
  (157 peças, 1 MB).
