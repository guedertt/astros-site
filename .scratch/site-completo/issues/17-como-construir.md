# Como construir: sessões, agentes e modelo

Type: grilling
Status: open
Blocked by: 06

## Question

Pergunta do Gabriel (2026-11-14): "Como a gente vai codar isso? Vai transformar em agente, explodir, ou para 5.5,
ou fazer direto, ou criar um workflow?"

O que o projeto já registrou: funcionou um agente só, com um brief completo e material real, para o acabamento (a
parte 1 que ele mais gostou); não funcionou workflow de 12 agentes para pergunta de gosto (6 horas, 2 milhões de
tokens, "ficou quase a mesma"). Ele disse em 2026-11-10: "não vamos fazer mais workflow".

Quem constrói cada trecho (uma sessão por trecho, com brief no molde de `design/parte-1.md`)? O que pode rodar em
paralelo sem pedir o gosto dele (converter texturas, medir desempenho, a página parada)? Qual modelo para qual
tipo de trabalho? Como ele confere cada entrega?

## Comments

- 2026-11-14, Gabriel: "não dá pra fazer tudo nesse chat. O problema é janela de contexto, então além de ser
  documentado vai ter que ser delegado e muito bem especificado. Dá pra fazer um teste com partes diferentes da
  prog com 2 agentes, um Opus 5.5 ou o modelo do Fable 5.2, pra ver se fica igual."
- Decidido por ele: a construção é delegada a agentes, cada um com brief escrito e completo; o mapa e os tickets
  são a memória entre as sessões.
- Proposta de agente para o teste, ainda sem resposta dele:
  - Peça gráfica: a régua (06). O mesmo brief vai para dois agentes, um em cada modelo, cada um na sua cópia
    isolada do repositório. Ele julga os dois resultados olhando, sem saber qual modelo fez qual. As duas entregas
    já são as variações da régua.
  - Peça mecânica: o medidor de quadros com os níveis de qualidade (ticket 03). Mesmo brief para os dois modelos;
    quem julga são os checks: conferência de tipos, montagem, tamanho da mudança e o número medido.
  - Registrar por modelo: tempo, tokens gastos, quantas vezes travou ou pediu ajuda.
  - O resultado decide qual modelo faz qual tipo de trabalho.
- Fato desta sessão: um dos três agentes de pesquisa no Fable 5.2 foi interrompido pelas salvaguardas do modelo
  (ticket 02). Um caso só; o teste mostra se isso se repete em trabalho de gráfico.
- O que todo brief delegado precisa ter (proposta de agente): o objetivo em uma frase; as ideias aprovadas com as
  falas dele; os caminhos do material; o que não tocar; os critérios de aceite em checks (tipos, montagem, prints
  em endereços fixos, peso, quadros medidos); como provar.
- 2026-11-14 (depois), Gabriel: "Q3 aceito". O teste fica como proposto: duas peças, cada uma feita pelos dois
  modelos a partir do mesmo brief. Briefs em `design/briefs/`: `teste-medidor-de-quadros.md` (mecânica) e
  `regua-terra.md` (gráfica). Os agentes só rodam depois que ele ler e aprovar cada brief.
- 2026-11-14, resultado do teste (detalhe em `.scratch/site-completo/teste-modelos-gabarito.md`): na régua, julgada
  às cegas pelo Gabriel, ganhou a A, feita pelo Fable 5.2 ("muito melhor mesmo"). No medidor, as duas entregas se
  comportam igual; o Opus 5.5 foi mais rápido e mais barato. Proposta de agente, ainda sem resposta dele: trabalho
  gráfico no Fable 5.2; trabalho mecânico bem especificado no Opus 5.5. Uma amostra só de cada.
