# Mapa: do rascunho ao site completo

Mapa de decisões (skill wayfinder). É um índice: cada decisão mora no seu ticket em `issues/`. Aqui só o resumo
e o ponteiro. Tickets abertos não são listados; estão na pasta.

## Destination

Um spec de construção do site da Astros completo, com nada mais a decidir antes de construir: as ideias de hoje
(site genérico, parede de sites, cidade, Terra lavada, céu limpo, close, galeria de camadas atrás da estrela com o
funil, semente e WhatsApp) refeitas em código novo e com gráfico final; quatro projetos na galeria (Astros,
Desenrolando, FarmFeed, Aula Mais Longa); versão leve e página parada para o aparelho que não roda; publicado em
domínio próprio.

## Notes

- Domínio: site autoral em 3D (Astro + Three.js hoje). Vocabulário em `GLOSSARY.md`; falas do Gabriel em
  `VEREDITOS.md` (a entrada de 2026-11-14 é a origem deste mapa).
- Gabriel disse (2026-11-14): as ideias ficam; todo o código é refeito; gráficos e transição mudam; a galeria é
  refeita por inteiro; nenhum trecho está aprovado como gráfico final ("tudo fraco, até a Terra lavada").
- O código da branch `site-unico` é o rascunho do site: referência das ideias, não base a polir.
- Gabriel decide olhando, não lendo. Decisão de gosto é ticket de protótipo, com 2 ou 3 variações curtas para ele
  julgar na tela. Nunca workflow de vários agentes para gosto.
- No máximo 3 perguntas por rodada para ele. Cada pergunta com recomendação.
- Pesquisa web: agente `searcher-elite` (regra dele), resposta gravada no ticket. Sem branch de pesquisa e sem push.
- Visual começa pela skill `designer-web`; movimento, pela skill `animar`.
- Publicar, DNS, custo recorrente e mudança de stack só com autorização explícita dele.
- Caminho crítico agora: a régua (06), que também é o teste de modelos (17). Briefs em `design/briefs/`; os agentes
  só rodam depois de o Gabriel ler e aprovar cada brief.
- Gabriel disse (2026-11-14): não dá para fazer tudo num chat só, por causa da janela de contexto. A construção é
  delegada a agentes com brief escrito e completo; este mapa e os tickets são a memória entre as sessões.
- O site é estático: não há servidor para otimizar, só o peso dos arquivos (04) e onde eles ficam (11).
- Gabriel chamou a galeria de "museu digital" em 2026-11-14; no glossário o nome é galeria.

## Decisions so far

<!-- uma linha por ticket fechado: [título](issues/NN-slug.md): resumo da resposta -->

- [Aparelho fraco: detectar e cair de nível](issues/03-aparelho-fraco.md): medir os quadros e ajustar sozinho em
  vez de adivinhar pela placa; 3 níveis mais página parada é a prática descrita. Fato apurado, não decisão dele.
- [Peso das texturas e do código](issues/04-peso-das-texturas-e-do-codigo.md): o 8k pesa mais na memória da placa
  (179 MB) do que no download; o Three.js já está enxuto; o ganho é mapa menor primeiro e carregar depois. Fato
  apurado, não decisão dele.
- [Histórico de versões dos três projetos](issues/05-historico-dos-tres-projetos.md): os três têm história real.
  Aula Mais Longa e FarmFeed viram camadas (4 versões cada); Desenrolando é parcial (2 ou 3 versões em 11 dias; a
  história longa dele é a do fio e do logo). Faltam os motivos que só o Gabriel sabe.
- [A linha de produção dos gráficos](issues/12-linha-de-producao-dos-graficos.md): dado real onde existe coisa
  real, preparado antes onde é pesado, feito na hora só onde o visitante muda o mundo; IA só como apoio; modelo de
  loja fora. Aceito por ele; falta distribuir por trecho.
- [Versão leve e página parada](issues/08-versao-leve-e-pagina-parada.md): a qualidade baixa sozinha em níveis; a
  página parada só abre por escolha da pessoa.
- [Técnica de gráfico real no navegador](issues/02-tecnica-de-grafico-real.md): o Three.js não tem teto menor que
  as alternativas no navegador; o "fraco" deve vir dos dados de entrada e do acabamento. Técnicas por imagem lá.
- [Como o código é refeito](issues/01-como-o-codigo-e-refeito.md): mesma base (Astro + Three.js, motor atual),
  tudo o que desenha reescrito do zero em branch nova, rascunho intacto. Aceite dele condicionado a não haver
  perda de qualidade; a pesquisa sustentou.

## Not yet specified

- Coisas de tamanho conhecido ao longo do zoom inteiro. Gabriel, 2026-11-14: "ao longo da sequência do zoom não ser
  só luz: apresentar os postes, casas, nuvens e satélites, pra mostrar o tamanho." Na régua (órbita) entram nuvens e
  satélites; postes e casas pedem o trecho da cidade, que ainda não tem brief. Entra no brief dele.

- O acabamento dos trechos depois da régua (close e estrela, semente; os sites e a cidade viraram o ticket 18): depende do que a régua
  ensinar sobre técnica e sobre o gosto dele.
- O protótipo da galeria nova: depende de como os quatro projetos existem no mundo e do material de cada um.
- Um motor de desenho só ou mais de um: depende de como o código é refeito e da pesquisa de técnica.
- A medição de desempenho nos aparelhos da régua (Intel Iris Xe do notebook dele, um Android intermediário).
- Os textos finais da galeria, de cada projeto e da semente (hoje rascunho de agente; a versão final é dele).
- A ordem de construção em fatias: é o próprio spec, a última coisa.

## Out of scope

- Equipe, idioma e o celular como câmera pelo giroscópio: suposição de agente, porque ele só citou os três
  projetos como o que entra. Voltam se ele disser.
- Inova Jovem e Barbearia Dudu na galeria: ele citou Desenrolando, FarmFeed e Aula Mais Longa.
- Deixar marca para o próximo visitante: pede banco de dados; ele descartou em 2026-11-11 ("aí já fica demais").
