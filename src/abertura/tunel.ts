// A abertura nova, parte 2: o túnel de sites (Guilherme, 2026-11-25: "carrossel com sites fakes dos dois lados indo
// pra tras (como o da imagem)"; "é pra ficar como na foto, dos dois lados como se fosse um tunel"). A referência é
// referencias/abertura-nova/corredor-de-sites-referencia.jpeg: um corredor estreito, as duas paredes cheias de telas
// de tamanhos diferentes, perto, quase paralelas à parede (viradas uns 20 graus para o meio), cantos arredondados, e
// tudo some no ponto de fuga.
//
// Depois (2026-11-25): o corredor fica no universo ("um fundo ja puxado pro universo"), as telas acendem cada uma no
// seu tempo ("nao precisam aparecer todos juntos") e algumas são usadas por alguém ("teria como fazer cada tela se
// mexer como se um usuario estivesse mexendo nelas? nao precisa ser em todas"): o cursor anda, clica e a página rola.

import {
  Color, DoubleSide, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, PlaneGeometry, Quaternion, ShaderMaterial,
  SRGBColorSpace, TextureLoader, Vector3, type Texture,
} from 'three';

export const FUNDO_TUNEL = new Color(0x05070d);
/** Quanto a névoa come por metro (as telas e o site que encaixa nelas usam a mesma). */
export const NEVOA_TUNEL = 0.034;
/** Todas as telas do mesmo tamanho (Guilherme, 2026-11-26: "pode ser tudo do mesmo"): largura em m; altura = /1.6. */
export const LARGURA_TELA = 1.4;

/** Um lugar na parede reservado para uma tela que chega de fora (o site falso, ou os pedaços dele). */
export interface Vaga { pos: Vector3; giro: number; largura: number; altura: number }

/** As telas do túnel: tela de computador (1440x900), de celular, ou "em uso" (a página rola e um cursor anda). */
export const GLSL_CARTAO = /* glsl */ `
float h1(float n){ return fract(sin(n*91.7 + 7.3)*43758.5453); }
// a seta do mouse (px, y para baixo), como polígono; devolve a distância com sinal (negativa dentro)
float seta(vec2 p){
  vec2 v[7];
  v[0]=vec2(0.,0.); v[1]=vec2(0.,16.); v[2]=vec2(4.,12.5); v[3]=vec2(7.,19.); v[4]=vec2(9.5,18.); v[5]=vec2(6.5,11.5); v[6]=vec2(11.5,11.5);
  float d = dot(p - v[0], p - v[0]); float s = 1.;
  for(int i = 0, j = 6; i < 7; j = i, i++){
    vec2 e = v[j] - v[i], w = p - v[i];
    vec2 b = w - e*clamp(dot(w, e)/dot(e, e), 0., 1.);
    d = min(d, dot(b, b));
    bvec3 c = bvec3(p.y >= v[i].y, p.y < v[j].y, e.x*w.y > e.y*w.x);
    if(all(c) || all(not(c))) s *= -1.;
  }
  return s*sqrt(d);
}
`;

const V = /* glsl */ `
attribute vec4 aCard;              // x: largura, y: altura (m), z: brilho proprio, w: atraso de aparecer
attribute float aSemente;
varying vec2 vUv; varying vec4 vCard; varying float vDist; varying float vSemente;
void main(){
  vUv = uv; vCard = aCard; vSemente = aSemente;
  vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.);
  vDist = length(w.xyz - cameraPosition);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const F = /* glsl */ `
uniform sampler2D uTex; uniform vec3 uFundo; uniform float uNevoa; uniform float uAparece; uniform float uTempo;
uniform float uUso;
varying vec2 vUv; varying vec4 vCard; varying float vDist; varying float vSemente;
${GLSL_CARTAO}
void main(){
  // canto arredondado (raio ~3% da largura), com a borda alisada pelo tamanho do pixel
  vec2 q = (vUv - .5)*vCard.xy; vec2 h = vCard.xy*.5 - vCard.x*.03;
  float d = length(max(abs(q) - h, 0.)) - vCard.x*.03;
  float a = 1. - smoothstep(-fwidth(d), fwidth(d), d);
  if(a < .01) discard;
  vec2 uv = vUv;
  vec2 tela = vec2(vUv.x, 1. - vUv.y);          // 0..1 da janela, de cima para baixo
  vec2 cur = vec2(-1.); float clique = 0.;
  if(uUso > .5){
    // alguém usando, cada um no seu ritmo: o cursor vai até um ponto, às vezes clica, e a página desce lendo (um
    // pouco por vez; no fim volta para o topo); parado, o cursor ainda treme um tico, como mão em cima do mouse
    float sd = vSemente*13.7;
    float k = uTempo*(.16 + .14*vSemente) + vSemente*5.;
    float i = floor(k), f = fract(k);
    float s0 = mod((i - 1.)*.075 + h1(i - 1. + sd)*.04 + vSemente*.5, .72);
    float s1 = mod(i*.075 + h1(i + sd)*.04 + vSemente*.5, .72);
    float rolou = mix(s0, s1, smoothstep(.5, .9, f));
    uv = vec2(vUv.x, 1. - (rolou + tela.y*.3));   // a página tem 3000 px; a janela mostra 900
    vec2 c0 = vec2(.12 + .76*h1((i - 1.)*2.1 + sd), .15 + .7*h1((i - 1.)*3.7 + sd*2.));
    vec2 c1 = vec2(.12 + .76*h1(i*2.1 + sd), .15 + .7*h1(i*3.7 + sd*2.));
    // metade das vezes o cursor fica onde está e só a página desce
    c1 = mix(c0, c1, step(.5, h1(i*1.9 + sd)));
    float m = smoothstep(.05, .4, f);
    cur = mix(c0, c1, m) + vec2(0., .05*(h1(i + sd*3.) - .5))*sin(3.1416*m);
    cur += vec2(sin(uTempo*1.7 + sd), cos(uTempo*1.3 + sd*2.))*.0015;
    clique = step(.55, h1(i*5.3 + sd))*(1. - smoothstep(.0, .14, f - .44))*step(.44, f);
  }
  vec3 c = texture2D(uTex, uv).rgb*vCard.z;
  if(uUso > .5){
    // o cursor: seta preta com contorno branco, 1,6x o tamanho real (senão some numa tela pequena)
    vec2 p = (tela - cur)*vec2(1440., 900.)/1.6;
    // a conta da seta só perto dela (são milhares de telas; o resto da tela não paga por isso)
    float ds = (p.x > -3. && p.x < 15. && p.y > -3. && p.y < 22.) ? seta(p) : 99.;
    float px = fwidth(p.x)*1.;
    float dentro = 1. - smoothstep(-px, px, ds);
    float borda = 1. - smoothstep(-px, px, ds - 1.3);
    c = mix(c, vec3(.96), borda);
    c = mix(c, vec3(.06), dentro);
    // o clique: um anel curto que abre em volta da ponta
    float r = length((tela - cur)*vec2(1440., 900.));
    float raio = 6. + 22.*smoothstep(.44, .58, fract(uTempo*(.16 + .14*vSemente) + vSemente*5.));
    c = mix(c, vec3(.25, .45, 1.), clique*.55*(1. - smoothstep(0., 2.5*px*1.6, abs(r - raio))));
  }
  // de longe a tela escurece e some no fundo (o universo atrás aparece entre elas)
  float nev = exp(-vDist*uNevoa);
  c *= mix(.3, 1., nev);
  c = mix(uFundo, c, smoothstep(0., .55, nev));
  // cada tela acende no seu tempo, como um monitor ligando: um piscar curto e assenta (não todas juntas)
  // cada tela aparece no seu tempo, sem piscar (Guilherme, 2026-11-25: "os sites nao precisam ficar piscando")
  float ap = smoothstep(vCard.w, vCard.w + .9, uAparece);
  if(ap < .004) discard;            // apagada não pode tapar o que passa na frente (a página indo para a parede)
  gl_FragColor = vec4(c, a*ap*smoothstep(.015, .2, nev));
  #include <colorspace_fragment>
}`;

export interface Tunel {
  grupo: Group;
  /** 0..: segundos desde que o túnel começou a aparecer (as telas acendem do perto para o longe). */
  aparecer(t: number): void;
  /** O relógio das telas em uso. */
  tempo(t: number): void;
  /** As telas de computador (1x), para quem chega de fora virar uma delas. */
  texturasPc: Texture[];
  /** Resolve com todas as texturas quando as imagens chegaram (quem monta as sobe para a placa aos poucos). */
  carregadas: Promise<Texture[]>;
}

/** O túnel, com as vagas livres (nenhuma tela do túnel nasce em cima delas). */
export function criarTunel(vagas: Vaga[]): Tunel {
  const esperas: Promise<void>[] = [];
  const carregar = (url: string): Texture => {
    let ok: () => void = () => {};
    esperas.push(new Promise<void>((r) => { ok = r; }));
    const t = new TextureLoader().load(url, () => ok(), undefined, () => ok());
    t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
    return t;
  };
  const nn = Array.from({ length: 10 }, (_, i) => String(i + 1).padStart(2, '0'));
  const texPc = nn.map((n) => carregar(`/ativos/sites/site-${n}-pc.webp`));
  const texCel: Texture[] = [];   // as de celular saíram (2026-11-26); o tipo 1 ficou sem uso
  const texUso = nn.map((n) => carregar(`/ativos/sites/site-${n}-uso.webp`));
  const grupo = new Group();
  // conferência: ?uso põe todas as telas de computador perto em uso (para ver o cursor de perto)
  const todasEmUso = typeof location !== 'undefined' && new URLSearchParams(location.search).has('uso');
  const sorteador = (semente: number): (() => number) => {
    let s = semente;
    return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  };
  let r = sorteador(17);
  type Card = { p: Vector3; giro: number; incl: number; w: number; h: number; tex: number; tipo: 0 | 1 | 2; brilho: number; extra?: boolean };
  const cards: Card[] = [];
  // (2026-12-02, Guilherme: "ao lado do site inicial fake, no tunel, fica esse espacinho vazio") a vaga tira só as telas
  // que cairiam no lugar dela (antes a folga apagava duas fileiras inteiras num trecho de 2,4 m: o buraco do print);
  // as vizinhas continuam a colagem por trás e em volta dela
  const livre = (x: number, y: number, z: number): boolean =>
    !vagas.some((v) => Math.sign(v.pos.x) === Math.sign(x) && Math.abs(z - v.pos.z) < v.largura * 0.42 && Math.abs(y - v.pos.y) < v.altura * 0.6);
  // as duas paredes, de um pouco atrás da câmera até bem longe; cada parede é uma colagem de telas que se sobrepõem
  // (2026-11-25) "da pra preencher com mais telas" e depois "acho que ficou sites de mais": o meio-termo é uma camada
  // só, com quatro fileiras (eram três) e as telas um pouco mais juntas ao longo do corredor
  const paredes = (zIni: number, zFim: number, extra: boolean): void => {
    for (const lado of [-1, 1]) {
      let degrau = 0;
      for (let z = zIni; z > zFim;) {
        // todas na horizontal (Guilherme, 2026-11-26: "umas telas estão na vertical, quero que todas estejam na horizontal")
        r();
        const cel = false;
        r();
        const w = LARGURA_TELA, h = LARGURA_TELA / 1.6;
        for (let fila = 0; fila < 4; fila++) {
          const y = -1.6 + fila * 1.05 + (r() - 0.5) * 0.45;
          const zz = z - r() * 0.8;
          // (2026-11-26, "parecem que ficam piscando") as telas de uma parede são paralelas e cada vizinha fica num
          // degrau de 5 cm de profundidade: telas que se cruzam ou quase coincidem trocam de lugar a cada quadro
          // quando a câmera anda (a placa não sabe qual está na frente), e isso é o piscar
          r();
          const p = new Vector3(lado * (1.35 + 0.05 * (degrau++ % 8)), y, zz);
          const sorteio = r();
          if (!livre(p.x, y, zz)) continue;
          // em uso: 70% das telas de computador (Guilherme, 2026-11-25: "apenas 70% deles precisam se mexer")
          const tipo: 0 | 1 | 2 = cel ? 1 : sorteio < 0.7 || todasEmUso ? 2 : 0;
          r(); r();
          cards.push({ p, giro: -lado * 1.2, incl: 0, w, h, tex: Math.floor(r() * 10), tipo, brilho: 0.82 + 0.3 * r(), extra });
        }
        z -= 0.7 + 0.5 * r();
      }
    }
  };
  paredes(8, -170, false);
  // (2026-12-01, Guilherme: "quero que ele continue passando pra tras na tela do pc") o corredor continua atrás da
  // câmera (até z = 70), para o recuo seguir dentro da tela do monitor. Sorteio próprio: as telas que já existiam
  // ficam iguais.
  const rOriginal = r;
  r = sorteador(29);
  paredes(70, 8.9, true);   // (8,9: sem encostar nas primeiras da parede de antes)
  const rExtra = r;
  r = rOriginal;
  const mats: ShaderMaterial[] = [];
  const M = new Matrix4(), Q = new Quaternion(), E = new Vector3();
  const geo = new PlaneGeometry(1, 1);
  for (const tipo of [0, 1, 2] as const) for (let t = 0; t < 10; t++) {
    const sel = cards.filter((c) => c.tipo === tipo && c.tex === t);
    if (!sel.length) continue;
    const mat = new ShaderMaterial({
      uniforms: {
        uTex: { value: [texPc, texCel, texUso][tipo][t] }, uFundo: { value: FUNDO_TUNEL }, uNevoa: { value: NEVOA_TUNEL },
        uAparece: { value: 0 }, uTempo: { value: 0 }, uUso: { value: tipo === 2 ? 1 : 0 },
      },
      vertexShader: V, fragmentShader: F, transparent: true, side: DoubleSide, depthWrite: true,
    });
    mats.push(mat);
    const g = geo.clone();
    const m = new InstancedMesh(g, mat, sel.length);
    const aCard = new Float32Array(sel.length * 4), aSem = new Float32Array(sel.length);
    sel.forEach((c, i) => {
      Q.setFromAxisAngle(E.set(0, 1, 0), c.giro);
      const Qx = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), c.incl);
      M.compose(c.p, Q.multiply(Qx), new Vector3(c.w, c.h, 1));
      m.setMatrixAt(i, M);
      // as de perto primeiro, mas espalhadas: umas acendem logo, outras bem depois (ao longo de ~7 s)
      const rr = c.extra ? rExtra : r;
      aCard.set([c.w, c.h, c.brilho, Math.max(0, -c.p.z) * 0.03 + Math.pow(rr(), 1.6) * 5.5], i * 4);
      aSem[i] = rr();
    });
    g.setAttribute('aCard', new InstancedBufferAttribute(aCard, 4));
    g.setAttribute('aSemente', new InstancedBufferAttribute(aSem, 1));
    m.frustumCulled = false;
    grupo.add(m);
  }
  return {
    grupo, texturasPc: texPc,
    carregadas: Promise.all(esperas).then(() => [...texPc, ...texUso]),
    aparecer(t) { for (const m of mats) m.uniforms.uAparece.value = t; },
    tempo(t) { for (const m of mats) m.uniforms.uTempo.value = t; },
  };
}
