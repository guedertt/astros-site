# Como o código é refeito

Type: grilling
Status: resolved

## Question

Gabriel disse que o código todo será refeito e que as ideias ficam. Falta decidir como:

- Mesma base técnica (Astro + Three.js) com tudo o que desenha reescrito, ou base nova?
- Projeto do zero em outra pasta, ou branch nova no mesmo repositório com o rascunho preservado como referência?
- O que se aproveita do rascunho: texturas reais (NASA, Via Láctea), as três frases aprovadas da parte 1, a
  sequência e o ritmo do roteiro, o script de captura, o texto para leitor de tela.

Mudança de stack só com autorização explícita dele. A pesquisa de técnica (ticket 02) informa se o Three.js limita
o gráfico que ele quer.

## Comments

- 2026-11-14, Gabriel: o motivo de refazer é que "o rascunho não está otimizado, ele foi só feito". Ele deixou a
  ferramenta em aberto ("É Three.js?"), então a base só se decide depois da linha de produção dos gráficos (12).
- Recomendação de agente, ainda sem resposta dele: reescrever tudo o que desenha na mesma base (Astro + Three.js),
  em branch nova, com o rascunho intacto como referência; a base só muda com prova de que ela impede o gráfico.
- Fato medido pela pesquisa do ticket 04: trocar para o motor novo do Three.js (`three/webgpu`) aumenta o código
  de 535 KB para 818 KB numa cena mínima. Não é ganho de peso.
- 2026-11-14 (depois): a linha de produção (12) foi aceita por ele, então este ticket está liberado. Ele ainda não
  respondeu se a base continua. Sem resposta, vale como padrão de agente a mesma base (Astro + Three.js), que não é
  mudança de stack; trocar de base é que pede a autorização dele.
- 2026-11-14 (depois), Gabriel, sobre continuar na mesma base (Astro + Three.js) com tudo o que desenha reescrito:
  "eu aceito se você julgar que não vai existir perda em qualidade gráfica comparado com outras opções."
  Aceite condicional. O julgamento sai da pesquisa do ticket 02 (item 3), com evidência; este ticket fecha depois.

## Answer

Gabriel, 2026-11-14: "eu aceito se você julgar que não vai existir perda em qualidade gráfica comparado com outras
opções."

Julgamento de agente, com a evidência do ticket 02: não há perda. Babylon.js, PlayCanvas e Unity na web têm o
mesmo teto que o Three.js, porque desenham pela mesma interface da placa. Só passam do teto o vídeo
pré-renderizado (que já cabe no princípio aceito no ticket 12, nos planos que o visitante não muda) e o Unreal
transmitido por servidor (custo mensal por visitante simultâneo acima do orçamento dele).

Fica assim:

- Mesma base: Astro + Three.js, no motor atual (WebGL2). Sem troca para o motor experimental (WebGPU) agora.
- Tudo o que desenha é reescrito do zero, em branch nova. O rascunho (`site-unico`) fica intacto como referência.
- Aproveita-se o material real, as três frases aprovadas da parte 1, a sequência do roteiro e o script de captura.
- Condição para reabrir: a régua (06) mostrar um limite que venha da ferramenta e não dos dados ou da arte.
