# Gabarito do teste de modelos (não ler antes do veredito do Gabriel)

O Gabriel julga a régua como A e B sem saber qual modelo fez qual. Este arquivo guarda a correspondência para a
sessão que for registrar o resultado. Quem estiver ajudando o Gabriel a julgar não deve contar o que está aqui
antes de ele dizer qual prefere.

Disparado em 2026-11-14, com o "sim" dele. Os dois briefs: `design/briefs/regua-terra.md` e
`design/briefs/teste-medidor-de-quadros.md`. Cada agente numa cópia isolada do repositório (worktree do git), a
partir do commit `33435be`.

| Peça | Rótulo | Modelo | Porta do servidor |
|---|---|---|---|
| Régua (Terra lavada e céu limpo) | A | Fable 5.2 | 4341 |
| Régua (Terra lavada e céu limpo) | B | Opus 5.5 | 4342 |
| Medidor de quadros | M1 | Fable 5.2 | sem servidor |
| Medidor de quadros | M2 | Opus 5.5 | sem servidor |

## Resultado por agente

<!-- preencher quando cada um terminar: tempo, tokens, chamadas de ferramenta, se travou, checks, onde ficou a cópia -->

### M2 (medidor, Opus 5.5): terminou

- Tempo 8 min 8 s; 127.716 tokens; 37 chamadas de ferramenta. Não travou.
- Cópia: `.claude/worktrees/agent-a19fa4a43bdf217b6`.
- Entregou `src/qualidade/medidor.ts` (212 linhas) e `medidor.test.ts` (239 linhas); `package.json` só com o script
  de teste; `tsconfig.json` com os arquivos de teste fora da conferência de tipos (o projeto não tem os tipos do
  Node, e instalar seria dependência nova).
- Conferido de novo pela sessão principal: `npm test` 19 de 19 passando; `npm run typecheck` sem erro; só esses
  quatro arquivos alterados.
- Relatado pelo agente, não reconferido: montagem sem erro; 12 defeitos plantados de propósito, todos pegos pelos
  testes (um só depois de ele fortalecer o teste da pausa).
- Apontou fraquezas do brief: o exemplo do caso 4 (17 e 50 ms) não exercita a regra do desvio; os casos 6 e 8 ao
  pé da letra não pegam certos erros. Acrescentou sequências que pegam.
- Risco que ele levantou: o limite de 3 ms para reconhecer o teto de 30 quadros do iPhone veio do brief e nunca
  foi medido num iPhone.

### M1 (medidor, Fable 5.2): terminou

- Tempo 11 min 47 s; 155.501 tokens; 39 chamadas de ferramenta. Não travou; as salvaguardas não interromperam.
- Cópia: `.claude/worktrees/agent-a61b30d480c1bcfea`.
- Entregou `src/qualidade/medidor.ts` (214 linhas) e `medidor.test.ts` (399 linhas, 31 testes); mesmos dois
  ajustes em `package.json` e `tsconfig.json` que o M2 fez, pelo mesmo motivo.
- Conferido de novo pela sessão principal: `npm test` 31 de 31 passando; `npm run typecheck` sem erro; só os quatro
  arquivos alterados.
- Relatado pelo agente, não reconferido: montagem sem erro; 25 defeitos plantados de propósito, todos pegos.
- Apontou problemas de desenho no brief: aparelho muito lento (menos de 2 quadros por segundo) nunca desce, porque
  todo intervalo acima de 500 ms é tratado como buraco; congelado no degrau 0 nunca mais avisa o piso; não há como
  descongelar ao mudar de trecho; o teto só reconhece 30 quadros, não uma tela de 120 Hz segurada em 60.

### Comparação dos dois medidores (sessão principal, 2026-11-14)

- Teste cruzado, feito no scratchpad (só o nome do aviso foi igualado, `aoMudar`/`aoTrocar`):
  - implementação do M1 com os testes do M2: 19 de 19 passam;
  - implementação do M2 com os testes do M1: 29 de 31 passam. Os 2 que falham só comparam o texto da mensagem de
    erro (o M1 escreve o nome da opção entre aspas); o erro é lançado nos dois, do mesmo tipo.
- Conclusão: as duas implementações se comportam igual em tudo o que os testes de uma e da outra exercitam.
- Diferenças: o M1 escreveu mais testes (31 contra 19), plantou mais defeitos (25 contra 12) e achou mais
  problemas de desenho no brief; o M2 terminou em 69% do tempo e com 82% dos tokens.
- Pendência que saiu do teste, para o brief definitivo do medidor: decidir o que fazer com aparelho abaixo de 2
  quadros por segundo, com o descongelar entre trechos e com o número de 3 ms do iPhone (nunca medido).

### Régua B (Opus 5.5): terminou

- Tempo 48 min 54 s; 429.704 tokens; 218 chamadas de ferramenta. Não travou no trabalho.
- Cópia: `.claude/worktrees/agent-a3ea0a952d0ad9405`. Página em `/regua`, servida pela sessão principal na porta
  4342 (parar com `npx astro dev stop` dentro da cópia).
- Nenhuma dependência nova: escreveu o próprio brilho que vaza e a própria atmosfera (iluminada de baixo, pelas
  cidades). Material novo da NASA: Black Marble 2016 e as duas camadas do Deep Star Maps 2020, com crédito.
- Peso relatado: alto 5,08 MB, médio 2,56 MB, baixo 2,32 MB (o rascunho baixava cerca de 16 MB). Memória de
  textura estimada no alto: cerca de 128 MB.
- Conferido pela sessão principal: página responde; 8 prints oficiais em 1440x900 e 390x780, todos com console
  sem erro, em `scratchpad/regua-oficial/` (prefixo `B-`). Não reconferidos: typecheck, build e os números.
- Defeitos que o próprio agente apontou e que aparecem nos prints: no meio do apagar, a coluna de luz tem a borda
  esquerda dura e lê como fumaça; no céu limpo o chão fica cinza-azulado chapado; no celular a faixa da Via Láctea
  encosta na frase.
- Decisões dele que pedem o olho do Gabriel: uma lua fora do quadro como fonte de luz inventada; o céu girado por
  direção de arte (não é o céu real daquele lugar e hora).
- Não testado por ele: celular real, Safari, Firefox, placa integrada (o Chrome não trocou de placa).
- Não conseguiu: mapa de nuvens da NASA (endereço mudou, 404).

### Régua A (Fable 5.2): interrompida pelo limite de uso, não pelas salvaguardas

- O agente parou com o erro "You've hit your 5-hour limit" (limite de uso da conta), antes de escrever o relatório.
  Não houve interrupção por salvaguarda nesta peça. Tempo e tokens não foram informados.
- Cópia: `.claude/worktrees/agent-a87e95202365f71b7`. A página `/regua` existe e roda; o servidor que o próprio
  agente subiu ficou no ar na porta 4341.
- Conferido pela sessão principal: página responde; `npm run typecheck` sem erro; 6 prints em 1440x900 e 390x780
  com console sem erro, em `scratchpad/regua-oficial/` (prefixo `A-`).
- O que existe: 14 módulos em `src/regua/`, 12 arquivos em `public/ativos/regua/` (11 MB no total, com mapa de
  nuvens e Via Láctea em 8k), `scripts/regua/`.
- O que falta, por ter parado no meio: relatório, direção de arte escrita, números de peso por nível, crédito do
  material novo em `CREDITOS.md` (o arquivo não foi alterado), prints do próprio agente, montagem não conferida.
- Pode ser retomado do ponto em que parou (mensagem para o agente), se o Gabriel quiser.

## Veredito do Gabriel (2026-11-14) e resultado do teste

- Régua, julgada às cegas: "o A ficou muito melhor, mas assim muito melhor mesmo, ainda não perfeito."
  A = Fable 5.2. B = Opus 5.5.
- Medidor, julgado por checks: as duas entregas se comportam igual no teste cruzado. O Fable 5.2 escreveu mais
  testes e achou mais problemas no brief; o Opus 5.5 terminou em 69% do tempo e com 82% dos tokens.
- Leitura de agente, com a ressalva de ser uma amostra só de cada: trabalho gráfico vai para o Fable 5.2; trabalho
  mecânico bem especificado pode ir para qualquer um dos dois, e o Opus 5.5 sai mais barato.
- Ressalvas: o custo da régua A não é conhecido (o agente parou no limite de uso antes do relatório; a B custou
  49 min e 430 mil tokens); a A carrega 11 MB de imagens na pasta e o peso baixado por nível não foi medido; um
  agente de pesquisa no Fable 5.2 foi interrompido pelas salvaguardas mais cedo no mesmo dia.

## Custo das voltas seguintes da régua (2026-11-14)

- Design (prompt do `designer-elite`, Fable 5.2): 15 min, 253 mil tokens, 73 chamadas; um corte por limite de uso.
- Código, terceira volta (agente da régua A, Fable 5.2): 28 min, 677 mil tokens, 222 chamadas. O custo da primeira
  e da segunda volta desse agente não foi informado (cortes por limite de uso e por fim de sessão).
- Revisão de design dos detalhes da Terra (`designer-elite`, Fable 5.2): 7 min, 94 mil tokens, 37 chamadas.
- Design do trecho dos sites, três variações (`designer-elite`, Fable 5.2): 22 min, 301 mil tokens, 77 chamadas.
- Código da régua, quarta volta: o contador do agente marca 804 mil tokens, 273 chamadas, 18 min; não está claro se
  inclui a terceira volta (677 mil, 222 chamadas).
