// A camera da regua. O quadro e uma virada (direcao do Gabriel, quadros do design em referencias/regua-quadros):
//   - a camera voa sempre baixa, a ~500 km (0,078 raio da Terra), ao longo da costa, rumo nordeste;
//   - comeca olhando para baixo: a tela e so cidade e luz, sem ceu ("nao sobra espaco");
//   - conforme as cidades apagam, so o olhar levanta: o horizonte entra por cima, quase reto, e desce pela tela;
//   - termina com o ceu tomando o quadro e a Terra como uma presenca escura e enorme embaixo.
// A altura nunca muda: o tamanho vem de estar perto. Subir traria a "bola" de volta.
//
// Unidade do mundo: 1 = raio da Terra; o centro do planeta e a origem. A cena e desenhada por raio (um raio por
// pixel), entao a camera aqui e so um ponto e tres eixos: nao ha matriz de projecao nem perda de precisao.

import { Matrix3, Vector3 } from 'three';
import { pontoNaTerra } from './regiao';

const GRAU = Math.PI / 180;

/** Altitude do voo, em raios da Terra (497 km). */
export const ALTITUDE = 0.078;
/** Quanto o horizonte fica abaixo da horizontal da camera, a esta altitude (rad). */
const MERGULHO = Math.acos(1 / (1 + ALTITUDE));
/** Quantos radianos de orbita a camera anda do comeco ao fim do apagar: o planeta passa por baixo. */
const AVANCO_TOTAL = 5 * GRAU;
/** Quanto o ponteiro desloca o olhar, no maximo (tangente do angulo): 3 graus de lado, 2 de alto
 *  (o Gabriel pediu 50% a mais que os 2 e 1,3 da quarta volta). */
const ESPIA_LADO = Math.tan(3 * GRAU);
const ESPIA_ALTO = Math.tan(2 * GRAU);
// (2026-12-02, Guilherme: o espaço "parece uma print de um site genericco de universo, por estar muito estatico e
// falso, quero que coloque algum tipo de profundidade") além de virar o olhar, o ponteiro leva a câmera um pouco para
// o lado e para cima (até ~40 km, em raios da Terra): as estrelas estão no infinito e não andam com isso; o planeta,
// perto, anda contra elas. É a paralaxe de verdade, a que diz ao olho o que está perto e o que está longe.
const ESPIA_DESLOCA = 40 / 6371;

/** Onde a camera esta e para onde olha. */
export interface Camara {
  pos: Vector3;
  direita: Vector3;
  cima: Vector3;
  frente: Vector3;
  /** Tangente de metade do angulo de visao vertical, e largura / altura. */
  tg: number;
  aspecto: number;
}

/** Medidas do enquadramento para um tamanho de janela. */
export interface Quadro {
  W: number;
  H: number;
  retrato: boolean;
  tg: number;
  /** O ponto embaixo da camera no primeiro quadro, e a direcao do voo ali (tangente ao chao). */
  partida: Vector3;
  rumo: Vector3;
  /** Rotacao que poe a Via Lactea no lugar: coordenadas galacticas = ceu * direcao no mundo. */
  ceu: Matrix3;
  /** Direcao da estrela solitaria (a do close que vem depois), no mundo. */
  estrela: Vector3;
  /** De onde vem a luz fria que mantem a Terra viva no periodo escuro (direcao ate a luz, no mundo). */
  luzFria: Vector3;
}

export function criarCamara(): Camara {
  return { pos: new Vector3(), direita: new Vector3(), cima: new Vector3(), frente: new Vector3(), tg: 0.466, aspecto: 1.6 };
}

/** Curva suave que passa por pontos dados (x crescente), sem passar do ponto: interpolacao cubica monotona. */
export function curva(pontos: readonly (readonly [number, number])[], x: number): number {
  const n = pontos.length;
  if (x <= pontos[0][0]) return pontos[0][1];
  if (x >= pontos[n - 1][0]) return pontos[n - 1][1];
  let i = 0;
  while (x > pontos[i + 1][0]) i++;
  const inclinacao = (k: number): number => (pontos[k + 1][1] - pontos[k][1]) / (pontos[k + 1][0] - pontos[k][0]);
  const tangente = (k: number): number => {
    if (k === 0 || k === n - 1) return 0; // parte e chega sem tranco
    const a = inclinacao(k - 1);
    const b = inclinacao(k);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const h = pontos[i + 1][0] - pontos[i][0];
  const s = (x - pontos[i][0]) / h;
  const s2 = s * s;
  const s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * pontos[i][1] + (s3 - 2 * s2 + s) * h * tangente(i)
    + (-2 * s3 + 3 * s2) * pontos[i + 1][1] + (s3 - s2) * h * tangente(i + 1);
}

// Onde o horizonte esta na tela (fracao da altura, de cima para baixo) para cada valor do apagar.
// Sao os quatro quadros do design: comeco (fora do quadro), o horizonte entra, o meio, o fim.
// (2026-12-03, noite) um ponto antes do comeco (apagar negativo: o caminho continuado para tras, olhando mais para
// baixo): no 0 o olhar ja esta levantando, na mesma direcao em que a subida da abertura vem levantando, e a emenda
// entre as duas nao para (Guilherme: "ele da uma travada [...] e depois passa rapido pra frente"). Do 0 em diante a
// curva e quase a mesma de antes; so o comeco deixou de partir parado.
const HORIZONTE_PC = [[-0.2, -0.35], [0, -0.15], [0.25, 0.12], [0.5, 0.36], [1, 0.765]] as const;
const HORIZONTE_CEL = [[-0.2, -0.24], [0, -0.05], [0.25, 0.13], [0.5, 0.34], [1, 0.74]] as const;

const n = new Vector3();
const paraFrente = new Vector3();

/**
 * Poe a camera no lugar.
 * @param apaga 0..1: o valor do apagar (a camera anda e o olhar levanta junto com ele)
 * @param deriva (rad) avanco extra pela orbita: o planeta passando devagar por baixo, mesmo parado
 * @param espiaX, espiaY -1..1: para onde o ponteiro puxa o olhar (0 = no eixo). E pouco (3 graus no maximo):
 *   uma "mexidinha" que mostra que as camadas estao em distancias diferentes.
 */
export function posicionar(cam: Camara, q: Quadro, apaga: number, deriva: number, espiaX = 0, espiaY = 0): void {
  const s = AVANCO_TOTAL * apaga + deriva;
  // um arco de circulo maximo a partir da partida, no rumo dado
  n.copy(q.partida).multiplyScalar(Math.cos(s)).addScaledVector(q.rumo, Math.sin(s));
  paraFrente.copy(q.partida).multiplyScalar(-Math.sin(s)).addScaledVector(q.rumo, Math.cos(s));
  cam.pos.copy(n).multiplyScalar(1 + ALTITUDE);
  // o olhar: quantos radianos abaixo da horizontal, para o horizonte cair na altura pedida da tela
  const yH = curva(q.retrato ? HORIZONTE_CEL : HORIZONTE_PC, apaga);
  const baixo = MERGULHO + Math.atan((1 - 2 * yH) * q.tg);
  const c = Math.cos(baixo);
  const sn = Math.sin(baixo);
  cam.frente.copy(paraFrente).multiplyScalar(c).addScaledVector(n, -sn);
  cam.cima.copy(paraFrente).multiplyScalar(sn).addScaledVector(n, c);
  cam.direita.crossVectors(cam.frente, cam.cima).normalize();
  if (espiaX !== 0 || espiaY !== 0) {
    cam.frente.addScaledVector(cam.direita, espiaX * ESPIA_LADO).addScaledVector(cam.cima, espiaY * ESPIA_ALTO).normalize();
    cam.direita.crossVectors(cam.frente, n).normalize(); // o horizonte continua nivelado
    cam.cima.crossVectors(cam.direita, cam.frente);
    cam.pos.addScaledVector(cam.direita, espiaX * ESPIA_DESLOCA).addScaledVector(n, espiaY * ESPIA_DESLOCA * 0.5);
  }
  cam.tg = q.tg;
  cam.aspecto = q.W / q.H;
}

/** Uma camera dada de fora (a subida da entrada, antes da regua assumir o filme): ponto embaixo, altura, rumo,
 *  quanto olha para baixo e a lente. A troca entre as duas acontece dentro das nuvens (2026-11-24). */
export interface PoseExterna { lat: number; lon: number; altitudeKm: number; rumoGraus: number; inclinacaoGraus: number; lenteGraus: number }

export function posicionarExterna(cam: Camara, q: Quadro, p: PoseExterna): void {
  pontoNaTerra(p.lat, p.lon, n);
  const norte = new Vector3(0, 1, 0).addScaledVector(n, -n.y).normalize();
  const leste = new Vector3().crossVectors(norte, n).normalize();
  const r = p.rumoGraus * GRAU, b = p.inclinacaoGraus * GRAU;
  paraFrente.copy(norte).multiplyScalar(Math.cos(r)).addScaledVector(leste, Math.sin(r));
  cam.pos.copy(n).multiplyScalar(1 + p.altitudeKm / 6371);
  cam.frente.copy(paraFrente).multiplyScalar(Math.cos(b)).addScaledVector(n, -Math.sin(b));
  cam.cima.copy(paraFrente).multiplyScalar(Math.sin(b)).addScaledVector(n, Math.cos(b));
  cam.direita.crossVectors(cam.frente, cam.cima).normalize();
  cam.tg = Math.tan((p.lenteGraus * GRAU) / 2);
  cam.aspecto = q.W / q.H;
}

export function medir(W: number, H: number): Quadro {
  const retrato = W < H * 0.8;
  // no celular a tela e estreita: a lente abre mais, e o voo parte de outro ponto e rumo para o mar
  // (o lugar escuro onde a primeira frase mora) continuar no quadro
  const tg = Math.tan(((retrato ? 64 : 50) * GRAU) / 2);
  const partida = retrato ? pontoNaTerra(-27.6, -48.4) : pontoNaTerra(-26.2, -49.1);
  const rumoGraus = (retrato ? 30 : 40) * GRAU; // a partir do norte, para leste: ao longo da costa
  const norte = new Vector3(0, 1, 0).addScaledVector(partida, -partida.y).normalize();
  const leste = new Vector3().crossVectors(norte, partida).normalize();
  const rumo = norte.multiplyScalar(Math.cos(rumoGraus)).addScaledVector(leste, Math.sin(rumoGraus)).normalize();

  const q: Quadro = {
    W, H, retrato, tg, partida, rumo,
    ceu: new Matrix3(),
    estrela: new Vector3(),
    luzFria: new Vector3(),
  };

  // O ceu e composto no quadro final.
  const cam = criarCamara();
  posicionar(cam, q, 1, 0);
  const R = cam.direita;
  const U = cam.cima;
  const F = cam.frente;
  /** Direcao no mundo de um ponto da tela (fracao da largura e da altura, a partir do canto de cima). */
  const naTela = (fx: number, fy: number) => new Vector3().copy(F)
    .addScaledVector(R, (2 * fx - 1) * tg * (W / H)).addScaledVector(U, (1 - 2 * fy) * tg).normalize();

  // A Via Lactea: uma faixa diagonal que atravessa o quadro; o miolo da galaxia esta se pondo atras da borda
  // da Terra, a direita, e a faixa sobe para o canto de cima a esquerda.
  const centro = retrato ? naTela(0.65, 0.64) : naTela(0.73, 0.66);
  const incl = (retrato ? 62 : 38) * GRAU; // angulo da faixa com a horizontal da tela
  const aoLongo = new Vector3().addScaledVector(R, -Math.cos(incl)).addScaledVector(U, Math.sin(incl));
  const polo = new Vector3().crossVectors(aoLongo, centro).normalize(); // polo norte galactico
  const eixoZ = new Vector3().crossVectors(centro, polo);
  q.ceu.set(centro.x, centro.y, centro.z, polo.x, polo.y, polo.z, eixoZ.x, eixoZ.y, eixoZ.z);

  // A estrela solitaria: sozinha na parte funda do ceu, longe da faixa.
  q.estrela.copy(retrato ? naTela(0.75, 0.22) : naTela(0.25, 0.32));

  // A luz fria vem do lado da galaxia, rasante (13 graus acima do chao): acende o topo das nuvens por tras
  // e deita um reflexo no mar, embaixo do miolo da galaxia.
  const vertical = cam.pos.clone().normalize();
  const horizontal = centro.clone().addScaledVector(vertical, -centro.dot(vertical)).normalize();
  const elev = 13 * GRAU;
  q.luzFria.copy(horizontal).multiplyScalar(Math.cos(elev)).addScaledVector(vertical, Math.sin(elev)).normalize();
  return q;
}
