# Técnica de gráfico real no navegador

Type: research
Status: resolved

## Question

O que faz a Terra à noite vista da órbita, o céu de estrelas e a superfície de uma estrela parecerem reais num
navegador, em tempo real? Quais técnicas os melhores exemplos públicos usam (atmosfera, faixa de brilho alta com
revelação, bloom, fonte e resolução das texturas, estrelas a partir de catálogo real), quais são as armadilhas
conhecidas, e o WebGPU no Three.js 0.187 já compensa em relação ao WebGL2 para um site público?

Serve a: como o código é refeito (01) e a régua (06).

## Comments

- 2026-11-14: a primeira tentativa (agente de pesquisa) foi interrompida pelas salvaguardas do modelo antes de
  trazer qualquer resultado. Nada foi apurado. O ticket volta a ficar aberto.
- 2026-11-14 (depois): Gabriel autorizou refazer a pesquisa com um agente no Opus 5.5 ("Q2. concordo"). A pergunta
  ganhou um item: existe perda de qualidade gráfica ao usar Three.js, comparado com Babylon.js, PlayCanvas, Unity,
  Unreal por transmissão e vídeo pré-renderizado? É a condição dele para aceitar a mesma base (ticket 01).

## Answer

Pesquisa de 2026-11-14 (agente `searcher-elite` no Opus 5.5). Texto completo, com as fontes e o grau de confiança
de cada afirmação, no vault: `wiki/resources/pesquisas/webgl-grafico-espaco.md`.

Ferramenta (a pergunta que decide o ticket 01):

- Há perda de qualidade com Three.js? Não, frente a Babylon.js, PlayCanvas e Unity na web (confiança alta): todos
  mandam o trabalho para a mesma placa pela mesma interface. A NASA faz o Eyes on the Solar System em Three.js.
- Passam do teto só o vídeo pré-renderizado (perde a interação; degradê escuro com estrelas é o pior caso da
  compressão de vídeo) e o Unreal por transmissão de vídeo (um servidor com placa por visitante, cerca de US$ 240
  por mês por sessão simultânea, preço de blog). Confiança média.
- Peso medido das bibliotecas inteiras, comprimidas: Three.js 190 KB; PlayCanvas 749 KB; Babylon.js 1,93 MB.
- O motor novo do Three.js (WebGPU) ainda é "experimental" no manual oficial, obriga a reescrever os shaders em
  outra linguagem e não traz efeito que esta cena use. Rever quando o manual tirar o rótulo.

De onde deve vir o "fraco" (conclusão do agente, a confirmar na régua): dos dados de entrada (imagens em JPEG de 8
bits; Via Láctea com as estrelas já embutidas), das faixas no escuro e da direção de arte. Não da ferramenta.

Técnica por imagem:

- Céu: o mapa NASA SVS Deep Star Maps 2020 traz a Via Láctea numa camada sem as estrelas brilhantes, em faixa de
  brilho alta (EXR), de 4k a 64k. As estrelas brilhantes se desenham como pontos a partir de catálogo real (Yale
  BSC5 com 9.096 estrelas, ou HYG), com a cor real de cada uma. Crédito exigido: NASA/Goddard SVS.
- Terra: o Black Marble existe em 500 m por ponto, em blocos; dá para recortar só a região que aparece da órbita.
- Atmosfera: tabelas de luz calculadas uma vez e só consultadas depois (método de Bruneton, com o espalhamento
  múltiplo de Hillaire). Em Three.js o exemplo mais completo é o `@takram/three-atmosphere`, que exige o compositor
  de efeitos da pmndrs e deixa um artefato no horizonte.
- Brilho que vaza (bloom): o da pmndrs (`postprocessing`) dá halo mais largo e suave pelo mesmo custo que o do
  Three.js. Só valores acima do branco devem vazar. Fixar a resolução dele, sem seguir a densidade da tela.
- Faixas no escuro: desenhar em meia precisão e pôr ruído fino depois da curva de tom. Alguns celulares não têm
  meia precisão e falham calados.
- Estrela: sem fonte primária. O padrão é ruído animado em células com escurecimento de borda. Como não existe
  foto de superfície de gigante azul, aqui desenhar por conta não contraria "dado real".

Referências no ar: NASA Eyes on the Solar System, 100,000 Stars, Stellarium Web, o mostruário do
takram/three-geospatial, a demonstração de atmosfera do Babylon 9.

Não verificado: sites premiados de espaço; custo em milissegundos da atmosfera; nada rodou em Iris Xe ou Android.
