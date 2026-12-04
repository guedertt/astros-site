// A abertura nova: a passagem do site falso para o túnel (Guilherme, 2026-11-25). A trinca saiu ("só fazia sentido se
// a tela quebrasse e caisse"); no lugar dela, três jeitos para ele escolher olhando ("faz uma versao para cada uma com
// um botao ali em cima para passar pra outra versao"):
//   A: o site rola normalmente; continuando a rolar, a página se solta da tela e recua até a parede do túnel;
//   B: um cursor de "usuário" aparece, clica em "Orçamento grátis", e a página recua até a parede;
//   C: ao rolar, a página se desmonta: cada pedaço voa para trás e vira uma das telas do túnel.
// Enquanto está inteira, a página é real (um iframe, src/pages/abertura.astro). No instante em que ela sai, uma foto
// dela (capturada em 2x, scripts/capturar-sites-2x.mjs) toma o lugar sem salto, e daí em diante é tudo desenho.
// Atrás: o universo (a nebulosa que deriva e a poeira de luz; Guilherme: "o fundo pode ter algum elemento que se
// movimenta"), e as estrelas, que são um canvas 2D atrás deste.

import {
  AdditiveBlending, BufferAttribute, BufferGeometry, DoubleSide, LinearFilter, Mesh, NormalBlending, PerspectiveCamera,
  PlaneGeometry, Points, Scene, ShaderMaterial, SRGBColorSpace, TextureLoader, Vector2, Vector3, Vector4, WebGLRenderer,
  CanvasTexture, type Texture, type WebGLRenderTarget,
} from 'three';
import { criarTunel, FUNDO_TUNEL, LARGURA_TELA, NEVOA_TUNEL, type Tunel, type Vaga } from './tunel';

/** Onde a página para de rolar e se solta, na versão A (px da página; o mesmo de scripts/capturar-sites-2x.mjs). */
export const ROLADO = 500;
/** A página falsa é desenhada com 1440 px de largura e escalada para a janela; as fotos têm 1440x1100. */
export const LARGURA = 1440;
const ALTO_FOTO = 1100;
/** O botão de WhatsApp fixo vem à parte: 110x110 px no canto de baixo à direita da janela. */
const WA = 110;
const FOV = 40, D = 6;

export type Versao = 'a' | 'b' | 'c';
/** Um retângulo em px da página (1440 de largura), medido a partir do topo da janela. */
export interface Retangulo { x: number; y: number; w: number; h: number; wa?: boolean }

const V_PLANO = /* glsl */ `
varying vec2 vUv; varying float vDist;
void main(){
  vUv = uv;
  vec4 w = modelMatrix*vec4(position, 1.);
  vDist = length(w.xyz - cameraPosition);
  gl_Position = projectionMatrix*viewMatrix*w;
}`;
// a página (ou um pedaço dela): o recorte da foto, o botão de WhatsApp no canto da janela, o canto arredondado que
// cresce enquanto ela se afasta, a mesma névoa das telas do túnel e, nos pedaços, a troca pela tela que ele vira
const F_PLANO = /* glsl */ `
uniform sampler2D uTex; uniform sampler2D uWa; uniform sampler2D uTela;
uniform vec4 uRect;      // o recorte, em px da foto: x, y (de cima), largura, altura
uniform vec2 uJanela;    // a janela da página em px: largura (1440) e altura visível (para pôr o WhatsApp no canto)
uniform float uWaAqui;   // 1: desenha o WhatsApp no canto da janela; 2: este plano É o WhatsApp (pedaço da versão C)
uniform vec2 uTam;       // o tamanho do plano no mundo (m), para o canto arredondado
uniform float uRaio;     // raio do canto (fração da largura)
uniform float uVira;     // 0..1: a troca pela tela do túnel
uniform vec3 uFundo; uniform float uNevoa; uniform float uLonge;
varying vec2 vUv; varying float vDist;
void main(){
  vec2 q = (vUv - .5)*uTam; vec2 h = uTam*.5 - uTam.x*uRaio;
  float d = length(max(abs(q) - h, 0.)) - uTam.x*uRaio;
  float a = 1. - smoothstep(-fwidth(d), fwidth(d), d);
  if(a < .01) discard;
  vec2 px = uRect.xy + vec2(vUv.x, 1. - vUv.y)*uRect.zw;
  vec3 c; float alfa = 1.;
  if(uWaAqui > 1.5){
    vec4 w = texture2D(uWa, vUv); c = w.rgb; alfa = w.a;
  } else {
    c = texture2D(uTex, vec2(px.x/${LARGURA}., 1. - px.y/${ALTO_FOTO}.)).rgb;
    vec2 qw = (px - vec2(uJanela.x - ${WA}., uJanela.y - ${WA}.))/${WA}.;
    if(uWaAqui > .5 && qw.x > 0. && qw.y > 0. && qw.x < 1. && qw.y < 1.){
      vec4 w = texture2D(uWa, vec2(qw.x, 1. - qw.y));
      c = mix(c, w.rgb, w.a);
    }
  }
  if(uVira > 0.){ c = mix(c, texture2D(uTela, vUv).rgb*.95, uVira); alfa = mix(alfa, 1., uVira); }
  // longe, como as telas do túnel: escurece e some no fundo (só depois de sair da tela cheia)
  float nev = mix(1., exp(-vDist*uNevoa), uLonge);
  c *= mix(.3, 1., nev);
  c = mix(uFundo, c, smoothstep(0., .55, nev));
  gl_FragColor = vec4(c, a*alfa);
  #include <colorspace_fragment>
}`;

// o fundo: uma nebulosa tênue que deriva devagar, mais densa perto do ponto de fuga (o fim do corredor)
const V_FUNDO = /* glsl */ `varying vec2 vP; void main(){ vP = position.xy; gl_Position = vec4(position.xy, .9999, 1.); }`;
const F_FUNDO = /* glsl */ `
uniform float uTempo; uniform float uAsp; uniform float uForca;
uniform vec2 uCorte;     // na tela do monitor (quarto.ts): a parte da textura que corresponde à janela do navegador
uniform float uLinear;   // 1: desenhando na textura da tela (cor linear)
varying vec2 vP;
float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }
float ruido(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0., a = .5; for(int i = 0; i < 5; i++){ s += a*ruido(p); p = mat2(1.6, 1.2, -1.2, 1.6)*p; a *= .5; } return s; }
void main(){
  vec2 p = vec2(vP.x*uCorte.x*uAsp, vP.y*uCorte.y);
  float t = uTempo*.012;
  // duas camadas que andam em sentidos diferentes: a nebulosa muda de forma devagar, sem parecer deslizar
  float n1 = fbm(p*1.1 + vec2(t, -t*.6));
  float n2 = fbm(p*2.3 - vec2(t*1.4, t*.3) + n1*1.4);
  float nuvem = smoothstep(.42, .95, n1*.55 + n2*.6);
  vec2 fuga = p - vec2(.05*uAsp, -.04);
  float centro = exp(-dot(fuga, fuga)*2.2);
  // frio: azul-tinta e o íon; o rosa só nas bordas mais densas (marrom no preto é sujeira, não nebulosa)
  vec3 rosa = vec3(.55, .30, .50), ion = vec3(.16, .45, .55), tinta = vec3(.16, .20, .42);
  vec3 c = mix(tinta, ion, smoothstep(.35, .75, n2));
  c = mix(c, rosa, smoothstep(.72, .9, n1*.5 + n2*.6)*.6);
  c = c*nuvem*.16 + tinta*centro*.20*(.6 + .4*n1);
  float a = clamp(max(max(c.r, c.g), c.b)*1.6, 0., 1.)*uForca;
  vec3 cor = c/max(a, 1e-3)*uForca;
  // na textura da tela a mistura é feita em cor linear: para dar o mesmo resultado sobre o escuro, a cor que sai é a que,
  // misturada com o mesmo alfa, vira o que a janela mostrava
  vec3 lin = pow(cor*a, vec3(2.2))/max(a, 1e-3);
  gl_FragColor = vec4(mix(cor, lin, uLinear), a);
}`;

// a poeira de luz: pontinhos que flutuam no corredor, mais nítidos perto, cintilando devagar
const V_POEIRA = /* glsl */ `
uniform float uTempo; uniform float uPx;
uniform vec2 uMouse; uniform vec2 uVel; uniform float uAgita; uniform float uAsp;
attribute vec4 aDado;     // x: tamanho, y: fase, z: velocidade, w: tom
varying float vA; varying float vTom;
void main(){
  vec3 p = position;
  float t = uTempo*aDado.z;
  // derivam de lado devagar e sobem muito devagar (dão a volta embaixo quando saem por cima)
  p.x += sin(t*.31 + aDado.y*6.)*.35;
  p.z += cos(t*.23 + aDado.y*9.)*.3;
  p.y = mod(position.y + 2.2 + uTempo*.03*aDado.z, 4.4) - 2.2;
  float bordaY = smoothstep(2.2, 1.6, abs(p.y));
  vec4 mv = modelViewMatrix*vec4(p, 1.);
  float dist = -mv.z;
  gl_PointSize = max(1., aDado.x*uPx/dist);
  vA = exp(-dist*.045)*(.55 + .45*sin(uTempo*(.6 + aDado.z) + aDado.y*30.))*smoothstep(.2, 1.5, dist)*bordaY;
  vTom = aDado.w;
  vec4 clip = projectionMatrix*mv;
  // (2026-12-03, noite; Guilherme: "quero que as bolinhas e particulas do fundo se movimentem junto envolta do mouse,
  // pra pessoa passar e elas se movimentarem, mas nao todas, so as que tiverem num raio curto em volta do mouse")
  // Só a poeira a menos de ~1/8 da altura da tela do ponteiro: quando ele passa, ela abre caminho para os lados e vai
  // um pouco junto na direção do movimento; com o mouse parado, volta devagar ao lugar (uAgita cai em ~1 s). Medido
  // na tela: o pontinho perto e o longe reagem no mesmo raio. Na tela do monitor (o túnel dentro do filme), nada.
  if (uAgita > .001 && clip.w > 0.) {
    vec2 d = (clip.xy/clip.w - uMouse)*vec2(uAsp, 1.);       // em meias alturas de tela
    float r = length(d);
    float perto = smoothstep(.26, 0., r);
    vec2 desl = (d/max(r, 1e-4)*.10 + uVel*.12)*perto*perto*uAgita;
    clip.xy += vec2(desl.x/uAsp, desl.y)*clip.w;
    vA *= 1. + .6*perto*uAgita;                               // as que mexem acendem um pouco
  }
  gl_Position = clip;
}`;
const F_POEIRA = /* glsl */ `
uniform float uForca; uniform float uLinear;
varying float vA; varying float vTom;
void main(){
  vec2 q = gl_PointCoord - .5; float r = length(q);
  float a = smoothstep(.5, .0, r); a *= a;
  vec3 c = mix(vec3(1., .86, .7), vec3(.75, .85, 1.), vTom);
  float al = a*vA*uForca*.8;
  c = mix(c, pow(c*al, vec3(2.2))/max(al, 1e-3), uLinear);
  gl_FragColor = vec4(c, al);
}`;

export interface Passagem {
  pronto: Promise<void>;
  /** O mesmo contexto de WebGL serve ao quarto (src/abertura/quarto.ts). */
  renderer: WebGLRenderer;
  /** As estrelas (o canvas 2D de trás): na tela do monitor elas precisam estar dentro do desenho. */
  usarCeu(canvas: HTMLCanvasElement): void;
  /** Desenha o túnel na textura da tela do monitor (proporção aspTela), com o mesmo quadro que a janela mostrava. */
  desenharNaTela(t: number, alvo: WebGLRenderTarget, aspTela: number): void;
  /** desenharNaTela uma vez com tudo o que pode aparecer na tela do monitor (ao abrir, com a página parada). */
  aquecerTela(alvo: WebGLRenderTarget, aspTela: number): void;
  tunel: Tunel;
  readonly desvioCamera: Vector3;
  medir(): void;
  /** O fator da resolução (0..1) que a régua de tempo de quadro (src/placa.ts) escolheu; 1 = a da tela. */
  escalar(fator: number): void;
  desenhar(t: number): void;
  /** O universo atrás (nebulosa e poeira): 0..1. */
  universo(k: number): void;
  /** Onde está o ponteiro (px da janela): a poeira perto dele se mexe. */
  ponteiro(x: number, y: number): void;
  /** A e B: a foto toma o lugar da página real (a do topo ou a rolada). */
  trocarPorFoto(foto: 'topo' | 'rolado'): void;
  /** A e B: quanto a página já se soltou, de 0 (tela cheia) a 1 (na parede); o desenho persegue com mola. */
  puxar(alvo: number): void;
  /** C: monta os pedaços (as fileiras, de cima para baixo) a partir da foto do topo. */
  desmontar(fileiras: Retangulo[][]): void;
  /** C: solta a próxima fileira; false quando não sobrou nenhuma. */
  soltarProxima(): boolean;
}

/** As vagas: uma para a página inteira (A e B), ou uma para cada pedaço (C), nas duas paredes perto da câmera. */
function vagasDe(versao: Versao): Vaga[] {
  // (2026-12-02) a página fica na frente da colagem (x 1,33: as telas da parede vão de 1,35 a 1,70), na altura de uma
  // fileira dela (y 0,5), para as vizinhas encostarem sem buraco
  if (versao !== 'c') return [{ pos: new Vector3(-1.33, 0.5, -1.2), giro: 1.2, largura: LARGURA_TELA, altura: LARGURA_TELA / 1.6 }];
  // perto da câmera (de 0,4 a 2,6 m à frente do plano da tela), nas duas paredes e nas três fileiras: assim os pedaços
  // ficam dos lados e o meio da tela sobra para a frase
  const v: Vaga[] = [];
  let s = 41;
  const r = (): number => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  for (let col = 0; col < 3; col++) for (let fila = 0; fila < 3; fila++) for (const lado of [-1, 1]) {
    r();
    const largura = LARGURA_TELA;
    v.push({ pos: new Vector3(lado * (1.45 + 0.2 * r()), -1.05 + fila * 1.05 + (r() - 0.5) * 0.2, 2.6 - col * 1.1 - r() * 0.3), giro: (r(), -lado * 1.2), largura, altura: largura / 1.6 });
  }
  return v;
}

export function criarPassagem(tela: HTMLCanvasElement, versao: Versao): Passagem {
  const renderer = new WebGLRenderer({ canvas: tela, antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = SRGBColorSpace;
  const cena = new Scene();
  // perto = 0,3 m (nada chega mais perto da câmera que isso): dá à profundidade a precisão que separa as telas
  const cam = new PerspectiveCamera(FOV, 1, 0.3, 220);
  const desvio = new Vector3();
  const vagas = vagasDe(versao);
  const tunel = criarTunel(vagas);
  cena.add(tunel.grupo);

  const carregar = (url: string): Promise<Texture> => new Promise((ok) => new TextureLoader().load(url, (t) => {
    t.colorSpace = SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); ok(t);
  }));
  const fotos: Record<'topo' | 'rolado' | 'wa', Texture | null> = { topo: null, rolado: null, wa: null };
  // (2026-12-02, Guilherme: "no inicio no site fake, ta dando gargalos, somos obrigados a arrumar isso") montar o túnel
  // travava a página uns 0,8 s com o site falso na tela: o primeiro desenho compilava tudo e subia para a placa umas
  // 20 imagens grandes de uma vez. Agora: compila em paralelo (sem esperar a placa), e as imagens sobem uma por vez,
  // no tempo livre entre os quadros; o primeiro desenho já não tem nada pesado para fazer.
  const folga = (): Promise<void> => new Promise((r) => {
    if ('requestIdleCallback' in window) (window as unknown as { requestIdleCallback: (f: () => void, o: { timeout: number }) => void }).requestIdleCallback(() => r(), { timeout: 150 });
    else setTimeout(r, 16);
  });
  // a foto que toma o lugar da página falsa: a 1x (1440 px) basta numa tela de até ~1520 px reais; acima, a 2x (senão a
  // troca da página pela foto aparece, a foto mais macia). A 2x pesa ~33 MB na placa; a 1x, um quarto disso.
  const nx = innerWidth * Math.min(devicePixelRatio || 1, 2) <= 1520 ? '1x' : '2x';
  const pronto = Promise.all([
    carregar(`/ativos/sites/site-astros-topo-${nx}.webp`).then((t) => { fotos.topo = t; }),
    versao === 'a' ? carregar(`/ativos/sites/site-astros-rolado-${nx}.webp`).then((t) => { fotos.rolado = t; }) : Promise.resolve(),
    carregar(`/ativos/sites/site-astros-wa-${nx}.png`).then((t) => { t.minFilter = LinearFilter; t.generateMipmaps = false; fotos.wa = t; }),
    tunel.carregadas,
  ]).then(async ([, , , texturas]) => {
    pagina.visible = true;
    (pagina.material as ShaderMaterial).uniforms.uTex.value = fotos.topo;
    (pagina.material as ShaderMaterial).uniforms.uWa.value = fotos.wa;
    await renderer.compileAsync(cena, cam);
    for (const t of [fotos.topo, fotos.rolado, fotos.wa, ...texturas]) {
      if (!t) continue;
      await folga();
      renderer.initTexture(t);
    }
    pagina.visible = false;
  });

  // ---- o universo atrás
  const uFundo = { uTempo: { value: 0 }, uAsp: { value: 1.6 }, uForca: { value: 0 }, uCorte: { value: new Vector2(1, 1) }, uLinear: { value: 0 } };
  const fundo = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    uniforms: uFundo, vertexShader: V_FUNDO, fragmentShader: F_FUNDO, transparent: true, depthTest: false, depthWrite: false, blending: NormalBlending,
  }));
  fundo.frustumCulled = false; fundo.renderOrder = -10;
  cena.add(fundo);
  const N_POEIRA = 2400;
  const pos = new Float32Array(N_POEIRA * 3), dado = new Float32Array(N_POEIRA * 4);
  {
    let s = 9;
    const r = (): number => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    for (let i = 0; i < N_POEIRA; i++) {
      pos.set([(r() - 0.5) * 3.2, (r() - 0.5) * 4.4, 9 - Math.pow(r(), 0.8) * 75], i * 3);
      dado.set([0.02 + 0.05 * Math.pow(r(), 3), r(), 0.4 + 0.8 * r(), r()], i * 4);
    }
  }
  const gPoeira = new BufferGeometry();
  gPoeira.setAttribute('position', new BufferAttribute(pos, 3));
  gPoeira.setAttribute('aDado', new BufferAttribute(dado, 4));
  const uPoeira = {
    uTempo: { value: 0 }, uPx: { value: 800 }, uForca: { value: 0 }, uLinear: { value: 0 },
    uMouse: { value: new Vector2(9, 9) }, uVel: { value: new Vector2() }, uAgita: { value: 0 }, uAsp: { value: 1.6 },
  };
  // o ponteiro, em coordenadas da tela (-1..1), seguido com um atraso curto; a velocidade (em meias alturas de tela por
  // segundo) e o quanto ele mexeu há pouco (sobe rápido, cai em ~1 s)
  const mouse = { alvoX: 9, alvoY: 9, x: 9, y: 9, vx: 0, vy: 0, agita: 0, visto: false, antes: performance.now() / 1000 };
  const semMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const poeira = new Points(gPoeira, new ShaderMaterial({
    uniforms: uPoeira, vertexShader: V_POEIRA, fragmentShader: F_POEIRA, transparent: true, depthWrite: false, blending: AdditiveBlending,
  }));
  poeira.frustumCulled = false;
  cena.add(poeira);
  // as estrelas do canvas 2D, como fundo, só quando o túnel é desenhado na tela do monitor
  const uCeu = { uCeu: { value: null as Texture | null }, uCorte: uFundo.uCorte };
  const ceu = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    uniforms: uCeu, vertexShader: V_FUNDO, depthTest: false, depthWrite: false,
    fragmentShader: /* glsl */ `uniform sampler2D uCeu; uniform vec2 uCorte; varying vec2 vP;
      void main(){ vec2 uv = vP*uCorte*.5 + .5;
        vec3 c = (uv.x < 0. || uv.y < 0. || uv.x > 1. || uv.y > 1.) ? vec3(0.) : texture2D(uCeu, uv).rgb;
        gl_FragColor = vec4(c, 1.); }`,
  }));
  ceu.frustumCulled = false; ceu.renderOrder = -20; ceu.visible = false;
  cena.add(ceu);

  // ---- a página (ou os pedaços)
  const novoPlano = (): Mesh => {
    const m = new Mesh(new PlaneGeometry(1, 1), new ShaderMaterial({
      uniforms: {
        uTex: { value: null }, uWa: { value: null }, uTela: { value: null }, uRect: { value: new Vector4(0, 0, LARGURA, 900) },
        uJanela: { value: new Vector2(LARGURA, 900) }, uWaAqui: { value: 1 }, uTam: { value: new Vector2(1, 1) }, uRaio: { value: 0 },
        uVira: { value: 0 }, uFundo: { value: FUNDO_TUNEL }, uNevoa: { value: NEVOA_TUNEL }, uLonge: { value: 0 },
      },
      vertexShader: V_PLANO, fragmentShader: F_PLANO, transparent: true, side: DoubleSide,
    }));
    m.visible = false; m.renderOrder = 1;
    cena.add(m);
    return m;
  };
  const pagina = novoPlano();
  let Wp = 1, Hp = 1, alturaJanela = 900;
  // a mola de A e B
  let alvo = 0, x = 0, vel = 0, tAnterior = -1;

  type Peca = { m: Mesh; de: { x: number; y: number; w: number; h: number }; vaga: Vaga; giroZ: number; soltaEm: number };
  let fileiras: Peca[][] = [];
  let proxima = 0, tempoAgora = 0;

  // (2026-12-02, Guilherme: "vamos ter as 2 versoes para aparelhos mais fracos e mais fortes") numa placa que não dá
  // conta, a resolução do desenho desce em degraus (e volta quando sobra folga): o túnel continua andando liso
  let fatorResolucao = 1;
  function medir(): void {
    const W = tela.clientWidth || innerWidth, H = tela.clientHeight || innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2) * fatorResolucao);
    renderer.setSize(W, H, false);
    cam.aspect = W / H; cam.updateProjectionMatrix();
    Hp = 2 * D * Math.tan((FOV / 2) * Math.PI / 180); Wp = Hp * cam.aspect;
    alturaJanela = LARGURA / cam.aspect;
    uFundo.uAsp.value = cam.aspect;
    uPoeira.uPx.value = H * renderer.getPixelRatio() / (2 * Math.tan((FOV / 2) * Math.PI / 180));
  }

  /** Põe um plano entre a pose na tela cheia (k=0) e a vaga (k=1). */
  function colocar(m: Mesh, de: { x: number; y: number; w: number; h: number }, v: Vaga, k: number, giroZ = 0): void {
    const u = (m.material as ShaderMaterial).uniforms;
    // da tela (px da janela) para o mundo, no plano z=0 que enche a tela
    const x0 = ((de.x + de.w / 2) / LARGURA - 0.5) * Wp, y0 = (0.5 - (de.y + de.h / 2) / alturaJanela) * Hp;
    const w0 = (de.w / LARGURA) * Wp, h0 = (de.h / alturaJanela) * Hp;
    const w = w0 + (v.largura - w0) * k, h = h0 + (v.altura - h0) * k;
    // um arco: antes de ir para a parede, o pedaço recua para o fundo e volta (não passa raspando na câmera)
    const arco = Math.sin(Math.PI * k);
    m.position.set(x0 + (v.pos.x - x0) * k, y0 + (v.pos.y - y0) * k + arco * 0.12, v.pos.z * k - arco * 0.9);
    m.rotation.set(0, v.giro * k, giroZ * arco);
    m.scale.set(w, h, 1);
    u.uTam.value.set(w, h);
    u.uRaio.value = 0.03 * Math.min(1, k * 1.6);
    u.uLonge.value = Math.min(1, k * 2);
  }
  const suave = (k: number): number => { k = Math.min(1, Math.max(0, k)); return k * k * k * (k * (k * 6 - 15) + 10); };

  return {
    pronto, tunel, desvioCamera: desvio, medir,
    escalar(fator) { fatorResolucao = fator; medir(); },
    universo(k) { uFundo.uForca.value = k; uPoeira.uForca.value = k; },
    trocarPorFoto(foto) {
      const u = (pagina.material as ShaderMaterial).uniforms;
      u.uTex.value = fotos[foto]; u.uWa.value = fotos.wa; u.uWaAqui.value = 1;
      pagina.visible = true;
      colocar(pagina, { x: 0, y: 0, w: LARGURA, h: alturaJanela }, vagas[0], 0);
    },
    puxar(a) { alvo = a; },
    desmontar(lista) {
      let i = 0;
      const ordem = [...vagas];
      fileiras = lista.map((fila) => fila.map((ret) => {
        const m = novoPlano();
        const u = (m.material as ShaderMaterial).uniforms;
        u.uTex.value = fotos.topo; u.uWa.value = fotos.wa;
        u.uWaAqui.value = ret.wa ? 2 : 0;
        u.uRect.value.set(ret.x, ret.y, ret.w, ret.h);
        u.uTela.value = tunel.texturasPc[(i * 7 + 3) % tunel.texturasPc.length];
        // cada pedaço vai para a parede do lado dele: o da esquerda para a esquerda; os do meio alternam
        const cx = ret.x + ret.w / 2;
        const lado = cx < LARGURA * 0.42 ? -1 : cx > LARGURA * 0.58 ? 1 : i % 2 ? 1 : -1;
        let j = ordem.findIndex((v) => Math.sign(v.pos.x) === lado);
        if (j < 0) j = 0;
        const vaga = ordem.splice(j, 1)[0] ?? vagas[0];
        i++;
        m.visible = true;
        const p: Peca = { m, de: { ...ret }, vaga, giroZ: (Math.sin(i * 12.9898) * 0.5) * 0.6, soltaEm: -1 };
        colocar(m, p.de, vaga, 0);
        return p;
      }));
      proxima = 0;
    },
    soltarProxima() {
      const fila = fileiras[proxima];
      if (!fila) return false;
      fila.forEach((p, i) => { p.soltaEm = tempoAgora + i * 0.09; });
      proxima++;
      return proxima < fileiras.length;
    },
    renderer,
    usarCeu(canvas) {
      // (chamar de novo quando o canvas for repintado)
      const t = new CanvasTexture(canvas);
      t.colorSpace = SRGBColorSpace;
      uCeu.uCeu.value?.dispose();
      uCeu.uCeu.value = t;
    },
    desenharNaTela(t, rt, aspTela) {
      atualizar(t);
      // o mesmo campo horizontal (ou vertical) da janela, numa textura de outra proporção: a parte do meio da
      // textura é exatamente o quadro que a janela mostrava, e a tela do monitor, cobrindo a janela, mostra essa parte
      const A = cam.aspect, tv = Math.tan((FOV / 2) * Math.PI / 180);
      const tvRt = A >= aspTela ? (tv * A) / aspTela : tv;
      cam.aspect = aspTela; cam.fov = (2 * Math.atan(tvRt) * 180) / Math.PI; cam.updateProjectionMatrix();
      uFundo.uCorte.value.set(A >= aspTela ? 1 : aspTela / A, A >= aspTela ? A / aspTela : 1);
      uFundo.uLinear.value = 1; uPoeira.uLinear.value = 1;
      const px = uPoeira.uPx.value;
      uPoeira.uPx.value = rt.height / (2 * tvRt);
      ceu.visible = !!uCeu.uCeu.value;
      const agita = uPoeira.uAgita.value;
      uPoeira.uAgita.value = 0;
      renderer.setRenderTarget(rt);
      renderer.setClearColor(0x000000, 1);
      renderer.clear();
      renderer.render(cena, cam);
      renderer.setRenderTarget(null);
      renderer.setClearColor(0x000000, 0);
      ceu.visible = false;
      uFundo.uCorte.value.set(1, 1); uFundo.uLinear.value = 0; uPoeira.uLinear.value = 0; uPoeira.uPx.value = px;
      uPoeira.uAgita.value = agita;
      cam.aspect = A; cam.fov = FOV; cam.updateProjectionMatrix();
    },
    desenhar(t) {
      atualizar(t);
      renderer.render(cena, cam);
    },
    ponteiro(x, y) {
      if (semMovimento) return;
      const W = tela.clientWidth || innerWidth, H = tela.clientHeight || innerHeight;
      mouse.alvoX = (x / W) * 2 - 1; mouse.alvoY = 1 - (y / H) * 2;
      if (!mouse.visto) { mouse.x = mouse.alvoX; mouse.y = mouse.alvoY; mouse.visto = true; }
    },
    aquecerTela(rt, aspTela) {
      // a foto da página só fica visível depois do gesto; sem ela aqui, o programa dela para a textura do monitor
      // terminava de montar no primeiro quadro da saída da tela (~75 ms, 2026-12-02)
      const v = pagina.visible;
      pagina.visible = true;
      this.desenharNaTela(0, rt, aspTela);
      pagina.visible = v;
    },
  };

  function atualizar(t: number): void {
    {
      tempoAgora = t;
      const dt = tAnterior < 0 ? 0 : Math.min(0.05, t - tAnterior); tAnterior = t;
      uFundo.uTempo.value = t; uPoeira.uTempo.value = t; tunel.tempo(t);
      // (o ponteiro anda no relógio de verdade: com ?t= congelado, a poeira ainda responde ao mouse)
      const agoraReal = performance.now() / 1000, dtm = Math.min(0.05, agoraReal - mouse.antes);
      mouse.antes = agoraReal;
      if (mouse.visto && dtm > 0) {
        const dt = dtm;
        const k = 1 - Math.exp(-dt / 0.12);   // o centro da poeira mexida vem um pouco atrás do ponteiro (um rastro)
        const nx = mouse.x + (mouse.alvoX - mouse.x) * k, ny = mouse.y + (mouse.alvoY - mouse.y) * k;
        const kv = 1 - Math.exp(-dt / 0.2);
        mouse.vx += (((nx - mouse.x) * cam.aspect) / dt - mouse.vx) * kv;
        mouse.vy += ((ny - mouse.y) / dt - mouse.vy) * kv;
        mouse.x = nx; mouse.y = ny;
        const rapidez = Math.hypot(mouse.vx, mouse.vy);
        const alvoAgita = Math.min(1, rapidez / 1.2);
        mouse.agita += (alvoAgita - mouse.agita) * (1 - Math.exp(-dt / (alvoAgita > mouse.agita ? 0.12 : 0.9)));
        const teto = Math.min(1, 2.5 / Math.max(rapidez, 1e-6));
        uPoeira.uMouse.value.set(mouse.x, mouse.y);
        uPoeira.uVel.value.set(mouse.vx * teto, mouse.vy * teto);
        uPoeira.uAgita.value = mouse.agita;
        uPoeira.uAsp.value = cam.aspect;
      }
      cam.position.set(desvio.x, desvio.y, D + desvio.z);
      // A e B: a mola (criticamente amortecida: sai devagar, anda e assenta sem tranco)
      if (pagina.visible) {
        const w = 2.1;
        vel += (w * w * (alvo - x) - 2 * w * vel) * dt; x += vel * dt;
        const k = suave(x);
        const u = (pagina.material as ShaderMaterial).uniforms;
        // a janela da página passa da altura da tela de quem vê para 900 (a proporção das telas do túnel)
        const alto = alturaJanela + (900 - alturaJanela) * k;
        u.uRect.value.set(0, 0, LARGURA, alto);
        u.uJanela.value.set(LARGURA, alto);
        colocar(pagina, { x: 0, y: 0, w: LARGURA, h: alturaJanela }, vagas[0], k);
      }
      // C: cada pedaço voa para a vaga dele e, no caminho, vira uma tela do túnel
      for (const fila of fileiras) for (const p of fila) {
        const k = p.soltaEm < 0 ? 0 : suave((t - p.soltaEm) / 2.3);
        colocar(p.m, p.de, p.vaga, k, p.giroZ);
        const u = (p.m.material as ShaderMaterial).uniforms;
        u.uVira.value = Math.min(1, Math.max(0, (k - 0.45) / 0.4));
        u.uRaio.value = 0.006 + 0.024 * k;
      }
    }
  }
}
