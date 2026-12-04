// A subida até a Terra, dentro e acima das nuvens: a pose da câmera da régua e o véu de nuvem, em função do tempo do
// filme (os mesmos números de antes, que moravam em src/sites/iniciar.ts; separados em 2026-12-02 para a abertura
// nova também usar: lá o tempo vem do scroll, e o filme da cidade é o pré-renderizado, src/abertura/filme.ts).
//
// Guilherme, 2026-11-24/25: "ele fica muito perto do mundo de perto ... preciso que de um tchan"; "ele tem que ir
// subindo passando pelas nuvens, nao elas se desfazendo". A Terra liga por baixo da névoa, a travessia continua no
// passe final da régua (src/regua/revelacao.ts, veuDeNuvem): lençóis de nuvem ficam para trás e se afastam lá embaixo
// enquanto a câmera sobe; ao sair por cima não nasce mais nenhum, e o planeta aparece pelas bordas, já subindo (desde
// 80 km, girando e endireitando o olhar) até frear no quadro da frase, que é o primeiro quadro da régua.

import { DURACAO, suave, type Destino } from '../sites/caminho';

const GRAU = Math.PI / 180;
/** A régua liga (por baixo da nuvem); cobre a tela de COBRE[0] a COBRE[1]. */
export const LIGA = 31.6;
export const COBRE: [number, number] = [31.85, 32.3];
/** Sai da camada por cima; o último lençol some. */
export const SAI = 33.0;
export const FIM_VEU = 35.4;
/** Quando um raio acende a nuvem, e a força. */
export const RAIOS: [number, number][] = [[32.45, 1], [33.15, 0.6]];
const SUBIDA0 = 32.3, ALT0 = 80, GIRO = 30, OLHAR0 = 84;
const SP = { lat: -23.55, lon: -46.63 }, KM = 111000;
export { DURACAO };

export interface PoseDaRegua {
  lat: number; lon: number; altitudeKm: number; rumoGraus: number; inclinacaoGraus: number; lenteGraus: number;
}

/** A pose da câmera da régua no instante t (de LIGA a DURACAO); `fim` = o primeiro quadro da régua. */
export function poseDaSubida(t: number, fim: Destino): PoseDaRegua {
  const s = Math.min(1, Math.max(0, (t - SUBIDA0) / (DURACAO - SUBIDA0)));
  const e = 1 - Math.pow(1 - s, 2.2);                                // a altura: sai das nuvens já subindo, freia no fim
  const m = s * s * (3 - 2 * s);                                      // o resto começa devagar
  const latF = SP.lat - fim.z / KM;
  const lonF = SP.lon + fim.x / (KM * Math.cos(((latF + SP.lat) / 2) * GRAU));
  // um pouco atrás de São Paulo: olhando quase reto para baixo, com o rumo do começo, a cidade fica no meio do quadro
  const lat0 = SP.lat - 0.17, lon0 = SP.lon - 0.03;
  return {
    lat: lat0 + (latF - lat0) * m, lon: lon0 + (lonF - lon0) * m,
    altitudeKm: ALT0 * Math.pow(fim.y / 1000 / ALT0, e),
    rumoGraus: fim.yaw - GIRO * (1 - m),
    inclinacaoGraus: fim.pitch + (OLHAR0 - fim.pitch) * (1 - m),
    lenteGraus: fim.fov,
  };
}

/** O clarão de um raio x segundos depois de acender (0..1): o estalo, a cintilação e o brilho que morre (~0,7 s). */
export function raioDe(x: number, forca: number): number {
  if (x <= 0 || x >= 0.7) return 0;
  return Math.min(1, forca * (Math.exp(-x * 7) * (0.6 + 0.4 * Math.sin(x * 50)) + (x > 0.14 ? 0.7 * Math.exp(-(x - 0.14) * 12) : 0)));
}

/** O véu de nuvem no instante t: (duração da travessia, tempo desde LIGA, clarão de raio 0..1, densidade 0..1).
 *  (O clarão aqui segue t; na abertura, onde t vem do scroll, a página troca pelo raio no tempo de verdade.) */
export function veuDaSubida(t: number): [number, number, number, number] {
  let raio = 0;
  for (const [t0, forca] of RAIOS) raio = Math.max(raio, raioDe(t - t0, forca));
  return [t < FIM_VEU ? SAI - LIGA : 0, t - LIGA, raio, 1 - suave(COBRE[0], SAI, t)];
}

/** O quanto a tela da régua cobre a cena de baixo no instante t (0..1). */
export function coberturaDaSubida(t: number): number {
  return suave(COBRE[0], COBRE[1], t);
}
