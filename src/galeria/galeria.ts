// A galeria: comeca onde a parte 1 termina (a estrela enchendo a tela) e e o mesmo mundo, sem corte.
// Desenho aprovado pelo Gabriel nos esbocos 21 e 22 (VEREDITOS.md, 2026-11-12); nao reinventar:
//   - a camera sai da estrela e volta ao ceu; atras da estrela, o processo do site em camadas de estrelas,
//     uma por versao, mais funda quanto mais antiga (olhar longe e olhar o passado);
//   - a ligacao: um funil de fios de luz que sai da borda da estrela e se abre para tras, por fora das camadas;
//     a luz corre das camadas antigas para a estrela;
//   - o que mudou em cada versao esta escrito no espaco, embaixo dela, e so aparece de perto;
//   - depois da camada mais antiga, a semente (uma estrela que ainda nao acendeu) e o unico botao do site.
// Interacao (regra dele): nao e fita de scroll, nao e jogo, nao e so animacao. O mouse e o olhar; segurar voa para
// onde se olha; W A S D tambem; agarrar a estrela e arrastar gira o tempo dela e afasta ou junta as camadas.
// Parametros de URL para conferir sem voar: ?gal=x,y,z (camera fixa) com ?olha=x,y,z, e ?semente.

import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, Group, MathUtils, Matrix4, Mesh,
  MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Points, PointsMaterial, Ray, Raycaster, Scene, ShaderMaterial,
  Sphere, SphereGeometry, SRGBColorSpace, Vector2, Vector3, WebGLRenderer,
} from 'three';

import { ROLAGEM, T_FIM, TELAS } from '../cena/roteiro';
import { FRASE_NO_CEU, SEMENTE, VERSOES } from '../textos/galeria';
import { RUIDO, VERT_ESFERA } from './glsl';

export interface EstadoDoFilme {
  /** Segundos de abertura ja corridos. */
  t: number;
  /** Telas de scroll. */
  g: number;
  /** Segundos desde o carregamento (o mesmo relogio da superficie da estrela na parte 1). */
  vivo: number;
  /** Print ou momento congelado por URL: nada de transicao. */
  semTransicao: boolean;
  /** Onde a estrela do close esta, vista da camera do filme (x direita, y cima, z para tras), e o raio aparente (rad). */
  estrela: { x: number; y: number; z: number; raio: number };
  /** Campo de visao da camera do filme, em graus. */
  fov: number;
}

export interface PalcoDaGaleria {
  tela: HTMLCanvasElement;
  /** O bloco com o botao da semente; a galeria o prende a semente na tela. */
  saida: HTMLElement;
  /** O link "Voltar para a Terra". */
  voltar: HTMLElement;
  estado(): EstadoDoFilme;
  /** Com a galeria cobrindo a tela, o filme da parte 1 nao precisa desenhar. */
  pausarFilme(pausado: boolean): void;
}

const N = VERSOES.length;
const GX = 200;
const GY = 125;
const POR_CAMADA = GX * GY;

/** Raio da estrela (a unidade do mundo da galeria). */
const R = 10;
/** Onde o ceu comeca atras da estrela, a profundidade dele, e onde o recuo da camera para. */
const CEU = { z0: 60, fundo: 700, recuo: 75 } as const;
const FOV = 50;
const TAN = Math.tan((FOV * Math.PI) / 360);
/** Meia largura de cada camada, em relacao ao espaco entre elas (cada uma enche a vista de quem para a frente dela). */
const ABERTURA_DA_CAMADA = TAN * 1.6 * 1.1;
const R_SEMENTE = 7;

const num3 = (s: string | null): [number, number, number] | null => {
  if (!s) return null;
  const v = s.split(',').map(Number);
  return v.length === 3 && v.every(Number.isFinite) ? [v[0]!, v[1]!, v[2]!] : null;
};

/** Sorteio com semente: as estrelas caem sempre no mesmo lugar. */
function sorteio(semente: number): () => number {
  let s = semente;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** A camada da frase: escrita com a mesma luz, a partir de um canvas. */
function gradeDaFrase(): Uint8Array {
  const c = document.createElement('canvas');
  c.width = GX;
  c.height = GY;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.fillStyle = '#000';
  g.fillRect(0, 0, GX, GY);
  g.fillStyle = '#E6E1D6';
  g.textAlign = 'center';
  g.font = '300 15px Jost, sans-serif';
  g.fillText(FRASE_NO_CEU[0], GX / 2, 56);
  g.fillText(FRASE_NO_CEU[1], GX / 2, 76);
  const d = g.getImageData(0, 0, GX, GY).data;
  const u = new Uint8Array(POR_CAMADA * 3);
  for (let i = 0; i < POR_CAMADA; i++) { u[i * 3] = d[i * 4]!; u[i * 3 + 1] = d[i * 4 + 1]!; u[i * 3 + 2] = d[i * 4 + 2]!; }
  return u;
}

/** Texto escrito no espaco: uma textura com a data (opcional) e a frase. */
function texturaDeTexto(linhas: { data?: string; txt: string }, largura: number, altura: number, centro = false): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = largura;
  c.height = altura;
  const g = c.getContext('2d')!;
  const x = centro ? largura / 2 : 8;
  g.textAlign = centro ? 'center' : 'left';
  let y = 76;
  if (linhas.data) { g.fillStyle = '#9aa0a8'; g.font = '500 30px Jost, sans-serif'; g.fillText(linhas.data, x, 40); y = 104; }
  g.fillStyle = '#E6E1D6';
  g.font = `300 ${centro ? 52 : 48}px Jost, sans-serif`;
  let linha = '';
  for (const p of linhas.txt.split(' ')) {
    const tentativa = linha ? `${linha} ${p}` : p;
    if (g.measureText(tentativa).width > largura - 24) { g.fillText(linha, x, y); linha = p; y += 60; } else linha = tentativa;
  }
  g.fillText(linha, x, y);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export async function iniciarGaleria(palco: PalcoDaGaleria): Promise<void> {
  const { tela, saida, voltar } = palco;
  const raiz = document.documentElement;
  const url = new URLSearchParams(location.search);
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const leve = matchMedia('(pointer: coarse)').matches || innerWidth < 768;
  const PR = Math.min(devicePixelRatio || 1, leve ? 1.25 : 1.5);
  const camFixa = num3(url.get('gal'));
  const olhaFixa = num3(url.get('olha'));

  const [resposta] = await Promise.all([fetch('/ativos/versoes-pontos.bin'), document.fonts.load('300 15px Jost'), document.fonts.load('500 30px Jost')]);
  if (!resposta.ok) throw new Error(`versoes-pontos.bin: ${resposta.status}`);
  const prints = new Uint8Array(await resposta.arrayBuffer());

  const renderer = new WebGLRenderer({ canvas: tela, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(PR);
  const cena = new Scene();
  cena.background = new Color(0x05070d);
  const camera = new PerspectiveCamera(FOV, 1, 0.05, 8000);
  /** A estrela e o tempo dela: e isto que se agarra e gira. */
  const objeto = new Group();
  cena.add(objeto);

  const uAbre = { value: 1 };
  const uEscala = { value: 1 };
  const uTempo = { value: 0 };
  /** Agarrar e puxar afasta as camadas do ceu; empurrar junta. */
  const espaco = (): number => 0.35 + 1.25 * uAbre.value;

  // ---------- fundo: estrelas distantes que seguem a camera ----------
  const fundo = (() => {
    const n = 3500;
    const p = new Float32Array(n * 3);
    const c = new Float32Array(n * 3);
    const r = sorteio(7);
    for (let i = 0; i < n; i++) {
      const z = r() * 2 - 1, a = r() * 6.283, k = Math.sqrt(1 - z * z), b = 0.2 + 0.8 * Math.pow(r(), 3);
      p.set([k * Math.cos(a) * 3000, z * 3000, k * Math.sin(a) * 3000], i * 3);
      c.set([b * 0.85, b * 0.9, b], i * 3);
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(p, 3));
    g.setAttribute('color', new BufferAttribute(c, 3));
    const m = new Points(g, new PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, depthWrite: false }));
    m.frustumCulled = false;
    m.renderOrder = -5;
    cena.add(m);
    return m;
  })();

  // ---------- a estrela: a mesma gigante azul do close da parte 1 (src/cena/estrela.ts), agora como esfera ----------
  const estrela = new Mesh(new SphereGeometry(R, 128, 96), new ShaderMaterial({
    uniforms: { uTempo },
    vertexShader: VERT_ESFERA,
    fragmentShader: RUIDO + /* glsl */ `
      varying vec3 vN; varying vec3 vNv; varying vec3 vV; uniform float uTempo;
      const vec3 AZUL = vec3(.048, .159, .638);
      const vec3 AZUL_CLARO = vec3(.624, .745, 1.);
      // a mesma revelacao do filme (curva ACES e conversao para a tela), para a troca nao aparecer
      vec3 RRTAndODTFit(vec3 v) { vec3 a = v * (v + .0245786) - .000090537; vec3 b = v * (.983729 * v + .4329510) + .238081; return a / b; }
      vec3 aces(vec3 c) {
        const mat3 ENT = mat3(vec3(.59719, .07600, .02840), vec3(.35458, .90834, .13383), vec3(.04823, .01566, .83777));
        const mat3 SAI = mat3(vec3(1.60475, -.10208, -.00327), vec3(-.53108, 1.10813, -.07276), vec3(-.07367, -.00605, 1.07602));
        return clamp(SAI * RRTAndODTFit(ENT * (c / .6)), 0., 1.);
      }
      vec3 paraTela(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
      void main() {
        vec3 n = normalize(vN); float t = uTempo, mu = max(dot(normalize(vNv), normalize(vV)), 0.);
        float n1 = fbm3(n * 2.4 + vec3(0., t * .07, t * .05), 5);
        float cel = fbm3(n * 7. - t * .12, 5);
        float quente = smoothstep(-.4, .6, n1);
        vec3 sup = mix(AZUL * 1.7, AZUL_CLARO, .22 + .3 * quente) * (.78 + .44 * cel);
        // os granulos: celulas claras separadas por veios finos (gas subindo e descendo)
        vec3 corre = vec3(t * .035, -t * .02, t * .03);
        float g1 = pow(abs(snoise(n * 9. + corre + .35 * vec3(n1, cel, -n1))), .4);
        float g2 = pow(abs(snoise(n * 27. - corre * 1.6)), .4);
        float g3 = sqrt(abs(snoise(n * 80. + corre * 2.2)));
        float gran = g1 * (.6 + .4 * g2) * (.8 + .2 * g3);
        sup = sup * (.52 + .7 * gran) + AZUL_CLARO * .14 * gran * gran;
        // a borda escurece, mas continua acesa: e o que separa estrela de planeta. Sem raio, coroa ou anel.
        vec3 sol = sup * (.3 + .7 * pow(mu, .5)) * 1.12;
        gl_FragColor = vec4(paraTela(aces(sol)), 1.);
      }`,
  }));
  estrela.renderOrder = 1;
  objeto.add(estrela);

  // ---------- as camadas: cada versao e uma grade de estrelas com as cores do print real ----------
  const total = POR_CAMADA * N;
  const aGrade = new Float32Array(total * 2);
  const aCam = new Float32Array(total);
  const aCor = new Float32Array(total * 3);
  const aR = new Float32Array(total);
  const aBorda = new Float32Array(total);
  {
    const r = sorteio(3);
    let k = 0;
    VERSOES.forEach((v, i) => {
      const u = v.img === 'frase' ? gradeDaFrase() : prints.subarray(v.img * POR_CAMADA * 3, (v.img + 1) * POR_CAMADA * 3);
      const lum = new Float32Array(POR_CAMADA);
      for (let p = 0; p < POR_CAMADA; p++) lum[p] = (0.299 * u[p * 3]! + 0.587 * u[p * 3 + 1]! + 0.114 * u[p * 3 + 2]!) / 255;
      const L = (x: number, y: number): number => lum[Math.min(GY - 1, Math.max(0, y)) * GX + Math.min(GX - 1, Math.max(0, x))]!;
      for (let y = 0; y < GY; y++) for (let x = 0; x < GX; x++, k++) {
        const j = (y * GX + x) * 3;
        // cada ponto sai do centro da celula para uma posicao solta: estrela, nao pixel de painel
        aGrade[k * 2] = (x + 0.5 + (r() - 0.5) * 0.95) / GX - 0.5;
        aGrade[k * 2 + 1] = 0.5 - (y + 0.5 + (r() - 0.5) * 0.95) / GY;
        aCam[k] = i / (N - 1);
        aCor[k * 3] = u[j]! / 255;
        aCor[k * 3 + 1] = u[j + 1]! / 255;
        aCor[k * 3 + 2] = u[j + 2]! / 255;
        aR[k] = r();
        // borda: onde a imagem tem desenho (letra, linha, contorno). E isso que vira constelacao no ceu.
        aBorda[k] = Math.min(1, Math.abs(4 * L(x, y) - L(x - 1, y) - L(x + 1, y) - L(x, y - 1) - L(x, y + 1)) * 2.5);
      }
    });
  }
  const gCamadas = new BufferGeometry();
  gCamadas.setAttribute('position', new BufferAttribute(new Float32Array(total * 3), 3));
  gCamadas.setAttribute('aGrade', new BufferAttribute(aGrade, 2));
  gCamadas.setAttribute('aCam', new BufferAttribute(aCam, 1));
  gCamadas.setAttribute('aCor', new BufferAttribute(aCor, 3));
  gCamadas.setAttribute('aR', new BufferAttribute(aR, 1));
  gCamadas.setAttribute('aBorda', new BufferAttribute(aBorda, 1));
  const uCeu = { uAbre, uEscala, uZ0: { value: CEU.z0 }, uL: { value: CEU.fundo }, uTanA: { value: ABERTURA_DA_CAMADA } };
  const camadas = new Points(gCamadas, new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: uCeu,
    vertexShader: /* glsl */ `
      attribute vec2 aGrade; attribute float aCam; attribute vec3 aCor; attribute float aR; attribute float aBorda;
      uniform float uAbre, uEscala, uZ0, uL, uTanA; varying vec3 vC;
      void main() {
        float t = aCam, lum = dot(aCor, vec3(.299, .587, .114));
        // mais longe, mais antiga; todas do mesmo tamanho: cada uma enche a vista de quem para logo a frente dela
        float esp = .35 + 1.25 * uAbre;
        float z = -(uZ0 + (1. - t) * uL * esp);
        float hw = uL * esp / ${(N - 1).toFixed(1)} * .9 * uTanA;
        vec3 p = vec3(aGrade.x * 2. * hw, aGrade.y * 2. * hw * .625, z);
        // so vira estrela o que tem desenho (bordas, letras, contornos); area chapada fica quase vazia, mesmo se for branca
        float fica = step(aR, min(.6, aBorda * 2.2 + lum * .1 + .008));
        vC = mix(vec3(.86, .9, 1.), aCor, .45) * (.45 + .8 * lum) * fica;
        float tam = 2. * hw / 200. * .4 * fica;
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = tam > 0. ? clamp(tam * uEscala / -mv.z, 1., 3.5) : 0.;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vC;
      void main() { vec2 c = gl_PointCoord - .5; float d = dot(c, c) * 4.; if (d > 1.) discard; gl_FragColor = vec4(vC * (1. - d * d), 1.); }`,
  }));
  camadas.frustumCulled = false;
  camadas.renderOrder = 2;
  objeto.add(camadas);

  // ---------- a ligacao: o funil de luz da estrela ----------
  // Estreito na estrela e largo atras (a pera do Hawking), por fora de cada camada. A luz corre das camadas antigas
  // para a estrela: e o tempo dela. Discreto: de frente quase some (senao vira raio em volta da estrela).
  {
    const FIOS = 48, POR_FIO = 600, n = FIOS * POR_FIO;
    const aFi = new Float32Array(n), aU = new Float32Array(n), aRl = new Float32Array(n);
    const r = sorteio(5);
    for (let f = 0, k = 0; f < FIOS; f++) {
      const fi = (f / FIOS) * 6.2831853 + (r() - 0.5) * 0.05;
      for (let j = 0; j < POR_FIO; j++, k++) { aFi[k] = fi; aU[k] = j / POR_FIO + r() / POR_FIO; aRl[k] = r(); }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('aFi', new BufferAttribute(aFi, 1));
    g.setAttribute('aU', new BufferAttribute(aU, 1));
    g.setAttribute('aR', new BufferAttribute(aRl, 1));
    const ligacao = new Points(g, new ShaderMaterial({
      transparent: true, depthWrite: false, blending: AdditiveBlending,
      uniforms: { ...uCeu, uTempo, uR: { value: R } },
      vertexShader: /* glsl */ `
        attribute float aFi; attribute float aU; attribute float aR;
        uniform float uTempo, uAbre, uEscala, uR, uZ0, uL, uTanA; varying vec3 vC;
        void main() {
          float esp = .35 + 1.25 * uAbre;
          float fim = uZ0 + uL * esp + 80.;                        // um pouco alem da camada mais antiga
          float hw = uL * esp / ${(N - 1).toFixed(1)} * .9 * uTanA; // a meia largura de cada camada (mesma conta delas)
          float rmax = hw * 1.3;                                   // passa por fora dos cantos
          float s = fract(aU - uTempo * .012);                     // corre para a estrela
          float r = uR + (rmax - uR) * (1. - exp(-s * fim / 38.)); // estreito na estrela, largo atras: a pera
          float fi = aFi + s * .5 + .03 * sin(uTempo * .15 + aFi * 3.);
          vec4 mv = modelViewMatrix * vec4(cos(fi) * r, sin(fi) * r * .8, -s * fim, 1.);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(.55 * uEscala / -mv.z, 1., 2.6);
          float b = (.3 + .7 * aR) * smoothstep(0., .02, s) * (1. - smoothstep(.85, 1., s)) * (.5 + .5 * exp(-s * 3.));
          vC = mix(vec3(.62, .75, 1.), vec3(.25, .4, .95), s) * b * .3;
        }`,
      fragmentShader: /* glsl */ `varying vec3 vC; void main() { vec2 c = gl_PointCoord - .5; if (dot(c, c) > .25) discard; gl_FragColor = vec4(vC, 1.); }`,
    }));
    ligacao.frustumCulled = false;
    ligacao.renderOrder = 1;
    objeto.add(ligacao);
  }

  // ---------- o que mudou, escrito no espaco embaixo de cada camada ----------
  const rotulos = VERSOES.map((v) => {
    const m = new Mesh(new PlaneGeometry(1, 0.25), new MeshBasicMaterial({ map: texturaDeTexto(v, 1024, 256), transparent: true, depthWrite: false, opacity: 0 }));
    m.renderOrder = 3;
    objeto.add(m);
    return m;
  });
  /** Onde a camada i esta agora (a mesma conta do shader). */
  function camadaAgora(i: number): { z: number; w: number; h: number; vao: number } {
    const t = i / (N - 1);
    const vao = (CEU.fundo * espaco()) / (N - 1);
    const hw = vao * 0.9 * ABERTURA_DA_CAMADA;
    return { z: -(CEU.z0 + (1 - t) * CEU.fundo * espaco()), w: 2 * hw, h: 2 * hw * 0.625, vao };
  }

  // ---------- a semente: uma estrela que ainda nao acendeu, no espaco vazio depois da camada mais antiga ----------
  // Atras dela nao ha funil nem camadas: ainda nao tem historia. A camada mais antiga de toda estrela e uma conversa.
  const zSemente = (): number => -(CEU.z0 + CEU.fundo * espaco() + 80 + 260);
  const semente = new Mesh(new SphereGeometry(R_SEMENTE, 64, 48), new ShaderMaterial({
    uniforms: { uTempo },
    vertexShader: VERT_ESFERA,
    fragmentShader: /* glsl */ `
      varying vec3 vNv; varying vec3 vV; uniform float uTempo;
      void main() {
        float mu = max(dot(normalize(vNv), normalize(vV)), 0.), resp = .5 + .5 * sin(uTempo * .6);
        // escura, com um fio de azul na borda que respira: quase la
        gl_FragColor = vec4(vec3(.012, .018, .035) + vec3(.2, .32, .7) * pow(1. - mu, 3.) * (.22 + .22 * resp), 1.);
      }`,
  }));
  objeto.add(semente);
  const fraseDaSemente = new Mesh(new PlaneGeometry(110, (110 * 120) / 1400), new MeshBasicMaterial({ map: texturaDeTexto({ txt: SEMENTE.frase }, 1400, 120, true), transparent: true, depthWrite: false, opacity: 0 }));
  fraseDaSemente.renderOrder = 3;
  objeto.add(fraseDaSemente);

  // ---------- mover-se ----------
  const pos = new Vector3();
  const vel = new Vector3();
  const teclas = new Set<string>();
  let yaw = 0, pitch = 0, mx = 0, my = 0;
  let voando = false, agarrado = false, ultimoX = 0, ultimoY = 0;
  /** O recuo de volta ao ceu. 0 = o ultimo quadro do filme (a estrela enchendo a tela); 1 = terminou.
   *  `recuo` leva a camera (a pessoa pode interromper voando); `lente` leva o campo de visao ate o fim. */
  let recuo = 0, lente = 0;
  /** De onde a camera parte e com que lente: o enquadramento exato em que o filme termina. */
  const partida = new Vector3();
  let fovDoFilme = FOV;
  const chegada = new Vector3(0, 0, CEU.recuo);
  let ativa = false, cobertura = 0;

  function recomecar(filme: EstadoDoFilme): void {
    vel.set(0, 0, 0);
    objeto.rotation.set(0, 0, 0);
    uAbre.value = 1;
    yaw = 0; pitch = 0; recuo = 0; lente = 0; mx = 0; my = 0;
    // a camera olha reto (para -z); a estrela fica na mesma direcao e com o mesmo tamanho que tinha no filme
    const d = R / Math.sin(filme.estrela.raio);
    partida.set(-filme.estrela.x * d, -filme.estrela.y * d, -filme.estrela.z * d);
    fovDoFilme = filme.fov;
    pos.copy(partida);
    if (url.has('semente')) { recuo = lente = 1; pos.set(0, 5, zSemente() + 78); }
    if (camFixa) {
      recuo = lente = 1;
      pos.set(...camFixa);
      const o = olhaFixa ?? [0, 0, 0];
      const d = new Vector3(o[0] - pos.x, o[1] - pos.y, o[2] - pos.z).normalize();
      yaw = Math.atan2(-d.x, -d.z);
      pitch = Math.asin(d.y);
    }
  }

  const direcao = (yw: number, pt: number, alvo: Vector3): Vector3 => alvo.set(-Math.sin(yw) * Math.cos(pt), Math.sin(pt), -Math.cos(yw) * Math.cos(pt));
  const raio = new Raycaster(), ndc = new Vector2(), inv = new Matrix4(), raioLocal = new Ray(), esfera = new Sphere(new Vector3(), R * 1.05);
  /** O ponteiro esta em cima da estrela? */
  function naEstrela(e: PointerEvent): boolean {
    ndc.set((e.clientX / tela.clientWidth) * 2 - 1, -((e.clientY / tela.clientHeight) * 2 - 1));
    raio.setFromCamera(ndc, camera);
    inv.copy(objeto.matrixWorld).invert();
    return raioLocal.copy(raio.ray).applyMatrix4(inv).intersectsSphere(esfera);
  }
  tela.addEventListener('pointerdown', (e) => {
    tela.setPointerCapture(e.pointerId);
    ultimoX = e.clientX; ultimoY = e.clientY;
    if (naEstrela(e)) { agarrado = true; tela.dataset.mao = 'agarrada'; } else voando = true;
  });
  addEventListener('pointermove', (e) => {
    if (!ativa) return;
    if (agarrado) {
      const dx = e.clientX - ultimoX, dy = e.clientY - ultimoY;
      ultimoX = e.clientX; ultimoY = e.clientY;
      objeto.rotation.y += dx * 0.006;
      objeto.rotation.x = MathUtils.clamp(objeto.rotation.x + dy * 0.002, -0.5, 0.5);
      uAbre.value = MathUtils.clamp(uAbre.value + dy * 0.0022, 0, 1);
      return;
    }
    mx = (e.clientX / innerWidth) * 2 - 1;
    my = (e.clientY / innerHeight) * 2 - 1;
    if (e.target === tela) tela.dataset.mao = naEstrela(e) ? 'aberta' : '';
  });
  const soltar = (): void => { voando = false; agarrado = false; tela.dataset.mao = ''; };
  tela.addEventListener('pointerup', soltar);
  tela.addEventListener('pointercancel', soltar);
  addEventListener('keydown', (e) => {
    if (!ativa || e.target instanceof HTMLInputElement) return;
    if (/^(Key[WASD]|Arrow|Shift)/.test(e.code)) {
      teclas.add(e.code);
      if (e.code.startsWith('Arrow')) e.preventDefault(); // na galeria as setas andam; quem rola a pagina e a roda
    }
  });
  addEventListener('keyup', (e) => teclas.delete(e.code));
  addEventListener('blur', () => teclas.clear());
  // "Voltar para a Terra": a pagina rola de volta ao ceu limpo, e o filme reassume
  voltar.addEventListener('click', (e) => {
    e.preventDefault();
    scrollTo({ top: tela.clientHeight * ROLAGEM.frase3Ini, behavior: calmo ? 'auto' : 'smooth' });
  });

  function ajustarTamanho(): void {
    const W = tela.clientWidth, H = tela.clientHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
  }
  /** Tangente de meio campo de visao, agora (a lente abre durante o recuo). */
  let tan = TAN;
  function ajustarLente(fov: number): void {
    camera.fov = fov;
    camera.updateProjectionMatrix();
    tan = Math.tan((fov * Math.PI) / 360);
    uEscala.value = (tela.clientHeight * PR) / (2 * tan);
  }
  addEventListener('resize', ajustarTamanho);
  ajustarTamanho();

  // ---------- um quadro ----------
  const dir = new Vector3(), lado = new Vector3(), alvo = new Vector3(), tmp = new Vector3(), cima = new Vector3(0, 1, 0), mundo = new Vector3();
  let antes = performance.now();
  function quadro(agora: number): void {
    requestAnimationFrame(quadro);
    const dt = Math.min(0.05, (agora - antes) / 1000);
    antes = agora;
    const filme = palco.estado();

    // a galeria assume quando o close termina (a estrela enche a tela) e devolve o filme se a pessoa rolar para cima
    const deve = filme.t >= T_FIM && filme.g >= TELAS - (ativa ? 0.2 : 0.015);
    if (deve !== ativa) {
      ativa = deve;
      raiz.classList.toggle('na-galeria', ativa);
      if (ativa) recomecar(filme); else soltar();
    }
    cobertura = filme.semTransicao ? (ativa ? 1 : 0) : cobertura + ((ativa ? 1 : 0) - cobertura) * (1 - Math.exp(-dt * 4));
    if (Math.abs((ativa ? 1 : 0) - cobertura) < 0.003) cobertura = ativa ? 1 : 0;
    tela.style.opacity = String(cobertura);
    palco.pausarFilme(cobertura === 1);
    if (cobertura === 0) { saida.removeAttribute('data-vis'); return; }
    uTempo.value = filme.vivo;

    // o recuo de volta ao ceu: parte do ultimo quadro do filme e so comeca com a galeria ja cobrindo a tela.
    // ?colada segura a camera na partida (para conferir a emenda com o filme).
    if (cobertura > 0.9 && !url.has('colada')) {
      const passo = dt / (calmo || filme.semTransicao ? 0.01 : 6.5);
      lente = Math.min(1, lente + passo);
      if (recuo < 1) {
        recuo = Math.min(1, recuo + passo);
        const e = recuo < 0.5 ? 4 * recuo ** 3 : 1 - Math.pow(-2 * recuo + 2, 3) / 2; // sai devagar, chega devagar
        pos.lerpVectors(partida, chegada, e);
        if (voando || teclas.size) recuo = 1; // a pessoa assumiu
      }
    }
    const abre = lente < 0.5 ? 4 * lente ** 3 : 1 - Math.pow(-2 * lente + 2, 3) / 2;
    ajustarLente(MathUtils.lerp(fovDoFilme, FOV, abre));

    // o olhar: o mouse desloca a cabeca; voando, o corpo vira para onde a cabeca olha
    const fixo = camFixa !== null;
    const offY = fixo ? 0 : -mx * 0.55, offP = fixo ? 0 : -my * 0.38;
    if (voando && !agarrado) { yaw += offY * dt * 0.9; pitch = MathUtils.clamp(pitch + offP * dt * 0.9, -1.2, 1.2); }
    direcao(yaw + offY, MathUtils.clamp(pitch + offP, -1.4, 1.4), dir);
    lado.crossVectors(dir, cima).normalize();

    // andar: segurar = para a frente; W/S frente e tras; A/D de lado; Shift acelera
    const passo = 70 * (teclas.has('ShiftLeft') || teclas.has('ShiftRight') ? 3 : 1);
    alvo.set(0, 0, 0);
    if (voando && !agarrado) alvo.addScaledVector(dir, passo);
    if (teclas.has('KeyW') || teclas.has('ArrowUp')) alvo.addScaledVector(dir, passo);
    if (teclas.has('KeyS') || teclas.has('ArrowDown')) alvo.addScaledVector(dir, -passo);
    if (teclas.has('KeyA') || teclas.has('ArrowLeft')) alvo.addScaledVector(lado, -passo);
    if (teclas.has('KeyD') || teclas.has('ArrowRight')) alvo.addScaledVector(lado, passo);
    vel.lerp(alvo, 1 - Math.exp(-dt * 3));
    pos.addScaledVector(vel, dt);

    camera.position.copy(pos);
    camera.lookAt(tmp.copy(pos).add(dir));
    camera.updateMatrixWorld();
    fundo.position.copy(pos);
    objeto.updateMatrixWorld();

    // os textos das camadas: embaixo de cada uma, visiveis so para quem esta logo a frente dela
    const zLocal = objeto.worldToLocal(tmp.copy(pos)).z;
    for (let i = 0; i < N; i++) {
      const c = camadaAgora(i), m = rotulos[i]!;
      const w = c.w * 0.26;
      m.scale.set(w, w, 1);
      m.position.set(-c.w * 0.25 + w / 2, -c.h * 0.18, c.z + 0.5);
      const dz = zLocal - c.z;
      const perto = MathUtils.smoothstep(dz, c.vao * 0.2, c.vao * 0.45) * (1 - MathUtils.smoothstep(dz, c.vao * 0.9, c.vao * 1.15));
      const naFrente = m.getWorldPosition(mundo).sub(pos).dot(dir) > 0;
      // durante o recuo a tela e so a estrela e o ceu: os textos esperam a camera chegar
      m.material.opacity = naFrente ? perto * MathUtils.smoothstep(recuo, 0.7, 1) : 0;
      m.visible = m.material.opacity > 0.01;
    }

    // a semente: a frase escrita no espaco e, preso a ela na tela, o botao (um link de verdade)
    const zs = zSemente();
    semente.position.set(0, 0, zs);
    fraseDaSemente.position.set(0, R_SEMENTE * 2.7, zs);
    fraseDaSemente.quaternion.copy(objeto.quaternion).invert().multiply(camera.quaternion);
    semente.getWorldPosition(mundo);
    const ds = mundo.distanceTo(pos);
    const pertoDaSemente = 1 - MathUtils.smoothstep(ds, 120, 260);
    fraseDaSemente.material.opacity = pertoDaSemente;
    fraseDaSemente.visible = pertoDaSemente > 0.01;
    const mostra = cobertura === 1 && pertoDaSemente > 0.35 && tmp.copy(mundo).sub(pos).dot(dir) > 0;
    saida.toggleAttribute('data-vis', mostra);
    if (mostra) {
      const naTela = tmp.copy(mundo).project(camera);
      const raioPx = ((R_SEMENTE / ds) * tela.clientHeight) / (2 * tan);
      saida.style.transform = `translate(${(naTela.x * 0.5 + 0.5) * tela.clientWidth}px, ${(-naTela.y * 0.5 + 0.5) * tela.clientHeight + raioPx + 28}px) translateX(-50%)`;
    }

    renderer.render(cena, camera);
  }
  requestAnimationFrame(quadro);
}
