# Material para o portfólio da Astros: levantamento de 4 projetos

Data: 2026-11-10. Só leitura nos projetos. Prints em `referencias/portfolio/`.
Fontes: `design/decisoes.md` e `CLAUDE.md` de cada projeto, `HANDOFF.md`, prints. Nenhum `.env` aberto.

Como ler a avaliação: "evidência" diz no que me baseei. Print = olhei a primeira tela (1366x820). Texto = só li o que está escrito.

---

## 1. Inova Jovem

**O que é e para quem:** site do programa gratuito do Rotary Club de Palhoça Pedra Branca para adolescentes de Palhoça (projeto de vida, comunicação, preparo para o trabalho). Projeto social, não cliente pago.

**Endereço no ar:** https://inovajovem.com.br (está em `site/src/conteudo.js` como `SITE_URL`; o HANDOFF registra "site no ar na Hostinger" em 2026-10-08; o print abriu normalmente).

**Ideia do site:** acolhedor, confiante e divertido; a inclusão do jovem no mundo empresarial, não projeto "de rua". Frase do projeto: "Aprender é construir o seu futuro." A página inicial é leve, com muita foto e pouco texto; as outras são mais sérias.

**Ousadia (um lugar só):** o jogo da página inicial. Barreiras (Medo, Ansiedade, Vergonha, Insegurança, Dúvida, Falta de oportunidade) cobrem fotos da Turma 01 e 8 formas. As formas juntas são a logo cortada em pedaços, cada uma uma habilidade do programa. O visitante arrasta as barreiras e encaixa as formas até montar a logo; no final aparece "Essa foi a Turma 01. A próxima pode ter você." A disposição muda a cada visita. O resto do site fica quieto.

**Trocas (caminho genérico, escolhido, por quê):**
1. Barreiras com gradiente realista (genérico de visual feito por IA) viraram formas chapadas, porque destoavam do resto do site. Cores avulsas (rosa, cinzas) viraram tons da paleta.
2. Caixa escura do jogo virou caixa branca com borda e sombra lilás, e as fotos caíram de 8 para 4 no desktop, porque estava poluído e fora do estilo.
3. Botão retangular com sombra borrada (padrão de kit de software) virou pílula com sombra dura, a mesma linguagem das formas da logo.
4. Formas soltas de enfeite viraram formas com função: toda forma é moldura de foto, palco de texto ou corte de seção.
5. Apoiadores em 2 colunas (repetia o layout de outra seção) viraram faixa institucional centralizada com painel de logos recortados um a um.
Extras fiéis ao texto: o número "25 jovens por turma" na capa saiu ("dado solto, sem contexto"); o slogan "Você não é o futuro. Você é o AGORA." saiu (frase "você não é X, é Y").

**O que só esse cliente tem:** a logo cortada em 8 formas que o visitante remonta, com as barreiras reais que um adolescente enfrenta; fotos reais da Turma 01; cada página com cor própria tirada do logo (violeta, azul, verde do projeto Palhoça Consciente, laranja); 11 parceiros locais (entre eles Fiorama, CCPR e CMDCA, em logos recortados um a um).

**Print:** `referencias/portfolio/inova-jovem.png` (tirado do site no ar). Mostra a logo grande, a frase, foto da turma em círculo e em pílula, botão "Fazer inscrição". O jogo não aparece na primeira tela.

**Avaliação franca:**
- Premium? Mais perto de "bem cuidado e com personalidade" do que de premium no sentido de sofisticado. É um site alegre e colorido; a posição premium da Astros se sustenta pelo rigor (regras de contraste, de forma, de ritmo), não pelo visual de luxo.
- Teste do logo: passa na primeira tela, porque a logo gigante e as fotos da turma são do projeto e não trocam por outra. Passa com folga no jogo (a mecânica É a logo). Fora disso, a estrutura (menu, hero com botão, faixas) é comum.
- Genérico: o menu e a divisão em seções são de site institucional padrão; a primeira tela é logo + slogan + botão + foto, uma fórmula conhecida; a foto de grupo em círculo com fundo ciano é correta, não surpreendente.
- Risco para o portfólio: a ousadia (o jogo) não aparece no print; só em vídeo ou interação. Fotos de menores: autorização de imagem da Turma 01 consta como assinada (2026-10-05).
- Evidência: print da página inicial + decisoes.md. O jogo eu NÃO vi funcionando.

---

## 2. Barbearia Dudu (No Dudu Barbearia)

**O que é e para quem:** site de agendamento da No Dudu Barbearia. O cliente abre o link no celular (95% do acesso) e marca horário em menos de um minuto, sem mandar mensagem. Tem painel para o Dudu.

**Endereço no ar:** sem site público. Só existe uma prévia em https://design-f3-sistema-barbearia-dudu-preview.gabriel-19a.workers.dev, atrás de login do Cloudflare Access (HANDOFF e PROGRESS). Não tirei print dela por isso. Nenhum domínio próprio aparece escrito no projeto.

**Ideia do site:** direção "Garagem" (palavras do Gabriel: garagem, moto, fácil). Minimalismo com toque de brutalismo, profissional e leve, nada executivo. Tema escuro do início ao fim. A identidade vem da própria barbearia: parede preta, tijolo, faixa vermelha na altura da bancada, moto vermelha atrás da cadeira. Uma decisão por tela, preço colado no serviço.

**Ousadia (um lugar só):** a "redline", a faixa vermelha de 4px da parede e do logo. Sai de baixo das rodas da moto e vira a barra de progresso do agendamento: enche a cada passo e fica cheia na confirmação. No celular a moto pequena anda sobre ela até o passo atual; no computador a moto grande anda em direção ao painel. O resto fica quieto.

**Trocas (caminho genérico, escolhido, por quê):**
1. Fonte reflexa de barbearia (Oswald/Bebas) virou Big Shoulders Display (mesma família visual do logo) + Barlow (desenhada a partir de placa de estrada, conversa com moto).
2. Linhas decorativas de fundo (luzes de LED em retângulo) foram removidas; a única linha do site é a redline, e ela tem função.
3. Hero grande de 40% da tela com foto do Dudu virou topo de ~120px com a moto como detalhe, a pedido do Gabriel, porque 95% abre no celular e o trabalho é marcar horário.
4. HUD falso, binário e circuito por cima (tentativa feita no Gemini) foram proibidos; o "tech" vem de uma linha só.
5. Quase-preto + vermelho: mantido de propósito (é o logo e a parede reais), com contrapeso: vermelho só como linha e sinal funcional, nunca bloco decorativo nem texto pequeno. Também: eyebrow em caixa alta tirado, glassmorphism e cara de painel executivo fora.

**O que só esse cliente tem:** o logo "NO DUDU" com as duas linhas vermelhas e a navalha, a moto dele, a parede de tijolo, a redline que vem da parede real; serviços e preços dele (Cabelo R$ 35, Cabelo e barba R$ 55 etc.).

**Print:** `referencias/portfolio/barbearia-dudu.png` (COPIADO de `design/f3-captura/capturas/home-1280.png`, 1280x900, não da prévia). Atenção: a moto do print é um placeholder de terceiro (Ducati com marca e adesivo Marvel, licença desconhecida) que o próprio decisoes.md diz que não pode ser publicado. Falta a foto da moto do Dudu e o logo em tamanho maior ou vetor. Não pode ir ao portfólio público como está.

**Avaliação franca:**
- Premium? A ideia é forte e o rigor funcional é premium (uma decisão por tela, preço visível). O print mostra um app de agendamento escuro e limpo, mas com cara de protótipo: a moto é emprestada, o botão cinza e muito espaço vazio na coluna do painel em tela alta.
- Teste do logo: passa. Logo, moto e redline são do Dudu; trocar por outra barbearia exige refazer a identidade. A estrutura em si (lista de serviço, passos, botão fixo) é padrão de app de agendamento, o que é certo para o trabalho.
- Genérico: escuro + vermelho é o tom esperado de barbearia (o texto admite o tell e mantém); a coluna de lista de serviços é padrão.
- Risco: o site é protótipo clicável com dados fictícios (nada é gravado); "dados reais, API, Turnstile" ficam para a F4. Não está no ar. Não sei se já foi para produção depois de 2026-09-30 (PROGRESS não cita domínio).
- Evidência: print de captura interna + decisoes.md. Não vi o site rodando.

---

## 3. Desenrolando (curso de oratória)

**O que é e para quem:** curso de comunicação (oratória) do Gabriel para o ensino médio. A página fala com três leitores: aluno (querer participar), pai (confiar) e escola (ver que o projeto é real). A primeira turma sai em parceria com a Hey Peppers Pedra Branca (escola de inglês, Palhoça).

**Endereço no ar:** https://desenrolando.cloud (`site/HANDOFF.md`, 2026-10-08: no ar, resposta 200 por curl). Estado atual: lista de espera ("Me avise quando abrir" leva ao WhatsApp), sem formulário nem preço.

**Ideia do site:** neo-brutalista (Neo-Swiss) com grid de 12 colunas visível em linhas finas, títulos enormes à esquerda, cor chapada, sem gradiente, sombra, brilho, 3D ou neon. Cores só da marca (tinta, papel, laranja, azul). Narrativa: a trava ("a ideia ficou na cabeça"), o curso, os 8 encontros, como funciona, quem conduz, inscrição.

**Ousadia (um lugar só):** o fio. Uma linha laranja só que corre no fundo da página inteira, com nós e espirais, mais enrolada no começo e só fluxo no fim ("quanto mais para baixo, menos enrolado"), termina no microfone do logo. É desenhada pela rolagem. É o logo e o sistema dos 8 encontros: encontro 1 é o fio mais enrolado, o 8 é o fio reto.

**Trocas (caminho genérico, escolhido, por quê):**
1. Paleta "quente" (creme + serifa + terracota) virou papel neutro, âmbar e títulos sem serifa; o quase-preto com acento ácido (estilo de startup) virou tinta azulada e laranja.
2. 8 formas geométricas soltas, uma por encontro (viravam "template de edtech"), viraram um único fio em 8 estados: uma geometria só.
3. Logo: a espiral no lugar do "o" não lia como "o" (lia "Desenroland" + caracol); na v4, a espiral achatada vira o D e o microfone vira o "o".
4. Pílula virou botão de bloco reto laranja com o quadrado do microfone do logo (decisão do Gabriel).
5. Em posts: "fio em tudo, trilho fixo e moldura fixa" (fórmula) viraram regras de princípio; o fio só entra quando há caminho para contar. Eyebrow em caixa alta virou a marca do encontro com nome em caixa normal.
Também: a estrutura do curso em mosaico remete à Hey Peppers sem copiar (roxo deles entra só como cor convidada nos posts de parceria).

**O que só esse cliente tem:** o fio e o logo D + microfone, que contam o caminho do curso (do enrolado ao reto); os 8 encontros com nomes e cenas próprias (Destravar, Perguntar, Estruturar, Reconhecer etc.); a pessoa da marca (um microfone com cara de gente, com 9 expressões); a parceria com a Hey Peppers.

**Print:** `referencias/portfolio/desenrolando.png` (tirado do site no ar). Mostra logo, botão "Me avise quando abrir", mosaico de 8 peças (fio, microfone, D), título gigante "Já pensou em desenrolar sua fala?" sobre fundo tinta com grid visível. O fio laranja não aparece na primeira tela: ele se desenha com a rolagem.

**Avaliação franca:**
- Premium? É o mais autoral dos quatro. Título enorme, grid visível, cor chapada e o mosaico de peças dão cara de estúdio de design, não de template. Sustenta posição premium na primeira tela.
- Teste do logo: passa. Mosaico, fio, D e microfone são o curso; com outro logo o site quebra. A pergunta do título também é específica (desenrolar a fala).
- Genérico: fundo escuro + título gigante + botão laranja é uma fórmula conhecida de site neo-brutalista; o próprio decisoes.md admite que "linhas finas + canto zero lembram layout de jornal". Em 1366 px a primeira tela tem muito vazio à esquerda do mosaico e o botão do rodapé da dobra fica cortado.
- Ressalvas: o site está em modo lista de espera (conteúdo reduzido). O "fio" depende de rolagem, então só em vídeo. O logo no print lê "Desenroland" + microfone (o microfone faz o "o"): funciona no site, mas é exatamente a leitura que o decisoes.md cita como risco em tamanho pequeno. A bio do Gabriel e a foto de banco na seção da trava estão marcadas [VERIFICAR]/de banco; a foto de banco deve ir fora do material de portfólio.
- Evidência: print do site no ar + decisoes.md + HANDOFF. Não vi o fio animado.

---

## 4. FarmFeed

**O que é e para quem:** site institucional da FarmFeed Company (nutrição animal e exportação, Três de Maio/RS). Público: produtor rural e cliente de exportação, mais velho, pouco acostumado com internet. Em 3 idiomas (PT/EN/ES). O lead chega só por WhatsApp.

**Endereço no ar:** https://www.farmfeed.com.br (confirmado pelo Gabriel em 2026-08-12, em `CHECKLIST-AUDITORIA.md`). O print abriu já com o redesign novo (fonte Designer e ondas).

**Ideia do site:** não existe `decisoes.md`; uso `CLAUDE.md` e a nota do vault. O público manda: "precisa parecer um site comum", ordem de seções segue padrão de vendas (capa, quem somos, caminho/produtos, fornecedores, equipe, contato). Azul domina, verde e ocre como dupla de contraste. Animação "agro simples, suave"; nada chama mais atenção que o conteúdo.

**Ousadia:** a seção Ousadia não existe. O elemento mais característico aprovado é a rota tracejada com 4 ícones nas ondas (navio, caminhão, ração em cocho, balão de mensagem) que anda com a rolagem, o que conta "do campo ao embarque". Isso é leitura minha dos itens "Aprovado"; o texto não o chama de ousadia.

**Trocas (do que está escrito; não há seção "Trocas"; são decisões e recusas):**
1. Várias fontes (Barlow Condensed, Bree Serif, Archivo Narrow, Roboto) saíram; ficam 2 famílias: Designer (a fonte da própria logo, só caixa alta, oblíqua) nos títulos e Helvetica Neue no texto.
2. Vários acentos viraram um só: ocre #E8A33D (palavra do hero, números, botões); botões em pílula na fonte da marca, sem seta.
3. Recusados: botão com foto na capa, contadores de número, carimbo de embarque, mapa azul, layout de cards da reescrita, efeitos de vidro e de tecnologia em excesso, ripple, fluido seguindo o mouse e água animada de fundo.
4. O mapa de fornecedores ficou em tons marrons (não azul), ligado à tabela no hover.
5. Cada animação passa por 4 perguntas: um produtor mais velho entende sem estranhar? parece agro simples e não tecnologia? continua parecendo site comum? respeita fontes, cores e ordem?
(Este é o caso em que o "caminho genérico" foi seguido de propósito para o público; o processo mostra escolher a clareza em vez do artístico.)

**O que só esse cliente tem:** a fonte da logo usada nos títulos; a foto de porto e navio (exportação), a rota campo-embarque com ícones do negócio (ração em cocho), o mapa de fornecedores, 3 idiomas, o balão "Fale com a Camila"; produtos com a criação de cada produtor ("Para qual criação você produz?").

**Print:** `referencias/portfolio/farmfeed.png` (tirado do site no ar). Mostra o menu, o hero com foto de porto, o título "NUTRINDO SOLUÇÕES ATRAVÉS DE CONEXÕES" na fonte Designer, dois botões (WhatsApp e produtos) e o aviso de cookies cobrindo o canto.

**Avaliação franca:**
- Premium? Não. É um site de empresa agro bem feito e adequado ao público, mas o próprio CLAUDE.md diz que precisa "parecer um site comum". Não sustenta a posição "é um site foda".
- Teste do logo: reprova na primeira tela. Hero com foto de porto + título de frase de efeito + dois botões é o kit padrão (o Astro/CLAUDE.md lista "hero com dois botões" em "Avoid"). Trocando o logo por o de um concorrente de exportação de ração, quase tudo continua valendo. A fonte da logo nos títulos e a rota com ícones são o que sobra de próprio, e a rota não aparece no print.
- Genérico: foto de banco/portal logístico, "Nutrindo soluções através de conexões", menu de seis itens, ordem padrão de vendas. A fonte Designer em caixa alta oblíqua com palavras trocando entre oblíqua e normal tem personalidade, mas o título mistura três estilos e fica pesado.
- Evidência: print + CLAUDE.md + nota do vault. Não vi a rota nem o mapa.
- Observação: a nota do vault está desatualizada (diz PHP 8.2 e "Redesign em andamento só home PT"), o CLAUDE.md fala de PHP 8.4 e v3 "líquido". Não sei qual versão do redesign está no ar; o print mostra o visual novo (onda no fundo, Designer).

---

## Tabela final

| Projeto | Entra no portfólio premium? | Motivo em uma frase |
|---|---|---|
| Inova Jovem | Sim | O jogo que remonta a logo com as barreiras reais do jovem só serve para esse cliente, e o processo de trocas está bem documentado; falta mostrar o jogo em vídeo. |
| Barbearia Dudu | Talvez | Ideia e processo fortes (a redline como progresso do agendamento), mas é protótipo fora do ar com moto de terceiro; só entra quando houver a foto real do Dudu e o site publicado. |
| Desenrolando | Sim | É o mais autoral: o fio, o D com microfone e o mosaico são do curso e passam no teste do logo; mostrar o fio em vídeo e usar a versão completa do site, não só a lista de espera. |
| FarmFeed | Não | Funciona para o público agro, mas a primeira tela (foto de porto, dois botões, slogan) é kit padrão e reprova no teste do logo; só entra se a rota campo-embarque for mostrada como o caso de "clareza antes de arte". |
