// Os textos da galeria e da saida, num lugar so. Mudou a redacao? Mude so aqui.
// RASCUNHO de agente: o Gabriel ainda nao escreveu a versao final destes textos (VEREDITOS.md).
// Regra dele: a frase diz a coisa em si, sobre sites e empresas, em tom serio. Sem humor.

/** O processo do proprio site da Astros, da versao mais antiga para a de hoje. `img` e a posicao no arquivo
 *  public/ativos/versoes-pontos.bin (gerado por scripts/versoes-para-bin.mjs); 'frase' e desenhada na hora. */
export const VERSOES = [
  { data: '16 de outubro', txt: 'Um filme de cinco atos no espaço. Começava pela imagem, não pelo problema.', img: 0 },
  { data: '16 de outubro', txt: 'O filme terminava numa colisão de galáxias. Era grandioso e não dizia nada sobre sites.', img: 1 },
  { data: '9 de novembro', txt: 'A frase que mudou o rumo. O site passa a falar de quem o visita.', img: 'frase' },
  { data: '9 de novembro', txt: 'O site genérico entra. O problema aparece antes de qualquer palavra.', img: 2 },
  { data: '10 de novembro', txt: 'A câmera recua: o site é um entre milhares iguais.', img: 3 },
  { data: '10 de novembro', txt: 'As ruas viram cidade, e a cidade vira a Terra à noite.', img: 4 },
  { data: '10 de novembro', txt: 'A segunda parte como página comum. Saiu: não era o mesmo mundo.', img: 5 },
  { data: '10 de novembro', txt: 'Constelações. A pessoa só assistia.', img: 6 },
  { data: '10 de novembro', txt: 'O observatório. Ficou o gesto de tirar o ruído; saiu a sala pequena.', img: 7 },
  { data: '10 de novembro', txt: 'A primeira parte construída de verdade. É o que você acabou de atravessar.', img: 8 },
] as const;

/** A frase do Gabriel que virou uma das camadas (desenhada com estrelas, em duas linhas). */
export const FRASE_NO_CEU = ['Estrelas não pedem', 'para serem vistas.'] as const;

/** A semente: a estrela de quem visita, que ainda nao acendeu. */
export const SEMENTE = {
  frase: 'Todo site que está aqui começou com uma conversa.',
  botao: 'Conversar com a Astros',
} as const;

/** O contato. Numero passado pelo Gabriel em 2026-11-12 (+55 48 9178-7616). */
export const CONTATO = {
  rotulo: 'Conversar pelo WhatsApp',
  numero: '554891787616',
  mensagem: 'Olá, vi o site da Astros e quero conversar sobre o site da minha empresa.',
} as const;

/** O link que abre a conversa, com a mensagem ja escrita. Regra do Gabriel: nada entre o cliente e o contato. */
export const LINK_CONVERSA = `https://wa.me/${CONTATO.numero}?text=${encodeURIComponent(CONTATO.mensagem)}`;

export const TITULO_GALERIA = 'Como este site foi feito';
export const VOLTAR = 'Voltar para a Terra';
