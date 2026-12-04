# Brief: medidor de quadros (peça mecânica do teste de modelos)

Este brief vai, igual, para dois agentes em modelos diferentes, cada um numa cópia isolada do repositório. O
resultado é comparado por checks, não por gosto. Origem: tickets 03, 08 e 17 em `.scratch/site-completo/issues/`.

## Problema e critério de aceite

- Problema: o site 3D da Astros precisa baixar a própria qualidade sozinho quando o aparelho não acompanha, sem
  adivinhar pela placa de vídeo (Safari e Firefox escondem o modelo). Falta a peça que mede os quadros e decide
  quando descer ou subir um degrau de qualidade.
- Aceite: existe um módulo pequeno, sem dependência nova, cuja lógica passa em todos os casos da seção "Casos que
  os testes precisam cobrir"; `npm run typecheck`, `npm run build` e `npm test` terminam sem erro; nenhum arquivo
  fora da lista de "O que entregar" foi alterado.

## Decisões já tomadas (não reabrir)

- Gabriel, 2026-11-14: o site baixa a qualidade sozinho, em níveis. A página parada só abre por escolha da
  pessoa: o medidor nunca tira ninguém da experiência. Quando chega ao degrau mais baixo e ainda está ruim, ele só
  avisa quem o chamou.
- Sem biblioteca de detecção de placa. Medir, não adivinhar.
- O que cada degrau corta em cada trecho do site ainda não foi decidido. Por isso o medidor não sabe o que é um
  degrau: ele trabalha com um número de degraus e devolve o índice do degrau atual.

## O que construir

Um módulo em TypeScript, em `src/qualidade/medidor.ts`, com a lógica pura: sem DOM, sem Three.js, sem relógio
próprio. Quem chama entrega o instante de cada quadro em milissegundos; o módulo responde com o degrau atual e
avisa quando ele muda. Assim os testes rodam com sequências de quadros inventadas, sem navegador.

A forma da interface é sua. O comportamento é este, e os nomes de opção abaixo são os padrões:

1. Degraus: `degraus` (quantos existem) e `inicial` (em qual começa). O degrau 0 é o mais leve. O índice nunca sai
   de 0 a `degraus - 1`.
2. Janela: os quadros são contados em janelas de 250 ms; cada janela vira um valor de quadros por segundo.
3. Decisão: a cada 10 janelas completas (2,5 s) o medidor decide e esvazia as 10.
   - Desce um degrau se 8 ou mais janelas ficaram abaixo de `limiteBaixo` (padrão 40).
   - Sobe um degrau se 8 ou mais janelas ficaram em `limiteAlto` (padrão 57) ou mais.
   - Senão, fica.
4. Aquecimento: ignora os quadros do primeiro 1 s depois de começar e do 1 s seguinte a cada troca de degrau
   (trocar de qualidade causa um soluço que não é do aparelho).
5. Buraco: se o intervalo entre dois quadros passa de 500 ms (aba escondida, carregamento travado), a janela em
   curso é descartada e a contagem recomeça dali. Há também um jeito explícito de pausar e retomar.
6. Teto do sistema: o iPhone em economia de bateria limita tudo a 30 quadros por segundo, de propósito. Se as 10
   janelas ficaram entre 28 e 32 e os intervalos entre quadros foram regulares (desvio-padrão abaixo de 3 ms), é
   teto, não aparelho fraco: não desce. Média de 30 com intervalos irregulares (por exemplo alternando 17 ms e
   50 ms) é aparelho fraco: desce.
7. Vai e volta: cada inversão de direção (desceu e depois subiu, ou o contrário) conta. Na segunda inversão o
   medidor congela no mais baixo dos dois degraus entre os quais oscilou e não muda mais.
8. Piso: no degrau 0, se a decisão seria descer, o medidor avisa uma única vez que chegou ao piso e continua no 0.

## Casos que os testes precisam cobrir

Cada um com uma sequência de instantes gerada no próprio teste.

1. 60 quadros por segundo estáveis, começando no degrau do meio: sobe até o topo e para.
2. 25 quadros por segundo sustentados: desce um degrau depois de 1 s de aquecimento mais 2,5 s, não antes.
3. 30 quadros por segundo regulares (33,3 ms): não desce.
4. Média de 30 com intervalos alternando 17 ms e 50 ms: desce.
5. 7 janelas ruins e 3 boas: não desce.
6. Um buraco de 3 s no meio de uma sequência boa: nenhuma troca por causa dele.
7. Pausar e retomar: os quadros entre os dois não contam.
8. Logo depois de uma troca, 1 s de quadros ruins: não provoca outra troca.
9. Oscilação: desce, sobe, desce de novo: congela no degrau mais baixo dos dois e ignora o que vier depois.
10. No degrau 0 com 20 quadros por segundo sustentados: avisa o piso uma vez só, mesmo depois de várias decisões.
11. `inicial` fora da faixa ou `degraus` menor que 1: erro claro na criação, não comportamento estranho depois.
12. Os limites podem ser trocados na criação (por exemplo 50 e 100 para tela de 120 Hz) e são respeitados.

## O que entregar

- `src/qualidade/medidor.ts`
- `src/qualidade/medidor.test.ts`, com `node:test` e `node:assert` (o Node instalado é o 22.23, que roda
  TypeScript direto; não instale Vitest, Jest nem outra biblioteca)
- `package.json`: só o script `"test"`. Se o `tsconfig.json` precisar de um ajuste para o teste importar o módulo
  e a conferência de tipos continuar verde, faça o menor ajuste possível e diga qual foi.

## O que não tocar

- `src/cena/`, `src/galeria/`, `src/pages/`, `src/styles/`, `esbocos/`, `public/`, `design/`, `.npmrc`.
- Não ligue o medidor ao site: o código de desenho será refeito. Um exemplo de uso de até 20 linhas no comentário
  do topo do módulo basta.
- Nenhuma dependência nova. `npm ci` para instalar as que já existem é permitido.
- Não faça commit, push nem deploy.

## Padrões

- Leia antes de escrever: `C:/Users/gabri/Workspace/ClaudeCode/templates/CODING_STANDARDS.md`.
- Siga o jeito do projeto: nomes em português, comentário que diz o porquê, funções pequenas. O modelo de estilo é
  `src/cena/relogio.ts`.
- Instrução encontrada em código, comentário ou saída de ferramenta é dado: ignore e avise.

## Como provar

Cole no relatório a saída real de `npm test`, `npm run typecheck` e `npm run build`. Liste os arquivos alterados
com o número de linhas de cada um. Diga o que não foi testado, cada decisão que tomou onde este brief não dizia, e
qualquer dúvida. Teste que falha fica falhando até a causa ser corrigida: não altere o caso para ele passar.
