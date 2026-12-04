# HANDOFF: Astros (append-only)

## 2026-10-16: contrato de design + esboço 01
- Feito: contrato aprovado por Gabriel (CLAUDE.md "## Design system", src/styles/global.css @theme,
  design/tokens.json via design-capture --init-tokens, design/decisoes.md).
- Feito: esbocos/01-estrela-supernova.html (atos 1 e 2). Three.js 0.160 via CDN, shaders proprios, bloom.
  Verificado no Chrome: sem erro no console; amostragem de pixels por estado do scroll (repouso ~5% da tela
  clara, flash ~43%, gas final cobrindo ~20% da tela).
- Ajustado: primeira versao estourava (halo cobria 1/3 da tela, colapso 50% branco); halo e bloom reduzidos.
- Proximo: Gabriel reage ao esboço 01; depois esboço 02 (nebulosa que o mouse empurra).
- Rodar: na pasta esbocos/, `python -m http.server 4799` e abrir http://127.0.0.1:4799/01-estrela-supernova.html

## 2026-10-16: esboço 01 v2 (feedback do Gabriel)
- Gostou: estilo, o po do final, o som. Nao gostou: estrela clara demais, cor, camera travada no centro,
  efeito demais em volta.
- Feito: estrela gigante azul de brilho contido; camera orbital (hover gira ate ~26 graus, scroll da meia volta);
  estrela no terco direito (celular: terco de cima); sem raios/coroa; poeira rala que so acende perto do mouse;
  bloom menor. Contrato atualizado (tokens estrela-azul/estrela-branca, decisoes.md, CLAUDE.md).
- Verificado: console sem erro; tela clara no repouso caiu de 5% para 0,1%; cor dominante azul; hover move o
  enquadramento. Gabriel ainda nao viu a v2.

## 2026-10-16: esboço 02 (atos 1 a 3 em sequencia)
- Gabriel aprovou a v2 do 01 ("ficou muito bom").
- Feito: esbocos/02-nebulosa.html, gerado a partir do 01 (1000vh). Nebulosa volumetrica por raymarch em
  resolucao reduzida (45%, adaptativa abaixo de 40 fps); rastro do mouse abre tunel no gas (alinhado a
  linha de visao) que se fecha em ~5s; vento no som segue a velocidade do mouse; frase do ato 3; giro final
  que achata o gas (ponte para a galaxia).
- Corrigido no caminho: 1a versao era um veu rosa em 100% da tela (media 119/255); agora 35-46% acesa e
  22-35% escura. Empurrao esferico nao aparecia; virou tunel (brilho da regiao 31 para 18, volta a 30 em 7s).
- Verificado: console sem erro; 43-54 fps no desktop do Gabriel. Nao testado em celular.
- Proximo: reacao do Gabriel ao 02; depois esboço 03 (galaxia com projetos como estrelas).

## 2026-10-16: esboço 03 (atos 1 a 4)
- Gabriel aprovou o 02 ("gostei da ideia da areia"). Interpretado: o po/particulas que o mouse empurra.
- Feito: esbocos/03-galaxia.html (1400vh). Galaxia de areia: 70k graos (25k no celular) saem da nebulosa e
  assentam em 2 bracos (espiral logaritmica, rotacao diferencial); mouse abre tunel na areia; camera sobe.
  4 projetos como estrelas (DOM <a> posicionado por transform, alvo de 48px, rotulo no hover e no foco);
  olhar um projeto desacelera a galaxia; nota musical por projeto com som ligado.
- Verificado: console sem erro; 4 projetos dentro da tela; rotulo aparece no foco; desaceleracao medida
  (12px vs 41px em 2s). FPS medido 15-17, mas o 02 tambem caiu para 14-18 no mesmo momento (antes 43-54):
  maquina carregada na hora do teste, nao conclusivo. Celular nao testado.
- Pendente com Gabriel: prints/URLs dos projetos; confirmar se "areia" era isso.
- Proximo: esboço 04 (buraco negro + lente gravitacional no contato = ousadia).

## 2026-10-16: esboço 04 (plano-sequencia completo, atos 1 a 5)
- Gabriel aprovou o 03 ("ta legal").
- Feito: esbocos/04-buraco-negro.html (1800vh). Atos 1-4 rodam nos primeiros 80% do scroll (s = scroll/0.8),
  ato 5 nos ultimos 20% (sb). Lente gravitacional como ShaderPass antes do bloom: tracado de raio por pixel
  (aproximacao de Schwarzschild), disco de acrecao com Doppler, sombra do horizonte. Placa de texto
  "O SEU COMEÇA AQUI" (CanvasTexture) atras do buraco, entortada pela lente. CTA "Chamar no WhatsApp" no DOM.
- Corrigido no caminho: 1a versao estourou (tela 100% branca, media 212/255): areia empilhava no centro e
  o disco enchia a tela. Areia agora some ao cair; Rs final 0.42 e camera em 10; bloom reduzido 75% no ato.
- Verificado: console sem erro; mapa de pixels mostra sombra preta + anel de fotons + faixa do disco; hover
  muda a lente; CTA visivel e clicavel no fim. Leitura das letras entortadas NAO verificada (so pixels).
- Pendente: numero do WhatsApp, URLs/prints dos 4 projetos, teste em celular, fps com a maquina livre.

## 2026-10-16: esboço 05 (final em horror cosmico)
- Feedback do Gabriel no 04: hover (tunel na areia) sem graca; buraco negro pequeno, travando, letras
  ilegiveis, "nao e pra parecer Interstellar, e pra ser quase cosmic horror"; chegada brusca e sem viagem;
  nebulosa precisa ser mais cheia e arenosa.
- Feito no 04: nebulosa mais arenosa (60k graos, mais claros, fluindo; gas volumetrico mais fraco e em 28% de
  resolucao).
- Feito: esbocos/05-horror.html (2100vh; ato 5 = 30% do scroll). Vento na areia (empurra + redemoinho +
  arrasto + brilho); viagem em espiral ate o plano da galaxia com FOV abrindo; efeito vertigo; buraco cresce,
  respira, segue o cursor, devora a areia de dentro para fora; disco em brasa; dessatura e vinheta; tritono
  + batida; escuridao total e silencio; contato grande no DOM. Placa de texto entortado removida.
- Verificado (pixels): saturacao cai 12,9 para 8; sombra ocupa ~2/3 da tela em sb 0.57; tela 100% preta no
  fim; contato chega a opacidade 1; vento muda a regiao 25%. Console sem erro.
- ACHADO: GPU desta maquina e Intel Iris Xe (integrada). Com varias abas de esboço abertas, ate o 01 caiu
  para 2 fps. Parte do "travando" pode ser isso. Producao precisa de modo leve para GPU integrada.
- Pendente: ok do Gabriel na nova ousadia; numero do WhatsApp; URLs/prints; celular; fps com maquina livre.

## 2026-10-16: esboço 06 (descartado) e 07 (colisao de galaxias)
- Feedback: refazer o buraco negro, "mais grandioso"; hover do 05 "joga tudo pra fora" (antes so movia a
  areia); a nebulosa granulada (gas volumetrico do 02/03) era o "arenoso" bom.
- 06-buraco-negro-grandioso.html: disco volumetrico + jatos polares, maior que a galaxia. Estourou (28% da
  tela branca) e Gabriel mudou a direcao no meio: descartado, mantido so como referencia.
- Nova direcao do Gabriel: duas galaxias colidem e formam um buraco negro gigante que nao se ve inteiro, com
  hover e o botao chamar.
- Feito: 07-colisao.html. Problema de tres corpos restrito (Toomre e Toomre 1972) num Web Worker ao abrir a
  pagina: 2 nucleos com atrito dinamico + 16k graos (8k no celular), 96 quadros numa DataTexture (texelFetch);
  o scroll escolhe o quadro (reversivel). Hover volta a so mover a areia (+ arrasto). Nebulosa granulada
  restaurada a forca do 03. Lente do 06 com 120 passos, brilho reduzido, resolucao 60% durante o ato.
  Hover no CTA acende o disco e acelera o giro + batida grave.
- Verificado: simulacao no Node em 0,87s, fusao em 63% da animacao, ~48% dos graos em caudas (ate 147
  unidades; galaxia tem 9). No Chrome: console sem erro, worker concluiu; final mostra sombra enchendo a parte
  de baixo + arco de luz no topo (media 38/255); contato chega a opacidade 1. Primeira versao estourava no
  final (camera dentro do disco): camera subiu (pitch 0,3) e disco a metade do brilho.
- NAO verificado: o meio da colisao (maquina a 1-2 fps durante os testes, ate o 01 a 2 fps: GPU Intel Iris Xe
  carregada, provavelmente esboços abertos no navegador do Gabriel). Celular.
- Pendente: ok na ousadia nova; numero do WhatsApp; URLs/prints; perf com a maquina livre.

## 2026-11-09: esboço 08 (prologo: template falso que vira a estrela)
- Ideia do Gabriel: mostrar "site generico vira site personalizado" em vez de afirmar. Aprovado como prologo
  (Q4 da roda de design): o site abre com cara de template de agencia e isso desaba sozinho na estrela do ato 1.
  O template e a tela de carregamento. Excecao ao contrato AINDA NAO escrita em decisoes.md/CLAUDE.md.
- Feito: esbocos/08-prologo.html = copia do 07 (07 intacto) + overlay DOM (HTML/CSS puro, fonte de sistema,
  azul generico, texto em portugues; aria-hidden + inert). Sequencia automatica, sem scroll: template visivel
  no minimo 0,8 s; o colapso comeca quando a cena 3D avisa que desenhou o 3o quadro e informa a posicao real
  da estrela na tela; scroll travado so durante o prologo; ao fim o overlay e removido. So transform e opacity.
- 4 variacoes pela URL (sem interface): ?v=1 succao (padrao; blocos puxados em curva, em cascata), ?v=2 implosao
  (a pagina inteira encolhe girando + clarao), ?v=3 desmonte (blocos soltam, flutuam, sao puxados), ?v=4 apagao
  (pedido do Gabriel: "dificil ver estrela com tanta luz de poste"; a luz do template pisca 2 vezes e apaga,
  escuro por ~0,2 s, a estrela aparece aos poucos; nada e sugado). prefers-reduced-motion: so opacidade (0,4 s).
- Mudou em relacao ao 07: fonte Jost deixou de segurar a primeira pintura; recarregar a pagina volta ao topo.
- Verificado em Chrome headless com a GPU real (Intel Iris Xe, D3D11), 1440x900 e 390x844 com toque emulado:
  primeira pintura ate o fim do prologo 1,86 a 2,19 s (v1 a v3) e 2,40 s (v4); colapso 1,42 s (v4: 1,68 s);
  console sem erro (so favicon 404); roda do mouse nao rola durante o prologo e rola depois; scroll move o
  filme; ponto do colapso = estrela projetada (965,450 no desktop; 195,295 no celular). Sem WebGL: colapsa e
  mostra o aviso. CDN bloqueado: template fica 8 s e sai sozinho (nao prende o visitante).
- ACHADO sobre fps: na aba controlada pela extensao do Chrome os quadros vinham a cada 1000 ms exatos (limite
  que o Chrome aplica a janela fora de foco), enquanto no headless o ato 1 rodou a ~8 ms por quadro na mesma
  GPU. Os "1-2 fps" anotados em 16/10 podem ter sido isso, nao a placa. Medido so no ato 1; hipotese.
- NAO verificado: celular real; janela visivel do Chrome; fluidez a olho; rede lenta (so o caso extremo de
  CDN bloqueado); Safari e Firefox. O movimento precisa do Gabriel assistindo as 4 variacoes.
- Pendente: Gabriel escolher a variacao; texto do template em ingles se o Q1 (bilingue) for aprovado; em rede
  ruim o template feio fica ate 8 s na tela (decidir se racha/avisa antes).
- Rodar: na pasta esbocos/, `python -m http.server 4799` e abrir http://127.0.0.1:4799/08-prologo.html?v=1
  (trocar v=1 por 2, 3 ou 4).

## 2026-11-10: esboço 09 (versao 1: prologo + ceu de cidade + os 5 atos)
- Pedido do Gabriel: "vamos criar essa versao 1", por workflow (heads Fable 5.2 dirigem e revisam, builders
  Sonnet 5.5 constroem em fila), sem revisao de seguranca por ser prototipo.
- Feito: esbocos/09-versao-1.html = copia do 08 + ceu de cidade (clarao que o scroll, o toque ou o mouse limpa;
  camada nova de estrelas finas), apagao como abertura padrao, frases novas. 3 fatias + 1 correcao (a poeira
  em orbita da estrela ficava acesa no ceu lavado). 12 agentes. 01 a 08 nao foram tocados.
- Verificado (Chrome headless, GPU real Intel Iris Xe, 1440x900 e 390x844 com toque): console sem erro;
  prologo ate o fim em 2,21 a 2,29 s no desktop e 2,22 a 2,25 s no celular (limite 2,5 s); 30 de 33 criterios
  passaram. Os 3 reprovados: 2 por erro da propria especificacao (ponto de medida em cima do disco; contagem
  de estrelas) e 1 por criterio mal escrito (as fatias 2 e 3 tinham que mexer fora do modulo). Revisao final
  dos dois heads: 0 bloqueios.
- Os heads avisaram (nao bloqueia, e para o Gabriel julgar): a estrela velada le como planeta ou lua de pedra,
  pior no celular (75% da largura); clarao timido na metade de cima ("neblina marrom no pe da tela"); a cena
  e curta (cerca de 1,5 s de scroll); a multidao de estrelas e discreta; o respiro de convite quase nao se ve;
  no desktop uma varrida casual de mouse entrega o ceu inteiro.
- Herdado do 08, visto agora: clarao da supernova em forma de caixa; halos quadrados nas estrelas de projeto
  e na colisao; no final a marca e o botao de som ficam ilegiveis sobre o arco claro; final claro demais no
  celular (media 81 de 255).
- NAO verificado: custo real de GPU por quadro (as medicoes sairam inconclusivas; sem sinal de piora), celular
  real, Safari, Firefox, fluidez a olho, hover nos projetos e no botao do contato.
- Contrato atualizado: design/decisoes.md (secao "Roda de design de 2026-11-09 e 10"), CLAUDE.md (estado e
  excecao do prologo), GLOSSARY.md criado. Nota no vault: wiki/projects/astros-site.md.
- Pendente com Gabriel: reagir ao 09; escolher a abertura; aprovar ou derrubar os padroes listados em
  decisoes.md; idioma; regua de desempenho; ok no contato dentro da sombra.
- Rodar: `python` deste terminal e so o atalho da Microsoft Store. Usar
  `C:/Users/gabri/Workspace/ClaudeCode/venv/Scripts/python.exe -m http.server 6531 --bind 127.0.0.1` na pasta
  esbocos/ e abrir http://localhost:6531/09-versao-1.html

## 2026-11-10: esboço 10 (so a entrada, 3 versoes, sem 3D)
- Reacao do Gabriel ao 09: gostou da entrada, mas curta demais, sem animacao, sem passagem para o resto; o poste
  nao aparece; site "vazio" (uma coisa de cada vez, partes sem objetivo, ex. nebulosa; animacao bonita que nao
  faz nada). Qualidade grafica fica para depois. Falta a galeria. Sem workflow: prototipo direto e barato.
- Feito: esbocos/10-entrada.html (HTML + canvas 2D, sem Three.js). ?v=a os vicios acendem sozinhos (faixa,
  cookies, WhatsApp, pop-up) ate a pagina queimar, e cada peca vira luz de cidade; ?v=b a camera se afasta e o
  site e um entre milhares iguais, que viram a cidade acesa; ?v=c o visitante apaga o site peca por peca.
  Depois, rolar ou mexer o mouse apaga a cidade e limpa o ceu. ?t= congela o relogio, ?limpo= forca o ceu.
- Verificado: cada estado renderizado no Chrome headless a 1280x800 (capturas conferidas). NAO verificado:
  celular (a ferramenta de captura nao desce de ~500 px de largura), fluidez a olho, Safari, Firefox.
- Pendente: Gabriel escolher a versao assistindo; depois ligar a entrada escolhida ao filme.

## 2026-11-10: esboço 11 (do site ao planeta, 2 versoes)
- Gabriel escolheu a versao B do esboço 10 ("genial": todos os sites iguais viram luz de cidade), achou a
  passagem ruim e descreveu o plano: embaixo o semicirculo da Terra a noite com as luzes, em cima o espaco
  lavado de luz; apaga a luz de baixo, acende a de cima (estrelas); close numa estrela. Planeta super realista.
  Os atos antigos "nao tem nada a ver com nada". Pediu para eu explicar o que penso ANTES de prototipar.
- Feito: esbocos/11-planeta.html. Um recuo so: site -> parede de sites -> (?v=1: a grade vira ruas de uma
  cidade, que vira mancha) ou (?v=2: direto) -> Terra a noite vista da orbita, partindo de cima de Sao Paulo.
  Planeta em Three.js com o mapa real de luzes noturnas (esbocos/ativos/, origem em CREDITOS.md). Gesto apaga
  as cidades em onda e acende as estrelas; continuando, a camera fecha numa estrela azul. Fim do esboço ali.
- Verificado: Chrome headless com a GPU real (Intel Iris Xe), 1280x800 e 390x780: console sem erro (so favicon
  404), quadros principais das duas versoes conferidos a olho. Corrigido no caminho: fundo cinza no desktop
  (cor de limpeza codificada duas vezes com o EffectComposer; resolvido com scene.background).
- NAO verificado: fluidez a olho e quadros por segundo, celular real, Safari, Firefox, rede lenta.
- Tosco e conhecido: cidade da v1 pixelada; luzes do planeta borradas no comeco do recuo (mapa de 2048 px);
  close na estrela e so um disco azul; tudo roda por tempo, nao por scroll, ate o planeta parar.
- DEFAULT sem aprovacao: os atos antigos (supernova, nebulosa, colisao, buraco negro) ficam fora deste esboço;
  depois do close a estrela abriria o primeiro projeto (galeria) e a venda seria "A proxima e a sua".

## 2026-11-10 (fim do dia): PASSAGEM DE BASTAO. Leia isto primeiro.

### Onde estamos
- A direcao de outubro (filme de 5 atos) foi suspensa por Gabriel. O site agora e: site generico -> parede de
  milhares de sites iguais -> cidade a noite -> Terra a noite vista da orbita -> o visitante apaga as cidades e
  as estrelas acendem -> close numa estrela (PARTE 1) -> ponte, pergunta, oficio, portfolio com o processo,
  equipe e venda (PARTE 2).
- Referencia de comportamento aprovada: `esbocos/11-planeta.html?v=1`. Prints em `referencias/parte-1/esboco11-*.png`.
- Decisoes: `design/decisoes.md` (ler as tres ultimas secoes). Vocabulario: `GLOSSARY.md`. Briefs: `design/parte-1.md`
  e `design/parte-2.md`. Nota no vault: `wiki/projects/astros-site.md`.

### O que foi disparado e pode estar pela metade
- Um agente foi encarregado do design real da parte 1, comecando o projeto Astro na raiz (package.json, src/,
  public/). Se existir projeto pela metade na raiz, veio dele; a entrada dele neste arquivo diz o estado.
- Um agente foi encarregado de levantar os quatro projetos do portfolio em `design/portfolio-material.md`, com
  prints em `referencias/portfolio/`. Se o arquivo nao existir, o levantamento nao terminou.

### Como o Gabriel trabalha (aprendido nesta sessao; vale mais que qualquer plano)
- Ele decide OLHANDO. Antes de construir, explicar em texto curto o que penso; depois esboco barato; ele reage.
- Sem workflow pesado para pergunta de gosto. O workflow de 12 agentes do esboco 09 custou 2 milhoes de tokens
  para cerca de 300 linhas e ele reprovou o custo. Workflow com medicao e revisao so quando o aceite e mensuravel.
- Texto: serio, formal, com autoridade ("damos forma ao que se diz"). Sem humor. Sem frase mistica ou de oraculo.
  A imagem faz a metafora; a frase diz a coisa em si. So UMA frase liga a metafora ao real.
- O horror cosmico e o sentimento do espaco (escala, silencio, escuro) e entra pelo design, nao pelo texto.
- Posicao premium. Ele usa "unico" como pergunta ao cliente, nunca como adjetivo da Astros.
- Qualidade grafica vem depois da ideia, com uma excecao: o planeta precisa ser realista.
- Vereditos dele, com as palavras dele: `C:/Users/gabri/.claude/skills/designer-web/exemplos/README.md`.

### Como rodar e conferir
- Servidor dos esbocos: `C:/Users/gabri/Workspace/ClaudeCode/venv/Scripts/python.exe -m http.server 6531 --bind 127.0.0.1`
  dentro de `esbocos/`, e abrir http://localhost:6531/11-planeta.html?v=1 (o `python` do terminal e so o atalho
  da Microsoft Store). O servidor desta sessao morre com ela.
- Captura sem janela com a GPU real e erros de console: `node scripts/captura.mjs <pasta> <largura> <altura> nome=url ...`
- Esboco 11 aceita `?t=` (congela o relogio), `?g=` (quanto de gesto, em alturas de tela), `?limpo=`, `?zoom=`, `?print`.

### Pendente com o Gabriel
- Ver a parte 1 real quando o agente terminar. Ler o pensamento da parte 2 e reagir.
- Quais projetos entram no portfolio (posicao premium). Equipe: nomes, papeis, fotos. Contato: WhatsApp e e-mail.
- Redacao da ponte ("Como as estrelas, um bom site não pede para ser visto: é procurado."). Idioma (ingles para
  os videos). Se o scroll puxa a camera desde o comeco. Celular de verdade. Git na pasta (hoje nao tem; recomendado).
- Ideia dele para o futuro: cidade mais realista, com postes, talvez imagem completada por IA.

### Nao feito / nao testado
- Nada rodou em celular de verdade, Safari ou Firefox. Fluidez nunca foi julgada a olho por mim (so por print).
- A posicao premium ainda nao foi conferida contra os quatro sites do portfolio.
- A pasta nao tem git: desfazer e apagar arquivo. O Astro.rar e o .txt da raiz sao do Gabriel, nao mexer.

## 2026-11-10: esboco 12 (parte 2, barato) e levantamento do portfolio
- Portfolio decidido por Gabriel: o site da Astros e o projeto principal, com o proprio desenvolvimento
  explicado; ao lado, o Desenrolando; FarmFeed indeciso; cliente grande entra quando existir.
- Levantamento dos quatro projetos em `design/portfolio-material.md`, prints em `referencias/portfolio/`.
  Achado: nao ha site de cliente pagante no ar que prove a posicao premium; so o Desenrolando (do Gabriel)
  sustenta isso na primeira tela.
- Feito por um agente Sonnet a partir do roteiro de `design/parte-2.md`: `esbocos/12-parte-2.html` (HTML e CSS,
  sem 3D): estrela em CSS, tres frases com 250vh cada e 90vh de respiro, portfolio em duas colunas (Astros larga,
  Desenrolando ao lado) com as trocas em "era / virou / por que", lugar vazio, equipe pendente, venda.
  Aceita `?y=0.4` e `?ir=.ato&n=1&dy=800` para print. Prints em `referencias/parte-2/`.
- Verificado: console sem erro; prints de computador e celular olhados (os de `d-port` e `d-troca` por mim).
- NAO verificado: rolagem ao vivo, movimento reduzido, foco do botao, larguras entre 900 e 1100 px, celular real.
- Conhecido: frase 1 perde contraste sobre o brilho azul; coluna da Astros bem mais longa que a do Desenrolando;
  o print do filme antigo traz a frase velha; Desenrolando tem uma imagem so.
- Pendente: reacao do Gabriel ao esboco 12; equipe; contato; frase do que so a FarmFeed tem.

## 2026-11-10: esboco 13 (constelacoes, o mecanismo da galeria)
- Gabriel reprovou a FORMA do esboco 12 (pagina comum): a galeria tem que ser 3D e "super interativa", no mesmo
  mundo da parte 1. Escolheu constelacoes e pediu navegacao: "Voltar para a Terra", "Perspectiva da Terra",
  "Constelacoes", "Dar a volta para o espaco" / "zoom passando pela Terra".
- A descricao de cada projeto e uma historia contada (exemplo dele para o Desenrolando em `design/parte-2.md`).
- Feito por mim: `esbocos/13-constelacoes.html` (Three.js, tosco). Vista Terra (meia-lua, fim da parte 1) ->
  a camera passa por cima da borda do planeta -> ceu com duas constelacoes (Desenrolando e Astros) e o rotulo
  "O proximo espaco esta vazio." -> dentro de uma constelacao o scroll segue a linha ponto a ponto e um painel
  conta aquele momento. A linha do Desenrolando comeca num no em espiral e termina reta. Conteudo no bloco
  PROJETOS do arquivo. Parametros: `?vista=terra|ceu|dentro`, `?k=`, `?p=`, `?print`.
- Verificado: sem erro de console; prints `referencias/parte-2/e13-*.png` (olhei terra, ceu e o ultimo ponto do
  Desenrolando). NAO verificado: a viagem da camera em movimento, arrastar para olhar, toque no celular.
- Aprendido: `scripts/captura.mjs` precisa de caminho ABSOLUTO na pasta de saida (com relativo o Chrome nao sobe).
- Tosco e conhecido: sem placas de vidro nem reflexo; painel de texto e HTML por cima; faltam as imagens das
  primeiras versoes do Desenrolando (estao em `CursoOratória/design/_historico`); textos sao rascunho.

## 2026-11-10 (noite): esboco 14 (observatorio) e a virada de interacao
- Gabriel: quer sair do "video com scroll" ("e o novo basico premium"); achou o esboco 13 "chato"; aceitou o gesto
  de apagar como jeito de contar o processo DENTRO da galeria; a galeria e "um espaco em que a pessoa consegue se
  mover e fazer coisas"; trouxe o observatorio e o telescopio; aprovou a descricao ("consigo visualiza-la muito
  bem"). Fim do site: sem explosao nem buraco negro; um espaco vazio para a pessoa ter o proprio. Palavras dele em
  `VEREDITOS.md` (agora os vereditos moram la, regra nova do CLAUDE.md global).
- Feito por mim: `esbocos/14-observatorio.html`, bloco tosco em Three.js + canvas 2D. Chegada: estrela na ocular,
  a camera recua e a pessoa esta na cupula. Sala redonda que gira (arrastar, setas, roda) com 3 telescopios:
  Desenrolando, Astros e um sem nome. "Olhar pelo telescopio" leva a ocular: imagem embacada e cheia de luzes
  genericas; o foco (roda do mouse, arrastar, setas ou o controle) tira uma camada por vez, cada uma com o que
  saiu e o que significava; em foco sobra a constelacao do projeto. O telescopio sem nome mostra ceu vazio, a
  pergunta e o botao. Conteudo no bloco TELESCOPIOS. Parametros: `?vista=sala|ocular`, `?k=`, `?foco=`, `?print`.
- Verificado: sem erro de console; prints `referencias/parte-2/e14-*.png` (olhei a sala e tres etapas de foco).
- NAO verificado: a chegada em movimento, o giro da cupula, o foco pelo toque, celular de verdade.
- Erro meu registrado: sobrescrevi o `VEREDITOS.md` que outra sessao tinha criado, sem ler. Restaurei a secao
  copiada a partir do arquivo da skill e acrescentei o resto.
- O agente da parte 1 real foi interrompido quando a sessao fechou e foi mandado continuar; se nao houver entrada
  dele abaixo, nao terminou. A parte 1 dele usa scroll do planeta em diante; Gabriel quer sair do scroll como
  motor, entao o brief `design/parte-1.md` precisa ser revisto com ele antes de dar a parte 1 por pronta.

## 2026-11-10: parte 1 real (do site generico ate o close na estrela), projeto Astro comecado
- Pedido do Gabriel: "faca o design real agora dessa primeira parte. Deixe tudo muito coeso, muito bonito, muito
  foda." Brief: `design/parte-1.md`. Mesma sequencia, mesmas tres frases e mesmas ideias do esboco 11.
- Feito: projeto de verdade na raiz (Astro 7.3.3 + Tailwind 4.3.3 + three 0.187.0, as versoes do BarbeariaDudu).
  `src/pages/index.astro` (a pagina), `src/layouts/Base.astro`, `src/textos/frases.ts` (as frases, num lugar so),
  `src/cena/` com um modulo por plano: `site-generico`, `parede`, `cidade`, `planeta`, `ceu`, `estrela`; mais
  `camera`, `roteiro` (todo o ritmo: tempos da abertura e o que cada tela de scroll faz), `relogio` (tempo, scroll e
  parametros de URL), `espaco` (junta planeta, ceu e estrela), `revelacao` (curva de filme e grao) e `filme` (liga
  tudo). `esbocos/`, `design/`, `GLOSSARY.md` e `CLAUDE.md` nao foram tocados. Em `src/styles/global.css` entrou so
  uma linha de import (o `@theme` esta igual).
- Como ficou cada plano: (1) o site generico e HTML de verdade por cima do filme; (2) cada azulejo da parede e uma
  "foto" do mesmo HTML tirada no tamanho da janela do visitante, entao e a miniatura fiel; a frase 1 fica sobre a
  parede escurecida por uma luz de cena (sem placa); (3) cada site encolhe e vira um poste, e a cidade e desenhada
  por conta, sem imagem, entao nao pixela: postes, ruas, avenidas em trechos, arterias, bairros e vazios; (4) a
  densidade da cidade e o mapa REAL de luzes em volta de Sao Paulo, o mesmo do planeta, por isso a cidade vira a
  mancha de Sao Paulo sem corte; (5) planeta com as luzes reais (NASA Black Marble 2016), borda lisa, ar fino com
  a luminescencia do ceu noturno e o clarao que nasce na borda e lava o ceu; (6) o scroll apaga as cidades em onda
  e o ceu limpa por cima de onde elas apagaram, ate aparecer a Via Lactea real (NASA Deep Star Maps 2020);
  (7) o close: a gigante azul do esboco 07, de ponto ate nao caber na tela.
- Material pronto que entrou (tudo dominio publico ou licenca aberta; origem em `public/ativos/CREDITOS.md`):
  luzes noturnas e base do planeta (NASA Black Marble 2016), ceu (NASA SVS Deep Star Maps 2020), Jost local (OFL).
  Nada do Solar System Scope. Para refazer as texturas: `scripts/preparar-ativos.py` e `scripts/exr-para-bin.mjs`.
- Verificado (Chrome sem janela, `scripts/captura-filme.mjs`, 1440x900 e 390x780): 36 prints em
  `referencias/parte-1/real-*.png`, todos olhados; zero erro e zero aviso de console em todos; `npx tsc --noEmit`
  sem erro; `npm run build` completa e a pagina gerada abriu igual; scroll de verdade conferido (opcao `--rolar`).
  Quadros por segundo no Chrome sem janela a 1440x900: RTX 3050 121 em todos os planos; Intel Iris Xe 94 a 121
  (o pior e a estrela enchendo a tela). A imagem sai igual nas duas placas.
- NAO verificado: fluidez a olho numa janela de verdade (a tela do notebook tem mais pixels que o teste); celular
  real; Safari e Firefox; rede lenta (as texturas somam ~18 MB; sem elas o filme espera na parede); a troca do site
  em HTML pelo azulejo com zoom do navegador diferente de 100%; redimensionar a janela no meio do filme.
- Abaixo do que eu queria: a cidade no zoom medio (prints 06 e 07) ainda tem cara de tecido/malha, e os postes
  recem-nascidos (print 04) sao uma matriz de pontos sem graca, pior no celular; a superficie da estrela de perto
  e correta mas nao e "uau"; o ceu limpo tem um chiado de estrelas fracas; a faixa verde da luminescencia ficou
  um pouco grossa no computador.
- DEFAULT sem aprovacao: abertura de 18,6 s (site parado 2,4 s; frase 1 por ~4 s); rolar durante a abertura adianta
  o filme; pagina com 6,9 telas de scroll depois do planeta (frase 2 de 0 a 1,7; onda de 0,45 a 3,0; frase 3 de 3,35
  a 4,95; close de 5,2 a 6,9); o scroll e reversivel (voltar reacende as cidades); a camera voa 1,9 grau por tela;
  Via Lactea a direita e estrela sozinha no meio-alto; no fim a borda da estrela corta a esquerda (computador) ou o
  alto (celular); luz das cidades em dourado palido, nao no laranja da marca; nada mais escuro que o vazio #05070D;
  porta 4330; `@types/three` e `typescript` como dependencias de desenvolvimento (so tipos e checagem).
- Atencao: uma entrada acima diz que Gabriel quer sair do scroll como motor. Esta parte 1 segue o brief (scroll do
  planeta em diante). Trocar por tempo e mexer so em `src/cena/roteiro.ts` e `src/cena/relogio.ts`.
- O `CLAUDE.md` (secao Estado) ainda descreve a fase de esbocos; nao mexi nele. Vale atualizar.
- Rodar: na pasta do projeto, `npm install` (uma vez) e `npm run dev`; abrir http://127.0.0.1:4330/ . Parar:
  `npx astro dev stop`. Congelar um momento: `?t=7.5` (segundo da abertura), `?g=3.7` (telas de scroll), `?pular`
  (pula a abertura). Print: `node scripts/captura-filme.mjs <pasta com caminho inteiro> 1440 900 nome=url ...`.
- Desfazer: apagar `src/cena`, `src/textos`, `src/layouts`, `src/pages`, `src/styles/parte-1.css`, `public/`,
  `node_modules/`, `package.json`, `package-lock.json`, `astro.config.mjs`, `tsconfig.json`, `.npmrc`, `.gitignore`,
  `scripts/captura-filme.mjs`, `scripts/preparar-ativos.py`, `scripts/exr-para-bin.mjs`, os `real-*.png` e o
  `ref-*.jpg` de `referencias/parte-1/`, e tirar a linha `@import "./parte-1.css";` do `src/styles/global.css`.

## 2026-11-10 (ultima): ESTADO PARA A PROXIMA CONVERSA. Substitui a "passagem de bastao" acima.

Regra do CLAUDE.md global: so e regra o que o Gabriel disse. As palavras dele estao em `VEREDITOS.md`. Tudo o que
esta abaixo marcado como PROPOSTA e de agente e pode ser derrubado.

### O que existe e como abrir
- Parte 1 de verdade: projeto Astro na raiz. `npm run dev`, abrir http://127.0.0.1:4330/ (parar: `npx astro dev stop`).
  `?t=7.5` congela a abertura, `?g=3.7` congela o scroll, `?pular` pula a abertura. Ritmo em `src/cena/roteiro.ts`,
  frases em `src/textos/frases.ts`. Prints em `referencias/parte-1/real-*.png`. Relato do agente: entrada dele
  acima neste arquivo. Gabriel viu e disse que ficou "muuuuito mais foda que o telescopio".
- Esbocos (servidor: `C:/Users/gabri/Workspace/ClaudeCode/venv/Scripts/python.exe -m http.server 6531 --bind 127.0.0.1`
  dentro de `esbocos/`): 11 (referencia de comportamento da parte 1), 13 (constelacoes, "chato"), 14 (observatorio,
  bloco tosco, "ficou bom").

### O site como esta entendido hoje
1. Abertura (Gabriel aprovou): site generico -> parede de milhares iguais -> cidade -> Terra a noite -> a pessoa
   apaga as cidades e as estrelas acendem -> close numa estrela.
2. Galeria (Gabriel aprovou a ideia): um observatorio. Sala redonda que gira, um telescopio por projeto. Na ocular
   a imagem chega embacada e cheia de luz generica; focar tira uma camada por vez e mostra o que ela significava,
   ate sobrar o que so aquele projeto tem. Projetos: Astros (principal, com o proprio desenvolvimento explicado) e
   Desenrolando ao lado; FarmFeed indeciso; cliente grande quando existir.
3. Fim (Gabriel): sem explosao nem buraco negro; "um espaco vazio, para voce ter o seu proprio espaco ali dentro".

### Decisoes abertas, com a PROPOSTA de agente para cada uma
- Passagem da abertura para o telescopio ("nao sei", disse ele). PROPOSTA A (recomendada): depois que as cidades
  apagam, sobra uma unica luz pequena e fria numa montanha: o observatorio, o lugar que alguem construiu para ir
  atras das estrelas. A camera desce ate ele e entra pela fenda da cupula. As frases da ponte, da pergunta e do
  oficio cabem nessa descida. PROPOSTA B (barata): o close na estrela ganha a borda redonda de uma ocular, a camera
  recua e a pessoa esta na cupula (e o que o esboco 14 faz).
- Saida do portfolio para o "faca o seu" (pergunta dele). PROPOSTA: girar a cupula depois do ultimo projeto traz um
  telescopio sem nome, apontado para ceu vazio. Ali nao ha o que tirar: a pessoa responde em poucas palavras o que
  so a empresa dela tem; cada resposta vira um ponto, e os pontos formam a constelacao dela, com o nome da empresa
  na placa do telescopio. O botao "Conversar com a Astros" leva essas respostas na mensagem. Sem banco de dados.
- O gesto do foco: "ainda nao sei certinho mas ta la". Falta decidir se a pessoa VE o que saiu (imagem da versao
  antiga) ou so le.
- Scroll: ele quer sair do "video com scroll". A parte 1 real usa scroll do planeta em diante. PROPOSTA: a abertura
  continua rodando sozinha e a pessoa apaga as cidades com a mao (arrastar sobre o planeta). O agente disse que a
  troca mexe so em `src/cena/roteiro.ts` e `src/cena/relogio.ts`. Nao foi feito.
- Quantos telescopios: ele disse que, se crescer, "faz poder escolher entre varios ou seleciona so os melhores".
- A cidade no zoom medio e o plano mais fraco da parte 1 (parece tecido). Ele ja tinha a ideia de uma cidade mais
  realista, com postes, ate IA para completar a imagem.
- Equipe (nomes, papeis, fotos), contato (WhatsApp, e-mail), idioma, celular de verdade, git na pasta.

### O que funcionou e o que nao funcionou como processo
- Funcionou: explicar a ideia em texto curto, esboco barato feito na conversa, ele reage. E UM agente forte com um
  brief completo e material real (NASA) para o acabamento: foi o que gerou a parte 1 que ele mais gostou.
- Nao funcionou: workflow de 12 agentes com medicao e revisao para pergunta de gosto (esboco 09); pagina comum
  para o portfolio (esboco 12); galeria em que a pessoa so rola e assiste (esboco 13); levar o gosto de texto de
  outro projeto dele para ca.
- Proximo passo sugerido: fechar com ele a passagem e o fim (as duas primeiras decisoes acima) e entao escrever
  `design/parte-2-brief.md` no mesmo molde de `design/parte-1.md`, para um agente fazer o observatorio de verdade.
- Ferramentas: `scripts/captura.mjs` pede caminho ABSOLUTO na pasta de saida. O notebook tem duas placas (Intel
  Iris Xe e NVIDIA RTX 3050); o Chrome escolhe uma. O vault do Obsidian estava desconectado: a nota
  `wiki/projects/astros-site.md` esta desatualizada.

### Correcao do Gabriel depois de ver a parte 1 real (2026-11-10, fim)
- Ele disse: "acho que precisa ir para a estrela"; o que ficou muito bom na parte 1 e "essa sensacao de
  grandiosidade", que ele nao sentiu no telescopio (esboco 14).
- Consequencia: a PROPOSTA A acima (descer da orbita para um observatorio na montanha) fica descartada. A camera
  vai para a estrela, como a parte 1 ja faz. O que ele aprovou do observatorio foi o GESTO (focar para tirar o
  ruido e mostrar o que cada camada significava) e a ideia de um lugar onde a pessoa se move e faz coisas; a SALA
  pequena nao teve a escala.
- Decisao aberta, a mais importante para a proxima conversa: qual e o lugar da galeria que mantem a escala da
  estrela. PROPOSTAS de agente, nenhuma vista por ele:
  1. O instrumento e gigante e esta no espaco, perto da estrela: a pessoa atravessa aneis ou lentes enormes, e
     cada um tira uma camada de ruido do que ela ve.
  2. Nao ha predio: a propria estrela e o lugar. Ela chega envolta em clarao, e o gesto de focar limpa a estrela
     em etapas; cada projeto e uma estrela, e a camera viaja de uma a outra.
  3. O observatorio continua, mas colossal: uma cupula do tamanho de uma montanha, com a estrela enchendo a fenda.
- Criterio que ele deu sem dizer com essas palavras: se a tela nao fizer a pessoa se sentir pequena, nao serve.

### A ideia do Gabriel para a galeria (2026-11-10, ultima mensagem). E DELE, vale mais que as propostas acima.
- A primeira parte ja estabeleceu o "unico" dos sites; a galeria e sobre o unico DA ASTROS.
- Cada projeto e mostrado como o nascimento de uma estrela, e o tipo de estrela reflete o tipo de processo (ou o
  tamanho do trabalho): gigante vermelha que era ana laranja, estrela de neutrons com campo forte, estrela que
  vem de nebulosa, estrela que nasce da colisao de duas. No final, uma "semente".
- Isso substitui as tres propostas de lugar e o observatorio como sala. O gesto de focar e tirar o ruido ainda
  nao foi reencaixado por ele.
- Observacoes de agente para a proxima conversa (nao sao regra):
  - Os atos antigos (nebulosa, supernova, colisao) voltam, agora com funcao. Os esbocos 02 a 07 tem esses
    visuais prontos em rascunho; Gabriel tinha aprovado a nebulosa granulada e a colisao.
  - Estrela jovem sopra para longe a nuvem em que nasceu: e "tirar o que ofusca" acontecendo de verdade, entao o
    gesto de lapidar pode ser a pessoa limpando a nuvem ate a estrela aparecer.
  - A "semente" tem nome real: protoestrela, o nucleo que ainda nao acendeu. Serve para o "faca o seu".
  - Regra dele para o texto continua: a imagem faz a metafora, a frase diz o que aconteceu no projeto.
  - Risco: quatro nascimentos diferentes sao quatro cenas. Comecar por uma.
- Falta ele decidir: que tipo de estrela e cada projeto, e por que.

## 2026-11-10 (depois): galeria como nascimento de estrela, esboco 15

- O que o Gabriel disse nesta rodada esta em `VEREDITOS.md` (secao "galeria: regras da interacao e projetos"). Resumo:
  tres regras da interacao (nao e fita de scroll, nao e jogo com objetivo, nao e so animacao: a pessoa pode fazer ou
  nao fazer e o que faz afeta o mundo); a metafora vem junto com um fato real do projeto; entram FarmFeed e Aula
  Mais Longa; o chat exportado `creative_process.txt` e material importante (fonte da historia do proprio Astros).
- Esboco 15 (`esbocos/15-nascimento.html`): um nascimento por nebulosa com o Desenrolando. Abre direto do arquivo
  (sem servidor). `?v=1` a mao sopra a poeira por onde passa; `?v=2` apertar e segurar; `?e=0..4` congela estados.
  Sem ninguem tocar, a nuvem se desfaz sozinha em cerca de 1,5 min. Prints em scratchpad, nao no projeto. Ele ainda
  nao viu.
- PROPOSTA de agente (nao vista por ele): estrela por projeto, cada uma presa a um fato real. Astros = colisao (o filme
  de outubro e o site generico de novembro); Desenrolando = nebulosa (comecou so com a ideia do fio); FarmFeed =
  gigante vermelha (site que ja existia e foi refeito); Aula Mais Longa = pulsar, estrela de neutrons com campo forte
  e o relogio mais preciso da natureza (o site e cronometrado, a ousadia dele e um relogio). Semente = nucleo que
  ainda nao acendeu.
- PROPOSTA de mecanica (nao decidida): entre projetos, a pessoa e um satelite em orbita (ideia solta dele); dentro de
  cada nascimento, a mao como vento (esboco 15) ou como gravidade. Atencao: em 2026-11-10 ele ja disse que passar o
  mouse como truque "vai ficar chato"; o vento do esboco 15 pode cair nisso.
- Proximo passo: veredito dele sobre o esboco 15 e sobre a mecanica; so depois o brief, curto e focado na interacao,
  para uma visualizacao (pedido dele: "nao tenha muito codigo ou precise rodar muito").

## 2026-11-11: galeria como volume do tempo (esbocos 16 e 17)

- Falas do Gabriel desta rodada: `VEREDITOS.md` (secoes de 2026-11-11). Em resumo: interacao padrao e texto/imagem
  colados reprovados (esboco 15); escolheu o celular como camera, explorar, examinar, mudar o ponto de vista e mexer
  num sistema; texto e imagem real dentro do mundo; o 4D e o tempo como cubo de quadros ou a pera do Hawking; quer
  mover-se de verdade e mover o objeto; quer VER a estrela virar isso. Android, celular ainda sem teste.
- Esboco 16 (`esbocos/16-tempo.html`): volume de prints em CSS 3D girado pelo mouse. Ele disse "nao ta integrado".
- Esboco 17 (`esbocos/17-camadas.html`, abre sem servidor): `?v=1` a estrela azul e agarrada e puxada e se abre em
  fatias (cada fatia uma versao real, desenhada com pontos de luz); `?v=2` a camera sai da estrela e as versoes
  estao no ceu, em camadas de estrelas por profundidade. Voo segurando o botao, mouse e o olhar, W A S D. Pontos
  gerados de prints reais por `scratchpad/pontos.py` em `esbocos/ativos/tempo-pontos.js`; prints dos esbocos
  antigos em `referencias/tempo/`. Ele ainda nao viu.
- Proximo passo: veredito dele entre v1 e v2; depois os outros projetos (FarmFeed, Aula Mais Longa, Desenrolando)
  e como se viaja de um a outro; so entao o brief curto.
- 2026-11-11 (depois): Gabriel escolheu a v2 do 17 ("mais intuitiva") e pediu grandeza. Esboco 18
  (`esbocos/18-grandeza.html`, sem servidor): recuo da estrela ate atras da Terra escura; versoes como aglomerados
  de estrelas que se organizam no painel quando a pessoa chega perto (distorcao mistica) e se soltam quando ela sai;
  painel maior que a estrela; velocidade de voo proporcional a distancia ate a coisa mais proxima; de muito perto
  cada ponto e um sol. Terra embutida em `esbocos/ativos/terra-luzes.js`. Ele ainda nao viu.
- 2026-11-11 (depois): Gabriel explicou a distorcao: e a dobra do espaco-tempo que a estrela cria, que forma as
  imagens, "tudo ser uma coisa so"; quer ela "mais aparente e bem enfeitada" ("nao Interstellar" nao e regra).
  Esboco 19 (`esbocos/19-lente.html`, sem servidor): lente gravitacional exagerada; as versoes estao atras da
  estrela e so aparecem como arcos e aneis em volta dela, com o texto dentro da imagem; o mouse desloca a cabeca e
  desliza os arcos; voo com aceleracao de nave; Terra como horizonte; agarrar a estrela gira a historia. Imagens
  em `esbocos/ativos/tempo-imagens.js`. Ele ainda nao viu.
- 2026-11-11 (depois): Gabriel sobre o 19: "essa distorcao e para conectar, nao e pra influenciar na legibilidade ou
  nas coisas em si". Esboco 20 (`esbocos/20-conexao.html`, sem servidor): a dobra aparece como aneis finos de luz e o
  fundo em redemoinho; cada versao fica plana e nitida, pousada no seu anel (a posicao vem da equacao da lente, entao
  ela desliza quando o ponto de vista muda); clicar abre a versao na frente para ler. No celular as versoes das
  laterais saem da tela (nao ajustado; celular ainda fora). Ele ainda nao viu.
- 2026-11-11 (depois): Gabriel corrigiu: a base e o esboco 17 "volta ao ceu" sem mudar o desenho, so com uma ligacao
  visual estrela -> camadas. Esboco 21 (`esbocos/21-ceu-ligado.html`) = copia do 17 v2 + um funil de fios de luz que
  sai da borda da estrela e se abre em pera por fora das camadas, com a luz correndo para a estrela. Os esbocos 18 a
  20 ficam como tentativas descartadas (mudavam o desenho). Ele ainda nao viu o 21.

## 2026-11-12: galeria fechada no esboco 21; saida para o WhatsApp (esboco 22)

- Gabriel: "vamo ficar com o 21". Sobre a saida: precisa do atalho sempre a mao; "nao podemos dificultar o cliente
  que quer entrar em contato". Numero do WhatsApp da Astros: +55 48 9178-7616 (como ele passou).
- Esboco 22 (`esbocos/22-saida.html`, sem servidor) = 21 + a saida: link "Conversar pelo WhatsApp" fixo no canto
  (abre a conversa direto) e, depois da camada mais antiga, a semente (estrela que ainda nao acendeu, sem funil nem
  camadas) com a frase escrita no espaco e o botao em pilula. `?semente` comeca perto dela; `?p=1` acrescenta a
  pergunta opcional, cuja resposta vai dentro da mensagem do link (sem banco de dados).
- Aberto: ele clicar no link para confirmar que o numero abre a conversa (so 8 digitos depois do DDD); escolher
  com ou sem a pergunta; a frase da semente e a mensagem pronta sao rascunho. No celular a frase da semente
  estoura a largura (nao ajustado; celular ainda fora).
- O repositorio no GitHub (LinckK/astros-site) esta no commit de 2026-11-12 de manha; o esboco 22 e estas notas
  ainda nao foram enviados.

## 2026-11-13: site unico (branch `site-unico`)

- Gabriel: "agora transforma todo o site em uma coisa so". Feito, sem commit (ele ainda nao pediu):
  - `src/galeria/galeria.ts` + `glsl.ts`: a galeria do esboco 21 e a saida do esboco 22 em TypeScript, com a estrela
    usando a mesma superficie e a mesma revelacao (ACES) do close da parte 1.
  - `src/cena/filme.ts` agora devolve `estado()` (relogios, direcao e raio da estrela na camera, campo de visao) e
    `pausar()`. A galeria assume em g >= TELAS - 0.015, comecando no mesmo enquadramento e com a mesma lente do
    ultimo quadro do filme, e so entao recua (6,5 s) abrindo a lente ate 50 graus. Devolve o filme em g < TELAS - 0.2.
  - `src/textos/galeria.ts`: versoes, frase da semente, contato (numero e mensagem). `src/styles/galeria.css`.
  - `src/pages/index.astro`: canvas da galeria, link "Conversar pelo WhatsApp" (aparece junto com a marca),
    "Voltar para a Terra", botao da semente, e a historia em texto para leitor de tela e para quem esta sem WebGL.
  - `scripts/versoes-para-bin.mjs` gera `public/ativos/versoes-pontos.bin` a partir de `esbocos/ativos/tempo-pontos.js`.
- Conferido: `npm run typecheck`, `npm run build`, prints em 1440x900 e 390x780 (emenda, galeria, camada com texto,
  semente), console sem erro. Nao conferido com a mao: voar, agarrar, rolar de volta, o recuo em movimento.
- Costuras que ainda aparecem na emenda: o ceu da parte 1 (Via Lactea real) se funde em meio segundo com o ceu da
  galeria (escuro, ralo, onde as camadas sao as estrelas); os granulos da estrela ficam um pouco maiores na galeria
  (la ela e uma esfera vista de perto; no filme e um disco).
- DEFAULTs de agente: semente sem a pergunta; o atalho do WhatsApp so aparece depois da abertura (durante o site
  generico a Astros ainda nao esta na tela); a galeria so tem o processo da propria Astros.

## 2026-11-14: do rascunho ao site completo (so decisoes, nenhum codigo)

- Gabriel (falas em `VEREDITOS.md`, 2026-11-14): as ideias ficam; o codigo todo sera refeito; graficos e transicao
  mudam; a galeria e refeita por inteiro; "tudo fraco, ate a Terra lavada e ceu limpo ta feio ainda". Entram na
  galeria Desenrolando, FarmFeed e Aula Mais Longa. Quer versao leve ou site normal para quem nao roda.
- O que existe agora: mapa de decisoes em `.scratch/site-completo/map.md` (skill wayfinder), com um ticket por
  decisao em `.scratch/site-completo/issues/`. Ler o mapa primeiro; ele diz o destino, o que esta fora e o que
  ainda nao da para especificar.
- Em andamento em 2026-11-14: tickets 02 (tecnica de grafico), 03 (aparelho fraco), 04 (peso) e 05 (historico dos
  tres projetos) com agentes buscando os fatos; a resposta de cada um vai no proprio ticket, em `## Answer`.
- Esperando o Gabriel: ticket 01 (como o codigo e refeito), qual trecho e a regua (06) e qual transicao muda (07).
- Medido no rascunho: `npm run typecheck` e `npm run build` verdes; primeira visita baixa ~16 MB no computador e
  ~5,4 MB no celular; console sem erro em 14 prints. NAO medido: custo de cada quadro (a tentativa mediu so o
  ritmo do navegador, nao o trabalho da placa).
- Nada do site unico tem commit ainda (ele nao pediu).
- Suposicao de agente, nao e regra: equipe, idioma e giroscopio fora do lancamento.
- 2026-11-14 (depois): Gabriel ditou a lista do que precisa ser discutido (ferramentas dos graficos, estrutura e
  camera, texto e letra, o que fica fixo na tela, servidor, celular, como codar). Virou os tickets 12 a 17. Caminho
  critico: 02 -> 12 -> 01 -> 06. A pesquisa do ticket 02 foi interrompida pelas salvaguardas do modelo e segue
  aberta, sem resultado.
- 2026-11-14 (fim): tickets 03, 04, 05, 08 e 12 fechados (respostas dentro de cada um). Gabriel aceitou o principio
  de onde vem cada imagem; a pagina parada so abre por escolha da pessoa; a construcao sera delegada a agentes com
  brief escrito, e ele quer um teste lado a lado entre Opus 5.5 e Fable 5.2 (proposta no ticket 17). Esperando
  dele: se a base tecnica continua (01), se a pesquisa 02 pode rodar em outro modelo, e o desenho do teste (17).
  As versoes de cada projeto na galeria ele disse que fala depois.
- 2026-11-14 (ultimo estado): pesquisa de tecnica refeita no Opus 5.5 e fechada (ticket 02): sem perda de qualidade
  com Three.js frente as alternativas no navegador. Ticket 01 fechado: mesma base, tudo o que desenha reescrito do
  zero. Dois briefs do teste de modelos escritos em `design/briefs/` (`teste-medidor-de-quadros.md` e
  `regua-terra.md`). PROXIMO PASSO: Gabriel le e aprova os briefs; so entao rodam 4 agentes (2 por brief, um no
  Opus 5.5 e um no Fable 5.2, cada um em copia isolada do repositorio). Ele julga a regua olhando, sem saber qual
  modelo fez qual. Tickets abertos e prontos para discutir: 07, 09, 10, 11, 13, 14.
- 2026-11-14 (correcao de alvo): Gabriel disse que quer qualidade "nivel Cyberpunk" e que o rascunho nao esta bom
  talvez por querer ser so realista: "e sobre ser muito lindo". O brief da regua foi atualizado (secao "Beleza
  antes de realismo"). Falta ele confirmar se "Cyberpunk" e nivel de acabamento ou estetica de neon.
- 2026-11-14 (teste disparado): com o "sim" do Gabriel, 4 agentes rodando em copias isoladas (worktrees) a partir
  do commit 33435be: regua A (porta 4341) e B (porta 4342), medidor M1 e M2. Qual modelo fez qual esta em
  `.scratch/site-completo/teste-modelos-gabarito.md` (nao contar a ele antes do veredito). Quando terminarem:
  conferir cada relatorio, tirar os prints oficiais de A e B no mesmo tamanho (1440x900 e 390x780), subir os dois
  servidores e mostrar a ele como A e B.
- 2026-11-14 (veredito do teste): Gabriel viu as reguas A e B as cegas: "o A ficou muito melhor, mas assim muito
  melhor mesmo, ainda nao perfeito." A = Fable 5.2 (copia em `.claude/worktrees/agent-a87e95202365f71b7`, servida
  na porta 4341; o agente parou no limite de uso antes do relatorio). B = Opus 5.5 (porta 4342). PROXIMO PASSO:
  ele dizer o que nao esta perfeito na A; retomar o agente da A para corrigir e terminar (relatorio, credito do
  material em CREDITOS.md, peso por nivel). Nada foi trazido para a pasta principal; nada tem commit.
- 2026-11-14 (segunda volta da regua): Gabriel escolheu a direcao (comeca olhando para baixo e de perto, a camera
  levanta enquanto as cidades apagam, termina com o ceu tomando a tela e a Terra como presenca escura, nunca preto
  total). O agente da regua A foi retomado para fazer tres variacoes em `http://127.0.0.1:4341/regua?v=1|2|3`.
  Quando ele terminar: conferir, tirar prints, mostrar ao Gabriel. A regua B (porta 4342) perdeu; pode ser parada.
- 2026-11-14 (agente de design): a pedido do Gabriel, `designer-elite.md` foi copiado de
  `Workspace/ClaudeCode/agentes-novos/final/` para `~/.claude/agents/` (arquivo novo; os outros da pasta nao foram
  tocados). O tipo de agente ainda nao aparece nesta sessao, entao o prompt dele esta rodando num agente comum, com
  a tarefa de julgar a regua A e CRIAR os quadros-chave da direcao escolhida (saida em
  `scratchpad/designer-regua/`). A pagina da regua A (porta 4341) esta QUEBRADA no meio da segunda volta (4 erros de
  tipo em `src/regua/iniciar.ts`); o agente de codigo dela so sera retomado depois que o design voltar, para
  construir em cima dos quadros aprovados pelo Gabriel.
- 2026-11-14 (terceira volta da regua): o agente de design entregou quatro quadros-chave (`referencias/regua-quadros/`,
  abrir `sequencia.html`). Gabriel: "o caminho ta bom", "a qualidade grafica ta muito melhor"; falta relevo, ceu vivo
  (hoje "imagem estatica feia"), a luz da atmosfera com brilho ("so uma linha estranha"), a regiao iluminada com
  volume ("parece wallpaper, falta depth em geral") e coisas de tamanho conhecido (nuvens, satelites). Liberou as
  luzes de serem geograficamente reais. O agente de codigo da regua A foi retomado para construir a cena de verdade
  em cima dos quadros (secao "Terceira volta" do brief). DEPOIS: conferir typecheck e prints; passar os prints reais
  pelo agente `designer-elite` (ja instalado e disponivel) e o movimento pelo `animador-elite`; mostrar ao Gabriel
  em `http://127.0.0.1:4341/regua`. Postes e casas ficaram anotados no mapa para o brief do trecho da cidade.
- 2026-11-14 (cena real da regua no ar): `http://127.0.0.1:4341/regua` roda sem erro, seguindo os quadros do design,
  com relevo, luz com volume, atmosfera que brilha, nuvens com altura, ceu vivo e satelites. Typecheck conferido.
  Esperando o veredito do Gabriel assistindo. Pendencias no ticket 06: peso acima do alvo, 3 licencas a conferir,
  satelites nao vistos em print. Para subir de novo o servidor: `npx astro dev --port 4341 --host 127.0.0.1` dentro
  de `.claude/worktrees/agent-a87e95202365f71b7`. Agentes `designer-elite`, `builder-elite`, `animador-elite` e
  `seguranca-elite` ja aparecem como tipos nesta maquina.
- 2026-11-14 (quarta volta e trecho dos sites): Gabriel confirmou os 6 defeitos da regua e pediu camera que
  responde ao mouse, universo menos parado e detalhes da Terra (cidades, relevo) melhores na luz e na sombra; e
  "vamos ja fazer a parte 1 dos sites, mas melhorar, fazer variacoes, criar a transicao". Tres frentes rodando:
  (1) agente de codigo da regua A retomado ("Quarta volta" no brief); (2) `designer-elite` revendo os prints reais
  para dar a direcao de cidades e relevo (saida em `scratchpad/designer-regua-detalhes/veredito.md`, a repassar ao
  agente de codigo por mensagem); (3) `designer-elite` criando 2 ou 3 variacoes dos quadros-chave do trecho dos
  sites ate o primeiro quadro da regua (ticket 18; saida em `scratchpad/designer-parte1/`). Quando (3) voltar:
  conferir, copiar para `referencias/`, montar a pagina de sequencia e mostrar ao Gabriel para ele escolher.
- 2026-11-14 (noite): a revisao de design dos detalhes da Terra voltou (`referencias/regua-quadros/veredito-detalhes-da-terra.md`)
  e foi repassada ao agente de codigo. Os outros dois agentes (codigo da regua; design do trecho dos sites) foram
  cortados pelo limite de uso da conta pela terceira vez no dia e retomados depois que o limite voltou. A pagina da
  regua responde e passa no typecheck no ponto em que foi cortada.
- 2026-11-14 (quarta volta da regua entregue): `http://127.0.0.1:4341/regua` com os nove itens (mouse, universo
  vivo, nuvens, relevo com luar, Terra do fim, satelites, peso, licencas, cidades redesenhadas). Typecheck e prints
  conferidos pela sessao principal. Esperando o Gabriel assistir. O `designer-elite` do trecho dos sites (ticket 18)
  segue rodando; saida em `scratchpad/designer-parte1/`.
- 2026-11-14 (trecho dos sites, variacoes entregues): `referencias/parte-1-quadros/variacoes.html` mostra as tres
  versoes do `designer-elite` (1 recuo reto; 2 a parede deita e vira o chao, a escolha dele; 3 janelas). Sao quadros
  de direcao, com acabamento de rascunho. Esperando o Gabriel escolher; depois `builder-elite` constroi e
  `animador-elite` cuida do movimento. Ticket 18.

## 2026-11-15: quinta volta da regua e construcao do trecho dos sites

- Gabriel (falas em `VEREDITOS.md`, 2026-11-15): regua: "mouse aumentar uns 50%" e "a Terra em si nao tem textura
  nem profundidade", com quatro imagens de referencia que ele salvou na raiz do projeto (copiadas em
  `referencias/terra-referencias-do-gabriel/`; os originais na raiz sao dele, nao mover). Trecho dos sites: escolheu
  a versao 2 ("a parede deita"), quer grafico melhor, luzes livres de Sao Paulo e do mapa real, e a parede feita de
  sites diferentes entre si, quase reais, todos parecidos.
- Tres agentes rodando: (1) codigo da regua, quinta volta, na copia `.claude/worktrees/agent-a87e95202365f71b7`
  (secao "Quinta volta" de `design/briefs/regua-terra.md`); (2) `builder-elite` construindo o trecho dos sites na
  MESMA copia, so em `src/sites/` e afins (brief `design/briefs/sites-e-transicao.md`; pagina
  `http://127.0.0.1:4341/sites`); (3) `designer-elite` desenhando uns 10 sites genericos quase reais (saida em
  `scratchpad/designer-sites-genericos/`; depois de aprovados, as capturas vao para `public/ativos/sites/` da copia).
- Quando voltarem: conferir typecheck e prints, mostrar ao Gabriel (regua em `/regua`, sites em `/sites`, conjunto
  de sites numa folha). Tudo continua SEM COMMIT, dentro da copia de trabalho; a pasta `.claude/worktrees/` nao
  esta no `.gitignore`.
- 2026-11-15 (quinta volta da regua entregue): `http://127.0.0.1:4341/regua` com mouse mais forte e a Terra com
  materia (mar, terra firme, nuvens com altura, borda azul). Typecheck e prints conferidos. Pendencias no ticket 06
  (nuvens de perto com cara de merengue, frases sobre nuvem clara, credito do Blue Marble novo faltando no
  CREDITOS.md, velocidade do nivel alto sem medir). `builder-elite` (trecho dos sites) e `designer-elite` (sites
  genericos) seguem rodando.
- 2026-11-15 (finalizacao): Gabriel: regua "ficou muito melhor, mas ainda parece algo solido feito de argila, ate a
  agua; a iluminacao ta bem melhor"; sites "nao ta bonito ainda", "os sites sao o mesmo" (a parede ainda usava um
  site so), "as casas precisam melhorar muito"; "junta os 2", "finalizar agora". Os dez sites do design estao em
  `referencias/sites-genericos/` (conferidos). Dois agentes retomados na copia `.claude/worktrees/agent-a87e95202365f71b7`:
  (1) regua, "Sexta volta" do brief: primeiro `src/regua/embutir.ts` com `montarRegua`, depois a materia (agua,
  nuvem, terra, ar); (2) `builder-elite`, "Segunda volta" de `design/briefs/sites-e-transicao.md`: ligar os dez
  sites, refazer as casas, e por fim a pagina unica `/inteiro` (sites -> regua). Quando voltarem: conferir
  typecheck, tirar prints, abrir `http://127.0.0.1:4341/inteiro` para o Gabriel.
- 2026-11-15 (pagina unica no ar): `http://127.0.0.1:4341/inteiro` junta o trecho dos sites (dez sites diferentes
  na parede, cidade com casas novas) e a regua (materia nova da agua e das nuvens). Typecheck conferido. Pendencias
  nos tickets 06 e 18: virada com "dentes", quadro turvo acima das nuvens, casas ainda vistas de alto, nuvens de
  perto arredondadas, faiscas regulares ao longe, 11 s de carga no nivel alto, nada testado em celular. Esperando o
  veredito do Gabriel. TUDO SEM COMMIT, dentro de `.claude/worktrees/agent-a87e95202365f71b7`.
- 2026-11-15 (parada): Gabriel viu `/inteiro` e mandou parar: "coloca tudo num .md e sobe pro GitHub, nao faz mais
  alteracoes". O que falta, os riscos e o que nunca foi testado estao em `PENDENCIAS.md`, na raiz. O codigo novo
  (commit `fd26919`, feito na copia de trabalho dos agentes) foi juntado a branch `site-unico` e enviado ao GitHub.
  As quatro imagens que ele salvou na raiz (`Earth.jpg`, `world.png` e outras duas) e a pasta `.claude/` ficaram de
  fora do commit, de proposito. Proxima sessao: comecar por `PENDENCIAS.md`.


## 2026-11-13: o projeto passa para o Guilherme (PC dele)

- O Gabriel mandou o repositório (https://github.com/LinckK/astros-site) para o Guilherme continuar os testes do
  site. Nesta pasta só o Guilherme mexe e quem decide é ele; `CLAUDE.md`, `README.md` e o cabeçalho do
  `VEREDITOS.md` foram ajustados para isso. As falas e aprovações antigas do Gabriel ficaram como estavam (são
  histórico e referência de gosto, não regra).
- Git: só serviu para receber o projeto. Sem commit, push ou PR até o Guilherme pedir.
- Entraram na pasta: `logo/` (logo fechada, com `VEREDITOS-logo.md` e `HANDOFF-logo.md`) e `docs/agents/`.
  O site da direção de outubro saiu (está em `Desktop\Astros-backup-2026-11-13.zip`).
- Verificado: `npm ci`, `npm run build` e `npm run typecheck` sem erro. Site não aberto no navegador.
- Próximo: o Guilherme testa o site e decide os próximos passos.
- Correção (2026-11-13, Guilherme): as instruções e decisões do Gabriel NÃO são só referência. O Guilherme adotou
  todas como dele ("o Gabriel tem bastante experiência com Claude... quero reutilizar as configurações que ele usa").
  Valem como regra até o Guilherme dizer outra coisa. `CLAUDE.md` e `VEREDITOS.md` ajustados.

## 2026-11-13 (fim da sessão do Guilherme): protótipo da abertura e o que fazer na próxima

### Onde parou
- Protótipo descartável da parte 1 em `/prototipo-abertura` (`npm run dev`, abrir
  http://127.0.0.1:4330/prototipo-abertura?modo=cortina). Arquivos: `src/pages/prototipo-abertura.astro`,
  `src/cena/relogio-prototipo.ts`, `src/cena/filme-prototipo.ts`. O site de verdade (`/`, `index.astro`) não foi tocado.
- Direção que o Guilherme aprovou até aqui (detalhe e falas dele no fim do `VEREDITOS.md`, rodadas 1 a 7):
  - Abertura "modo cinema" (só assiste), em ~10 s, fluida.
  - Início: o site genérico numa moldura sobre o vazio da Astros, sem texto; a moldura se inclina para o cursor e a
    borda respira luz; clicar faz a moldura virar um dos sites da parede e o recuo começa.
  - No planeta, a cortina: o cursor vira um ponto de luz que já está na linha, na esquerda; a linha anda 1 para 1 com
    a mão, ida e volta; mouse encostado na beira faz a linha deslizar; fica 0,6 s no fim e o universo fecha.
  - Frase 3 entra rápido depois da cortina; o close na estrela começa logo depois que ela sai.
- Ainda não levado para o site de verdade. Celular nunca testado.

### Próxima sessão (pedido do Guilherme, 2026-11-13)
1. Criar OUTRA maneira de a pessoa interagir para COMEÇAR ou VOLTAR ao "modo cinema". O clique na moldura é a
   forma atual; ele quer outra. "Voltar ao modo cinema" ainda não existe: entender com ele o que significa (rever a
   abertura? sair da cortina e deixar o filme seguir sozinho?) antes de construir. Sugestão: `/grilling`, depois
   variantes no protótipo (`?modo=`).
2. Ver os esboços do Gabriel do "museu virtual". "Museu" é como chamam a parte 2 (a galeria/portfólio dos projetos);
   o `GLOSSARY.md` pede para não chamar de museu no texto do site ("Portfolio: o passeio da câmera pelas estrelas de
   projeto... não é uma sala com paredes"). Esboços: `esbocos/12` a `21`; base escolhida pelo Gabriel
   `17-camadas.html?v=2`; o mais recente `21-ceu-ligado.html` (sem veredito). Brief: `design/parte-2.md`. Os do 15 ao
   21 abrem com dois cliques. Contexto da decisão dele "mais game-like x mais site": `creative_process.txt` linha ~4017.
3. Depois: levar a abertura aprovada do protótipo para o site de verdade (`roteiro.ts`, `relogio.ts`, `index.astro`),
   reescrita com calma, e apagar os 3 arquivos do protótipo.

## 2026-11-18 (Guilherme): abertura aprovada levada para o site principal

- Feito: `/` agora é a versão com moldura + clique + cortina ("essa da bolinha vai ser como vai ficar mesmo").
  Arquivos: `src/cena/relogio.ts` (reescrito: só a cortina), `src/pages/index.astro`, `src/styles/parte-1.css`,
  `src/cena/filme.ts` (só entrega o relógio à página por `aoCriarRelogio`). Protótipo apagado; backup em
  `Desktop\Astros-prototipo-abertura-2026-11-18.zip`.
- Verificado: typecheck e build sem erro; navegador automático 1440x900 com fluxo completo (moldura, clique, cortina
  ida/volta, fecha, frase 3, close) e 0 erros no console; `?pular`, `?g=2`, `?t=7.5` e 390x844 (só a moldura) ok.
- Não testado: celular de verdade (toque), mouse real da mão do Guilherme, conexão lenta.
- Próximo (pedido de 2026-11-13, ainda aberto): outra forma de COMEÇAR ou VOLTAR ao "modo cinema" (entender com ele
  o que é "voltar"; sugestão `/grilling`); depois ver os esboços da parte 2 (`esbocos/17` e `21`).

## 2026-11-18 (Guilherme, depois): o trabalho do Gabriel entrou no projeto, com a bolinha

- O Gabriel (branch `site-unico` no GitHub, 2026-11-15) refez a entrada (`src/sites/`) e a Terra (`src/regua/`).
  Os 228 arquivos novos dele foram trazidos para a pasta; `GLOSSARY.md`, `global.css`, `CREDITOS.md` e
  `src/cena/filme.ts` vieram da versão dele; `VEREDITOS.md` e `HANDOFF.md` receberam o texto dele (só acréscimos).
- `/` (`src/pages/index.astro`) = cópia do `/inteiro` dele, com a bolinha no lugar do scroll que apagava as cidades
  (`src/regua/bolinha.ts`; `src/sites/iniciar.ts` ganhou `aoEntregar` na junção). `/inteiro` saiu. O index antigo
  dele (rascunho com galeria) está em `/rascunho`, com `src/cena/relogio.ts` e `parte-1.css` como estavam.
- A moldura + cortina sobre a Terra antiga (feita mais cedo hoje) saiu; backup em
  `Desktop\Astros-antes-do-gabriel-2026-11-18.zip`. Nada foi commitado; o git continua sem commit novo.
- Verificado: typecheck e build sem erro (4 páginas). Navegador automático 1440x900: entrada, troca para a Terra,
  bolinha indo e voltando, fecha no céu limpo com a frase; 0 erros (1 aviso de shader do Gabriel, X4000,
  `f_chaoCidade` possivelmente sem valor inicial; não quebra). `/regua`, `/sites`, `/rascunho` e 390x844 sem erro.
- Não testado: mouse real do Guilherme, celular de verdade (toque), placa fraca, conexão lenta; a entrada assistida
  inteira sem rolar (~40 s).
- Próximo: o Guilherme testa; decidir a entrada; `PENDENCIAS.md` (água, atmosfera, escala, transição, casas).
- 2026-11-18 (prints do Guilherme): no começo, faixa preta à direita (site em 1440 px fixos numa tela de 1920) e a
  frase "Milhares de sites..." congelada no meio do sumiço. Causa: o 3D trava a página por 5 a 30 s enquanto monta
  (nível "alto" escolhido para a Intel Iris Xe); antes de montar, valia o estado sem desenho. Conserto em
  `src/pages/index.astro` (script inline logo depois de `#sites-site`): liga `sites-viva` antes da frase existir, faz
  o "cobrir" na hora (mesma conta de `iniciar.ts`) e abre do topo (`scrollRestoration = manual`). Conferido a
  1920x1080 aos 0,5 s e o fluxo inteiro a 1440x900 (0 erros). O travamento continua: próximo passo a decidir.

## 2026-11-18 (Guilherme, noite): prints dele consertados, bolinha fora, desempenho

Pedido (falas em `VEREDITOS.md`): consertar o que os prints mostram, tirar a bolinha (volta o scroll do Gabriel),
otimizar; interação, som, projetos, luz de fundo do começo e "site falso" ficam para fazer juntos.

O que mudou, por arquivo:
- `src/pages/index.astro`: de novo o `/inteiro` do Gabriel (scroll apaga as cidades), mais o script inline do começo
  (cobrir a tela, frase sem piscar, abrir do topo). A régua só monta depois que a entrada desenhou o primeiro quadro, e
  as texturas pesadas dela sobem 28 s depois (travessia das nuvens). `src/regua/bolinha.ts` apagado.
- `src/placa.ts` (novo): `placaIntegrada()` pelo nome da placa; `criarEscala()` baixa/devolve a resolução pelo tempo dos
  quadros (alvo 20 ms, mínimo 0,55). Usado em `src/sites/iniciar.ts` e `src/regua/embutir.ts`.
- `src/sites/qualidade.ts` e `src/regua/qualidade.ts`: placa integrada começa em médio (entrada, sem MSAA, 1,6 MP) e
  baixo (Terra). Campo novo `amostras` (MSAA) e `longe` (tamanho da coroa de casas). Aberração cromática desligada.
- `iniciar.ts` e `embutir.ts`: `renderer.compileAsync` antes do primeiro quadro, no alvo de faixa alta (sem isso a
  página parava de 5 a 30 s ao abrir).
- `src/sites/cidade.ts` + `objetos.ts`: coroa de construções simples em volta do miolo (casa de duas águas, prédio de
  4 a 14 andares perto das avenidas, galpão; 1 lote em 4 vazio; baixam até o chão na beira de fora), em blocos de 800 m
  com corte do que está fora do quadro. `F_LONGE` = shader curto delas. Árvores com 80 faces por copa (eram 320; era o
  maior peso do quadro). `?sem=` para medir peças.
- `src/sites/glsl.ts`: `acesoBase` (bairro calculado 1 vez por pixel em vez de 9); LED sorteado por trecho de rua;
  `distrito` com variação de bairro perto do centro; `acesoLiso` (luz contínua quando a quadra fica pequena na tela).
- `src/sites/pontos.ts`: faróis só onde a onda passou; pontos dos postes com 2 px no mínimo e saindo entre 2,5 e 6 km.
- `src/sites/chao.ts`: o chão troca a grade de ruas pela luz média mais cedo (sem trama do alto); mapa da NASA lido sem
  quadriculado e desenhado em grãos (como a Terra); nuvens da entrada e reais com detalhe fino e borda definida.
- `src/regua/planeta.ts`: água (caminho estreito, faíscas fracas e lentas), raios macios dentro da célula, sem o pisca
  da frente da onda, grãos mais desalinhados, nuvens corroídas por ruído fino, torres mais baixas (.0016), nuvem sem
  altura (nível baixo) com luz pelo caroço.

Medido (Intel Iris Xe, 1920x1080, navegador sem janela): entrada de 17-21 para 41-60 quadros/s; paradas longas de
14-34 s para duas de 0,2-0,3 s com o site parado; Terra no nível escolhido (baixo) 21-27 ms por quadro antes da escala.
Typecheck e build sem erro; fluxo inteiro rolando, 0 erros (1 aviso antigo de shader, X4000 `f_chaoCidade`).
Não testado: mouse/scroll de verdade na máquina do Guilherme, placa dedicada (o nível alto mudou nas nuvens e água e
só foi visto em print), celular de verdade, Safari/Firefox (o nome da placa vem genérico: cai no nível de computador).
Próximo: as cinco coisas "pra depois", juntos (sugestão: `/grilling` para a interação e o "site falso").

## 2026-11-19 (Guilherme): o caro calculado uma vez (itens 1 e 2 da conversa sobre o igloo.inc)

1. Cidade: luz dos postes num ladrilho pronto.
   - O sorteio de cor e brilho dos postes passou a se repetir a cada 24 células (`LADRILHO` em `src/sites/glsl.ts`;
     vale para lâmpadas, cones e pontos também, as cores continuam batendo).
   - `cidade.ts` (`assarLuz`) desenha uma vez, ao abrir, dois ladrilhos de 24 x 24 células (sem e com o sorteio de
     brilho dos bairros), 1 ponto por metro, com mipmap. `luzPostesCom` lê o ladrilho onde a onda já passou com folga
     e faz a conta ao vivo (9 postes) só perto da onda. `?semPronta` = conta ao vivo em tudo (comparar).
   - Ordem de desenho: casas antes do chão, chão antes do plano real (a placa pula o que está escondido).
   - Medido a 1920x1080 com `?escala=1` (resolução travada, parâmetro novo de `src/placa.ts`): imagem idêntica à da
     conta ao vivo; trecho pesado (t25-31) de 36-44 para 31-36 ms por quadro. Variação entre rodadas: 3 a 5 ms.
2. Terra: `src/regua/pronto.ts` (novo) grava ao montar quatro mapas (relevo e nuvem; região e recorte de perto):
   para onde o terreno sobe, crista, sombra da serra, sombra da nuvem no chão (10 passos), sombra da vizinha no topo,
   face para a luz, altura do topo. `planeta.ts` lê esses mapas (define `PRONTO`) em vez de refazer as contas por
   pixel; no nível baixo isso dá às nuvens altura (paralaxe), sombra e face, que esse nível não tinha. Refeito quando
   chegam as nuvens/relevo da região e quando a luz muda de direção (redimensionar). `GLSL_PLANETA_BASE` = as leituras
   de mapa que o desenho e o pré-cálculo dividem. `?semPronto` = a conta antiga (comparar).
   - Proteção: se o pré-cálculo sair zerado (aconteceu calado, sem erro no console, quando faltava declarar
     `uLuzFria`), a régua volta sozinha para a conta antiga e avisa no console.
   - Medido (máquina aquecida, comparar só os pares): baixo igual (22-26 ms) e agora com nuvens com volume; médio
     46-63 ms com x 84-91 sem; alto 75-89 com x 82-91 sem (praticamente igual).
- Verificado: typecheck, build (4 páginas), fluxo inteiro rolando a 1920x1080 sem erro; o único aviso restante é o
  antigo do chão do Gabriel (X4000 `f_chaoCidade`).
- Pendente (sem decisão do Guilherme): item 3 (escolher o nível medindo a máquina nos 3 s do site parado) e o
  meio-termo de nitidez (resolução mínima ~80%, antisserrilhado leve de volta). E as cinco coisas "pra depois".

## 2026-11-19 (Guilherme, fim da sessão): otimização aprovada, estado guardado

- Guilherme: "a otimização ta otima". Pediu para guardar as mudanças e o que falta para as próximas conversas.
- O que falta, numa lista só: **topo do `PENDENCIAS.md`** (seção "O que falta"). A próxima conversa começa por ali.
- Git: nada versionado desde o commit de 2026-11-12 (a regra continua: sem commit até ele pedir). O OneDrive não
  sincroniza esta pasta. Ponto de volta escolhido por ele: só um zip, `Desktop\Astros-2026-11-19.zip`. O zip tem tudo,
  menos `node_modules`, `dist`, `.astro` e `.git`. Para usar: descompactar e rodar `npm ci`. Os originais do Gabriel
  continuam no GitHub, na branch `site-unico`.

## 2026-11-24 (Guilherme): item 1a, mobiliário da rua (primeira fatia, esperando o olhar dele)

- Decidido com ele (VEREDITOS): o foco são elementos de rua e praças, não detalhe nas casas.
- `src/sites/rua.ts` (novo): semáforo nas quatro esquinas de cada cruzamento (ciclo de 18 s, rua e avenida
  alternando, com o de pedestre), placa de rua, banca de jornal, lixeira, ponto de ônibus e praças (piso de pedra
  portuguesa, grama, bancos, lampiões, chafariz e árvores; uma a cada ~8 quarteirões e sempre a da frente da câmera).
  `cidade.ts` chama `montarRua` e tira da praça o que caiu nela depois do sorteio (o resto da cidade fica igual).
  `?sem=rua` = a rua de antes. A faixa de pedestre já existia no chão.
- Conferência: `/sites?rua` (câmera livre na rua: arrastar gira, roda/WASD anda, Q/E sobe) ou `?rua=x,y,z,pitch,yaw`.
- Medido: 20-23 ms por quadro antes e depois (variação entre rodadas). Prints em `referencias/rua-2026-11-24/`.
- Não testado: celular, nível baixo (lá lixeira, banca e afins não entram), placa dedicada.
- Depois (mesmo dia): "a padronização das casas que da a sensação de tudo ser igual". Decidido com ele: tipos novos,
  fileira quebrada, mais cor, bairro misturado, coroa também. Feito: 6 modelos novos em `objetos.ts` (sobrado de
  telhado, casa em L, geminadas, casa com edícula, comércio com moradia, casa de laje) + predinho no miolo; recuo de
  7,8 a 12,3 m, lote duplo (10%), terreno vazio (5%), giro de até ±2,6°; paredes de 10 para 20 tons, telhados de 5
  para 9; coroa com casa de laje, sobrado e predinho. Medido: t25 21-26 ms, t29 30-32 ms (antes 20-29 e 34-39;
  variação entre rodadas grande). Prints 5 e 6 em `referencias/rua-2026-11-24/`. Esperando o olhar dele.
- Cor (mesmo dia): névoa marrom e excesso de brilho incomodavam; escolhida a "fria funda" (`PROVAS['2']` em
  `cidade.ts`, padrão; `?cor=0` = a antiga; exposição .72 e bloom x.65 em `iniciar.ts`). A luz dos postes nas
  paredes ainda estoura: proposta de baixar ~30%, sem resposta. Qualidade (pisca-pisca) adiada por ele: no PENDENCIAS.

## 2026-11-24 (Guilherme): item 1b, a passagem cidade -> Terra (esperando o olhar dele)

- Decidido com ele: o visual da Terra manda; a Terra fica fria e azulada com luzes quentes; um movimento só, com a
  troca escondida.
- Feito: a Terra ganhou `seguir(pose)` (`embutir.ts`, `posicionarExterna` em `regua/camera.ts`): desenha da câmera
  do filme. A entrada (`sites/iniciar.ts`) liga a Terra aos 31,6 s e a cobre por cima entre 31,85 e 32,3 s, dentro
  da névoa da travessia das nuvens; dali a Terra desenha a subida até a frase, e a entrada para de desenhar. A
  altura que a Terra recebe ganha 70 km no começo (abaixo de ~30 km os mapas dela esticam e viram plástico), que
  somem até os 300 km: no fim a câmera é exatamente a do primeiro quadro dela. `?troca=antiga` = a fusão de antes.
- Cor: gradação fria em `regua/revelacao.ts` (`FRIA`; `?cor=0` = a marrom antiga).
- Prova: filme quadro a quadro rodando de verdade em `referencias/transicao-terra/2026-11-24-troca-na-nuvem/`.
- Riscos e não testado: o salto de 1,5 km para ~75 km acontece em ~1 s escondido na névoa (ele precisa ver em
  movimento); rolar para trás depois da troca (o tempo do filme só anda para frente, como antes); celular; nível baixo.
- Segunda volta (mesmo dia): ele achou a subida "muito parada", viu "um corte" quando a frase aparece, Terra "azul/cinza
  sem vida" e cidade "muito amarela". Escolhas: 1C (aceleração + nuvens passando), 2C (azul-noite + cidades douradas
  fortes), 3C (postes menos amarelos + sombra azulada).
  - Feito: 2C (`revelacao.ts`, gradação mais forte) e 3C (`glsl.ts` corPoste: LED em ~40% e sódio mais claro;
    `cidade.ts` uAmb azul). Prints 5 e 6 em `referencias/cor-2026-11-24/`.
  - Corte: NÃO reproduzido. As câmeras batem na entrega (números conferidos no console) e os quadros filmados antes e
    depois são iguais, rolando ou não. Hipótese restante: a mudança de direção do movimento (subindo -> a deriva da
    Terra e o olhar que levanta com o scroll). Pedido a ele: quando e como acontece.
  - Falta: 1C (movimento).
- Armadilha de conferência: depois de mudar um shader, a primeira abertura recompila e leva ~20 s; `captura.mjs`
  tira o print antes e mostra o site em HTML (parece quebrado e não está). Usar `medir.mjs` com espera de 25 s e FOTO=.
- 1C em prova: `?subida=1` (disparo) e `?subida=2` (disparo com giro); grades em `referencias/transicao-terra/2026-11-24-subida/`. Sem parâmetro = a subida anterior. Esperando a escolha dele.

## 2026-11-24/25 (Guilherme foi jantar: "quando voltar quero tudo pronto"): passagem nova, planeta, cidade, logo

Pedido (VEREDITOS, 2026-11-24 antes do jantar): transição sem ficar "perto do mundo de perto", "um tchan", nuvens com
raios e movimento, estrelas cadentes sutis, planeta menos azul, gráficos da cidade otimizados com versão forte e leve,
e tudo da lista que não pede pergunta.

- **Passagem cidade -> Terra** (`sites/iniciar.ts`, `regua/revelacao.ts`, `regua/embutir.ts`): a cidade entra na
  camada de nuvens (névoa quente, t ~ 32 s); a Terra liga por baixo e o **véu de nuvem** (passe final da régua,
  `veuDeNuvem`) continua a travessia, com fiapos passando e dois raios (32,55 e 33,4 s). Escondida no véu, a câmera vai
  para **180 km sobre São Paulo**, olhando quase reto para baixo; o véu abre pelos buracos (33,2 a 34,3 s) e a Terra
  aparece já subindo: até 497 km, girando 30° e endireitando o olhar de 84° para 53°, freando no quadro da frase
  (idêntico ao primeiro quadro da régua). `?troca=antiga` = a fusão de antes. As provas `?subida=1|2` saíram.
- **O corte na frase**: causa provável achada. O mouse puxa o olhar da Terra até 3°; enquanto ela seguia o filme o
  desvio ficava guardado e entrava de uma vez na entrega. Agora o olhar parte do eixo e vai até o ponteiro em ~2 s.
  Não reproduzível sem mouse (headless): confirmar com ele.
- **Planeta**: gradação nova (escuro quase neutro e mais fundo, nuvem prata, luz ouro, um pouco de contraste);
  vento 8x (o miolo da nuvem no ritmo antigo); **raios em todos os níveis** (a placa integrada cai no nível baixo da
  régua, que não tinha raio nenhum), mais vezes e com repique; **estrelas cadentes** (até duas, uma a cada 5 a 12 s:
  na casca de 100 km sobre o planeta e no céu aberto do fim; `uMetA/uMetB` em `cena.ts`, sorteio em `embutir.ts`).
- **Cidade**: nuvens da travessia andam (40 m/s) e têm raio; estrela cadente no céu da cidade (uma a cada 9 s,
  `F_CEU`). **Versão leve** (sem MSAA: placa integrada e nível baixo): FXAA depois da cor final, teto de 2,1 MP
  (era 1,6) e a resolução nunca abaixo de 75% (era 55%), mirando ~40 quadros/s. **Versão forte** (MSAA): mínimo 70%.
  Casas de longe menores que ~5 px viram a média (sem janela nem textura piscando: `nitida` em `F_LONGE`).
- **Logo** (item 1l): `public/marca/astros-logotipo.svg` (a "escuro sem fundo" de `logo/final/`) no cabeçalho do `/`,
  `/sites` e `/regua`, 17 px de altura, `alt="ASTROS"`. Conferida ampliada: o eclipse lê como o O.
- Provas: filme quadro a quadro em `referencias/transicao-terra/2026-11-25-passagem-final/` (00-grade.png e as
  estrelas cadentes); console sem erro; typecheck e build sem erro (4 páginas).
- **Não medido**: desempenho. Durante toda a sessão o Chrome do Guilherme (pid 15164, uma aba do site aberta) usou
  79-85% da placa; as medições dobraram e não valem. Medir com a aba fechada:
  `node scripts/medir.mjs <pasta> 1920 1080 26000 "t25=http://127.0.0.1:4330/sites?rua=16,70,215,16,0&t=25&medir"`.
- Armadilha: depois de mudar shader, a primeira abertura leva ~20 s compilando; o `captura.mjs` tira o print antes e
  parece quebrado. Usar `medir.mjs` com 25 s e `FOTO=`. Para julgar movimento: `scripts/filmar.mjs` (novo; um print
  a cada N ms de uma página rodando; `ROLA=` rola junto).
- 2026-11-25: "a estrela e so pro final, quando tiver a visao do mundo por fora": estrela cadente saiu do ceu da cidade (`F_CEU`) e, na Terra, so nasce com a camera propria e o apagar a partir de 0,9 (o ceu limpo da frase final; a primeira 1,5 a 3,5 s depois). Conferido filmando: duas no fim, nenhuma antes.
- 2026-11-25, travessia das nuvens refeita ("ele tem que ir subindo passando pelas nuvens, nao elas se desfazendo"):
  o véu deixou de abrir pelos buracos. Agora são lençóis de nuvem que ficam para trás: cada um nasce enorme (a câmera
  acabou de atravessá-lo) e encolhe para o ponto logo abaixo do meio do quadro, longe lá embaixo; perto do topo da
  camada eles vêm mais ralos (a abertura só cresce); ao sair (33 s) não nasce mais nenhum e os últimos vão embora até
  ~35,4 s. O planeta sobe desde 32,3 s, de 80 km; a altura sai rápido e freia no fim, e o deslocamento, o giro e o
  olhar começam devagar (São Paulo fica no meio na saída das nuvens). `uVeu.x` passou a ser o instante de saída.
  Quadros parados em `referencias/transicao-terra/2026-11-25-atravessando-nuvens/` (filmar em tempo real não deu: o
  Chrome dele com o site aberto deixava o filme em câmera lenta).
- 2026-11-25, lista dele depois da travessia (VEREDITOS): cidade "quadrada", linhas falhadas, água, praças/campos/
  quadras/escola/ginásio/shopping, nuvem e satélite, "qualidade estranha, parecendo vídeo de IA genérico".
  - Cidade sem borda: a coroa 3D virou retângulo de cantos redondos com beira ondulada (mais larga: 3,3 km x 6,6 km
    no alto), alturas baixando numa faixa de 20%; o chão pintado de longe tem o tom médio das casas e o brilho médio
    das janelas (`chao.ts`); os bairros escuros começam aos 4,5-9 km (eram 1,5-4,5).
  - Linhas falhadas: faixa de pedestre, tracejado, linhas de campo e vagas viram média quando ficam menores que o
    pixel (`gMpp` em `chao.ts`, `linha()` no piso de `rua.ts`); de longe, ruas e avenidas viram linhas de luz
    filtradas, cada trecho com brilho próprio (sem grade regular).
  - Água: o rio (`rioDist`, `glsl.ts`) é água com reflexo das margens esticado para a câmera, luar e pontes acesas a
    cada 900 m; as casas 3D não ficam nele. Na Terra, o mar ganhou o lençol de luar das marolas e o tremor da luz das
    cidades da costa (`planeta.ts`).
  - Quadras especiais: de perto (`rua.ts`, `especialDoQuarteirao`, ~30% das quadras + escolhidas perto da câmera):
    praça, campo society iluminado (torres, traves), quadra com alambrado e tabelas, escola (prédio + quadra),
    ginásio, mercado com letreiro e estacionamento. De longe (`usoDaQuadra` em `chao.ts`, espelhado em `rua.ts`):
    campo iluminado, escola, mercado, quadra pintados com luz própria; a coroa 3D não põe casa em cima.
  - Terra: vento 15x o original; satélite principal cruzando o céu do quadro final a cada 40 s (`satelites.ts`).
  - Não feito: o "vídeo de IA genérico" (perguntado a ele o que exatamente incomoda). Desempenho segue não medido
    (o Chrome dele com o site aberto ocupa a placa).
  - Prints: `referencias/cidade-2026-11-25/`.
- 2026-11-25, "cara de vídeo de IA": ele apontou brilho/névoa demais e formas de brinquedo; versão forte com "tudo
  isso". Feito:
  - Menos brilho e névoa: os cones de luz no ar saíram de todos os níveis (`qualidade.ts`); o bloom na cidade cai
    para 35% e só pega o que é bem claro (`iniciar.ts`); a cauda larga da luz do poste caiu de .10 para .04
    (`glsl.ts`, também no `F_ASSAR_LUZ`): cada poste faz sua poça, com escuro entre elas.
  - Detalhe (`objetos.ts`, `GLSL_DETALHE`): telha capa-canal com fileiras, mofo e chuva; parede com reboco manchado,
    escorrido do beiral e rodapé sujo; moldura nas janelas; caixa d'água azul de polietileno (cilindro, `Malha.tanque`,
    nova `PARTE.caixa = 7`) nas lajes de sobrado, casa moderna, edícula, loja e (cubo) casa de laje de longe; luz
    vermelha de aviso piscando no alto dos prédios de 4+ andares (`F_LONGE`). Tudo vira média abaixo do pixel.
    Vale nas duas versões (é conta barata); a forte se diferencia em resolução, MSAA e sombras.
  - Medido com a placa livre (Iris Xe, 1920x1080, escala travada em 1): cidade t25 32-33,5 ms, t29 34-36 ms; Terra
    14,4 ms (frase) e 17,6 ms (fim). Com o ajuste automático (alvo 25 ms, mínimo 75%) a cidade deve ficar ~40 q/s.
  - Prints 6, 7 e 8 em `referencias/cidade-2026-11-25/`.

## 2026-11-25 (fim da sessão): estado guardado

- Guilherme: "por hoje é só, anota as proximas coisas". Ele abriu o site inteiro (`/`) no navegador para olhar;
  nenhum veredito sobre esta rodada ainda.
- **As próximas coisas estão no topo do `PENDENCIAS.md`** ("Próximas coisas"): primeiro ouvir o que ele achou (a
  travessia em movimento, o corte, a cidade sem "cara de IA", escura ou não), depois os itens decididos juntos
  (e, g, h, i, j, k, m, n), os gráficos que faltam e o técnico (medir com o ajuste automático, celular, placa
  dedicada, limpeza das provas de cor).
- Regra de trabalho dele (memória e `VEREDITOS.md`): quando ele mandar fazer uma tarefa, vir primeiro com perguntas.
- Ferramentas de conferência desta sessão: `/sites?cidade` (o trecho da cidade em repetição), `/sites?rua` (câmera
  livre), `scripts/filmar.mjs` (filmar a página rodando), quadros parados com `scripts/medir.mjs` + `FOTO=` e 25-30 s
  de espera (a primeira abertura depois de mudar shader leva ~20 s). Filmar em tempo real só com a placa livre: com
  outra aba do site aberta o filme anda em câmera lenta.
- Git: nada versionado desde 2026-11-12; último ponto de volta é o zip de 2026-11-19.

## 2026-11-25 (Guilherme, depois do fim da sessão): roteiro novo da abertura, esboço 23

- Ele mandou o roteiro novo da abertura (VEREDITOS, com a imagem de referência em `referencias/abertura-nova/`):
  escolha completa/leve -> site falso -> ao clicar ou rolar ele se quebra -> a frase no preto com elementos do
  universo -> corredor de sites dos dois lados com a câmera recuando -> a câmera sai pela tela de um computador num
  quarto -> sobe e aparece a cidade (dali, o site de hoje). Respostas: quarto comum à noite só com a luz do monitor;
  a versão leve fica para depois; as frases são as que já existem.
- Feito: `esbocos/23-abertura.html` (Three 0.160 por CDN; abrir com servidor na RAIZ do projeto:
  `python -m http.server 4800` e `http://127.0.0.1:4800/esbocos/23-abertura.html`; `?t=` congela, `?site` pula a
  escolha). O site falso (site 01) quebra nas próprias peças (cabeçalho, chamada, foto, cards, números), escolha
  minha (DEFAULT). A cena de dentro da tela é desenhada num alvo que vira a imagem do monitor: antes da quarta
  parede a câmera do quarto enquadra só a tela, por isso a passagem não tem corte. A cidade do fim do esboço é um
  rascunho de caixas: no site, ali entra a cidade de hoje.
- Quadros em `referencias/abertura-nova/esboco23-*.png`. Esperando o olhar dele antes de levar ao site (é a troca de
  toda a abertura de hoje: site genérico, parede que deita e onda que vira cidade).
- 2026-11-25, depois da bronca no esboço 23 ("protótipo barato"): refazendo a abertura em partes, no motor do site.
  Parte 1 pronta para ele olhar: `/abertura` (`src/pages/abertura.astro`, `src/abertura/vidro.ts`). O site 01 em 2x
  (`scripts/capturar-sites-2x.mjs` -> `public/ativos/sites/site-NN-pc-2x.webp`, 2880x1800) atrás de um vidro: cada
  clique trinca no ponto (raios quase retos, poucos anéis perto do impacto, pó no centro, cada caco torto desloca a
  imagem e pega a luz); rolar também trinca (uma por gesto); no 4º impacto o vidro desaba em cacos de Voronoi com
  sementes nos setores da teia (lascas em cunha que seguem as trincas), espessura fina e borda de vidro escuro,
  reflexo do RoomEnvironment; depois o escuro com estrelas e a frase. `?impactos=x,y;...&t=` congela para conferir.
  Prints em `referencias/abertura-nova/vidro-*.png`. Próximo: o túnel (parte 2), depois o quarto com Blender (ele
  vai instalar), depois a ligação com a cidade de hoje. Em aberto: a ideia dele de o site "ir pra trás e se juntar
  com os outros da parede" como outro fim para a parte 1.
- Fim alternativo (ele: "tenta fazer o alternativo"): `/abertura?fim=parede`. No 4º impacto o vidro não cai: o site
  trincado recua, gira e encaixa numa vaga da parede esquerda do túnel (`vaga` em `src/abertura/tunel.ts`), a frase
  aparece no escuro (mais baixa, para não encostar nele), o túnel acende em volta do perto para o longe e a câmera
  começa a recuar pelo corredor. O túnel (parte 2, primeira versão) segue a foto: duas paredes de telas em três
  fileiras, perto (x ±1,35 a 1,8), viradas ~20° para o meio, cantos arredondados, fundo cinza com névoa.
  Prints em `referencias/abertura-nova/parede-*.png`. Esperando ele escolher entre `?fim=cair` e `?fim=parede`.
- Segunda volta do vidro e do túnel (ele: fundo "puxado pro universo", sites "nao precisam aparecer todos juntos",
  vidro "mais realista"): trincas com força desigual, mais grossas perto do impacto e afinando, galhos saindo dos
  raios, miolo esmigalhado com lascas escuras e pó, arco-íris fraco na borda (`teia` em `vidro.ts`); o túnel no
  escuro do espaço (`FUNDO_TUNEL` #05070d, névoa até o preto, estrelas atrás, véu de nebulosa bem fraco no
  `.ab-fundo`), as telas acendem uma a uma ao longo de ~7 s, com um piscar de monitor ligando. Prints
  `referencias/abertura-nova/v2-*.png`.

## 2026-11-25 (noite): abertura nova, a passagem do site falso para o túnel em três versões

- Pedido do Guilherme: a trinca saiu ("só fazia sentido se a tela quebrasse e caisse"); "faz uma versao para cada uma
  com um botao ali em cima"; página falsa da Astros (2A); no fundo, poeira de luz e nebulosa que deriva (3A); algumas
  telas do túnel "como se um usuario estivesse mexendo nelas".
- `/abertura?v=a|b|c` (botão no alto troca; "recomeçar" recarrega). A: o site rola de verdade até 500 px e, rolando
  mais, se solta e recua até a parede esquerda. B: um cursor aparece (no 1º gesto), vai até "Orçamento grátis",
  passa por cima (escurece), clica, e a página recua. C: ao rolar, a página se desmonta em 15 pedaços (fileira por
  fileira; depois do 1º gesto segue sozinha a cada 0,75 s), cada um voa para uma vaga perto da câmera e vira uma
  tela de outro site. Depois, nas três: a frase no universo, o túnel acende em volta, a câmera recua.
- Página falsa: `referencias/sites-genericos/html/site-astros.html` (o site 05 com o nome e a logo da Astros), servida
  em `public/ativos/sites/astros-falso.html` (iframe real, 1440 px escalado para a janela). Fotos para a troca sem
  salto (conferido: print da página real e da foto batem): `site-astros-topo-2x`, `-rolado-2x`, `-wa-2x.png` (o
  WhatsApp vem à parte porque o lugar dele depende da altura da janela). Gerar: `node scripts/capturar-sites-2x.mjs
  <pasta-temp>` (`SO_ASTROS=1` só a Astros).
- Túnel (`src/abertura/tunel.ts`): agora com as telas 1x (as 2x pesavam ~270 MB na placa); 15% das telas até 45 m
  estão "em uso" (`site-NN-uso.webp`, 864x1800): a cada ~5 s o cursor anda, às vezes clica (anel azul) e a página rola.
  `?uso` põe todas em uso (conferência). Telas apagadas não tapam mais o que passa na frente.
- Universo (`src/abertura/passagem.ts`): nebulosa fria (azul-tinta, íon, um toque de rosa) que muda de forma devagar,
  e 2400 grãos de poeira que derivam e sobem, cintilando. As estrelas são o canvas 2D de trás.
- A primeira tentativa (vidro que trinca e desaba / `?fim=parede`) ficou em `/abertura-vidro`.
- Conferência: `?auto` faz o gesto sozinho; `?t=` congela. Prints em
  `C:\Users\gu3de\AppData\Local\Temp\astros-trabalho\fotos` (temporários).
- Não testado: o movimento (só quadros congelados), celular, placa integrada (o túnel com 15% em uso e a poeira não
  foram medidos), janela mais estreita que 1,31 (a foto de 1100 px não cobre; a troca teria um salto).
- Conhecido: a barra das versões fica por cima do menu do site falso (é só para escolher; sai depois). O fim (câmera
  recuando) mostra o túnel como um bloco: é onde entra o monitor no quarto (próxima parte, precisa do Blender).
- Próximo: ele escolhe A, B ou C; depois o quarto (Blender) e a subida até a cidade.
- (mais tarde, 2026-11-25) Ele escolheu a B ("a do cursor ficou legal"), com o cursor tomando o mouse dele: agora
  `/abertura` abre na B; no primeiro gesto (mexer, rolar, clicar, tecla) o cursor de verdade some (`cursor:none` na
  página e no iframe), entra um desenhado no mesmo ponto, com a cara do sistema (Windows: seta branca de contorno
  preto), segura 0,18 s, anda em curva até "Orçamento grátis", passa por cima, clica, e a página recua; o cursor de
  verdade volta onde ele deixou o mouse. Túnel: as telas aparecem sem piscar (só esmaecem); 70% das telas de
  computador estão em uso, cada uma no seu ritmo: a página desce lendo e volta ao topo, metade das vezes só rola, o
  cursor treme um tico parado. Conferido em prints (cursor saindo do ponto do mouse, em cima do botão escurecido, e o
  túnel). Não testado: com o mouse de verdade (o teste usou um evento simulado) e em movimento.
- (mais tarde) "da pra preencher com mais telas": 5 fileiras (eram 3) de -2 a +2 m, telas mais juntas no corredor
  (passo 0,6-1,05 m) e uma segunda camada 0,45 m mais para fora, com 35% de falhas. A seta do cursor só é calculada
  perto dela. Medido aqui (Chrome sem janela, 1600x900, túnel parado): 16,6 -> 19,4 ms por quadro, ou seja, já não
  segura 60 quadros/s nesta máquina; na placa integrada vai pesar mais. Se travar: ligar o ajuste de resolução do
  `src/placa.ts` na abertura, ou tirar a camada de trás longe da câmera.
- (2026-11-26) "ficou sites de mais": meio-termo, uma camada só com 4 fileiras (de -1,6 a +1,6 m) e passo 0,7-1,2 m;
  voltou a 16,6 ms por quadro aqui. Cursor: o primeiro gesto só agenda; o mouse segue sendo da pessoa por 2 s
  (`ESPERA` em `src/pages/abertura.astro`) e então é tomado de onde estiver. Conferido: 1,5 s depois do gesto o
  cursor de verdade continua visível; 2,6 s depois, foi trocado pelo desenhado.
- (2026-11-26) Telas de celular fora do túnel (todas horizontais). Na B a pessoa rola o site falso à vontade; rolar
  não dispara, mexer ou clicar dispara (2 s depois). Pego, o cursor fica parado onde estava enquanto a página sobe
  sozinha até o topo (0,45 a 1,4 s, conforme o quanto desceu), e então vai até "Orçamento grátis" e clica. Quem só
  rola sem nunca mexer o mouse é pego 6 s depois da primeira rolada (`ROLANDO`; padrão meu, não pedido). Conferido
  com eventos simulados: rolado a 1400 px, 1,2 s depois do movimento ainda livre; 2,6 s depois a página estava
  subindo (844 px) com o cursor parado; 4,2 s depois, topo e cursor em cima do botão.
- (2026-11-26) Todas as telas do mesmo tamanho: `LARGURA_TELA` = 1,4 m (altura 1,4/1,6) em `src/abertura/tunel.ts`,
  usado também na vaga do site da Astros (A e B) e nas vagas da C.
- (2026-11-26) Na B, clicar toma o cursor na hora; mexer continua esperando 2 s; só rolar, 6 s. Conferido com
  eventos simulados (150 ms depois do clique o cursor já era o desenhado; 1 s depois de mexer, ainda o de verdade).

## 2026-11-26: o quarto da abertura (parte 1, prévia no Blender)

- Respostas dele: objetos do Poly Haven + modelados; janela atrás de quem olha a tela; quarto num andar alto.
- Blender 5.3 instalado (winget; `C:\Program Files\Blender Foundation\Blender 5.3\blender.exe`).
- `blender/quarto/montar.py` monta o quarto todo por código e salva `quarto.blend`; `--previa ARQ --vista
  janela|perto --amostras N` renderiza no Cycles (CPU, ~1-2 min a 1280x720 com 128 amostras). Prévias em
  `referencias/quarto/previa-05-janela.png` e `-perto.png`. Downloads do Poly Haven em `blender/quarto/polyhaven/`
  (ignorado no git; `scripts/quarto/baixar-polyhaven.py`). Créditos: `blender/quarto/CREDITOS.md`.
- Falta (depois do olhar dele): calcular a luz em texturas (bake) e levar ao site (three.js, a tela mostrando o túnel
  ao vivo), o recuo da câmera pela janela, a fachada de fora e a subida até a cidade.
- (2026-11-26) Quarto: "tudo parece massinha" -> só a luz do monitor (luz da janela 0; o céu de fora é visto pela
  janela mas não ilumina), exposição 0,4, look "AgX - Punchy", tampo com um pouco de brilho. Prévias 06/07.
- (2026-11-26) Túnel: "parecem que ficam piscando" -> causa provável: telas do mesmo tamanho se cruzando ou quase no
  mesmo plano (com a câmera andando, a profundidade troca quem fica na frente). Agora as telas de cada parede são
  paralelas (giro 1,2), em degraus de 5 cm (8 degraus), sem inclinação; câmera com perto = 0,3 m (era 0,05). Não
  conferido em movimento.
- (2026-11-26) Site falso: marca genérica "Vetra Digital" (quadrado azul com V) no lugar da Astros ("coloca uma marca
  generica"); fotos recapturadas. Os arquivos continuam com "astros" no nome (site-astros.html, astros-falso.html).
- (2026-11-26) Prévia 10 (aberta para ele): luz só da tela (área de 30 W com feixe de 120°; a tela visível com emissão
  0,55), lençol, edredom e MDF branco escurecidos (branco puro estoura no escuro). A cama e a lateral do armário
  ficam um pouco claras porque estão na frente da tela (é físico). Esperando o olhar dele antes do bake e do site.
- (2026-11-26) O quarto entrou na abertura ("já junta com a parte do quarto"):
  - `blender/quarto/assar.py`: junta o quarto numa malha, abre um UV de luz, assa a luz (Cycles, DIFUSO direto +
    rebatido + cor, 4096 px, 64 amostras, ~15 min na CPU), limpa o ruído (`limpar.py`, OIDN pelo compositor) e
    exporta `public/ativos/quarto/quarto.glb` (4 MB), `quarto-luz.webp` (4096, 0,5 MB) e `quarto.json` (o fator).
    A planta vai à parte (folhas recortadas por transparência); a tela e os vidros também.
  - `src/abertura/quarto.ts`: desenha o quarto com a luz pronta (sem conta de luz), tom AgX +0,4; a tela do monitor
    mostra o túnel ao vivo numa textura (`passagem.desenharNaTela`, mesmo quadro que a janela mostrava; conferido com
    `?quarto=-1` x `?quarto=0`). Câmera: da distância em que a tela cobre a janela até 1,6 m além da janela do
    quarto, em 11 s (`DURACAO_QUARTO`), começando 2,2 s depois que o corredor começa a recuar (`TROCA`); o túnel
    freia e para logo depois da troca (a tela fica cheia de sites).
  - Conferência: `?quarto=K` (0 = tela cheia, 1 = lá fora). 16,6 ms por quadro aqui (60 quadros/s).
  - Falta: a fachada do prédio lá fora (hoje o filme termina olhando a janela acesa no escuro), a subida até a
    cidade, a versão leve; não testado em movimento nem na placa integrada dele.
- (2026-11-26, fim por limite de uso) Pedido dele (VEREDITOS): recuar mais no túnel, sair do quarto mais rápido,
  engatar com a cidade antiga subindo, sem travadinha na troca, edredom melhor, arrumar o escuro em volta da janela.
  Feito: TROCA 2,2 -> 3,4 s; DURACAO_QUARTO 11 -> 6 s; aquecimento da troca (compila o quarto e desenha a tela uma
  vez antes de começar). NÃO conferido em print depois dessas três mudanças (só typecheck).
  Falta, em ordem:
  1. Fachada lá fora (o escuro em volta da janela): parede externa com textura e outras janelas, algumas acesas
     (`modular_urban_apartments_facade` do Poly Haven já baixado, ou modelado no montar.py) e assar de novo.
  2. Engatar com a cidade antiga: a câmera sai da janela e sobe pela fachada; passando do telhado, fusão para o filme
     de src/sites num instante já de cidade (prints c18/c21/c24 de /sites?t= tirados para escolher; olhar). Plano:
     iniciarSites ganha `inicio` (t inicial) e `comecar` (promessa: o relógio só anda depois) na Juncao; a abertura
     monta o motor dos sites (e a régua) por baixo, sem pintar, e na hora faz a fusão das telas. Cuidado: montar os
     dois motores juntos disputa a placa (montar durante a frase, não na entrada).
  3. Edredom: simulação de tecido no montar.py (colisão com colchão e travesseiros), depois assar de novo (~15 min).

## 2026-12-01: abertura, cursor mais rápido e recuo contínuo

- Pedido (VEREDITOS): metade do tempo antes de o cursor ser tomado; recuo pelo túnel mais suave; o recuo continua
  dentro da tela do PC.
- Feito: `ESPERA` 2 -> 1 s e `ROLANDO` 6 -> 3 s (`src/pages/abertura.astro`; a metade do ROLANDO é DEFAULT meu).
  Recuo novo (`recuo` em `abertura.astro`): a velocidade sai do zero sem tranco (rampa suave de 3 s até 2,6 m/s) e
  segue constante, sem frear na troca; começa 0,8 s antes (`INICIO_RECUO` = 3,6 s), a troca para o quarto ficou no
  mesmo instante (`TROCA_RECUO`); depois de ~40 m assenta devagar. O corredor ganhou telas atrás da câmera até z = 70
  (`paredes(70, 8.9, true)` em `src/abertura/tunel.ts`, sorteio próprio: as telas de antes ficaram iguais).
- Conferido: filme em quadros (`?auto`), o túnel segue recuando na tela do PC até a câmera sair pela janela; 16,7 ms
  por quadro aqui (1600x900) no túnel, na troca e lá fora. Não conferido: a suavidade em tempo real (o filme sem janela
  tira ~3 quadros por segundo), a placa integrada dele.

## 2026-12-01: o prédio por fora e a subida pela fachada (fatia 1 de 2)

- Escolhas dele (VEREDITOS): prédio residencial brasileiro; 15-20% das janelas acesas com luz de tela; a câmera sobe
  rente à fachada. Fatia 2 (depois do olhar dele): passando do telhado, fusão com o filme da cidade aos ~25 s
  (`src/sites/caminho.ts`: a câmera está a 70 m, olhando 16° para baixo, rumo 0 = o mesmo sentido em que a câmera
  olha o prédio), e dali o planeta.
- `blender/quarto/montar.py`: o prédio, tudo com nome 'F ...' (7 vãos x 8 andares, o quarto é o vão 0 do andar 0,
  4 andares acima; reboco bege, faixa de pastilha azul-escura nas lajes, janelas de correr com cortina, 19% acesas,
  condensadores de ar, varandas de vidro nos vãos ±1; cobertura com platibanda, casa de máquinas e caixa d'água fora
  do centro, antena com luz vermelha). Prévias: `--vista fora|telhado` (`referencias/quarto/fora-*.png`).
  `ceu_fora.py`: a noite de fora (céu azul-noite e o brilho da cidade embaixo), usada na prévia e no assar.
- `blender/quarto/assar_fachada.py`: assa só o prédio (o quarto fica igual) -> `public/ativos/quarto/fachada.glb`,
  `fachada-luz.webp`, `fachada.json`. `assar.py` agora deixa o prédio de fora.
- `src/abertura/quarto.ts`: carrega o prédio (se falhar, segue sem ele); cortinas desenhadas sem conta de luz (as
  acesas com dobras e o meio mais claro); luz vermelha piscando; céu azul-noite no fundo. A câmera anda numa curva
  só: monitor -> janela -> recua e sobe rente à fachada -> passa da platibanda olhando 16° para baixo.
  `DURACAO_QUARTO` 6 -> 12 s (monitor até o telhado). `?quarto=1` = no alto.
- (mais tarde, 2026-12-01) Segunda volta antes de mostrar: vidro de fora a 3% (a 8% parecia fosco cinza); no caminho da
  câmera as janelas acesas são fixas (`ACESAS` no montar.py: vão 0 andar 2, vão 1 andar 1, vão -1 andar 3); revestimento
  do vão da janela do quarto por fora (era uma moldura preta) e peitoril de fora 4 mm abaixo do de dentro; cortinas
  acesas com dobras irregulares e mais escuras; céu mais escuro; no alto a câmera continua subindo e recuando até
  TOPO + 14 m, 12 m para fora (o telhado fica só embaixo). `DURACAO_QUARTO` = 13 s. Assar a fachada: ~8 min.
- Conferido: prints em `referencias/quarto/subida-*.png`; filme `?auto` (sem parada na janela); 16,7 ms por quadro
  na fachada e no telhado (1600x900, aqui). Não conferido: em tempo real, na placa integrada dele.
- Conhecido: a pastilha e o reboco ficam um pouco borrados de perto (a luz assada cobre o prédio todo numa textura de
  4096); os condensadores de ar saem claros demais; o céu ainda é chapado (na fatia 2 a cidade entra por cima).
- (2026-12-01, "subida só pra cima ficou meio quadrada ... pra tras e pra cima ao mesmo tempo ... mais rápido") Lá fora
  agora é uma diagonal só: da janela, recua e sobe junto até TOPO + 10 m, 15 m para fora (vê o alto do prédio inteiro
  com o telhado); o olhar vai do quarto para 16° abaixo do horizonte ao longo da diagonal, sem parar na horizontal;
  velocidade em cúbica (pico menor); `DURACAO_QUARTO` 13 -> 8 s. Filme conferido (`referencias/quarto/diagonal-*.jpg`).

## 2026-12-01/02: o prédio no centro da cidade e a troca abertura -> cidade (fatia 2)

- Pedido e escolhas: ver VEREDITOS (2026-12-01, "subida e cidade"). Prints em `referencias/cidade-predio-2026-12-01/`.
- Prédio do quarto completo até o chão (`blender/quarto/montar.py`, peças 'G ...': andares de baixo, térreo com
  portaria acesa e garagem, laterais e fundos; o quarto fica no 8º andar). `assar_fachada.py` assa dois grupos: F (a
  frente perto do quarto, 4096, ~17 min) e G (o resto, 2048, ~5 min) -> `fachada.glb`, `fachada-luz.webp`,
  `resto-luz.webp`, `fachada.json` (fator e fatorResto). Construtor rápido em malha (`bloco`, `Face`) para as G.
- `src/sites/centro.ts` (novo): o prédio do quarto na cidade (x 96, de frente para a rua z = -120; o ginásio do outro
  lado) com a luz assada e `aparencia` (a conta que faz o tom neutro da cidade dar o mesmo que o AgX da abertura) e 17
  vizinhos desenhados por pixel (o mesmo módulo: vão 3,44 m, andar 2,9 m, janela com cortina, 15% acesas, faixa de
  pastilha, varandas; 6 cores). `noCentro` tira casa, muro, árvore e piscina do chão deles (`cidade.ts`, opção centro).
- `src/sites/caminho.ts`: `poseSubida` (a câmera se afasta do prédio de forma exponencial: sai da janela a ~2 m/s e
  chega às nuvens em 5 s; olhar de 5° a 63°; alvo janela -> meio do prédio -> chão do centro) a partir de
  `INICIO_PREDIO` = 26,4 s do filme da cidade. Depois das nuvens, a régua como antes. Conferência: `/sites?predio`
  (`&t=` congela).
- `src/abertura/quarto.ts`: o quarto atravessado em 2,5 s (`DENTRO`), chegando à janela na pose e na velocidade da
  subida; `desenhar(segundos)`; `?quarto=S` = S segundos depois da troca. As peças G no quarto também.
- `src/pages/abertura.astro`: monta a cidade (src/sites, modo abertura) e a Terra (src/regua) por baixo, ao abrir; a
  cidade desenha o 1º quadro e espera (`juncao.abertura.comecar`); na janela, a abertura tira a foto do túnel (para o
  monitor visto de fora), entrega e some (o WebGL dela é liberado 1,5 s depois). `?semCidade` = a abertura sozinha.
  `?medir` = paradas longas e etapas em `window.__longas` / `__marcas`.
- Conferido: filme `?auto` do túnel à Terra (a troca na janela sem salto; a cidade, o centro e a Terra aparecem);
  checagem de tipos. As texturas da cidade sobem uma por quadro (a parada de 2,7 s no 1º quadro virou várias de
  0,1 a 0,6 s).
- **Problema aberto (desempenho):** na primeira visita a cidade leva ~14 s para montar (quase tudo compilação de
  shaders da cidade, que já era ~7 s sozinha; com o túnel rodando junto, ~11 s), e a Terra monta depois dela. Se a
  pessoa clica cedo no site falso, o túnel roda durante a compilação (engasgos de 0,1 a 0,6 s) e a troca espera a
  cidade. Próximo passo proposto: uma rodada de desempenho (compilar menos variantes, a Terra junto, um contexto só ou
  montagem em etapas) antes de levar a abertura ao `/`.
- Não testado: na placa integrada dele em tempo real, celular.

## 2026-12-02 (madrugada): a abertura vira filme pré-renderizado (EM ANDAMENTO, parou no limite de uso)

Pedido e escolhas do Guilherme: ver o fim do VEREDITOS (2026-12-02): pré-renderizar no Blender do monitor até as
nuvens, tocado pelo scroll indo e voltando; luz "monitor + abajur fraco + cidade"; quarto "comum, com o realismo da
referência"; duas saídas para comparar (A pela janela, B atravessando o teto).

Divisão: um subagente ("nao-faz-mais", aberto nesta sessão) ficou com o Blender (blender/filme/, scripts/filme/); o
estado dele fica em blender/filme/LEIAME.md. Esta sessão fez o lado do site.

Feito (site):
- Túnel: o buraco ao lado do site falso foi fechado (`livre` em tunel.ts tira só as telas no lugar da vaga; a vaga
  foi para x -1,33, y 0,5); as estrelas seguem o mouse (mola lenta, até 18 px); o cursor novo (src/cursor.ts: ponto
  com espiral meio transparente que gira, liga quando o site falso sai); o recuo acelera até a saída da tela e depois
  desacelera para 0,8 m/s dentro do monitor.
- src/abertura/filme.ts + mp4.ts: o player. Baixa um MP4 H.264, decodifica com a WebCodecs só o trecho em volta,
  mistura dois quadros vizinhos e desenha o túnel ao vivo no monitor (plano no lugar da tela, câmera do camera.json,
  oclusores.glb como profundidade). Sem a WebCodecs, cai para um <video>.
- src/pages/abertura.astro: tirados a cidade ao vivo e o quarto ao vivo. Fases túnel -> auto (quadros 0..A, sozinho)
  -> rolar (scroll: filme 8 telas, com a parada pesando 2,6x; subida da Terra 2,2 telas; apagar 4,8 telas; mola
  5,5). A Terra (src/regua) monta na saída da tela e liga nas nuvens (src/regua/subida.ts, as contas tiradas de
  src/sites/iniciar.ts). Símbolo de scroll (do "mouse symbol.png") embaixo: some rápido ao rolar e volta parado.
- Gargalo do site falso: as imagens do túnel sobem para a placa uma por vez no tempo livre. A parada de 801 ms ao
  abrir caiu para no máximo 249 ms (medido com ?medir, sem gesto).
- scripts/abertura/filme-video.mjs: quadros WebP (blender/filme/quadros/<a|b>/<forte|fraco>/NNNN.webp) -> MP4
  (public/ativos/filme/<a|b>/<forte|fraco>.mp4, quadro-chave a cada 8, sem B). ffmpeg instalado (winget).
- Teste: scripts/abertura/filme-teste.mjs gera um filme sintético em public/ativos/filme-teste (NÃO vai ao ar:
  apagar antes de publicar); scripts/abertura/testar-filme.mjs rola e tira prints. Resultado com o sintético
  (/abertura?auto&filmeTeste&medir): troca aos 12,8 s; o túnel encaixa no monitor; scroll ida e volta; a Terra liga e
  desliga certo.

Falta (em ordem):
1. O Blender (subagente): filme.blend, rascunho, render final; depois rodar `node scripts/abertura/filme-video.mjs`.
   Contrato: camera.json com {fps, quadros, auto, parada, nuvem, corNuvem, cam:[[px,py,pz,qx,qy,qz,qw,fov]...]} em
   coordenadas do three; tela.json com os 4 cantos; oclusores.glb; o quadro 0 com a tela enchendo o 16:9 (fov 40°).
2. Conferir com o filme de verdade: o encaixe do túnel, a cor da nuvem do fim contra o véu da Terra (o "corte" nas
   nuvens que ele viu), o tamanho dos MP4.
3. Gargalos restantes: a Terra leva ~8 s para montar e tem uma parada de ~0,5 s no fim (montar mais cedo ou em
   etapas); a parada de 249 ms ao abrir.
4. Botão para comparar a saída A e a B (?saida=a|b já funciona).
5. Levar a abertura ao `/` quando ele aprovar.

### 2026-12-02, 03:20 em diante (depois do limite): o render da noite

- O subagente parou no limite de uso, com a cena pronta (blender/filme/filme.blend; ver blender/filme/LEIAME.md).
  Esta sessão assumiu também o lado do Blender.
- Achados: a cena custa ~40-55 s por quadro mesmo em 640x360 com 16 amostras. O peso eram as ~1.900 luzes de poste de
  verdade (o Cycles gasta raios de sombra com todas em cada amostra); o jacarandá com folhas transparentes não era o
  culpado. Saída (`renderizar.py --rapido --semruas`): luzes da rua desligadas e as poças de luz pintadas no chão
  também perto do prédio (menores e mais fracas que as de longe); árvore leve e opaca; sem guia de caminhos; menos
  rebotes; cena mantida entre quadros. Resultado: ~10 s por quadro a 640x360 e ~55 s a 1280x720 com 24 amostras.
- `luzes_de_cima()`: os apartamentos de cima ganharam luz (o B saía preto): a da cidade pela janela em todos, monitor
  aceso no 1º e no 2º, abajur no 3º.
- Render em segundo plano (log: blender/filme/render-noite.log): auto, a e comum do caminho A a 1280x720 / 24
  amostras (~5 h, desde 03:51); depois o b sozinho (fila). Saída: blender/filme/quadros/final/<trabalho>/png/.
- Contrato exportado: public/ativos/filme/{a,b}/camera.json, tela.json, oclusores.glb (simplificado: 157 peças, 1 MB).
- Depois do render: `node scripts/abertura/filme-video.mjs a` (e `b`) gera os MP4 (forte = tamanho do render, fraco =
  2/3); conferir /abertura (a troca no monitor, a nuvem contra o véu da Terra, as paradas longas com ?medir).
- Site: botão "Saída: A · janela / B · teto" no alto da /abertura (?saida=a|b; sem o B renderizado, cai para o A);
  foto do site falso em 1x numa tela de até ~1520 px reais.
- 06:10 a 07:30: dois consertos no meio do render. (1) Halo nas janelas da coluna do quarto vistas de fora: a luz de
  enchimento da janela ficava fora do vidro; foi para dentro (renderizar.py, antes de luzes_de_cima). (2) A luz pintada
  da cidade virou grade de poças iguais: refeita em `luz_pintada()` (poça alongada ao longo da rua com halo fraco,
  força sorteada por poste com ~6% apagados, sódio ou LED por trecho de rua, postes nas avenidas, bairros mais e menos
  acesos) e as copas com um brilho quente leve de baixo. O trecho comum recomeçou do zero às ~07:30 (~2h40), depois os
  quadros 90-144 do A (com a luz da janela nova) e o B. Conferido em prévias 640x360 (scratchpad, não guardadas).
- Testes com quadros reais (vídeo parcial, `node scripts/abertura/filme-video.mjs a`): a troca do túnel em tela cheia
  para o monitor sem salto; o túnel ao vivo encaixado no monitor por dentro do quarto, através do vidro e de fora.
- pagina.ts: a Terra monta no primeiro momento em que a pessoa para de rolar (ou antes do meio do filme); a fusão do
  branco da nuvem para a Terra ocupa ~1/4 de tela de scroll (era ~100 px); a barra de rolagem some; o túnel tem a
  resolução que se ajusta à placa (criarEscala 22 ms, mínimo 60%). O script da página saiu do .astro para
  src/abertura/pagina.ts (a checagem de tipos não lia o .astro).
- public/ativos/filme-teste apagado (o filme sintético; `node scripts/abertura/filme-teste.mjs` refaz).

### 2026-12-02, 09:25 em diante: a nuvem sem corte e as travadas da saída da tela

- O corte nas nuvens (ponto 3 do Guilherme) estava no próprio filme: o cartão de nuvem preso na câmera cobria a tela
  em 4 quadros (315 a 319; a câmera sobe ~100 m por quadro ali). Agora a nuvem é desenhada pela página, por cima do
  vídeo, com a MESMA conta do véu da Terra: `GLSL_VEU` em src/regua/glsl.ts, usado por src/regua/revelacao.ts e por
  src/abertura/filme.ts. O relógio do véu (voo) é negativo no fim do filme (a chegada por baixo: fiapos ralos desde
  -2,7 s, névoa que fecha em -0,15 s) e continua na subida da Terra no mesmo passo por pixel de scroll
  (pagina.ts, `vooPorQuadro`). Com o mesmo uVeu, filme e Terra mostram o mesmo pixel: a troca acontece dentro da
  nuvem fechada (u até 0,05) e não aparece. Conferido em prints a 8,0 / 8,02 / 8,05 / 8,1 telas: iguais.
- Antes da nuvem, a "bruma da cidade" (só no filme): subindo, a luz das ruas se espalha (desfoque lido dos mipmaps do
  quadro + brilho), o que também desmancha a grade regular dos quarteirões vista de 0,5 a 1,5 km. A parada vendo a
  cidade de cima (quadros 205-272) continua nítida.
- Render: o cartão e as camadas planas de nuvem saíram (`renderizar.py`, depois de `luzes_de_cima()`); os quadros
  316-333 do comum foram refeitos sem eles. O comum inteiro está pronto (189 quadros, luz pintada nova).
- Bug achado no teste: a versão forte nunca saía do túnel (esperava os quadros 0-12 do filme, e o decodificador dela
  só guarda até o 10 em volta do começo). Agora espera o primeiro grupo (0-8).
- Travadas na saída da tela, medidas com `?medir` (o console mostra quadros do filme acima de 30 ms): 863 ms ->
  nenhuma. Os programas do filme compilam enquanto o túnel corre (`compileAsync`) e são desenhados uma vez num pixel
  ao abrir (`filme.aquecer`, numa folga própria: no Windows o ANGLE só termina o shader no primeiro desenho); a foto
  do site falso também aquece dentro da textura do monitor (`passagem.aquecerTela`); essa textura já nasce do tamanho
  da janela e só encolhe quando sobra muito (realocar custava ~75 ms).
- Os números de tempo desta manhã foram medidos com o Blender ocupando a CPU inteira: servem para comparar, não como
  valor final. Medir de novo em build de produção com a CPU livre.
- 12:45: o A terminou (quadros 90-144 refeitos com a luz da janela por dentro) e o vídeo foi gerado de novo
  (a/forte.mp4 10,0 MB, a/fraco.mp4 3,9 MB, nenhum quadro repetido). Teste do caminho inteiro: quarto -> janela ->
  cidade -> bruma -> nuvem -> Terra -> apagar -> volta. Prints em referencias/abertura-filme-2026-12-02/.
- Mais dois achados do teste, corrigidos em pagina.ts: (1) voltando rápido do planeta para a cidade, filme e Terra
  andavam juntos e a Terra sumia por cima do quarto; agora eles se revezam (a subida só anda com o filme no fim, o
  filme só volta com a subida no zero), e a troca é sempre dentro da nuvem fechada. (2) Se a Terra ainda está
  montando, a subida espera dentro da nuvem (antes o véu acabava e aparecia a cidade limpa lá de cima).
- O B renderiza (log blender/filme/render-noite.log, ~90 s por quadro, termina ~14h). Depois: exportar o
  camera.json do B (`blender -b blender/filme/filme.blend -P blender/filme/renderizar.py -- --exportar`; hoje
  public/ativos/filme/b/ está vazio e o ?saida=b cai para o A), `node scripts/abertura/filme-video.mjs b`, testar.
- Falta medir em build de produção com a CPU livre (todas as medidas de hoje tiveram o Blender rodando junto).

### 2026-12-02, tarde e noite: o "blur", o scroll linear e a travada depois do monitor

O Guilherme testou (falas no VEREDITOS): qualidade do quarto e da cidade "com um blur" (o ponto principal; "a
modelagem parece estar legal"), demora para subir da cidade de cima às nuvens ("pode ser linear"), travada "na hora
que sai do monitor".

- Blur, causas achadas: (1) o render tinha borrão de movimento ligado (montar_filme.py, obturador 0,5): num filme
  tocado pelo scroll, o quadro parado fica borrado; (2) filtro de pixel 1,5; (3) render em 720p esticado na tela;
  (4) a página baixava a resolução do canvas no filme (o ajuste automático feito para o túnel).
  Feito: `renderizar.py` (ajustar) desliga o borrão e fecha o filtro em 1,15 para todo render; a página fica na
  resolução cheia durante o filme (o ajuste vale só para a textura do túnel no monitor). Prova: quadros de teste em
  1080p (blender/filme/previas/a_0046, a_0120, a_0240; 100, 134 e 85 s cada) contra os atuais, em
  referencias/abertura-filme-2026-12-02/6 e 7.
- Render 1080p do filme inteiro começou às 21:33, numa pasta nova (`--saida final1080`; o final de 720p continua
  como reserva): auto, a, comum, b. Log: blender/filme/render-1080.log. Estimativa: A pronto ~07h30, B ~11h.
  Uma fila em segundo plano gera os vídeos sozinha (log blender/filme/video-1080.log): ao fim do a, vídeo A; ao fim
  do comum, vídeo A; ao fim do b, `--exportar` (camera.json de A e B, com ritmo) e vídeos A e B. Se a sessão cair,
  os comandos estão no log; o vídeo é `FONTE=final1080 RESERVA=final node scripts/abertura/filme-video.mjs a b`
  (RESERVA: quadro que ainda não existe na 1080 vem da pasta antiga, esticado).
- Scroll linear: blender/filme/ritmo.py grava em camera.json quanto a imagem muda por quadro; a página distribui o
  scroll por isso (VISUAL_POR_TELA 2,4, PISO_RITMO 0,006). O filme passou de 8 para ~4,3 telas de scroll; a cidade
  de cima, de ~3,4 telas parada para ~0,2; a nuvem chega em ~4,25 telas. A altura do .ab-rolagem vem do JS.
- Travada depois do monitor: com a CPU livre, a saída em si está limpa (0 quadros atrasados em 24; nenhum quadro do
  filme acima de 30 ms). O que travava era a montagem da Terra começando logo depois (passos de 0,1 a 0,4 s) e, no
  teste dele, o Blender ocupando a CPU. Agora cada passo pesado da montagem (subir textura, o cálculo de uma vez, o
  primeiro desenho) espera a pessoa parar de rolar ou a nuvem fechada (`folga` em OpcoesDaRegua/carregarTextura;
  `folgaDaTerra` em pagina.ts). Conferido: as paradas da montagem caíram todas em momentos parados.
- Teste: `scripts/abertura/testar-filme.mjs` aceita LARGURA, ALTURA, ESPERA e PNG (variáveis de ambiente).
- Falta: abrir o vídeo 1080p no navegador quando sair; medir em build de produção com a CPU livre (até o render
  acabar a CPU fica ocupada); a cidade vista de cima continua simples (caixas e luz pintada no chão): ele não
  reclamou da forma, só do blur, mas é o próximo candidato se ele achar "estranho" depois do 1080p.

### 2026-12-02, 22:00 em diante: a lista da noite (instruções dele no VEREDITOS; a lista viva em .scratch/abertura-noite/LISTA.md)

- Ele escolheu a saída pela janela (o B saiu do botão e do render). A cidade do filme volta a ser a do site (as
  referências dele: cidade-2026-11-25/8-subindo-t29.5.png e 6-menos-brilho-mais-detalhe-t25.png): o site desenha a
  cidade da câmera de cada quadro ("placas", scripts/filme/placas.mjs + ?placas em src/sites/iniciar.ts, em 2x
  reduzida) e o Blender faz só o quarto, o prédio e os vizinhos por cima (renderizar.py --placas: cidade invisível
  para a câmera, fundo transparente, lua e ambiente azul). O vídeo junta os dois (filme-video.mjs).
- A subida não gira mais (camera.py): a inclinação para em 68° na vista de cima, rumo fixo, sem a parada longa. O
  filme passou a 279 quadros (J 144, nuvem 264). camera.json exportado de novo, com o ritmo.
- Tela de carregamento com a estrela (A1+A2), e o espaço da Terra com profundidade (A3: a câmera desloca com o mouse,
  as estrelas em "andares", balanço lento).
- Renders: blender/filme/render-1080.log. Ordem: auto (pronto 22:53) -> a até 88 (o quarto) -> modo placas: a 89-144 e
  comum. Placas já prontas (blender/filme/quadros/placas). Quando acabar: `FONTE=final1080 node
  scripts/abertura/filme-video.mjs a` e testar do começo ao fim (scripts/abertura/testar-filme.mjs e
  testar-carregando.mjs); depois medir em build de produção com a CPU livre (A5).
- Atenção: o vídeo que está em public/ativos/filme/a ainda é o antigo (334 quadros, cidade do Blender) e não bate
  com o camera.json novo (279) depois do quadro 144: até o vídeo novo sair, o trecho da cidade fica errado.
- 23:50: o Claude Code parou os trabalhos em segundo plano por falta de memória no PC (render do quarto no quadro
  a 65; a fila do modo placas e o vídeo nem começaram). Regra: só religar quando o Guilherme pedir. O modo placas
  ficou leve (a cidade do Blender sai do render: 4x mais rápido, prédios iguais). Para religar, a ordem é:
  `--trabalho a --ate 88` (normal, o quarto), depois `--trabalho a --de 89 --placas` e `--trabalho comum --placas`
  (todos com `--saida final1080 --res 1920x1080 --amostras 24 --rapido --semruas`), depois
  `FONTE=final1080 node scripts/abertura/filme-video.mjs a`.
- A5 medido em produção com a CPU livre: só paradas embaixo da tela de carregamento e o primeiro desenho da Terra
  num momento parado (detalhe na LISTA).

### 2026-12-03, madrugada: o filme 1080p pronto, e o que o teste do começo ao fim achou

- Render pronto às 03:41 (a 89-144 e comum no modo placas, com o arquivo leve; não parou mais). 469 PNGs conferidos
  inteiros (scratchpad/checa_png.py: anda pelos blocos de cada PNG e confere tamanho e CRC).
- Defeito 1, o quadro a 89 cortado: a 2a parada por memória o deixou pela metade e a volta o pulou (o arquivo
  existia). Refeito. `renderizar.py` (quadro_inteiro) e `filme-video.mjs` (pngInteiro) só aceitam PNG que termina no
  bloco IEND; o vídeo avisa e repete o anterior se achar um cortado.
- Defeito 2, os quadros 87-89 do vídeo (87 e 88 pretos, 89 só a cidade sem o prédio): o formato dos PNG mudava no
  meio da sequência (o quarto em RGB e os quadros com fundo transparente em RGBA; o preto em RGB e as placas em
  RGBA), e o ffmpeg remonta os filtros nessa troca e perde o que estava na fila ("Any frames buffered at time of
  reinitialization are lost", doc do -reinit_filter). `filme-video.mjs` (uniformizar) passa tudo para RGBA do mesmo
  tamanho antes de montar. Conferido: 85-93 seguidos, sem salto de brilho na troca de modo (88->89: +0,27; o passo
  normal entre quadros vai de -4,4 a +1,3). Vídeo: forte 24,2 MB, fraco 5,0 MB, 279 quadros, 190 com placa.
- Defeito 3, a "bruma da cidade" (desfoque na subida, feito em 02/12 para esconder a grade da cidade antiga do Blender):
  com a subida nova, mais curta, ela cobria quase toda a cidade de cima e virava um mosaico (print a 3,4 telas). Saiu
  de `filme.ts` (e os mipmaps que só ela usava). A cidade fica nítida, como na referência dele, até o véu da nuvem.
- Defeito 4, a imagem dupla: parado entre dois quadros, o site mistura os dois; onde a câmera anda muito de um quadro
  para o outro (a fachada sobe ~2,4% por quadro; a subida sobre a cidade, até 5,35%), cada janela, sacada e campo
  aparecia duas vezes (~50 px; print a 1,6 telas, quadro 118). Pode ser parte do "blur" que ele viu em 02/12.
  Medido em Python (diferença média entre os dois quadros misturados, 0-255): a mistura simples dá 12-30; lendo cada
  pixel através do plano certo da cena dá 2-5. Feito:
  - `scripts/filme/planos.py`: para cada par de quadros, mede candidatos (o chão y=h, a fachada z=c, um plano de frente
    para a câmera a uma distância) e grava o melhor em `public/ativos/filme/a/planos.json` (null quando nenhum ganha
    da mistura simples por 15%). Rodar de novo sempre que o vídeo ou o camera.json mudar.
  - `filme.ts` (F_FUNDO): com plano, cada pixel da câmera do ponto atual vira um raio, bate no plano e é lido no quadro
    de baixo e no de cima, cada um pela sua câmera (camera.json). Sem plano, a mistura simples.
  - `pagina.ts` ("assentar"): onde não há plano, com a pessoa parada a imagem vai em ~0,2 s para o quadro inteiro mais
    perto (o monitor usa o mesmo quadro, o túnel não escorrega).
  - Para comparar: `?semPlanos` (sem o alinhamento) e `?semAssentar`.
- Peso do vídeo forte, medido contra um CRF 12 (quase sem perda): CRF 19 (o atual) 24,2 MB, VMAF 99,7; CRF 21 18,6 MB,
  VMAF 99,6; CRF 23 14,3 MB, VMAF 99,4. A 1:1, o 23 alisa o grão da parede do quarto (a cidade fica igual). Fica o
  19 (a queixa dele foi de imagem mole); o 21 é a opção se a espera da tela de carregamento pesar. Testar outro:
  `DESTINO=pasta CRF=21 FONTE=final1080 node scripts/abertura/filme-video.mjs a` (não mexe no vídeo do site).
- Resultado dos planos: 268 de 278 pares com plano; a diferença média nesses pares cai de 14,2 para 3,3 (fachada
  17,5 -> 3,0; subida 22,7 -> 3,5; quarto 10,2 -> 3,3; a saída pela janela 16,7 -> 8,5). Conferido no navegador:
  parado no meio da mistura (0,88 e 0,61), a fachada e a cidade saem simples e nítidas
  (`referencias/abertura-filme-2026-12-03/1-...`). Sem planos, o assentar também deixa nítido (conferido parado).
- Defeito 5, as nuvens do site nas placas: a conta dos planos achou dois saltos no vídeo (quadros 266 e 269). As
  placas tinham as duas camadas de nuvem do site (y 2.250 e 2.600) e, por cima delas, o miolo do Blender aparecia
  como uma mancha escura "flutuando" na nuvem. `?sem=nuvens` era prometido no comentário de `cidade.ts` e ninguém
  lia; agora tira as duas camadas. As 13 placas acima de 2.250 m foram refeitas (as antigas ficaram no scratchpad da
  sessão), o vídeo montado de novo (forte 26,2 MB, fraco 5,3 MB) e os planos 258-277 refeitos
  (`planos.py a 258 277`).
- Defeito 6, a espera na nuvem: em produção, quem rolava sem parar ficava ~10 s parado dentro da nuvem até a Terra
  ficar pronta (passos medidos com `?medir`, marcas `regua-*`: texturas 2,6 s, compilação do shader grande 8,2 s sem
  travar, primeiro desenho 0,6 s). A compilação só começava depois de todas as texturas subirem, e cada subida espera
  uma folga. Agora: (1) a Terra começa a montar no clique da estrela (`entrar()` em pagina.ts), por baixo da
  explosão, que é CSS e não engasga com o começo da montagem; (2) com folga, as texturas do primeiro quadro chegam
  só decodificadas (`semSubir` em ativos.ts), o shader grande compila logo, e elas sobem depois, uma por folga
  (embutir.ts, "compilando"). O `/` e a `/regua` não passam folga e seguem o caminho de antes (conferido: a `/regua`
  monta, 18,2 ms por quadro; o `/` chega a sites-pronta).
- Medido em produção (build + preview, com a tela de carregamento, rolando com paradas de 1,6 s): a Terra pronta
  antes da nuvem (a subida já anda a 4,25 telas); paradas longas só por baixo da tela de carregamento (até 402 ms) e
  dentro da nuvem fechada (848 ms, o primeiro desenho da Terra); nenhuma no túnel nem no filme; 0 quadros atrasados
  no trecho automático. Pulando direto para a nuvem: a espera lá caiu de ~10 s para ~1,5 s.
- Decisões dele e o que falta: no topo do `PENDENCIAS.md` (peso do vídeo, o miolo escuro visto de cima, levar ao `/`).
- Nada commitado (regra dele). Arquivos desta madrugada: blender/filme/renderizar.py, scripts/abertura/filme-video.mjs,
  scripts/filme/planos.py (novo), public/ativos/filme/a/{forte,fraco}.mp4 e planos.json (novo), src/abertura/filme.ts,
  src/abertura/pagina.ts, src/regua/embutir.ts, src/regua/ativos.ts, src/sites/cidade.ts, as placas comum 0121-0133.

### 2026-12-03, tarde: a janela sem imagem dupla, o filme a 60 quadros/s, e o pedido novo da cidade

O veredito dele sobre o filme 1080p: "curti os graficos e a qualidade". Três queixas (VEREDITOS, 03/12 tarde), as três
medidas antes de mexer (laços de teste em `scratchpad`, descritos abaixo) e consertadas:

1. **"o site ainda ta lagando depois que sai da tela do monitor"**. Causa medida: cada quadro novo do vídeo subia para
   uma textura sRGB, e subir imagem para textura sRGB tira o Chrome do caminho rápido (~1 quadro de tela por imagem).
   Prova: com a subida desligada, tudo a 16,7 ms; a versão fraca (960x540) travava igual (não era o tamanho); o
   túnel no monitor pesava pouco. Conserto: as texturas do vídeo são RGBA comum e a curva sRGB é desfeita no shader
   (`ler` em `src/abertura/filme.ts`). Cor: a página com o caminho novo e com o velho difere 0,2-0,4 nível (de 255).
   Sessão de scroll de teste (rodas e pausas, Iris Xe, 1920x1080), antes -> depois: p90 33-50 ms -> 16,9 ms; no quarto
   33-50 ms por quadro -> 16,7-16,9; travadas > 50 ms 7-51 -> 2 (50-66 ms, no 1º movimento do scroll).
2. **"o quarto ainda tem blur [...] só quando to olhando pela janela"**. Causa: parado entre dois quadros, a página
   mistura os dois alinhados por UM plano; de fora, o plano escolhido era a fachada e o quarto (3 m atrás) saía dobrado
   (o teclado e a caneca duas vezes, como no print dele). Conserto: (a) a maquete da cena (`blender/filme/maquete.py`
   -> `public/ativos/filme/maquete.glb`, 189 mil triângulos, Draco, 0,30 MB; o decodificador do three em
   `public/ativos/draco/`, 0,25 MB): a página desenha a profundidade dela da câmera do ponto atual e lê cada pixel no
   lugar certo dos dois quadros, perto ou longe, e onde o ponto está escondido num quadro (atrás do batente) usa só o
   outro; onde a maquete não chega (a cidade das placas) segue o plano do par (`planos.json`); (b) parado, a imagem
   assenta sempre num quadro inteiro do render (antes só nos pares sem plano). Prints antes/depois em f 97,5 e 105,5.
3. **"o video na tela do pc fica solto"**. Medido: de f 95 a 120 o monitor do fundo ficava 2 a 23 px fora de onde o
   túnel era desenhado (o plano da fachada não passa pelo monitor). Com a maquete o monitor do fundo cai exatamente sob
   o túnel; e quando o quadro pedido ainda não decodificou (rolando rápido ou voltando), o túnel agora vai com o quadro
   que aparece, não com o que o scroll pediu.

Conferência nova: `?f=105.5` prende o filme num ponto (para print da mistura); `?semMaquete` compara com os planos
sozinhos; `?semAssentar` e `?semPlanos` seguem. Testado: `npx tsc`, `npm run build`, a tela de carregamento (pronta em
2,2 s, sem erro no console), prints em f 20,5 / 55,5 / 86,5 / 90,5 / 97,5 / 105,5 / 112,5 / 128,5 / 150,5 / 215,5.
Não testado: celular, Safari/Firefox, rede lenta.

Restos conhecidos: um serrilhado fino na beira de baixo de algumas janelas acesas durante a mistura (a maquete é
simplificada); a Terra ainda faz ~0,5 s de passos pesados uma vez, na primeira pausa depois do trecho automático (já
era assim); o `oclusores.glb` (0,99 MB) poderia ser trocado pela maquete (menos ~1 MB para baixar), não feito. Se o
filme.blend mudar (prédio, quarto, vizinhos), rodar de novo o `maquete.py` (~1 min).

Laços de teste (no scratchpad desta sessão, copiar se precisar): `sessao.mjs` (sessão de scroll com rodas e pausas,
lista as travadas por trecho do filme), `monitor_solto.py` (distância do monitor do fundo ao túnel, por par),
`interp.py` (fabrica o quadro i+1 a partir de i e i+2 e compara com o de verdade), `prints_f.mjs` (prints com `?f=`).

Pedido novo (VEREDITOS, 03/12 tarde): carros andando devagar e as luzes da cidade apagando aleatoriamente, ~20 s, a
partir da visão de cima, até sobrar só o prédio principal. Não começado: depende de decisões dele (perguntas na
resposta de 03/12 tarde; topo do PENDENCIAS). O filme é pré-renderizado e anda pelo scroll; isto anda pelo tempo, então
precisa de uma camada ao vivo sobre o vídeo.

Arquivos desta parte: `src/abertura/filme.ts`, `src/abertura/pagina.ts`, `blender/filme/maquete.py` (novo),
`public/ativos/filme/maquete.glb` (novo), `public/ativos/draco/` (novo, cópia de `three/examples/jsm/libs/draco/gltf`).
Nada commitado.

### 2026-12-03, noite: a travada achada e resolvida, o quarto consertado (render andando), a abertura no `/`

Pedido dele, palavras em `VEREDITOS.md` (2026-12-03, noite); a lista nova (só a introdução) no `PENDENCIAS.md`.
Aprovou o monitor preso e o quarto nítido. Respondeu: tela de carregamento = "O visual"; cidade GTA = "quadro de teste
dos dois" (Blender e site melhorado); luzes com o mouse = "Tudo, menos os carros".

- **Travada (causa achada com rastro do Chrome):** o Chrome no Windows decodificava o vídeo pela placa
  (D3DVideoDecoder) na MESMA linha do processo da placa que desenha a página: DoDecode ~43 ms por grupo e
  PictureBufferGPUResourceInitDone ~39 ms, 98% da linha ocupada. O teste de antes rodava no Chrome SEM janela, onde
  isso não aparece (16,7 ms "liso"). Com janela: mediana 19-50 ms, p90 117-183, p99 383-633, ~100 quadros > 50 ms,
  uma parada de 2,6 s na cidade de cima. Conserto (`src/abertura/filme.ts`, Decodificador): `prefer-software` e
  `optimizeForLatency: false` (91 quadros decodificados/s contra 53). Depois, com janela, roda do mouse: mediana
  16,7, p90 16,8, p99 17-33 ms, 0-1 quadro > 50 ms; o vídeo fica atrás do scroll em 6-9% dos quadros (~2 quadros,
  quase tudo na cidade de cima, onde um quadro muda pouco). Dois ou três decodificadores juntos não rendem mais
  (testado: disputam as linhas; 21 ms por quadro). `?decodificador=placa` e `?latencia=1` comparam.
  O tempo de placa do desenho do filme em si é 3-10 ms (`&gpu` mede; o túnel no monitor 1-13 ms).
- **Túnel no monitor:** consulta de oclusão no desenho da tela do monitor; atrás da parede (da fachada para cima) o
  túnel não é mais desenhado (`filme.telaAparece()`).
- **Tranco da Terra:** os passos pesados dela (~1,2 s somados) esperam a pessoa parada com o monitor fora da tela
  (imagem imóvel) ou a nuvem fechada (`folgaDaTerra`); antes caíam logo depois do trecho automático, travando o túnel.
- **Maquete no lugar do oclusores.glb:** a mesma maquete tapa a tela do monitor, recuada 1 cm ao longo do raio (a
  moldura não come a beira do túnel). Prints iguais aos de antes nos quadros 60/92/100/108. Maquete agora com 16 bits
  (0,36 MB); o oclusores.glb só baixa se a maquete falhar (`?oclusores` compara). -0,93 MB no carregamento.
- **Renders de reserva apagados** (421 MB: o 720p, a saída B descartada, as prévias). `renderizar.py` e
  `filme-video.mjs` agora têm `final1080` como padrão.
- **Quarto (caneca, mouse, livros):** `blender/filme/consertos_quarto.py` (caneca sem tampa e com café; mouse com
  divisão dos botões, costura da palma e rodinha; livros em cima das tábuas de 0,56 e 1,12 m, que é onde a estante do
  Poly Haven tem tábua: antes 0,42/0,84, atravessando). Aplicado ao `filme-leve.blend` (o `.blend1` é o de antes);
  `leve.py` chama sempre. Maquete exportada de novo. Prévias conferidas (quadros 50, 62, 70, 84).
  **Render em andamento:** quadros 46-175 (`blender/filme/render-consertos.log`; os quadros antigos estão em
  `blender/filme/quadros/antes-consertos/`, apagar depois de conferir). Quando acabar:
  `node scripts/abertura/filme-video.mjs a`, depois `python scripts/filme/planos.py a 44 177`, prints nos quadros
  50/62/84/100 e a medida com janela.
- **Subida da Terra ("corte", "vai pra frente do nada"):** não era um pulo (prints parados em u 0,97/1,0/1,02/1,1
  batem); era velocidade: um giro de roda endireitava ~49° e girava 30° em meio segundo. A subida agora tem
  velocidade máxima (0,3 de u por segundo: ~20°/s, a subida inteira em ≥ 3 s). `?semLimite` compara.
- **Trovão ("só um pisca"):** os raios da nuvem acendem quando a câmera passa pelo ponto deles e duram o tempo deles
  de verdade (~0,7 s), não o do scroll (`raioDe` em `src/regua/subida.ts`).
- **Scroll da cidade:** da fachada (quadro 140) para cima, 45% menos scroll (`CIDADE_DE`, `CIDADE_PESO` em pagina.ts).
- **Poeira do túnel em volta do mouse:** só a de ~1/8 da altura da tela em volta do ponteiro abre caminho e vai junto,
  acende um pouco, e volta em ~1 s (V_POEIRA em passagem.ts; nada na tela do monitor; nada com menos movimento).
- **A abertura é o `/`:** `src/abertura/Abertura.astro` (o conteúdo); `/` sem a barra das versões; `/abertura` com a
  barra e fora da busca; a entrada antiga do Gabriel em `/antiga` (`scripts/rolar.mjs` aponta para ela). Build ok.
- **A listra na Terra de cima:** NÃO reproduzida (prints e filmagem da subida em 1280 e 1920). Suspeitas: as
  "fileiras" de nuvenzinhas alinhadas com o vento e as sombras delas (planeta.ts, densNuvem: faixas paralelas que só
  existem perto da câmera) ou um momento diferente. Pedir a ele para marcar no print ou gravar (Win+Alt+R).
- Conferência nova: `?u=0..2` (prende a subida e o apagar), `?semLimite`, `?oclusores`, `?decodificador=placa`,
  `?latencia=1`, `&gpu`; `scripts/abertura/medir-filme.mjs --janela [--modo roda|rapido]`.
- Falta (lista nova): quadro de teste da cidade "vibe GTA" nos dois caminhos (o Blender precisa da máquina livre:
  depois do render); opções da tela de carregamento; luzes apagando com o mouse + a Terra repetindo o apagado +
  carros (depois da cidade escolhida).
