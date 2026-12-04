# Pendências do site da Astros

## Introdução do site (lista nova, Guilherme, 2026-12-03 noite)

Pedido dele: "quero que exclua todas as futuras tarefas e coloque uma nova lista de tarefas para a introducao do
site". A lista antiga saiu daqui. Uma cópia ficou só como histórico, sem valer como tarefa:
`design/pendencias-antigas-2026-12-03.md`. As palavras dele estão em `VEREDITOS.md` (2026-12-03, noite) e o estado de
cada item no fim do `HANDOFF.md`.

A introdução é o `/abertura`: tela de carregamento (estrela) -> site falso -> túnel de sites -> filme do Blender
(quarto, janela, fachada, subida pela cidade, nuvens) -> a Terra vista de cima -> a parte em que o scroll apaga as
luzes. Ele confirmou que "a abertura vai ser essa mesmo".

Na ordem dele:

1. **Tela de carregamento:** o visual está errado. Levar 2 ou 3 opções para ele ver (skill `designer-web`). O pedido
   original dele (2026-12-03, madrugada): uma estrela realista, "carregando" com uma barrinha embaixo; quando carregar,
   a pessoa clica nela, ela explode e preenche a tela mostrando o site falso.
2. **[Feito 03/12 noite, esperando o olhar dele: cidade com 45% menos scroll; raio no tempo de verdade]** **Quanto se rola:** hoje é preciso rolar muito para subir pela cidade. E, rolando muito, o trovão da travessia das
   nuvens vira "só um pisca na tela".
3. **Carros** andando devagar pela cidade ("cidade real e não maquete").
4. **Luzes apagando com o mouse:** quando o mouse passa por cima, apaga tudo daquele pedaço (janelas, casas, prédios,
   postes), menos os carros, que seguem com farol. Só o prédio do quarto nunca apaga. Sutil, sem sobrecarregar.
5. **A Terra depois das nuvens repete a cidade:** a quantidade e o lugar das luzes apagadas se repetem nas luzes de
   São Paulo vistas de cima (apagou a esquerda da cidade, a esquerda fica mais apagada).
6. **[Feito 03/12 noite, esperando o olhar dele: o vídeo decodifica pelo processador; com janela, 16,7 ms por quadro e nenhuma travada > 50 ms]** **Otimizar:** ainda trava no PC dele desde a saída do monitor, principalmente na cidade. O PC: i7-1255U, Intel Iris
   Xe, 16 GB, tela 1920x1080 a 60 Hz.
7. **[Feito 03/12 noite, esperando o olhar dele]** **Partículas do túnel de sites:** as bolinhas e partículas do fundo se mexem em volta do mouse, só as de um raio
   curto.

Do mesmo pedido:

8. **Cidade vista de cima com "vibe de GTA"** (hoje parece o jogo Unturned). Ele escolheu ver 1 quadro de teste de
   cada caminho antes de decidir: uma cidade nova no Blender e a cidade do site melhorada. Os itens 3 e 4 são feitos
   em cima da cidade escolhida.
9. **[Consertado no Blender; render dos quadros 46-175 em andamento, depois montar o vídeo]** **Modelos do quarto:** a caneca não tem buraco; o mouse não tem rodinha nem a divisão dos dois cliques; os livros
   atravessam a estante. Consertar no Blender e renderizar de novo os quadros do quarto.
10. **[Não reproduzida: pedir para ele marcar no print ou gravar]** **A listra** que passa na tela ao rolar vendo a Terra de cima.
11. **[Feito 03/12 noite: a subida tem velocidade máxima, não pula mais]** **A passagem da Terra vista de cima para a parte em que as luzes apagam:** "literalmente um corte, ele vai pra
    frente do nada".

Liberado por ele e feito em 03/12, noite: o tranco de ~0,5 s da Terra (os passos dela só com a imagem parada sem o
túnel, ou dentro da nuvem); a maquete no lugar do `oclusores.glb` (-0,93 MB); os renders de reserva apagados (421 MB);
a abertura no `/` (a entrada antiga em `/antiga`); o vídeo fica em 26 MB (o peso pesa no carregamento; na
decodificação, o de 26 MB custa ~11 ms por quadro pelo processador e a página fica a 60 quadros/s; o de 20 MB não
foi medido).

## Antes de ir para o ar

- Nunca testado: celular de verdade, Safari e Firefox, rede lenta de verdade, placa de vídeo dedicada.
- Nada versionado desde 2026-11-12 (regra: sem commit até ele pedir). Último ponto de volta: o zip de 2026-11-19.
- A lista de segurança de antes de publicar ("Antes de ir para a `main` ou para o ar") e as licenças do material de
  fora estão no arquivo antigo (`design/pendencias-antigas-2026-12-03.md`).
