// O roteiro da parte 1: quanto tempo cada plano dura e o que cada trecho de scroll faz.
// Ritmo se ajusta SO aqui. Sequencia aprovada pelo Gabriel em design/parte-1.md (nao reinventar).
//
// A abertura (site -> parede -> cidade -> planeta) roda sozinha, por tempo.
// Do planeta em diante quem manda e o scroll de verdade da pagina, medido em "telas" (alturas de tela).

import { clamp, hermite, lerp, suave, vaivem } from './util';

// ---------- abertura, em segundos ----------
/** O site generico fica parado este tempo, para dar para ler. */
export const T_SITE = 2.4;
/** A parede ja mostra centenas de sites (azulejo com ~70 px de altura): entra a frase 1. */
export const T_PAREDE = 5.6;
/** Os azulejos estao virando postes (~17 px de altura). */
export const T_POSTES = 9.8;
/** A camera chega a orbita e o quadro para. */
export const T_FIM = 18.6;

/** Altura do azulejo na tela (px) nos dois marcos do meio. */
const PX_PAREDE = 70;
const PX_POSTES = 17;

/**
 * Quanto a camera ja recuou no instante t, em "dobras" (z): a altura do azulejo na tela vale H * e^-z.
 * Um zoom continuo no espirito de Powers of Ten: nunca para, so desacelera na parede para a frase ser lida.
 * z1 e o recuo total ate a orbita (depende do tamanho da janela).
 */
export function recuoDaAbertura(t: number, H: number, z1: number): number {
  const zA = Math.log(H / PX_PAREDE);
  const zB = Math.log(H / PX_POSTES);
  const vA = 0.42; // velocidade (dobras por segundo) ao entrar na parede
  const vB = 0.4; // e ao sair dela
  if (t <= T_SITE) return 0;
  if (t < T_PAREDE) return hermite(T_SITE, 0, 0, T_PAREDE, zA, vA, t);
  if (t < T_POSTES) return hermite(T_PAREDE, zA, vA, T_POSTES, zB, vB, t);
  if (t < T_FIM) return hermite(T_POSTES, zB, vB, T_FIM, z1, 0, t);
  return z1;
}

/** Altura do azulejo na tela, em px, para um recuo z. */
export const alturaDoAzulejo = (z: number, H: number): number => H * Math.exp(-z);

/** 0 = azulejo ainda e site; 1 = virou poste (ponto de luz). */
export const viraPoste = (px: number): number => suave(25, 10.5, px);
/** 0 = todos os postes iguais; 1 = cidade (ruas, avenidas, bairros, vazios). */
export const viraCidade = (px: number): number => suave(13, 5, px);

/** A frase 1 fica na tela enquanto da para ver que sao sites. */
export const fraseDaParede = (px: number): boolean => px < PX_PAREDE * 1.12 && viraPoste(px) < 0.3;

// ---------- depois do planeta, em telas de scroll ----------
// Regra do Gabriel: cada frase tem pelo menos uma tela e meia so para ela, com respiro sem texto entre uma e outra.
export const ROLAGEM = {
  /** Frase 2 (ceu lavado): do comeco ate aqui. */
  frase2Fim: 1.7,
  /** As cidades apagam em onda entre estes dois pontos; o ceu acende junto. */
  apagaIni: 0.45,
  apagaFim: 3.0,
  /** Frase 3 (ceu limpo). */
  frase3Ini: 3.35,
  frase3Fim: 4.95,
  /** A camera fecha na estrela. */
  closeIni: 5.2,
  closeFim: 6.9,
} as const;

/** Tamanho da pagina em telas de scroll (a pagina tem TELAS + 1 alturas de tela). */
export const TELAS = ROLAGEM.closeFim;

/** 0 = todas as cidades acesas; 1 = todas apagadas. */
export const apagao = (g: number): number => {
  // quase reto: a onda atravessa o planeta no passo do scroll, so amacia a saida e a chegada
  const u = clamp((g - ROLAGEM.apagaIni) / (ROLAGEM.apagaFim - ROLAGEM.apagaIni));
  return lerp(u, u * u * (3 - 2 * u), 0.35);
};
/** 0 = quadro do planeta; 1 = a estrela enche a tela. */
export const close = (g: number): number => vaivem(clamp((g - ROLAGEM.closeIni) / (ROLAGEM.closeFim - ROLAGEM.closeIni)));
/** O olhar comeca a subir para o ceu antes do close (durante a frase 3). */
export const olharSobe = (g: number): number => suave(ROLAGEM.apagaFim - 0.4, ROLAGEM.closeIni, g);

/** Quanto a camera voa para a frente, em graus sobre o planeta, por tela de scroll. */
export const VOO_GRAUS_POR_TELA = 1.9;
/** Tela de scroll em que o ceu e a estrela estao no enquadramento "de referencia" (o da frase 3). */
export const G_REFERENCIA = ROLAGEM.frase3Ini;

export function fraseDaRolagem(g: number): 'lavado' | 'limpo' | null {
  if (g < ROLAGEM.frase2Fim) return 'lavado';
  if (g >= ROLAGEM.frase3Ini && g < ROLAGEM.frase3Fim) return 'limpo';
  return null;
}
