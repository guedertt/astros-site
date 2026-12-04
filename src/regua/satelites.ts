// Satelites: pontos pequenos e raros que cruzam o quadro em linha reta, devagar. Sao a regua de tamanho que o
// Gabriel pediu ("coisas de tamanho conhecido"): um ponto que leva dez segundos para atravessar a tela diz o
// quanto o resto e grande, e o ceu deixa de ser uma imagem parada.
//
// Cada satelite voa numa orbita circular propria, um pouco acima ou abaixo da camera. A conta e feita no
// shader a partir do tempo: nao ha estado para guardar, e o endereco congelado (?apaga=) mostra sempre o mesmo.
// O brilho pisca devagar (o satelite gira e um painel devolve a luz): e o que o separa de uma estrela.

import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Points, ShaderMaterial, Vector3, Vector4, type IUniform,
} from 'three';
import { ALTITUDE, criarCamara, posicionar, type Quadro } from './camera';

/** Quantos satelites existem. Em cada instante, no maximo um ou dois estao no quadro. */
const QUANTOS = 4;

export interface Satelites {
  pontos: Points;
  ajustar(tempo: number, q: Quadro): void;
}

/**
 * @param marcar desenha um anel grande em volta de cada satelite (?marcar na URL): serve para provar num print
 *   onde eles estao, ja que sao pontos de 2 pixels
 */
export function criarSatelites(uniformes: Record<string, IUniform>, direto: boolean, marcar = false): Satelites {
  // cada satelite: um numero de sorteio (posicao) e a fase da orbita; a orbita sai disso no shader
  const sorte = new Float32Array((QUANTOS + 1) * 3);
  for (let i = 0; i < QUANTOS; i++) sorte.set([i / QUANTOS, (i * 0.618034) % 1, (i * 0.381966 + 0.27) % 1], i * 3);
  // o ultimo ponto e o satelite principal (2026-11-25, Guilherme: "um satelite tambem"): ele atravessa o ceu do quadro
  // final, devagar, a cada ~40 s, maior que os outros e com o painel dando um brilho de vez em quando
  sorte.set([-1, 0, 0], QUANTOS * 3);
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(sorte, 3));

  const u = {
    ...uniformes,
    uPartida: { value: new Vector3(1, 0, 0) },
    uRumo: { value: new Vector3(0, 1, 0) },
    uTempoSat: { value: 0 },
    uHeroi: { value: new Vector4(0, 0, 0, 0) },
  };
  // o caminho do principal e marcado na camera do quadro final (apaga 1): da esquerda para a direita, no alto do ceu
  const fim = criarCamara();
  let quadroDoFim: Quadro | null = null;
  const dirHeroi = new Vector3();
  const material = new ShaderMaterial({
    uniforms: u,
    defines: { ...(direto ? { SAIDA_DIRETA: 1 } : {}), ...(marcar ? { MARCAR: 1 } : {}) },
    depthTest: false,
    depthWrite: false,
    blending: AdditiveBlending,
    transparent: true,
    vertexShader: /* glsl */ `
      uniform vec3 uCamPos, uCamR, uCamU, uCamF, uPartida, uRumo;
      uniform float uTg, uAspecto, uPxTela, uTempoSat, uFrio;
      uniform vec4 uHeroi;
      out float vBrilho;
      void main() {
        if (position.x < -.5) {
          // o satelite principal: a posicao e o brilho vem prontos (ajustar, abaixo)
          vec3 rel = uHeroi.xyz - uCamPos;
          float dist = length(rel);
          vec3 d = rel / max(dist, 1e-6);
          float z = dot(d, uCamF);
          float tMeio = -dot(uCamPos, d);
          float b = sqrt(max(dot(uCamPos, uCamPos) - tMeio * tMeio, 0.));
          bool tapado = tMeio > 0. && tMeio < dist && b < 1.;
          vBrilho = uHeroi.w * (.6 + .4 * uFrio);
          gl_PointSize = 6. * uPxTela;
          vec2 ndc = vec2(dot(d, uCamR) / (uTg * uAspecto), dot(d, uCamU) / uTg) / max(z, .05);
          gl_Position = (z < .05 || tapado || uHeroi.w <= 0.) ? vec4(2., 2., 2., 1.) : vec4(ndc, 0., 1.);
          return;
        }
        // a orbita: um circulo inclinado em relacao ao voo da camera, de raio proprio
        vec3 lado = normalize(cross(uRumo, uPartida));
        float inclina = (position.x - .5) * 2.4 + .35;                         // cruza o voo em diagonal
        vec3 rumo = normalize(uRumo * cos(inclina) + lado * sin(inclina));
        float raio = 1. + ${ALTITUDE.toFixed(4)} * (.55 + 1.3 * position.y);  // uns abaixo, outros acima da camera
        // cada um percorre o seu trecho de orbita (75 graus de arco, por cima da regiao do voo) em 1 a 2
        // minutos, some e recomeca: na tela, leva de 5 a 15 segundos para cruzar o quadro
        float volta = 70. + 60. * position.z;
        float ang = 1.3 * (fract(uTempoSat / volta + position.z * 3.7 + position.x) - .5);
        // a orbita passa perto do ponto de partida, deslocada para o lado
        vec3 base = normalize(uPartida + lado * (position.y - .5) * .16 + uRumo * .05);
        vec3 pos = (base * cos(ang) + normalize(rumo - base * dot(rumo, base)) * sin(ang)) * raio;

        vec3 rel = pos - uCamPos;
        float dist = length(rel);
        vec3 d = rel / dist;
        float z = dot(d, uCamF);
        // o planeta esta na frente?
        float tMeio = -dot(uCamPos, d);
        float b = sqrt(max(dot(uCamPos, uCamPos) - tMeio * tMeio, 0.));
        bool tapado = tMeio > 0. && tMeio < dist && b < 1.;
        // o painel devolve a luz de vez em quando; de perto ele e mais forte
        float pisca = .55 + .45 * sin(uTempoSat * (.9 + position.x) + position.z * 20.);
        pisca += 2.2 * pow(max(sin(uTempoSat * (.23 + .2 * position.y) + position.x * 9.), 0.), 24.);
        vBrilho = pisca * clamp(.16 / dist, .9, 5.) * (.6 + .4 * uFrio) * smoothstep(.65, .50, abs(ang));
      #ifdef MARCAR
        gl_PointSize = 44. * uPxTela;
      #else
        gl_PointSize = 4.2 * uPxTela;
      #endif
        vec2 ndc = vec2(dot(d, uCamR) / (uTg * uAspecto), dot(d, uCamU) / uTg) / max(z, .05);
        gl_Position = (z < .05 || tapado) ? vec4(2., 2., 2., 1.) : vec4(ndc, 0., 1.);
      }`,
    fragmentShader: /* glsl */ `
      in float vBrilho;
      void main() {
      #ifdef MARCAR
        vec2 q = (gl_PointCoord - .5) * 35.6;            // mesma escala do ponto normal, num quadrado maior
        float anel = smoothstep(1.6, 0., abs(length(q) - 14.));
        vec3 c = vec3(.86, .93, 1.) * vBrilho * max(exp(-dot(q, q) * 2.4) - .001, 0.) + vec3(1., .35, .1) * anel * 1.5;
      #else
        vec2 q = (gl_PointCoord - .5) * 3.4;
        vec3 c = vec3(.86, .93, 1.) * vBrilho * max(exp(-dot(q, q) * 2.4) - .001, 0.);
      #endif
      #ifdef SAIDA_DIRETA
        c = pow(1. - exp(-c * 1.4), vec3(1. / 2.2));
      #endif
        gl_FragColor = vec4(c, 1.);
      }`,
  });
  const pontos = new Points(geo, material);
  pontos.frustumCulled = false;
  pontos.renderOrder = 3;

  return {
    pontos,
    ajustar(tempo, q) {
      u.uTempoSat.value = tempo;
      u.uPartida.value.copy(q.partida);
      u.uRumo.value.copy(q.rumo);
      if (quadroDoFim !== q) { posicionar(fim, q, 1, 0); quadroDoFim = q; }
      // 30 s cruzando o ceu do quadro final, 10 s fora; a ~380 km da camera (um ponto que anda devagar, como de verdade)
      const f = (tempo % 40) / 30;
      const h = u.uHeroi.value;
      if (f >= 1) { h.w = 0; return; }
      const x = -1.25 + 2.5 * f, y = 0.5 + 0.14 * f;
      dirHeroi.copy(fim.frente).addScaledVector(fim.direita, x * fim.tg * fim.aspecto).addScaledVector(fim.cima, y * fim.tg).normalize();
      const pos = fim.pos.clone().addScaledVector(dirHeroi, 0.06);
      const brilho = 1.7 + 3.2 * Math.pow(Math.max(Math.sin(tempo * 0.85), 0), 40);   // o painel pega a luz
      h.set(pos.x, pos.y, pos.z, brilho);
    },
  };
}
