// A "revelacao": o caminho da cena ate a tela, como o de um filme.
//   1. A cena e desenhada em faixa alta (meia precisao, 16 bits por cor): o miolo de uma cidade vale 20, nao 1.
//   2. O que passa do branco vaza (bloom): reducoes sucessivas da imagem, cada uma borrada, somadas de volta.
//      E o halo largo e macio que faz luz parecer luz. O tamanho das reducoes nao cresce com a densidade da
//      tela: uma tela retina nao paga quatro vezes pelo mesmo halo.
//   3. Lente: franja de cor minima nas bordas e vinheta.
//   4. Curva de filme (ACES), cor graduada (sombras para o azul-tinta do contrato),
//      e ruido fino DEPOIS da curva: sem ele o degrade escuro vira faixas nos 8 bits da tela.
// Nada sai mais escuro que o "vazio" do contrato (#05070D) nem branco puro.
//
// Sem meia precisao (alguns celulares): a cena aplica o passo 4 nela mesma e vai direto para a tela (cena.ts).
// O bloom segue o metodo de reducao e ampliacao progressivas (Jimenez, "Next Generation Post Processing in
// Call of Duty: Advanced Warfare", SIGGRAPH 2014), o mesmo da biblioteca postprocessing; aqui escrito a mao
// para caber no desenho por raio e nao trazer dependencia.

import {
  Camera, CustomBlending, HalfFloatType, LinearFilter, Mesh, NoColorSpace, OneFactor, RGBAFormat, Scene,
  ShaderMaterial, Vector2, WebGLRenderTarget, type BufferGeometry, type IUniform, type WebGLRenderer,
} from 'three';
import { GLSL_COMUM, GLSL_VEU, VERTICE_DE_TELA } from './glsl';
import type { Nivel } from './qualidade';

/** Curva de filme, cor e grao. Precisa de GLSL_COMUM antes (hash12, uTempo). */
/** A noite fria e a escolhida (2026-11-24); ?cor=0 mostra a gradacao antiga, marrom. */
const FRIA = typeof location === 'undefined' || new URLSearchParams(location.search).get('cor') !== '0';

export const GLSL_REVELAR = /* glsl */ `
uniform float uExposicao;
${GLSL_VEU}
// vazio #05070D em luz linear: o piso do filme
const vec3 VAZIO = vec3(.0015, .0021, .0040);

// curva ACES (ajuste de Stephen Hill, a mesma do three.js; MIT)
vec3 RRTAndODTFit(vec3 v) { vec3 a = v * (v + .0245786) - .000090537; vec3 b = v * (.983729 * v + .4329510) + .238081; return a / b; }
vec3 curvaDeFilme(vec3 c) {
  const mat3 ENT = mat3(vec3(.59719, .07600, .02840), vec3(.35458, .90834, .13383), vec3(.04823, .01566, .83777));
  const mat3 SAI = mat3(vec3(1.60475, -.10208, -.00327), vec3(-.53108, 1.10813, -.07276), vec3(-.07367, -.00605, 1.07602));
  return clamp(SAI * RRTAndODTFit(ENT * c), 0., 1.);
}
vec3 paraTela(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }

vec3 revelar(vec3 c, vec2 pixel, vec2 uv) {
  // vinheta: o canto perde luz, o olho fica no meio
  vec2 q = uv - .5;
  c *= 1. - .34 * smoothstep(.30, .98, length(q) * 1.28);
  c = curvaDeFilme(max(c, 0.) * uExposicao / .6);
  // cor graduada: as sombras puxam para o azul-tinta do contrato e as altas ficam como estao. Com as cidades
  // acesas isso da o par ambar contra azul; com o ceu aberto, o quadro inteiro esfria.
  float lum = dot(c, vec3(.2126, .7152, .0722));
${FRIA ? `
  // noite fria (Guilherme, 2026-11-24, a mesma receita da cidade): o escuro e o meio perdem o marrom e vao para o
  // azul-noite; so o que acende (as cidades) continua quente
  // (2026-11-24, segunda volta: muito azul e cinza, sem vida): o escuro vira azul-noite saturado em vez de cinza, e
  // o que acende ganha forca e ouro
  // (terceira volta: o planeta continua muito azul): o escuro fica quase neutro, so um fio frio, e mais fundo; a
  // nuvem ao luar fica prata; o que acende fica ouro. Um pouco de contraste da a vida que faltava.
  c = mix(vec3(lum), c, mix(.55, 1.30, smoothstep(.08, .45, lum)));
  c *= mix(vec3(.80, .90, 1.16), vec3(1.14, 1.00, .80), smoothstep(.05, .50, lum));
  c = max(c, 0.);
  c = mix(c, c * c * (3. - 2. * min(c, 1.)), .22);` : `
  c *= mix(vec3(.84, .97, 1.17), vec3(1.), smoothstep(0., .38, lum));
  c = max(mix(vec3(lum), c, 1.08), 0.);`}
  c = veuDeNuvem(c, uv);
  // nem preto puro nem branco puro: do vazio do contrato a um branco levemente quente
  c = VAZIO + c * (vec3(.985, .972, .950) - VAZIO);
  c = paraTela(c);
  float n1 = hash12(pixel + fract(uTempo) * 61.);
  float n2 = hash12(pixel + 19. + fract(uTempo) * 37.);
  c += (n1 + n2 - 1.) / 255.;                              // desfaz as faixas (ruido triangular de 1 degrau)
  c += (n1 - .5) * .012 * (1. - .8 * lum);                 // grao: o escuro tem textura
  return c;
}
`;

export interface Revelacao {
  /** Onde a cena deve ser desenhada (null = direto na tela, sem faixa alta). */
  readonly alvo: WebGLRenderTarget | null;
  redimensionar(largura: number, altura: number): void;
  /** Leva o que esta no alvo ate a tela. */
  revelar(renderer: WebGLRenderer): void;
  /** Memoria de placa usada pelos alvos de desenho, em bytes. */
  memoria(): number;
}

/** Quanto da luz que passou do branco volta como halo (somados todos os niveis). */
const FORCA_DO_BLOOM = 0.6;

/** Sem faixa alta: a cena ja saiu pronta. */
export function revelacaoDireta(): Revelacao {
  return { alvo: null, redimensionar() {}, revelar() {}, memoria: () => 0 };
}

const novoAlvo = (): WebGLRenderTarget => new WebGLRenderTarget(4, 4, {
  type: HalfFloatType, format: RGBAFormat, colorSpace: NoColorSpace, depthBuffer: false, stencilBuffer: false,
  minFilter: LinearFilter, magFilter: LinearFilter, generateMipmaps: false,
});

/**
 * @param uniformes os uniformes da cena (a revelacao le uTempo e uExposicao de la)
 */
export function criarRevelacao(nivel: Nivel, uniformes: Record<string, IUniform>, passe: Passe): Revelacao {
  const cena = novoAlvo();
  const metade = novoAlvo(); // so usada em tela densa: tira a cena para a metade antes do bloom
  const niveis = Array.from({ length: nivel.bloom }, novoAlvo);
  let usaMetade = false;

  // Reducao: 13 leituras em volta do pixel (5 caixas sobrepostas). Na primeira, so o que passa do branco
  // entra, e cada caixa pesa menos quanto mais clara for: um ponto isolado muito forte nao vira "vagalume".
  const reduz = new ShaderMaterial({
    uniforms: { tEntrada: { value: null }, uPasso: { value: new Vector2() }, uPrimeira: { value: 0 } },
    depthTest: false, depthWrite: false,
    vertexShader: VERTICE_DE_TELA,
    fragmentShader: /* glsl */ `
      uniform sampler2D tEntrada;
      uniform vec2 uPasso;
      uniform float uPrimeira;
      in vec2 vUv;
      float brilho(vec3 c) { return dot(c, vec3(.2126, .7152, .0722)); }
      vec3 so_o_que_passa(vec3 c) {
        float l = brilho(c);
        float joelho = clamp(l - .85, 0., 1.);               // entra macio entre 0,85 e 1,35
        float passa = max(joelho * joelho * .5, l - 1.35);
        return c * passa / max(l, 1e-4);
      }
      vec3 le(vec2 d) { vec3 c = max(texture(tEntrada, vUv + d * uPasso).rgb, 0.); return uPrimeira > .5 ? so_o_que_passa(min(c, 64.)) : c; }
      vec3 caixa(vec3 a, vec3 b, vec3 c, vec3 d) {
        if (uPrimeira < .5) return (a + b + c + d) * .25;
        float wa = 1. / (1. + brilho(a)), wb = 1. / (1. + brilho(b)), wc = 1. / (1. + brilho(c)), wd = 1. / (1. + brilho(d));
        return (a * wa + b * wb + c * wc + d * wd) / (wa + wb + wc + wd);
      }
      void main() {
        vec3 a = le(vec2(-2., 2.)), b = le(vec2(0., 2.)), c = le(vec2(2., 2.));
        vec3 d = le(vec2(-2., 0.)), e = le(vec2(0., 0.)), f = le(vec2(2., 0.));
        vec3 g = le(vec2(-2., -2.)), h = le(vec2(0., -2.)), i = le(vec2(2., -2.));
        vec3 j = le(vec2(-1., 1.)), k = le(vec2(1., 1.)), l = le(vec2(-1., -1.)), m = le(vec2(1., -1.));
        vec3 s = caixa(j, k, l, m) * .5 + (caixa(a, b, d, e) + caixa(b, c, e, f) + caixa(d, e, g, h) + caixa(e, f, h, i)) * .125;
        gl_FragColor = vec4(s, 1.);
      }`,
  });

  // Ampliacao: filtro em tenda de 9 leituras, somado ao nivel de cima (mais fino).
  const amplia = new ShaderMaterial({
    uniforms: { tEntrada: { value: null }, uPasso: { value: new Vector2() }, uPeso: { value: 1 } },
    depthTest: false, depthWrite: false,
    blending: CustomBlending, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneFactor,
    vertexShader: VERTICE_DE_TELA,
    fragmentShader: /* glsl */ `
      uniform sampler2D tEntrada;
      uniform vec2 uPasso;
      uniform float uPeso;
      in vec2 vUv;
      vec3 le(vec2 d) { return texture(tEntrada, vUv + d * uPasso).rgb; }
      void main() {
        vec3 s = le(vec2(0.)) * 4. + (le(vec2(-1., 0.)) + le(vec2(1., 0.)) + le(vec2(0., -1.)) + le(vec2(0., 1.))) * 2.
          + le(vec2(-1., -1.)) + le(vec2(1., -1.)) + le(vec2(-1., 1.)) + le(vec2(1., 1.));
        gl_FragColor = vec4(s * (uPeso / 16.), 1.);
      }`,
  });

  const copia = new ShaderMaterial({
    uniforms: { tEntrada: { value: null } },
    depthTest: false, depthWrite: false,
    vertexShader: VERTICE_DE_TELA,
    fragmentShader: /* glsl */ `
      uniform sampler2D tEntrada;
      in vec2 vUv;
      void main() { gl_FragColor = vec4(max(texture(tEntrada, vUv).rgb, 0.), 1.); }`,
  });

  const fim = new ShaderMaterial({
    uniforms: {
      tCena: { value: cena.texture },
      tBloom: { value: niveis[0]?.texture ?? null },
      uBloom: { value: 0 },
      uTempo: uniformes.uTempo,
      uExposicao: uniformes.uExposicao,
      uVeu: uniformes.uVeu,
    },
    defines: nivel.aberracao ? { ABERRACAO: 1 } : {},
    depthTest: false, depthWrite: false,
    vertexShader: VERTICE_DE_TELA,
    fragmentShader: /* glsl */ `
      uniform sampler2D tCena, tBloom;
      uniform float uBloom;
      in vec2 vUv;
      ${GLSL_COMUM}
      ${GLSL_REVELAR}
      void main() {
        vec3 c;
      #ifdef ABERRACAO
        // a lente separa um pouco as cores longe do centro (contido: menos de 2 pixels no canto)
        vec2 q = vUv - .5;
        vec2 desvio = q * dot(q, q) * .0055;
        c = vec3(texture(tCena, vUv + desvio).r, texture(tCena, vUv).g, texture(tCena, vUv - desvio).b);
      #else
        c = texture(tCena, vUv).rgb;
      #endif
        c = max(c, 0.) + texture(tBloom, vUv).rgb * uBloom;
        gl_FragColor = vec4(revelar(c, gl_FragCoord.xy, vUv), 1.);
      }`,
  });

  // cada nivel de baixo (mais largo) pesa um pouco mais: o halo e largo e macio, nao um borrao curto
  const PESO = 1.18;
  let somaDosPesos = 0;
  for (let i = 0; i < niveis.length; i++) somaDosPesos += PESO ** i;
  fim.uniforms.uBloom.value = niveis.length ? FORCA_DO_BLOOM / somaDosPesos : 0;

  return {
    alvo: cena,
    redimensionar(largura, altura) {
      cena.setSize(largura, altura);
      // o primeiro nivel do bloom tem no maximo ~620 pontos de altura, seja qual for a densidade da tela
      let fator = 2;
      while (altura / fator > 620) fator *= 2;
      usaMetade = fator > 2;
      if (usaMetade) metade.setSize(Math.ceil(largura / 2), Math.ceil(altura / 2));
      let w = Math.max(2, Math.round(largura / fator));
      let h = Math.max(2, Math.round(altura / fator));
      for (const n of niveis) {
        n.setSize(w, h);
        w = Math.max(2, Math.round(w / 2));
        h = Math.max(2, Math.round(h / 2));
      }
    },
    revelar(renderer) {
      let fonte = cena;
      if (niveis.length) {
        if (usaMetade) {
          copia.uniforms.tEntrada.value = cena.texture;
          passe(renderer, copia, metade);
          fonte = metade;
        }
        for (let i = 0; i < niveis.length; i++) {
          reduz.uniforms.tEntrada.value = fonte.texture;
          reduz.uniforms.uPasso.value.set(0.5 / niveis[i].width, 0.5 / niveis[i].height);
          reduz.uniforms.uPrimeira.value = i === 0 ? 1 : 0;
          passe(renderer, reduz, niveis[i]);
          fonte = niveis[i];
        }
        for (let i = niveis.length - 2; i >= 0; i--) {
          amplia.uniforms.tEntrada.value = niveis[i + 1].texture;
          amplia.uniforms.uPasso.value.set(1 / niveis[i + 1].width, 1 / niveis[i + 1].height);
          amplia.uniforms.uPeso.value = PESO;
          passe(renderer, amplia, niveis[i]);
        }
      }
      passe(renderer, fim, null);
    },
    memoria() {
      let b = cena.width * cena.height * 8;
      if (usaMetade) b += metade.width * metade.height * 8;
      for (const n of niveis) b += n.width * n.height * 8;
      return b;
    },
  };
}

/** Desenha um material de tela cheia num alvo (ou na tela). */
export type Passe = (renderer: WebGLRenderer, material: ShaderMaterial, alvo: WebGLRenderTarget | null) => void;

export function criarPasse(triangulo: BufferGeometry): Passe {
  const cenaDoPasse = new Scene();
  const camera = new Camera();
  const quadro = new Mesh(triangulo);
  quadro.frustumCulled = false;
  cenaDoPasse.add(quadro);
  return (renderer, material, alvo) => {
    quadro.material = material;
    renderer.setRenderTarget(alvo);
    renderer.render(cenaDoPasse, camera);
  };
}
