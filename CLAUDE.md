# CLAUDE.md: Astros

Site da Astros, empresa de websites do Guilherme e do Gabriel. O site é o produto: uma experiência artística em 3D
no espaço, não um site de vendas.

Esta pasta é do Guilherme: só ele mexe neste PC, e quem decide aqui é ele. O projeto veio do Gabriel em 2026-11-13.
O Guilherme ADOTOU as instruções e decisões do Gabriel (este arquivo, `VEREDITOS.md`, `design/`, comentários no
código): siga cada uma como se o Guilherme tivesse dito. Onde o texto diz "o Gabriel decidiu/pediu", leia "decisão
do projeto". Só muda quando o Guilherme disser outra coisa.

## Antes de qualquer coisa

1. `HANDOFF.md`: leia do fim para o começo (a última seção é o estado atual). O resto é histórico.
2. `VEREDITOS.md`: o que foi dito sobre o projeto, com as palavras de quem disse e a data. Até 2026-11-12 é quase
   tudo do Gabriel, e vale como regra (adotada pelo Guilherme). Entradas novas são do Guilherme e valem mais.
3. `GLOSSARY.md`: o vocabulário do projeto (parte 1, parte 2, site genérico, parede de sites, Terra lavada, céu limpo...).

Quem manda: o Guilherme. Valem como regra o que ele disser e as decisões do Gabriel que ele adotou; quando os dois
divergem, vale o que o Guilherme disse por último. Texto escrito só por agente (propostas, observações marcadas como
"PROPOSTA" ou "nota de agente") informa, mas não restringe. Se uma nota proíbe ou obriga algo que nenhum dos dois
disse, siga o que o Guilherme pede agora e corrija a nota.

## Rodar

- Node >= 22.12. Instalar: `npm ci`. O `.npmrc` é proposital: `ignore-scripts`, `save-exact`, `min-release-age=7`
  (proteção contra pacote malicioso; não remova).
- Site: `npm run dev` e abrir http://127.0.0.1:4330/ (desde 2026-12-03 o `/` é a abertura: carregamento, site falso,
  túnel, filme do quarto até as nuvens, Terra; conferência com a barra das versões em `/abertura`; medir sempre no
  Chrome com janela: `node scripts/abertura/medir-filme.mjs --janela`). A entrada antiga dos sites do Gabriel -> a
  Terra está em http://127.0.0.1:4330/antiga; o texto abaixo sobre ela vale para o /antiga. O filme anda
  sozinho e rolar adianta; na Terra, o scroll apaga as cidades. `?nivel=alto|medio|baixo` força a qualidade.
- Desempenho: `src/placa.ts` separa placa integrada (começa num nível mais leve) e ajusta a resolução sozinha.
  Para medir: `?medir` (a entrada escreve no console o tempo por quadro e a escala; `/regua?medir` expõe
  `window.__regua.tempoDeQuadro`). `?sem=postes,longe,miolo` desliga uma peça da cidade para saber quanto ela custa.
  `?escala=1` trava a resolução (comparar sem o ajuste automático). O caro é calculado uma vez, ao abrir: a luz dos
  postes (`cidade.ts`, `assarLuz`; `?semPronta` compara com a conta ao vivo) e o relevo e as nuvens da Terra
  (`src/regua/pronto.ts`; `?semPronto` compara). Medir sem abrir janela: `node scripts/medir.mjs` (tempo por
  quadro, avisos e paradas longas) e `node scripts/rolar.mjs` (rola o `/` inteiro e tira 4 prints); uso no topo
  de cada arquivo.
- Páginas de conferência: `/sites?t=20` (só a entrada, congelada num segundo), `/regua?apaga=0.5` (só a Terra,
  congelada num ponto do apagar), `/rascunho` (o rascunho antigo do Gabriel: Terra antiga, close na estrela,
  galeria e saída; `?g=6.9` abre na galeria). Também: `npm run build`, `npm run typecheck`.
- O que falta, os riscos e o que nunca foi testado no código novo: `PENDENCIAS.md` (do Gabriel, 2026-11-15).
- Esboços (`esbocos/`): HTML soltos, Three.js por CDN. Do 15 ao 21 abrem direto do arquivo (dois cliques). Os
  anteriores carregam texturas e precisam de servidor: `cd esbocos && python -m http.server 4799`.
- Prints para conferir: `node scripts/captura.mjs <pasta-ABSOLUTA> <largura> <altura> nome=url ...` abre um
  Chrome sem janela, junta os erros do console e tira print. O caminho do Chrome está fixo para Windows
  (`C:/Program Files/Google/Chrome/Application/chrome.exe`).

## Onde está cada coisa

| Pasta / arquivo | O que é |
|---|---|
| `src/` | O site (Astro + Tailwind 4 + Three.js). `src/pages/index.astro` = o site (junta os dois trechos). `src/sites/` = a entrada (os dez sites, a parede que deita, a cidade). `src/regua/` = a Terra ("régua"). `src/placa.ts` = placa integrada e resolução que se ajusta. `src/cena/` e `src/galeria/` = o rascunho antigo (`/rascunho`). `src/textos/` = todos os textos. |
| `public/ativos/` | Texturas reais (NASA etc.), com `CREDITOS.md`. `public/fontes/` = Jost local. |
| `esbocos/` | Rascunhos para julgar olhando. Não é código de produção. `esbocos/ativos/` = material dos esboços. |
| `design/` | `briefs/` (os briefs da Terra e da entrada, com todas as voltas), `parte-1.md` (o brief que gerou a parte 1, é o molde de brief), `parte-2.md`, `decisoes.md` (motivo de cada escolha, inclusive a direção antiga), `portfolio-material.md` (levantamento dos projetos do portfólio), `tokens.json` (gerado; não editar na mão). |
| `referencias/` | Prints de referência e de conferência. Não vai ao ar. |
| `scripts/` | Captura de tela e preparo de texturas (`scripts/regua/` = as da Terra nova). `versoes-para-bin.mjs` gera `public/ativos/versoes-pontos.bin` (a galeria do rascunho). |
| `logo/` | A logo da Astros (fechada; ver "Logo"). |
| `docs/agents/` | Configuração das skills de agente (tarefas em `.scratch/`, rótulos, docs de domínio). |
| `creative_process.txt` | A conversa de criação exportada (enorme). Use para achar contexto, não leia inteira. É a fonte da história do próprio site no portfólio. |
| `Astro.rar` | Backup antigo (2026-10-16) dos primeiros esboços. Histórico. |

Documentos antigos citam caminhos do PC do Gabriel (`C:/Users/gabri/...`, outros projetos dele, skills dele). São
referência histórica; neste PC eles não existem e não fazem falta. Comentários no código e nos esboços que dizem
"aprovado/pedido pelo Gabriel" valem como decisão do projeto (adotada pelo Guilherme).

O site da direção de outubro (index = esboço 07, `TAREFAS.md` dos 5 atos) não será usado; está em
`C:\Users\gu3de\OneDrive\Desktop\Astros-backup-2026-11-13.zip`.

## Estado (2026-11-18)

- Parte 1 construída de verdade: site genérico, parede de sites, cidade, Terra à noite com as luzes reais, o
  visitante apaga as cidades e as estrelas acendem, close numa estrela. O Gabriel aprovou com entusiasmo
  ("muuuuito mais foda").
- 2026-11-13 a 11-15 (Gabriel, branch `site-unico`): a entrada e a Terra foram refeitas com gráfico novo (`src/sites/`,
  `src/regua/`). Ele parou com pendências (água, atmosfera, escala, transição entre os dois, casas); estão em
  `PENDENCIAS.md`. O close na estrela e a galeria ainda só existem no rascunho antigo (`/rascunho`).
- 2026-11-18 (Guilherme): o trabalho do Gabriel entrou no projeto e o `/` é o `/inteiro` dele, com o scroll
  apagando as cidades (a bolinha entrou e saiu no mesmo dia: "pode tirar a bolinha e voltar na versao original do
  ceccon"). A versão com moldura e cortina sobre a Terra antiga saiu (backup em
  `Desktop\Astros-antes-do-gabriel-2026-11-18.zip`). Consertados os prints dele: luzes laranja nos sites falsos,
  cidade preenchida (coroa de casas, prédios e galpões até ~5 km), nuvens, água, trovões, luzes piscando, quadrados
  da transição, travamento (de 15-23 para 40-60 quadros/s numa Intel Iris Xe). Detalhe no fim do `HANDOFF.md`.
- 2026-11-19 (Guilherme): o caro passou a ser calculado uma vez, ao abrir (luz dos postes da cidade; relevo e nuvens
  da Terra). Aprovado: "a otimização ta otima". **O que falta, numa lista só: topo do `PENDENCIAS.md`.** Os
  próximos passos que ele pediu: preencher a cidade com mais elementos diferentes; a transição para a Terra chegando
  nos gráficos do momento da frase "Num mundo de sites iguais..."; nuvens andando (e raios) na visão de cima;
  alguma animação no universo do fim; arrumar onde os textos aparecem; os gráficos (Terra na visão de cima, casas e
  cidade); a transição do começo, do site falso para o verdadeiro.
- 2026-11-24/25 (Guilherme): cidade com mobiliário de rua, praças e casas variadas; noite fria (céu e névoa azul-noite,
  postes menos amarelos); passagem cidade -> Terra nova (travessia de nuvem com véu e raio, emergência a 180 km sobre
  São Paulo, subida girando até a frase); planeta com gradação nova, vento, raios em todos os níveis e estrelas
  cadentes; versão leve (FXAA) e forte (MSAA) da cidade; logotipo no cabeçalho. Tudo esperando o olhar dele; detalhe
  no fim do `HANDOFF.md`. Conferência: `/sites?cidade` (o trecho da cidade em volta), `/sites?rua` (câmera livre na
  rua), `scripts/filmar.mjs` (filmar movimento).
- Parte 2 (a galeria, que mostra o processo de cada projeto) está em exploração com esboços:
  - Base escolhida pelo Gabriel: `esbocos/17-camadas.html?v=2` ("volta ao céu": a câmera sai da estrela e as
    versões do projeto estão no céu, em camadas de estrelas por profundidade; mais longe = mais antiga).
  - `esbocos/21-ceu-ligado.html`: o 17 sem mudar o desenho, mais uma ligação visual (um funil de luz da estrela até
    as camadas). Ainda sem veredito.
  - Os esboços 18, 19 e 20 foram descartados: mudavam o desenho quando o pedido era só a ligação.
- Próximo: os itens 1a a 1n do topo do `PENDENCIAS.md`. Nos itens 1h a 1k, 1m e 1n (interação "sem parecer uma
  longa cutscene", som, mostrar os projetos, a luz de fundo do começo, o link do WhatsApp no canto, navegar por
  scroll ou outra forma) o como se decide JUNTO com o Guilherme. Depois, o resto do `PENDENCIAS.md`.
- Fora do escopo por enquanto: celular de verdade (o celular como câmera do mundo, pelo giroscópio, foi escolhido,
  mas ainda não será testado), equipe, contato, idioma.

## Como trabalhar (método do Gabriel, adotado pelo Guilherme)

- Quem decide olha, não lê plano. Antes de construir um esboço, explique em poucas linhas o que vai fazer e por quê;
  depois construa barato e mostre (print ou o arquivo para abrir).
- Mudou o desenho sem pedirem? Volte. Quando o pedido é "só uma coisa", é só uma coisa.
- Decisão de gosto não vai para workflow de vários agentes: já custou 6 horas e 2 milhões de tokens para quase nada.
- Texto em português, tom sério e formal, sem humor. A imagem faz a metáfora; a frase diz a coisa em si, sobre
  sites e empresas. Os textos dos esboços são rascunho; a versão final é do Guilherme.
- Interação (direção do Gabriel): não é fita de scroll, não é jogo com objetivo, não é só animação. A pessoa pode
  fazer ou não fazer, e o que ela faz afeta o mundo.
- Antes de dizer "pronto": abrir, tirar print, olhar, conferir o console. Dizer o que não foi testado.
- O que o Guilherme disser sobre o projeto vai para `VEREDITOS.md`, no fim, com data e as palavras dele; o que for
  interpretação de agente fica marcado como tal. Ao encerrar uma sessão com trabalho aberto, acrescente o estado
  no fim do `HANDOFF.md`.
- Material de fora (textura, foto, fonte): só com licença conferida, e com crédito no `CREDITOS.md` da pasta.

## Git

- Por enquanto o git só serviu para receber o projeto do Gabriel (https://github.com/LinckK/astros-site). Não fazer
  commit, push nem PR até o Guilherme pedir; como enviar mudanças fica para depois.
- Rede: downloads grandes do GitHub caem (curl 18). O clone é parcial (`--filter=blob:none --depth 1`); o conteúdo
  veio do zip e foi conferido. Para comandos git que não precisam de rede, use `GIT_NO_LAZY_FETCH=1`.
- Nunca versionar segredo (token, chave, senha). `.env` já está no `.gitignore`.

## Logo (decidida 2026-11-11, fechada 2026-11-12)

- Eclipse "Atrás, com pontas": anel grosso de eclipse (branco -> roxo, sobre azul-tinta #0B1230), com uma estrela
  amarelo/laranja de 4 pontas atrás do anel, na fresta. Ideia: "o que é bom demora a achar".
- Logotipo: o eclipse é o O de ASTROS (Jost 400, tracking .16em; O = .925em, vertical-align -.1em,
  margem 0 .13em 0 -.05em).
- Gerar: `python logo/vetorizar.py` (logotipo em curva + versão 1 cor; usa `estrela_luz.py`, `estrela_variacoes.py`
  e `logotipo.py`), depois `python logo/exportar.py` (PNGs em `logo/final/png/`, favicon em `logo/final/favicon/`;
  favicon 16-48 px é um símbolo simplificado, 180-512 px usam o símbolo completo). Conferência: `logo/vetorizado.html`.
- Explorações antigas: `logo/historico-exploracoes.zip`. Histórico e falas: `logo/VEREDITOS-logo.md`; sessões do
  Guilherme (logo, skills, Instagram, WhatsApp): `logo/HANDOFF-logo.md`.
- A logo vai para o Gabriel pelo Notion. A paleta do site não está amarrada à logo (Guilherme, 2026-11-12: o site
  ainda muda muito).

## Design system

- Colors: vazio #05070D (fundo), poeira #E6E1D6 (texto), neblina #7D838C (texto secundário), acreção #F0A04B
  (único acento). Só no shader: nebula-rosa #B85C74, nebula-ion #2E8C99, estrela-azul #3E6FD1, estrela-branca #CFE0FF.
- Typography: Jost, família única. Display 300 clamp(64px, 9vw, 160px) tracking 0.04em; frase 300 40px;
  corpo 400 18px/1.6; legenda 500 13px tracking 0.08em; marca 400 14px tracking 0.32em.
- Spacing/radius: escala 4/8/16/32/64/128; quase sem caixas; único botão em pílula (9999px).
- Direction (vigente desde 2026-11-10): o site abre com um site genérico de agência; a câmera recua e ele é um entre
  milhares iguais; a parede vira as ruas de uma cidade e depois a Terra à noite vista da órbita (arco largo que
  encosta nas laterais no computador); o gesto do visitante apaga as cidades e acende as estrelas; a câmera fecha
  numa estrela. Dali vem a galeria do processo (em exploração, ver Estado), equipe e venda (não desenhados).
  O "filme de 5 atos" de outubro está suspenso (Gabriel: "não tem nada a ver com nada"); detalhe em `design/decisoes.md`.
- Sentimento: místico, cósmico, majestoso, quase horror cósmico; grandiosidade. Posição premium. O horror cósmico
  entra pelo desenho, não pelo texto.
- Bonito (Gabriel, 2026-11-14): beleza é o alvo, realismo é o piso ("é sobre beleza, não sobre RTX e ray tracing").
  O crivo dele para cada quadro em 3D: primeiro o detalhe e a forma das coisas; depois cor, profundidade,
  iluminação, efeitos (névoa, entradas e saídas suaves) e perspectiva. Falas completas em `VEREDITOS.md`.
- Texto (direção herdada do Gabriel): a imagem faz a metáfora, a frase diz a coisa em si, em tom sério, formal e com
  autoridade (modelo: "damos forma ao que se diz"). Sem humor, sem frase de oráculo.
- Avoid: efeito decorativo em volta da estrela (raios, coroa, anel; exceção pedida em 2026-11-11: a
  distorção do espaço-tempo que a estrela cria pode aparecer, bem trabalhada, desde que não deforme o conteúdo);
  roxo com brilho de IA; preto/branco puros; serifada sem motivo; cue de "role para baixo"; numeração 01/02; eyebrow
  ALL-CAPS; travessão em texto visível; tudo do kit de template de agência (hero com dois botões, cards de serviço,
  contador de clientes, depoimentos, faixa de logos, FAQ, WhatsApp flutuante, pop-up, foto de banco). Exceção
  única (aprovada em 2026-11-09): a abertura mostra esse kit uma vez, de propósito, para apagá-lo; ninguém
  "conserta" a abertura removendo o site genérico. Anti-referências: meusitecontabil.com.br,
  meumarketingcontabil.com, internete.se.

Tokens: `src/styles/global.css` (@theme) e `design/tokens.json` (gerado).

## Agent skills

### Issue tracker

Tarefas e specs ficam como arquivos markdown em `.scratch/` nesta pasta. See `docs/agents/issue-tracker.md`.

### Triage labels

Os cinco papeis padrao (needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: um `GLOSSARY.md` + `docs/adr/` na raiz. See `docs/agents/domain.md`.
