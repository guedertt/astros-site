# Histórico de versões dos três projetos

Type: task
Status: resolved

## Question

A galeria mostra cada projeto como camadas de versões reais, da mais antiga à de hoje. Para Desenrolando, FarmFeed
e Aula Mais Longa: que versões existem de verdade (datas, o que mudou e por quê), onde estão os prints ou o código
para refazer os prints, e o que falta e só o Gabriel tem?

Primeiro o agente levanta sozinho (histórico do git, `design/decisoes.md`, prints guardados), só leitura. Depois,
a lista do que falta vira pergunta pronta para ele.

Serve a: a galeria com quatro projetos (09).

## Answer

Levantamento só de leitura em 2026-11-14 (agente de busca; nada foi editado nos três projetos). "Visto" = lido no
arquivo ou no git. Os três têm histórico real; em nenhum o git sozinho cobre a história.

| Projeto | Vira camadas? | Camadas que existem | Onde está o material |
|---|---|---|---|
| Aula Mais Longa | sim | site antigo de antes do evento (até 07/09); site novo no ar (16/09); sprint pós-evento (07/10); versão em inglês | `aulamaislonga-vagas/deploy-site/site-novo/`: `PLANO.md` e `HANDOFF.md` com os motivos; 148 prints datados em `_verificacao/` (fora do git); site antigo em `_ref/antigo/` |
| FarmFeed | sim | site antigo (HTML + WordPress, antes de 20/08); redesign de agosto (no ar em 21/08); retoque v1 e reescrita recusada (14-15/09); v3 "líquido" (no ar em 17/09) | `TrabalhoWebSites/2026/FarmFeed/`: código de todas no disco (`Site Comercial/WebsiteBackup/`, git, `Versoes/`, `Deploy-2026-09-17/`); 47 prints de seções de agosto; 5 vídeos do desenho. Nenhum print de página inteira: teriam de ser refeitos |
| Desenrolando | parcial | v1 "Seminário de terça" (03/10, só em print, nunca entrou no git); v2 aprovada (05/10) e no ar (08/10) | `CursoOratória/site/`: `HANDOFF.md` com as falas sobre o fio; prints da v1 em `design/fio-lab/` e `design/f3-captura-v2/capturas/`; antes do site há a história do logo (v1 recusado, v4 aprovado) em `CursoOratória/design/` |

Fatos que pesam:

- Desenrolando tem só 2 ou 3 camadas de site em 11 dias. A história mais longa dele é a do fio e do logo, não a
  das versões do site.
- FarmFeed: os prints das quatro versões podem ser refeitos abrindo o código antigo (HTML estático e PHP simples,
  sem banco). Atenção: a cópia do site antigo tem um arquivo com credenciais (`wp-config.php`); não copiar nem
  publicar essa pasta.
- Aula Mais Longa: a versão de 16/09 só sai refazendo a montagem de uma tag antiga e pode não ficar idêntica; os
  prints datados já cobrem.

O que só o Gabriel tem (pergunta pronta para ele, a fazer junto do ticket 09):

1. Desenrolando: por que a v1 foi trocada pela v2, nas suas palavras? (Só está registrada a mudança para lista de
   espera.) E o histórico dos artifacts do claude.ai (o fio, v13 a v34; "Desenrolando v2", v1 a v11) ainda existe?
2. FarmFeed: por que começou o redesign de setembro? Quem fez o site antigo, e existe print dele no ar? O que está
   no ar hoje é a v3 de 17/09?
3. Aula Mais Longa: quem fez o site antigo, de antes de 07/09 (foi a Astros ou só o novo)? Os pacotes de 02/11
   (português e inglês) subiram?

Não verificado: se os prints guardados servem de imagem para as camadas (tamanho, enquadramento) e nenhum print
foi refeito.
