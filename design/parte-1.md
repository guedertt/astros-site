# Parte 1: do site generico ate a estrela (design real)

Pedido do Gabriel em 2026-11-10: "faca o design real agora dessa primeira parte. Deixe tudo muito coeso, muito
bonito, muito foda. Nao se preocupe tanto com performance, seguranca. Vamos comecar so conseguindo tirar isso do
papel." E tambem: "a gente quer comecar a dar estrutura para isso."

## Problema e criterio de aceite

- Problema: a parte 1 existe so como esboco tosco (`esbocos/11-planeta.html?v=1`). O comportamento foi aprovado;
  a qualidade visual nao existe ainda.
- Aceite: Gabriel abre a pagina, assiste do site generico ate o close na estrela, e a reacao e "foda". Na pratica:
  mesma sequencia e mesmas ideias do esboco 11, com acabamento de verdade, sem corte entre os planos, sem erro de
  console, rodando no notebook dele (GPU integrada Intel Iris Xe) fluido o bastante para julgar.

## A sequencia (aprovada; nao reinventar)

1. Site generico de agencia, parado tempo suficiente para ler. E generico de proposito (fonte de sistema, azul
   padrao, "Potencialize seu negocio", dois botoes, cards, +500 clientes). Nao embelezar: ele e o inimigo.
2. A camera recua: ele e um entre milhares de sites identicos (a parede de sites).
3. A parede vira as ruas de uma cidade vista de cima, a noite. Cada site vira um poste. Gabriel: "a cidade ficou
   muito boa"; quer ela mais realista.
4. O recuo continua, num movimento so, ate a orbita: a cidade vira uma mancha de luz, que e Sao Paulo, na Terra
   a noite com as luzes reais.
5. O quadro para: no computador, a Terra e uma meia-lua larga e achatada que termina nas laterais da tela; em
   cima, o espaco lavado pela luz das cidades, quase sem estrela. No celular pode ser um semicirculo.
6. O gesto do visitante (scroll) apaga as cidades em onda; conforme a luz de baixo apaga, a de cima acende.
7. A camera fecha numa estrela. A parte 1 termina com a estrela enchendo a tela. A parte 2 comeca ali.

## Textos da parte 1 (exatos; so estes tres)

1. Na parede de sites: "Milhares de sites dizem a mesma coisa."
2. Na Terra lavada: "Num mundo de sites iguais, todos vendendo, não sobra espaço para o que é único."
3. No ceu limpo: "Mas o que só a sua empresa tem continua lá."

Regras de texto do Gabriel:
- A imagem faz a metafora; a frase diz a coisa em si, sobre sites e empresas. Nenhuma destas tres cita estrela,
  luz ou ceu.
- Tom serio, formal, com autoridade. Sem humor. Sem frase de oraculo.
- Espacamento: "os textos tem muito pouco tempo de scroll entre eles". Cada frase precisa de pelo menos uma tela
  e meia de scroll so para ela, com respiro sem texto entre uma e outra. Por isso as outras tres frases foram
  para a parte 2.
- Uma frase por vez. Sobre fundo claro (a parede) a frase precisa de solucao de leitura melhor que a placa
  escura do esboco.

## Onde construir e com que estrutura

- DEFAULT (decidido por mim, Gabriel pode derrubar): comecar o projeto de verdade na raiz desta pasta, com a
  stack ja prevista no `CLAUDE.md`: Astro + Tailwind 4 (CSS-first, tokens em `src/styles/global.css`) + Three.js.
  Motivo: ele pediu estrutura, e montar agora evita reescrever depois.
- `esbocos/` nao se toca. O esboco 11 e a referencia de comportamento.
- Estrutura sugerida: `src/pages/index.astro` (a pagina), `src/cena/` (um modulo por plano: parede, cidade,
  planeta, ceu, estrela; mais camera e relogio/scroll), `src/textos/` (as frases num lugar so), `public/ativos/`
  (texturas, com `CREDITOS.md`), `public/fontes/` (Jost local).
- Versoes: conferir as que o Gabriel ja usa em `C:/Users/gabri/Workspace/TrabalhoWebSites/2026/BarbeariaDudu/package.json`
  e usar as mesmas de Astro e Tailwind; three na versao estavel atual.
- Ler antes de escrever codigo: `C:/Users/gabri/Workspace/ClaudeCode/templates/CODING_STANDARDS.md`.
- Sem git commit (Gabriel nao pediu), sem deploy, sem revisao de seguranca nesta fase.
- Scroll: a abertura (planos 1 a 5) roda sozinha, por tempo, como no esboco. Do planeta em diante quem manda e o
  scroll de verdade da pagina (canvas fixo e pagina alta), nao gesto capturado. DEFAULT; a decisao de o scroll
  puxar a camera desde o comeco esta aberta.

## Direcao de arte: onde gastar o capricho, em ordem

1. O planeta e o ceu. E o choque do site e o unico lugar onde realismo e a ideia. Luzes reais ja estao em
   `esbocos/ativos/terra-luzes-8k.jpg`. Falta: atmosfera fina e crivel na borda (hoje e um fio azul chapado), o
   clarao das cidades lavando o espaco de um jeito que pareca luz e nao filtro, e um ceu de verdade quando as
   estrelas acendem (a Via Lactea real surgindo sobre a Terra escura e o momento "uau"). Procurar material pronto
   e livre antes de desenhar: NASA (dominio publico), ESO, Solar System Scope (CC BY 4.0, exige credito).
2. A passagem parede, cidade, planeta, sem corte: um zoom continuo, no espirito de "Powers of Ten". No esboco a
   cidade sai pixelada e as luzes do planeta ficam borradas no comeco do recuo.
3. A cidade a noite vista de cima. Grade de ruas com postes, avenidas mais fortes, bairros mais densos, brilho.
   Vale foto real de cidade a noite tirada da Estacao Espacial (NASA, dominio publico) se casar com o movimento.
4. A parede de sites: cada azulejo precisa ser claramente o MESMO site, miniatura fiel do site generico.
5. Tipografia e ritmo das tres frases: Jost (contrato), entrada e saida sobrias, tempo para ler.
6. O close: a gigante azul de brilho contido. O shader da estrela dos esbocos 01 a 07 foi aprovado por Gabriel
   ("ficou muito bom"): sem raios, sem coroa, sem anel, sem halo grande. Reaproveitar.

## O que Gabriel ja reprovou (nao repetir)

- Animacao bonita que nao faz nada; partes sem objetivo; uma coisa de cada vez com a tela vazia.
- Entrada curta que "so entra e sai".
- Estrela clara demais, efeito demais em volta dela, camera travada no centro, veu cobrindo a tela inteira.
- Terra como semicirculo fechando embaixo no computador (quer meia-lua larga, terminando nas laterais).
- Texto com humor, texto mistico ou caricato, texto que descreve a imagem.

## O sentimento

Mistico, cosmico, majestoso, com um fundo de horror cosmico: escala que diminui a pessoa, silencio, escuro de
verdade. Isso entra pelo desenho (enquadramento, escala, tempo, contraste), nunca pelo texto. Posicao premium:
tem que parecer caro.

Contrato de cores e letras: secao "Design system" do `CLAUDE.md`. O laranja acrecao #F0A04B e o unico acento da
interface; a luz das cidades nao pode virar "a cor da marca".

## Verificar e mostrar

- `node scripts/captura.mjs <pasta-de-saida> <largura> <altura> nome=url ...` abre a pagina num Chrome sem janela
  com a GPU real, junta erros de console e tira print (espera 4,2 s por pagina). A aba controlada pela extensao
  do Chrome limita a 1 quadro por segundo fora de foco; nao medir por ela.
- Para congelar um momento, a pagina precisa aceitar parametros de URL como o esboco 11 (`?t=`, `?g=`).
- Prints de cada plano em `referencias/parte-1/`, no computador (1440x900) e no celular (390x780), ao lado dos
  prints do esboco 11 que ja estao la (`esboco11-*.png`). Olhar cada print antes de dizer pronto.
- Entregar print, nao descricao. Dizer o que nao foi testado.
