// As frases da parte 1, num lugar so. Texto exato aprovado pelo Gabriel (design/parte-1.md).
// Regra dele: a imagem faz a metafora; a frase diz a coisa em si, sobre sites e empresas.
// Nenhuma destas tres cita estrela, luz ou ceu. Mudou a redacao? Mude so aqui.

export const FRASES = {
  /** Sobre a parede de sites. */
  parede: 'Milhares de sites dizem a mesma coisa.',
  /** Sobre a Terra com o ceu lavado pela luz das cidades. */
  lavado: 'Num mundo de sites iguais, todos vendendo, não sobra espaço para o que é único.',
  /** Sobre o ceu limpo. */
  limpo: 'Mas o que só a sua empresa tem continua lá.',
} as const;

export type ChaveFrase = keyof typeof FRASES;

export const MARCA = 'ASTROS';
