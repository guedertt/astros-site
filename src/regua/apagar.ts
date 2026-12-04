// O apagar: um valor de 0 (tudo aceso) a 1 (tudo apagado), e o que cada parte do mundo faz com ele.
//
// A ordem conta a historia e nada comeca junto:
//   1. a onda nasce embaixo da camera e corre para fora, ate o horizonte; as cidades caem cada uma na sua
//      hora (as grandes resistem mais), esfriando ate virar brasa;
//   2. o olhar levanta atras da onda (camera.ts): o escuro foge para o horizonte e o ceu entra por cima;
//   3. o clarao que as cidades faziam no ar morre logo atras delas, regiao por regiao;
//   4. o olho acostuma com atraso: as estrelas voltam das mais fortes para as mais fracas, a Via Lactea abre
//      por ultimo, e a luz fria do ceu passa a mandar na Terra.
// A luz de baixo apaga, a de cima acende: a mesma variavel, em tempos diferentes.

import { curva } from './camera';

export interface EstadoDoApagar {
  /** O valor pedido (scroll ou ?apaga=), 0..1. */
  alvo: number;
  /** O valor que o mundo esta mostrando (segue o alvo com peso). */
  valor: number;
  /** Raio da frente da onda (mesma regua de GLSL_ONDA). */
  frente: number;
  /** 0..1: quanto o olho ja acostumou com o escuro (abre o ceu). */
  adapta: number;
}

/** Degrau suave: 0 antes de a, 1 depois de b. */
export function suave(a: number, b: number, x: number): number {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
}

// O raio da frente, na regua do shader (1 = 15 graus de arco a partir do ponto de partida). Segue os quadros
// do design: nada apagado no comeco; 4,6 graus quando o horizonte entra; 9,3 no meio; depois ela dispara para
// o horizonte (visto de lado, la longe, o chao esta espremido: na tela a velocidade parece a mesma).
const FRENTE = [[0, -0.62], [0.07, -0.5], [0.25, 0.31], [0.5, 0.62], [0.88, 2.5], [1, 2.6]] as const;
const frenteDe = (v: number): number => curva(FRENTE, v);
// o olho comeca a abrir quando o horizonte entra (primeiras estrelas no meio do gesto) e termina no fim
const adaptaAlvo = (v: number): number => curva([[0, 0], [0.25, 0.12], [0.5, 0.55], [1, 1]], v);

/** Quanto a luz fria do ceu ja manda na Terra. Ela existe desde o comeco (nada fica preto). */
export const frioDe = (v: number): number => curva([[0, 0.16], [0.25, 0.4], [0.5, 0.62], [1, 1]], v);

export function criarApagar(inicial: number): EstadoDoApagar {
  return { alvo: inicial, valor: inicial, frente: frenteDe(inicial), adapta: adaptaAlvo(inicial) };
}

/**
 * Avanca o estado. dt em segundos. `direto` = sem inercia (endereco congelado ou menos movimento pedido).
 * Devolve true enquanto ainda ha algo se movendo.
 */
export function avancarApagar(e: EstadoDoApagar, dt: number, direto: boolean): boolean {
  if (direto) {
    e.valor = e.alvo;
    e.adapta = adaptaAlvo(e.valor);
    e.frente = frenteDe(e.valor);
    return false;
  }
  // a onda e a camera tem peso: demoram um pouco a sair e a parar
  e.valor += (e.alvo - e.valor) * (1 - Math.exp(-dt / 0.42));
  // o olho e mais lento que a onda para abrir, e rapido para fechar (acender uma luz ofusca na hora)
  const alvoAdapta = adaptaAlvo(e.valor);
  const tau = alvoAdapta > e.adapta ? 1.25 : 0.45;
  e.adapta += (alvoAdapta - e.adapta) * (1 - Math.exp(-dt / tau));
  e.frente = frenteDe(e.valor);
  const parado = Math.abs(e.alvo - e.valor) < 0.0004 && Math.abs(alvoAdapta - e.adapta) < 0.0004;
  if (parado) {
    e.valor = e.alvo;
    e.adapta = alvoAdapta;
  }
  return !parado;
}

/** Qual frase esta na tela para um valor do apagar (uma por vez; no meio do gesto, nenhuma). */
export function fraseDe(valor: number): 'lavado' | 'limpo' | null {
  if (valor < 0.1) return 'lavado';
  if (valor > 0.93) return 'limpo';
  return null;
}

/** Scroll da pagina (0..1) -> valor do apagar. Ha folga no comeco (ler a primeira frase) e no fim (o ceu). */
export function apagarDoScroll(s: number): number {
  return Math.min(1, Math.max(0, (s - 0.06) / 0.74));
}

// A onda no shader. x = distancia do ponto ao lugar onde a onda nasce (1 = 15 graus de arco).
// aceso(): detalhe de cidade (frente torta, cidade grande cai depois). acesoLargo(): a versao borrada,
// para o ar, que enxerga a media de uma regiao inteira.
export const GLSL_ONDA = /* glsl */ `
uniform float uFrente;
uniform vec3 uOnda;   // o ponto do planeta onde a onda nasce (embaixo da camera no primeiro quadro)

float posNaOnda(vec3 p) { return acos(clamp(dot(p, uOnda), -1., 1.)) / .2618; }

float aceso(vec3 p, float peso) {
  float torta = (fbm(p.xy * 23. + p.z * 17.) - .47) * .30 + (ruido(p.zy * 190. + p.x * 130.) - .5) * .09;
  return smoothstep(uFrente, uFrente + .13, posNaOnda(p) + torta + .22 * peso);
}

float acesoLargo(vec3 p, float largura) {
  float x = posNaOnda(p);
  return smoothstep(uFrente - .5 * largura - .08, uFrente + .5 * largura - .08, x);
}

// Quanto o olho ja enxerga do ceu num lugar (0,04 a 1). limbo = ponto do horizonte embaixo daquele pedaco de
// ceu. O ceu abre primeiro em cima de onde as cidades ja cairam; o resto vem quando o olho acostuma (uAdapta).
uniform float uAdapta;
float olhoAberto(vec3 limbo) {
  return .04 + .96 * clamp(.30 * (1. - acesoLargo(limbo, .9)) + .70 * uAdapta, 0., 1.);
}
`;
