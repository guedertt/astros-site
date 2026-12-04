// Junta planeta, ceu e estrela num desenho so: para cada pixel, um raio sai da camera e ve o que ha la.
// Um desenho unico garante que o clarao, a borda do planeta e as estrelas concordem entre si.

import { Matrix3, Mesh, ShaderMaterial, Vector3, Vector4, type PerspectiveCamera, type Texture } from 'three';
import { RECORTE_SP_GRAUS, SAO_PAULO, type Quadro } from './camera';
import { GLSL_CEU } from './ceu';
import { GLSL_ESTRELA } from './estrela';
import { GLSL_COMUM } from './glsl';
import { GLSL_PLANETA } from './planeta';
import { trianguloDeTela, VERTICE_DE_TELA } from './tela';

export interface TexturasDoEspaco {
  luzes: Texture;
  sp: Texture;
  base: Texture;
  ceu: Texture;
}

export interface AjusteDoEspaco {
  /** 0 = cidades acesas; 1 = apagadas. */
  apaga: number;
  /** Exposicao das luzes de cidade (a mesma da camada da cidade). */
  expo: number;
  /** 0..1: o clarao existe. */
  clarao: number;
  /** Exposicao do ceu (a Via Lactea "abre" quando o olho acostuma). */
  ceuGanho: number;
  /** Raio aparente da estrela do close, em radianos, e o quanto ela ja aparece. */
  estrelaRaio: number;
  estrelaVis: number;
  tempo: number;
}

export interface Espaco {
  malha: Mesh;
  ajustar(cam: PerspectiveCamera, o: AjusteDoEspaco): void;
  medir(q: Quadro, pr: number): void;
  /** Entrega as texturas pesadas quando terminam de carregar. */
  receber(tex: TexturasDoEspaco): void;
}

export function criarEspaco(tex: TexturasDoEspaco): Espaco {
  // uv do planeta -> uv do recorte de Sao Paulo
  const du = RECORTE_SP_GRAUS / 360;
  const dv = RECORTE_SP_GRAUS / 180;
  const u0 = (SAO_PAULO.lon + 180) / 360 - du / 2;
  const v0 = 0.5 + SAO_PAULO.lat / 180 - dv / 2;

  const u = {
    uCamPos: { value: new Vector3() },
    uCamR: { value: new Vector3() },
    uCamU: { value: new Vector3() },
    uCamF: { value: new Vector3() },
    uTg: { value: 0.414 },
    uAspecto: { value: 1.6 },
    uPxAng: { value: 0.001 },
    uTempo: { value: 0 },
    tLuzes: { value: tex.luzes },
    tSP: { value: tex.sp },
    tBase: { value: tex.base },
    tCeu: { value: tex.ceu },
    uSP: { value: new Vector4(u0, v0, 1 / du, 1 / dv) },
    uApaga: { value: 0 },
    uExpo: { value: 1 },
    uOnda: { value: new Vector3(1, 0, 0) },
    uSenDisco: { value: 0.7 },
    uCeuRot: { value: new Matrix3() },
    uCeuGanho: { value: 1 },
    uClarao: { value: 1 },
    uVeuEscala: { value: 1 },
    uEstrelaDir: { value: new Vector3(0, 1, 0) },
    uEstrelaRaio: { value: 0 },
    uEstrelaVis: { value: 0 },
  };

  let alturaPx = 900; // altura da tela em pixels fisicos, para as bordas sairem lisas

  const material = new ShaderMaterial({
    uniforms: u,
    depthTest: false,
    depthWrite: false,
    vertexShader: VERTICE_DE_TELA,
    fragmentShader: /* glsl */ `
      uniform vec3 uCamPos, uCamR, uCamU, uCamF;
      uniform float uTg, uAspecto, uTempo;
      uniform sampler2D tSP;
      varying vec2 vNdc;
      ${GLSL_COMUM}
      ${GLSL_PLANETA}
      ${GLSL_CEU}
      ${GLSL_ESTRELA}

      void main() {
        vec3 d = normalize(uCamF + uCamR * (vNdc.x * uTg * uAspecto) + uCamU * (vNdc.y * uTg));
        float tca = -dot(uCamPos, d);                       // distancia ate o ponto do raio mais perto do centro
        float d2 = dot(uCamPos, uCamPos) - tca * tca;
        float b = tca > 0. ? sqrt(max(d2, 0.)) : length(uCamPos) - tca;
        float fino = uPxAng * max(tca, 0.);                 // tamanho de um pixel la na borda do planeta
        float cob = tca > 0. ? 1. - smoothstep(1. - fino, 1. + fino, b) : 0.;
        vec3 limbo = normalize(uCamPos + d * tca);

        vec3 cor = vec3(0.);
        if (cob > 0.) {
          vec3 p = b < 1. ? uCamPos + d * (tca - sqrt(1. - b * b)) : limbo;
          cor = planeta(normalize(p), -d, fino) * cob;
        }
        if (cob < 1.) {
          float forca;
          float a = max(b - 1., 0.);
          vec3 luz = clarao(a, limbo, normalize(uCamPos), forca);
          float veu = dot(luz, vec3(.3, .5, .2));
          // as estrelas perdem para o brilho do ceu: as fracas somem primeiro
          vec3 ceu = max(viaLactea(d) - veu * 2.2, 0.) * (1. - .94 * smoothstep(0., .04, veu));
          vec4 e = estrela(d) * (1. - smoothstep(.004, .03, veu));
          ceu = ceu * (1. - e.a) + e.rgb;
          vec3 brilho = COR_BRILHO * luminescencia(b, true, fino) * .0030;
          // um resto de ar azul colado na borda
          vec3 ar = COR_AR * .012 * exp(-a / .006);
          cor += (ceu + luz + brilho + ar) * (1. - cob);
        }
        gl_FragColor = vec4(cor, 1.);
      }`,
  });
  const malha = new Mesh(trianguloDeTela(), material);
  malha.frustumCulled = false;
  malha.renderOrder = 1;

  return {
    malha,
    ajustar(cam, o) {
      u.uCamPos.value.copy(cam.position);
      u.uCamR.value.setFromMatrixColumn(cam.matrixWorld, 0);
      u.uCamU.value.setFromMatrixColumn(cam.matrixWorld, 1);
      u.uCamF.value.setFromMatrixColumn(cam.matrixWorld, 2).negate();
      const tg = Math.tan((cam.fov * Math.PI) / 360);
      u.uTg.value = tg;
      u.uAspecto.value = cam.aspect;
      u.uApaga.value = o.apaga;
      u.uExpo.value = o.expo;
      u.uClarao.value = o.clarao;
      u.uCeuGanho.value = o.ceuGanho;
      u.uEstrelaRaio.value = o.estrelaRaio;
      u.uEstrelaVis.value = o.estrelaVis;
      u.uTempo.value = o.tempo;
      u.uPxAng.value = (2 * tg) / alturaPx;
    },
    medir(q, pr) {
      alturaPx = q.H * pr;
      u.uOnda.value.copy(q.onda);
      u.uSenDisco.value = q.senDisco;
      u.uCeuRot.value.copy(q.ceu);
      u.uVeuEscala.value = Math.min(1, q.raioPx / q.H / 1.11);
      u.uEstrelaDir.value.copy(q.estrela);
    },
    receber(t) {
      u.tLuzes.value = t.luzes;
      u.tSP.value = t.sp;
      u.tBase.value = t.base;
      u.tCeu.value = t.ceu;
    },
  };
}
