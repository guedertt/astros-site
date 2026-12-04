# Decisoes de design: site da Astros

Estudio de websites. O site e o proprio produto: uma experiencia artistica, nao um site de vendas.
Aprovado por Gabriel em 2026-10-16.

## Direcao

Mistico, cosmico, majestoso. Um plano-sequencia: uma camera so, canvas 3D fixo, o scroll e o tempo do filme.

- Referencias: igloo.inc e lusion.co (Awwwards), Interstellar (escala, buraco negro, silencio e grave),
  A Chegada (nevoa, cinza, lentidao), No Man's Sky um pouco mais contido (cor da nebulosa).
- Interacao so por hover e scroll. Os unicos cliques do site sao saidas: abrir um projeto e chamar no WhatsApp.
  O botao de som e controle, nao experiencia.
- Cinco atos, em ordem:
  1. Estrela (0-10%): vazio e nevoa, uma gigante azul de brilho contido, no terco direito da tela (no celular,
     no terco de cima). A camera orbita: o hover gira o olhar, o scroll afasta e da meia volta. O mouse perto
     deixa a estrela instavel e acende uma poeira rala. Nada de raios, coroa ou anel em volta.
     Frase: "Todo site começa como uma estrela."
  2. Supernova (10-25%): colapso, flash, onda de choque esferica. Silencio, depois o grave.
  3. Nebulosa (25-50%): gas volumetrico com filamentos e vazios escuros (nunca veu cobrindo a tela). O mouse
     abre um tunel no gas que se fecha sozinho em ~5s; com som ligado, o movimento gera vento.
     Frase: "A Astros cria sites que ninguém esquece." No fim do ato o gas comeca a girar e achatar.
  4. Galaxia (50-75%): galaxia de areia (dezenas de milhares de graos que saem da nebulosa e assentam em
     dois bracos espirais; o mouse continua abrindo caminho). A camera sobe e ve a espiral inclinada.
     Projetos sao as 4 estrelas mais fortes (Inova Jovem, Desenrolando, FarmFeed, Dudu). Hover ou foco de
     teclado mostra nome + uma linha do que o site tem, desacelera a galaxia e toca uma nota (com som).
     Frase: "Cada estrela mais forte é um site nosso." Pendente: prints e URLs dos projetos (reflexo do site).
  5. Colisao e buraco negro (70-100%). Pedido do Gabriel em 2026-10-16: o buraco negro nao nasce da nossa
     galaxia; uma segunda galaxia chega, as duas colidem (simulacao fisica de tres corpos restrita, Toomre e
     Toomre 1972: caudas de mare longas), os nucleos se fundem e nasce um buraco negro gigante. A camera
     chega tao perto que ele nao cabe na tela: so a borda (arco de luz) aparece, a sombra enche a parte de
     baixo. "O seu começa aqui." e "Chamar no WhatsApp" por cima do escuro. Hover no botao acende o disco,
     acelera o giro e traz uma batida grave. Hover na areia so move a areia (sem empurrar tudo para fora).
     Pendente: numero do WhatsApp.
- Dials: VARIANCIA 9, MOVIMENTO 10, DENSIDADE 1.

## Ousadia

PROPOSTA (aguarda ok do Gabriel): o buraco negro gigante nascido da colisao, grande demais para caber na
tela, com o contato escrito dentro da sombra. Substitui a ideia anterior (lente entortando o texto do contato), rejeitada: letras feias e ilegiveis. O resto da interface e quase
invisivel: marca, botao de som e uma frase por ato.

## Trocas

Auto-revisao contra os tells de site feito por IA:
- Nebulosa roxa e azul brilhante trocada por rosa-poeira (#B85C74) e ion (#2E8C99), porque roxo com brilho e
  a assinatura de site gerado por IA.
- Cue de "role para baixo" trocado pela estrela que reage ao mouse: a instabilidade dela e o convite, sem texto.
- Serifada "mistica" trocada por Jost (revival da Futura), com motivo nomeado: a placa da Apollo 11 na Lua e
  os titulos de 2001 sao em Futura.
- Os atos sao sequencia real, mas nenhum numero 01/02 aparece na tela.
- Preto puro e #0B0B0B trocados por #05070D (preto-azulado do espaco); branco puro trocado por #E6E1D6.
- Mantido a pedido (2026-10-16): estrela azul. Azul com brilho e tell de IA, mas aqui tem motivo fisico: as
  estrelas que viram supernova sao gigantes azuis. O brilho fica contido e o resto da paleta continua igual.
- Removido a pedido: texto entortado pela lente (ilegivel) e o visual Interstellar do buraco negro.
- Trocado a pedido: hover na areia era um tunel discreto; virou vento (empurra, redemoinho, arrasto, brilho).
- Removido a pedido: raios da coroa, halo grande e anel de poeira. Poluiam e tiravam a sensacao de vazio.
- Mantido a pedido: WebGL e animacao presa ao scroll como base do site (normalmente proibido). Com
  prefers-reduced-motion, o site mostra estados parados por ato, trocados so por opacidade.

## Fora de escopo

- SEO competitivo e captura de leads. Escolha consciente: o site e vitrine, nao loja nem funil. Ninguem do time
  "conserta" isso adicionando secao de site comum.
- Tudo do kit de template de agencia (ver meusitecontabil.com.br, meumarketingcontabil.com, internete.se):
  hero com titulo + subtitulo + dois botoes, grade de cards de servico com icone, contador "+500 clientes",
  carrossel de depoimentos, faixa de logos, FAQ em acordeao, WhatsApp flutuante, pop-up de captura, foto de
  banco, verbo de folheto ("potencialize").
- Teste de toda tela: se ela cabe no site do meusitecontabil trocando so o logo, volta.

## Roda de design de 2026-11-09 e 10

Conversa de Gabriel com duas lentes (engenharia e design). Esta secao so acrescenta; onde ela contradiz o
texto acima, vale esta.

### Fechado por Gabriel

- Posicao ("why us"). Teste dele: nao vale "somos melhores" nem "ouvimos melhor"; tem que ser o que a Astros
  faz que outra nao faz. Tres camadas: inimigo mostrado e nao escrito (os postes: sites todos iguais e todos
  acesos; com tanta luz de poste ninguem ve estrela); crenca escrita, frase dele: "Estrelas não pedem para
  serem vistas. Apenas são."; oficio: o site que nao poderia ser de mais ninguem.
- E opiniao, nao renuncia: aparecer no Google nao e o foco nem o argumento, mas a Astros nao abre mao disso
  no site do cliente. A posicao contraria ao popular e de proposito.
- "Alma" e criterio interno, nao texto de tela. O criterio verificavel e o teste do logo (ver "Fora de escopo").
- Prologo: o site abre como template generico de agencia, que some sozinho e rapido. E a tela de carregamento
  e nao depende do scroll (se dependesse, o visitante veria um site feio). EXCECAO ao "Fora de escopo": o kit
  de template aparece esta unica vez, para ser apagado.
- Ceu de cidade: depois do prologo o ceu esta lavado por clarao de cidade, e e o gesto do visitante que o
  limpa ate sobrar a estrela. O poste e experiencia para o visitante, nao so animacao de video.
- Galeria: e o ato 4 aprofundado (a camera visita cada estrela de projeto pelo scroll e a abre), sem sala 3D;
  substitui o rotulo que so aparecia com o mouse. O processo de cada projeto fica numa pagina propria, montada
  a partir da secao "Trocas" do decisoes.md de cada projeto. Mostrar o processo e importantissimo (Gabriel).
  Fica fora da versao 1.

### No prototipo como padrao, SEM aprovacao (esbocos/09-versao-1.html)

- Abertura por apagao (as outras tres variacoes seguem em ?v=1, 2 e 3). Decide assistindo.
- Poste como luz, sem poste desenhado. Clarao em salmao sujo (#B58A78 e #6F6C74), nao laranja, para nao
  disputar com o acento acrecao.
- A frase das estrelas em dois tempos: "Estrelas não pedem para serem vistas." no ceu lavado; "Apenas são."
  quando as estrelas aparecem. Substitui "Todo site começa como uma estrela."
- Ato 3: "O site que não poderia ser de mais ninguém." no lugar de "A Astros cria sites que ninguém esquece."
- A gigante azul aparece velada no ceu lavado ("lua de dia"). Os dois revisores avisaram: le como planeta.
- O ceu nao limpa sozinho; sem gesto, so "respira". Uma vez limpo, nao volta a sujar.
- O filme nao cresce: o ceu de cidade ocupa o comeco do ato 1 (2100vh mantidos).

### Em aberto

- Idioma (ingles e portugues em enderecos separados; contato em ingles por e-mail).
- Regua de desempenho (celular comum manda; tres niveis de qualidade).
- Reacao de Gabriel ao 07 e ok no contato escrito dentro da sombra do buraco negro.
- Texto do processo e imagens dos 4 projetos (FarmFeed nao tem decisoes.md).

## Virada de 2026-11-10 (depois de Gabriel ver os esbocos 09, 10 e 11)

Onde contradiz o que esta acima, vale esta secao.

### Fechado por Gabriel

- O filme dos 5 atos sai do caminho: as partes "nao tem um objetivo claro", "um monte de animacao que nao faz
  nada"; "o resto das ideias nao tem nada a ver com nada".
- A espinha do site e a ideia B do esboco 10 ("genial"): o site generico e um entre milhares iguais, e juntos
  viram a luz da cidade. Versao com a cidade ("a cidade ficou muito boa").
- O plano da Terra: embaixo o planeta a noite com as luzes reais, em cima o espaco lavado de luz; quando a luz
  de baixo apaga, a de cima acende. No computador a Terra e uma meia-lua larga e achatada, que termina nas
  laterais. No celular pode ser diferente. O planeta precisa ser realista; o resto da qualidade grafica vem depois.
- Depois das estrelas, close numa estrela. O que vem dali (portfolio com processo, equipe, venda) ainda nao
  foi desenhado.
- A ideia que organiza: o filme e o processo de fazer um site, junto com a estrela, a galeria e a venda.
- A distincao central: "Nao e voce que vai atras das pessoas: as pessoas vao ir atras de voce."
- Texto: a imagem e a representacao metaforica; a fala e formal e objetiva e fica "de frente para a imagem".
  Tom serio e com autoridade ("damos forma ao que se diz" e o modelo). Sem graca nenhuma. Nao e texto mistico:
  o misticismo e o horror cosmico sao o sentimento do espaco e entram pelo design. Uma frase so liga a metafora
  ao real. "Unico" pode e deve aparecer, como pergunta ao cliente. Ainda e pouco texto; vem mais depois.
- Posicao premium: "nao e a empresinha do seu Jorge que tem um site: e um site foda e um site premio".
- Modo de trabalho: sem workflow nesta fase; explicar o que penso antes de construir; prototipo barato.

### Frases no esboco 11 (rascunho; Gabriel: "para esse inicio ate que ta bom")

1. Milhares de sites dizem a mesma coisa.
2. Num mundo de sites iguais, todos vendendo, não sobra espaço para o que é único.
3. Mas o que só a sua empresa tem continua lá.
4. Como as estrelas, um bom site não pede para ser visto: é procurado. (a ponte; redacao ainda em aberto)
5. O que faz a sua empresa ser única?
6. Damos forma a isso: um site que só poderia ser seu.

### Em aberto

- Quais projetos entram no portfolio para sustentar a posicao premium (ninguem abriu os quatro ainda).
- A entrada roda sozinha por tempo; decidir se o scroll puxa a camera desde o comeco.
- Idioma, celular real e desempenho, cidade mais realista, o desenho do close.

## Plano em duas partes (2026-11-10, fim do dia)

Pedido do Gabriel: documentar tudo, comecar a dar estrutura, fazer o design real da primeira parte e, ao mesmo
tempo, avancar a segunda.

- Parte 1 (do site generico ate o close na estrela): design real, projeto de verdade. Brief em `design/parte-1.md`.
  Fica com tres frases, cada uma com pelo menos uma tela e meia de scroll ("os textos tem muito pouco tempo de
  scroll entre eles").
- Parte 2 (depois da estrela): ponte, pergunta, oficio, portfolio com o processo, equipe, venda. Pensamento em
  `design/parte-2.md`. Recebe as outras tres frases e e onde cabe mais texto.
- Sem foco em seguranca nem em desempenho nesta fase: "vamos comecar so conseguindo tirar isso do papel".
- DEFAULT sem aprovacao explicita: o projeto de verdade comeca na raiz desta pasta, em Astro + Tailwind 4 +
  Three.js (a stack ja prevista). Os esbocos ficam intocados.
- Portfolio (Gabriel, 2026-11-10): o site da Astros e o projeto principal, com o proprio desenvolvimento explicado;
  ao lado, o Desenrolando bem explicado; FarmFeed indeciso; cliente grande entra quando existir. Roteiro com os
  textos em `design/parte-2.md`.
