// O centro da cidade da abertura nova (2026-12-01, Guilherme: "na hora de juntarmos com a cidade, vai ter que ter
// outros prédios em volta desse que vão aparecer mais de perto atrás/do lado dele, e quando subir eu quero que ele fique
// no centro da cidade"; escolhas: "um miolo de prédios em volta" e a câmera "sobe recuando, prédio no meio").
//
// Duas coisas:
// - O prédio do quarto, o mesmo da abertura: a fachada e o resto com a luz assada no Blender (blender/quarto/), mais o
//   quarto por dentro (visto pela janela). Lá ele era mostrado com o tom AgX (+0,4); aqui a cidade usa outro tom (o
//   neutro, a 0,72). `aparencia` faz a conta inversa: a cor que, depois do tom da cidade, sai igual à que o AgX dava. Na
//   troca da abertura para a cidade o prédio fica igual, pixel por pixel (a menos da névoa, que aqui começa a valer).
// - Os vizinhos: uns 17 prédios residenciais desenhados aqui, sem textura (a conta é por pixel, como a das casas): o
//   mesmo módulo do prédio do quarto (vão de 3,44 m, andar de 2,9 m, janela de correr com cortina, faixa de pastilha
//   na laje, varandas), com cores e alturas diferentes. A luz imita a assada (céu azul-noite em cima, o brilho quente
//   da cidade embaixo) e passa pela mesma `aparencia`: o vizinho e o prédio do quarto ficam com o mesmo tom.
//
// Coordenadas da cidade: x para leste, z para o sul (a câmera do filme olha para -z), y para cima, metro. O prédio fica
// no quarteirão entre a avenida x = 0 e a x = 192, de frente para a rua z = -120 (do outro lado da rua, o ginásio).
// Cidade sem centro (o `/` de hoje): nada disto existe; só a abertura (`?predio` em /sites) liga.

import {
  BufferAttribute, BufferGeometry, Color, DoubleSide, Group, Mesh, MeshBasicMaterial, ShaderMaterial, SRGBColorSpace,
  TextureLoader, type IUniform, type Texture, type WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CIDADE, FIM } from './glsl';

const FH = 2.9;
/** O prédio do quarto: a rua da frente (z), o meio da janela do quarto (x), e onde o modelo do Blender é posto (o
 *  térreo do Blender está a -23,2 m; a face da fachada, a 0,16 m do plano da janela). */
export const PREDIO = {
  x: 96, rua: -120,
  raiz: [96, 8 * FH, -129.16] as [number, number, number],
  /** A janela do quarto, no mundo (o meio do vão, a 1,55 m do piso do 8º andar) e a altura da cobertura. */
  janela: [96, 8 * FH + 1.55, -129.0] as [number, number, number],
  topo: 13 * FH,
  caixa: [83.9, 108.1, -142.1, -127.6] as [number, number, number, number],
};

interface Torre { x0: number; x1: number; z0: number; z1: number; andares: number; frente: 'S' | 'N'; varandas: boolean; paleta: number; faixa: number }
const T = (x0: number, x1: number, z0: number, z1: number, andares: number, frente: 'S' | 'N', varandas: boolean, paleta: number, faixa: number): Torre =>
  ({ x0, x1, z0, z1, andares, frente, varandas, paleta, faixa });
/** Os vizinhos: dos lados e atrás do prédio do quarto (nada na frente: a câmera recua por cima da rua e do ginásio). */
export const TORRES: Torre[] = [
  T(114, 138, -147, -128, 16, 'S', true, 1, 0),
  T(52, 77, -145, -129, 11, 'S', false, 2, 1),
  T(150, 173, -146, -129, 9, 'S', false, 3, 2),
  T(22, 44, -146, -130, 13, 'S', true, 4, 0),
  T(82, 108, -157, -146, 18, 'N', true, 3, 3),
  T(116, 142, -158, -150, 14, 'N', false, 0, 1),
  T(48, 74, -158, -149, 20, 'N', true, 5, 0),
  T(150, 174, -158, -150, 10, 'N', false, 2, 2),
  T(22, 42, -158, -150, 16, 'N', false, 1, 3),
  T(40, 64, -182, -166, 15, 'S', true, 0, 2),
  T(74, 100, -184, -166, 22, 'S', true, 1, 0),
  T(110, 134, -180, -166, 12, 'S', false, 4, 1),
  T(144, 168, -182, -166, 17, 'S', true, 5, 3),
  T(56, 80, -196, -186, 19, 'N', false, 3, 0),
  T(120, 146, -197, -187, 13, 'N', true, 2, 2),
  T(110, 136, -226, -208, 21, 'S', true, 0, 1),
  T(146, 170, -228, -210, 14, 'S', false, 4, 3),
];

/** Onde a cidade não pode pôr casa, muro, árvore de quintal nem piscina (o chão dos prédios). */
export function noCentro(x: number, z: number): boolean {
  const dentro = (a: number, b: number, c: number, d: number): boolean => x > a - 4 && x < b + 4 && z > c - 4 && z < d + 4;
  if (dentro(...PREDIO.caixa)) return true;
  return TORRES.some((t) => dentro(t.x0, t.x1, t.z0, t.z1));
}

/** A conta inversa do tom: a cor (como o Blender a assou, para o AgX a +0,4) que, depois do tom neutro da cidade, sai
 *  igual. As constantes do AgX são as do three (tonemapping_pars_fragment). */
const APARENCIA = /* glsl */ `
uniform float uExpoAgx; uniform float uExpoCid;
vec3 agxTom(vec3 color){
  const mat3 S2R = mat3(vec3(.6274,.0691,.0164), vec3(.3293,.9195,.0880), vec3(.0433,.0113,.8956));
  const mat3 R2S = mat3(vec3(1.6605,-.1246,-.0182), vec3(-.5876,1.1329,-.1006), vec3(-.0728,-.0083,1.1187));
  const mat3 INSET = mat3(vec3(.856627153315983,.137318972929847,.11189821299995), vec3(.0951212405381588,.761241990602591,.0767994186031903), vec3(.0482516061458583,.101439036467562,.811302368396859));
  const mat3 OUTSET = mat3(vec3(1.1271005818144368,-.1413297634984383,-.14132976349843826), vec3(-.11060664309660323,1.157823702216272,-.11060664309660294), vec3(-.016493938717834573,-.016493938717834257,1.2519364065950405));
  color = INSET*(S2R*(color*uExpoAgx));
  color = clamp((log2(max(color, 1e-10)) + 12.47393)/16.500, 0., 1.);
  vec3 x2 = color*color, x4 = x2*x2;
  color = 15.5*x4*x2 - 40.14*x4*color + 31.96*x4 - 6.868*x2*color + .4298*x2 + .1191*color - .00232;
  color = R2S*pow(max(vec3(0.), OUTSET*color), vec3(2.2));
  return clamp(color, 0., 1.);
}
// o inverso do tom neutro do three (sem a exposição): primeiro desfaz a compressão do alto, depois o deslocamento
vec3 desNeutro(vec3 y){
  float pk = max(y.r, max(y.g, y.b));
  if(pk > .76){ float np = min(pk, .995); float peak = .0576/(1. - np) - .24 + .76; y *= peak/np; }
  float m = min(y.r, min(y.g, y.b));
  return y + (m < .04 ? sqrt(max(m, 0.)/6.25) - m : .04);
}
vec3 aparencia(vec3 c){ return desNeutro(agxTom(c))/uExpoCid; }
vec3 semTom(vec3 c){ return desNeutro(clamp(c, 0., 1.))/uExpoCid; }   // o que o quarto mostrava sem tom (a tela)
`;

const V_ASSADO = /* glsl */ `
varying vec2 vUv; varying vec3 vW; varying vec3 vP;
void main(){ vUv = uv; vP = position; vec4 w = modelMatrix*vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`;

/** O assado (prédio e quarto): a textura vezes o fator, no tom da abertura, com a névoa da cidade. */
const F_ASSADO = /* glsl */ `
${CIDADE}
${APARENCIA}
uniform sampler2D uMapa; uniform float uFator;
varying vec2 vUv; varying vec3 vW; varying vec3 vP;
void main(){
  vec3 c = texture2D(uMapa, vUv).rgb*uFator;
  gl_FragColor = vec4(nevoa(aparencia(c), vW, 1.), 1.);
${FIM}
}`;

/** A cortina (a mesma de src/abertura/quarto.ts): acesa, a luz de uma tela atrás dela; apagada, quase preta. */
const F_CORTINA = /* glsl */ `
${CIDADE}
${APARENCIA}
uniform vec3 uCor; uniform float uAcesa;
varying vec2 vUv; varying vec3 vW; varying vec3 vP;
void main(){
  float x = vP.x;
  float dobra = .84 + .07*sin(x*31. + sin(x*5.3)*2.4) + .05*sin(x*13.7 + 1.3) + .04*sin(x*57. + sin(x*9.)*3.);
  float h = vP.y - floor(vP.y/2.9)*2.9;
  float meio = smoothstep(2.6, .6, h)*.6 + .4;
  vec3 c = uCor*mix(.1*dobra, .62*dobra*meio, uAcesa);
  // (a cortina no quarto não passava pelo tom: o tom aqui é desfeito sobre o que ela mostrava lá)
  gl_FragColor = vec4(nevoa(semTom(c), vW, 1.), 1.);
${FIM}
}`;

/** A tela do monitor, vista de fora: a última imagem do túnel (a abertura a entrega na troca). */
const F_TELA = /* glsl */ `
${CIDADE}
${APARENCIA}
uniform sampler2D uMapa; uniform float uTem;
varying vec2 vUv; varying vec3 vW; varying vec3 vP;
void main(){
  vec3 c = uTem > .5 ? texture2D(uMapa, vec2(vUv.x, 1. - vUv.y)).rgb : vec3(.55,.62,.75);
  gl_FragColor = vec4(nevoa(semTom(c), vW, 1.), 1.);
${FIM}
}`;

// ---------------------------------------------------------------- os vizinhos
const V_TORRE = /* glsl */ `
attribute vec2 aUv; attribute vec4 aInfo;
varying vec2 vUv2; varying vec4 vInfo; varying vec3 vW;
void main(){ vUv2 = aUv; vInfo = aInfo; vW = position; gl_Position = projectionMatrix*viewMatrix*vec4(position, 1.); }`;

/** A fachada de um vizinho, por pixel. vInfo = (tipo, semente, paleta, faixa + 10*varandas); tipo: 0 frente, 1 lado,
 *  2 fundos, 3 liso (reboco: platibanda, casa de máquinas), 4 manta da cobertura, 5 concreto (varanda, caixa d'água),
 *  6 luz vermelha, 7 alumínio escuro (corrimão). vUv2 = (u ao longo da face, altura em m). */
const F_TORRE = /* glsl */ `
${CIDADE}
${APARENCIA}
uniform float uFHt;
varying vec2 vUv2; varying vec4 vInfo; varying vec3 vW;
// a luz que o Blender assou: céu azul-noite de cima, o brilho quente da cidade de baixo (blender/quarto/ceu_fora.py)
const vec3 CEU = vec3(.066,.088,.165), CHAO = vec3(.42,.29,.17);
vec3 paleta(float i){
  return i < .5 ? vec3(.25,.235,.21) : i < 1.5 ? vec3(.26,.26,.255) : i < 2.5 ? vec3(.26,.15,.11)
       : i < 3.5 ? vec3(.33,.33,.32) : i < 4.5 ? vec3(.19,.22,.20) : vec3(.18,.20,.24);
}
vec3 corFaixa(float i){ return i < .5 ? vec3(.09,.11,.15) : i < 1.5 ? vec3(.12,.12,.12) : i < 2.5 ? vec3(.13,.06,.06) : vec3(.30,.30,.29); }
vec3 corCortina(float h){ return h < .25 ? vec3(.55,.52,.46) : h < .5 ? vec3(.62,.62,.60) : h < .75 ? vec3(.35,.36,.40) : vec3(.50,.44,.36); }
// a luz que chega numa face (normal N): metade do céu e metade do chão numa parede, só céu num telhado
vec3 luzDe(vec3 N, float altura){
  float oc = mix(.55, 1., smoothstep(0., 30., altura));   // perto da rua, os vizinhos tapam o céu
  // (.7: medido contra o prédio do quarto nos prints, o vizinho saía mais claro; o assado tem a sombra de tudo em volta)
  return (CEU*clamp(.5 + .5*N.y, 0., 1.)*oc + CHAO*clamp(.5 - .5*N.y, 0., 1.)*.9)*.7;
}
// uma abertura: o retângulo (u0,u1)x(h0,h1); devolve a cor dela (caixilho, vidro, cortina) e 'dentro' (0..1)
vec3 abertura(vec2 q, vec4 r, vec2 id, float semente, vec3 Lz, float px, out float dentro, out float acesa){
  vec2 a = (q - r.xy)/(r.zw - r.xy);
  vec2 d = min(q - r.xy, r.zw - q);                 // distância (m) até a borda
  dentro = smoothstep(-px, px, min(d.x, d.y));
  float hc = h21(id + semente*37.);
  acesa = step(hc, .15);
  float P = .045;
  float moldura = 1. - smoothstep(P - px, P + px, min(d.x, d.y));
  float meio = 1. - smoothstep(.0175 - px, .0175 + px, abs(q.x - .5*(r.x + r.z)));
  float x = q.x;
  float dobra = .84 + .07*sin(x*31. + sin(x*5.3)*2.4) + .05*sin(x*13.7 + 1.3) + .04*sin(x*57. + sin(x*9.)*3.);
  vec3 cc = corCortina(h21(id + semente*11. + 5.));
  vec3 em = vec3(.55 + .25*cc.r, .66 + .2*cc.g, 1.)*.9;
  float alto = clamp(a.y, 0., 1.)*(r.w - r.y);
  vec3 cortina = mix(cc*.25*.1*dobra, em*.62*dobra*(smoothstep(2.6, .6, alto + .2)*.6 + .4), acesa);
  // o vão revestido (16 cm de fundo) faz sombra na cortina junto da borda
  cortina *= .55 + .45*smoothstep(0., .14, min(d.x, d.y));
  vec3 vidro = cortina + vec3(.004,.006,.012);
  vec3 aluminio = vec3(.55,.55,.53)*Lz;
  return mix(vidro, aluminio, max(moldura, meio*step(.0, a.y)*step(a.y, 1.)));
}
void main(){
  float tipo = vInfo.x, semente = vInfo.y;
  vec3 N = normalize(cross(dFdx(vW), dFdy(vW)));
  float px = max(length(fwidth(vW)), 1e-4);
  vec3 Lz = luzDe(N, vW.y);
  vec3 c;
  if(tipo > 5.5 && tipo < 6.5){
    float fase = fract(uTempo*.7 + semente*7.);
    float pisca = smoothstep(0., .06, fase)*(1. - smoothstep(.40, .48, fase));
    c = mix(vec3(.02,.005,.005), vec3(2.,.08,.03), pisca);
  } else if(tipo > 6.5){
    c = vec3(.10,.10,.11)*Lz;
  } else if(tipo > 4.5){
    c = vec3(.17,.17,.17)*(.85 + .3*vn(vW.xz*.7 + vW.y))*Lz;
  } else if(tipo > 3.5){
    c = vec3(.07,.07,.075)*Lz;
  } else {
    vec3 reb = paleta(vInfo.z)*(.86 + .28*vn(vUv2*vec2(1.3, 2.1) + semente*9.))*(.92 + .16*vn(vUv2*7.));
    if(tipo > 2.5){
      c = reb*Lz;
    } else {
      float u = vUv2.x, h = vUv2.y;
      float andar = floor(h/uFHt), hh = h - andar*uFHt;
      float varandas = step(9.5, vInfo.w), faixaI = vInfo.w - 10.*varandas;
      vec3 parede = reb;
      float ehFaixa = step(2.59, hh)*step(hh, 2.95);
      vec3 pst = corFaixa(faixaI)*(.8 + .4*step(.004, fract(u/.05))*step(.004, fract(h/.05)));
      // o térreo inteiro de pastilha
      float terreo = 1. - step(.5, andar);
      parede = mix(parede, pst, max(ehFaixa, terreo));
      vec3 cor = parede*Lz;
      // as aberturas do andar (nenhuma no térreo, a não ser a portaria na frente; nenhuma na faixa)
      vec4 r = vec4(0.); vec2 id = vec2(0.);
      if(tipo < .5){
        float bw = 3.44; float b = floor(u/bw); float cx = (b + .5)*bw;
        float sala = varandas*(1. - step(.5, abs(mod(b, 3.) - 1.)));   // um vão em cada três é sala com varanda
        r = sala > .5 ? vec4(cx - 1.2, 0., cx + 1.2, 2.2) : vec4(cx - .8, .95, cx + .8, 2.15);
        id = vec2(b, andar);
      } else if(tipo < 1.5){
        float P = 4.33; float b = floor(u/P); float pp = mod(b, 2.);
        r = pp < .5 ? vec4(b*P + 1.6, .95, b*P + 2.8, 2.15) : vec4(b*P + 1.9, 1.75, b*P + 2.5, 2.25);
        id = vec2(b + 50., andar);
      } else {
        float P = 3.44; float b = floor(u/P); float pp = mod(b, 2.);
        r = pp < .5 ? vec4(b*P + 1.12, 1.1, b*P + 2.32, 2.1) : vec4(b*P + 1.42, 1.75, b*P + 2.02, 2.25);
        id = vec2(b + 100., andar);
      }
      float dentro = 0., acesa = 0.;
      if(andar > .5){
        vec3 jan = abertura(vec2(u, hh), r, id, semente, Lz, px, dentro, acesa);
        // a luz da janela acesa na parede em volta
        vec2 dd = max(max(r.xy - vec2(u, hh), vec2(u, hh) - r.zw), 0.);
        cor += acesa*vec3(.45,.55,.85)*.05*exp(-dot(dd, dd)*3.)*(1. - dentro)*(1. - ehFaixa);
        cor = mix(cor, jan, dentro*(1. - ehFaixa));
      } else if(tipo < .5){
        // a portaria: vidro aceso (a luz quente do saguão) no terceiro vão da frente
        float port = (1. - smoothstep(1.45 - px, 1.45 + px, abs(u - 2.5*3.44)))*step(hh, 2.6);
        cor = mix(cor, vec3(1.,.78,.52)*.35*(.8 + .2*smoothstep(0., 2.6, 2.6 - hh)), port);
      }
      // de longe (o andar com menos de uns 6 pixels), a média: parede com um pouco de janela acesa
      float nitido = smoothstep(.2, .1, px/uFHt);
      vec3 media = parede*Lz*.8 + vec3(.06,.07,.11)*.08;
      c = mix(media, cor, nitido);
    }
  }
  gl_FragColor = vec4(nevoa(aparencia(c), vW, 1.), 1.);
${FIM}
}`;

class Montador {
  pos: number[] = []; uv: number[] = []; info: number[] = [];
  /** Um quadrilátero a-b-c-d (anti-horário visto de fora), com (u, altura) em cada canto e a mesma informação. */
  quad(p: number[][], u: number[][], inf: number[]): void {
    for (const i of [0, 1, 2, 0, 2, 3]) { this.pos.push(...p[i]); this.uv.push(...u[i]); this.info.push(...inf); }
  }
  /** Uma caixa alinhada aos eixos (sem a base), com o tipo dado; u corre ao longo de cada face. */
  caixa(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, inf: number[]): void {
    const P = (x: number, y: number, z: number): number[] => [x, y, z];
    this.quad([P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], inf);   // sul
    this.quad([P(x1, y0, z0), P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0)], [[-x1, y0], [-x0, y0], [-x0, y1], [-x1, y1]], inf);   // norte
    this.quad([P(x1, y0, z1), P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1)], [[-z1, y0], [-z0, y0], [-z0, y1], [-z1, y1]], inf);   // leste
    this.quad([P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0)], [[z0, y0], [z1, y0], [z1, y1], [z0, y1]], inf);   // oeste
    this.quad([P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0)], [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], inf);   // topo
  }
  geometria(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('aUv', new BufferAttribute(new Float32Array(this.uv), 2));
    g.setAttribute('aInfo', new BufferAttribute(new Float32Array(this.info), 4));
    g.computeBoundingSphere();
    return g;
  }
}

function montarTorres(): { solido: BufferGeometry; vidro: BufferGeometry } {
  const m = new Montador(), v = new Montador();
  let s = 3;
  const rnd = (): number => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  TORRES.forEach((t, k) => {
    const sem = k + 0.37, H = t.andares * FH, Hp = H + 1.1;
    const inf = (tipo: number): number[] => [tipo, sem, t.paleta, t.faixa + (t.varandas ? 10 : 0)];
    const L = t.x1 - t.x0, D = t.z1 - t.z0;
    // cada face com o seu tipo: a frente (S ou N), os fundos, as laterais; u medido a partir da quina esquerda (vista de fora)
    const tS = t.frente === 'S' ? 0 : 2, tN = t.frente === 'N' ? 0 : 2;
    m.quad([[t.x0, 0, t.z1], [t.x1, 0, t.z1], [t.x1, Hp, t.z1], [t.x0, Hp, t.z1]], [[0, 0], [L, 0], [L, Hp], [0, Hp]], inf(tS));
    m.quad([[t.x1, 0, t.z0], [t.x0, 0, t.z0], [t.x0, Hp, t.z0], [t.x1, Hp, t.z0]], [[0, 0], [L, 0], [L, Hp], [0, Hp]], inf(tN));
    m.quad([[t.x1, 0, t.z1], [t.x1, 0, t.z0], [t.x1, Hp, t.z0], [t.x1, Hp, t.z1]], [[0, 0], [D, 0], [D, Hp], [0, Hp]], inf(1));
    m.quad([[t.x0, 0, t.z0], [t.x0, 0, t.z1], [t.x0, Hp, t.z1], [t.x0, Hp, t.z0]], [[0, 0], [D, 0], [D, Hp], [0, Hp]], inf(1));
    // a platibanda por dentro e por cima, e a manta da cobertura
    const e = 0.15;
    m.caixa(t.x0, t.x1, H, Hp, t.z1 - e, t.z1, inf(3)); m.caixa(t.x0, t.x1, H, Hp, t.z0, t.z0 + e, inf(3));
    m.caixa(t.x0, t.x0 + e, H, Hp, t.z0, t.z1, inf(3)); m.caixa(t.x1 - e, t.x1, H, Hp, t.z0, t.z1, inf(3));
    m.quad([[t.x0, H + 0.01, t.z1], [t.x1, H + 0.01, t.z1], [t.x1, H + 0.01, t.z0], [t.x0, H + 0.01, t.z0]], [[0, 0], [L, 0], [L, D], [0, D]], inf(4));
    // casa de máquinas e caixa d'água (num canto), antena com a luz vermelha nos mais altos
    const cx = t.x0 + 3 + rnd() * (L - 10), cz = (t.z0 + t.z1) / 2 + (rnd() - 0.5) * (D - 6);
    m.caixa(cx, cx + 4, H, H + 2.8, cz - 1.8, cz + 1.8, inf(3));
    m.caixa(cx + 0.2, cx + 3.8, H + 2.8, H + 4.1, cz - 1.5, cz + 1.5, inf(5));
    if (t.andares >= 12) {
      m.caixa(cx + 3.5, cx + 3.56, H + 4.1, H + 6.1, cz, cz + 0.06, inf(7));
      m.caixa(cx + 3.46, cx + 3.6, H + 6.1, H + 6.25, cz - 0.04, cz + 0.1, inf(6));
    }
    // varandas nos vãos de sala da frente (um em cada três), do 1º andar ao último
    if (t.varandas) {
      const nb = Math.floor(L / 3.44);
      const sul = t.frente === 'S', zf = sul ? t.z1 : t.z0, sg = sul ? 1 : -1;
      for (let b = 0; b < nb; b++) {
        if (Math.abs((b % 3) - 1) >= 0.5) continue;
        // u corre da quina esquerda de quem olha de fora: no sul é x0 -> x1, no norte x1 -> x0
        const u0 = b * 3.44 + 0.15, u1 = (b + 1) * 3.44 - 0.15;
        const xa = sul ? t.x0 + u0 : t.x1 - u1, xb = sul ? t.x0 + u1 : t.x1 - u0;
        for (let a = 1; a < t.andares; a++) {
          const y = a * FH;
          const za = Math.min(zf, zf + sg * 1.2), zb = Math.max(zf, zf + sg * 1.2);
          m.caixa(xa, xb, y - 0.16, y, za, zb, inf(5));
          const zr = zf + sg * 1.18;
          m.caixa(xa, xb, y + 1.05, y + 1.09, Math.min(zr, zr + sg * 0.05), Math.max(zr, zr + sg * 0.05), inf(7));
          // o vidro do guarda-corpo (à parte, transparente)
          v.quad([[xa, y + 0.05, zr], [xb, y + 0.05, zr], [xb, y + 1.05, zr], [xa, y + 1.05, zr]], [[0, 0], [1, 0], [1, 1], [0, 1]], [0, 0, 0, 0]);
        }
      }
    }
  });
  return { solido: m.geometria(), vidro: v.geometria() };
}

export interface Centro {
  grupo: Group;
  /** Carrega o prédio do quarto (glb e luz assada); a cidade espera antes do primeiro quadro. */
  pronto: Promise<void>;
  /** A imagem do monitor (a abertura entrega a última imagem do túnel). */
  tela(imagem: Texture): void;
}

export function criarCentro(u: Record<string, IUniform>, brilho: number, renderer: WebGLRenderer): Centro {
  const grupo = new Group();
  const tom = { uExpoAgx: { value: Math.pow(2, 0.4) }, uExpoCid: { value: brilho } };
  const comum = { ...u, ...tom };

  // os vizinhos
  const { solido, vidro } = montarTorres();
  const torres = new Mesh(solido, new ShaderMaterial({ uniforms: { ...comum, uFHt: { value: FH } }, vertexShader: V_TORRE, fragmentShader: F_TORRE }));
  torres.frustumCulled = false;
  grupo.add(torres);
  const vidros = new Mesh(vidro, new MeshBasicMaterial({ color: 0x6f84a8, transparent: true, opacity: 0.05, depthWrite: false, side: DoubleSide }));
  vidros.frustumCulled = false; vidros.renderOrder = 8;
  grupo.add(vidros);

  // o prédio do quarto
  const uTela = { uMapa: { value: null as Texture | null }, uTem: { value: 0 } };
  const carregar = (url: string): Promise<Texture> => new Promise((ok, erro) => new TextureLoader().load(url, (t) => {
    t.colorSpace = SRGBColorSpace; t.flipY = false; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); ok(t);
  }, undefined, erro));
  const assado = (mapa: Texture, fator: number): ShaderMaterial =>
    new ShaderMaterial({ uniforms: { ...comum, uMapa: { value: mapa }, uFator: { value: fator } }, vertexShader: V_ASSADO, fragmentShader: F_ASSADO });
  const cortina = (cor: Color, acesa: boolean): ShaderMaterial =>
    new ShaderMaterial({ uniforms: { ...comum, uCor: { value: cor }, uAcesa: { value: acesa ? 1 : 0 } }, vertexShader: V_ASSADO, fragmentShader: F_CORTINA, side: DoubleSide });
  const vidroMat = new MeshBasicMaterial({ color: 0x6f84a8, transparent: true, opacity: 0.03, depthWrite: false, side: DoubleSide });
  const pronto = Promise.all([
    new GLTFLoader().loadAsync('/ativos/quarto/fachada.glb'),
    new GLTFLoader().loadAsync('/ativos/quarto/quarto.glb'),
    carregar('/ativos/quarto/fachada-luz.webp'),
    carregar('/ativos/quarto/resto-luz.webp'),
    carregar('/ativos/quarto/quarto-luz.webp'),
    fetch('/ativos/quarto/fachada.json').then((r) => r.json() as Promise<{ fator: number; fatorResto: number }>),
    fetch('/ativos/quarto/quarto.json').then((r) => r.json() as Promise<{ fator: number }>),
  ]).then(([gf, gq, luzF, luzR, luzQ, infoF, infoQ]) => {
    const raiz = new Group();
    raiz.position.set(...PREDIO.raiz);
    for (const g of [gf.scene, gq.scene]) {
      g.traverse((o) => {
        if (!(o as Mesh).isMesh) return;
        const m = o as Mesh;
        const n = m.name;
        const original = m.material as MeshBasicMaterial & { emissive?: Color };
        if (n === 'Fachada' || n.startsWith('Fachada')) m.material = assado(luzF, infoF.fator);
        else if (n === 'Resto' || n.startsWith('Resto')) m.material = assado(luzR, infoF.fatorResto);
        else if (n === 'Quarto') m.material = assado(luzQ, infoQ.fator);
        else if (n === 'Tela') m.material = new ShaderMaterial({ uniforms: { ...comum, ...uTela }, vertexShader: V_ASSADO, fragmentShader: F_TELA });
        else if (/^[FG]_?Cortina_?acesa/.test(n.replace(/ /g, '_'))) { const e = original.emissive ?? new Color(0.7, 0.8, 1); m.material = cortina(new Color(e.r, e.g, e.b).multiplyScalar(0.9), true); }
        else if (/^[FG]_?Cortina/.test(n.replace(/ /g, '_'))) m.material = cortina(original.color.clone(), false);
        else if (/Vidro/.test(n)) m.material = vidroMat;
        else if (/Portaria/.test(n)) m.material = new MeshBasicMaterial({ color: new Color(1, 0.78, 0.52).multiplyScalar(0.5) });
        else if (/Luz_?vermelha/.test(n.replace(/ /g, '_'))) m.material = new MeshBasicMaterial({ color: new Color(1.2, 0.05, 0.02) });
        else {
          // a planta do quarto: a textura original, escura
          m.material = new MeshBasicMaterial({ map: original.map, color: new Color(0.16, 0.17, 0.2).multiplyScalar(1 / brilho), alphaTest: 0.5, side: DoubleSide });
        }
        m.frustumCulled = false;
      });
      raiz.add(g);
    }
    grupo.add(raiz);
  });

  return {
    grupo, pronto,
    tela(imagem) { uTela.uMapa.value = imagem; uTela.uTem.value = 1; },
  };
}
