# Abertura: a lista da noite de 2026-12-02 (e do dia 03)

Pedido do Guilherme (palavras dele no fim do `VEREDITOS.md`, "instruções para a noite e o dia seguinte"): separar em
renderização e ajustes, fazer tudo sozinho, voltar depois que os tokens resetarem, entregar pronto, otimizar o máximo
mantendo a qualidade. Ele passa de vez em quando para perguntar o que falta: a resposta está aqui.

Estado: `[ ]` a fazer · `[~]` andando · `[x]` feito (com a prova) · `[!]` travado (com o motivo).

## Renderização

- [x] R1. Parar o B (ele escolheu a saída pela janela). Os quadros do B ficam no disco, sem uso.
- [x] R2. A subida sem girar ("ele nao precisa girar, é pra ele ir subindo mesmo"): o caminho da câmera de J em diante
      (blender/filme/camera.py, comum) sobe sem rumo nem inclinação mudando; exportar camera.json e o ritmo de novo.
- [x] R3. A cidade do filme = a cidade do site (referências: cidade-2026-11-25/8-subindo-t29.5.png de cima e
      6-menos-brilho-mais-detalhe-t25.png perto do chão). Feito por "placas": o site desenha a cidade da câmera de
      cada quadro (scripts/filme/placas.mjs, ?placas em src/sites/iniciar.ts) e o Blender faz só o quarto, o prédio e
      os vizinhos por cima (renderizar.py --placas). Qualidade melhor que o site: placa em 2x e reduzida.
- [x] R4. Os prédios do Blender com a mesma luz da cidade do site (lua e ambiente azul): no teste estavam pretos
      demais contra a cidade.
- [x] R5. Render 1080p do A (89-144) e do comum (145-fim) no modo placas; o quarto (0-88) já saiu em 1080p.
      Terminou às 03:41 (a 89-144: 55 quadros em 83 min; comum: 134 em 65 min); 469 PNGs conferidos inteiros.
- [x] R6. Vídeo: compor cada quadro do Blender sobre a placa dele (scripts/abertura/filme-video.mjs), forte 1080p e
      fraco 960x540; conferir no navegador do começo ao fim.

## Ajustes

- [x] A1. A entrada "bugada por ~2 ms": o site falso encolhido no canto e as frases da Terra sobre fundo preto no
      primeiro instante. Nada aparece antes de estar no lugar.
- [x] A2. Tela de carregamento: uma estrela realista (sem raios nem coroa decorativos, regra do projeto), "carregando"
      com uma barrinha; pronta, a pessoa clica e ela explode e enche a tela, mostrando o site falso. Usar o tempo dela
      para baixar e preparar o pesado (menos travada depois).
- [x] A3. O espaço com profundidade (a Terra com a Via Láctea parecia "print de site genérico de universo",
      "estatico e falso"): camadas de estrelas e poeira a distâncias diferentes, que se movem com o mouse e com a
      subida (paralaxe), sem mudar o desenho do planeta.
- [x] A4. Tirar a saída B do botão (fica só a janela).
- [x] A5. Otimizar: medir em build de produção com a CPU livre (depois do render) e atacar o que travar.

## Notas do andamento

- R2 (22:45): camera.py, trecho comum: a inclinação chega a 68° na vista de cima e fica; rumo fixo; a parada virou uma
  desaceleração de 0,8 s. O filme passou de 334 para 279 quadros (J = 144, nuvem em 264). camera.json exportado com
  o ritmo (o B foi apagado de public/ativos/filme/b: sem vídeo, não carrega).
- R3: placas prontas (a 89-144: 56; comum: 134), em 2x reduzidas (3840 -> 1920), ~1 s por quadro. A primeira passada
  perdeu 40 quadros (178-218, falha passageira do Chrome sem janela); a segunda pegou todos.
- R4: lua (sol frio, 0,45) e ambiente x6 só no modo --placas; conferido em composição dos quadros 160 e 210.
- A1+A2: tela de carregamento com estrela (scripts/abertura/estrela.py), barra pelo que chega (fontes, site falso,
  túnel, vídeo aos pedaços), "Clique na estrela."; clique: explosão em CSS e o branco vira o site falso. As frases da
  Terra só com a Terra viva; o site falso só depois de escalado. Conferido em prints
  (scripts/abertura/testar-carregando.mjs): pronta em ~5 s no dev.

- A2 (23:15): no celular (390x844) a tela também fica certa; a beira da estrela tinha um contorno escuro (o disco
  terminava antes do brilho começar): o disco agora enche o círculo e a beira transborda luz.
- A3 (23:05): a câmera da Terra desloca com o mouse (até ~40 km; o planeta anda contra as estrelas) e as estrelas
  andam em "andares" (as de perto até ~2,5% da tela a mais); um balanço lento com o mouse parado. Conferido no fim da
  abertura (mouse na esquerda e na direita): a Via Láctea anda menos que as estrelas da frente.
- Build de produção: passa (23:06).
- Fila: o quarto (a até 88) termina ~02h45; o modo placas (a 89-144 e comum) ~06h30; o vídeo sai sozinho no fim
  (blender/filme/video-1080.log). Depois: testar tudo e medir (A5).

- 23:50: o Claude Code PAROU os três trabalhos em segundo plano (o render do quarto, a fila do modo placas e o vídeo)
  porque o PC ficou quase sem memória (o Blender em 1080p com a cidade inteira carregada, ~108 mil cópias). A regra é
  não religar sem o Guilherme pedir. Parou no quadro a 65 (37-65 prontos). Para não estourar de novo, o modo placas
  agora tira a cidade do Blender do render (fica só o chão que ilumina os prédios): o quadro 160 caiu de 51 s para 12
  s, e os prédios saem iguais (comparado lado a lado). Falta religar: o quarto 66-88 (~45 min) e o modo placas
  (a 89-144 e comum, ~2 h).
- A5 (00:00), build de produção, CPU livre, ?medir: paradas longas só embaixo da tela de carregamento (93, 188, 162 e
  289 ms, até 1,4 s) e o primeiro desenho da Terra (199 ms, num momento parado); nenhuma no túnel, na saída do
  monitor nem no scroll; trecho automático com 0 quadros atrasados em 50. A tela de carregamento fica pronta em 2,1 s.

- 03/12 (madrugada): religado com o ok dele ("não precisa pedir pra voltar caso algo assim aconteça novamente").
  O quarto 66-88 no modo leve (cidade fora do render; o quadro 65 refeito assim bate com o original: PSNR 41,8 dB),
  depois a 89-144 e o comum no modo placas, e o vídeo sai sozinho no fim. Sem testes pesados em paralelo.

- 01:06: a 2a parada por memória, no começo do modo placas (o quarto 37-88 já tinha terminado, 01:04). Causas e
  correções: (1) a cidade do Blender era montada ao abrir o arquivo mesmo escondida: agora os trabalhos que faltam
  abrem blender/filme/filme-leve.blend (gerado por blender/filme/leve.py: sem a cidade nem os modelos dela, 96 MB
  contra 210 MB; o filme.blend original não muda); (2) texturas em no máximo 2K no modo placas (pico de 6,2 para
  5,5 GB; a imagem igual, PSNR 59,6 dB); (3) a fila espera o Blender anterior fechar antes do próximo. Religado
  ~01:20 (autorizado).

## Entrega

- [x] E1. HANDOFF, PENDENCIAS e um resumo curto para ele (o que mudou, como ver, o que não foi testado).

- 03:41-03:50 (madrugada do dia 03): render pronto. Três defeitos achados ao conferir o vídeo, e consertados:
  (1) o quadro a 89 estava cortado (a 2a parada por memória o deixou pela metade, e a volta o pulou por já existir):
  refeito; renderizar.py só conta um quadro como feito se o PNG terminar no bloco IEND (quadro_inteiro), e
  filme-video.mjs trata PNG cortado como quadro que falta (e avisa). (2) No vídeo, os quadros 87 e 88 saíam pretos e
  o 89 só com a cidade: o formato mudava no meio da sequência (o quarto em RGB, os quadros com fundo transparente em
  RGBA; o preto em RGB e as placas em RGBA), e o ffmpeg remonta os filtros e perde o que estava na fila.
  filme-video.mjs passa todos para RGBA do mesmo tamanho antes (uniformizar); conferido: 85-93 seguidos, sem salto
  de brilho na troca de modo (88->89: +0,27, menor que o passo normal). Vídeo: forte 24,2 MB, fraco 5,0 MB.
  (3) No navegador, a "bruma da cidade" (desfoque na subida, feito para a cidade antiga do Blender) virava um
  mosaico na subida nova: saiu (filme.ts); a cidade fica nítida como na referência até o véu da nuvem cobrir.
- 04:00: a imagem dupla. Parado entre dois quadros, o site mistura os dois; onde a câmera anda muito de um para o
  outro (a fachada, a subida), cada janela e cada campo aparecia duas vezes (~50 px de distância; print do quadro
  118). Medido em Python: a diferença entre os dois quadros misturados cai de 12-30 para 2-5 (em 0-255) se cada
  pixel for lido através do plano certo da cena (o chão, a fachada, ou um plano de frente para a câmera).
  scripts/filme/planos.py escolhe o plano de cada par (medindo) e grava public/ativos/filme/a/planos.json; filme.ts
  mistura os quadros alinhados por ele; onde nenhum plano ajuda, a página "assenta" no quadro inteiro mais perto
  quando a pessoa para (pagina.ts). Testes: ?semPlanos e ?semAssentar comparam com o de antes.
- 04:15: planos.json pronto (268 de 278 pares com plano; a diferença média cai de 14,2 para 3,3). Conferido no
  navegador: parado no meio da mistura, a fachada e a cidade saem simples e nítidas (antes: dobradas). Sem planos
  (?semPlanos), o "assentar" leva ao quadro inteiro e também sai nítido.
- 04:20: a conta dos planos achou dois saltos no próprio vídeo, nos quadros 266 e 269: as placas tinham as duas
  camadas de nuvem do site (2.250 e 2.600 m), porque ?sem=nuvens não fazia nada (cidade.ts prometia e não lia). Agora
  faz; as 13 placas acima de 2.250 m foram refeitas (as antigas no scratchpad), o vídeo montado de novo (forte 26,2 MB,
  fraco 5,3 MB: a cidade lá de cima pesa mais que a nuvem que estava no lugar) e os planos 258-277 refeitos.
- 04:40: a Terra demorava ~10 s para ficar pronta dentro da nuvem para quem rolava direto (medido em produção: a
  compilação do shader grande, ~8 s sem travar, só começava depois de todas as texturas subirem, e cada subida
  espera uma folga). Agora ela começa a montar no clique da estrela (por baixo da explosão, que é CSS) e compila antes
  de subir as texturas (embutir.ts, ativos.ts semSubir). Produção, rolando com paradas: a Terra pronta antes da nuvem
  (u já anda a 4,25 telas); nenhuma parada longa no túnel nem no filme; 0 quadros atrasados no trecho automático;
  /regua e / continuam montando (o caminho sem folga não mudou).
