// Plano 2: a parede de sites. Cada azulejo e o MESMO site generico, miniatura fiel.
// Aqui se fabrica a textura do azulejo (uma "foto" do site, tirada no tamanho da janela do visitante) e o
// trecho de shader que desenha a parede e, no fim dela, encolhe cada site ate virar um poste.

import { CanvasTexture, LinearMipmapLinearFilter, LinearFilter, SRGBColorSpace, ClampToEdgeWrapping } from 'three';
import { CSS_SITE, HTML_SITE } from './site-generico';

/** Desenha o site generico dentro de um SVG (HTML de verdade, mesma fonte e mesmo CSS da pagina). */
function fotografar(W: number, H: number, escala: number): Promise<HTMLCanvasElement> {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><foreignObject x="0" y="0" width="${W}" height="${H}">` +
    `<div xmlns="http://www.w3.org/1999/xhtml" style="width:${W}px;height:${H}px"><style>${CSS_SITE}</style>${HTML_SITE}</div>` +
    `</foreignObject></svg>`;
  return new Promise((ok, falhou) => {
    const img = new Image();
    img.onload = () => {
      const tela = document.createElement('canvas');
      tela.width = Math.round(W * escala);
      tela.height = Math.round(H * escala);
      const ctx = tela.getContext('2d');
      if (!ctx) return falhou(new Error('sem canvas 2d'));
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, tela.width, tela.height);
      ctx.drawImage(img, 0, 0, tela.width, tela.height);
      try {
        ctx.getImageData(0, 0, 1, 1); // se o navegador "sujou" a tela por seguranca, estoura aqui
        ok(tela);
      } catch (erro) {
        falhou(erro);
      }
    };
    img.onerror = () => falhou(new Error('o navegador nao desenhou o SVG do site'));
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
}

/** Reserva: se o navegador nao deixar fotografar o HTML, desenha o site a mao (mesmas cores e blocos). */
function desenharAMao(W: number, H: number, escala: number): HTMLCanvasElement {
  const tela = document.createElement('canvas');
  tela.width = Math.round(W * escala);
  tela.height = Math.round(H * escala);
  const c = tela.getContext('2d')!;
  const w = tela.width;
  const h = tela.height;
  const bloco = (cor: string, x: number, y: number, l: number, a: number) => { c.fillStyle = cor; c.fillRect(w * x, h * y, w * l, h * a); };
  bloco('#ffffff', 0, 0, 1, 1);
  bloco('#e5e7eb', 0, 0.062, 1, 0.002);
  bloco('#2563eb', 0.035, 0.02, 0.09, 0.025);
  bloco('#2563eb', 0.86, 0.012, 0.11, 0.04);
  bloco('#0f172a', 0.27, 0.15, 0.46, 0.05);
  bloco('#0f172a', 0.32, 0.215, 0.36, 0.05);
  bloco('#94a3b8', 0.3, 0.3, 0.4, 0.02);
  bloco('#2563eb', 0.4, 0.37, 0.09, 0.05);
  bloco('#2563eb', 0.51, 0.37, 0.09, 0.05);
  for (const x of [0.17, 0.4, 0.63]) { bloco('#eef2f7', x, 0.5, 0.2, 0.17); bloco('#dbeafe', x + 0.085, 0.52, 0.03, 0.045); }
  bloco('#2563eb', 0.46, 0.74, 0.08, 0.045);
  return tela;
}

export async function texturaDoSite(W: number, H: number, pr: number, anisotropia: number): Promise<CanvasTexture> {
  const escala = Math.min(pr, 2048 / Math.max(W, H), 2);
  let tela: HTMLCanvasElement;
  try {
    tela = await fotografar(W, H, escala);
  } catch (erro) {
    console.warn('Astros: azulejo desenhado a mao (o navegador nao fotografou o site).', erro);
    tela = desenharAMao(W, H, escala);
  }
  const t = new CanvasTexture(tela);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = ClampToEdgeWrapping;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = anisotropia;
  return t;
}

/**
 * GLSL: a parede. q = posicao na grade (1 celula = 1 site + vao). Devolve a cor (linear).
 * uMorfo 0 -> 1: o site encolhe para o centro da celula e vira um ponto de luz quente (o poste).
 */
export const GLSL_PAREDE = /* glsl */ `
uniform sampler2D tSite;
uniform float uMorfo;
uniform float uSombra;
uniform float uRetrato;

vec3 parede(vec2 q, vec2 ndc) {
  vec2 f = q - floor(q + .5);
  vec2 m = f * vec2(uAsp, 1.);
  float k = uMorfo * uMorfo * (3. - 2. * uMorfo);
  vec2 meio0 = vec2(uAsp, 1.) * (.5 / VAO);
  vec2 meio = mix(meio0, vec2(RAIO_POSTE), k);
  float canto = mix(0., RAIO_POSTE, k);
  vec2 dd = abs(m) - meio + canto;
  float sd = length(max(dd, 0.)) + min(max(dd.x, dd.y), 0.) - canto;
  float cob = 1. - smoothstep(-.5 * uPx, .5 * uPx, sd);

  vec2 uvT = m / meio * .5 + .5;
  vec2 gx = vec2(uPx / (2. * meio.x), 0.), gy = vec2(0., uPx / (2. * meio.y));
  vec3 site = textureGrad(tSite, uvT, gx, gy).rgb;

  // a luz da cena cai para o lado do texto: a parede e uma parede de telas no escuro, nao um fundo branco
  vec2 foco = mix(vec2(.9, -.12), vec2(.1, -.8), uRetrato);
  float lado = 1. - smoothstep(.45, 1.9, length((ndc - foco) * vec2(max(uAsp, 1.), max(1. / uAsp, 1.))));
  float luzCena = mix(1., mix(.04, 1., lado * lado), uSombra);
  site *= luzCena;

  // o brilho do poste nasce da cor do proprio site: ela esquenta e concentra
  float quente = smoothstep(.2, .9, uMorfo);
  vec3 luz = SODIO * BRILHO_POSTE * exp(-dot(m, m) / (2. * SIG_POSTE * SIG_POSTE) * .6);
  vec3 cor = mix(site, luz, quente);
  return mix(VAZIO, cor, cob);
}
`;
