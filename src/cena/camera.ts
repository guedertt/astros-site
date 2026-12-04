// A camera do filme: um recuo so, do site ate a orbita, e depois o giro para a estrela.
// Unidade do mundo: 1 = raio da Terra. O centro do planeta e a origem.
//
// O enquadramento final (medir) e o aprovado no esboco 11: no computador a Terra e uma meia-lua larga e
// achatada que termina nas laterais da tela; no celular, um semicirculo na base.

import { PerspectiveCamera, Vector3, Matrix3 } from 'three';
import { clamp, lerp, vaivem } from './util';
import { G_REFERENCIA, VOO_GRAUS_POR_TELA } from './roteiro';

const GRAU = Math.PI / 180;
export const FOV = 45;
const FOV_CLOSE = 30;

/** O recuo parte de cima de Sao Paulo (Praca da Se). O mesmo ponto e o centro de terra-luzes-sp-4k.jpg. */
export const SAO_PAULO = { lat: -23.55, lon: -46.63 };
/** Lado do recorte de luzes em volta de Sao Paulo, em graus (scripts/preparar-ativos.py). */
export const RECORTE_SP_GRAUS = 4096 / 240;

/** Um poste a cada 35 m: a altura de uma celula da grade (azulejo + vao), em raios da Terra. */
export const CELULA = 35 / 6_371_000;
/** Vao entre azulejos: a celula e 14% maior que o site. */
export const VAO = 1.14;


/** Mesmo mapeamento de latitude/longitude da esfera do three.js (e das texturas equirretangulares). */
function pontoNaTerra(lat: number, lon: number): Vector3 {
  const phi = (90 - lat) * GRAU;
  const th = (lon + 180) * GRAU;
  return new Vector3(-Math.sin(phi) * Math.cos(th), Math.cos(phi), Math.sin(phi) * Math.sin(th));
}

const ZENITE = pontoNaTerra(SAO_PAULO.lat, SAO_PAULO.lon); // "para cima" em Sao Paulo
const NORTE = new Vector3(0, 1, 0).addScaledVector(ZENITE, -ZENITE.y).normalize();
const LESTE = new Vector3().crossVectors(NORTE, ZENITE);

/** Medidas do enquadramento para um tamanho de janela. */
export interface Quadro {
  W: number;
  H: number;
  largo: boolean;
  tg: number;
  /** Raio da Terra na tela, em px, no quadro final. */
  raioPx: number;
  /** Distancia da camera ao centro do planeta no quadro final. */
  D1: number;
  /** Angulo (rad) entre Sao Paulo e o ponto embaixo da camera no quadro final. */
  theta: number;
  desvio: number;
  /** Altitude em que um azulejo enche a tela, e altitude da orbita. */
  alt0: number;
  alt1: number;
  /** Altitude em que a camera para de olhar reto para baixo e comeca a inclinar para o horizonte.
   *  Alta de proposito: se inclinar cedo, Sao Paulo foge pela borda de cima da tela no meio do caminho. */
  altInclina: number;
  /** Recuo total em dobras: alt1 = alt0 * e^z1. */
  z1: number;
  /** Para onde a onda do apagao corre (a direita da camera no quadro final) e o seno do raio do disco visivel. */
  onda: Vector3;
  senDisco: number;
  /** Direcao da estrela do close e a rotacao que poe a Via Lactea no lugar (mundo -> coordenadas galacticas). */
  estrela: Vector3;
  estrelaFinal: Vector3;
  ceu: Matrix3;
}

export function criarCamera(): PerspectiveCamera {
  return new PerspectiveCamera(FOV, 1, 1e-7, 100);
}

/** Posicao e "para cima" da camera quando ela esta th radianos ao sul de Sao Paulo. */
function base(th: number, n: Vector3, up: Vector3): void {
  n.copy(ZENITE).multiplyScalar(Math.cos(th)).addScaledVector(NORTE, -Math.sin(th));
  up.copy(ZENITE).multiplyScalar(Math.sin(th)).addScaledVector(NORTE, Math.cos(th));
}

const n = new Vector3();
const up = new Vector3();
const olhar = new Vector3();
const tmp = new Vector3();

/**
 * Poe a camera no lugar.
 * alt: altitude em raios da Terra. g: telas de scroll (voo sobre o planeta).
 * sobe: 0..1, o olhar sobe para o ceu. z: 0..1, o close na estrela.
 */
export function posicionar(cam: PerspectiveCamera, q: Quadro, alt: number, g: number, sobe: number, z: number): void {
  const u = vaivem(clamp(Math.log(alt / q.altInclina) / Math.log(q.alt1 / q.altInclina)));
  const th = q.theta * u - VOO_GRAUS_POR_TELA * GRAU * g;
  base(th, n, up);
  const D = 1 + alt;
  cam.position.copy(n).multiplyScalar(D);
  cam.up.copy(up);
  olhar.copy(up).multiplyScalar(D * q.desvio * Math.pow(u, 1.6)).sub(cam.position).normalize();
  // o giro para a estrela: primeiro um pouco (o olhar sobe), depois todo (o close)
  const e = Math.max(sobe * 0.22, z);
  if (e > 0) {
    tmp.copy(q.estrela).lerp(q.estrelaFinal, z);
    olhar.lerp(tmp, e).normalize();
  }
  cam.fov = lerp(FOV, FOV_CLOSE, z);
  cam.aspect = q.W / q.H;
  cam.updateProjectionMatrix();
  cam.lookAt(tmp.copy(cam.position).add(olhar));
  cam.updateMatrixWorld(true);
}

export function medir(W: number, H: number, cam: PerspectiveCamera): Quadro {
  const tg = Math.tan((FOV * GRAU) / 2);
  const focal = H / 2 / tg;
  const largo = W > H;
  // computador: meia-lua larga e baixa, que encosta nas laterais (pedido do Gabriel). celular: semicirculo.
  const flecha = 0.34 * H;
  const raioPx = largo ? ((W / 2) ** 2 + flecha ** 2) / (2 * flecha) : Math.min(0.56 * H, 0.64 * W);
  const yTopo = largo ? 0.53 * H : H - raioPx;
  const alfa = Math.atan(raioPx / focal);
  const D1 = 1 / Math.sin(alfa);
  const alt0 = CELULA / (2 * VAO * tg);
  const alt1 = D1 - 1;
  const q: Quadro = {
    W, H, largo, tg, raioPx, D1,
    theta: (largo ? 21 : 35) * GRAU,
    desvio: largo ? Math.tan(alfa + Math.atan((yTopo - H / 2) / focal)) : tg,
    alt0, alt1,
    altInclina: largo ? 0.14 : 0.42,
    z1: Math.log(alt1 / alt0),
    onda: new Vector3(),
    senDisco: Math.sqrt(1 - 1 / (D1 * D1)),
    estrela: new Vector3(),
    estrelaFinal: new Vector3(),
    ceu: new Matrix3(),
  };

  // O quadro de referencia: a camera na orbita, na tela de scroll em que entra a frase 3.
  posicionar(cam, q, alt1, G_REFERENCIA, 0, 0);
  const R = new Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
  const U = new Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const F = new Vector3().setFromMatrixColumn(cam.matrixWorld, 2).negate();
  const naTela = (x: number, y: number) => new Vector3().copy(F).addScaledVector(R, x * tg * (W / H)).addScaledVector(U, y * tg).normalize();
  q.onda.copy(R);

  // A estrela do close: sozinha, numa parte escura do ceu, fora do centro (x, y em -1..1 a partir do meio da tela).
  q.estrela.copy(largo ? naTela(0.1, 0.5) : naTela(-0.3, 0.42));
  // No fim do close a estrela nao cabe na tela: o centro dela fica fora do meio, e a borda corta o quadro.
  // computador: a borda da estrela corta o lado esquerdo. celular: corta o alto, como a Terra cortava a base.
  const fimR = largo ? -0.26 : 0;
  const fimU = largo ? 0.1 : 0.33;
  q.estrelaFinal.copy(q.estrela).addScaledVector(R, fimR).addScaledVector(U, fimU).normalize();

  // A Via Lactea: o centro da galaxia nasce atras do horizonte, a direita; a faixa sobe inclinada.
  const centro = largo ? naTela(0.42, -0.04) : naTela(0.75, -0.12);
  const incl = (largo ? 58 : 60) * GRAU; // angulo da faixa com o horizonte da tela
  const aoLongo = new Vector3().addScaledVector(R, Math.cos(incl)).addScaledVector(U, Math.sin(incl));
  const polo = new Vector3().crossVectors(centro, aoLongo).normalize(); // polo norte galactico
  const eixoZ = new Vector3().crossVectors(centro, polo);
  // linhas = eixos galacticos escritos no mundo: g = ceu * direcao
  q.ceu.set(centro.x, centro.y, centro.z, polo.x, polo.y, polo.z, eixoZ.x, eixoZ.y, eixoZ.z);
  return q;
}

/** Como a tela enxerga a grade de sites/postes em volta de Sao Paulo. */
export interface Chao {
  /** grade = a * ndc + b  (grade em celulas; ndc em -1..1). a em ordem de coluna (mat2 do GLSL). */
  a: [number, number, number, number];
  b: [number, number];
  /** Alturas de celula por pixel de tela. */
  porPx: number;
}

const p0 = new Vector3();
const pE = new Vector3();
const pN = new Vector3();

/** Projeta Sao Paulo e dois vizinhos (leste e norte) na tela e inverte: da o lugar de cada pixel na grade. */
export function chaoNaTela(cam: PerspectiveCamera, q: Quadro, alt: number): Chao {
  const d = alt * 0.02;
  const A = q.W / q.H;
  p0.copy(ZENITE).project(cam);
  pE.copy(ZENITE).addScaledVector(LESTE, d).project(cam);
  pN.copy(ZENITE).addScaledVector(NORTE, d).project(cam);
  // ndc por celula: uma celula mede A * CELULA para leste e CELULA para norte
  const ex = ((pE.x - p0.x) / d) * A * CELULA;
  const ey = ((pE.y - p0.y) / d) * A * CELULA;
  const nx = ((pN.x - p0.x) / d) * CELULA;
  const ny = ((pN.y - p0.y) / d) * CELULA;
  const det = ex * ny - nx * ey;
  const a: [number, number, number, number] = [ny / det, -ey / det, -nx / det, ex / det];
  const b: [number, number] = [-(a[0] * p0.x + a[2] * p0.y), -(a[1] * p0.x + a[3] * p0.y)];
  const pxPorCelula = Math.hypot(nx * q.W, ny * q.H) / 2;
  return { a, b, porPx: 1 / pxPorCelula };
}
