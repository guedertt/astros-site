// O mundo do trecho: o chao de sites que vira cidade, o ceu, as nuvens, o plano real das luzes e a cidade de
// perto (casas, arvores, postes, carros, cones de luz e sombras espalhados em copias). Aqui se monta; o que
// cada coisa desenha esta em chao.ts, objetos.ts e pontos.ts; quando cada coisa acontece, em caminho.ts.

import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Camera, DataArrayTexture, InstancedBufferAttribute, InstancedMesh, LinearFilter,
  LinearMipmapLinearFilter, Matrix4, Mesh, PlaneGeometry, Points, RepeatWrapping, Scene, ShaderMaterial, SphereGeometry, Texture,
  Vector2, Vector3, Vector4, WebGLRenderTarget, type IUniform, type Object3D, type WebGLRenderer,
} from 'three';
import { F_CHAO, F_NUVEM, F_REAL } from './chao';
import { F_ASSAR_LUZ, F_CEU, V_ASSAR, V_CEU, V_PLANO } from './glsl';
import {
  F_ARVORE, F_CARRO, F_CASA, F_CONE, F_LOJA, F_MURO, F_POSTE, F_SOMBRA, F_VAZA, MATERIAL_LADO, V_INSTANCIA,
  F_LONGE, arvoreCone, arvoreLarga, carro, casaDuasAguas, casaEdicula, casaL, casaLaje, geminadas, lojaSobrado, sobradoTelhado, casaLonge, casaModerna, casaQuatroAguas, casaVaranda, cone, galpao, loja, muro,
  poste, predio, quadrado, sobrado,
} from './objetos';
import { F_PONTO, V_LIVRES, V_POSTES } from './pontos';
import { montarRua, naEspecial, naQuadraEspecial, rioDist } from './rua';
import type { Nivel } from './qualidade';
import { FAIXA_ONDA, centroOnda, type Instante } from './caminho';
import { noCentro } from './centro';

const FRIO: [number, number, number] = [0.035, 0.045, 0.075];
// Prova de cor (Guilherme, 2026-11-24: "a cor está me agoniando"; quer noite fria e azulada). ?cor=1|2|3 troca o ceu
// e a nevoa da cidade (sem ?cor = a de antes, marrom-alaranjada). Depois da escolha, a vencedora vira a unica.
const PROVAS: Record<string, { ceu: [number, number, number]; nevoa: [number, number, number] }> = {
  '1': { ceu: [0.030, 0.045, 0.085], nevoa: [0.060, 0.080, 0.130] },   // fria clara
  '2': { ceu: [0.012, 0.020, 0.050], nevoa: [0.030, 0.045, 0.095] },   // fria funda
  '3': { ceu: [0.045, 0.055, 0.080], nevoa: [0.090, 0.105, 0.140] },   // bruma azul-acinzentada
};
const PROVA = PROVAS[new URLSearchParams(typeof location === 'undefined' ? '' : location.search).get('cor') ?? '2'];   // a 2 (fria funda) e a escolhida; ?cor=0 = a marrom antiga
const QUENTE: [number, number, number] = PROVA ? PROVA.ceu : [0.11, 0.065, 0.03];
const NEVOA_FRIA = new Vector3(0.11, 0.135, 0.20);
const NEVOA_QUENTE = PROVA ? new Vector3(...PROVA.nevoa) : new Vector3(0.15, 0.09, 0.04);
const NUVEM_COR = new Vector3(0.5, 0.42, 0.40);
/** A medida do plano das luzes reais (o recorte de Sao Paulo: ~1900 km de lado). */
const LADO_REAL = 1_900_000;

function rng(semente: number): () => number {
  let s = semente;
  return () => {
    s |= 0; s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const LOJAS: [number, number, number][] = [[0.62, 0.30, 0.26], [0.30, 0.45, 0.58], [0.58, 0.55, 0.30], [0.52, 0.52, 0.55]];
const MUROS: [number, number, number][] = [[0.42, 0.40, 0.36], [0.56, 0.52, 0.44], [0.30, 0.30, 0.32], [0.52, 0.34, 0.28]];
const PAREDES: [number, number, number][] = [
  [0.62, 0.58, 0.50], [0.55, 0.50, 0.40], [0.42, 0.50, 0.55], [0.60, 0.44, 0.34], [0.50, 0.55, 0.45],
  [0.66, 0.64, 0.60], [0.70, 0.62, 0.50], [0.55, 0.38, 0.36], [0.62, 0.66, 0.70], [0.46, 0.42, 0.34],
  // bairro misturado (Guilherme, 2026-11-24: "mais casas diferentes"): amarelo, verde-agua, rosa, azul, terracota,
  // reboco cru, tijolo aparente, branco sujo, cinza de cimento, lilas desbotado
  [0.74, 0.62, 0.30], [0.40, 0.60, 0.52], [0.70, 0.48, 0.50], [0.32, 0.42, 0.60], [0.62, 0.36, 0.22],
  [0.50, 0.47, 0.43], [0.50, 0.28, 0.20], [0.72, 0.70, 0.64], [0.40, 0.40, 0.40], [0.52, 0.46, 0.58],
];

export interface Texturas {
  sites: DataArrayTexture;
  quantos: number;
  luz: Texture;
  relevo: Texture;
  nuvens: Texture;
}

export interface Mundo {
  cena: Scene;
  /** Os valores que os shaders leem: o laco principal os atualiza a cada quadro. */
  u: Record<string, IUniform>;
  /** Poe o mundo no instante dado (o tempo do filme e o tempo de relogio, para o que pisca e anda). */
  atualizar(i: Instante, tempo: number, dt: number, altura: number): void;
  /** Pixels que 1 m ocupa a 1 m de distancia (depende da altura do desenho e da lente). */
  definirLente(alturaPx: number, fovGraus: number): void;
  /** Calcula uma vez o ladrilho da luz dos postes (antes do primeiro quadro). */
  assarLuz(renderer: WebGLRenderer): void;
}

export function criarMundo(tex: Texturas, nivel: Nivel, celular: boolean, opcoes: { centro?: boolean } = {}): Mundo {
  const CX = celular ? 18 : 32, CZ = celular ? 36 : 20, S = 2 * CZ, NXM = 6 * CX;
  // conferencia de desempenho: ?sem=postes,longe,miolo,nuvens desliga uma peca para medir quanto ela custa
  const sem = new Set((new URLSearchParams(location.search).get('sem') ?? '').split(','));
  const CAMPO: [number, number] = celular ? [-54, CZ - 2 * S] : [-80, CZ - 4 * S];
  const cena = new Scene();
  const [ox, oz] = centroOnda(celular);

  // casas 3D so aqui (retangulo, m); fora dele o chao pinta os telhados
  const r = nivel.raioCidade;
  const casas: [number, number, number, number] = r > 0 ? [-340 * r, 370 * r, -460 * r, 180] : [1, 0, 1, 0];

  const carros = [[-30, 2 * S + 1.7, 1], [70, S - 1.7, -1], [-120, -S + 1.7, 1], [40, -3 * S - 1.7, -1]];
  const u: Record<string, IUniform> = {
    uCel: { value: new Vector2(CX, CZ) },
    uOnda: { value: new Vector4(ox, oz, 6000, FAIXA_ONDA) },
    uDistritos: { value: 0 },
    uNevoaFrio: { value: NEVOA_FRIA.clone() }, uNevoaQuente: { value: NEVOA_QUENTE.clone() }, uNevoaD: { value: 1 / 1500 },
    uCarros: { value: carros.map((c) => new Vector3(c[0], c[1], c[2])) },
    uCampo: { value: new Vector3(CAMPO[0], CAMPO[1], 1) },
    uAmb: { value: new Vector3(0.020, 0.032, 0.078) },   // sombra azulada (2026-11-24)
    uTempo: { value: 0 }, uCidade: { value: 1 }, uSome: { value: 0 },
    uSites: { value: tex.sites }, uNSites: { value: tex.quantos }, uExpo: { value: 1 },
    uCasas: { value: new Vector4(...casas) },
    uTamPx: { value: 800 }, uRaio: { value: 2.6 }, uMinPx: { value: 2.0 },   // 2 px no minimo: abaixo disso o ponto pula de pixel e cintila
    uQueda: { value: 0.9 }, uGanho: { value: 1.4 },
    uAltP: { value: 8.4 }, uJit: { value: 0.9 }, uFrac: { value: 1 }, uRaleio: { value: nivel.raleio === 2 ? 0.5 : 1 },
    uCeu: { value: new Vector3(...FRIO) }, uEstrelas: { value: 1 },
    uLuz: { value: tex.luz }, uRel: { value: tex.relevo }, uNuvTex: { value: tex.nuvens },
    uNuvLim: { value: 0.5 }, uSemente: { value: 0 }, uReal: { value: 0 }, uNuvAlfa: { value: 1 },
    uLuzA: { value: null }, uLuzB: { value: null }, uLuzPronta: { value: 0 },
  };
  const mat = (o: ConstructorParameters<typeof ShaderMaterial>[0], extra: Record<string, IUniform> = {}): ShaderMaterial =>
    new ShaderMaterial({ uniforms: { ...u, ...extra }, ...o });

  // ---- ceu (preso ao fundo)
  const ceu = new Mesh(new SphereGeometry(1, 32, 16), mat({ vertexShader: V_CEU, fragmentShader: F_CEU, side: MATERIAL_LADO, depthWrite: false, depthTest: false }));
  ceu.renderOrder = -10; ceu.frustumCulled = false;
  cena.add(ceu);

  // ---- plano real das luzes, por baixo do chao inventado
  const real = new Mesh(new PlaneGeometry(LADO_REAL, LADO_REAL).rotateX(-Math.PI / 2), mat({ vertexShader: V_PLANO, fragmentShader: F_REAL }));
  // Ordem de desenho (2026-11-18): o que tapa vem antes do que e tapado. A placa so pula o pixel escondido se quem o
  // esconde ja foi desenhado: casas (ordem 0) -> chao (1) -> plano real (2). Antes o plano real era desenhado inteiro
  // e o chao por cima dele, e o chao inteiro com as casas por cima: o trabalho de baixo era jogado fora.
  real.position.y = -6; real.renderOrder = 2; real.frustumCulled = false;
  cena.add(real);

  // ---- chao de sites que vira cidade (um plano so, com 70 km: alem disso a nevoa ja engoliu tudo)
  const chaoMat = mat({ vertexShader: V_PLANO, fragmentShader: F_CHAO });
  const chao = new Mesh(new PlaneGeometry(70000, 70000).rotateX(-Math.PI / 2), chaoMat);
  chao.renderOrder = 1; chao.frustumCulled = false;
  cena.add(chao);

  // ---- postes de longe, como pontos (um por celula)
  if (!sem.has('postes')) {
    const [x0, x1, z0, z1] = [-9500, 9500, -14000, 5600];
    const i0 = Math.floor(x0 / CX), i1 = Math.ceil(x1 / CX), j0 = Math.floor(z0 / CZ), j1 = Math.ceil(z1 / CZ), n = (i1 - i0) * (j1 - j0);
    const a = new Float32Array(n * 2);
    let k = 0;
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { a[k++] = i; a[k++] = j; }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('aIj', new BufferAttribute(a, 2));
    const p = new Points(g, mat({ vertexShader: V_POSTES, fragmentShader: F_PONTO, blending: AdditiveBlending, transparent: true, depthWrite: false }));
    p.frustumCulled = false; p.renderOrder = 5;
    cena.add(p);
  }

  // ---- a cidade de perto
  const R = rng(7);
  const M = new Matrix4();
  const dxRua = (x: number): number => Math.abs((((x + NXM / 2) % NXM) + NXM) % NXM - NXM / 2);
  const instancias: Object3D[] = [];
  const dinamicos: { carros: InstancedMesh; luzes: BufferAttribute } = { carros: null as unknown as InstancedMesh, luzes: null as unknown as BufferAttribute };
  const livres: number[] = [];
  const livre = (x: number, y: number, z: number, cor: [number, number, number], tam: number): void => { livres.push(x, y, z, cor[0], cor[1], cor[2], tam); };

  const matInst = (frag: string, defines: Record<string, number> = {}, o: Record<string, unknown> = {}): ShaderMaterial =>
    mat({ vertexShader: V_INSTANCIA, fragmentShader: frag, side: MATERIAL_LADO, defines, ...o });

  if (r > 0 && !sem.has('miolo')) {
    const [x0, x1, z0, z1] = casas;
    type Casa = { x: number; z: number; w: number; h: number; p: number; cor: number[]; hash: number; porta: number; telha: number; estilo: number; s: number; giro: number };
    const muros: { x: number; z: number; w: number; h: number; cor: number[] }[] = [];
    const vazas: { x: number; z: number; sx: number; sz: number; v: number[] }[] = [];
    const piscinas: { x: number; z: number; sx: number; sz: number }[] = [];
    const lstCasas: Casa[] = [];
    const arvLarga: { x: number; z: number; t: number; cor: number[]; rot: number; s: number }[] = [];
    const arvCone: typeof arvLarga = [];
    const postes: { x: number; z: number; s: number; i: number; j: number }[] = [];
    const parados: { x: number; z: number; rot: number; cor: number[]; luz: number }[] = [];

    for (let k = Math.floor(z0 / S); k <= Math.ceil(z1 / S); k++) {
      for (const s of [-1, 1]) {
        const zc = k * S;
        let pula = false;
        for (let l = Math.floor(x0 / 12); l < Math.ceil(x1 / 12); l++) {
          const xc = (l + 0.5) * 12;
          const a = R(), b = R(), d = R(), e = R(), f = R();
          if (dxRua(xc) < 14) continue;
          // a fileira quebrada (2026-11-24): recuo bem variado, lote duplo com casa larga, terreno vazio, casa um
          // pouco girada e fora do centro do lote
          if (pula) { pula = false; continue; }
          const duplo = R() < 0.1 && dxRua(xc + 12) >= 14;
          if (duplo) pula = true;
          const recuo = 7.8 + 4.5 * a, prof = Math.min(8.5 + 3 * b, CZ - recuo - 0.8);
          const larg = duplo ? 18 + 3 * d : 12 - 2 * (0.6 + 1.6 * d) - 0.6 * R(), zz = zc + s * (recuo + prof / 2);
          const xcasa = duplo ? xc + 6 : xc;
          if (Math.abs(xcasa - CAMPO[0]) < 31 && Math.abs(zz - CAMPO[1]) < 14) continue;
          if (!duplo && R() < 0.05) continue;                                // terreno vazio
          const perto = dxRua(xc) < 28;                                  // lote de esquina: pode ser comercio
          const g = R();
          // 0 duas aguas, 1 quatro aguas, 2 sobrado de laje, 3 laje moderna, 4 varanda, 5 comercio, 6 sobrado de
          // telhado, 7 casa em L, 8 geminadas, 9 casa com edicula, 10 comercio com moradia, 11 predinho
          const estilo = perto && !duplo && R() < 0.4 ? (f < 0.5 ? 5 : 10)
            : duplo ? [0, 1, 3, 4, 8][Math.floor(e * 5)]
            : g < 0.08 ? 2 : g < 0.17 ? 6 : g < 0.27 ? 0 : g < 0.36 ? 1 : g < 0.46 ? 3 : g < 0.55 ? 4 : g < 0.67 ? 7 : g < 0.79 ? 8 : g < 0.94 ? 9 : 11;
          const andares = 3 + (R() < 0.3 ? 1 : 0);
          const h = estilo === 2 ? 5.7 + 0.5 * R() : estilo === 6 ? 5.4 + 0.6 * R() : estilo === 5 ? 3.9 : estilo === 10 ? 6.4 : estilo === 11 ? andares * 3
            : estilo === 3 ? 3.0 + 0.4 * R() : 2.8 + 0.6 * f;
          const c = estilo === 5 || estilo === 10 ? LOJAS[Math.floor(R() * LOJAS.length)] : PAREDES[Math.floor(R() * PAREDES.length)];
          const porta = estilo === 4 ? s : R() < 0.5 ? -1 : 1;
          const p = estilo === 5 || estilo === 10 ? Math.min(prof + 1.5, CZ - recuo + 0.6) : estilo === 9 ? CZ - recuo - 0.4 : prof;
          const casa: Casa = { x: xcasa + (R() - 0.5) * (duplo ? 1 : 2.2), z: estilo === 9 ? zc + s * (recuo + p / 2) : zz, w: estilo === 5 || estilo === 10 ? larg + 1.5 : larg, h, p, cor: c, hash: R(), porta, telha: R(), estilo, s, giro: estilo === 11 ? andares : (R() - 0.5) * 0.09 };
          lstCasas.push(casa);
          // luz das janelas e da vitrine que vaza para o chao da frente; piscina nos fundos de umas poucas
          const frenteZ = zz - s * (casa.p / 2);
          if (estilo === 5) vazas.push({ x: casa.x, z: frenteZ - s * 2.2, sx: casa.w * 1.1, sz: 5, v: [casa.hash, porta, casa.w, 9] });
          else for (let j = 0; j < 2; j++) {
            const u = estilo === 4 ? (j === 0 ? -0.38 : -0.18) : (j === 0 ? -0.30 : -0.02);
            vazas.push({ x: casa.x + porta * u * casa.w, z: frenteZ - s * 1.5, sx: 3.6, sz: 3.0, v: [casa.hash, porta, casa.w, j] });
          }
          if (estilo !== 2 && estilo !== 5 && R() < 0.14) piscinas.push({ x: casa.x + (R() - 0.5) * 2, z: zz + s * (casa.p / 2 + 3.3), sx: 4.2, sz: 2.8 });
          // muro de frente com portao: duas pecas e um vao (so nos lotes que tem muro)
          if (estilo !== 5 && R() < 0.6) {
            const mh = 0.9 + 1.1 * R(), mc = MUROS[Math.floor(R() * MUROS.length)], gap = 1.4 + 1.6 * R(), at = (R() - 0.5) * 5;
            const zm = zc + s * 7.95, esq = xc - 5.8, dir = xc + 5.8, g0 = xc + at - gap / 2, g1 = xc + at + gap / 2;
            muros.push({ x: (esq + g0) / 2, z: zm, w: g0 - esq, h: mh, cor: mc }, { x: (g1 + dir) / 2, z: zm, w: dir - g1, h: mh, cor: mc });
          }
          // arvores: umas no quintal, umas na calcada; duas especies, tamanhos e tons diferentes
          if (nivel.arvores) {
            const planta = (px: number, pz: number, t: number): void => {
              const cone = R() < 0.18;
              const tom = 0.75 + 0.6 * R(), mat = R();
              const cor = cone ? [0.03 * tom, 0.085 * tom, 0.05 * tom] : mat < 0.7 ? [0.05 * tom, 0.105 * tom, 0.05 * tom] : [0.07 * tom, 0.10 * tom, 0.04 * tom];
              (cone ? arvCone : arvLarga).push({ x: px, z: pz, t, cor, rot: R() * 6.28, s });
            };
            if (R() < 0.55) planta(xc + (R() - 0.5) * 9, zc + s * Math.min(recuo + prof + 2.5, CZ - 0.5), 4 + R() * 4);
            if (R() < 0.26) planta(xc + 5.4, zc + s * 6.9, 3 + R() * 3);
          }
        }
        // postes na mesma conta do chao (celula i, fileira j): meio-fio a 6,2 m do eixo
        for (let i = Math.floor(x0 / CX); i < Math.ceil(x1 / CX); i++) postes.push({ x: (i + 0.5) * CX, z: zc + s * 6.2, s, i, j: s > 0 ? 2 * k : 2 * k - 1 });
        for (let l = Math.floor(x0 / 6); l < Math.ceil(x1 / 6); l++) {
          const xc = l * 6 + 3;
          if (dxRua(xc) < 14 || R() < 0.55) continue;
          const t = R();
          parados.push({ x: xc, z: zc + s * 3.85, rot: R() < 0.5 ? 0 : Math.PI, cor: t > 0.92 ? [0.36, 0.05, 0.04] : t < 0.3 ? [0.55, 0.55, 0.57] : t < 0.6 ? [0.16, 0.17, 0.19] : [0.30 + 0.2 * R(), 0.30, 0.34], luz: R() });
        }
      }
    }

    // ---- o mobiliario da rua e as pracas (rua.ts); ?sem=rua = a rua de antes. O que caiu dentro de uma praca sai
    // depois do sorteio (assim o resto da cidade fica igual ao de antes, lote por lote).
    if (!sem.has('rua')) {
      const fora = <T extends { x: number; z: number }>(l: T[]): void => { const f = l.filter((o) => !naEspecial(o.x, o.z, S, NXM)); l.length = 0; l.push(...f); };
      fora(lstCasas); fora(muros); fora(vazas); fora(piscinas); fora(arvLarga); fora(arvCone);
      for (const o of montarRua({
        casas, S, NXM, CX, dxRua, campo: CAMPO, matInst: (f) => matInst(f), pequenos: nivel.nome !== 'baixo',
        plantar: (x, z, t) => { if (nivel.arvores) arvLarga.push({ x, z, t, cor: [0.05, 0.11, 0.05], rot: R() * 6.28, s: 1 }); },
      })) { cena.add(o); instancias.push(o); }
    }
    // ---- a abertura nova (2026-12-01): o chão dos prédios do centro (centro.ts) fica sem casa, muro, árvore e piscina
    if (opcoes.centro) {
      const fora = <T extends { x: number; z: number }>(l: T[]): void => { const f = l.filter((o) => !noCentro(o.x, o.z)); l.length = 0; l.push(...f); };
      fora(lstCasas); fora(muros); fora(vazas); fora(piscinas); fora(arvLarga); fora(arvCone);
    }
    // ---- casas: seis modelos (duas aguas, quatro aguas, sobrado, laje moderna, varanda com garagem, comercio de esquina)
    const geos = [casaDuasAguas(), casaQuatroAguas(), sobrado(), casaModerna(), casaVaranda(), loja(), sobradoTelhado(), casaL(), geminadas(), casaEdicula(), lojaSobrado(), predio()];
    const defs: Record<string, number>[] = [{}, {}, { ALTO: 1 }, {}, { JU0: -0.38, JU1: -0.18, PU: 0.03 }, {}, { ALTO: 1 }, { JU0: -0.34, JU1: -0.08, PU: 0.22 }, { JU0: -0.34, JU1: 0.12, PU: 0.38 }, {}, {}, {}];
    const fragDe = (est: number): string => (est === 5 || est === 10 ? F_LOJA : est === 11 ? F_LONGE : F_CASA);
    for (let est = 0; est < geos.length; est++) {
      const lst = lstCasas.filter((c) => c.estilo === est);
      if (lst.length === 0) continue;
      // JU0/JU1/PU entram como numeros no GLSL: o three aceita numero em defines
      const m = new InstancedMesh(geos[est], matInst(fragDe(est), defs[est]), lst.length);
      const aCor = new Float32Array(lst.length * 3), aVar = new Float32Array(lst.length * 4);
      lst.forEach((c, i) => {
        // (no predinho "giro" guarda os andares, e o shader de longe le (sorteio, tipo 1, andares, largura))
        M.makeRotationY((c.s > 0 ? 0 : Math.PI) + (est === 11 ? 0 : c.giro)).scale(new Vector3(c.w, c.h, c.p)).setPosition(c.x, 0, c.z);
        m.setMatrixAt(i, M);
        aCor.set(c.cor, i * 3);
        aVar.set(est === 11 ? [c.hash, 1, c.giro, c.w] : [c.hash, c.porta, c.telha, c.w], i * 4);
      });
      geos[est].setAttribute('aCor', new InstancedBufferAttribute(aCor, 3));
      geos[est].setAttribute('aVar', new InstancedBufferAttribute(aVar, 4));
      m.frustumCulled = false;
      cena.add(m); instancias.push(m);
    }
    // ---- muros de frente
    if (muros.length) {
      const g = muro();
      const m = new InstancedMesh(g, matInst(F_MURO), muros.length);
      const aCor = new Float32Array(muros.length * 3);
      muros.forEach((w, i) => { M.makeScale(w.w, w.h, 0.22).setPosition(w.x, 0, w.z); m.setMatrixAt(i, M); aCor.set(w.cor, i * 3); });
      g.setAttribute('aCor', new InstancedBufferAttribute(aCor, 3));
      m.frustumCulled = false;
      cena.add(m); instancias.push(m);
    }
    // ---- luz das janelas vazando para o chao, e a agua das piscinas (aditivo, so de perto)
    for (const [lista, def, ordem] of [[vazas, {}, 7], [piscinas, { PISCINA: 1 }, 7]] as const) {
      if (lista.length === 0 || nivel.nome === 'baixo') continue;
      const g = quadrado();
      const m = new InstancedMesh(g, mat({
        vertexShader: V_INSTANCIA, fragmentShader: F_VAZA, defines: def, transparent: true, depthWrite: false, blending: AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
      }), lista.length);
      const aVar = new Float32Array(lista.length * 4);
      lista.forEach((v, i) => {
        M.makeScale(v.sx, 1, v.sz).setPosition(v.x, 0.05, v.z); m.setMatrixAt(i, M);
        const vv = (v as { v?: number[] }).v ?? [0, 0, 0, 0];
        aVar.set(vv, i * 4);
      });
      g.setAttribute('aVar', new InstancedBufferAttribute(aVar, 4));
      m.frustumCulled = false; m.renderOrder = ordem;
      cena.add(m); instancias.push(m);
    }
    // ---- sombras projetadas: atras da casa e da arvore, longe da rua (a luz vem do poste do meio-fio)
    const sombrasGeo = quadrado();
    const sombras: { x: number; z: number; w: number; d: number; f: number }[] = [];
    if (nivel.sombras) {
      for (const c of lstCasas) sombras.push({ x: c.x + 0.4, z: c.z + c.s * (c.p / 2 + 1.6 + c.h * 0.25), w: c.w + 1.4, d: c.p + 2.6 + c.h * 0.5, f: 0.55 });
      for (const t of [...arvLarga, ...arvCone]) sombras.push({ x: t.x + 0.4, z: t.z + t.s * t.t * 0.3, w: t.t * 0.8, d: t.t * 0.8, f: 0.5 });
      const ms = new InstancedMesh(sombrasGeo, mat({
        vertexShader: V_INSTANCIA, fragmentShader: F_SOMBRA, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      }), sombras.length);
      const aVar = new Float32Array(sombras.length * 4);
      sombras.forEach((s, i) => { M.makeScale(s.w, 1, s.d).setPosition(s.x, 0.03, s.z); ms.setMatrixAt(i, M); aVar[i * 4] = s.f; });
      sombrasGeo.setAttribute('aVar', new InstancedBufferAttribute(aVar, 4));
      ms.frustumCulled = false; ms.renderOrder = 2;
      cena.add(ms); instancias.push(ms);
    }
    // ---- arvores
    if (nivel.arvores) {
      for (const [lista, geo] of [[arvLarga, arvoreLarga()], [arvCone, arvoreCone()]] as const) {
        if (lista.length === 0) continue;
        const m = new InstancedMesh(geo, matInst(F_ARVORE), lista.length);
        const aCor = new Float32Array(lista.length * 3);
        lista.forEach((t, i) => {
          M.makeRotationY(t.rot).scale(new Vector3(t.t * (0.8 + 0.4 * ((i * 7) % 5) / 4), t.t, t.t)).setPosition(t.x, 0, t.z);
          m.setMatrixAt(i, M); aCor.set(t.cor, i * 3);
        });
        geo.setAttribute('aCor', new InstancedBufferAttribute(aCor, 3));
        m.frustumCulled = false;
        cena.add(m); instancias.push(m);
      }
    }
    // ---- postes: fuste, braco e a lampada acesa
    {
      const geo = poste();
      const m = new InstancedMesh(geo, matInst(F_POSTE), postes.length);
      const aIj = new Float32Array(postes.length * 2);
      postes.forEach((p, i) => { M.makeRotationY(p.s > 0 ? 0 : Math.PI).setPosition(p.x, 0, p.z); m.setMatrixAt(i, M); aIj.set([p.i, p.j], i * 2); });
      geo.setAttribute('aIj', new InstancedBufferAttribute(aIj, 2));
      m.frustumCulled = false;
      cena.add(m); instancias.push(m);
      // o cone de luz no ar, com a ponta na lampada
      if (nivel.cones) {
        const gc = cone();
        const mc = new InstancedMesh(gc, mat({
          vertexShader: V_INSTANCIA, fragmentShader: F_CONE, side: MATERIAL_LADO, transparent: true, depthWrite: false, blending: AdditiveBlending,
        }), postes.length);
        const aIjc = new Float32Array(postes.length * 2), aVc = new Float32Array(postes.length * 4);
        postes.forEach((p, i) => { M.makeTranslation(p.x, 0, p.z - p.s * 1.75); mc.setMatrixAt(i, M); aIjc.set([p.i, p.j], i * 2); aVc[i * 4] = 1; });
        gc.setAttribute('aIj', new InstancedBufferAttribute(aIjc, 2));
        gc.setAttribute('aVar', new InstancedBufferAttribute(aVc, 4));
        mc.frustumCulled = false; mc.renderOrder = 6;
        cena.add(mc); instancias.push(mc);
      }
    }
    // ---- carros: os quatro que andam (primeiros) e os parados
    {
      const lstCar: { x: number; z: number; rot: number; cor: number[]; mov: number; luz: number }[] = carros.map((c) => ({ x: c[0], z: c[1], rot: c[2] > 0 ? 0 : Math.PI, cor: [0.30, 0.31, 0.33], mov: 1, luz: 1 }));
      if (nivel.carros) for (const p of parados) lstCar.push({ ...p, mov: 0 });
      const geo = carro();
      const m = new InstancedMesh(geo, matInst(F_CARRO), lstCar.length);
      const aCor = new Float32Array(lstCar.length * 3), aVar = new Float32Array(lstCar.length * 4);
      lstCar.forEach((c, i) => { M.makeRotationY(c.rot).setPosition(c.x, 0, c.z); m.setMatrixAt(i, M); aCor.set(c.cor, i * 3); aVar.set([0, c.mov, 0, 0], i * 4); });
      geo.setAttribute('aCor', new InstancedBufferAttribute(aCor, 3));
      geo.setAttribute('aVar', new InstancedBufferAttribute(aVar, 4));
      m.frustumCulled = false;
      cena.add(m); instancias.push(m);
      dinamicos.carros = m;
    }
    // luzes soltas: refletores da quadra
    for (const sx of [-23, 23]) for (const sz of [-11.5, 11.5]) livre(CAMPO[0] + sx, 11, CAMPO[1] + sz, [1.5, 1.8, 2.0], 1.6);
  }
  // ---- a coroa: construcoes simples em volta do miolo, ate onde a camera enxerga na subida (Guilherme, 2026-11-18:
  // "as casas so estao em uma parte fixa, preenche o resto, pode inventar casas novas, predios e elementos graficos
  // novos mas seguindo o padrao das ja existentes"). Mesmos lotes de 12 m, mesmas ruas e avenidas, mesma paleta; casa
  // simples (caixa e duas aguas), predios perto das avenidas, galpoes. Um lote em cada quatro fica vazio (quintal,
  // terreno). Na beira de fora as construcoes baixam ate o chao pintado: nao ha uma linha onde a cidade 3D acaba.
  // (2026-11-25, Guilherme: "da pra ver que a cidade acaba em uma parte, e meio quadrada em um espaco definido"): a
  // borda deixou de ser um retangulo. E um retangulo de cantos bem redondos, com a beira ondulada, mais largo que antes,
  // e as alturas baixam numa faixa larga ate o chao pintado (que de longe tem o mesmo tom: chao.ts). Fora isso, nada
  // de casa em cima do rio nem das quadras especiais que o chao pinta (campo, escola, mercado, quadra).
  if (nivel.longe > 0 && !sem.has('longe')) {
    const L = nivel.longe;
    const X = 3300 * L, Z0 = -5400 * L, Z1 = 1200;
    const Zm = (Z0 + Z1) / 2, Zh = (Z1 - Z0) / 2;
    const fora = (x: number, z: number): number => {
      const u = x / X, v = (z - Zm) / Zh, ang = Math.atan2(v, u);
      const onda = 0.08 * Math.sin(3 * ang + 1.3) + 0.05 * Math.sin(7 * ang + 2.1) + 0.03 * Math.sin(13 * ang + 0.4);
      return Math.pow(u ** 4 + v ** 4, 0.25) * (1 + onda);          // 1 = a borda
    };
    const [m0, m1, n0, n1] = r > 0 ? casas : [0, 0, 0, 0];
    const CONCRETO: [number, number, number][] = [[0.46, 0.46, 0.48], [0.52, 0.50, 0.46], [0.40, 0.43, 0.48], [0.56, 0.54, 0.52]];
    type Coisa = { x: number; z: number; w: number; h: number; p: number; s: number; cor: number[]; v: number[] };
    const tipos: Coisa[][] = [[], [], [], [], []];   // casa, predio, galpao, casa de laje, sobrado
    const Q = rng(19);
    for (let k = Math.floor(Z0 / S); k <= Math.ceil(Z1 / S); k++) {
      for (const s of [-1, 1]) {
        const zc = k * S;
        for (let l = Math.floor(-X / 12); l < Math.ceil(X / 12); l++) {
          const xc = (l + 0.5) * 12;
          const a = Q(), b = Q(), e = Q(), f = Q();
          if (dxRua(xc) < 14) continue;
          const zz = zc + s * (10 + 2 * a + 5);
          if (r > 0 && xc > m0 - 6 && xc < m1 + 6 && zz > n0 - 6 && zz < n1 + 6) continue;   // o miolo ja tem as detalhadas
          if (Math.abs(xc - CAMPO[0]) < 31 && Math.abs(zz - CAMPO[1]) < 14) continue;
          if (e < 0.25) continue;                                                               // lote vazio
          const rr = fora(xc, zz);
          if (rr >= 1) continue;
          if (rioDist(xc, zz) < 80) continue;                                                  // o rio
          if (naQuadraEspecial(xc, zz, S, NXM)) continue;                                      // campo, escola...
          const baixa = Math.max(0.06, Math.min(1, (1 - rr) / 0.2));
          const avenida = dxRua(xc) < 40;
          if (avenida && f < 0.07) {
            const andares = 4 + Math.floor(10 * Q() * Q());
            tipos[1].push({ x: xc, z: zc + s * (11 + 6), w: 10.5, h: andares * 3 * baixa, p: Math.min(17, CZ - 9.6), s, cor: CONCRETO[Math.floor(Q() * CONCRETO.length)], v: [Q(), 1, andares, 10.5] });
          } else if (f > 0.975) {
            tipos[2].push({ x: xc, z: zc + s * (10 + 8), w: 11.4, h: (5 + 2 * Q()) * baixa, p: Math.min(18, CZ - 9.5), s, cor: [0.42, 0.42, 0.44], v: [Q(), 2, 1, 11.4] });
          } else {
            // o mesmo bairro misturado do miolo (2026-11-24): casa, casa de laje, sobrado e predinho, recuo e largura
            // variados
            const recuo = 7.8 + 4.5 * a;
            const prof = Math.min(8.5 + 3 * b, CZ - recuo - 0.8);
            const larg = 12 - 2 * (0.6 + 1.7 * Q());
            const g = Q();
            const x = xc + (Q() - 0.5) * 2.2, z = zc + s * (recuo + prof / 2), cor = PAREDES[Math.floor(Q() * PAREDES.length)];
            if (g < 0.04) { const an = 3 + Math.floor(2 * Q()); tipos[1].push({ x, z, w: larg, h: an * 3 * baixa, p: prof, s, cor, v: [Q(), 1, an, larg] }); }
            else if (g < 0.2) tipos[3].push({ x, z, w: larg, h: (2.8 + 0.6 * f) * baixa, p: prof, s, cor, v: [Q(), 0, 1, larg] });
            else if (g < 0.32) tipos[4].push({ x, z, w: larg, h: (5.4 + 0.6 * f) * baixa, p: prof, s, cor, v: [Q(), 0, 1, larg] });
            else tipos[0].push({ x, z, w: larg, h: (2.8 + 0.6 * f) * baixa, p: prof, s, cor, v: [Q(), 0, 1, larg] });
          }
        }
      }
    }
    // em blocos de 800 m: o que esta fora do quadro nao e desenhado (a placa nao processa as ~50 mil casas toda vez)
    const fabricas = [casaLonge, predio, galpao, casaLaje, sobradoTelhado];
    const matLonge = matInst(F_LONGE);
    const BLOCO = 800;
    tipos.forEach((lstTipo, t) => {
      const blocos = new Map<string, Coisa[]>();
      for (const c of lstTipo) {
        const chave = `${Math.floor(c.x / BLOCO)},${Math.floor(c.z / BLOCO)}`;
        const b = blocos.get(chave);
        if (b) b.push(c); else blocos.set(chave, [c]);
      }
      for (const lst of blocos.values()) {
        const geo = fabricas[t]();
        const aCor = new Float32Array(lst.length * 3), aVar = new Float32Array(lst.length * 4);
        const m = new InstancedMesh(geo, matLonge, lst.length);
        lst.forEach((c, i) => {
          M.makeRotationY(c.s > 0 ? 0 : Math.PI).scale(new Vector3(c.w, c.h, c.p)).setPosition(c.x, 0, c.z);
          m.setMatrixAt(i, M);
          aCor.set(c.cor, i * 3);
          aVar.set(c.v, i * 4);
        });
        geo.setAttribute('aCor', new InstancedBufferAttribute(aCor, 3));
        geo.setAttribute('aVar', new InstancedBufferAttribute(aVar, 4));
        m.computeBoundingSphere();
        m.frustumCulled = true;
        cena.add(m); instancias.push(m);
      }
    });
  }

  // luzes dos quatro carros que andam (atualizadas a cada quadro)
  const nDin = carros.length * 4;
  for (const c of carros) for (let s = 0; s < 2; s++) { livre(c[0], 0.7, c[1], [1.6, 1.7, 1.9], 0.9); livre(c[0], 0.8, c[1], [1.6, 0.08, 0.05], 0.6); }
  // (as primeiras nDin entradas de `livres` sao as dos carros? nao: os refletores entram antes; guarda o deslocamento)
  const desvio = livres.length / 7 - nDin;
  {
    const n = livres.length / 7, pos = new Float32Array(n * 3), cor = new Float32Array(n * 3), tam = new Float32Array(n);
    for (let i = 0; i < n; i++) { pos.set(livres.slice(i * 7, i * 7 + 3), i * 3); cor.set(livres.slice(i * 7 + 3, i * 7 + 6), i * 3); tam[i] = livres[i * 7 + 6]; }
    const g = new BufferGeometry();
    const attrPos = new BufferAttribute(pos, 3);
    g.setAttribute('position', attrPos); g.setAttribute('aCor', new BufferAttribute(cor, 3)); g.setAttribute('aTam', new BufferAttribute(tam, 1));
    const p = new Points(g, mat({ vertexShader: V_LIVRES, fragmentShader: F_PONTO, blending: AdditiveBlending, transparent: true, depthWrite: false }));
    p.frustumCulled = false; p.renderOrder = 12;
    cena.add(p);
    dinamicos.luzes = attrPos;
  }

  // ---- nuvens: a camada de cima (e a de baixo, no nivel que pode)
  const plano = new PlaneGeometry(LADO_REAL, LADO_REAL).rotateX(-Math.PI / 2);
  const nuvemMat = (semente: number, alfa: number, lim: number): ShaderMaterial =>
    mat({ vertexShader: V_PLANO, fragmentShader: F_NUVEM, transparent: true, depthWrite: false },
      { uSemente: { value: semente }, uNuvAlfa: { value: alfa }, uNuvLim: { value: lim } });
  // ?sem=nuvens tira as duas camadas (2026-12-03: o comentário lá em cima já prometia, mas nada lia; as placas do filme
  // da abertura, scripts/filme/placas.mjs, saíram com elas acima de 2.250 m, e lá a nuvem é o véu da Terra)
  const nuvemCima = new Mesh(plano, nuvemMat(0, 1, 0.5));
  nuvemCima.position.y = 2600; nuvemCima.renderOrder = 10; nuvemCima.frustumCulled = false;
  if (!sem.has('nuvens')) cena.add(nuvemCima);
  let nuvemBaixo: Mesh | null = null;
  if (nivel.camadasNuvem === 2 && !sem.has('nuvens')) {
    nuvemBaixo = new Mesh(plano, nuvemMat(7300, 0.8, 0.53));
    nuvemBaixo.position.y = 2250; nuvemBaixo.renderOrder = 9; nuvemBaixo.frustumCulled = false;
    cena.add(nuvemBaixo);
  }

  // ---- o ladrilho da luz dos postes: 24 x 24 celulas, 1 ponto por metro, com mipmap (de longe ele mesmo faz a media)
  const LADRILHO = 24;
  const alvosLuz = [0, 1].map(() => {
    const t = new WebGLRenderTarget(LADRILHO * CX, LADRILHO * CZ, {
      depthBuffer: false, stencilBuffer: false, generateMipmaps: true,
      minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping, wrapT: RepeatWrapping,
    });
    return t;
  });
  u.uLuzA.value = alvosLuz[0].texture;
  u.uLuzB.value = alvosLuz[1].texture;

  const mundo: Mundo = {
    cena,
    u,
    assarLuz(renderer) {
      const matAssar = new ShaderMaterial({ uniforms: { ...u, uCanal: { value: 0 } }, vertexShader: V_ASSAR, fragmentShader: F_ASSAR_LUZ, depthTest: false, depthWrite: false, toneMapped: false });
      const cenaAssar = new Scene();
      const quadro = new Mesh(new PlaneGeometry(2, 2), matAssar);
      quadro.frustumCulled = false;
      cenaAssar.add(quadro);
      const cam = new Camera();
      const antes = renderer.getRenderTarget();
      alvosLuz.forEach((alvo, canal) => {
        matAssar.uniforms.uCanal.value = canal;
        renderer.setRenderTarget(alvo);
        renderer.render(cenaAssar, cam);
      });
      renderer.setRenderTarget(antes);
      matAssar.dispose();
      quadro.geometry.dispose();
      u.uLuzPronta.value = 1;
    },
    definirLente(alturaPx, fovGraus) { u.uTamPx.value = alturaPx / (2 * Math.tan((fovGraus * Math.PI) / 360)); },
    atualizar(i, tempo, dt, altura) {
      u.uTempo.value = tempo;
      (u.uOnda.value as Vector4).z = i.front;
      const ceuCor = FRIO.map((f, k) => f + (QUENTE[k] - f) * i.quente) as [number, number, number];
      // dentro da nuvem o ceu, a nevoa e as luzes tomam a cor clara da camada (acesa por baixo pela cidade)
      const ceuV = u.uCeu.value as Vector3;
      ceuV.set(ceuCor[0], ceuCor[1], ceuCor[2]).lerp(NUVEM_COR, i.nuvem);
      (u.uNevoaFrio.value as Vector3).copy(NEVOA_FRIA).lerp(NUVEM_COR, i.nuvem);
      (u.uNevoaQuente.value as Vector3).copy(NEVOA_QUENTE).lerp(NUVEM_COR, i.nuvem);
      u.uNevoaD.value = i.nevoaD;
      u.uDistritos.value = i.distritos;
      u.uQueda.value = i.queda; u.uGanho.value = i.ganho; u.uFrac.value = i.frac; u.uJit.value = i.jit;
      u.uEstrelas.value = i.estrelas;
      u.uReal.value = i.real; u.uSome.value = 1 - i.cidade; u.uCidade.value = i.cidade;
      u.uNuvLim.value = i.nuvemLim;
      chaoMat.transparent = i.cidade < 0.999;
      const cidadeViva = i.cidade > 0.005 && altura < 3200;
      for (const o of instancias) o.visible = cidadeViva && altura < 2000;
      if (nuvemBaixo) (nuvemBaixo.material as ShaderMaterial).uniforms.uNuvAlfa.value = 0.8 * (1 - i.real);
      // os carros que andam: 9 m/s numa rua e noutra, voltando ao comeco depois de 600 m
      const uc = u.uCarros.value as Vector3[];
      for (let k = 0; k < carros.length; k++) {
        const sentido = carros[k][2];
        const x = ((carros[k][0] + sentido * 9 * tempo + 300) % 600 + 600) % 600 - 300;
        uc[k].set(x, carros[k][1], sentido);
        if (dinamicos.carros) {
          M.makeRotationY(sentido > 0 ? 0 : Math.PI).setPosition(x, 0, carros[k][1]);
          dinamicos.carros.setMatrixAt(k, M);
        }
        const a = dinamicos.luzes;
        for (let s = 0; s < 2; s++) {
          const base = desvio + k * 4 + s * 2;
          const sz = s === 0 ? -0.6 : 0.6;
          a.setXYZ(base, x + sentido * 2.25, 0.7, carros[k][1] + sz);
          a.setXYZ(base + 1, x - sentido * 2.25, 0.8, carros[k][1] + sz);
        }
      }
      if (dinamicos.carros) dinamicos.carros.instanceMatrix.needsUpdate = true;
      dinamicos.luzes.needsUpdate = true;
      void dt;
    },
  };
  return mundo;
}
