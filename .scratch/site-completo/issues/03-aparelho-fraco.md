# Aparelho fraco: detectar e cair de nível

Type: research
Status: resolved

## Question

Como um site 3D sabe, de forma confiável, que o aparelho não vai rodar bem, e como cai para um nível mais leve ou
para uma página parada sem a pessoa perceber quebra? (Detecção da placa, medição dos primeiros quadros, qualidade
adaptativa, falta de WebGL, perda de contexto, economia de dados e de bateria.) O que os sites premiados fazem
como rede de segurança?

Serve a: versão leve e página parada (08).

## Answer

Pesquisa de 2026-11-14 (agente `searcher-elite`). Texto completo, com as fontes, no vault:
`wiki/resources/pesquisas/webgl-desempenho.md`, seção "Aparelho fraco em site 3D".

- Adivinhar pela placa ficou fraco: o Safari responde sempre "Apple GPU", o Firefox arredonda o nome, e a base de
  notas da biblioteca detect-gpu parou de atualizar em dezembro de 2025. Só o Chrome diz a placa real.
- O caminho firme é medir os quadros e ajustar sozinho. O medidor conhecido (PerformanceMonitor do drei) cabe em
  umas 40 linhas sem React: janelas de 250 ms, decisão a cada 2,5 s, baixa quando 8 de 10 janelas ficam abaixo de
  40 quadros por segundo, e congela depois de poucas trocas.
- Armadilha: o iPhone em economia de bateria limita tudo a 30 quadros por segundo de propósito. Um medidor
  ingênuo rebaixaria a qualidade sem motivo; 30 estável é teto do sistema, não aparelho fraco (inferido).
- Sinal duro para a página parada: pedir o contexto com `failIfMajorPerformanceCaveat` (o navegador nega quando
  não há placa de verdade). Comportamento no Safari não verificado.
- Cerca de 1 em 5 Android só aceita textura de até 4096 (fonte única).
- Prática descrita: 3 níveis (baixo, médio, alto) mais uma rede de segurança; cortar primeiro resolução e
  efeitos decorativos. Nenhum estudo de caso de estúdio premiado pôde ser lido: não verificado.

Sugestão do agente de pesquisa (não é decisão): 3 níveis + página parada, sem detect-gpu. Vai para a página
parada quem não tem WebGL2, quem tem o contexto negado, quem perde o contexto 2 vezes, ou quem pediu menos
movimento. Começa em médio no celular e alto no computador; ordem de corte: resolução, bloom, quantidade de estrelas.

Não testado em nenhum aparelho real.
