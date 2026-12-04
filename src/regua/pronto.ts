// O que a Terra calcula uma vez, ao montar, em vez de a cada pixel a cada quadro.
//
// Por que (Guilherme, 2026-11-18, depois de perguntar como o igloo.inc fica bonito sem travar): o estudo de caso do
// igloo diz que o pesado e preparado antes e o navegador so mostra. Aqui o desenho da Terra (planeta.ts) refazia, em
// cada um dos ~2 milhoes de pixels, 60 vezes por segundo, contas que so dependem do lugar no mapa e da direcao da luz,
// e nao da camera: para onde a serra sobe, a sombra da serra, a sombra das nuvens no chao, a sombra da nuvem vizinha
// no topo de cada nuvem, a face virada para a luz e a altura do topo. Elas sao gravadas aqui em mapas, uma vez, com
// as MESMAS leituras de mapa do desenho (GLSL_PLANETA_BASE), e com mais passos do que o desenho podia pagar (a sombra
// da nuvem: 10 passos aqui, 2 ou 3 no quadro).
//
// Quatro mapas, como os de origem: relevo e nuvem, cada um na regiao inteira e no recorte de perto de Sao Paulo.
// Refeitos quando chega um mapa de origem melhor (nuvens e relevo da regiao chegam depois do primeiro quadro) e
// quando a luz muda de direcao (ela depende da proporcao da tela: camera.ts, medir).

import {
  Camera, ClampToEdgeWrapping, LinearFilter, LinearMipmapLinearFilter, Mesh, Scene, ShaderMaterial, Vector2, WebGLRenderTarget,
  type BufferGeometry, type IUniform, type Texture, type WebGLRenderer,
} from 'three';
import { GLSL_COMUM, VERTICE_DE_TELA } from './glsl';
import { GLSL_PLANETA_BASE } from './planeta';
import type { Passe } from './revelacao';

const COMUM_DO_ASSAR = /* glsl */ `
uniform vec3 uLuzFria;    // a direcao da luz (no desenho ela vem declarada em GLSL_ONDA)
uniform float uPerto01;   // 0 = mapa da regiao inteira, 1 = recorte de perto
uniform vec2 uTamAlvo;    // pontos do mapa que esta sendo gravado
in vec2 vUv;
vec2 llDoAlvo() { return uPerto01 < .5 ? uRegiao.xy + vUv / uRegiao.zw : uPerto.xy + vUv / uPerto.zw; }
// radianos de chao por ponto do mapa gravado (escolhe a copia macia dos mapas de origem, como o porPixel do desenho)
float raioPorPonto() { return uPerto01 < .5 ? 1. / (uRegiao.z * uTamAlvo.x) : 1. / (uPerto.z * uTamAlvo.x); }
void eixos(vec2 ll, out vec3 p, out vec3 leste, out vec3 norte, out vec2 porRaio) {
  p = vec3(cos(ll.y) * cos(ll.x), sin(ll.y), -cos(ll.y) * sin(ll.x));   // o inverso de lonLat (glsl.ts)
  leste = normalize(cross(vec3(0., 1., 0.), p));
  norte = cross(p, leste);
  porRaio = vec2(1. / max(cos(ll.y), .25), 1.);
}
float comprime(float x) { return .5 + .5 * x / (1. + abs(x)); }   // par de descomprime (planeta.ts)
`;

const F_RELEVO = /* glsl */ `
${GLSL_COMUM}
${GLSL_PLANETA_BASE}
${COMUM_DO_ASSAR}
// a altura so no mapa deste par (o desenho mistura os dois pelo noPerto; mistura os prontos do mesmo jeito)
float alturaSo(vec2 ll) {
  vec2 uv = uvRegiao(ll), up = (ll - uPerto.xy) * uPerto.zw;
  float v = uPerto01 < .5 ? textureLod(tRelevo, uv, 0.).r * naRegiao(uv) : textureLod(tRelevoPerto, up, 1.).r;
  return v * v * ALT_SERRA;   // (um return so: o compilador do Windows avisava "variavel talvez sem valor")
}
void main() {
  vec2 ll = llDoAlvo();
  vec3 p, leste, norte; vec2 porRaio; eixos(ll, p, leste, norte, porRaio);
  const float BASE = .00065;
  float hAqui = alturaSo(ll);
  float hL = alturaSo(ll + vec2(BASE, 0.) * porRaio), hO = alturaSo(ll - vec2(BASE, 0.) * porRaio);
  float hN = alturaSo(ll + vec2(0., BASE)), hS = alturaSo(ll - vec2(0., BASE));
  vec2 sobe = vec2(hL - hO, hN - hS) / (2. * BASE);
  float crista = hAqui - .25 * (hL + hO + hN + hS);
  vec2 paraLuz = normalize(vec2(dot(uLuzFria, leste), dot(uLuzFria, norte)) + 1e-5) * porRaio;
  float sombraSerra = 1. - .85 * smoothstep(0., .00030, alturaSo(ll + paraLuz * .0011) - hAqui - .00025);
  gl_FragColor = vec4(comprime(sobe.x), comprime(sobe.y), comprime(crista * 1500.), sombraSerra);
}`;

const F_NUVEM = /* glsl */ `
${GLSL_COMUM}
${GLSL_PLANETA_BASE}
${COMUM_DO_ASSAR}
float nuvemSo(vec2 ll, float borrao, float porPixel) {
  vec2 uv = uvRegiao(ll), up = (ll - uPerto.xy) * uPerto.zw;
  float nR = log2(max(porPixel * uRegiao.z * float(textureSize(tNuvens, 0).x), 1.)) + borrao;
  float nP = log2(max(porPixel * uPerto.z * 2048., 1.)) + borrao + .8;
  return uPerto01 < .5 ? textureLod(tNuvens, uv, nR).r * naRegiao(uv) : textureLod(tNuvensPerto, up, nP).r;
}
// a mesma conta de sombraDeNuvem (planeta.ts), com 10 passos: aqui ela e feita uma vez so
float sombraSo(vec2 ll, float h, vec2 paraLuz, float tanLuz, float porPixel) {
  float alcance = min((NUVEM_TOPO - h) / tanLuz, .030);
  float s = 0.;
  for (int j = 0; j < 10; j++) {
    float d = alcance * (float(j) + .5) / 10.;
    float n = nuvemSo(ll + paraLuz * d, 1.4, porPixel);
    s = max(s, smoothstep(0., .0010, topoNuvem(n) - (h + d * tanLuz)) * smoothstep(.10, .30, n));
  }
  return s;
}
void main() {
  vec2 ll = llDoAlvo();
  vec3 p, leste, norte; vec2 porRaio; eixos(ll, p, leste, norte, porRaio);
  float porPixel = raioPorPonto();
  float sinLuz = dot(p, uLuzFria);
  float tanLuz = max(sinLuz, .05) / sqrt(max(1. - sinLuz * sinLuz, 1e-4));
  vec2 paraLuz = normalize(vec2(dot(uLuzFria, leste), dot(uLuzFria, norte)) + 1e-5) * porRaio;
  float n = nuvemSo(ll, .5, porPixel);
  float topo = topoNuvem(nuvemSo(ll, 1.8, porPixel));          // a leitura macia da busca: cabeca redonda
  float noChao = sombraSo(ll, 0., paraLuz, tanLuz, porPixel);
  float noTopo = sombraSo(ll, topo + .0004, paraLuz, tanLuz, porPixel);
  float face = clamp(.85 + (n - nuvemSo(ll + paraLuz * .0016, 1.6, porPixel)) * 1.5, .45, 1.45);
  gl_FragColor = vec4(noChao, noTopo, face - .45, (topo - NUVEM_BASE) / (NUVEM_TOPO - NUVEM_BASE));
}`;

type Papel = 'relevo' | 'relevoPerto' | 'nuvem' | 'nuvemPerto';

export interface Pronto {
  /** As texturas que o desenho le (uniformes tPronto...). */
  readonly texturas: Record<Papel, Texture>;
  /** Monta os dois shaders do assar sem travar a pagina (a placa compila em paralelo). */
  preparar(renderer: WebGLRenderer, geometria: BufferGeometry): Promise<void>;
  /** Grava de novo os mapas pedidos (todos, sem argumento). */
  assar(renderer: WebGLRenderer, quais?: Papel[]): void;
  /** Bytes de memoria de placa dos quatro mapas (com mipmap). */
  memoria(): number;
  /** Confere que o assar funcionou: a sombra da serra nunca passa de 85%, entao o canal dela nunca e zero. Um mapa
   *  zerado quer dizer que o shader do assar nao compilou (isso ja aconteceu calado, sem erro no console). */
  valido(renderer: WebGLRenderer): boolean;
  /** Conferencia: le um ponto (0 a 1 em x e y) de um dos mapas gravados, em 0 a 255. */
  ler(renderer: WebGLRenderer, papel: Papel, x: number, y: number): number[];
}

/** O tamanho do mapa pronto da regiao: o do mapa de origem, no maximo 2048 de largura (a sombra e macia). */
function tamanhoDe(t: Texture | null, padrao: [number, number]): [number, number] {
  const img = t?.image as { width?: number; height?: number } | undefined;
  const w = img?.width ?? 0, h = img?.height ?? 0;
  if (w < 8 || h < 8) return padrao;
  const k = Math.min(1, 2048 / w);
  return [Math.round(w * k), Math.round(h * k)];
}

export function criarPronto(u: Record<string, IUniform>, passe: Passe, defines: Record<string, number>): Pronto {
  const novoAlvo = (): WebGLRenderTarget => new WebGLRenderTarget(4, 4, {
    depthBuffer: false, stencilBuffer: false, generateMipmaps: true,
    minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, wrapS: ClampToEdgeWrapping, wrapT: ClampToEdgeWrapping,
  });
  const alvos: Record<Papel, WebGLRenderTarget> = { relevo: novoAlvo(), relevoPerto: novoAlvo(), nuvem: novoAlvo(), nuvemPerto: novoAlvo() };
  const extra = (): Record<string, IUniform> => ({ uPerto01: { value: 0 }, uTamAlvo: { value: new Vector2(4, 4) } });
  // sem PRONTO (o assar nao le o que ele mesmo grava); PASSOS_SOMBRA so para a funcao da base compilar
  const defs = { ...defines, PASSOS_SOMBRA: Math.max(1, defines.PASSOS_SOMBRA ?? 1) };
  delete (defs as Record<string, number>).PRONTO;
  const mat = (frag: string): ShaderMaterial => new ShaderMaterial({
    uniforms: { ...u, ...extra() }, defines: defs, vertexShader: VERTICE_DE_TELA, fragmentShader: frag,
    depthTest: false, depthWrite: false, toneMapped: false,
  });
  const matRelevo = mat(F_RELEVO);
  const matNuvem = mat(F_NUVEM);

  return {
    texturas: {
      relevo: alvos.relevo.texture, relevoPerto: alvos.relevoPerto.texture,
      nuvem: alvos.nuvem.texture, nuvemPerto: alvos.nuvemPerto.texture,
    },
    async preparar(renderer, geometria) {
      const cena = new Scene();
      for (const m of [matRelevo, matNuvem]) { const q = new Mesh(geometria, m); q.frustumCulled = false; cena.add(q); }
      const antes = renderer.getRenderTarget();
      renderer.setRenderTarget(alvos.relevoPerto);   // compila para o mesmo tipo de alvo em que vai desenhar
      try { await renderer.compileAsync(cena, new Camera()); } finally { renderer.setRenderTarget(antes); }
    },
    assar(renderer, quais = ['relevo', 'relevoPerto', 'nuvem', 'nuvemPerto']) {
      const antes = renderer.getRenderTarget();
      for (const papel of quais) {
        const perto = papel.endsWith('Perto');
        const ehNuvem = papel.startsWith('nuvem');
        const origem = (ehNuvem ? (perto ? u.tNuvensPerto : u.tNuvens) : (perto ? u.tRelevoPerto : u.tRelevo)).value as Texture | null;
        // o recorte de perto: 1024 (a sombra e o relevo sao macios; o relevo de perto ja e lido borrado no desenho)
        const [w, h] = perto ? [1024, 1024] : tamanhoDe(origem, [4, 4]);
        const alvo = alvos[papel];
        if (alvo.width !== w || alvo.height !== h) alvo.setSize(w, h);
        const m = ehNuvem ? matNuvem : matRelevo;
        m.uniforms.uPerto01.value = perto ? 1 : 0;
        (m.uniforms.uTamAlvo.value as Vector2).set(w, h);
        passe(renderer, m, alvo);
      }
      renderer.setRenderTarget(antes);
    },
    valido(renderer) {
      const px = new Uint8Array(4);
      renderer.readRenderTargetPixels(alvos.relevoPerto, 512, 512, 1, 1, px);
      return px[3] > 30;
    },
    ler(renderer, papel, x, y) {
      const a = alvos[papel]; const px = new Uint8Array(4);
      renderer.readRenderTargetPixels(a, Math.floor(x * (a.width - 1)), Math.floor(y * (a.height - 1)), 1, 1, px);
      return [...px, a.width, a.height];
    },
    memoria() {
      let b = 0;
      for (const a of Object.values(alvos)) b += a.width * a.height * 4 * 1.34;
      return b;
    },
  };
}
