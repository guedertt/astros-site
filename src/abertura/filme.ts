// O filme pré-renderizado da abertura (2026-12-02; Guilherme: "pré-renderizar no Blender", tocado pelo scroll indo e
// voltando, o monitor com o túnel ao vivo). Do monitor até as nuvens: o quarto, o prédio, os vizinhos e a cidade,
// renderizados no Blender (blender/filme/) e guardados como vídeo H.264 (scripts/abertura/filme-video.mjs).
//
// Como toca: o vídeo inteiro é baixado uma vez (uns MB); a WebCodecs decodifica, pelo processador, só os quadros
// em volta do ponto atual (um grupo de quadros por vez: o vídeo tem um quadro-chave a cada 8) e cada quadro vira uma
// imagem na placa. O desenho mistura os dois quadros vizinhos (o scroll anda entre um e outro sem pular), alinhados
// pela maquete da cena (maquete.glb, de blender/filme/maquete.py: a distância de cada pixel) e, onde ela não chega (a
// cidade das placas), por um plano do par (planos.json, de scripts/filme/planos.py); ver F_FUNDO. Por cima,
// a tela do monitor com o túnel ao vivo: um plano no lugar exato da tela, visto pela mesma câmera do Blender naquele
// quadro (camera.json), atrás das peças que a tapam (oclusores.glb, só profundidade). Sem a WebCodecs, um <video>
// procura o quadro (mais lento, sem a mistura).

import {
  BufferAttribute, BufferGeometry, DepthTexture, DoubleSide, LinearFilter, NoColorSpace, Mesh, MeshBasicMaterial, OrthographicCamera,
  PerspectiveCamera, PlaneGeometry, Quaternion, RedFormat, Scene, ShaderMaterial, Texture, UnsignedByteType, Vector2, Vector3,
  Vector4, VideoTexture, WebGLRenderTarget, type WebGLRenderer,
} from 'three';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GLSL_COMUM, GLSL_VEU } from '../regua/glsl';
import { lerMp4, type TrilhaH264 } from './mp4';

export interface DadosFilme {
  fps: number;
  quadros: number;
  /** O trecho automático: da tela cheia até o monitor centralizado (toca sozinho, sem scroll). */
  auto: [number, number];
  /** A parada vendo a cidade de cima (o scroll anda mais devagar ali). */
  parada: [number, number];
  /** Daqui em diante, dentro da nuvem. */
  nuvem: number;
  corNuvem?: [number, number, number];
  /** Por quadro: posição (x, y, z), rotação (quatérnio x, y, z, w) e o campo vertical em graus, nas coordenadas do three. */
  cam: number[][];
  /** Por quadro: quanto a imagem muda até o próximo (blender/filme/ritmo.py); a página distribui o scroll por isso. */
  ritmo?: number[];
}

export interface Filme {
  readonly pronto: Promise<void>;
  readonly dados: DadosFilme;
  /** Quantos quadros já estão prontos em volta de f (para quem espera o trecho automático). */
  prontosEm(de: number, ate: number): boolean;
  /** Pede o trecho em volta de f (direção +1 ou -1: decodifica antes o que vem pela frente). */
  pedir(f: number, direcao: number): void;
  /** Desenha o quadro f (contínuo) e a tela do monitor com o túnel (null: a tela fica como foi renderizada).
   *  Devolve o quadro que de fato apareceu (outro, se o pedido ainda não decodificou; -1 se nenhum). */
  desenhar(f: number, tunel: Texture | null): number;
  /** O tamanho da tela do monitor no quadro f, em pixels da janela (0: não aparece). */
  telaPx(f: number): number;
  /** Se algum pixel da tela do monitor apareceu no último desenho dela (de fora do quarto ela fica atrás da parede). */
  telaAparece(): boolean;
  /** O véu de nuvem por cima do vídeo: os mesmos números do véu da régua (veuDaSubida); (0, 0, 0, 0) = sem nuvem. */
  veu(quanto: number, voo: number, raio: number, calor: number): void;
  /** Desenha uma vez, num pixel só da tela, o que o filme usa (chamar com a página parada: ao abrir). */
  aquecer(): void;
  medir(largura: number, altura: number): void;
  liberar(): void;
}

const V_FUNDO = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
// A nuvem do fim é desenhada aqui, por cima do vídeo, com a mesma conta da Terra (GLSL_VEU): no último quadro do
// filme e no primeiro da Terra, com o mesmo uVeu, os dois mostram o mesmo pixel. A régua leva o resultado do véu de
// VAZIO a TETO antes do sRGB (revelacao.ts); aqui o vídeo passa para essa escala, recebe o véu e volta (sem véu, o
// vídeo sai exatamente como entrou).
const F_FUNDO = /* glsl */ `
${GLSL_COMUM}
${GLSL_VEU}
uniform sampler2D uA, uB; uniform float uMistura; uniform vec4 uRecorte;
// O alinhamento por um plano (2026-12-03, scripts/filme/planos.py). Misturar dois quadros vizinhos ponto a ponto
// dobrava a imagem onde a câmera anda muito de um para o outro (a fachada, a subida sobre a cidade). Com o plano da
// cena (o chão, a fachada), cada pixel da câmera do ponto atual (M) vira um raio, o raio bate no plano, e o ponto é
// lido no quadro de baixo (A) e no de cima (B), cada um pela sua câmera: os dois concordam e a mistura sai nítida.
// Cada câmera vem como origem (o), frente (f) e os eixos da imagem (r, u): os de M multiplicados pela tangente do
// campo (para montar o raio), os de A e B divididos por ela (para projetar).
// (2026-12-03, tarde; Guilherme: "o video na tela do pc fica solto", "o quarto ainda tem blur [...] só quando to
// olhando pela janela") Olhando de fora, a fachada fica perto e o quarto longe: nenhum plano alinha os dois. Onde a
// maquete da cena existe (blender/filme/maquete.py: o prédio, o quarto, os vizinhos), o raio para na distância que
// ela tem naquele pixel (uProfM, desenhada da câmera M): o ponto é exato, perto ou longe. E se o ponto está escondido
// num dos dois quadros (atrás do batente, visto de outro lugar), vale só o outro (uProfA, uProfB). Onde a maquete não
// tem nada (a cidade das placas), o plano do par, como antes.
#include <packing>
uniform float uAlinha, uTemPlano, uTemMaquete; uniform vec4 uPlano;
uniform sampler2D uProfM, uProfA, uProfB; uniform vec2 uPertoLonge;
uniform vec3 uMo, uMf, uMr, uMu, uAo, uAf, uAr, uAu, uBo, uBf, uBr, uBu;
varying vec2 vUv;
// a distância (ao longo da frente da câmera) da maquete no ponto p de uma das profundidades; -1 onde não há nada
float distancia(sampler2D t, vec2 p) {
  float z = texture(t, p).x;
  return z > .99999 ? -1. : -perspectiveDepthToViewZ(z, uPertoLonge.x, uPertoLonge.y);
}
const vec3 VAZIO_F = vec3(.0015, .0021, .0040), TETO_F = vec3(.985, .972, .950);
// p no quadro 16:9 inteiro, de 0 a 1, y para cima (a imagem do vídeo vem de cima para baixo)
// (as texturas do vídeo chegam com a curva sRGB: desfeita aqui, para a mistura e o véu serem em luz linear)
vec3 linear(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
vec3 ler(sampler2D t, vec2 p) { return linear(textureLod(t, vec2(p.x, 1. - p.y), 0.).rgb); }
vec2 naImagem(vec3 X, vec3 o, vec3 f, vec3 r, vec3 u) {
  vec3 v = X - o; float z = dot(v, f);
  return z > 1e-4 ? vec2(dot(v, r), dot(v, u)) / z * .5 + .5 : vec2(-1.);
}
// 1 dentro do quadro, caindo a 0 no último 1% da beira (o outro quadro cobre ali)
float dentro(vec2 p) { vec2 b = smoothstep(0., .01, p) * (1. - smoothstep(.99, 1., p)); return b.x * b.y; }
void main(){
  vec2 uv = uRecorte.xy + vUv*uRecorte.zw;
  vec3 cor = vec3(0.);
  float alinhado = 0.;
  if (uAlinha > .5) {
    // d tem a frente de M com tamanho 1: andar t por ele é andar t metros para a frente de M
    vec3 d = uMf + (uv.x * 2. - 1.) * uMr + (uv.y * 2. - 1.) * uMu;
    float t = uTemMaquete > .5 ? distancia(uProfM, uv) : -1.;
    bool daMaquete = t > 0.;
    if (!daMaquete && uTemPlano > .5) {
      float den = dot(uPlano.xyz, d);
      t = abs(den) > 1e-6 ? (uPlano.w - dot(uPlano.xyz, uMo)) / den : -1.;
    }
    if (t > 0.) {
      vec3 X = uMo + d * t;
      vec2 pa = naImagem(X, uAo, uAf, uAr, uAu), pb = naImagem(X, uBo, uBf, uBr, uBu);
      float va = 1., vb = 1.;
      if (daMaquete) {
        float za = distancia(uProfA, pa), zb = distancia(uProfB, pb);
        if (za > 0. && dot(X - uAo, uAf) > za * 1.03 + .03) va = 0.;
        if (zb > 0. && dot(X - uBo, uBf) > zb * 1.03 + .03) vb = 0.;
      }
      float wa = (1. - uMistura) * dentro(pa) * va, wb = uMistura * dentro(pb) * vb;
      if (wa + wb > 1e-4) { cor = (ler(uA, pa) * wa + ler(uB, pb) * wb) / (wa + wb); alinhado = 1.; }
    }
  }
  // sem maquete nem plano (ou fora deles): a mistura simples, ponto a ponto
  if (alinhado < .5) cor = mix(ler(uA, uv), ler(uB, uv), uMistura);
  vec4 c = vec4(cor, 1.);
  // (2026-12-03) Sem a "bruma da cidade" (um desfoque na subida, feito para esconder a grade da cidade do Blender): a
  // cidade do filme agora é a do site (as placas, já com a névoa dela em cada altura), nítida como na referência dele
  // (referencias/cidade-2026-11-25/8-subindo-t29.5.png), e com a subida mais curta o desfoque virava um mosaico.
  // A chegada à nuvem é só o véu, o mesmo da Terra.
  if (uVeu.x > 0.) c.rgb = VAZIO_F + veuDeNuvem((c.rgb - VAZIO_F) / (TETO_F - VAZIO_F), vUv) * (TETO_F - VAZIO_F);
  gl_FragColor = c;
  #include <colorspace_fragment>
}`;

// (2026-12-03, noite; Guilherme: "ainda está travando no meu pc, a partir do momento em que ele sai do monitor ja começa
// a travar e gargalar") O vídeo é decodificado pelo processador. Pela placa (o que o Chrome escolhe sozinho no Windows),
// o decodificador roda na mesma linha do processo da placa que desenha a página: no Chrome com janela, cada grupo de
// quadros prendia essa linha ~40 ms (rastro do Chrome: D3DVideoDecoder::DoDecode e PictureBufferGPUResourceInitDone,
// 98% da linha ocupada) e a página caía para 5-20 quadros/s, com paradas de até 2,6 s na cidade. Pelo processador, 60
// quadros/s do quarto às nuvens (scripts/abertura/medir-filme.mjs --janela; no Chrome sem janela, onde os testes rodavam
// antes, a placa não travava a página: medir sempre com --janela). Sem o modo de "pouca demora" (optimizeForLatency), o
// decodificador usa mais linhas do processador: 91 quadros por segundo em vez de 53. Dois ou três decodificadores ao
// mesmo tempo não rendem mais (disputam as mesmas linhas, e o grupo que se vê agora fica pronto depois): um só.
// Para comparar: ?decodificador=placa, ?latencia=1.
class Decodificador {
  private dec: VideoDecoder;
  private quadros = new Map<number, ImageBitmap>();
  private rodando: Promise<void> | null = null;
  private janela: [number, number] = [0, 0];
  private chaves: number[];
  private ultimo = { i: 0, direcao: 1 };
  private convertendo = 0;
  private tentativas = new Map<number, number>();
  constructor(private trilha: TrilhaH264, private dados: ArrayBuffer, private fps: number, private manter: number) {
    this.chaves = trilha.amostras.flatMap((a, i) => (a.chave ? [i] : []));
    this.dec = new VideoDecoder({
      output: (vf) => {
        const j = Math.round((vf.timestamp * this.fps) / 1e6);
        if (j < this.janela[0] || j > this.janela[1] || this.quadros.has(j)) { vf.close(); return; }
        // a imagem sai do quadro decodificado e o quadro volta para o decodificador
        this.convertendo++;
        createImageBitmap(vf).then((bmp) => {
          vf.close();
          if (j < this.janela[0] || j > this.janela[1] || this.quadros.has(j)) { bmp.close(); return; }
          this.quadros.set(j, bmp);
        }).catch(() => vf.close()).finally(() => { this.convertendo--; });
      },
      error: (e) => console.warn('Astros: o decodificador do filme falhou', e),
    });
  }
  async configurar(): Promise<boolean> {
    const params = new URLSearchParams(location.search);
    const base: VideoDecoderConfig = {
      codec: this.trilha.codec, description: this.trilha.avcC, codedWidth: this.trilha.largura, codedHeight: this.trilha.altura,
      optimizeForLatency: params.get('latencia') === '1',
    };
    // pelo processador; onde o navegador não decodifica assim, o que ele escolher
    const ordem: HardwareAcceleration[] = params.get('decodificador') === 'placa' ? ['prefer-hardware', 'no-preference'] : ['prefer-software', 'no-preference'];
    for (const hardwareAcceleration of ordem) {
      const config = { ...base, hardwareAcceleration };
      if (!(await VideoDecoder.isConfigSupported(config).then((r) => !!r.supported).catch(() => false))) continue;
      this.dec.configure(config);
      return true;
    }
    return false;
  }
  quadro(i: number): ImageBitmap | undefined { return this.quadros.get(i); }
  tem(i: number): boolean { return this.quadros.has(i); }
  /** O quadro pronto mais perto de i (para não mostrar preto enquanto o certo decodifica). */
  maisPerto(i: number): number {
    if (this.quadros.has(i)) return i;
    let melhor = -1, dist = 1e9;
    for (const j of this.quadros.keys()) { const d = Math.abs(j - i); if (d < dist) { dist = d; melhor = j; } }
    return melhor;
  }
  /** Garante os quadros de i - atras a i + frente (decodifica grupo a grupo a partir do quadro-chave). */
  pedir(i: number, direcao: number): void {
    this.ultimo = { i, direcao };
    const n = this.trilha.amostras.length;
    const frente = direcao >= 0 ? this.manter - 4 : 4, atras = direcao >= 0 ? 4 : this.manter - 4;
    const a = Math.max(0, Math.floor(i) - atras), b = Math.min(n - 1, Math.ceil(i) + frente);
    this.janela = [a, b];
    for (const [j, bmp] of this.quadros) if (j < a || j > b) { bmp.close(); this.quadros.delete(j); }
    if (this.rodando) return;
    // o primeiro que falta, na ordem em que vai ser visto
    const ordem: number[] = [];
    const c = Math.round(i);
    for (let d = 0; d <= Math.max(frente, atras); d++) {
      if (direcao >= 0) { if (c + d <= b) ordem.push(c + d); if (d && c - d >= a) ordem.push(c - d); }
      else { if (c - d >= a) ordem.push(c - d); if (d && c + d <= b) ordem.push(c + d); }
    }
    // (um quadro que já falhou duas vezes fica para trás: nada de laço sem fim se o decodificador perder um)
    const falta = ordem.find((j) => !this.quadros.has(j) && (this.tentativas.get(j) ?? 0) < 2);
    if (falta === undefined) return;
    this.tentativas.set(falta, (this.tentativas.get(falta) ?? 0) + 1);
    let k0 = 0;
    for (const k of this.chaves) if (k <= falta) k0 = k; else break;
    const k1 = Math.min(b, (this.chaves.find((k) => k > falta) ?? n) - 1);
    this.rodando = this.rodar(k0, Math.max(k1, falta)).finally(() => {
      this.rodando = null;
      for (const j of this.quadros.keys()) this.tentativas.delete(j);
      this.pedir(this.ultimo.i, this.ultimo.direcao);
    });
  }
  private async rodar(k0: number, k1: number): Promise<void> {
    const dt = 1e6 / this.fps;
    for (let j = k0; j <= k1; j++) {
      const a = this.trilha.amostras[j];
      this.dec.decode(new EncodedVideoChunk({
        type: j === k0 ? 'key' : 'delta', timestamp: Math.round(j * dt), duration: Math.round(dt),
        data: new Uint8Array(this.dados, a.offset, a.tamanho),
      }));
    }
    await this.dec.flush();
    // as imagens saem um pouco depois (createImageBitmap): espera todas chegarem
    for (let k = 0; this.convertendo > 0 && k < 100; k++) await new Promise((r) => setTimeout(r, 4));
  }
  liberar(): void {
    for (const bmp of this.quadros.values()) bmp.close();
    this.quadros.clear();
    if (this.dec.state !== 'closed') this.dec.close();
  }
}

export function criarFilme(renderer: WebGLRenderer, caminho: string, versao: 'forte' | 'fraco', raiz = '/ativos/filme',
  aoBaixar?: (fracao: number) => void): Filme {
  const base = `${raiz}/${caminho}`;
  let dados: DadosFilme = { fps: 24, quadros: 1, auto: [0, 0], parada: [0, 0], nuvem: 1e9, cam: [] };
  let dec: Decodificador | null = null;
  let video: HTMLVideoElement | null = null;
  // as duas imagens misturadas (o quadro de baixo e o de cima de f)
  const tA = new Texture(), tB = new Texture();
  // sem a pirâmide de tamanhos (mipmaps): o quadro sai sempre do tamanho cheio, e cada quadro novo sobe sem refazê-la
  // (2026-12-03, Guilherme: "o site ainda ta lagando depois que sai da tela do monitor") as imagens sobem como RGBA comum
  // e a curva sRGB é desfeita no shader (ler): subir a imagem de um quadro para uma textura sRGB tirava o Chrome do
  // caminho rápido, e cada quadro novo custava ~1 quadro de tela (no quarto, 33-50 ms por quadro da página; com RGBA
  // comum, 16,7). Medido com a sessão de scroll de teste, nas duas versões do vídeo (o tamanho não mudava nada).
  for (const t of [tA, tB]) { t.colorSpace = NoColorSpace; t.flipY = false; t.generateMipmaps = false; t.minFilter = LinearFilter; }
  let idA = -1, idB = -1;
  const uFundo = {
    uA: { value: tA as Texture }, uB: { value: tB as Texture }, uMistura: { value: 0 }, uRecorte: { value: [0, 0, 1, 1] },
    uVeu: { value: new Vector4() },
    uAlinha: { value: 0 }, uTemPlano: { value: 0 }, uPlano: { value: new Vector4() },
    uTemMaquete: { value: 0 }, uProfM: { value: null as Texture | null }, uProfA: { value: null as Texture | null },
    uProfB: { value: null as Texture | null }, uPertoLonge: { value: new Vector2(0.1, 1000) },
    uMo: { value: new Vector3() }, uMf: { value: new Vector3() }, uMr: { value: new Vector3() }, uMu: { value: new Vector3() },
    uAo: { value: new Vector3() }, uAf: { value: new Vector3() }, uAr: { value: new Vector3() }, uAu: { value: new Vector3() },
    uBo: { value: new Vector3() }, uBf: { value: new Vector3() }, uBr: { value: new Vector3() }, uBu: { value: new Vector3() },
  };
  // os planos de alinhamento, um por par de quadros (null: o par fica na mistura simples, como o quarto por dentro)
  let planos: (number[] | null)[] = [];
  const fundo = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ uniforms: uFundo, vertexShader: V_FUNDO, fragmentShader: F_FUNDO, depthTest: false, depthWrite: false }));
  fundo.frustumCulled = false;
  const cenaFundo = new Scene();
  cenaFundo.add(fundo);
  const ortho = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  // a tela do monitor e o que a tapa
  const cena3d = new Scene();
  const cam = new PerspectiveCamera(40, 16 / 9, 0.05, 500);
  const matTela = new MeshBasicMaterial({ toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  let tela: Mesh | null = null;
  const cantos: Vector3[] = [];
  let aspecto = 16 / 9;
  const ASPECTO_FILME = 16 / 9;
  // (2026-12-03) a maquete da cena (blender/filme/maquete.py) e a distância de cada pixel nas câmeras M, A e B (ver
  // F_FUNDO). Só profundidade: a cor de cada alvo nem é escrita. M no tamanho do quadro na tela; A e B, que só servem
  // para saber o que cada quadro esconde, na metade.
  const cenaMaquete = new Scene();
  let temMaquete = false;
  const camMaq = new PerspectiveCamera(40, ASPECTO_FILME, uFundo.uPertoLonge.value.x, uFundo.uPertoLonge.value.y);
  const alvoProf = (): WebGLRenderTarget => {
    const rt = new WebGLRenderTarget(16, 9, { format: RedFormat, type: UnsignedByteType, depthBuffer: true });
    rt.depthTexture = new DepthTexture(16, 9);
    return rt;
  };
  let profM = alvoProf(), profA = alvoProf(), profB = alvoProf();
  let profIdA = -1, profIdB = -1;
  uFundo.uProfM.value = profM.depthTexture; uFundo.uProfA.value = profA.depthTexture; uFundo.uProfB.value = profB.depthTexture;
  const semMaquete = new URLSearchParams(location.search).has('semMaquete');

  // um arquivo que falta tem que falhar (e não virar a página de erro lida como dado): quem chama troca para a saída A
  const pegar = (url: string): Promise<Response> => fetch(url).then((r) => {
    if (!r.ok) throw new Error(`${url}: ${r.status}`);
    return r;
  });
  const pronto = (async () => {
    // sem o arquivo dos planos, a mistura simples de antes (não trava nada); ?semPlanos compara com ela
    if (!new URLSearchParams(location.search).has('semPlanos')) {
      pegar(`${base}/planos.json`).then((r) => r.json() as Promise<{ planos?: (number[] | null)[] }>)
        .then((p) => { planos = p.planos ?? []; })
        .catch((e) => console.warn('Astros: sem os planos de alinhamento do filme; mistura simples.', e));
    }
    const [cj, tj] = await Promise.all([
      pegar(`${base}/camera.json`).then((r) => r.json() as Promise<DadosFilme>),
      pegar(`${raiz}/tela.json`).then((r) => r.json() as Promise<{ cantos: number[][] }>),
    ]);
    dados = cj;
    for (const c of tj.cantos) cantos.push(new Vector3(c[0], c[1], c[2]));
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(cantos.flatMap((v) => [v.x, v.y, v.z])), 3));
    g.setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    tela = new Mesh(g, matTela);
    tela.frustumCulled = false;
    tela.renderOrder = 2;
    // (2026-12-03, noite) a consulta de oclusão da placa conta se algum pixel da tela passou pelo teste de profundidade
    // (a parede, o batente e o que mais a tapa já foram desenhados antes: renderOrder 1)
    tela.onBeforeRender = () => {
      if (consulta || !gl2) return;
      consulta = gl2.createQuery();
      if (consulta) { gl2.beginQuery(gl2.ANY_SAMPLES_PASSED_CONSERVATIVE, consulta); abriu = true; }
    };
    tela.onAfterRender = () => { if (abriu && gl2) { gl2.endQuery(gl2.ANY_SAMPLES_PASSED_CONSERVATIVE); abriu = false; } };
    cena3d.add(tela);
    // a maquete (comprimida: Draco, decodificado fora da linha principal): a distância de cada pixel para o alinhamento
    // e, (2026-12-03, noite; Guilherme: "pode fazer isso [...] da maquete") também o que tapa a tela do monitor, no lugar
    // do oclusores.glb (1 MB a menos para baixar). Para tapar, ela vai 1 cm para trás ao longo de cada raio da câmera: a
    // própria moldura do monitor (no mesmo plano da tela, e a maquete guarda a posição com ~1 mm de erro) não come a
    // beira do túnel, e o que está de fato na frente (batente, cadeira, parede) continua tapando. Sem a maquete, o
    // oclusores.glb de antes. ?semMaquete compara o alinhamento; ?oclusores, o que tapa.
    const tapar = async (cena: Scene): Promise<void> => {
      const gltf = await new GLTFLoader().loadAsync(`${raiz}/oclusores.glb`);
      const prof = new MeshBasicMaterial({ colorWrite: false });
      gltf.scene.traverse((o) => { if ((o as Mesh).isMesh) { (o as Mesh).material = prof; o.renderOrder = 1; o.frustumCulled = false; } });
      cena.add(gltf.scene);
    };
    if (!semMaquete) {
      try {
        const draco = new DRACOLoader().setDecoderPath('/ativos/draco/');
        const gltf = await new GLTFLoader().setDRACOLoader(draco).loadAsync(`${raiz}/maquete.glb`);
        draco.dispose();
        const prof = new MeshBasicMaterial({ colorWrite: false, side: DoubleSide });
        const recuada = new ShaderMaterial({
          vertexShader: /* glsl */ `void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); mv.xyz *= 1. + .01 / max(length(mv.xyz), 1e-3); gl_Position = projectionMatrix * mv; }`,
          fragmentShader: /* glsl */ `void main(){ gl_FragColor = vec4(0.); }`,
          colorWrite: false, side: DoubleSide,
        });
        const usarOclusores = new URLSearchParams(location.search).has('oclusores');
        gltf.scene.traverse((o) => {
          if (!(o as Mesh).isMesh) return;
          const m = o as Mesh;
          m.material = prof; m.frustumCulled = false;
          if (usarOclusores) return;
          const t = new Mesh(m.geometry, recuada);
          t.matrixAutoUpdate = false; t.renderOrder = 1; t.frustumCulled = false;
          m.updateWorldMatrix(true, false);
          t.matrix.copy(m.matrixWorld);
          cena3d.add(t);
        });
        cenaMaquete.add(gltf.scene);
        cenaMaquete.updateMatrixWorld(true);
        temMaquete = true;
        if (usarOclusores) await tapar(cena3d);
      } catch (e) {
        console.warn('Astros: sem a maquete do filme; o alinhamento fica só nos planos.', e);
      }
    }
    if (!temMaquete) {
      try { await tapar(cena3d); } catch (e) { console.warn('Astros: sem oclusores do filme; a tela não será tapada.', e); }
    }
    // os programas do filme (o fundo com a nuvem e a tela com o túnel) compilam agora, em paralelo, enquanto o túnel
    // ainda corre: compilados no primeiro quadro do filme, eles travavam a página ~0,9 s bem na saída da tela
    // (medido em 2026-12-02). A tela compila já com uma textura no lugar da do túnel (o mesmo programa).
    try {
      const antes = renderer.getRenderTarget();
      renderer.setRenderTarget(null);
      matTela.map = new Texture();
      const p = Promise.all([renderer.compileAsync(cenaFundo, ortho), renderer.compileAsync(cena3d, cam), renderer.compileAsync(cenaMaquete, camMaq)]);
      renderer.setRenderTarget(antes);
      await p;
    } catch (e) {
      console.warn('Astros: os programas do filme compilam no primeiro quadro.', e);
    }
    // o vídeo é a parte grande: lido aos pedaços, para a tela de carregamento mostrar o quanto já chegou
    const resposta = await pegar(`${base}/${versao}.mp4`);
    const total = Number(resposta.headers.get('content-length') ?? 0);
    let buf: ArrayBuffer;
    if (aoBaixar && total > 0 && resposta.body) {
      const leitor = resposta.body.getReader();
      const junto = new Uint8Array(total);
      let chegou = 0;
      for (;;) {
        const { done, value } = await leitor.read();
        if (done) break;
        junto.set(value, chegou);
        chegou += value.length;
        aoBaixar(Math.min(1, chegou / total));
      }
      buf = junto.buffer;
    } else buf = await resposta.arrayBuffer();
    if ('VideoDecoder' in window) {
      try {
        const trilha = lerMp4(buf);
        const d = new Decodificador(trilha, buf, dados.fps, versao === 'forte' ? 14 : 20);
        if (await d.configurar()) { dec = d; dec.pedir(0, 1); return; }
      } catch (e) {
        console.warn('Astros: o filme não decodificou pela WebCodecs; segue pelo <video>.', e);
      }
    }
    // sem WebCodecs: um <video> que procura o quadro pedido
    const v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.preload = 'auto';
    v.src = URL.createObjectURL(new Blob([buf], { type: 'video/mp4' }));
    await new Promise((ok, falha) => {
      v.addEventListener('loadeddata', ok, { once: true });
      v.addEventListener('error', () => falha(new Error('o <video> não abriu o filme')), { once: true });
    });
    video = v;
    const vt = new VideoTexture(v);
    vt.colorSpace = NoColorSpace; // (a curva sRGB é desfeita no shader, como nas imagens)
    vt.flipY = false;
    uFundo.uA.value = vt; uFundo.uB.value = vt;
  })();

  function poseEm(f: number): void {
    const n = dados.cam.length;
    const i0 = Math.max(0, Math.min(n - 1, Math.floor(f))), i1 = Math.min(n - 1, i0 + 1), k = Math.min(1, Math.max(0, f - i0));
    const a = dados.cam[i0], b = dados.cam[i1];
    cam.position.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k);
    const qa = new Quaternion(a[3], a[4], a[5], a[6]), qb = new Quaternion(b[3], b[4], b[5], b[6]);
    cam.quaternion.copy(qa.slerp(qb, k));
    const fov = a[7] + (b[7] - a[7]) * k;
    // o filme é 16:9 e cobre a janela: numa janela mais larga, a imagem perde em cima e embaixo (o campo vertical diminui)
    const tv = Math.tan((fov * Math.PI) / 360) * (aspecto > ASPECTO_FILME ? ASPECTO_FILME / aspecto : 1);
    cam.fov = (Math.atan(tv) * 360) / Math.PI;
    cam.aspect = aspecto;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }

  // as câmeras do alinhamento (ver F_FUNDO): A e B são as dos dois quadros do par; M, a do ponto f entre eles
  const qA = new Quaternion(), qB = new Quaternion(), qM = new Quaternion();
  const EIXO_X = new Vector3(1, 0, 0), EIXO_Y = new Vector3(0, 1, 0), FRENTE = new Vector3(0, 0, -1);
  function eixos(q: Quaternion, fov: number, f: Vector3, r: Vector3, u: Vector3, projetar: boolean): void {
    const tY = Math.tan((fov * Math.PI) / 360), tX = tY * ASPECTO_FILME;
    f.copy(FRENTE).applyQuaternion(q);
    r.copy(EIXO_X).applyQuaternion(q).multiplyScalar(projetar ? 1 / tX : tX);
    u.copy(EIXO_Y).applyQuaternion(q).multiplyScalar(projetar ? 1 / tY : tY);
  }
  let fovM = 40;
  function alinhar(i: number, k: number, pl: number[] | null): void {
    const a = dados.cam[i], b = dados.cam[i + 1], U = uFundo;
    if (pl) U.uPlano.value.set(pl[0], pl[1], pl[2], pl[3]);
    qA.set(a[3], a[4], a[5], a[6]); qB.set(b[3], b[4], b[5], b[6]); qM.copy(qA).slerp(qB, k);
    U.uAo.value.set(a[0], a[1], a[2]); eixos(qA, a[7], U.uAf.value, U.uAr.value, U.uAu.value, true);
    U.uBo.value.set(b[0], b[1], b[2]); eixos(qB, b[7], U.uBf.value, U.uBr.value, U.uBu.value, true);
    U.uMo.value.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k);
    fovM = a[7] + (b[7] - a[7]) * k;
    eixos(qM, fovM, U.uMf.value, U.uMr.value, U.uMu.value, false);
  }

  // a maquete vista de uma câmera do filme (o quadro 16:9 inteiro), só a profundidade
  function desenharProf(rt: WebGLRenderTarget, pos: Vector3 | number[], q: Quaternion, fov: number): void {
    if (pos instanceof Vector3) camMaq.position.copy(pos); else camMaq.position.set(pos[0], pos[1], pos[2]);
    camMaq.quaternion.copy(q);
    camMaq.fov = fov;
    camMaq.updateProjectionMatrix();
    camMaq.updateMatrixWorld();
    renderer.setRenderTarget(rt);
    renderer.clear(true, true, false);
    renderer.render(cenaMaquete, camMaq);
  }
  // o tamanho das profundidades: M com um pixel por pixel do quadro na tela (o quadro 16:9 inteiro, do qual a janela
  // mostra o recorte), A e B na metade
  function ajustarProf(): void {
    const r = uFundo.uRecorte.value;
    const w = Math.min(2048, Math.round(renderer.domElement.width / r[2])), h = Math.round(w / ASPECTO_FILME);
    if (profM.width === w && profM.height === h) return;
    profM.setSize(w, h);
    profA.setSize(w >> 1, h >> 1); profB.setSize(w >> 1, h >> 1);
    profIdA = profIdB = -1;
  }
  // as profundidades do par atual (alinhar já pôs as câmeras): M a cada quadro; A e B só quando o quadro muda
  function profundidades(): void {
    const antes = renderer.getRenderTarget();
    ajustarProf();
    // o quadro de cima virou o de baixo (o scroll andou um): a profundidade dele já está pronta
    if (profIdA !== idA && profIdB === idA) {
      [profA, profB] = [profB, profA]; [profIdA, profIdB] = [profIdB, profIdA];
      uFundo.uProfA.value = profA.depthTexture; uFundo.uProfB.value = profB.depthTexture;
    }
    desenharProf(profM, uFundo.uMo.value, qM, fovM);
    if (profIdA !== idA) { const c = dados.cam[idA]; desenharProf(profA, c, qA, c[7]); profIdA = idA; }
    if (profIdB !== idB) { const c = dados.cam[idB]; desenharProf(profB, c, qB, c[7]); profIdB = idB; }
    renderer.setRenderTarget(antes);
  }

  const projetado = new Vector3();
  // a tela aparece? (consulta de oclusão; o resultado chega um ou dois quadros depois)
  const gl2 = renderer.getContext() as WebGL2RenderingContext | null;
  let consulta: WebGLQuery | null = null, abriu = false, aparece = true;
  function colherConsulta(): void {
    if (!consulta || abriu || !gl2 || !gl2.getQueryParameter(consulta, gl2.QUERY_RESULT_AVAILABLE)) return;
    aparece = !!gl2.getQueryParameter(consulta, gl2.QUERY_RESULT);
    gl2.deleteQuery(consulta);
    consulta = null;
  }
  return {
    pronto,
    get dados() { return dados; },
    prontosEm(de, ate) {
      if (!dec) return !!video;
      for (let i = de; i <= ate; i++) if (!dec.tem(i)) return false;
      return true;
    },
    pedir(f, direcao) { dec?.pedir(f, direcao); },
    medir(largura, altura) {
      aspecto = largura / altura;
      // o recorte de "cobrir": a parte do quadro 16:9 que a janela mostra
      if (aspecto > ASPECTO_FILME) { const h = ASPECTO_FILME / aspecto; uFundo.uRecorte.value = [0, (1 - h) / 2, 1, h]; }
      else { const w = aspecto / ASPECTO_FILME; uFundo.uRecorte.value = [(1 - w) / 2, 0, w, 1]; }
    },
    telaAparece() { colherConsulta(); return aparece; },
    telaPx(f) {
      if (!cantos.length || !dados.cam.length) return 0;
      poseEm(f);
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, atras = 0;
      for (const c of cantos) {
        projetado.copy(c).project(cam);
        if (projetado.z > 1) atras++;
        x0 = Math.min(x0, projetado.x); x1 = Math.max(x1, projetado.x); y0 = Math.min(y0, projetado.y); y1 = Math.max(y1, projetado.y);
      }
      if (atras === 4 || x1 < -1 || x0 > 1 || y1 < -1 || y0 > 1) return 0;
      return ((x1 - x0) / 2) * renderer.domElement.width;
    },
    desenhar(f, tunel) {
      const n = Math.max(1, dados.quadros);
      f = Math.min(n - 1, Math.max(0, f));
      let mostrado = Math.round(f);
      let mostradoEm = f;
      if (video) {
        // o <video>: pede o quadro; mostra o que estiver na tela
        const alvo = (Math.round(f) + 0.5) / dados.fps;
        if (Math.abs(video.currentTime - alvo) > 0.5 / dados.fps && !video.seeking) video.currentTime = alvo;
        uFundo.uMistura.value = 0;
      } else if (dec) {
        const i0 = dec.maisPerto(Math.floor(f));
        const i1 = dec.tem(Math.floor(f) + 1) ? Math.floor(f) + 1 : i0;
        if (i0 < 0) return -1;
        mostrado = i0;
        // troca as imagens só quando o quadro muda (a mesma imagem não sobe de novo para a placa)
        if (i0 !== idA) {
          if (i0 === idB) { const t = uFundo.uA.value; uFundo.uA.value = uFundo.uB.value; uFundo.uB.value = t; idA = i0; idB = -1; }
          else { const bmp = dec.quadro(i0); if (bmp) { (uFundo.uA.value as Texture).image = bmp; (uFundo.uA.value as Texture).needsUpdate = true; idA = i0; } }
        }
        if (i1 !== idB) {
          const bmp = dec.quadro(i1);
          if (bmp) { (uFundo.uB.value as Texture).image = bmp; (uFundo.uB.value as Texture).needsUpdate = true; idB = i1; }
        }
        uFundo.uMistura.value = i1 !== i0 && idA === Math.floor(f) ? f - Math.floor(f) : 0;
        const par = uFundo.uMistura.value > 0 && idB === idA + 1;
        const pl = par ? planos[idA] ?? null : null, comMaquete = par && temMaquete;
        uFundo.uAlinha.value = pl || comMaquete ? 1 : 0;
        uFundo.uTemPlano.value = pl ? 1 : 0;
        uFundo.uTemMaquete.value = comMaquete ? 1 : 0;
        if (pl || comMaquete) alinhar(idA, uFundo.uMistura.value, pl);
        if (comMaquete) profundidades();
        // a tela do monitor vai com o quadro que de fato aparece: se o pedido ainda não decodificou (rolando rápido, ou
        // voltando), o quadro mais perto fica na tela e o túnel vai junto com ele, em vez de ficar onde o scroll pediu
        mostradoEm = uFundo.uMistura.value > 0 ? idA + uFundo.uMistura.value : idA;
      }
      const auto = renderer.autoClear;
      renderer.autoClear = false;
      renderer.setRenderTarget(null);
      renderer.setClearColor(0x000000, 1);
      renderer.clear();
      renderer.render(cenaFundo, ortho);
      if (tunel && tela) {
        poseEm(mostradoEm);
        if (matTela.map !== tunel) { matTela.map = tunel; matTela.needsUpdate = true; }
        renderer.clearDepth();
        renderer.render(cena3d, cam);
      }
      renderer.autoClear = auto;
      renderer.setClearColor(0x000000, 0);
      return mostrado;
    },
    veu(quanto, voo, raio, calor) { uFundo.uVeu.value.set(quanto, voo, raio, calor); },
    aquecer() {
      // No Windows a placa só termina de montar um programa no primeiro desenho de verdade com ele (o ANGLE passa o
      // shader para o Direct3D ali), e a compilação antecipada não cobre isso: o primeiro quadro do filme levava
      // ~300 ms bem na saída da tela (medido em 2026-12-02). Aqui ele é desenhado uma vez ao abrir, com a página
      // parada, num pixel só (o próximo quadro do túnel cobre esse pixel).
      const auto = renderer.autoClear, antes = renderer.getRenderTarget();
      renderer.autoClear = false;
      renderer.setRenderTarget(null);
      renderer.setScissorTest(true);
      renderer.setScissor(0, 0, 1, 1);
      const veu = uFundo.uVeu.value.clone();
      uFundo.uVeu.value.set(1.4, -1, 0, 1);
      renderer.render(cenaFundo, ortho);
      if (tela) { if (!matTela.map) matTela.map = new Texture(); renderer.render(cena3d, cam); }
      // a maquete: as três profundidades nascem já no tamanho delas, e o desenho dela monta aqui (sem isso, o primeiro
      // scroll do filme travava ~0,1 s: alocar os alvos e montar o programa no meio do movimento)
      if (temMaquete) {
        renderer.setScissorTest(false);
        ajustarProf();
        for (const rt of [profM, profA, profB]) desenharProf(rt, [0, 0, 0], qA.identity(), 40);
        renderer.setRenderTarget(null);
        profIdA = profIdB = -1;
      }
      uFundo.uVeu.value.copy(veu);
      renderer.setScissorTest(false);
      renderer.setRenderTarget(antes);
      renderer.autoClear = auto;
    },
    liberar() { dec?.liberar(); if (video) { URL.revokeObjectURL(video.src); video.remove(); } },
  };
}
