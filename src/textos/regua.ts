// Os textos da regua (Terra lavada e ceu limpo), num lugar so. Mudou a redacao? Mude so aqui.
// As duas frases sao as aprovadas pelo Gabriel e moram em frases.ts; aqui so se escolhe quais entram.

import { FRASES, MARCA } from './frases';

export { MARCA };

export const FRASES_REGUA = {
  /** Sobre a Terra com o ceu lavado pela luz das cidades. */
  lavado: FRASES.lavado,
  /** Sobre o ceu limpo. */
  limpo: FRASES.limpo,
} as const;

export type ChaveFraseRegua = keyof typeof FRASES_REGUA;

/** O contato. Numero passado pelo Gabriel em 2026-11-12 (+55 48 9178-7616).
 *  O mesmo dado existe em src/textos/galeria.ts na branch site-unico; quando as duas se juntarem,
 *  este bloco sai e a regua passa a importar de la (um lugar so). */
export const CONTATO = {
  rotulo: 'Conversar pelo WhatsApp',
  numero: '554891787616',
  mensagem: 'Olá, vi o site da Astros e quero conversar sobre o site da minha empresa.',
} as const;

/** O link que abre a conversa, com a mensagem ja escrita. Regra do Gabriel: nada entre o cliente e o contato. */
export const LINK_CONVERSA = `https://wa.me/${CONTATO.numero}?text=${encodeURIComponent(CONTATO.mensagem)}`;
