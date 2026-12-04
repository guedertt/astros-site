# Peso das texturas e do código

Type: research
Status: resolved

## Question

O rascunho baixa cerca de 16 MB na primeira visita no computador (o céu em 8k sozinho tem 11,6 MB) e 5,4 MB no
celular, com o Three.js inteiro num arquivo de 595 KB. Qual formato de textura (KTX2/Basis, AVIF, WebP, JPEG)
serve para mapas de 4k a 8k no Three.js 0.187, contando download e memória da placa? Qual é uma meta de peso
realista para 4G no Brasil, e como carregar aos poucos sem a pessoa esperar?

Serve a: versão leve e página parada (08) e ao spec final.

## Answer

Pesquisa de 2026-11-14 (agente `searcher-elite`). Texto completo, com as fontes, no vault:
`wiki/resources/pesquisas/webgl-desempenho.md`, seção "Peso de textura 4k-8k e do Three.js r187".

- O problema do mapa 8k é mais a memória da placa do que o download: o JPEG de 11,6 MB vira 179 MB na placa (com
  as cópias menores que ela gera). Em 4k são 45 MB. JPEG, WebP e AVIF só economizam download.
- O formato KTX2 continua comprimido dentro da placa (4 a 8 vezes menos memória), mas cobra um decodificador de
  cerca de 245 KB e, na variante de boa qualidade (UASTC), o arquivo fica de 1 a 2 vezes o tamanho do JPEG.
  Qualidade em céu noturno: nenhuma fonte testou; precisa de teste com o arquivo real.
- O iPhone pode recarregar a aba por falta de memória com textura grande (relato de 2022, ainda aberto).
- O Three.js do rascunho já está enxuto: os 595 KB viajam com cerca de 150 KB comprimidos (estimativa). Não há o
  que cortar; o ganho é carregar depois do primeiro texto e separar a galeria. O motor novo (`three/webgpu`) é
  maior: 818 KB contra 535 KB numa cena mínima (medido).
- Referência de peso: página mediana no celular tem 2,2 MB; 8,3 MB já é o décimo mais pesado. Os 5,4 MB do
  rascunho no celular e os 16 MB no computador estão no topo. Em 4G real no Brasil (10 a 40 Mbps), 5,4 MB levam
  cerca de 4,5 s no pior caso.

Sugestão do agente de pesquisa (não é decisão): primeira tela com até 1,5 MB no celular e 3 MB no computador; céu
em 2k ou 4k em AVIF primeiro, o 8k só no computador e só depois do primeiro quadro; KTX2 só se um teste lado a
lado mostrar ganho, ou se o iPhone travar por memória.
