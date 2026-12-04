// Junta planeta, ar e ceu num desenho so: para cada pixel, um raio sai da camera e ve o que ha la.
// Um desenho unico garante que a borda do planeta, o clarao e as estrelas concordem entre si, e nao ha malha:
// a borda sai lisa em qualquer tela e a conta e feita a partir da camera (raio da Terra = 1), sem perda de
// precisao. As estrelas do catalogo e os satelites entram por cima, como pontos.

import { Vector2,
  BufferAttribute, BufferGeometry, Matrix3, Mesh, ShaderMaterial, Vector3, Vector4, type IUniform, type Texture,
} from 'three';
import { frioDe, GLSL_ONDA, type EstadoDoApagar } from './apagar';
import { GLSL_ATMOSFERA } from './atmosfera';
import type { Camara, Quadro } from './camera';
import { GLSL_CEU } from './ceu';
import { GLSL_COMUM, VERTICE_DE_TELA } from './glsl';
import { GLSL_PLANETA, GLSL_PLANETA_BASE } from './planeta';
import type { Nivel } from './qualidade';
import { CEU, PERTO_UV, REGIAO_UV } from './regiao';
import { GLSL_REVELAR } from './revelacao';

export function trianguloDeTela(): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  return g;
}

/** As texturas da cena. As pesadas chegam depois do primeiro quadro e trocam de lugar com as leves. */
export interface TexturasDaCena {
  luzes: Texture;
  nuvens: Texture;
  relevo: Texture;
  luzesPerto: Texture;
  nuvensPerto: Texture;
  relevoPerto: Texture;
  chao: Texture;
  chaoPerto: Texture;
  brilho: Texture;
  ceuFundo: Texture;
  viaLactea: Texture | null;
}

/** O nome do uniforme de cada textura. */
const UNIFORME: Record<keyof TexturasDaCena, string> = {
  luzes: 'tLuzes', nuvens: 'tNuvens', relevo: 'tRelevo', luzesPerto: 'tLuzesPerto', nuvensPerto: 'tNuvensPerto',
  relevoPerto: 'tRelevoPerto', chao: 'tChao', chaoPerto: 'tChaoPerto', brilho: 'tBrilho', ceuFundo: 'tCeuFundo', viaLactea: 'tViaLactea',
};

export interface Cena {
  malha: Mesh;
  /** Os uniformes sao compartilhados com as estrelas, os satelites e a revelacao. */
  uniformes: Record<string, IUniform>;
  receber(tex: Partial<TexturasDaCena>): void;
  medir(q: Quadro, alturaPx: number, pxTela: number): void;
  ajustar(cam: Camara, e: EstadoDoApagar, tempo: number): void;
  /** Os defines do desenho (o pre-calculo, pronto.ts, compila com os mesmos). */
  defines: Record<string, number>;
}

/**
 * @param direto true quando a placa nao desenha em meia precisao: a cena ja sai com a curva de filme
 *   aplicada, direto na tela (sem faixa alta e sem bloom, mas com a mesma cor).
 * @param mascara conferencia (?mascara na URL): desenha so terra branca e mar preto, para medir num print
 *   quanto da terra esta coberto de luz
 */
export function criarCena(tex: TexturasDaCena, nivel: Nivel, direto: boolean, mascara = false): Cena {
  const u: Record<string, IUniform> = {
    uCamPos: { value: new Vector3() },
    uCamR: { value: new Vector3() },
    uCamU: { value: new Vector3() },
    uCamF: { value: new Vector3() },
    uTg: { value: 0.466 },
    uAspecto: { value: 1.6 },
    uPx: { value: 0.001 },
    uPxTela: { value: 1 },
    uParalaxe: { value: new Vector2() },   // (2026-12-02) o quanto as estrelas de perto andam a mais com o olhar
    uTempo: { value: 0 },
    uRegiao: { value: new Vector4(...REGIAO_UV) },
    uPerto: { value: new Vector4(...PERTO_UV) },
    uTemFaixa: { value: tex.viaLactea ? 1 : 0 },
    uLodCeu: { value: 0 },
    uFrente: { value: -2 },
    uOnda: { value: new Vector3(1, 0, 0) },
    uCeuRot: { value: new Matrix3() },
    uAdapta: { value: 0 },
    uLuzFria: { value: new Vector3(0, 1, 0) },
    // o que ja vem calculado (pronto.ts): embutir.ts poe as texturas antes do primeiro quadro
    tProntoRelevo: { value: null }, tProntoRelevoPerto: { value: null }, tProntoNuvem: { value: null }, tProntoNuvemPerto: { value: null },
    uFrio: { value: 0 },
    // revelacao (usado aqui so na saida direta)
    uExposicao: { value: 1 },
    // a travessia das nuvens na subida (x: quanto, y: o voo em s, z: raio, w: luz da cidade por baixo); ver revelacao.ts
    uVeu: { value: new Vector4(0, 0, 0, 0) },
    // estrelas cadentes na alta atmosfera: A = ponto de partida (xyz) e progresso (w, fora de 0..1 = apagada);
    // B = o trecho que ela percorre (xyz) e o brilho (w). Quem sorteia e embutir.ts (2026-11-24)
    uMetA: { value: [new Vector4(0, 0, 0, -1), new Vector4(0, 0, 0, -1)] },
    uMetB: { value: [new Vector4(), new Vector4()] },
  };
  for (const [papel, nome] of Object.entries(UNIFORME)) u[nome] = { value: tex[papel as keyof TexturasDaCena] ?? tex.ceuFundo };

  const defines: Record<string, number> = {
    AMOSTRAS_CLARAO: nivel.amostrasClarao,
    PASSOS_RELEVO: nivel.passosRelevo,
    PASSOS_NUVEM: nivel.passosNuvem,
    PASSOS_SOMBRA: nivel.passosSombra,
    LAMPADAS: nivel.lampadas,
    FATIAS_AR: nivel.fatiasAr,
  };
  if (nivel.detalheFino) defines.DETALHE_FINO = 1;
  if (nivel.relevoNuvem) defines.RELEVO_NUVEM = 1;
  if (direto) defines.SAIDA_DIRETA = 1;
  if (mascara) defines.MASCARA = 1;
  // le relevo, sombras e altura das nuvens ja calculados (pronto.ts). ?semPronto: a conta antiga, para comparar
  if (!new URLSearchParams(location.search).has('semPronto')) defines.PRONTO = 1;

  const material = new ShaderMaterial({
    uniforms: u,
    defines,
    depthTest: false,
    depthWrite: false,
    vertexShader: VERTICE_DE_TELA,
    fragmentShader: /* glsl */ `
      uniform vec3 uCamPos, uCamR, uCamU, uCamF;
      uniform float uTg, uAspecto, uPx;
      uniform vec4 uMetA[2], uMetB[2];
      in vec2 vNdc;
      in vec2 vUv;
      ${GLSL_COMUM}
      ${GLSL_ONDA}
      ${GLSL_ATMOSFERA}
      ${GLSL_PLANETA_BASE}
      ${GLSL_PLANETA}
      ${GLSL_CEU}
      #ifdef SAIDA_DIRETA
      ${GLSL_REVELAR}
      #endif

      // Estrela cadente: um risco curto e rapido a ~100 km de altura, visto de cima (sobre o planeta) ou de lado
      // (contra o ceu, perto da borda). A distancia do raio do pixel ate o trecho da cabeca a cauda vira brilho.
      vec3 meteoros(vec3 o, vec3 d, float tMax) {
        vec3 s = vec3(0.);
        for (int i = 0; i < 2; i++) {
          float prog = uMetA[i].w;
          if (prog <= 0. || prog >= 1.) continue;
          vec3 cabeca = uMetA[i].xyz + uMetB[i].xyz * prog;
          vec3 cauda = uMetA[i].xyz + uMetB[i].xyz * max(prog - .42, 0.);
          vec3 u = cabeca - cauda;
          vec3 w = o - cauda;
          float b = dot(d, u), c = max(dot(u, u), 1e-12), d1 = dot(d, w), e = dot(u, w);
          float v = clamp((e - d1 * b) / max(c - b * b, 1e-12), 0., 1.);
          float t = v * b - d1;
          if (t <= 0. || t > tMax) continue;
          float dist = length(w + t * d - v * u);
          float largura = uPx * t * 1.15;
          float x = dist / largura;
          float aceso = smoothstep(0., .12, prog) * (1. - smoothstep(.62, 1., prog));
          s += vec3(.90, 1., .86) * (exp(-x * x) * 2.2 + exp(-x * x * .06) * .10) * v * v * aceso * uMetB[i].w;
        }
        return s;
      }

      void main() {
        vec3 d = normalize(uCamF + uCamR * (vNdc.x * uTg * uAspecto) + uCamU * (vNdc.y * uTg));
        alturaCamera = length(uCamPos) - 1.;
        olharVertical = dot(d, normalize(uCamPos));
        float tMeio = -dot(uCamPos, d);                       // distancia ate o ponto do raio mais perto do centro
        float b = sqrt(max(dot(uCamPos, uCamPos) - tMeio * tMeio, 0.));
        float fino = uPx * max(tMeio, 0.);                    // tamanho de um pixel la na borda do planeta
        float cob = tMeio > 0. ? 1. - smoothstep(1. - fino, 1. + fino, b) : 0.;   // quanto do pixel e planeta
        vec3 limbo = normalize(uCamPos + d * tMeio);
        float bDentro = min(b, 1.);
        float tChao = tMeio - sqrt(1. - bDentro * bDentro);
        // o ponto existe para todo pixel (fora do disco, e o do horizonte): as derivadas dos mapas ficam lisas
        vec3 p = normalize(uCamPos + d * tChao);

        vec3 cor = vec3(0.);
        float veu;
        if (cob > 0.) {
          float mu = max(dot(p, -d), 0.);
          vec3 chao = planeta(p, -d, fino, uPx * tChao);
        #ifndef MASCARA
          chao += clarao(uCamPos, d, bDentro, tMeio, tChao, true, mu, veu);
        #endif
          cor += chao * cob;
        }
      #ifndef MASCARA
        if (cob < 1.) {
          float bFora = max(b, 1.);
          vec3 luz = clarao(uCamPos, d, bFora, tMeio, 1e9, false, 0., veu);
          // a Via Lactea perde para o clarao (onde ele ainda existe) e abre quando o olho acostuma
          float olho = olhoAberto(limbo);
          vec3 ceu = viaLactea(d) * smoothstep(.10, 1., olho) * olho * exp(-veu * 26.) * transmiteCeu(bFora);
          // onde o clarao quente ainda manda, o azul do ar cede (os dois somados dariam roxo)
          ceu += arNoCeu(bFora, limbo, d) * exp(-veu * 9.) + luminescencia(bFora, 2., fino);
          cor += (ceu + luz) * (1. - cob);
        }
      #endif
      #ifndef MASCARA
        cor += meteoros(uCamPos, d, cob > .5 ? tChao : 1e9);
      #endif
      #ifdef SAIDA_DIRETA
        cor = revelar(cor, gl_FragCoord.xy, vUv);
      #endif
        gl_FragColor = vec4(cor, 1.);
      }`,
  });
  const malha = new Mesh(trianguloDeTela(), material);
  malha.frustumCulled = false;
  malha.renderOrder = 1;

  return {
    malha,
    uniformes: u,
    defines,
    receber(t) {
      for (const [papel, textura] of Object.entries(t)) {
        if (!textura) continue;
        u[UNIFORME[papel as keyof TexturasDaCena]].value = textura;
        if (papel === 'viaLactea') u.uTemFaixa.value = 1;
      }
    },
    medir(q, alturaPx, pxTela) {
      u.uOnda.value.copy(q.partida);
      u.uCeuRot.value.copy(q.ceu);
      u.uLuzFria.value.copy(q.luzFria);
      u.uPx.value = (2 * q.tg) / alturaPx;
      u.uPxTela.value = pxTela;
      // quantos pontos do mapa da faixa cabem num pixel da tela (em potencias de 2)
      const imagem = (u.tViaLactea.value as Texture).image as { width?: number } | null;
      const largura = imagem?.width ?? 2276;
      const anguloDoPonto = ((2 * CEU.faixaLonGraus * Math.PI) / 180) / largura;
      u.uLodCeu.value = Math.max(0, Math.log2(u.uPx.value / anguloDoPonto));
    },
    ajustar(cam, e, tempo) {
      u.uCamPos.value.copy(cam.pos);
      u.uCamR.value.copy(cam.direita);
      u.uCamU.value.copy(cam.cima);
      u.uCamF.value.copy(cam.frente);
      u.uTg.value = cam.tg;
      u.uAspecto.value = cam.aspecto;
      u.uTempo.value = tempo;
      u.uFrente.value = e.frente;
      u.uAdapta.value = e.adapta;
      // a luz fria existe desde o comeco (nada fica preto) e passa a mandar conforme as cidades caem
      u.uFrio.value = frioDe(e.valor);
      u.uExposicao.value = 1 + 0.1 * e.valor;
    },
  };
}
