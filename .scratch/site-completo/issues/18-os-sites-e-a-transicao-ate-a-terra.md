# Os sites e a transição até a Terra

Type: prototype
Status: claimed

## Question

Como é, com acabamento final, o trecho que vai do site genérico até o primeiro quadro da régua (a câmera olhando
para baixo, de perto, sobre as luzes do Brasil)? A ideia está aprovada desde 2026-11-10: o site genérico, a câmera
recua e ele é um entre milhares iguais (a parede de sites), a parede vira as ruas de uma cidade, a cidade vira a
mancha de luz vista da órbita. Falta o desenho de cada momento e, principalmente, a transição entre eles.

Gabriel, 2026-11-14: "vamos já fazer a parte 1 dos sites, mas melhorar, fazer variações, criar a transição." E, no
mesmo dia: "ao longo da sequência do zoom não ser só luz: apresentar os postes, casas, nuvens e satélites, pra
mostrar o tamanho."

O que ele já disse sobre esse trecho: a ideia B é "genial" e "a transição ainda está ruim" (esboço 10); "com a
cidade inteira, a cidade ficou muito boa" (esboço 11); queria a cidade mais realista, com postes; a entrada não
pode ser curta ("só entra e sai"); o site genérico é feio de propósito e nunca é embelezado; a frase da parede é
"Milhares de sites dizem a mesma coisa."

Caminho: o agente de design cria 2 ou 3 variações dos quadros-chave (mudando uma coisa grande por versão), ele
escolhe olhando, o agente de código constrói, o animador cuida do movimento.

## Comments

- 2026-11-14: agente de design disparado para criar as variações dos quadros-chave. Saída em
  `scratchpad/designer-parte1/`; o que ele aprovar é copiado para `referencias/`.
- 2026-11-14, `designer-elite` entregou três variações em quadros-chave (22 min, 301 mil tokens, um corte por limite
  de uso). Copiadas para `referencias/parte-1-quadros/` (`variacoes.html` mostra as três folhas; os quadros soltos e
  `relatorio-do-design.md`, com a ficha de construção da versão 2, estão na mesma pasta).
  - Versão 1, recuo reto olhando de cima: o rascunho de hoje feito com cuidado; a cidade ainda lê como tecido, o
    que sugere que o "tecido" vem do caminho de cima para baixo, não da falta de acabamento.
  - Versão 2, a parede deita e vira o chão (a escolha do design): milhares e tamanho conhecido no mesmo quadro; a
    frase pousa no escuro acima do horizonte; termina no ângulo em que a régua começa. Fraquezas que ele apontou: a
    faixa da virada lê como dentes escuros; a cidade parece maquete arrumada; no meio aparece um horizonte com céu,
    e a régua começa sem céu (a câmera subiria, desceria e subiria de novo).
  - Versão 3, janelas: o quadro isolado mais forte (a janela) e a melhor cor, mas troca o poste pela janela, e a
    fala do Gabriel sobre a luz que esconde as estrelas é "luz de poste". Os prédios são caixas.
  - O design avisa que nenhuma das três está no acabamento pedido: são para escolher o caminho.
- Conferido pela sessão principal: abertos e olhados quatro quadros (parede deitada e cidade da versão 2, torres da
  versão 3, cidade da versão 1). As três folhas não foram abertas em tamanho cheio.
- Falta: o Gabriel escolher olhando.
- 2026-11-15, Gabriel escolheu: "escolho a 2, só que precisa melhorar os gráficos"; "não precisa ser São Paulo nem
  referência real as luzes, mas se for melhor pode ser também"; e mudou a parede: "esse site em HTML não precisa ser
  exatamente o mesmo. Eu acho que eles devem ser sites quase reais, e pegar referências como um similar ao Meu Site
  Contábil, e outros. Cada um é um diferente, mas o negócio é que eles são similares e não se destacam." Brief em
  `design/briefs/sites-e-transicao.md`. Disparados: `builder-elite` para construir a versão 2 de verdade (página
  `/sites` na cópia da régua) e `designer-elite` para desenhar o conjunto de sites quase reais.
- 2026-11-15: o `designer-elite` entregou dez sites quase reais com nomes inventados (cortado pelo limite de uso
  no fim, mas com tudo em disco); copiados para `referencias/sites-genericos/` (capturas, HTML, grades, créditos
  das dez fotos do Wikimedia Commons, CC0 ou domínio público). Conferido pela sessão principal: a grade 6x5 foi
  aberta e os sites leem como empresas diferentes sobre o mesmo esqueleto.
- 2026-11-15, Gabriel ao ver `/sites` em construção: "não tá bonito ainda"; "os sites são o mesmo, não tá como eu
  falei" (a parede ainda usava um site só); "as casas precisam melhorar muito todavia"; "junta os 2"; "finalizar
  agora". Virou a "Segunda volta" do brief; `builder-elite` retomado para ligar os dez sites, refazer as casas e
  juntar com a régua em `/inteiro`.
- 2026-11-15, `builder-elite` (rodou no Sonnet 5.5; contador acumulado 411 mil tokens) entregou a segunda volta na
  cópia de trabalho. Feito: os dez sites na parede (WebP, cerca de 950 KB os dois conjuntos; o site que abre é o 01,
  de contabilidade, agora como imagem e não mais HTML); casas em seis modelos, com muro, árvores, carros com farol,
  poça de luz dos postes e luz das janelas no chão; caminho de câmera em que a altura só sobe e o horizonte
  aparece uma vez; a página única `/inteiro`, que entrega para a régua por `montarRegua` com uma fusão de 1,6 s e
  depois passa o scroll para o apagar. NÃO resolvido, dito por ele: a virada ainda tem "dentes"; o quadro acima das
  nuvens continua turvo; a câmera ainda fica alta e as casas não parecem grandes; vitrines e algumas casas
  estouradas de claras. Peso do trecho por conta dele, não medido no navegador: cerca de 2,0 MB (alto) e 1,6 MB
  (baixo), sem o código.
- Conferido pela sessão principal: `/inteiro`, `/sites` e `/regua` respondem; `npm run typecheck` sem erro; uma
  captura da abertura de `/inteiro` com console sem erro; abertos e olhados os prints dele da parede, da cidade e
  do meio da fusão. Não reconferido: a montagem, o percurso inteiro ao vivo, celular.
- Não testado por ninguém: celular de verdade; menos movimento e sem WebGL (escritos, nunca rodados); o percurso
  inteiro só rodou uma vez, com salto de scroll simulado.
