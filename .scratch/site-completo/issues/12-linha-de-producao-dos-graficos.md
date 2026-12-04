# A linha de produção dos gráficos

Type: grilling
Status: resolved
Blocked by: 02

## Question

De onde vem cada imagem do site, e com que ferramenta ela é feita? Perguntas do Gabriel (2026-11-14): "É um modelo
3D do Blender? É Three.js? É baixar texturas? A gente vai pegar imagens da NASA? Modificar elas com inteligência
artificial para que se tornem 3D? Pegar modelos prontos 3D da Unity? Como a gente vai criar todo esse processo de
design de gráfico para que ele seja otimizado?"

Para cada trecho (parede, cidade, Terra, céu, estrela, camadas da galeria, semente), decidir entre:

- dado real (foto ou mapa de fonte pública, com licença conferida);
- feito na hora (desenhado por conta a cada quadro; responde ao visitante; custa placa);
- preparado antes (calculado uma vez no Blender ou por script e entregue como imagem ou vídeo; barato de rodar);
- gerado por IA (só com a aprovação dele olhando; risco de "cara de IA").

E se algum trecho pede objeto modelado (Blender, modelo pronto de loja), com a licença conferida antes.

## Comments

- 2026-11-14, hipótese de agente, ainda sem a pesquisa do ticket 02: real onde existe coisa real (Terra, céu);
  preparado antes onde é pesado e não responde ao visitante; feito na hora só onde o visitante muda o mundo. O
  site quase não tem objeto com forma (são esferas, luzes e pontos), então modelo de Blender ou de loja não
  resolve o que está feio; o Blender pode servir para preparar imagens antes. A otimização vem mais dessa escolha
  por trecho do que de ajuste depois.

## Answer

Gabriel, 2026-11-14: "vamos fazer a partir desse discernimento teu do Q1."

O princípio aceito, trecho a trecho:

- Dado real onde existe coisa real (Terra e céu, de fonte pública com licença conferida).
- Preparado antes (calculado uma vez no Blender ou por script e entregue como imagem) onde é pesado e não responde
  ao visitante.
- Feito na hora só onde o visitante muda o mundo (apagar as cidades, voar na galeria).
- IA só como apoio, e só com ele aprovando olhando.
- Modelo pronto de loja fica fora.

Ainda não decidido: qual das três fontes cabe a cada trecho. Isso entra no brief de cada trecho, depois da
pesquisa de técnica (02). O princípio é hipótese de agente aceita por ele; a pesquisa pode corrigir um caso.

## Comments (depois de fechado)

- 2026-11-14, Gabriel: "as luzes e coisas não precisam ser realistas geograficamente falando." O dado real
  continua sendo a matéria-prima, mas deixa de ser obrigação: pode ser redesenhado quando ficar mais bonito.
