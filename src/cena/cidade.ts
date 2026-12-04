// Plano 3: a cidade a noite vista de cima. Cada site da parede vira um poste; a grade dos sites vira a
// grade das ruas. A cidade e desenhada por conta (nao e imagem), entao nao pixela em zoom nenhum:
//   de perto  -> postes um a um, com a poca de luz no asfalto
//   no meio   -> ruas e avenidas como linhas de luz
//   de longe  -> a mancha de Sao Paulo, com o brilho REAL do mapa de luzes da NASA (o mesmo do planeta)
// O brilho real e tambem a "densidade" da cidade: onde o mapa e escuro, nao ha rua. Por isso a cidade
// desenhada e a mancha do planeta sao a mesma coisa, e a passagem nao tem corte.

import { Mesh, ShaderMaterial, Vector2, Vector4, type Texture } from 'three';
import { CELULA, RECORTE_SP_GRAUS, SAO_PAULO, type Chao } from './camera';
import { GLSL_COMUM } from './glsl';
import { GLSL_PAREDE } from './parede';
import { trianguloDeTela, VERTICE_DE_TELA } from './tela';

const GLSL_CIDADE = /* glsl */ `
uniform sampler2D tSP;
uniform vec4 uSPm;      // grade metrica -> uv do recorte de luzes de Sao Paulo
uniform float uCidade;  // 0 = postes todos iguais; 1 = cidade
uniform float uLonge;   // 0 = desenho; 1 = so o brilho real
uniform float uLiso;    // 0 = os bairros ainda aparecem na mancha; 1 = mancha lisa, igual a do planeta
uniform vec2 uRuas;     // de quantas em quantas celulas passa uma rua (x, y)
uniform vec2 uPasso;    // de quantas em quantas celulas ha poste: ao longo da rua vertical (x) e da horizontal (y)
uniform float uTempo;

// fracao do pixel coberta por faixas de largura l que se repetem a cada T (filtro exato: nao serrilha)
float faixas(float x, float T, float l, float w) {
  x += l * .5;
  float a = x - w * .5, b = x + w * .5;
  float ia = floor(a / T) * l + clamp(a - floor(a / T) * T, 0., l);
  float ib = floor(b / T) * l + clamp(b - floor(b / T) * T, 0., l);
  return (ib - ia) / w;
}

// Arterias: as estradas que saem do centro (as radiais de Sao Paulo) e um anel em volta.
// Devolve 0..1; meia = meia largura da pista, em celulas.
float arterias(vec2 m, float longe, float meia) {
  const float N = 9.;
  float th = atan(m.y, m.x);
  float s = floor(th * N / 6.2832 + .5);
  float sorte = hash12(vec2(mod(s + N, N), 3.7));
  float alvo = (s + (sorte - .5) * .55) * 6.2832 / N + (ruido(vec2(longe / 260., mod(s + N, N) * 7.1)) - .5) * .16;
  float radial = (1. - smoothstep(meia * .3, meia, abs(th - alvo) * longe)) * smoothstep(70., 240., longe);
  float raioAnel = 470. + 130. * ruido(m / max(longe, 1.) * 1.8 + 5.);
  float anel = 1. - smoothstep(meia * .3, meia, abs(longe - raioAnel));
  return max(radial, anel);
}

vec3 cidade(vec2 q) {
  vec2 esc = vec2(uAsp, 1.);
  vec2 m = q * esc;                                  // metros / 35
  float longe = length(m);

  // o brilho real em volta de Sao Paulo: borrado para servir de "densidade", nitido para a mancha de longe
  vec2 uvSP = uSPm.xy + m * uSPm.zw;
  float real = textureLod(tSP, uvSP, 1.6).r;

  // fora do miolo a grade entorta devagar, como bairro que cresceu sem regua
  vec2 torto = vec2(ruido(m / 240.), ruido(m / 240. + 31.7)) - .5;
  vec2 mw = m + torto * 70. * smoothstep(110., 800., longe) * uCidade;
  vec2 ql = mw / esc;

  // bairros mais e menos densos, vazios (parque, rio, morro) e o tipo de lampada de cada bairro
  float bairro = fbm2(m / 150. + 4.);
  float buraco = (1. - smoothstep(.24, .32, fbm2(m / 95. + 11.))) * smoothstep(40., 130., longe);
  float led = smoothstep(.42, .6, fbm2(m / 310. + 23.));
  vec3 corBairro = mix(SODIO, mix(SODIO, LED, .45), led * uCidade);
  // perto do centro (onde a parede de sites vira cidade) todo bairro e cheio; o contraste cresce para fora
  float contraste = mix(.42 + 1.15 * bairro, .12 + 1.6 * smoothstep(.25, .68, bairro), smoothstep(60., 260., longe));
  float dens = clamp(pow(real, .7) * mix(1., contraste, uCidade) * (1. - buraco * uCidade), 0., 1.);
  float via = arterias(m, longe, max(1.1, 1.5 * uPx)) * smoothstep(.04, .3, real) * uCidade;

  // ---- de perto: poste a poste ----
  vec3 perto = vec3(0.);
  float sig = max(SIG_POSTE, .8 * uPx);              // nunca menor que um pixel: senao a grade "bate" com a tela
  float conserva = (SIG_POSTE * SIG_POSTE) / (sig * sig);
  vec2 no = floor(ql + .5);
  if (uPx < .62) {
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 id = no + vec2(float(i), float(j));
      float h = hash12(id), h2 = hash12(id + 71.3), h3 = hash12(id + 133.7);
      bool rv = mod(id.x, uRuas.x) == 0., rh = mod(id.y, uRuas.y) == 0.;
      // avenida: uma rua em cada quatro ou cinco, sem ritmo certo (duas series que nao casam: 7 e 11)
      float kx = id.x / uRuas.x, ky = id.y / uRuas.y;
      bool avV = rv && (mod(kx, 7.) == 0. || mod(kx + 3., 11.) == 0.) && ruido(vec2(id.y / 45., kx * 3.1)) > .4;
      bool avH = rh && (mod(ky, 7.) == 0. || mod(ky + 3., 11.) == 0.) && ruido(vec2(id.x * uAsp / 45., ky * 5.3)) > .4;
      bool av = avV || avH;   // a avenida existe em trechos: ninguem rasgou a cidade de ponta a ponta
      // nem toda rua atravessa todo quarteirao: some um trecho aqui e ali
      if (rv && hash12(vec2(id.x, floor(id.y / (uRuas.y * 4.))) + 5.1) < .2) rv = false;
      if (rh && hash12(vec2(floor(id.x / (uRuas.x * 4.)), id.y) + 9.3) < .2) rh = false;
      // ao longo da rua, um poste a cada duas celulas mais ou menos (nos dois sentidos)
      if (rv && !rh && mod(id.y, uPasso.x) != 0.) rv = false;
      if (rh && !rv && mod(id.x, uPasso.y) != 0.) rh = false;
      bool rua = rv || rh;
      // avenida forte e clara, rua com a lampada do bairro, miolo de quadra com uma janela ou outra
      float peso = av ? 1.7 : rua ? (.55 + .7 * h) : (h < .26 ? .08 : 0.);
      vec3 cor = av ? mix(LED, SODIO, .25) : (h2 > .95 ? vec3(.80, .92, 1.) : corBairro * (.85 + .3 * h3));
      float existe = step(h2 * (av ? .5 : 1.), dens * 1.15);
      peso = mix(1., peso * existe, uCidade);
      cor = mix(SODIO, cor, uCidade);
      vec2 fora = (vec2(h, h3) - .5) * (av ? .1 : .34) * uCidade;      // poste nenhum esta no prumo
      vec2 d = (id - ql) * esc + fora;
      float tremor = 1. + .07 * sin(uTempo * (2. + 5. * h) + h * 40.);
      float r2 = dot(d, d);
      perto += cor * peso * tremor * BRILHO_POSTE * conserva * exp(-r2 / (2. * sig * sig));
      // a poca de luz no asfalto embaixo do poste de rua
      float chao = (av || rua) ? existe : 0.;
      perto += corBairro * vec3(1., .8, .58) * chao * uCidade * .085 * exp(-r2 / .2);
    }
  }
  perto += mix(LED, SODIO, .3) * via * .22;

  // ---- no meio: as ruas viram textura; so as avenidas e as arterias continuam linhas ----
  float l = max(.25, 2. * uPx);
  float e0 = 6.283 * SIG_POSTE * SIG_POSTE * BRILHO_POSTE;      // energia de um poste
  float Tx = uRuas.x * uAsp, Ty = uRuas.y;
  float macio = smoothstep(.3, .95, uPx), macioAv = smoothstep(1.6, 5., uPx);
  float rv = mix(faixas(mw.x, Tx, l, uPx) / l, 1. / Tx, macio) / uPasso.x;
  float rh = mix(faixas(mw.y, Ty, l, uPx) / l, 1. / Ty, macio) / (uAsp * uPasso.y);
  float avx = (faixas(mw.x, Tx * 7., l, uPx) + faixas(mw.x + 3. * Tx, Tx * 11., l, uPx)) / l;
  float avy = (faixas(mw.y, Ty * 7., l, uPx) + faixas(mw.y + 3. * Ty, Ty * 11., l, uPx)) / l;
  // a avenida nao brilha igual de ponta a ponta
  avx *= smoothstep(.36, .44, ruido(vec2(mw.y / 45., floor(mw.x / Tx + .5) * 3.1))) * (.5 + ruido(vec2(mw.y / 9., floor(mw.x / Tx + .5) * 3.1)));
  avy *= smoothstep(.36, .44, ruido(vec2(mw.x / 45., floor(mw.y / Ty + .5) * 5.3))) * (.5 + ruido(vec2(mw.x / 9., floor(mw.y / Ty + .5) * 5.3)));
  float av = mix(avx, .234 / Tx, macioAv) + mix(avy, .234 / Ty, macioAv) / uAsp;
  // cada quarteirao tem o seu brilho, e ha um grao por cima: e o que faz parecer cidade e nao malha
  float quadra = mix(1., .15 + 1.7 * hash12(floor(mw / vec2(Tx, Ty))), 1. - smoothstep(.7, 2.4, uPx));
  float grao = mix(1., .4 + 1.2 * ruido(mw / 2.6), 1. - smoothstep(1.2, 5., uPx));
  vec3 linhas = (corBairro * (rv + rh) * .8 * quadra * grao + mix(LED, SODIO, .45) * av * .8) * e0 * dens;
  // de longe cada pixel junta mais postes: a camera abre o diafragma aos poucos
  float abre = smoothstep(-.9, 1.4, log(uPx));
  linhas *= mix(1., 3.4, abre);
  linhas += mix(LED, SODIO, .3) * via * mix(.22, .5, abre);

  vec3 cor = mix(perto, linhas, smoothstep(.3, .6, uPx));
  // o clarao que a cidade joga no proprio ar
  cor += corBairro * vec3(1., .8, .62) * dens * dens * .012 * uCidade * (1. + abre);
  // ---- de longe: o brilho real (o mesmo mapa do planeta), com um resto do desenho dos bairros ----
  float nitido = textureLod(tSP, uvSP, mix(1., 0., uLiso)).r;
  vec3 mancha = corCidade(nitido) * mix(.3 + 1.4 * smoothstep(.25, .68, bairro), 1., uLiso);
  cor = mix(cor, mancha, uLonge);
  return VAZIO + cor;
}
`;

export interface AjusteDaCidade {
  /** 0 = site; 1 = poste. */
  morfo: number;
  /** 0 = postes iguais; 1 = cidade. */
  cidade: number;
  /** 0 = cidade desenhada; 1 = so o brilho real (igual ao planeta). */
  longe: number;
  /** 0 = a mancha ainda tem o desenho dos bairros; 1 = lisa. */
  liso: number;
  /** Exposicao das luzes vistas de longe (a mesma do planeta). */
  expo: number;
  /** Quanto a luz da cena cai para o lado do texto (so na parede). */
  sombra: number;
  /** Opacidade da camada inteira sobre o planeta. */
  alfa: number;
  tempo: number;
}

export interface Cidade {
  malha: Mesh;
  ajustar(chao: Chao, o: AjusteDaCidade): void;
  medir(W: number, H: number): void;
  /** Troca a foto do site (a janela mudou de tamanho) e descarta a antiga. */
  trocarSite(t: Texture): void;
  /** Entrega o recorte de luzes de Sao Paulo quando ele termina de carregar. */
  receberLuzes(sp: Texture): void;
}

export function criarCidade(tSite: Texture, tSP: Texture): Cidade {
  // grade metrica (alturas de celula, leste e norte) -> uv do recorte: o centro do recorte e Sao Paulo
  const grausPorCelula = (CELULA * 180) / Math.PI;
  const kx = grausPorCelula / Math.cos((SAO_PAULO.lat * Math.PI) / 180) / RECORTE_SP_GRAUS;
  const ky = grausPorCelula / RECORTE_SP_GRAUS;
  const u = {
    uA: { value: new Float32Array([1, 0, 0, 1]) },
    uB: { value: new Vector2() },
    uAsp: { value: 1.6 },
    uPx: { value: 0.001 },
    tSite: { value: tSite },
    tSP: { value: tSP },
    uSPm: { value: new Vector4(0.5, 0.5, kx, ky) },
    uMorfo: { value: 0 },
    uCidade: { value: 0 },
    uLonge: { value: 0 },
    uLiso: { value: 0 },
    uExpo: { value: 1 },
    uSombra: { value: 0 },
    uRetrato: { value: 0 },
    uRuas: { value: new Vector2(2, 3) },
    uPasso: { value: new Vector2(2, 1) },
    uTempo: { value: 0 },
    uAlfa: { value: 1 },
  };
  const material = new ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    vertexShader: VERTICE_DE_TELA,
    fragmentShader: /* glsl */ `
      uniform mat2 uA; uniform vec2 uB; uniform float uAsp; uniform float uPx; uniform float uAlfa;
      varying vec2 vNdc;
      ${GLSL_COMUM}
      ${GLSL_PAREDE}
      ${GLSL_CIDADE}
      void main() {
        vec2 q = uA * vNdc + uB;
        float troca = smoothstep(.7, 1., uMorfo);
        vec3 cor = troca < 1. ? parede(q, vNdc) : vec3(0.);
        if (troca > 0.) cor = mix(cor, cidade(q), troca);
        gl_FragColor = vec4(cor, uAlfa);
      }`,
  });
  const malha = new Mesh(trianguloDeTela(), material);
  malha.frustumCulled = false;
  malha.renderOrder = 2;

  return {
    malha,
    ajustar(chao, o) {
      u.uA.value.set(chao.a);
      u.uB.value.set(chao.b[0], chao.b[1]);
      u.uPx.value = chao.porPx;
      u.uMorfo.value = o.morfo;
      u.uCidade.value = o.cidade;
      u.uLonge.value = o.longe;
      u.uLiso.value = o.liso;
      u.uExpo.value = o.expo;
      u.uSombra.value = o.sombra;
      u.uAlfa.value = o.alfa;
      u.uTempo.value = o.tempo;
      malha.visible = o.alfa > 0.001;
    },
    medir(W, H) {
      const A = W / H;
      u.uAsp.value = A;
      u.uRetrato.value = W > H ? 0 : 1;
      // quadras de mais ou menos 3 celulas de altura para os dois lados
      u.uRuas.value.set(Math.max(1, Math.round(3 / A)), 3);
      u.uPasso.value.set(2, Math.max(1, Math.round(2 / A)));
    },
    trocarSite(t) {
      u.tSite.value.dispose();
      u.tSite.value = t;
    },
    receberLuzes(sp) {
      u.tSP.value = sp;
    },
  };
}
