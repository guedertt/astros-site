# Pendências do site da Astros

## Abertura (2026-12-03, tarde): o que é com ele

Detalhe no fim do `HANDOFF.md`. Ele aprovou os gráficos e a qualidade do filme 1080p ("curti os graficos e a
qualidade"). Consertado à tarde, esperando o olhar dele: a tela do monitor "solta" e o quarto dobrado vistos da janela
(a maquete da cena alinha a mistura dos quadros; parado, a imagem assenta num quadro inteiro) e o "lagando" depois da
saída do monitor (o filme a 60 quadros/s no teste; era 20-30 no quarto).

- **Pedido novo, não começado (decidir com ele antes):** carros andando devagar ("sensação de cidade real e não
  maquete") e as luzes da cidade apagando aleatoriamente, devagar, a partir da visão de cima, em ~20 s, até sobrar só
  o prédio principal. O filme é pré-renderizado e anda pelo scroll; isto anda pelo tempo, então vira uma camada ao
  vivo sobre o vídeo (luzes e carros desenhados pela página) e uma cidade "apagada" por baixo (placas novas e parte
  do render do Blender de novo). Perguntas para ele: o que acontece se a pessoa continua subindo antes dos 20 s; as
  luzes dos prédios vizinhos (do Blender) também apagam; os carros também somem no fim.
- Decisões dele que seguem abertas:
  1. O peso do vídeo forte: 26 MB hoje (CRF 19, o mais nítido) ou ~20 MB (CRF 21: VMAF 99,6 contra 99,7; a 1:1 só o
     grão da parede do quarto alisa um pouco). A tela de carregamento espera o vídeo inteiro. (A maquete somou 0,55 MB.)
  2. O miolo de prédios do Blender, visto de cima, fica mais escuro que as casas do site em volta (telhados quase
     pretos; print em `referencias/abertura-filme-2026-12-03/`). Clarear = renderizar de novo o trecho comum (134
     quadros, ~1h10 com o PC livre) e montar o vídeo. Se o pedido das luzes for feito, os dois renders podem ser um só.
  3. Levar a abertura ao `/` (item g da lista de baixo).
- Nunca testado: celular de verdade, Safari e Firefox, rede lenta de verdade.
- Limpeza possível (com o ok dele): `blender/filme/previas/` e `blender/filme/quadros/final/` (o render 720p de reserva
  e os quadros do B), ~420 MB que também ocupam o OneDrive.

## Próximas coisas (2026-11-25, fim da sessão; Guilherme: "por hoje é só, anota as proximas coisas")

A próxima conversa começa aqui. Regra dele: quando ele mandar fazer uma tarefa, vir primeiro com perguntas para
decidirem juntos (máx. 3), e seguir a ordem da lista.

**0. Abertura nova (pedido dele em 2026-11-25):** o esboço 23 foi recusado ("prototipo barato"); o trecho nasce no
   motor do site, em `/abertura`. A trinca saiu. (2026-11-26) Quarto já entra na abertura (luz assada no Blender); faltam a fachada lá fora, o engate com a cidade antiga e o edredom (fim do HANDOFF.md). Ele escolheu a B (o cursor toma o mouse dele e clica em "Orçamento grátis"); A e C seguem no botão. Era: `/abertura?v=a|b|c` (A rola e a página
   se solta; B um cursor clica em "Orçamento grátis"; C a página se desmonta em telas), com a página falsa da Astros,
   telas do túnel "em uso" e o universo com nebulosa e poeira. Detalhe no fim do `HANDOFF.md`. Próximo: o
   quarto (Blender), a subida até a cidade de hoje, e só então levar ao `/` no lugar da abertura atual (item g; mexe
   em h e n). A versão leve fica para depois (ele: "nao se preocupe agora com isso").
**1. Ouvir o que ele achou do site inteiro** (ele abriu o `/` no fim da sessão; nada disto foi aprovado ainda):
   - A travessia das nuvens (a câmera sobe e as nuvens ficam para trás; a Terra aparece a 80 km e sobe girando até a
     frase). Só foi conferida em quadros parados: a suavidade em movimento é com ele.
   - O "corte" quando a frase aparece: a causa provável (o desvio do mouse entrando de uma vez) foi corrigida, mas não
     dá para reproduzir sem mouse. Confirmar se sumiu.
   - A cidade: ainda tem "cara de vídeo de IA"? Onde (perto ou de cima)? Ficou escura demais ou no ponto? (As duas
     perguntas ficaram sem resposta.)
   - A Terra (azul-noite neutro com cidades douradas, água, vento, raios), as estrelas cadentes só no fim, o satélite
     e a logo no cabeçalho.
**2. O que ainda se decide junto com ele** (detalhe nos itens abaixo, em "O que falta (estado em 2026-11-19)"):
   e (onde os textos aparecem), g (transição do site falso para o verdadeiro; sugestão `/grilling`), h (interagir
   mais "sem parecer uma longa cutscene"; sugestão `/grilling`), i (som), j (mostrar os projetos: a galeria só
   existe no `/rascunho`), k (a luz de fundo do começo), m (o WhatsApp no canto; o número tem 8 dígitos depois do DDD,
   confirmar), n (navegar por scroll ou outra forma).
**3. Gráficos que ainda faltam:** a forma das casas de perto (o detalhe de superfície entrou; a forma continua de
   caixa); do Gabriel, a atmosfera "sem cores" e o planeta que "parece argila".
**4. Técnico:**
   - Medir a cidade com o ajuste automático de resolução ligado (só foi medida travada em 100%: 32-36 ms); se ficar
     pesado, a proposta de escolher o nível medindo a máquina nos 3 s do site parado.
   - Nunca testado: celular de verdade, placa dedicada (a versão forte), Safari e Firefox.
   - Limpeza: as provas de cor `?cor=1` e `?cor=3` (`PROVAS` em `src/sites/cidade.ts`) podem sair, a 2 foi a escolhida;
     `?troca=antiga` e `?cor=0` ficam até ele aprovar a passagem e a cor.
   - Nada versionado desde 2026-11-12 (regra: sem commit até ele pedir). Último ponto de volta: o zip de 2026-11-19.

**Resumo de 2026-11-24/25** (detalhe no fim do `HANDOFF.md`): feitos, esperando o olhar dele, os itens a, b, c, d
(estrelas cadentes e satélite), f (cor, antisserrilhado, cidade sem borda, rio, quadras especiais, menos brilho e névoa,
telha, reboco, caixa d'água azul, luz vermelha nos prédios), l e a qualidade da cidade (versão leve e forte, medida:
cidade 32-36 ms em resolução cheia na Iris Xe, ~40 q/s estimados com o ajuste automático; Terra 14-18 ms).

## O que falta (estado em 2026-11-19, Guilherme)

Lista única e atual. A primeira seção abaixo desta é o estado em que o Gabriel parou (2026-11-15), mantido como
histórico e detalhe. O que mudou de lá para cá está no fim do `HANDOFF.md`.

Já feito e aprovado: o `/` é o `/inteiro` do Gabriel (o scroll apaga as cidades; a bolinha entrou e saiu em
2026-11-18). Os prints do Guilherme foram consertados (nuvens, água, raios, pisca das luzes, cidade preenchida,
quadrados da transição). O desempenho foi otimizado ("a otimização ta otima", 2026-11-19).

**1. Próximos passos** (pedidos pelo Guilherme em 2026-11-19, nesta ordem):
   - a. **[Feito em 2026-11-24, esperando o ok final: mobiliário da rua, casas variadas, cor fria funda; ver HANDOFF]** **Preencher a cidade com mais elementos diferentes.** Hoje o miolo tem as casas do Gabriel, árvores, postes e
     carros; a coroa em volta (até ~5 km) tem três tipos: casa de duas águas, prédio de 4 a 14 andares perto das
     avenidas e galpão. Regra dele (2026-11-18): "pode inventar casas novas, predios e elementos graficos novos mas
     seguindo o padrão das já existentes". Junta-se ao pedido do Gabriel: "as casas precisam melhorar muito".
   - b. **[Feito em 2026-11-24/25, esperando o olhar dele: travessia das nuvens, véu, emergência a 180 km e subida girando até a frase]** **A transição para a Terra, chegando nos gráficos do momento da frase "Num mundo de sites iguais, todos
     vendendo, não sobra espaço para o que é único."** (o começo da Terra, antes de apagar as cidades). É a mesma
     queixa do Gabriel: "A transição entre os 2 tá ruim". Prints em `referencias/transicao-terra/`.
     - Como está (observação de agente): o fim da entrada (`1-fim-da-entrada-t39.5.png`) tem as cidades estouradas
       de branco, as nuvens azul-escuras e chapadas e o chão quase preto. A Terra (`2-terra-na-frase-lavado.png`)
       entra por cima numa fusão de 1,6 s, mais inclinada, com o horizonte curvo, o chão marrom, as nuvens com
       volume e a luz das cidades dourada e mais suave. São Paulo e a costa ficam quase no mesmo lugar, mas o resto
       muda de uma vez: lê como troca de imagem, não como um movimento só. Causa: são dois motores de desenho.
     - Leitura de agente, a confirmar com ele antes de construir: os "gráficos legais" são os da Terra nesse momento,
       e o fim da entrada tem de chegar neles sem a troca aparecer.
   - c. **[Feito em 2026-11-24/25: vento 8x e raios em todos os níveis na Terra; vento e raio nas nuvens da cidade]** **A Terra tem de se mover (ou pelo menos as nuvens) na visão de cima, e pode ter os trovões nas nuvens
     também.** "Visão de cima" = o fim da entrada, a câmera subindo sobre a cidade até a órbita (t ≈ 30 a 40 s; é o
     mesmo termo que ele usou em 2026-11-18 para a transição). Leitura de agente, a confirmar.
     - Como está: as nuvens da entrada (`src/sites/chao.ts`, `F_NUVEM`) não têm tempo nenhum, ficam paradas, e lá não
       há raios. Na Terra (`src/regua/planeta.ts`) as nuvens andam (`vento`), mas devagar demais: conta de agente,
       cerca de 1 pixel por segundo ou menos, parece parado. Os raios macios dentro das nuvens já existem na Terra.
     - Amarra com o item b: o vento e os raios têm de bater dos dois lados, senão a troca aparece.
   - d. **[Em parte, 2026-11-24/25: estrelas cadentes sutis, pedidas por ele; outras animações seguem em aberto]** **O universo com alguma animação.** "Universo" = o céu estrelado do fim, depois que as cidades apagam (frase
     "Mas o que só a sua empresa tem continua lá."). Leitura de agente, a confirmar.
     - Como está: o céu só muda quando a pessoa rola (a câmera anda pela órbita). Parado, só as estrelas perto do
       horizonte cintilam e os satélites passam como pontos de 2 pixels.
     - Que animação é gosto dele: levar 2 ou 3 opções baratas para ele ver antes de construir.
   - e. **Arrumar onde os textos aparecem.**
     - Como está, no computador: "Milhares de sites dizem a mesma coisa." no alto à esquerda (`src/sites/sites.css`,
       32 px da borda, 128 px do topo); "Num mundo de sites iguais..." embaixo à direita, sobre o mar, com uma sombra
       escura atrás; "Mas o que só a sua empresa tem continua lá." embaixo à esquerda (`src/regua/regua.css`).
     - Ele não disse o que está errado nem onde quer: perguntar, ou mostrar 2 ou 3 posições em print.
   - f. **[Em parte, 2026-11-24/25: cor da Terra e da cidade, antisserrilhado e casas de longe sem pisca; o desenho das casas de perto segue em aberto]** **Os gráficos, principalmente da Terra na visão de cima e das casas e da cidade.**
     - Terra na visão de cima (fim da entrada; `referencias/transicao-terra/1-fim-da-entrada-t39.5.png`, ou abrir
       `/sites?t=39.5`): o chão é o mapa da NASA chapado, quase preto e sem relevo; as cidades estouram de branco; as
       nuvens são manchas azul-escuras sem volume. A Terra que vem logo depois já tem relevo, nuvens com volume e luz
       dourada. Melhorar este lado é boa parte do item b.
     - Casas e cidade (`/sites?t=27`): modelos simples de caixa e telhado (`src/sites/objetos.ts`, `cidade.ts`). O
       Gabriel: "as casas precisam melhorar muito", "não tá bonito ainda". Anda junto com o item a.
     - Vale o crivo do Gabriel para bonito: primeiro o detalhe e a forma; depois cor, profundidade, luz, efeitos e
       perspectiva ("é sobre beleza, não sobre RTX e ray tracing").
     - Sem perder a otimização aprovada: medir com `?medir` e `?escala=1` antes e depois.
   - g. **A transição do começo, do site falso para o site de verdade.** O como ainda é direção dele: sugestão
     `/grilling` antes de construir.
     - Como está (`src/sites/caminho.ts`): o site genérico fica sozinho na tela até 3,2 s; aos 3,6 s a câmera recua
       olhando reto para baixo, ele vira um azulejo entre milhares e a parede deita até virar chão; aos 6,4 s entram
       juntas a frase "Milhares de sites dizem a mesma coisa.", a marca ASTROS e o link do WhatsApp. Antes do recuo,
       nada diz que o site é falso, e a marca só aparece aos 6,4 s.
     - Liga com o item k (a luz que vem de fundo na parte inicial).

   - **[Feito em 2026-11-24/25, pedido dele antes do jantar: versão leve com FXAA, mínimo 75%, teto 2,1 MP; forte com MSAA, mínimo 70%. Falta medir com a aba dele fechada]** **Qualidade da cidade (pedido em 2026-11-24, "depois a gente arruma a qualidade").** Os pixels piscam: sem
     antisserrilhado na placa integrada (`qualidade.ts`, amostras 0), resolução que cai até 55% (`criarEscala(20, 0.55)`
     em `iniciar.ts`) e casas da coroa menores que um pixel. Opções já levadas a ele: (A) qualidade primeiro, (B)
     meio-termo com mínimo 75% + FXAA (recomendado), (C) fluidez primeiro; e esmaecer na névoa as casas de longe.
     Comparar com vídeo, não print.

   Os itens h a k (e também m e n, abaixo) são próximos passos, mas o como se decide JUNTO com ele (pedido de
   2026-11-18: "podemos deixar pra depois pra arrumarmos juntos"). Não construir sozinho; levar perguntas ou opções
   baratas para ele ver.
   - h. **Formas de a pessoa interagir mais "sem parecer uma longa cutscene".** Sugestão: `/grilling`.
     - Como está: a pessoa só rola a página (adianta o filme; na Terra, apaga as cidades), e a câmera responde de
       leve ao mouse (nunca testado por agente).
     - Direção do projeto (Gabriel, adotada): não é fita de scroll, não é jogo com objetivo, não é só animação; "a
       pessoa pode fazer ou não fazer, e o que ela faz afeta o mundo".
   - i. **Som.** Como está: o site não tem som nenhum (ticket 10). Som de fora só com licença conferida e crédito.
   - j. **Uma forma de mostrar os projetos.** Como está: a galeria só existe em `/rascunho`. A base escolhida pelo
     Gabriel é `esbocos/17-camadas.html?v=2`; os projetos são Astros, Desenrolando, FarmFeed e Aula Mais Longa.
   - k. **Mudar a luz que vem de fundo na parte inicial.** Ainda não olhado por agente: confirmar com ele qual luz é
     (um print do momento ajuda).
   - l. **[Feito em 2026-11-24/25: logotipo no cabeçalho, 17 px, alt ASTROS]** **A logo no "O" de ASTROS.** Como está: a marca no alto à esquerda é texto (`MARCA = 'ASTROS'` em
     `src/textos/frases.ts`, `<h1 class="sites-marca">` em `src/pages/index.astro`). A logo está fechada desde
     2026-11-12 (o eclipse "Atrás, com pontas" é o O; ver "Logo" no `CLAUDE.md`) e os arquivos prontos estão em
     `logo/final/` (logotipo em SVG claro/escuro, com e sem fundo), mas nenhum foi levado para `public/`.
     - Conferir no tamanho pequeno do cabeçalho: o símbolo completo pode virar borrão; o favicon usa uma versão
       simplificada abaixo de 48 px. O texto "ASTROS" tem de continuar legível para leitor de tela e busca.
   - m. **Ver sobre o "Conversar pelo WhatsApp" no canto superior direito** (decidir junto: manter, mudar ou tirar).
     - Como está: link de texto fixo no alto à direita, o tempo todo (`src/textos/regua.ts`, `CONTATO`).
     - Para pesar: a lista "evitar" do projeto tem "WhatsApp flutuante" (o link atual é texto no cabeçalho, não o
       botão flutuante, mas fica sempre na tela). E o número tem 8 dígitos depois do DDD (+55 48 9178-7616);
       celular no Brasil tem 9: confirmar o número antes de ir ao ar.
   - n. **Ver a forma de navegar no site: scroll ou outra forma** (decidir junto; anda junto com o item h).
     - Como está: o filme anda sozinho e rolar adianta (`/` tem 980lvh: os primeiros 460 adiantam a entrada, os 520
       seguintes apagam as cidades na Terra).
     - Direção do projeto (Gabriel, adotada): "não é fita de scroll". O Guilherme já testou outras formas no
       protótipo da abertura (2026-11-13 a 11-18: filme, rolagem, gesto, cortina, bolinha; ver `VEREDITOS.md`); a
       bolinha chegou ao site e saiu a pedido dele.

**2. Propostas de desempenho, sem decisão:**
   - Escolher o nível de qualidade medindo a máquina nos ~3 s em que o site genérico fica parado, em vez de
     adivinhar pelo nome da placa. Isso também resolve o Firefox e o Safari, que informam um nome genérico.
   - Meio-termo de nitidez: a resolução nunca abaixo de ~80% e o antisserrilhado leve de volta na placa integrada,
     aceitando 35 a 45 quadros por segundo. Com a folga dos itens de 2026-11-19, ficou mais viável.

**3. Do Gabriel, ainda em aberto** (detalhe na seção de 2026-11-15, abaixo):
   - Terra: água com uma cor só e sem relevo (em 2026-11-18 só o brilho foi acertado); atmosfera sem cores e fades
     escuros; falta comparação de escala (satélites ou a lua); o planeta ainda "parece argila".
   - Entrada: "não tá bonito ainda". As casas e a transição estão no item 1.
   - Ainda só no `/rascunho`: o close na estrela, a galeria e a saída para o WhatsApp.
   - Tickets parados: publicação com domínio (11), o que fica fixo na tela (14), texto (15), celular (16). Som (10)
     e interação (13) estão nos itens 1i e 1h.

**4. Nunca testado:**
   - Placa de vídeo dedicada (o nível alto só foi medido nesta máquina), celular de verdade, Safari e Firefox.
   - Visto pelo Guilherme na máquina dele em 2026-11-19 (mouse e rolagem de verdade). Os demais itens de "Nunca
     testado" abaixo continuam valendo.

**5. Antes de ir para o ar:** a lista "Antes de ir para a `main` ou para o ar", abaixo. Nada foi publicado.

---

## Estado em que o Gabriel parou (2026-11-15)

O que ainda não está bom, o que é risco e o que nunca foi testado, no ponto em que o trabalho parou. As falas do
Gabriel estão entre aspas; o resto é observação de agente e está marcado assim. Histórico completo das falas em
`VEREDITOS.md`; o caminho até aqui, no fim do `HANDOFF.md`; as decisões, em `.scratch/site-completo/map.md`.
Neste trecho, `/` quer dizer o rascunho antigo, que hoje está em `/rascunho`; o `/inteiro` daqui é o `/` de hoje.

## O que existe e como abrir

- `npm ci`, depois `npm run dev`, e abrir:
  - `http://127.0.0.1:4330/inteiro`: a experiência nova de ponta a ponta. Abre num site de contabilidade, recua
    para a parede de sites, vira cidade, sobe até a órbita e entrega para a Terra; dali o scroll apaga as cidades e
    o céu acende.
  - `http://127.0.0.1:4330/sites`: só o trecho dos sites até a órbita.
  - `http://127.0.0.1:4330/regua`: só a Terra (a "régua", o trecho que serve de medida de qualidade).
  - `http://127.0.0.1:4330/`: o rascunho antigo (parte 1, galeria e saída), mantido como referência das ideias.
- Para congelar um momento: `?t=<segundos>` nos sites; `?apaga=0..1` na régua; `?nivel=alto|medio|baixo` nas duas.
- Código novo: `src/regua/` (a Terra), `src/sites/` (os sites e a cidade), `src/pages/inteiro.astro` (a junção).
  O rascunho antigo continua em `src/cena/` e `src/galeria/`.
- Briefs que geraram cada trecho, com todas as voltas: `design/briefs/`.
- Quadros de design aprovados no caminho: `referencias/regua-quadros/`, `referencias/parte-1-quadros/`,
  `referencias/sites-genericos/`. As referências de Terra que o Gabriel salvou: `referencias/terra-referencias-do-gabriel/`.

## O que o Gabriel disse por último (2026-11-15, vendo a página única)

- "A água ainda tá meio ruim: a iluminação e relevo da água tá 0, além de a cor ser só 1."
- "Não ter a atmosfera com cores e fades (nesse caso escuros)."
- "Falta os satélites de comparativa de escala, ou talvez até a lua, não sei."
- "A transição entre os 2 tá ruim."
- "Não faz mais alterações." O trabalho parou aqui por decisão dele.

Antes, no mesmo dia: o planeta "ficou muito melhor, mas ainda parece algo sólido feito de argila, até a água; a
iluminação tá bem melhor"; os sites "não tá bonito ainda"; "as casas precisam melhorar muito todavia".

O crivo dele para bonito (2026-11-14): primeiro o detalhe e a forma das coisas; depois cor, profundidade,
iluminação, efeitos (névoa, entradas e saídas suaves) e perspectiva. "É sobre beleza, não sobre RTX e ray tracing."

## O que falta, por trecho

### A Terra (`/regua`)

Dito pelo Gabriel:

1. Água: sem iluminação e sem relevo; uma cor só.
2. Atmosfera: faltam cores e fades escuros.
3. Escala: faltam os satélites como comparação de tamanho, ou talvez a lua.
4. O planeta ainda parece uma peça sólida de argila.

Observado por agente (nos prints e nos relatórios dos agentes que construíram):

- Ao longe, o reflexo no mar vira um tapete de pontos regulares, artificial.
- Nuvens de perto são montes arredondados; não chegam às torres com sombra comprida das referências dele.
- Terra firme é quase uma massa escura só: mata e campo mal se separam; nenhum rio aparece brilhando.
- Os satélites existem no código (4, pequenos, cruzando o quadro), mas são pontos de 2 pixels: não servem de
  comparação de tamanho como ele pediu.
- No celular as nuvens tomam quase metade do primeiro quadro.
- A luz sobre a terra está em 3,7% no começo (o alvo da revisão de design era 3%).

### Os sites e a cidade (`/sites`)

Dito pelo Gabriel: "não tá bonito ainda"; "as casas precisam melhorar muito".

Observado por agente:

- A virada (site virando luz) ainda mostra "dentes" escuros convergindo no horizonte. Não foi resolvida.
- O quadro acima das nuvens é turvo: chão marrom com nuvens cinzas.
- A câmera passa alta sobre a cidade; as casas não parecem grandes. Vitrines e algumas casas estouram de claras.
- Atravessar a camada de nuvens é um clarão branco chapado, curto, que ninguém olhou depois da última mudança.
- A passagem da cidade inventada para as luzes reais não acontece debaixo das nuvens, como o design sugeriu.
- O site de abertura é uma imagem, não HTML: foi o jeito de bater com o azulejo em que ele se transforma. Leitor de
  tela não lê o conteúdo dele (ele é decorativo de propósito, mas vale revisar).

### A transição entre os dois (`/inteiro`)

Dito pelo Gabriel: "a transição entre os 2 tá ruim."

Como funciona hoje (observado por agente): são duas cenas em dois canvas. Aos 40,5 s a Terra aparece por cima do
trecho dos sites com uma fusão de 1,6 s. A costa e São Paulo ficam no mesmo lugar nos dois, mas o lado dos sites
termina mais claro, com as cidades estouradas e nuvens chapadas; a Terra é mais escura, com brilho macio e nuvens
com volume. Lê como um escurecimento, não como um movimento só. É a mesma causa da costura do rascunho antigo: dois
motores de desenho e uma fusão entre eles.

### O que ainda nem começou

- A estrela e o close, a galeria com os quatro projetos (Astros, Desenrolando, FarmFeed, Aula Mais Longa), a
  semente e a saída para o WhatsApp só existem no rascunho antigo (`/`). Tickets 09 e os trechos "ainda não
  especificados" do mapa.
- Som (ticket 10), publicação com domínio e hospedagem (ticket 11), o que a pessoa faz na parte 1 além de rolar
  (ticket 13), o que fica fixo na tela (ticket 14), texto e letra (ticket 15), celular (ticket 16).
- O medidor de quadros que baixa a qualidade sozinho foi escrito e testado em separado (teste de modelos), mas não
  está ligado ao site; cada trecho tem hoje um medidor próprio e simples.

## Riscos

- Carga: o nível alto da Terra leva cerca de 11 segundos para aparecer nesta máquina (montagem do shader). Já
  chegou a levar mais de 3 minutos antes de um conserto. Em máquina mais fraca não foi medido.
- Peso baixado, medido pelo agente da Terra: 7,78 MB no nível alto, 5,10 MB no médio, 2,91 MB no baixo. O trecho
  dos sites soma cerca de 2,0 MB (conta do agente, não medição no navegador). A página única baixa os dois.
- Memória de vídeo estimada da Terra no nível alto: 183 MB. Um celular pode recarregar a aba por falta de memória.
- Velocidade só foi medida numa RTX 3050 de notebook (nível alto em tela retina: 66 a 80 quadros por segundo). Nada
  foi medido em placa integrada nem em celular.
- Dois motores de desenho na página única: além da costura, é memória e bateria em dobro durante a troca.
- O número de 3 ms usado para reconhecer o iPhone em economia de bateria (no medidor de quadros) nunca foi medido
  num iPhone.
- O limite de uso da conta cortou os agentes seis vezes em dois dias; várias entregas foram retomadas no meio.

## Nunca testado

- Celular de verdade (toque, tela em pé, memória). Só emulação de tamanho.
- A resposta da câmera ao mouse: o navegador sem janela dos agentes não tem ponteiro. Só o Gabriel viu.
- Safari, Firefox, placa integrada.
- Os caminhos de "menos movimento" e "sem WebGL" depois das últimas mudanças (foram escritos; nos sites nunca rodaram).
- O percurso inteiro de `/inteiro` ao vivo só foi rodado uma vez por agente, com salto de scroll simulado.
- Em `src/regua/embutir.ts`: desligar, religar, desmontar e os valores devolvidos por `camera()`.
- Relâmpagos, nuvens andando, faíscas do mar e cintilação das estrelas: só se veem assistindo; não aparecem em print.
- Redimensionar a janela cruzando 720 px de largura (os sites pedem recarregar).

## Material de fora e licenças

Crédito de tudo o que vai ao ar: `public/ativos/CREDITOS.md`.

- NASA (luzes Black Marble, chão Blue Marble, nuvens, mapa de estrelas Deep Star Maps): anotado como domínio
  público; a página de cada um não foi relida na última volta.
- Relevo: NOAA ETOPO 2022, CC0, lido na página da fonte. Ressalva: o serviço usado junta vários modelos de relevo
  e não está escrito que sobre a América do Sul ele entrega o ETOPO 2022.
- Estrelas: o catálogo Hipparcos da ESA foi descartado (licença só para uso não comercial); as estrelas vêm do mapa
  da NASA.
- Fotos dos dez sites genéricos: Wikimedia Commons, CC0 ou domínio público, sem rosto; lista em
  `referencias/sites-genericos/CREDITOS.md`.
- Os nomes das dez empresas dos sites genéricos são inventados. A busca na web não achou empresa com esses nomes,
  mas não houve consulta de marca no INPI nem de CNPJ. Vale conferir antes de publicar.
- As quatro imagens de referência de Terra que o Gabriel salvou são de terceiros, sem licença conferida. Estão em
  `referencias/` só para estudo e não podem ir ao ar.

## Antes de ir para a `main` ou para o ar

- Revisão de segurança e de código numa conversa nova (regra do Gabriel para mudança grande), e pull request.
- `astro.config.mjs` ainda aponta para `https://example.com`; não há domínio, hospedagem, imagem de
  compartilhamento nem contagem de visitas (ticket 11).
- Confirmar que o link do WhatsApp abre a conversa certa (o número tem 8 dígitos depois do DDD).
- A pasta `.claude/worktrees/` (cópias de trabalho dos agentes) não está no `.gitignore`. Não usar `git add -A` na
  raiz sem tirá-la; ela não foi versionada.

## Como desfazer

O código novo está todo em pastas próprias. Apagar `src/regua/`, `src/sites/`, `src/pages/regua.astro`,
`src/pages/sites.astro`, `src/pages/inteiro.astro`, `src/textos/regua.ts`, `src/textos/sites.ts`,
`public/ativos/regua/`, `public/ativos/sites/` e `scripts/regua/` devolve o projeto ao rascunho antigo.
