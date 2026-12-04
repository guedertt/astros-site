// Os modelos da cidade e os shaders deles: casas de tres jeitos, arvores de dois, postes com braco e lampada,
// carros, o cone de luz no ar embaixo de cada poste e a sombra projetada de casa e arvore.
// Cada modelo e uma malha pequena montada aqui (unidade = metro, pe no chao, centro em x e z); a cidade
// (cidade.ts) so espalha copias com tamanho, cor e variacao proprios.

import {
  BufferGeometry, ConeGeometry, CylinderGeometry, DoubleSide, Float32BufferAttribute, IcosahedronGeometry, PlaneGeometry,
} from 'three';
import { CIDADE, FIM } from './glsl';

/** Partes de um modelo, lidas pelo shader: o que e parede, telhado, vidro, farol... */
export const PARTE = { parede: 0, telhado: 1, detalhe: 2, luz: 3, roda: 4, farolFrente: 5, farolTras: 6, caixa: 7 } as const;
// caixa = a caixa d'agua azul de polietileno em cima da laje (2026-11-25, Guilherme: "caixas d'agua azuis nas lajes")

/** Um cilindro de 8 lados, para a caixa d'agua (no espaco da copia: a casa estica ele junto com ela). */
const CILINDRO = new CylinderGeometry(1, 1, 1, 8, 1, false);

type V3 = readonly [number, number, number];

/** Montador de malha sem indice: triangulos soltos com o numero da parte. O sentido do giro nao importa (o shader
 *  tira a normal da tela e os materiais desenham os dois lados). */
export class Malha {
  pos: number[] = [];
  parte: number[] = [];
  tri(a: V3, b: V3, c: V3, p: number): void {
    this.pos.push(...a, ...b, ...c);
    this.parte.push(p, p, p);
  }
  quad(a: V3, b: V3, c: V3, d: V3, p: number): void {
    this.tri(a, b, c, p);
    this.tri(a, c, d, p);
  }
  caixa(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, p: number): void {
    const q = (a: V3, b: V3, c: V3, d: V3): void => this.quad(a, b, c, d, p);
    q([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]);
    q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
    q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
    q([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]);
    q([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]);
  }
  /** Copia os triangulos de uma geometria pronta (esfera, cone...) dentro de uma caixa de escala/posicao. */
  geometria(g: BufferGeometry, p: number, esc: V3, pos: V3, deforma?: (x: number, y: number, z: number) => number): void {
    const gg = g.index ? g.toNonIndexed() : g;
    const a = gg.getAttribute('position');
    for (let i = 0; i < a.count; i++) {
      let x = a.getX(i), y = a.getY(i), z = a.getZ(i);
      if (deforma) { const k = deforma(x, y, z); x *= k; y *= k; z *= k; }
      this.pos.push(x * esc[0] + pos[0], y * esc[1] + pos[1], z * esc[2] + pos[2]);
      this.parte.push(p);
    }
  }
  /** Caixa d'agua: o corpo azul e a tampa um pouco mais larga, com o pe em y0 (tudo no espaco da copia). */
  tanque(cx: number, y0: number, cz: number, rx: number, rz: number, h: number): void {
    this.geometria(CILINDRO, PARTE.caixa, [rx, h, rz], [cx, y0 + h / 2, cz]);
    this.geometria(CILINDRO, PARTE.caixa, [rx * 1.08, h * 0.12, rz * 1.08], [cx, y0 + h * 1.04, cz]);
  }
  pronta(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.pos, 3));
    g.setAttribute('aPart', new Float32BufferAttribute(this.parte, 1));
    return g;
  }
}

/** Parede e tres telhados. Largura e fundo de -0,5 a 0,5; a parede vai de 0 a 1 (a copia escala a altura). */
export function casaDuasAguas(): BufferGeometry {
  const m = new Malha();
  m.caixa(-0.5, 0, -0.5, 0.5, 1, 0.5, PARTE.parede);
  const R = 1.5, oz = 0.58, ox = 0.55;
  m.quad([-ox, 1, -oz], [ox, 1, -oz], [ox, R, 0], [-ox, R, 0], PARTE.telhado);
  m.quad([-ox, 1, oz], [ox, 1, oz], [ox, R, 0], [-ox, R, 0], PARTE.telhado);
  m.tri([-0.5, 1, -0.5], [-0.5, 1, 0.5], [-0.5, R, 0], PARTE.parede);   // as empenas
  m.tri([0.5, 1, -0.5], [0.5, 1, 0.5], [0.5, R, 0], PARTE.parede);
  m.caixa(0.22, 1.1, -0.2, 0.31, 1.62, -0.1, PARTE.detalhe);             // chamine
  return m.pronta();
}
export function casaQuatroAguas(): BufferGeometry {
  const m = new Malha();
  m.caixa(-0.5, 0, -0.5, 0.5, 1, 0.5, PARTE.parede);
  const R = 1.42, o = 0.58;
  m.quad([-o, 1, -o], [o, 1, -o], [0.22, R, 0], [-0.22, R, 0], PARTE.telhado);
  m.quad([-o, 1, o], [o, 1, o], [0.22, R, 0], [-0.22, R, 0], PARTE.telhado);
  m.tri([-o, 1, -o], [-o, 1, o], [-0.22, R, 0], PARTE.telhado);
  m.tri([o, 1, -o], [o, 1, o], [0.22, R, 0], PARTE.telhado);
  m.tanque(-0.30, 1.08, 0.25, 0.085, 0.085, 0.2);                         // caixa d'agua no fundo, saindo do telhado
  return m.pronta();
}
/** Sobrado de laje: caixa alta, platibanda e caixa d'agua. Usada com altura de uns 6 m. */
export function sobrado(): BufferGeometry {
  const m = new Malha();
  m.caixa(-0.5, 0, -0.5, 0.5, 1, 0.5, PARTE.parede);
  m.caixa(-0.53, 1, -0.53, 0.53, 1.03, 0.53, PARTE.telhado);              // laje que passa da parede
  m.caixa(-0.5, 1.03, -0.5, 0.5, 1.07, -0.46, PARTE.detalhe);             // platibanda
  m.caixa(-0.5, 1.03, 0.46, 0.5, 1.07, 0.5, PARTE.detalhe);
  m.caixa(-0.5, 1.03, -0.5, -0.46, 1.07, 0.5, PARTE.detalhe);
  m.caixa(0.5 - 0.04, 1.03, -0.5, 0.5, 1.07, 0.5, PARTE.detalhe);
  m.tanque(0.2, 1.03, 0.19, 0.09, 0.09, 0.16);                             // a caixa d'agua azul na laje
  return m.pronta();
}

/** Casa moderna de laje: caixa, laje fina com beiral, volume mais alto de um lado e platibanda. */
export function casaModerna(): BufferGeometry {
  const m = new Malha();
  m.caixa(-0.5, 0, -0.5, 0.5, 1, 0.5, PARTE.parede);
  m.caixa(-0.56, 1, -0.58, 0.56, 1.05, 0.5, PARTE.telhado);
  m.caixa(0.0, 1.05, -0.3, 0.5, 1.5, 0.5, PARTE.parede);                    // volume de cima
  m.caixa(-0.04, 1.5, -0.34, 0.54, 1.55, 0.54, PARTE.telhado);
  m.tanque(-0.29, 1.05, 0.38, 0.09, 0.07, 0.15);                           // caixa d'agua azul
  return m.pronta();
}
/** Casa de duas aguas com varanda na frente (-z) e garagem coberta ao lado (pilares e laje). */
export function casaVaranda(): BufferGeometry {
  const m = new Malha();
  const xs = 0.12;
  m.caixa(-0.5, 0, -0.5, xs, 1, 0.5, PARTE.parede);
  const R = 1.48, oz = 0.58;
  m.quad([-0.55, 1, -oz], [xs + 0.04, 1, -oz], [xs + 0.04, R, 0], [-0.55, R, 0], PARTE.telhado);
  m.quad([-0.55, 1, oz], [xs + 0.04, 1, oz], [xs + 0.04, R, 0], [-0.55, R, 0], PARTE.telhado);
  m.tri([-0.5, 1, -0.5], [-0.5, 1, 0.5], [-0.5, R, 0], PARTE.parede);
  m.tri([xs, 1, -0.5], [xs, 1, 0.5], [xs, R, 0], PARTE.parede);
  // garagem coberta: laje e dois pilares na frente
  m.caixa(xs, 0.74, -0.5, 0.5, 0.79, 0.35, PARTE.telhado);
  m.caixa(0.46, 0, -0.5, 0.5, 0.74, -0.46, PARTE.detalhe);
  m.caixa(xs, 0, 0.3, 0.5, 0.74, 0.35, PARTE.parede);
  // varanda: laje curta e pilares
  m.caixa(-0.46, 0.76, -0.66, -0.04, 0.8, -0.5, PARTE.telhado);
  m.caixa(-0.46, 0, -0.66, -0.43, 0.76, -0.63, PARTE.detalhe);
  m.caixa(-0.07, 0, -0.66, -0.04, 0.76, -0.63, PARTE.detalhe);
  return m.pronta();
}
/** Comercio de esquina: caixa com platibanda, toldo inclinado na frente e faixa de letreiro (parte "luz"). */
export function loja(): BufferGeometry {
  const m = new Malha();
  m.caixa(-0.5, 0, -0.5, 0.5, 1, 0.5, PARTE.parede);
  m.caixa(-0.52, 1, -0.52, 0.52, 1.07, 0.52, PARTE.detalhe);
  m.quad([-0.5, 0.64, -0.5], [0.5, 0.64, -0.5], [0.5, 0.52, -0.72], [-0.5, 0.52, -0.72], PARTE.farolFrente);   // toldo
  m.caixa(-0.4, 0.74, -0.52, 0.4, 0.92, -0.5, PARTE.luz);                                                    // letreiro
  return m.pronta();
}
/** Duas aguas com cumeeira na altura dada e as empenas (de x0 a x1, fundo de z0 a z1, parede ate y = 1). */
function duasAguas(m: Malha, x0: number, x1: number, z0: number, z1: number, y: number, R: number): void {
  const zm = (z0 + z1) / 2, oz = 0.08;
  m.quad([x0 - 0.05, y, z0 - oz], [x1 + 0.05, y, z0 - oz], [x1 + 0.05, R, zm], [x0 - 0.05, R, zm], PARTE.telhado);
  m.quad([x0 - 0.05, y, z1 + oz], [x1 + 0.05, y, z1 + oz], [x1 + 0.05, R, zm], [x0 - 0.05, R, zm], PARTE.telhado);
  m.tri([x0, y, z0], [x0, y, z1], [x0, R, zm], PARTE.parede);
  m.tri([x1, y, z0], [x1, y, z1], [x1, R, zm], PARTE.parede);
}
/** Sobrado de telhado: dois andares (a copia usa ~5,8 m), duas aguas e uma sacada na frente. */
export function sobradoTelhado(): BufferGeometry {
  const m = new Malha();
  m.caixa(-0.5, 0, -0.5, 0.5, 1, 0.5, PARTE.parede);
  duasAguas(m, -0.5, 0.5, -0.5, 0.5, 1, 1.25);
  m.caixa(-0.42, 0.5, -0.62, 0.02, 0.53, -0.5, PARTE.detalhe);           // laje da sacada
  m.caixa(-0.42, 0.53, -0.63, 0.02, 0.62, -0.61, PARTE.detalhe);         // guarda-corpo
  return m.pronta();
}
/** Casa em L: corpo na frente e uma ala que vai para o fundo de um lado, cada um com o seu telhado. */
export function casaL(): BufferGeometry {
  const m = new Malha();
  m.caixa(-0.5, 0, -0.5, 0.5, 1, 0.0, PARTE.parede);
  duasAguas(m, -0.5, 0.5, -0.5, 0.0, 1, 1.32);
  m.caixa(0.05, 0, 0.0, 0.5, 1, 0.5, PARTE.parede);
  // a ala do fundo: cumeeira no sentido do fundo (z)
  const R = 1.3;
  m.quad([0.0, 1, -0.02], [0.0, 1, 0.55], [0.275, R, 0.55], [0.275, R, -0.02], PARTE.telhado);
  m.quad([0.55, 1, -0.02], [0.55, 1, 0.55], [0.275, R, 0.55], [0.275, R, -0.02], PARTE.telhado);
  m.tri([0.05, 1, 0.5], [0.5, 1, 0.5], [0.275, R, 0.5], PARTE.parede);
  return m.pronta();
}
/** Geminadas: duas casas iguais encostadas, com um muro de divisa no telhado e alturas um pouco diferentes. */
export function geminadas(): BufferGeometry {
  const m = new Malha();
  m.caixa(-0.5, 0, -0.5, 0.0, 1, 0.5, PARTE.parede);
  m.caixa(0.0, 0, -0.5, 0.5, 1.08, 0.5, PARTE.parede);
  duasAguas(m, -0.5, 0.0, -0.5, 0.5, 1, 1.42);
  duasAguas(m, 0.0, 0.5, -0.5, 0.5, 1.08, 1.5);
  m.caixa(-0.02, 1, -0.52, 0.02, 1.52, 0.52, PARTE.detalhe);             // a divisa
  return m.pronta();
}
/** Casa com edicula: a casa na frente e um puxadinho baixo de laje no fundo do lote. */
export function casaEdicula(): BufferGeometry {
  const m = new Malha();
  m.caixa(-0.5, 0, -0.5, 0.5, 1, 0.15, PARTE.parede);
  duasAguas(m, -0.5, 0.5, -0.5, 0.15, 1, 1.38);
  m.caixa(-0.45, 0, 0.45, 0.1, 0.8, 0.9, PARTE.parede);                   // a edicula
  m.caixa(-0.48, 0.8, 0.42, 0.13, 0.85, 0.93, PARTE.telhado);
  m.tanque(0.04, 0.85, 0.6, 0.05, 0.05, 0.16);                             // caixa d'agua azul na laje da edicula
  return m.pronta();
}
/** Comercio com moradia em cima: a loja embaixo (mesmo toldo e letreiro) e um andar de laje por cima, mais estreito. */
export function lojaSobrado(): BufferGeometry {
  const m = new Malha();
  m.caixa(-0.5, 0, -0.5, 0.5, 0.55, 0.5, PARTE.parede);
  m.caixa(-0.5, 0.55, -0.4, 0.42, 1, 0.5, PARTE.parede);
  m.caixa(-0.52, 1, -0.42, 0.44, 1.04, 0.52, PARTE.detalhe);
  m.quad([-0.5, 0.36, -0.5], [0.5, 0.36, -0.5], [0.5, 0.29, -0.66], [-0.5, 0.29, -0.66], PARTE.farolFrente);
  m.caixa(-0.4, 0.41, -0.52, 0.4, 0.52, -0.5, PARTE.luz);
  m.tanque(-0.21, 1.04, 0.2, 0.09, 0.09, 0.14);                            // caixa d'agua azul
  return m.pronta();
}
/** Casa de laje (de longe): caixa e laje que passa da parede, sem telhado; a caixa d'agua azul e um cubo (de longe
 *  nao se ve a diferenca, e o cilindro custaria 3 vezes mais triangulos em dezenas de milhares de casas). */
export function casaLaje(): BufferGeometry {
  const m = new Malha();
  m.caixa(-0.5, 0, -0.5, 0.5, 1, 0.5, PARTE.parede);
  m.caixa(-0.54, 1, -0.54, 0.54, 1.05, 0.54, PARTE.telhado);
  m.caixa(0.15, 1.05, 0.1, 0.33, 1.2, 0.28, PARTE.caixa);
  return m.pronta();
}

/** Casa de longe (alem do miolo detalhado): so a caixa e o telhado de duas aguas, sem chamine nem fundo. De 1 km
 *  para la uma casa mede poucos pixels; o que importa e a silhueta e a janela acesa (2026-11-18, "preenche o resto"). */
export function casaLonge(): BufferGeometry {
  const m = new Malha();
  const q = (a: V3, b: V3, c: V3, d: V3, p: number): void => m.quad(a, b, c, d, p);
  q([-0.5, 0, -0.5], [0.5, 0, -0.5], [0.5, 1, -0.5], [-0.5, 1, -0.5], PARTE.parede);
  q([-0.5, 0, 0.5], [0.5, 0, 0.5], [0.5, 1, 0.5], [-0.5, 1, 0.5], PARTE.parede);
  q([-0.5, 0, -0.5], [-0.5, 0, 0.5], [-0.5, 1, 0.5], [-0.5, 1, -0.5], PARTE.parede);
  q([0.5, 0, -0.5], [0.5, 0, 0.5], [0.5, 1, 0.5], [0.5, 1, -0.5], PARTE.parede);
  const R = 1.45;
  q([-0.55, 1, -0.56], [0.55, 1, -0.56], [0.55, R, 0], [-0.55, R, 0], PARTE.telhado);
  q([-0.55, 1, 0.56], [0.55, 1, 0.56], [0.55, R, 0], [-0.55, R, 0], PARTE.telhado);
  m.tri([-0.5, 1, -0.5], [-0.5, 1, 0.5], [-0.5, R, 0], PARTE.parede);
  m.tri([0.5, 1, -0.5], [0.5, 1, 0.5], [0.5, R, 0], PARTE.parede);
  return m.pronta();
}
/** Predio: caixa alta de laje, com a casa de maquinas e a caixa d'agua no topo. A copia escala a altura (andares). */
export function predio(): BufferGeometry {
  const m = new Malha();
  m.caixa(-0.5, 0, -0.5, 0.5, 1, 0.5, PARTE.parede);
  m.caixa(-0.52, 1, -0.52, 0.52, 1.008, 0.52, PARTE.telhado);
  m.caixa(-0.18, 1.008, -0.1, 0.12, 1.05, 0.22, PARTE.detalhe);             // casa de maquinas
  m.caixa(0.2, 1.008, 0.12, 0.36, 1.04, 0.3, PARTE.detalhe);               // caixa d'agua (de concreto, no predio)
  // a luz vermelha de aviso no alto (so acende nos de 4 andares ou mais: F_LONGE): no mastro e num canto da laje
  m.caixa(-0.035, 1.05, 0.04, -0.025, 1.1, 0.05, PARTE.detalhe);           // mastro
  m.caixa(-0.042, 1.1, 0.033, -0.018, 1.112, 0.057, PARTE.luz);
  m.caixa(0.47, 1.008, -0.5, 0.5, 1.02, -0.47, PARTE.luz);
  return m.pronta();
}
/** Galpao: caixa baixa e larga de telhado em arco raso (duas aguas quase planas). */
export function galpao(): BufferGeometry {
  const m = new Malha();
  m.caixa(-0.5, 0, -0.5, 0.5, 1, 0.5, PARTE.parede);
  m.quad([-0.52, 1, -0.53], [0.52, 1, -0.53], [0.52, 1.18, 0], [-0.52, 1.18, 0], PARTE.telhado);
  m.quad([-0.52, 1, 0.53], [0.52, 1, 0.53], [0.52, 1.18, 0], [-0.52, 1.18, 0], PARTE.telhado);
  return m.pronta();
}

/** Trecho de muro baixo de frente de lote (caixa de 1 m de lado, a copia escala). */
export function muro(): BufferGeometry {
  const m = new Malha();
  m.caixa(-0.5, 0, -0.5, 0.5, 1, 0.5, PARTE.parede);
  m.caixa(-0.53, 1, -0.6, 0.53, 1.06, 0.6, PARTE.detalhe);                  // capa
  return m.pronta();
}

/** Ruido deterministico por ponto (para a copa nao ser uma bola lisa). */
function ruidoPonto(x: number, y: number, z: number): number {
  const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
  return s - Math.floor(s);
}

/** Arvore de folha larga: tronco e cinco massas de copa tortas, deformadas, de alturas diferentes. Altura total ~ 1. */
export function arvoreLarga(): BufferGeometry {
  const m = new Malha();
  m.geometria(new CylinderGeometry(0.035, 0.06, 0.55, 6, 1, true).translate(0, 0.275, 0), PARTE.parede, [1, 1, 1], [0, 0, 0]);
  const copas: [number, number, number, number, number][] = [
    [0, 0.62, 0, 0.30, 0.9], [0.17, 0.5, 0.06, 0.22, 0.8], [-0.17, 0.53, -0.1, 0.23, 0.8],
    [0.04, 0.82, -0.04, 0.2, 0.9], [-0.06, 0.45, 0.17, 0.19, 0.8],
  ];
  // 80 faces por massa de copa (era 320: ~1600 triangulos por arvore, mais de 2 milhoes na cidade, e era o que mais
  // pesava no quadro; da altura da camera, 46 m para cima, a copa deformada fica igual. 2026-11-18)
  const ico = new IcosahedronGeometry(1, 1);
  for (const [x, y, z, r, ey] of copas) {
    m.geometria(ico, PARTE.telhado, [r, r * ey, r], [x, y, z], (px, py, pz) => 0.78 + 0.4 * ruidoPonto(px + x * 9, py + y * 9, pz + z * 9));
  }
  return m.pronta();
}
/** Arvore de ponta (cipreste): tronco curto e tres cones empilhados. */
export function arvoreCone(): BufferGeometry {
  const m = new Malha();
  m.geometria(new CylinderGeometry(0.035, 0.05, 0.25, 6, 1, true).translate(0, 0.125, 0), PARTE.parede, [1, 1, 1], [0, 0, 0]);
  const cone = new ConeGeometry(1, 1, 9, 1, true).translate(0, 0.5, 0);
  m.geometria(cone, PARTE.telhado, [0.27, 0.42, 0.27], [0, 0.2, 0], (x, y, z) => 0.85 + 0.3 * ruidoPonto(x * 5, y * 5, z * 5));
  m.geometria(cone, PARTE.telhado, [0.21, 0.4, 0.21], [0, 0.5, 0], (x, y, z) => 0.85 + 0.3 * ruidoPonto(x * 5 + 1, y * 5, z * 5));
  m.geometria(cone, PARTE.telhado, [0.14, 0.34, 0.14], [0, 0.78, 0], (x, y, z) => 0.85 + 0.3 * ruidoPonto(x * 5 + 2, y * 5, z * 5));
  return m.pronta();
}

/** O poste: fuste que afina, braco curvo para a rua (-z) e a cabeca da lampada (parte "luz"). Altura 8,4 m. */
export function poste(): BufferGeometry {
  const m = new Malha();
  m.geometria(new CylinderGeometry(0.07, 0.13, 8.4, 8, 1, true).translate(0, 4.2, 0), PARTE.parede, [1, 1, 1], [0, 0, 0]);
  m.caixa(-0.05, 8.25, -1.7, 0.05, 8.35, 0.0, PARTE.parede);               // braco
  m.caixa(-0.05, 8.0, -0.06, 0.05, 8.4, 0.06, PARTE.parede);               // pescoco curvo
  m.caixa(-0.2, 8.18, -2.15, 0.2, 8.3, -1.35, PARTE.luz);                  // cabeca: a lampada
  m.caixa(-0.24, 8.3, -2.2, 0.24, 8.36, -1.3, PARTE.parede);               // capuz
  return m.pronta();
}

/** O carro, olhando para +x: carroceria, cabine de vidro, quatro rodas, farois (frente) e lanternas (tras). */
export function carro(): BufferGeometry {
  const m = new Malha();
  m.caixa(-2.2, 0.28, -0.9, 2.2, 0.85, 0.9, PARTE.parede);
  const q = (a: V3, b: V3, c: V3, d: V3, p: number): void => m.quad(a, b, c, d, p);
  // cabine: tronco de piramide (topo mais estreito)
  q([-1.2, 0.85, -0.82], [1.0, 0.85, -0.82], [0.55, 1.4, -0.68], [-0.95, 1.4, -0.68], PARTE.detalhe);
  q([-1.2, 0.85, 0.82], [1.0, 0.85, 0.82], [0.55, 1.4, 0.68], [-0.95, 1.4, 0.68], PARTE.detalhe);
  q([1.0, 0.85, -0.82], [1.0, 0.85, 0.82], [0.55, 1.4, 0.68], [0.55, 1.4, -0.68], PARTE.detalhe);
  q([-1.2, 0.85, -0.82], [-1.2, 0.85, 0.82], [-0.95, 1.4, 0.68], [-0.95, 1.4, -0.68], PARTE.detalhe);
  q([-0.95, 1.4, -0.68], [0.55, 1.4, -0.68], [0.55, 1.4, 0.68], [-0.95, 1.4, 0.68], PARTE.parede);
  for (const [x, z] of [[-1.35, -0.88], [1.35, -0.88], [-1.35, 0.88], [1.35, 0.88]]) m.caixa(x - 0.34, 0, z - 0.1, x + 0.34, 0.55, z + 0.1, PARTE.roda);
  for (const z of [-0.6, 0.6]) {
    q([2.2, 0.5, z - 0.22], [2.2, 0.5, z + 0.22], [2.2, 0.68, z + 0.22], [2.2, 0.68, z - 0.22], PARTE.farolFrente);
    q([-2.2, 0.5, z - 0.22], [-2.2, 0.5, z + 0.22], [-2.2, 0.68, z + 0.22], [-2.2, 0.68, z - 0.22], PARTE.farolTras);
  }
  return m.pronta();
}

/** O cone de luz no ar: aberto, com a ponta na lampada (y = 8,2) e a base no chao. */
export function cone(): BufferGeometry {
  return new ConeGeometry(5.4, 8.2, 18, 1, true).translate(0, 4.1, 0);
}
/** O quadrado liso da sombra (o shader faz a borda macia). */
export function quadrado(): BufferGeometry {
  return new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
}

// ---------------------------------------------------------------------------------------------------------------
// shaders

export const COMUM_V = /* glsl */ `
${CIDADE}
attribute float aPart; attribute vec3 aCor; attribute vec4 aVar; attribute vec2 aIj;
varying vec3 vW; varying vec3 vL; varying float vPart; varying vec3 vCor; varying vec4 vVar; varying float vM; varying vec3 vC; varying vec2 vIj;
`;

/** A copia sobe do azulejo: a escala em y acompanha a onda (o poste cresce da faisca; a casa, do chao). */
export const V_INSTANCIA = /* glsl */ `
${COMUM_V}
void main(){
  vL = position; vPart = aPart; vCor = aCor; vVar = aVar; vIj = aIj;
  vec4 w = instanceMatrix*vec4(position, 1.);
  vec3 base = instanceMatrix[3].xyz; vC = base;
  float m = onda(base.xz); vM = m;
  float g = smoothstep(.55, .95, m);
  w.y *= g;
  vW = w.xyz;
  if(g < .004){ gl_Position = vec4(2., 2., 2., 1.); return; }   // ainda e site: nada de casa em cima do azulejo
  gl_Position = projectionMatrix*viewMatrix*vec4(w.xyz, 1.);
}`;

// luz dos postes x .7 nas paredes: estourava (Guilherme, 2026-11-24: "reduz a luz")
export const LUZ_AQUI = /* glsl */ `
  vec3 N = normalize(cross(dFdx(vW), dFdy(vW)));
  float zr = mod(vC.z + uCel.y, 2.*uCel.y) - uCel.y; float sr = zr > 0. ? 1. : -1.;   // de que lado da rua esta
  vec3 L = luzPostes(vW.xz - vec2(0., sr*1.5))*.7 + luzCarros(vW.xz) + luzCampo(vW.xz)*.5;
  vec3 Lp = normalize(vec3(0., .55, -sr));
  float dl = max(0., dot(N, Lp));
  float topo = max(0., N.y);
  vec3 lua = vec3(.30,.42,.75);
  vec3 amb = uAmb*1.4 + lua*(.010 + .016*topo);
`;

const PALETA_PAREDE_TELHA = /* glsl */ `
vec3 corTelha(float k){
  return k < .22 ? vec3(.34,.18,.12) : k < .34 ? vec3(.46,.22,.11) : k < .44 ? vec3(.38,.22,.14) : k < .54 ? vec3(.28,.14,.10)
    : k < .64 ? vec3(.24,.24,.27) : k < .74 ? vec3(.36,.36,.36) : k < .84 ? vec3(.30,.28,.26) : k < .92 ? vec3(.15,.19,.24) : vec3(.20,.24,.20);
}
`;

/** Detalhe de casa de verdade (2026-11-25, Guilherme: as casas "parecendo video de IA generico", blocos de
 *  brinquedo): telha capa-canal em fileiras, com mofo e marca de chuva; parede de reboco manchado, com o escorrido de
 *  chuva descendo do beiral e o rodape sujo; a caixa d'agua azul. Tudo vira a media quando fica menor que o pixel. */
const GLSL_DETALHE = /* glsl */ `
vec3 telhaReal(vec3 alb, vec3 w, float px){
  float canal = abs(fract((w.x + w.z)*2.3) - .5)*2.;                   // capa e canal, a cada ~0,22 m
  float fileira = fract(w.y*5.5 + floor((w.x + w.z)*2.3)*.5);          // fileiras desencontradas, subindo
  float relevo = (.76 + .34*smoothstep(.15, .85, canal))*(.80 + .20*smoothstep(0., .3, fileira));
  relevo = mix(relevo, .88, smoothstep(.05, .22, px));
  float mofo = smoothstep(.45, .82, vn(w.xz*.9 + w.y*.4));
  float chuva = vn(vec2((w.x + w.z)*.8, w.y*6.));
  vec3 a = alb*relevo*(.82 + .36*chuva);
  return mix(a, a*vec3(.50,.58,.42), mofo*.55);
}
vec3 paredeReal(vec3 alb, vec3 w, float yLocal, float sujeira, float px){
  float fino = 1. - smoothstep(.15, .6, px);
  float reboco = mix(1., .84 + .32*vn(w.xy*1.7 + w.z*2.3), fino);
  float escorre = vn(vec2((w.x + w.z)*1.9, w.y*.35));                     // listras verticais de chuva
  float beiral = smoothstep(.55, 1., yLocal);                              // o escorrido nasce no beiral
  float sujo = 1. - sujeira*(.38*beiral*smoothstep(.35, .75, escorre) + .16*smoothstep(.55, .9, escorre));
  float rodape = .58 + .42*smoothstep(0., 1.1, w.y);
  return alb*reboco*mix(.9, sujo, fino)*rodape;
}
vec3 caixaDagua(vec3 N, vec3 amb, vec3 L, float dl){
  vec3 azul = vec3(.05,.15,.38)*(N.y > .6 ? 1.3 : 1.);
  return azul*(amb*1.8 + L*(.25 + 1.1*dl));
}
`;

export const F_CASA = /* glsl */ `
#ifndef JU0
#define JU0 -.30
#define JU1 -.02
#define PU .28
#endif
${CIDADE}
${PALETA_PAREDE_TELHA}
${GLSL_DETALHE}
varying vec3 vW; varying vec3 vL; varying float vPart; varying vec3 vCor; varying vec4 vVar; varying float vM; varying vec3 vC; varying vec2 vIj;
float janela(vec2 d, vec2 hs, float soft){ vec2 e = abs(d) - hs; return clamp(.5 - max(e.x, e.y)/soft, 0., 1.); }
void main(){
  ${LUZ_AQUI}
  float frente = max(0., -sr*N.z);
  float W = vVar.w;                    // largura da casa (m)
  vec3 cor; vec3 em = vec3(0.);
  float px = length(fwidth(vW));                                       // metros por pixel aqui
  if(vPart > 6.5){
    cor = caixaDagua(N, amb, L, dl);
  } else if(vPart > 1.5){
    cor = vec3(.20,.21,.23)*(.8+.4*vn(vW.xz*3.))*(amb + L*(.12 + .9*dl));
  } else if(vPart > .5){
    vec3 t0 = corTelha(vVar.z);
    vec3 alb = t0*(.85 + .3*vn(vW.xz*.31 + vVar.x*9.));
    // barro: capa-canal; cinza (fibrocimento, laje): ondulado fino e manchas
    alb = t0.r > t0.b + .05 ? telhaReal(alb, vW, px) : alb*(.82 + .26*mix(vn(vW.xz*vec2(.6, 4.)), .5, smoothstep(.1, .4, px)));
    cor = alb*(amb*1.2 + L*(.22 + 1.7*dl)) + lua*.035*topo*alb;
  } else {
    vec3 alb = vCor*(.92 + .16*vn(vW.xz*.4 + vVar.x*5.));
    alb = paredeReal(alb, vW, vL.y, .6 + .8*vVar.x, px);
    float u = (vW.x - vC.x)*vVar.y;                                   // a porta fica sempre no lado +u
    float y = vW.y;
    float k = .06;
    if(frente > .5 && N.y < .3){
      // porta
      float porta = janela(vec2(u - PU*W, y - 1.05), vec2(.5, 1.05), k);
      alb = mix(alb, vec3(.07,.045,.03), porta);
      // luz da varanda sobre a porta
      float lamp = exp(-(pow(u - PU*W - .45, 2.) + pow(y - 2.25, 2.))*60.);
      em += vec3(1.,.72,.42)*2.2*lamp;
      // janelas
      for(int i=0;i<2;i++){
        float cu = i == 0 ? JU0*W : JU1*W;
        float j = janela(vec2(u - cu, y - 1.55), vec2(.62, .5), k);
        // a moldura e o peitoril: um contorno claro em volta do vidro (some quando fica menor que o pixel)
        float moldura = (janela(vec2(u - cu, y - 1.55), vec2(.70, .58), k) - j)*(1. - smoothstep(.06, .2, px));
        alb = mix(alb, vec3(.34,.33,.31), moldura*.85);
        float h = h21(vec2(vVar.x*91. + float(i)*7.3, 3.7));
        vec3 vid = vec3(.018,.022,.032);
        if(h > .45){
          vec3 q = h > .88 ? vec3(.45,.62,1.)*(.8 + .25*sin(uTempo*6. + h*40.)) : vec3(1.,.70,.40)*(.6 + .9*h);   // TV azul ou luz quente
          vid = q*1.0;
        }
        em += vid*j*uCidade;
      }
#ifdef ALTO
      for(int i=0;i<2;i++){
        float cu = i == 0 ? -.26*W : .10*W;
        float j = janela(vec2(u - cu, y - 4.3), vec2(.6, .5), k);
        float h = h21(vec2(vVar.x*61. + float(i)*3.1, 9.1));
        em += (h > .5 ? vec3(1.,.74,.46)*(.5 + .8*h) : vec3(.02,.025,.035))*j;
      }
#endif
    }
    float f = frente > .5 ? 1. : (abs(N.x) > .5 ? .3 : .08);
    cor = alb*(amb + L*(.05 + 1.35*dl)*f) + em;
  }
  gl_FragColor = vec4(nevoa(cor, vW, vM), 1.);
${FIM}
}`;

export const F_LOJA = /* glsl */ `
${CIDADE}
${GLSL_DETALHE}
varying vec3 vW; varying vec3 vL; varying float vPart; varying vec3 vCor; varying vec4 vVar; varying float vM; varying vec3 vC; varying vec2 vIj;
void main(){
  ${LUZ_AQUI}
  float frente = max(0., -sr*N.z);
  vec3 cor; vec3 em = vec3(0.);
  if(vPart > 6.5){ cor = caixaDagua(N, amb, L, dl); }                                                     // caixa d'agua
  else if(vPart > 5.5){ cor = vCor*.9*(amb + L*(.4 + 1.2*dl)) + vCor*.35*smoothstep(.5,.9,vM); }              // toldo
  else if(vPart > 2.5){ cor = vCor*2.4*smoothstep(.5,.9,vM)*uCidade; }                    // letreiro aceso
  else if(vPart > 1.5){ cor = vec3(.12)*(amb + L*.5); }
  else if(vPart > .5){ cor = vec3(.05,.052,.058)*(1.+L*.6); }
  else {
    vec3 alb = paredeReal(vCor*(.9 + .2*vn(vW.xz*.4 + vVar.x*5.)), vW, vL.y, .5 + .7*vVar.x, length(fwidth(vW)));
    float u = vW.x - vC.x; float y = vW.y;
    if(frente > .5 && N.y < .3){
      vec2 e = abs(vec2(u, y - 1.35)) - vec2(vVar.w*.42, .75);
      float vitrine = clamp(.5 - max(e.x, e.y)/.06, 0., 1.);
      em += vec3(1.,.86,.62)*(.75 + .25*sin(uTempo*9. + vVar.x*30.))*vitrine*uCidade;
      float por = clamp(.5 - max(abs(u - vVar.w*.40) - .5, abs(y - 1.0) - 1.0)/.06, 0., 1.); alb = mix(alb, vec3(.04), por);
    }
    cor = alb*(amb + L*(.05 + 1.2*dl)) + em;
  }
  gl_FragColor = vec4(nevoa(cor, vW, vM), 1.);
${FIM}
}`;

/** As construcoes de longe (casa simples, predio, galpao): a mesma paleta e a mesma luz de poste das casas de perto,
 *  numa conta curta (sem o laco dos nove postes vizinhos: de longe a luz da quadra basta). vVar = (sorteio, tipo,
 *  andares, largura); tipo 0 = casa, 1 = predio, 2 = galpao. */
export const F_LONGE = /* glsl */ `
${CIDADE}
${PALETA_PAREDE_TELHA}
${GLSL_DETALHE}
varying vec3 vW; varying vec3 vL; varying float vPart; varying vec3 vCor; varying vec4 vVar; varying float vM; varying vec3 vC; varying vec2 vIj;
void main(){
  vec3 N = normalize(cross(dFdx(vW), dFdy(vW)));
  float zr = mod(vC.z + uCel.y, 2.*uCel.y) - uCel.y; float sr = zr > 0. ? 1. : -1.;
  vec2 ij = floor(vC.xz/uCel);
  float on = mix(aceso(ij, vM), acesoLiso(vC.xz, vM), .5);
  vec3 L = vec3(1.,.66,.36)*1.2*on;
  float dl = max(0., dot(N, normalize(vec3(0., .55, -sr))));
  float topo = max(0., N.y);
  vec3 lua = vec3(.30,.42,.75);
  vec3 amb = uAmb*1.4 + lua*(.010 + .016*topo);
  float tipo = vVar.y;
  // menor que uns 5 pixels, a casa nao tem como mostrar janela nem textura: o detalhe vira chiado que pisca quando a
  // camera anda. Ai ela vira a media do que seria (2026-11-24): 'nitida' vai a 0 abaixo de ~2,5 px de largura.
  float pxCasa = vVar.w/max(length(fwidth(vW)), 1e-3);
  float nitida = smoothstep(2.5, 7., pxCasa);
  vec3 cor; vec3 em = vec3(0.);
  float px = length(fwidth(vW));
  if(vPart > 6.5){
    cor = caixaDagua(N, amb, L, dl);
  } else if(vPart > 2.5 && vPart < 3.5){
    // a luz vermelha de aviso no alto dos predios de 4 andares ou mais: pisca devagar, cada predio no seu tempo
    // (2026-11-25, Guilherme: "luz vermelha piscando no alto dos predios")
    float alto = step(3.5, vVar.z)*step(.5, tipo)*step(tipo, 1.5);
    float fase = fract(uTempo*.7 + vVar.x*7.);
    float pisca = smoothstep(0., .06, fase)*(1. - smoothstep(.40, .48, fase));
    cor = mix(vec3(.05,.02,.02)*(amb + L*.3), vec3(5.,.18,.08)*pisca*uCidade, alto);
  } else if(vPart > 1.5){
    cor = vec3(.18,.19,.21)*(amb + L*.3);
  } else if(vPart > .5){
    vec3 t0 = tipo > 1.5 ? vec3(.24,.25,.27) : (tipo > .5 ? vec3(.20,.20,.22) : corTelha(vVar.x));
    vec3 alb = t0*mix(1., .85 + .3*vn(vW.xz*.31 + vVar.x*9.), nitida);
    if(tipo < .5 && t0.r > t0.b + .05) alb = mix(alb, telhaReal(alb, vW, px), nitida);
    else alb *= mix(1., .8 + .4*vn(vW.xz*vec2(.7,4.)), nitida);
    cor = alb*(amb*1.2 + L*(.12 + 1.0*dl))*.85 + lua*.035*topo*alb;   // um pouco mais escuro que o miolo: de longe o telhado nao pega o poste de frente
  } else {
    vec3 alb = paredeReal(vCor*(.9 + .2*vn(vW.xz*.4 + vVar.x*5.)), vW, vL.y, .5 + .8*vVar.x, px);
    float frente = max(0., -sr*N.z);
    float f = frente > .5 ? 1. : (abs(N.x) > .5 ? .35 : .1);
    if(tipo > .5 && tipo < 1.5 && N.y < .3){
      // predio: janelas em grade (andar de 3 m, vao de 2,6 m), acesas por sorteio; a de baixo e a portaria
      float u = (abs(N.x) > .5 ? vW.z : vW.x) + vVar.x*40.;
      vec2 cel = vec2(floor(u/2.6), floor(vW.y/3.));
      vec2 fr = vec2(fract(u/2.6), fract(vW.y/3.));
      float vidro = step(.18, fr.x)*step(fr.x, .82)*step(.3, fr.y)*step(fr.y, .78)*step(1., cel.y);
      float h = h21(cel + vVar.x*91.);
      vec3 q = h > .93 ? vec3(.45,.62,1.)*.8 : vec3(1.,.72,.44)*(.5 + .7*h21(cel + 3.1));
      em += mix(mix(vec3(.012,.015,.022), q, step(.58, h))*vidro, vec3(.16,.12,.08), 1. - nitida)*uCidade;
      alb *= .8;
    } else if(tipo < .5 && frente > .5 && N.y < .3){
      // casa: uma ou duas janelas acesas na frente
      float u = (vW.x - vC.x)/max(vVar.w, 1.);
      float jan = (1. - smoothstep(.12, .16, abs(u + .22)))*(1. - smoothstep(.5, .7, abs(vW.y - 1.5)));
      em += mix(vec3(1.,.70,.40)*(.5 + .8*vVar.x)*jan*step(.4, vVar.x), vec3(.06,.042,.025), 1. - nitida)*uCidade;
    }
    alb = mix(vCor*.85, alb, nitida);
    cor = alb*(amb + L*(.05 + 1.3*dl)*f) + em;
  }
  gl_FragColor = vec4(nevoa(cor, vW, vM), 1.);
${FIM}
}`;

export const F_MURO = /* glsl */ `
${CIDADE}
varying vec3 vW; varying vec3 vL; varying float vPart; varying vec3 vCor; varying vec4 vVar; varying float vM; varying vec3 vC; varying vec2 vIj;
void main(){
  ${LUZ_AQUI}
  vec3 alb = vCor*(.75 + .4*vn(vW.xy*3. + vW.z*2.))*(vPart > .5 ? 1.1 : 1.);
  alb *= .7 + .3*smoothstep(0., .8, vW.y);
  vec3 cor = alb*(amb + L*(.08 + 1.1*dl));
  gl_FragColor = vec4(nevoa(cor, vW, vM), 1.);
${FIM}
}`;

/** A luz que vaza da janela acesa para o chao (e a agua da piscina, acesa): quadrado aditivo de borda macia. */
export const F_VAZA = /* glsl */ `
${CIDADE}
varying vec3 vW; varying vec3 vL; varying float vPart; varying vec3 vCor; varying vec4 vVar; varying float vM; varying vec3 vC; varying vec2 vIj;
void main(){
  vec2 q = vL.xz*2.;
  float r2 = dot(q, q*vec2(1., 1.6));
  float d = length(vW - cameraPosition);
  float perto = 1. - smoothstep(160., 340., d);
  float lig = 1.; vec3 c;
#ifdef PISCINA
  vec2 e = abs(q) - .62; float agua = clamp(.5 - max(e.x, e.y)/.05, 0., 1.);
  c = vec3(.05,.55,.75)*(.9 + .2*vn(vW.xz*3. + uTempo*.4))*agua + vec3(.03,.22,.3)*exp(-r2*1.2);
#else
  float h = h21(vec2(vVar.x*91. + vVar.w*7.3, 3.7));
  lig = vVar.w > 8. ? 1. : step(.45, h);
  vec3 q1 = h > .88 ? vec3(.35,.5,.95) : vec3(1.,.66,.34);
  c = q1*exp(-r2*2.4)*.32*lig;
#endif
  c *= perto*smoothstep(.7,.95,vM)*uCidade;
  gl_FragColor = vec4(c, 1.);
${FIM}
}`;

export const F_ARVORE = /* glsl */ `
${CIDADE}
varying vec3 vW; varying vec3 vL; varying float vPart; varying vec3 vCor; varying vec4 vVar; varying float vM; varying vec3 vC; varying vec2 vIj;
void main(){
  ${LUZ_AQUI}
  vec3 cor;
  if(vPart < .5){ cor = vec3(.05,.035,.025)*(amb + L*.2); }
  else {
    float fol = .5 + 1.1*vn(vW.xz*1.9 + vW.y*1.3) + .5*vn(vW.xz*6. + vW.y*5.);
    float alt = clamp(vL.y*1.3, 0., 1.);
    vec3 alb = vCor*fol*(.55 + .55*alt);                                 // o fundo da copa e mais escuro
    cor = alb*(uAmb*2.2 + lua*.012*topo + L*(.10 + .7*max(0., -sr*N.z) + .35*max(0., -N.y)));
  }
  gl_FragColor = vec4(nevoa(cor, vW, vM), 1.);
${FIM}
}`;

export const F_POSTE = /* glsl */ `
${CIDADE}
varying vec3 vW; varying vec3 vL; varying float vPart; varying vec3 vCor; varying vec4 vVar; varying float vM; varying vec3 vC; varying vec2 vIj;
void main(){
  ${LUZ_AQUI}
  vec3 cor;
  if(vPart > 2.5){
    cor = corPoste(vIj)*4.*aceso(vIj, vM);                                 // a lampada: acima do limite, para o brilho pegar
  } else {
    cor = vec3(.030,.030,.034)*(1. + 1.4*dl) + corPoste(vIj)*.05*aceso(vIj, vM)*(1. - N.y*.5);
  }
  gl_FragColor = vec4(nevoa(cor, vW, vM), 1.);
${FIM}
}`;

export const F_CARRO = /* glsl */ `
${CIDADE}
varying vec3 vW; varying vec3 vL; varying float vPart; varying vec3 vCor; varying vec4 vVar; varying float vM; varying vec3 vC; varying vec2 vIj;
void main(){
  ${LUZ_AQUI}
  vec3 cor;
  float ligado = smoothstep(.5,.9,vM)*uCidade;
  if(vPart > 4.5 && vPart < 5.5) cor = vec3(1.4,1.5,1.7)*ligado*(vVar.y > .5 ? 1. : .0);
  else if(vPart > 5.5) cor = vec3(1.4,.05,.03)*ligado*(.3 + .7*vVar.y);
  else if(vPart > 3.5) cor = vec3(.012);
  else if(vPart > 1.5) { cor = vec3(.015,.018,.026) + vec3(.05,.07,.12)*pow(1. - abs(N.y), 3.)*.3; cor += vCor*.05*(amb+L*.5); }
  else cor = vCor*(amb*1.3 + L*(.15 + 1.1*dl)) + lua*.03*topo*vCor;
  gl_FragColor = vec4(nevoa(cor, vW, vM), 1.);
${FIM}
}`;

/** O cone de luz: dois lados somados, mais forte perto da lampada, some na borda e de longe. */
export const F_CONE = /* glsl */ `
${CIDADE}
varying vec3 vW; varying vec3 vL; varying float vPart; varying vec3 vCor; varying vec4 vVar; varying float vM; varying vec3 vC; varying vec2 vIj;
void main(){
  vec3 N = normalize(cross(dFdx(vW), dFdy(vW)));
  vec3 V = normalize(cameraPosition - vW);
  float borda = pow(abs(dot(N, V)), 1.2);
  float alt = clamp(vL.y/8.2, 0., 1.);
  float d = length(vW - cameraPosition);
  float perto = 1. - smoothstep(180., 420., d);
  float a = borda*(.03 + .17*pow(alt, 2.2))*aceso(vIj, vM)*perto*vVar.x;
  gl_FragColor = vec4(corPoste(vIj)*a, 1.);
${FIM}
}`;

/** A sombra projetada: um quadrado escuro de borda macia no chao, atras da casa ou da arvore, longe da rua. */
export const F_SOMBRA = /* glsl */ `
${CIDADE}
varying vec3 vW; varying vec3 vL; varying float vPart; varying vec3 vCor; varying vec4 vVar; varying float vM; varying vec3 vC; varying vec2 vIj;
void main(){
  vec2 q = vL.xz*2.;                                                     // -1..1 no quadrado
  float r = max(abs(q.x), abs(q.y));
  float a = (1. - smoothstep(.45, 1., r))*vVar.x;
  float d = length(vW - cameraPosition);
  a *= 1. - smoothstep(220., 380., d);
  a *= smoothstep(.7, .95, vM);
  gl_FragColor = vec4(vec3(.0, .0, .004), a);
}`;

export const MATERIAL_LADO = DoubleSide;
