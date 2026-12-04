// As estrelas brilhantes, uma a uma: 28 mil, tiradas da camada de estrelas do mapa do ceu da NASA (Deep Star
// Maps 2020), cada uma com direcao, brilho e cor. O catalogo Hipparcos direto da ESA saiu: a licenca dele
// (CC BY-NC) nao permite uso comercial. Cada estrela e um ponto; o que passa do branco vaza sozinho no bloom
// (nada de raio, coroa ou anel).
//
// O arquivo (scripts/regua/preparar-regua.py): 8 bytes por estrela, da mais brilhante para a mais fraca:
//   3 x int16  direcao em coordenadas galacticas (x para o centro da galaxia, y para o polo norte)
//   uint8      magnitude: (m + 2) * 20        uint8  cor: (B-V + 0,5) * 100
//
// O ceu acende das estrelas fortes para as fracas: cada ponto compara a propria magnitude com a magnitude
// limite do lugar do ceu onde esta (quanto clarao ha ali e quanto o olho ja acostumou).

import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Points, ShaderMaterial, Vector3, type IUniform, type Matrix3,
} from 'three';
import { GLSL_ONDA } from './apagar';
import { GLSL_ATMOSFERA } from './atmosfera';
import { GLSL_COMUM } from './glsl';

const BYTES = 8;

/** Indice de cor B-V -> cor da estrela (luz linear, a mais forte das tres = 1). */
function corDaEstrela(bv: number): [number, number, number] {
  // temperatura pela formula de Ballesteros (2012), depois a cor do corpo negro (ajuste de Tanner Helland)
  const t = (4600 * (1 / (0.92 * bv + 1.7) + 1 / (0.92 * bv + 0.62))) / 100;
  const r = t <= 66 ? 255 : 329.698727446 * Math.pow(t - 60, -0.1332047592);
  const g = t <= 66 ? 99.4708025861 * Math.log(t) - 161.1195681661 : 288.1221695283 * Math.pow(t - 60, -0.0755148492);
  const b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307;
  const lin = [r, g, b].map((v) => Math.pow(Math.min(255, Math.max(0, v)) / 255, 2.2));
  // "cor real das estrelas: sim" (Gabriel). A cor medida e palida; aqui ela sobe para o olho conseguir ve-la.
  const media = (lin[0] + lin[1] + lin[2]) / 3;
  const viva = lin.map((v) => Math.max(0, media + (v - media) * 1.55));
  const maior = Math.max(viva[0], viva[1], viva[2]);
  return [viva[0] / maior, viva[1] / maior, viva[2] / maior];
}

export interface Estrelas {
  pontos: Points;
  /** Acrescenta um arquivo do catalogo (eles chegam em ordem: a, b, c). */
  receber(dados: ArrayBuffer): void;
  /** Poe a estrela solitaria (a do close) no lugar: direcao no mundo e a rotacao do ceu. */
  compor(estrela: Vector3, ceu: Matrix3): void;
}

/**
 * @param maximo quantas estrelas o nivel de qualidade vai desenhar no total
 * @param uniformes os uniformes da cena (camera, onda, clarao): as estrelas leem os mesmos
 * @param direto true quando nao ha alvo de faixa alta: o ponto ja sai com a curva de filme aplicada
 */
export function criarEstrelas(maximo: number, uniformes: Record<string, IUniform>, direto: boolean): Estrelas {
  const total = maximo + 1; // +1: a estrela solitaria ocupa a posicao 0
  const dir = new Float32Array(total * 3);
  const cor = new Float32Array(total * 3);
  const mag = new Float32Array(total);
  // a estrela solitaria: a mais brilhante do quadro, branco-azulada (cores do contrato: estrela-branca)
  dir.set([1, 0, 0], 0);
  cor.set([0.62, 0.76, 1.0], 0);
  mag[0] = -2.2;
  let n = 1;

  const geo = new BufferGeometry();
  const aDir = new BufferAttribute(dir, 3);
  const aCor = new BufferAttribute(cor, 3);
  const aMag = new BufferAttribute(mag, 1);
  geo.setAttribute('position', aDir);
  geo.setAttribute('aCor', aCor);
  geo.setAttribute('aMag', aMag);
  geo.setDrawRange(0, n);

  const material = new ShaderMaterial({
    uniforms: uniformes,
    defines: { AMOSTRAS_CLARAO: 2, ...(direto ? { SAIDA_DIRETA: 1 } : {}) },
    depthTest: false,
    depthWrite: false,
    blending: AdditiveBlending,
    transparent: true,
    vertexShader: /* glsl */ `
      uniform vec3 uCamPos, uCamR, uCamU, uCamF;
      uniform float uTg, uAspecto, uPxTela;
      uniform vec2 uParalaxe;
      uniform mat3 uCeuRot;
      in vec3 aCor;
      in float aMag;
      out vec3 vCor;
      ${GLSL_COMUM}
      ${GLSL_ONDA}
      ${GLSL_ATMOSFERA}

      void main() {
        vec3 d = position * uCeuRot;                     // galactico -> mundo (a inversa de uma rotacao)
        float z = dot(d, uCamF);
        alturaCamera = length(uCamPos) - 1.;
        olharVertical = dot(d, normalize(uCamPos));
        float tMeio = -dot(uCamPos, d);
        float b = sqrt(max(dot(uCamPos, uCamPos) - tMeio * tMeio, 0.));
        bool fora = z < .05 || (tMeio > 0. && b < 1.);  // atras da camera, ou atras do planeta

        // quanto clarao ha neste lugar do ceu: e ele que decide ate que magnitude se ve
        float veu;
        clarao(uCamPos, d, b, tMeio, 1e9, false, 0., veu);
        float limite = mix(-1.8, 12.5, olhoAberto(normalize(uCamPos + d * tMeio))) - 2.5 * log(1. + veu * 55.) / 2.3026;
        float vis = 1. - smoothstep(limite - .9, limite + .9, aMag);

        // brilho: a escala real (cada 2,5 magnitudes = 10 vezes) comprimida, para as fracas tambem existirem
        float I = .15 * pow(10., -.30 * (aMag - 6.));
        // perto do horizonte a estrela atravessa o ar: avermelha, enfraquece e cintila
        vec3 ar = transmiteCeu(b);
        float semente = fract(position.x * 91.7 + position.y * 57.3 + position.z * 33.1);
        I *= 1. + (.10 + exp(-(b - 1.) / .03) * .45) * sin(uTempo * (2.2 + 5. * semente) + semente * 60.);

        vCor = aCor * ar * I * vis;
        float raio = 1.0 + .42 * clamp(log2(1. + I * 2.), 0., 4.5);   // em pixels de CSS
        gl_PointSize = raio * 3.2 * uPxTela;
        vec2 ndc = vec2(dot(d, uCamR) / (uTg * uAspecto), dot(d, uCamU) / uTg) / max(z, .05);
        // (2026-12-02) profundidade: cada estrela num "andar" (sorteio fixo); as mais perto andam mais com o olhar e
        // as mais longe quase nada (a Via Lactea, no fundo, nao anda): o ceu deixa de ser uma foto chapada
        float perto = pow(fract(semente * 7.31 + .17), 2.2);
        ndc += uParalaxe * perto;
        gl_Position = (fora || vis <= 0.) ? vec4(2., 2., 2., 1.) : vec4(ndc, 0., 1.);
      }`,
    fragmentShader: /* glsl */ `
      in vec3 vCor;
      void main() {
        vec2 q = (gl_PointCoord - .5) * 3.2;             // q = distancia ao centro, em raios
        // o brilho cai a zero antes da beira do quadradinho: estrela forte nao pode mostrar o quadrado
        vec3 c = vCor * max(exp(-dot(q, q) * 2.1) - .0046, 0.);
      #ifdef SAIDA_DIRETA
        // sem faixa alta nao ha bloom: a estrela forte e contida antes, para continuar ponto e nao virar disco
        float pico = max(vCor.r, max(vCor.g, vCor.b));
        c = pow(1. - exp(-c / (1. + .55 * pico) * 1.4), vec3(1. / 2.2));
      #endif
        gl_FragColor = vec4(c, 1.);
      }`,
  });

  const pontos = new Points(geo, material);
  pontos.frustumCulled = false;
  pontos.renderOrder = 2;
  const tmp = new Vector3();

  return {
    pontos,
    receber(dados) {
      const v = new DataView(dados);
      const quantas = Math.min(Math.floor(dados.byteLength / BYTES), total - n);
      for (let i = 0; i < quantas; i++, n++) {
        const o = i * BYTES;
        tmp.set(v.getInt16(o, true), v.getInt16(o + 2, true), v.getInt16(o + 4, true)).normalize();
        dir.set([tmp.x, tmp.y, tmp.z], n * 3);
        cor.set(corDaEstrela(v.getUint8(o + 7) / 100 - 0.5), n * 3);
        mag[n] = v.getUint8(o + 6) / 20 - 2;
      }
      aDir.needsUpdate = true;
      aCor.needsUpdate = true;
      aMag.needsUpdate = true;
      geo.setDrawRange(0, n);
    },
    compor(estrela, ceu) {
      tmp.copy(estrela).applyMatrix3(ceu); // mundo -> galactico
      dir.set([tmp.x, tmp.y, tmp.z], 0);
      aDir.needsUpdate = true;
    },
  };
}
