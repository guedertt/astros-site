// O pedaco do planeta e do ceu que as imagens preparadas cobrem, e as curvas com que foram gravadas.
// Par de scripts/regua/preparar-regua.py: mudou la, mude aqui (e vice-versa).

import { Vector3 } from 'three';

const GRAU = Math.PI / 180;

/** A parte da Terra em alta resolucao: America do Sul e os dois oceanos em volta (graus). */
export const REGIAO = { lon0: -96, lon1: 0, lat0: -52, lat1: 10 } as const;

/** uv da regiao = (longitude, latitude em radianos - origem) * escala. Vai inteiro para o shader. */
export const REGIAO_UV: [number, number, number, number] = [
  REGIAO.lon0 * GRAU,
  REGIAO.lat0 * GRAU,
  1 / ((REGIAO.lon1 - REGIAO.lon0) * GRAU),
  1 / ((REGIAO.lat1 - REGIAO.lat0) * GRAU),
];

/** O recorte de perto: 4096 pontos a 500 m, centrado em Sao Paulo (o filme comeca em cima dele). */
const MEIO_PERTO = (4096 / 240 / 2) * GRAU;
export const PERTO_UV: [number, number, number, number] = [
  -46.63 * GRAU - MEIO_PERTO,
  -23.55 * GRAU - MEIO_PERTO,
  1 / (2 * MEIO_PERTO),
  1 / (2 * MEIO_PERTO),
];

/** Curva de gravacao do mapa do ceu: v = (1 - exp(-x * k)) ^ (1 / gama). A faixa da Via Lactea em alta
 *  resolucao cobre de -faixa a +faixa graus de latitude galactica e de -faixaLon a +faixaLon de longitude,
 *  a partir do centro da galaxia (e a parte que este trecho mostra; o resto do ceu vem do mapa pequeno). */
export const CEU = { k: 8, gama: 2.4, faixaGraus: 30, faixaLonGraus: 100 } as const;

/** O centro do enquadramento: Sao Paulo (Praca da Se). */
export const SAO_PAULO = { lat: -23.55, lon: -46.63 } as const;

/** Latitude e longitude -> ponto na esfera de raio 1 (o raio da Terra e a unidade do mundo).
 *  Mesmo eixo das texturas: y aponta para o polo norte; a longitude 0 fica em +x. */
export function pontoNaTerra(lat: number, lon: number, alvo = new Vector3()): Vector3 {
  const la = lat * GRAU;
  const lo = lon * GRAU;
  return alvo.set(Math.cos(la) * Math.cos(lo), Math.sin(la), -Math.cos(la) * Math.sin(lo));
}
