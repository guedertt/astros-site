# A régua: um trecho levado ao acabamento final

Type: prototype
Status: open

## Question

Como é "gráfico bom" para o Gabriel? Ele disse que tudo está fraco, sem detalhar, e não quer dar referência
visual. Um trecho é levado ao acabamento final em 2 ou 3 variações curtas, para ele julgar olhando. O que ele
aprovar vira a régua de qualidade e de técnica para os outros trechos.

Qual trecho é a régua, e o que está feio nele hoje, nas palavras dele?

## Comments

- 2026-11-14, Gabriel aceitou ("Q3 aceito") a régua ser a Terra lavada com o céu limpo, feita pelos dois modelos
  a partir do mesmo brief, com ele julgando sem saber qual modelo fez qual. Ele lê e aprova o brief antes de os
  agentes rodarem. Brief: `design/briefs/regua-terra.md`.
- Ele ainda não disse o que está feio na Terra hoje.
- 2026-11-14 (depois), Gabriel: "sobre qualidade eu quero algo nível Cyberpunk"; "sobre o não estar bom, talvez
  seja porque tá querendo ser só realista de certa forma, e não é sobre ser apenas realista, é sobre ser muito
  lindo." O brief ganhou a seção "Beleza antes de realismo": realista é o piso, o alvo é uma imagem linda.
  Leitura de agente, a confirmar: "nível Cyberpunk" = nível de acabamento de jogo grande, não estética de neon.
- 2026-11-14 (depois), Gabriel confirmou a leitura: "é sobre beleza, não sobre RTX e ray tracing. Pra tu ter
  comparação, eu diria que um Minecraft com shaders está mais bonito que o nosso site atual." O brief foi
  atualizado com a confirmação e a comparação.
- 2026-11-14, veredito do Gabriel depois de ver A e B às cegas: "o A ficou muito melhor, mas assim muito melhor
  mesmo, ainda não perfeito." A régua A (cópia em `.claude/worktrees/agent-a87e95202365f71b7`) é a base. O ticket
  continua aberto: falta ele dizer o que não está perfeito, o agente terminar o que ficou pela metade (relatório,
  crédito do material, números de peso por nível) e ele aprovar a versão corrigida.
- 2026-11-14, Gabriel sobre a régua A: "ainda não está bonito o suficiente, tem coisas que tão muito básicas, e
  que não dão a grandeza necessária ainda"; "não é melhorar os gráficos, porque aumentar a qualidade do que tá ali
  em questão de pixel ou polígonos não resolveria". Autorizou usar agente de design, de código ou de animação.
- Diagnóstico de agente (skill `designer-web`), a confirmar com ele: a técnica da A serve; falta direção de arte.
  O quadro é o de um papel de parede: o planeta aparece como uma bola do tamanho da tela, centrado, com halo
  uniforme, câmera quase parada, tudo visível desde o primeiro segundo, sem nada que dê medida.
- Três ideias propostas a ele, uma frase cada (ele escolhe ou mistura; depois viram três variações sobre a A,
  mudando uma coisa grande por versão, para ele julgar olhando):
  1. Perto demais: a câmera fica baixa, o horizonte é quase uma linha reta, o planeta não cabe na tela e passa
     devagar por baixo.
  2. A sombra: apagadas as cidades, a Terra vira um vazio preto que tapa metade do céu; percebe-se o tamanho dela
     pelas estrelas que faltam.
  3. A virada: começa olhando para baixo, só cidade e luz, sem céu; conforme apaga, a câmera levanta e o céu toma a
     tela inteira, com a Terra reduzida a um arco fino embaixo.
- 2026-11-14, Gabriel escolheu a direção: "eu acho que vai da 3 misturada com a 1, depois pra 2, mas se for escuro
  completo não faz sentido e não fica bom também. Tem os efeitos de luz e reflexão na atmosfera, nuvens e tudo
  mais que precisa ficar nos dois períodos." A direção foi escrita no fim do brief (`design/briefs/regua-terra.md`,
  "Segunda volta") e o agente da régua A foi retomado para entregar três variações dela em `?v=1`, `?v=2` e `?v=3`,
  mais o que ficou pela metade (crédito do material, peso por nível, relatório).
- 2026-11-14, agente de design (prompt de `designer-elite`, Fable 5.2; 15 min, 253 mil tokens, cortado uma vez pelo
  limite de uso e retomado). Entregou quatro quadros-chave da direção escolhida, em computador e celular, feitos
  com o material real da cena, mais o veredito e a ficha para o código. Copiados para `referencias/regua-quadros/`
  (`sequencia.html` mostra os quatro em ordem; `relatorio-do-design.md` e `medidas.json` trazem os números).
  Conferido pela sessão principal: os quatro quadros de computador e o último de celular foram abertos e olhados.
- O que o design diagnosticou na régua A, em ordem: câmera alta demais (a Terra vira uma bola); metade do primeiro
  quadro é um degradê laranja vazio, que contradiz a frase "não sobra espaço"; a câmera não se mexe, então nada
  vira; no fim, a Via Láctea e a Terra brigam e a borda azul não tem fonte de luz; o meio não tem imagem própria;
  as frases flutuam em vez de pousar onde a imagem é escura por natureza.
- Escolhas grandes do design: altitude fixa de cerca de 500 km (só o olhar levanta); voo ao longo da costa, rumo
  nordeste, para o mar ficar no quadro até o fim; duas luzes que nunca mandam juntas (quente das cidades, por
  baixo; fria do lado da galáxia, por cima, que já existe a 16% no primeiro quadro, então nada fica preto); o
  tamanho se mede pela linha fina de luminescência do ar e pela galáxia cortada pela borda da Terra.
- Limites que o próprio design apontou: são quadros de composição, não o site; nuvens em flocos duros de perto (o
  mapa de nuvens de 2k é grosso); São Paulo estourada e cortada num quadro; no celular o mar toma metade do
  primeiro quadro; o movimento não foi julgado (é do animador).
- Falta: o veredito do Gabriel sobre os quadros. Só depois o agente de código faz a cena bater com eles.
- 2026-11-14, veredito do Gabriel sobre os quadros do design: "o caminho tá bom", "a qualidade gráfica tá muito
  melhor". Falta, nas palavras dele: coisas que mostrem o tamanho (postes, casas, nuvens, satélites); relevo; o céu,
  "que ainda é uma imagem estática feia"; "principalmente a luz atmosférica tem um glow, e tá faltando toda essa
  parte, tendo só uma linha estranha"; "a região que tá iluminada parece só um wallpaper, uma textura jogada por
  cima. Falta depth em geral." Liberou: "as luzes e coisas não precisam ser realistas geograficamente falando."
  Virou a seção "Terceira volta" do brief. Próximo: o agente de código constrói a cena de verdade em cima dos
  quadros; depois o design revê os prints reais e o animador cuida do movimento.
- 2026-11-14, terceira volta entregue pelo agente de código (régua A, Fable 5.2; 28 min, 677 mil tokens, 222
  chamadas). A página `/regua` (porta 4341) segue a câmera e a composição dos quadros do design e ganhou relevo
  (dado de altura da NOAA, exagerado 8 vezes), lâmpadas com lugar próprio e luz no ar em fatias de altura,
  atmosfera como camada que brilha (quente sobre as cidades, azul sobre o mar), nuvens com altura, céu com estrelas
  de catálogo que cintilam e a Via Láctea em faixa diagonal, e 4 satélites.
- Conferido pela sessão principal: página responde; `npm run typecheck` sem erro; 7 prints em 1440x900 e 390x780
  com console sem erro (`scratchpad/regua-v3/`); abertos e olhados os de computador em apaga 0, 0.5 e 1. Não
  reconferido: a montagem e os números de peso e de quadros por segundo.
- Pendências que o próprio agente declarou: peso acima do alvo (alto 8,75 MB contra 8, por conta e não por medição;
  baixo 3,20 MB contra 3); três materiais com licença "a conferir" (relevo da NOAA, catálogo Hipparcos da ESA,
  máscara de água derivada do OpenStreetMap); satélites nunca vistos num print; nuvens de perto ainda em flocos
  duros; relevo discreto com as cidades acesas; a Terra do fim mais clara e azul que a do quadro do design; a
  frase 2 no limite da leitura sobre nuvens claras; o movimento não foi julgado.
- Falta: o veredito do Gabriel assistindo. A revisão dos prints reais pelo `designer-elite` e o ajuste de
  movimento pelo `animador-elite` ficam para depois do que ele disser.
- 2026-11-14, veredito do Gabriel sobre a cena real: os seis defeitos listados "realmente são erros"; "o universo em
  si ainda tá meio parado"; "eu mover o mouse não dá uma mexidinha na câmera, que já ajuda muito"; "os detalhes da
  Terra, como cidades e relevo, ainda tá bem ruim, principalmente na parte de luz, mas na sombra também"; "ainda
  está um pouco chato". Virou a "Quarta volta" do brief. O agente de código foi retomado para os itens concretos;
  o `designer-elite` revê os prints reais para dar a direção de cidades e relevo.
- 2026-11-14, revisão do `designer-elite` sobre os prints reais da terceira volta (7 min, 94 mil tokens). Veredito
  em `referencias/regua-quadros/veredito-detalhes-da-terra.md`. Em ordem: a cidade não tem anatomia e o grão é
  grosso (toda luz é o mesmo disco de uns 8 px, numa cor só); há luz demais e o chão tem a cor da luz (pixels claros
  em 9,5% da terra, contra 0,3% a 1,6% nas fotos reais da estação espacial); o relevo não recebe luz de lado, então
  não existe; no escuro não há o que olhar e a costa some. Repassado ao agente de código como item 9 da quarta
  volta. O agente de código e o de design do trecho dos sites foram cortados pelo limite de uso e retomados.
- 2026-11-14, quarta volta entregue pelo agente de código (o contador marca 18 min, 804 mil tokens e 273 chamadas;
  não está claro se inclui a volta anterior). Os nove itens entraram: mouse desloca o olhar (até 2 graus, com
  atraso); deriva, nuvens andando, cintilação, relâmpagos e satélites; nuvens em massa com sombra; luar baixo do
  lado do mar nos dois períodos, desenhando o relevo; Terra do fim escura e prateada com reflexo no mar; satélites
  provados num print marcado; cidades redesenhadas no shader (grão de 1 a 1,5 px, fios de estrada, bairros, miolo
  branco só nas metrópoles, três famílias de lâmpada, chão frio entre as cidades).
- Medido pelo agente: peso alto 7,45 MB, médio 4,77 MB, baixo 2,81 MB (dentro dos alvos); pixels claros sobre a
  terra 3,87% no começo (alvo 3%; era 9,5%) e 3,77% em 0,25 (alvo 4%; era 13,8%).
- Licenças: relevo NOAA ETOPO 2022 é CC0 (lido na página); o catálogo Hipparcos da ESA é só para uso não comercial e
  foi trocado por estrelas tiradas do Deep Star Maps da NASA; a máscara de água do OpenStreetMap foi trocada pelo
  próprio relevo. Ressalva dele: o serviço da NOAA usado junta vários modelos, e não está escrito que sobre a
  América do Sul é o ETOPO 2022. As linhas da NASA valem pela anotação de voltas anteriores, sem releitura.
- Conferido pela sessão principal: página responde; `npm run typecheck` sem erro; 7 prints oficiais com console
  sem erro (`scratchpad/regua-v4/`); abertos os de computador em apaga 0, 0.5 e 1. Não reconferido: montagem,
  pesos, medidas de luz.
- Pendências declaradas: mouse não testado (o Chrome sem janela não tem ponteiro); relâmpagos e nuvens andando não
  aparecem em print; o primeiro quadro pode ter ficado escuro demais para a frase "não sobra espaço"; fios de
  estrada não se leem como fios; a frase 2 ainda cruza nuvens claras; estrelas de mais com o mesmo tamanho; do
  veredito de design não fez a hierarquia medida de cidades, rios e represas em prata, nem a marca da cidade
  apagada. Não usou a cor de acento da marca nas luzes, por causa do veredito antigo do Gabriel.
- Falta: o veredito do Gabriel assistindo, com o mouse.
- 2026-11-15, veredito do Gabriel sobre a quarta volta: "mouse aumentar uns 50%"; "a Terra em si: a Terra não tem
  textura nem profundidade. Não digo da luz ou nuvem, mas a Terra em si." Ele salvou quatro imagens de referência na
  raiz do projeto (copiadas em `referencias/terra-referencias-do-gabriel/`). Virou a "Quinta volta" do brief; o
  agente de código foi retomado.
- 2026-11-15, quinta volta entregue pelo agente de código (o contador acumulado do agente marca 891 mil tokens).
  Mouse 50% mais forte (3 graus de lado, 2 de alto). A luz virou baixa e dourada, com o azul do céu nas sombras, a
  mesma nos dois períodos. Mar com base azul, manchas de tom, vento que quebra o reflexo e caminho de luz largo.
  Terra firme com cor de um recorte novo do Blue Marble (mata, campo, serra) e encosta dourada contra encosta azul.
  Nuvens com altura de verdade (o olhar atravessa a camada; a torre da frente tapa a de trás; sombra comprida).
  Borda com azul vivo.
- Conferido pela sessão principal: página responde; `npm run typecheck` sem erro; 7 prints oficiais com console
  sem erro (`scratchpad/regua-v5/`); abertos os de computador em apaga 0, 0.5 e 1.
- Pendências declaradas pelo agente: de perto as nuvens parecem montes de merengue; a frase 1 fica sobre nuvem
  clara e a frase 2 cruza nuvens iluminadas; a terra firme ainda escura demais para mata e campo se distinguirem;
  rios não aparecem como fios; o reflexo é prata, não o rosa e pêssego da referência; no celular as nuvens tomam
  mais da metade do primeiro quadro; a linha de crédito do recorte novo do Blue Marble NÃO foi acrescentada no
  `CREDITOS.md`; a velocidade do nível alto não foi medida depois do último corte (antes dele: 51 a 61 quadros por
  segundo em tela retina na RTX 3050); memória de textura do alto estimada em 183 MB; mouse nunca testado.
- Peso medido pelo agente: alto 7,78 MB, médio 5,10 MB, baixo 2,89 MB.
- Falta: o veredito do Gabriel assistindo.
- 2026-11-15, veredito do Gabriel sobre a quinta volta: "ficou muito melhor, mas ainda parece algo sólido feito de
  argila, até a água. Mas a iluminação tá bem melhor." Virou a "Sexta volta" do brief (matéria de cada coisa; régua
  embutível para a junção). Agente de código retomado.
- 2026-11-15, sexta volta entregue (contador acumulado do agente: 958 mil tokens). `src/regua/embutir.ts` com
  `montarRegua` (a `/regua` roda por ela; `/inteiro` a usa). Matéria: água quase preta fora do reflexo e reflexo em
  faíscas; nuvem com borda que se desfaz e beira que acende; mata mais escura e áspera que o campo; ar azulado no
  longe; sombra macia atrás das frases; crédito do Blue Marble novo registrado. Achou e consertou um problema
  sério: o nível alto levava mais de 3 minutos para montar o shader; reescrito, carrega em cerca de 11 s.
- Medido pelo agente: peso alto 7,78 MB, baixo 2,91 MB; alto em tela retina 66 a 80 quadros por segundo na RTX 3050.
- Pendências dele: nuvens de perto ainda são montes arredondados; ao longe as faíscas viram um tapete de pontos
  regulares; terra firme quase uma massa escura só; nenhum rio visto brilhando; `desligar`, religar, `desmontar` e
  os valores de `camera()` não exercitados; mouse nunca testado.
- Conferido pela sessão principal: typecheck sem erro; aberto o print dele do meio do apagar.
