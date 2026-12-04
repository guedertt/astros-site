// A abertura nova, parte 1: o site falso atrás de um vidro que trinca a cada clique ou rolada e, no fim, desaba em
// cacos (Guilherme, 2026-11-25: "é pra sair uma parte de cada vez conforme vai clicando ou scrollando, de uma forma
// mais realista"; vidro, "temos que tomar muito cuidado pra nao ficar bobo"). Ver VEREDITOS.md.
//
// Como o vidro de verdade se comporta, e o que cada parte daqui imita:
//   - a trinca nasce no ponto do impacto e corre em raios irregulares, quase retos, em centésimos de segundo;
//     entre eles, anéis em cordas (a "teia de aranha"); no ponto do impacto o vidro esmigalha (pó branco);
//   - cada caco fica um pouco torto: a imagem atrás desloca de leve e cada um pega a luz de um jeito;
//   - a fratura brilha (a borda do vidro pega a luz) e separa as cores bem de leve;
//   - ao desabar, os cacos de perto dos impactos soltam primeiro (menores), os grandes da borda depois; caem com
//     peso, girando, com a espessura aparecendo e o reflexo do ambiente passando por eles.
// O site e a imagem de 2880x1800 (scripts/capturar-sites-2x.mjs): nítido em tela retina.

import {
  BufferAttribute, ExtrudeGeometry, Mesh, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, PMREMGenerator,
  Scene, ShaderMaterial, Shape, SRGBColorSpace, TextureLoader, Vector2, Vector3, Vector4, WebGLRenderer, type Texture,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const IMPACTOS = 4;               // o quarto impacto derruba o vidro
const FOV = 40, D = 6;            // a câmera a 6 unidades do vidro

const GLSL_VIDRO_V = /* glsl */ `
attribute vec2 aRest;
varying vec2 vRest; varying vec3 vN; varying vec3 vPos;
void main(){
  vRest = aRest;
  vN = normalize(mat3(modelMatrix) * normal);
  vec4 w = modelMatrix * vec4(position, 1.);
  vPos = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

/** O vidro com a imagem atrás e as trincas. As trincas são calculadas na posição de repouso do pedaço (vRest), então
 *  andam junto com o caco quando ele cai. */
const GLSL_VIDRO_F = /* glsl */ `
uniform sampler2D uSite;
uniform vec4 uCobre;              // xy escala, zw deslocamento: a imagem 1440x900 cobrindo a tela
uniform float uAsp;               // largura/altura da tela
uniform vec4 uImp[${IMPACTOS}];   // xy: ponto (0..1 da tela), z: instante do impacto (s; < 0 = nao houve), w: semente
uniform float uTempo;
uniform float uBrilhoTela;        // a imagem e uma tela acesa
varying vec2 vRest; varying vec3 vN; varying vec3 vPos;

float h11(float x){ return fract(sin(x*127.1 + 3.7)*43758.5453); }
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
float segDist(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; float t = clamp(dot(pa, ba)/max(dot(ba, ba), 1e-8), 0., 1.); return length(pa - ba*t); }

// Uma teia de trinca (2026-11-25, segunda volta: "o vidro quebrado pode ser mais realista"). Como no vidro de
// verdade: raios quase retos, cada um com a sua forca (uns nitidos, outros quase sumidos), mais grossos perto do
// impacto e afinando ate a ponta; galhos que saem dos raios em angulo; poucos aneis perto do impacto; no miolo, um
// esmigalhado de trincas curtas, lascas que saltaram (buracos escuros) e po. Soma em: traco (o fio, 0..1), halo
// (o brilho em volta), caco (id), solto (o vidro ali esta torto), po e lasca.
#define LINHA(dist, forca) { float w_ = px*(.42 + 1.2*max(0., 1. - r/(R*.55))); traco = max(traco, (forca)*(1. - smoothstep(w_*.5, w_*1.6, (dist)))); halo = max(halo, (forca)*exp(-pow((dist)/(w_*3.2), 2.))); }
void teia(vec2 p, vec4 imp, float px, float i, inout float traco, inout float halo, inout float caco, inout float solto, inout float po, inout float lasca){
  if(imp.z < 0.) return;
  float idade = uTempo - imp.z;
  if(idade < 0.) return;
  float s = imp.w;
  vec2 c = imp.xy*vec2(uAsp, 1.);
  vec2 d = p - c; float r = length(d);
  float R = .42 + .30*h11(s*3.1);
  float cresce = 1. - pow(1. - clamp(idade/.13, 0., 1.), 3.);        // a trinca corre rapido e assenta
  float aneis = 1. - pow(1. - clamp((idade - .05)/.22, 0., 1.), 2.);
  float a = atan(d.y, d.x) + .010*sin(r*9. + s*7.) + .005*sin(r*23. + s*3.) + .0025*sin(r*61. + s);
  const int K = 14;
  float thLo = -9., thHi = 9., lLo = 0., lHi = 0., setor = 0.;
  float thMin = 9., lMin = 0., thMax = -9., lMax = 0.;
  for(int k = 0; k < K; k++){
    float fk = float(k);
    float th = 6.2832*(fk + .62*(h11(s + fk*1.7) - .5))/float(K) - 3.1416;
    float Lb = R*(.30 + .70*h11(s*5. + fk));
    float L = Lb*cresce;
    float forca = .30 + .70*h11(s*13. + fk);
    float da = abs(mod(a - th + 3.1416, 6.2832) - 3.1416);
    if(r < L) LINHA(da*r, forca*(1. - .6*smoothstep(.4, 1., r/max(L, 1e-4))));
    // o galho: sai do raio em angulo, para um lado, e anda um trecho
    if(h11(s*37. + fk) < .75){
      float rb = Lb*(.22 + .45*h11(s*21. + fk));
      float ab = th + (h11(s*41. + fk) < .5 ? -1. : 1.)*(.22 + .32*h11(s*29. + fk));
      float lb = Lb*(.12 + .30*h11(s*31. + fk));
      float vis = clamp((L - rb)/lb, 0., 1.);
      if(vis > 0.){
        vec2 p0 = c + rb*vec2(cos(th), sin(th));
        vec2 p1 = p0 + lb*vis*vec2(cos(ab), sin(ab));
        LINHA(segDist(p, p0, p1), forca*.6);
      }
    }
    if(th <= a && th > thLo){ thLo = th; lLo = L; }
    if(th > a && th < thHi){ thHi = th; lHi = L; }
    if(th < thMin){ thMin = th; lMin = L; }
    if(th > thMax){ thMax = th; lMax = L; }
    setor += step(th, a);
  }
  if(thLo < -8.){ thLo = thMax - 6.2832; lLo = lMax; }
  if(thHi > 8.){ thHi = thMin + 6.2832; lHi = lMin; }
  // os aneis: cordas retas entre os dois raios do setor; poucos, perto do impacto
  float anel = 0.;
  for(int j = 0; j < 4; j++){
    float fj = float(j);
    float rho = R*(j == 0 ? .05 : j == 1 ? .11 : j == 2 ? .20 : .33)*(1. + .35*(h11(s*9. + fj + setor*.37) - .5));
    if(rho > min(lLo, lHi) || rho > R*aneis || h11(s*11. + fj*3. + setor) < .45 + .1*fj) continue;
    vec2 p1 = c + rho*vec2(cos(thLo), sin(thLo)), p2 = c + rho*vec2(cos(thHi), sin(thHi));
    LINHA(segDist(p, p1, p2), .4 + .5*h11(s*7. + fj + setor));
    anel += step(rho, r);
  }
  // o miolo esmigalhado: muitas trincas curtas e, bem no centro, lascas que saltaram
  float miolo = R*.07;
  if(r < miolo){
    float K2 = 46.;
    float faixa = floor(r/(R*.012));
    float dm = abs(fract(a*K2/6.2832 + h11(faixa + s)) - .5)*6.2832/K2*r;
    LINHA(dm, .75*(1. - r/miolo)*cresce);
    vec2 pc = vec2(floor(a*9./6.2832), floor(r/(R*.014)));
    if(r < R*.045 && h21(pc + s*3.) > .58) lasca = max(lasca, cresce*(1. - smoothstep(R*.03, R*.045, r)));
  }
  float dentro = (1. - smoothstep(R*.7, R*1.05, r))*cresce;
  if(dentro > .001){ caco += h21(vec2(setor + s*17., anel + s*5.))*(1. + i); solto = max(solto, dentro); }
  po = max(po, (1. - smoothstep(0., R*.02, r))*cresce);
}

void main(){
  vec2 p = vRest*vec2(uAsp, 1.);
  float px = length(fwidth(p));                                   // tamanho do pixel aqui
  float traco = 0., halo = 0., caco = 0., solto = 0., po = 0., lasca = 0.;
  for(int i = 0; i < ${IMPACTOS}; i++) teia(p, uImp[i], px, float(i), traco, halo, caco, solto, po, lasca);
  caco = fract(caco*7.13);
  // cada caco torto: a imagem atras desloca e a luz bate diferente
  vec2 torto = (vec2(caco, fract(caco*31.7)) - .5)*solto;
  vec2 uv = vRest*uCobre.xy + uCobre.zw + torto*.0016;
  // perto da fratura as cores separam um tico (o vidro e um prisma)
  vec2 dc = torto*.0012*halo + vec2(px*.25*halo, 0.);
  vec3 img = vec3(texture2D(uSite, uv + dc).r, texture2D(uSite, uv).g, texture2D(uSite, uv - dc).b)*uBrilhoTela;
  // a luz no vidro: um brilho estreito que cada caco reflete conforme a inclinacao dele
  vec3 n = normalize(vN + vec3(torto*.09, 0.));
  vec3 v = normalize(cameraPosition - vPos);
  vec3 l = normalize(vec3(-.45, .55, .70));
  float spec = pow(max(dot(reflect(-l, n), v), 0.), 320.)*.9 + pow(max(dot(reflect(-l, n), v), 0.), 40.)*.05;
  float brilhoCaco = spec*(.15 + .85*solto);
  // a fratura: o fio claro (a luz espalha na quebra) e, na borda, um arco-iris fraco de prisma
  vec3 arco = .5 + .5*cos(6.2832*(vec3(0., .33, .67) + fract(dot(p, vec2(37., 23.)))));
  vec3 cor = img*(1. - .2*traco) + vec3(.93, .96, 1.)*traco*.5 + arco*halo*.045 + vec3(1.)*brilhoCaco;
  // as lascas que saltaram: buraco escuro com a borda clara; o po em volta
  cor = mix(cor, vec3(.015, .017, .02), lasca*.9);
  float graos = step(.55, h21(floor(vRest*vec2(uAsp, 1.)/max(px*1.5, 1e-4))));
  cor = mix(cor, vec3(.92, .95, 1.)*(.7 + .3*graos), po*.8*(1. - lasca));
  gl_FragColor = vec4(cor, 1.);
  #include <colorspace_fragment>
}`;

export interface Vidro {
  /** Um impacto no ponto (0..1 da tela, y para cima). O último derruba o vidro. */
  bater(x: number, y: number): void;
  readonly impactos: number;
  medir(): void;
  desenhar(tempo: number): void;
  /** Chamado quando o vidro desaba (para a cena seguinte começar a aparecer atrás). */
  aoDesabar?: () => void;
  readonly pronto: Promise<void>;
  /** A cena e a câmera (para a próxima parte, o túnel, entrar no mesmo desenho). */
  readonly cena: Scene;
  readonly camera: PerspectiveCamera;
  /** Deslocamento da câmera somado ao dela (a página move a câmera pelo túnel). */
  readonly desvioCamera: Vector3;
  /** Fim alternativo (2026-11-25, Guilherme: "ele indo pra tras e se juntando com os outros da parede"): em vez de
   *  desabar, o vidro trincado recua e encaixa nesta vaga (posição, giro em y, largura). */
  vaga?: { pos: Vector3; giro: number; largura: number };
}

type P = [number, number];
/** Recorta o polígono pelo semiplano dos pontos mais perto de 'a' que de 'b' (célula de Voronoi, à força bruta). */
function recortar(poli: P[], a: P, b: P): P[] {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, nx = b[0] - a[0], ny = b[1] - a[1];
  const saida: P[] = [];
  for (let i = 0; i < poli.length; i++) {
    const p = poli[i], q = poli[(i + 1) % poli.length];
    const dp = (p[0] - mx) * nx + (p[1] - my) * ny, dq = (q[0] - mx) * nx + (q[1] - my) * ny;
    if (dp <= 0) saida.push(p);
    if ((dp <= 0) !== (dq <= 0)) { const t = dp / (dp - dq); saida.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
  }
  return saida;
}

export function criarVidro(tela: HTMLCanvasElement, urlSite: string, fim: 'cair' | 'parede' = 'cair'): Vidro {
  const renderer = new WebGLRenderer({ canvas: tela, antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = SRGBColorSpace;
  const cena = new Scene();
  const pm = new PMREMGenerator(renderer);
  cena.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  const cam = new PerspectiveCamera(FOV, 1, 0.05, 100);
  cam.position.set(0, 0, D);

  let site: Texture | null = null;
  const pronto = new Promise<void>((ok) => {
    new TextureLoader().load(urlSite, (t) => {
      t.colorSpace = SRGBColorSpace;
      t.anisotropy = renderer.capabilities.getMaxAnisotropy();
      site = t; u.uSite.value = t; ok();
    });
  });

  const u = {
    uSite: { value: null as Texture | null },
    uCobre: { value: new Vector4(1, 1, 0, 0) },
    uAsp: { value: 1.6 },
    uImp: { value: Array.from({ length: IMPACTOS }, () => new Vector4(0, 0, -1, 0)) },
    uTempo: { value: 0 },
    uBrilhoTela: { value: 1 },
  };
  const matVidro = new ShaderMaterial({ uniforms: u, vertexShader: GLSL_VIDRO_V, fragmentShader: GLSL_VIDRO_F });
  const matBorda = new MeshStandardMaterial({ color: 0x1d2b29, roughness: 0.12, metalness: 0.0, envMapIntensity: 0.9 });

  // o vidro inteiro: um plano do tamanho exato da tela
  let Wp = 1, Hp = 1;
  const inteiro = new Mesh(new PlaneGeometry(1, 1), matVidro);
  inteiro.geometry.setAttribute('aRest', inteiro.geometry.getAttribute('uv').clone());
  cena.add(inteiro);

  let n = 0, tempoAgora = 0;
  type Caco = { malha: Mesh; v: Vector3; giro: Vector3; atraso: number };
  let cacos: Caco[] = [];
  let desabouEm = -1, recuouEm = -1;
  const desvio = new Vector3();
  const cobreTela = new Vector4(1, 1, 0, 0);
  const tremor = new Vector2();
  let tremeuEm = -9;

  function medir(): void {
    const W = tela.clientWidth || innerWidth, H = tela.clientHeight || innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.setSize(W, H, false);
    cam.aspect = W / H; cam.updateProjectionMatrix();
    Hp = 2 * D * Math.tan((FOV / 2) * Math.PI / 180); Wp = Hp * cam.aspect;
    inteiro.scale.set(Wp, Hp, 1);
    u.uAsp.value = cam.aspect;
    // a imagem (1440x900) cobre a tela: corta em cima e embaixo, ou dos lados
    const ai = 1.6, at = cam.aspect;
    if (at > ai) { const k = ai / at; u.uCobre.value.set(1, k, 0, 1 - k); }
    else { const k = at / ai; u.uCobre.value.set(k, 1, (1 - k) / 2, 0); }
    cobreTela.copy(u.uCobre.value);
  }

  /** Os cacos: células de Voronoi com as sementes no meio de cada setor da teia de cada impacto, em raios que crescem
   *  em progressão: saem lascas em cunha que seguem as trincas desenhadas (pequenas perto do impacto, compridas longe),
   *  como o vidro quebra de verdade. Longe dos impactos, poucas sementes: pedaços grandes. */
  function desabar(): void {
    const sementes: P[] = [];
    const imps = u.uImp.value.filter((v) => v.z >= 0);
    let s = 3;
    const r = (): number => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    // o mesmo h11 e os mesmos raios do shader (teia): as fronteiras dos cacos caem perto das trincas
    const h11 = (x: number): number => { const v = Math.sin(x * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
    const K = 14;
    for (const im of imps) {
      const cx = (im.x - 0.5) * Wp, cy = (im.y - 0.5) * Hp, sd = im.w;
      const R = (0.42 + 0.30 * h11(sd * 3.1)) * Hp;
      const th = Array.from({ length: K }, (_, k) => (2 * Math.PI * (k + 0.62 * (h11(sd + k * 1.7) - 0.5))) / K - Math.PI);
      for (let k = 0; k < K; k++) {
        const a0 = th[k], a1 = k + 1 < K ? th[k + 1] : th[0] + 2 * Math.PI;
        for (let j = 0; j < 8; j++) {
          const rho = R * 0.045 * Math.pow(1.6, j) * (0.85 + 0.3 * r());
          if (rho > R * 1.15) break;
          const a = a0 + (a1 - a0) * (0.3 + 0.4 * r());
          sementes.push([cx + Math.cos(a) * rho, cy + Math.sin(a) * rho]);
        }
      }
    }
    for (let i = 0; i < 40; i++) sementes.push([(r() - 0.5) * Wp, (r() - 0.5) * Hp]);
    const borda: P[] = [[-Wp / 2, -Hp / 2], [Wp / 2, -Hp / 2], [Wp / 2, Hp / 2], [-Wp / 2, Hp / 2]];
    const espessura = Hp * 0.0028;
    for (const a of sementes) {
      let poli = borda;
      for (const b of sementes) { if (b !== a) poli = recortar(poli, a, b); if (poli.length < 3) break; }
      if (poli.length < 3) continue;
      const cx = poli.reduce((t, p) => t + p[0], 0) / poli.length, cy = poli.reduce((t, p) => t + p[1], 0) / poli.length;
      const forma = new Shape(poli.map(([x, y]) => new Vector2(x - cx, y - cy)));
      const g = new ExtrudeGeometry(forma, { depth: espessura, bevelEnabled: false });
      g.translate(0, 0, -espessura);
      // a posição de repouso de cada vértice (0..1 da tela): a trinca e a imagem andam junto com o caco
      const pos = g.getAttribute('position');
      const rest = new Float32Array(pos.count * 2);
      for (let i = 0; i < pos.count; i++) { rest[i * 2] = (pos.getX(i) + cx) / Wp + 0.5; rest[i * 2 + 1] = (pos.getY(i) + cy) / Hp + 0.5; }
      g.setAttribute('aRest', new BufferAttribute(rest, 2));
      const m = new Mesh(g, [matVidro, matBorda]);
      m.position.set(cx, cy, 0);
      cena.add(m);
      // quem solta primeiro: perto dos impactos; para onde vai: para baixo, um pouco para fora do impacto e para a frente
      let dMin = 9, ox = 0, oy = 0;
      for (const im of imps) { const ix = (im.x - 0.5) * Wp, iy = (im.y - 0.5) * Hp, d = Math.hypot(cx - ix, cy - iy); if (d < dMin) { dMin = d; ox = cx - ix; oy = cy - iy; } }
      const k = Math.hypot(ox, oy) || 1;
      cacos.push({
        malha: m,
        v: new Vector3((ox / k) * (0.2 + 0.4 * r()), (oy / k) * 0.15 + 0.25 * r(), 0.15 + 0.7 * r()),
        giro: new Vector3((r() - 0.5) * 3.2, (r() - 0.5) * 3.2, (r() - 0.5) * 1.6),
        atraso: (dMin / Hp) * 0.55 + r() * 0.12,
      });
    }
    inteiro.visible = false;
    desabouEm = tempoAgora;
  }

  const vidro: Vidro = {
    pronto,
    cena, camera: cam, desvioCamera: desvio,
    get impactos() { return n; },
    medir,
    bater(x, y) {
      if (n >= IMPACTOS || !site) return;
      u.uImp.value[n].set(x, y, tempoAgora, 1 + n * 3.7 + Math.random());
      n++;
      tremeuEm = tempoAgora;
      if (n === IMPACTOS) setTimeout(() => {
        if (fim === 'parede' && vidro.vaga) recuouEm = tempoAgora; else desabar();
        vidro.aoDesabar?.();
      }, fim === 'parede' ? 520 : 260);
    },
    desenhar(tempo) {
      tempoAgora = tempo;
      u.uTempo.value = tempo;
      // o tranco do impacto: a tela inteira treme um tico e assenta
      const tr = Math.max(0, 1 - (tempo - tremeuEm) / 0.18);
      tremor.set(Math.sin(tempo * 90) * 0.012 * tr, Math.cos(tempo * 77) * 0.009 * tr);
      cam.position.set(tremor.x + desvio.x, tremor.y + desvio.y, D + desvio.z);
      if (recuouEm >= 0 && vidro.vaga) {
        // o recuo: o vidro trincado diminui, gira e encaixa na parede; a imagem passa de "cobrir a tela" a "inteira"
        const k0 = Math.min(1, (tempo - recuouEm) / 2.6);
        const k = k0 * k0 * k0 * (k0 * (k0 * 6 - 15) + 10);
        const v = vidro.vaga;
        const larg = Wp + (v.largura - Wp) * k, alt = Hp + (v.largura / 1.6 - Hp) * k;
        inteiro.scale.set(larg, alt, 1);
        inteiro.position.set(v.pos.x * k, v.pos.y * k, v.pos.z * k);
        inteiro.rotation.set(0, v.giro * k, 0);
        const c0 = cobreTela;
        u.uCobre.value.set(c0.x + (1 - c0.x) * k, c0.y + (1 - c0.y) * k, c0.z * (1 - k), c0.w * (1 - k));
      }
      if (desabouEm >= 0) {
        const g = -9;
        for (const c of cacos) {
          const t = Math.max(0, tempo - desabouEm - c.atraso);
          const m = c.malha, base = m.userData.base ?? (m.userData.base = m.position.clone());
          m.position.set(base.x + c.v.x * t, base.y + c.v.y * t + 0.5 * g * t * t, base.z + c.v.z * t);
          m.rotation.set(c.giro.x * t, c.giro.y * t, c.giro.z * t);
          m.visible = m.position.y > -Hp * 1.5;
        }
      }
      renderer.render(cena, cam);
    },
  };
  medir();
  return vidro;
}
