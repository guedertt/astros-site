// O mobiliario da rua (Guilherme, 2026-11-24: "é mais os elemtos de lixeira, semaforo, faixa de pedestre, praças com
// bancos e coisas do tipo"): semaforo nos cruzamentos, lixeira, placa de rua, banca de jornal, ponto de onibus e
// pracas (piso, caminhos, bancos, lampioes, chafariz e arvores) no lugar de umas poucas quadras de casas.
// Mesmo jeito dos modelos de objetos.ts: malha pequena em metros, pe no chao; a frente olha para -z (para a rua
// quando o objeto esta do lado s = +1; do outro lado a copia gira 180 graus, como as casas).
// ?sem=rua desliga tudo isto (a rua de antes, para comparar).

import { CylinderGeometry, IcosahedronGeometry, InstancedBufferAttribute, InstancedMesh, Matrix4, Vector3, type Object3D, type ShaderMaterial } from 'three';
import { CIDADE, FIM } from './glsl';
import { F_LONGE, galpao, Malha, PARTE, LUZ_AQUI, predio, quadrado } from './objetos';

// ---------------------------------------------------------------------------------------------------------------
// modelos. Partes: parede = metal escuro; telhado = a cor da copia (corpo da lixeira, placa, banca);
// detalhe = madeira/vidro escuro; luz = o que acende.

function lixeira(): BufferGeometryT {
  const m = new Malha();
  m.geometria(new CylinderGeometry(0.05, 0.05, 1.1, 6, 1, true).translate(0, 0.55, 0), PARTE.parede, [1, 1, 1], [0, 0, 0]);
  m.geometria(new CylinderGeometry(0.27, 0.22, 0.62, 10, 1, false).translate(0, 0.31, 0), PARTE.telhado, [1, 1, 1], [0, 0.3, -0.24]);
  return m.pronta();
}
function placa(): BufferGeometryT {
  const m = new Malha();
  m.geometria(new CylinderGeometry(0.04, 0.045, 2.9, 6, 1, true).translate(0, 1.45, 0), PARTE.parede, [1, 1, 1], [0, 0, 0]);
  m.caixa(-0.46, 2.55, -0.02, 0.46, 2.8, 0.02, PARTE.telhado);   // as duas placas em cruz
  m.caixa(-0.02, 2.25, -0.46, 0.02, 2.5, 0.46, PARTE.telhado);
  return m.pronta();
}
/** Semaforo: coluna, braco sobre a rua (-z) e a caixa de tres luzes olhando para quem vem (+x). */
function semaforo(): BufferGeometryT {
  const m = new Malha();
  m.geometria(new CylinderGeometry(0.08, 0.1, 5.4, 8, 1, true).translate(0, 2.7, 0), PARTE.parede, [1, 1, 1], [0, 0, 0]);
  m.caixa(-0.05, 5.2, -3.4, 0.05, 5.32, 0, PARTE.parede);            // braco
  m.caixa(-0.17, 4.1, -3.35, 0.17, 5.2, -3.0, PARTE.parede);         // caixa
  for (const y of [4.95, 4.65, 4.35]) {
    m.caixa(0.17, y - 0.12, -3.3, 0.19, y + 0.12, -3.05, PARTE.luz);   // a luz (o shader escolhe a cor pela altura)
    m.caixa(0.17, y + 0.12, -3.32, 0.3, y + 0.14, -3.03, PARTE.parede); // pala
  }
  // o semaforo de pedestre, baixo, na propria coluna
  m.caixa(-0.13, 2.3, 0.1, 0.13, 2.85, 0.3, PARTE.parede);
  m.caixa(-0.1, 2.6, 0.3, 0.1, 2.8, 0.31, PARTE.luz);
  m.caixa(-0.1, 2.35, 0.3, 0.1, 2.55, 0.31, PARTE.luz);
  return m.pronta();
}
function banca(): BufferGeometryT {
  const m = new Malha();
  m.caixa(-1.4, 0, -0.9, 1.4, 2.3, 0.9, PARTE.telhado);
  m.caixa(-1.55, 2.3, -1.25, 1.55, 2.42, 1.0, PARTE.parede);         // cobertura que passa na frente
  m.quad([-1.2, 0.35, -0.92], [1.2, 0.35, -0.92], [1.2, 2.05, -0.92], [-1.2, 2.05, -0.92], PARTE.luz);   // a vitrine acesa
  for (let i = 0; i < 4; i++) m.caixa(-1.15, 0.6 + i * 0.36, -1.05, 1.15, 0.64 + i * 0.36, -0.92, PARTE.detalhe);   // prateleiras de revista
  return m.pronta();
}
function pontoOnibus(): BufferGeometryT {
  const m = new Malha();
  m.caixa(-2.0, 2.5, -0.9, 2.0, 2.6, 0.7, PARTE.telhado);           // cobertura
  for (const x of [-1.85, 1.85]) m.caixa(x - 0.05, 0, 0.5, x + 0.05, 2.5, 0.6, PARTE.parede);
  m.caixa(-1.85, 0.3, 0.55, 1.85, 2.3, 0.57, PARTE.detalhe);         // fundo de vidro
  m.caixa(1.9, 0.3, -0.6, 1.95, 2.2, 0.55, PARTE.luz);               // painel de anuncio aceso, na ponta
  m.caixa(-1.4, 0.45, 0.2, 1.0, 0.5, 0.5, PARTE.detalhe);            // banco
  return m.pronta();
}
function banco(): BufferGeometryT {
  const m = new Malha();
  for (let i = 0; i < 3; i++) m.caixa(-0.9, 0.44, -0.22 + i * 0.15, 0.9, 0.48, -0.12 + i * 0.15, PARTE.detalhe);   // tabuas
  m.caixa(-0.9, 0.55, 0.22, 0.9, 0.85, 0.26, PARTE.detalhe);         // encosto
  for (const x of [-0.75, 0.75]) { m.caixa(x - 0.04, 0, -0.22, x + 0.04, 0.46, 0.22, PARTE.parede); m.caixa(x - 0.04, 0.46, 0.2, x + 0.04, 0.85, 0.24, PARTE.parede); }
  return m.pronta();
}
function lampiao(): BufferGeometryT {
  const m = new Malha();
  m.geometria(new CylinderGeometry(0.05, 0.09, 3.4, 8, 1, true).translate(0, 1.7, 0), PARTE.parede, [1, 1, 1], [0, 0, 0]);
  m.geometria(new IcosahedronGeometry(1, 1), PARTE.luz, [0.24, 0.26, 0.24], [0, 3.6, 0]);
  m.caixa(-0.18, 3.85, -0.18, 0.18, 3.9, 0.18, PARTE.parede);
  return m.pronta();
}
function chafariz(): BufferGeometryT {
  const m = new Malha();
  m.geometria(new CylinderGeometry(2.4, 2.5, 0.55, 24, 1, false).translate(0, 0.275, 0), PARTE.telhado, [1, 1, 1], [0, 0, 0]);
  m.geometria(new CylinderGeometry(2.15, 2.15, 0.02, 24, 1, false), PARTE.luz, [1, 1, 1], [0, 0.5, 0]);   // a agua acesa
  m.geometria(new CylinderGeometry(0.25, 0.35, 1.4, 10, 1, false).translate(0, 0.7, 0), PARTE.telhado, [1, 1, 1], [0, 0, 0]);
  m.geometria(new CylinderGeometry(0.8, 0.5, 0.2, 14, 1, false), PARTE.telhado, [1, 1, 1], [0, 1.4, 0]);
  return m.pronta();
}
/** Torre de refletor do campo: poste de 14 m e uma barra com quatro refletores virados para o campo (+z). */
function torreLuz(): BufferGeometryT {
  const m = new Malha();
  m.geometria(new CylinderGeometry(0.12, 0.22, 14, 8, 1, true).translate(0, 7, 0), PARTE.parede, [1, 1, 1], [0, 0, 0]);
  m.caixa(-1.5, 13.6, -0.1, 1.5, 13.8, 0.1, PARTE.parede);
  for (const x of [-1.2, -0.4, 0.4, 1.2]) {
    m.caixa(x - 0.3, 13.85, 0.05, x + 0.3, 14.35, 0.35, PARTE.parede);
    m.caixa(x - 0.26, 13.9, 0.35, x + 0.26, 14.3, 0.38, PARTE.luz);
  }
  return m.pronta();
}
/** Trave de futebol society: dois postes e o travessao, brancos (a cor da copia), virada para +x. */
function trave(): BufferGeometryT {
  const m = new Malha();
  for (const z of [-1.5, 1.5]) m.caixa(-0.05, 0, z - 0.05, 0.05, 2, z + 0.05, PARTE.telhado);
  m.caixa(-0.05, 1.95, -1.55, 0.05, 2.05, 1.55, PARTE.telhado);
  m.caixa(-0.9, 0, -1.5, -0.86, 1.2, 1.5, PARTE.detalhe);                     // a rede, escura, no fundo
  return m.pronta();
}
/** Um lado de alambrado de quadra: postes a cada 3 m e o tubo de cima (a tela nao aparece de longe). x de -0,5 a 0,5. */
function alambrado(): BufferGeometryT {
  const m = new Malha();
  for (let i = 0; i <= 10; i++) { const x = -0.5 + i / 10; m.caixa(x - 0.004, 0, -0.03, x + 0.004, 3.2, 0.03, PARTE.parede); }
  m.caixa(-0.5, 3.15, -0.03, 0.5, 3.22, 0.03, PARTE.parede);
  m.caixa(-0.5, 0.0, -0.01, 0.5, 3.15, 0.01, PARTE.detalhe);                  // a tela, quase preta
  return m.pronta();
}
/** Letreiro aceso no alto da fachada (a copia escala: 16 x 2,4 x 1 fica de 8,6 a 11 m de altura), olhando para -z. */
function letreiro(): BufferGeometryT {
  const m = new Malha();
  m.caixa(-0.5, 3.6, -0.15, 0.5, 4.6, 0, PARTE.parede);
  m.quad([-0.47, 3.65, -0.16], [0.47, 3.65, -0.16], [0.47, 4.55, -0.16], [-0.47, 4.55, -0.16], PARTE.luz);
  return m.pronta();
}
/** Tabela de basquete: poste, tabela branca (a cor da copia) e o aro, virada para +x. */
function tabela(): BufferGeometryT {
  const m = new Malha();
  m.caixa(-0.1, 0, -0.1, 0.1, 3.2, 0.1, PARTE.parede);
  m.caixa(0.05, 2.9, -0.06, 1.0, 3.0, 0.06, PARTE.parede);
  m.caixa(0.95, 2.75, -0.9, 1.0, 3.8, 0.9, PARTE.telhado);
  m.caixa(1.0, 3.04, -0.24, 1.45, 3.08, 0.24, PARTE.detalhe);
  return m.pronta();
}
type BufferGeometryT = ReturnType<Malha['pronta']>;

// ---------------------------------------------------------------------------------------------------------------
// shaders

const V_COMUM = /* glsl */ `varying vec3 vW; varying vec3 vL; varying float vPart; varying vec3 vCor; varying vec4 vVar; varying float vM; varying vec3 vC; varying vec2 vIj;`;

/** vVar: x = sorteio, y = fase do semaforo (0 ou .5: quem vem por x ou por z), z = tipo de luz, w = livre. */
const F_RUA = /* glsl */ `
${CIDADE}
${V_COMUM}
void main(){
  ${LUZ_AQUI}
  vec3 cor;
  float lig = smoothstep(.7,.95,vM)*uCidade;
  if(vPart > 2.5){
    vec3 e;
    if(vVar.z > 2.5){
      e = vec3(1.,1.,.94)*3.4;                                          // refletor de campo: branco e forte
    } else if(vVar.z > 1.5){
      // semaforo: ciclo de 18 s; verde, amarelo, vermelho pela altura da luz. Pedestre: boneco vermelho ou branco.
      float c = fract(uTempo/18. + vVar.y + vVar.x*.0);
      bool verde = c < .42, amarelo = c >= .42 && c < .5;
      if(vL.y > 3.){
        float y = vL.y;
        e = y > 4.8 ? (!verde && !amarelo ? vec3(2.4,.12,.06) : vec3(.05,.01,.01))
          : y > 4.5 ? (amarelo ? vec3(2.4,1.2,.08) : vec3(.05,.035,.01))
          : (verde ? vec3(.15,2.2,.9) : vec3(.01,.05,.03));
      } else {
        // o pedestre anda quando os carros desta direcao param
        e = vL.y > 2.58 ? (verde || amarelo ? vec3(2.,.12,.05) : vec3(.04,.01,.01)) : (!verde && !amarelo ? vec3(1.6,1.7,1.8) : vec3(.03));
      }
    } else if(vVar.z > .5){
      e = vec3(1.,.86,.62)*1.6;                                         // lampiao, banca, chafariz: luz quente
    } else {
      e = vec3(.75,.86,1.)*(1.1 + .25*sin(uTempo*.7 + vVar.x*30.));     // painel do ponto de onibus: frio
    }
    cor = e*lig;
  } else if(vPart > 1.5){
    cor = vec3(.06,.045,.035)*(.8+.4*vn(vW.xz*8.))*(amb*1.5 + L*(.2 + 1.2*dl));
  } else if(vPart > .5){
    vec3 alb = vCor*(.85 + .3*vn(vW.xy*3. + vW.z));
    cor = alb*(amb*1.4 + L*(.15 + 1.3*dl)) + lua*.03*topo*alb;
  } else {
    cor = vec3(.035,.036,.04)*(amb*8. + L*(.3 + 1.2*dl));
  }
  gl_FragColor = vec4(nevoa(cor, vW, vM), 1.);
${FIM}
}`;

/** O piso das quadras especiais. vVar.xy = meia largura e meia profundidade (m); vVar.z = o desenho:
 *  0 praca (pedra portuguesa, grama, a poca de luz dos lampioes em (12k, +-6), k = -2..2, e o chafariz em (0,0));
 *  1 campo de futebol society iluminado; 2 quadra poliesportiva no meio de um patio de cimento; 3 estacionamento;
 *  4 patio de cimento. As linhas finas viram media quando ficam menores que o pixel (sem serrilhado). */
const F_PISO = /* glsl */ `
${CIDADE}
${V_COMUM}
float linha(float d, float w, float mpp){ return mix(1. - smoothstep(w, w + mpp, d), w*2./max(mpp, 1e-3), smoothstep(w*2., w*6., mpp)); }
void main(){
  ${LUZ_AQUI}
  vec2 p = vW.xz - vC.xz; vec2 h = vVar.xy;
  vec2 a = abs(p);
  float mpp = max(length(fwidth(vW.xz)), 1e-3);
  float lig = smoothstep(.7,.95,vM)*uCidade;
  vec3 cor;
  if(vVar.z < .5){
    float caminho = max(max(step(a.y, 1.6), step(a.x, 1.6)), max(step(h.x - 2.2, a.x), step(h.y - 2.2, a.y)));
    caminho = max(caminho, step(abs(length(p) - 4.), 1.4));
    // pedra portuguesa: ondas claras e escuras (de longe, a media delas)
    float onda = mix(step(.5, fract((p.x + sin(p.y*.9)*1.1)/2.2)), .5, smoothstep(.3, 1., mpp));
    vec3 pedra = mix(vec3(.30,.29,.27), vec3(.07,.07,.075), onda)*(.85 + .3*vn(p*6.));
    vec3 grama = vec3(.03,.075,.035)*(.6 + .8*vn(p*1.3)) * (.8 + .4*vn(p*7.));
    vec3 alb = mix(grama, pedra, caminho);
    float k = clamp(floor(p.x/12. + .5), -2., 2.); if(k == 0.) k = p.x < 0. ? -1. : 1.;
    vec2 lp = vec2(12.*k, mod(k, 2.) == 0. ? 6. : -6.);
    float r2 = dot(p - lp, p - lp);
    vec3 lam = vec3(1.,.82,.55)*(1.6*exp(-r2/22.) + .25*exp(-r2/90.));
    cor = alb*(amb*1.3 + L*.9 + lam*lig);
  } else if(vVar.z < 1.5){
    // campo society 60 x 22 m, grama cortada em faixas, linhas brancas; os refletores enchem tudo de luz fria
    vec2 c = p; vec2 q = abs(c);
    float dentro = step(q.x, 30.5)*step(q.y, 11.5);
    float lin = max(max(linha(abs(q.x - 30.), .06, mpp), linha(abs(q.y - 11.), .06, mpp)),
                    max(linha(q.x, .06, mpp), linha(abs(length(c) - 4.), .06, mpp)));
    lin = max(lin, linha(abs(q.x - 25.), .06, mpp)*step(q.y, 5.)) * dentro;
    lin = max(lin, linha(abs(q.y - 5.), .06, mpp)*step(25., q.x)*dentro);
    vec3 g = vec3(.045,.20,.06)*(.86 + .14*mix(step(.5, fract(p.x/5.)), .5, smoothstep(1., 3., mpp)))*(.85 + .3*vn(p*.7));
    vec3 alb = mix(vec3(.14,.12,.10)*(.8 + .4*vn(p*2.)), mix(g, vec3(.80), lin), dentro);
    float luzCampo = .85 + .25*exp(-dot(c, c)/900.);
    cor = alb*(amb + L*.4 + vec3(.95,1.,1.)*2.2*luzCampo*lig);
  } else if(vVar.z < 3.5){
    vec3 cim = vec3(.20,.20,.21)*(.85 + .3*vn(p*1.4));
    if(vVar.z < 2.5){
      // quadra poliesportiva 28 x 15 m (azul por fora, laranja dentro), no meio do patio
      vec2 q = abs(p - vec2(vVar.w, 0.));
      float quadra = step(q.x, 14.5)*step(q.y, 8.);
      float dentro = step(q.x, 13.8)*step(q.y, 7.3);
      float lin = max(max(linha(abs(q.x - 13.8), .05, mpp), linha(abs(q.y - 7.3), .05, mpp)), max(linha(q.x, .05, mpp), linha(abs(length(p - vec2(vVar.w, 0.)) - 1.8), .05, mpp)));
      vec3 piso = mix(vec3(.05,.10,.22), vec3(.30,.11,.05), dentro);
      cim = mix(cim, mix(piso, vec3(.8), lin*quadra), quadra);
      cor = cim*(amb*1.2 + L*.6 + vec3(1.,.97,.9)*1.4*quadra*lig);
    } else {
      // estacionamento: asfalto, vagas pintadas e carros parados; postes a cada 20 m
      vec3 asf = vec3(.085,.085,.09)*(.8 + .4*vn(p*1.7));
      float fila = abs(fract((p.y + h.y)/11.) - .5)*11.;
      float vaga = linha(abs(fract(p.x/2.6) - .5)*2.6, .05, mpp)*step(fila, 4.8);
      vec2 id = vec2(floor(p.x/2.6), floor((p.y + h.y)/5.5)); float hc = h21(id + 7.);
      vec2 l = vec2((fract(p.x/2.6) - .5)*2.6, fract((p.y + h.y)/5.5)*5.5 - 2.75);
      float carro = step(.45, hc)*step(abs(l.x), .85)*step(abs(l.y), 2.1)*step(fila, 4.8);
      vec3 cc = mix(vec3(.16,.17,.19), vec3(.50,.50,.52), h21(id + 3.)); if(hc > .93) cc = vec3(.36,.05,.04);
      vec3 alb = mix(mix(asf, vec3(.75), vaga*.8), cc, carro);
      vec2 lp = vec2((fract(p.x/20.) - .5)*20., (fract((p.y + h.y)/11.) - .5)*11.);
      cor = alb*(amb*1.2 + L*.6 + vec3(1.,.86,.62)*1.8*exp(-dot(lp, lp)/40.)*lig);
    }
  } else {
    vec3 cim = vec3(.20,.20,.21)*(.85 + .3*vn(p*1.4));
    cor = cim*(amb*1.2 + L*.8);
  }
  gl_FragColor = vec4(nevoa(cor, vW, vM), 1.);
${FIM}
}`;

// ---------------------------------------------------------------------------------------------------------------
// onde fica cada coisa

const h1 = (a: number, b: number, c = 0): number => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };

/** O que uma quadra especial e (2026-11-25, Guilherme: "encher mais de praças em lugares diferentes, campo de futebol,
 *  quadra de basquete, ginasio, escola, shopping"). */
export type Uso = 'praca' | 'campo' | 'quadra' | 'escola' | 'ginasio' | 'mercado';
export interface Especial { uso: Uso; x0: number; x1: number; z0: number; z1: number }

// As de perto da camera no filme sao escolhidas (o que aparece na descida); o resto e sorteado.
const ESCOLHIDAS: Record<string, Uso> = { '0,3': 'praca', '-1,2': 'campo', '0,0': 'escola', '-1,-1': 'quadra', '0,-3': 'ginasio', '-1,-4': 'mercado', '0,-6': 'campo' };

/** A quadra especial (se houver) do quarteirao nb (entre as avenidas nb*NXM e (nb+1)*NXM) e b (entre as ruas b*S e
 *  (b+1)*S). Ocupa uma faixa de 72 m dele (o mercado, quase o quarteirao todo). ~30% dos quarteiroes. */
export function especialDoQuarteirao(nb: number, b: number, S: number, NXM: number): Especial | null {
  const h = h1(nb, b, 5);
  const uso = ESCOLHIDAS[`${nb},${b}`] ?? (h < 0.11 ? 'praca' : h < 0.17 ? 'campo' : h < 0.21 ? 'quadra' : h < 0.25 ? 'escola' : h < 0.28 ? 'ginasio' : h < 0.30 ? 'mercado' : null);
  if (!uso) return null;
  const x0 = nb * NXM + (uso === 'mercado' ? 16 : 20);
  const x1 = uso === 'mercado' ? nb * NXM + Math.min(NXM - 16, 176) : x0 + 72;
  return { uso, x0, x1, z0: b * S + 7.6, z1: (b + 1) * S - 7.6 };
}

/** O ponto (x, z) cai dentro de alguma quadra especial? (Para tirar casa, muro e arvore de quintal de la.) */
export function naEspecial(x: number, z: number, S: number, NXM: number): boolean {
  const e = especialDoQuarteirao(Math.floor(x / NXM), Math.floor(z / S), S, NXM);
  return !!e && x > e.x0 - 1 && x < e.x1 + 1 && z > e.z0 - 1.5 && z < e.z1 + 1.5;
}

// --- as mesmas contas do chao (chao.ts e glsl.ts), para a cidade 3D de fora do miolo nao por casa em cima delas
const fr = (x: number): number => x - Math.floor(x);
/** O h21 dos shaders (src/sites/glsl.ts), em JavaScript. */
export function h21(x: number, y: number): number {
  let px = fr(x * 123.34), py = fr(y * 456.21);
  const d = px * (px + 45.32) + py * (py + 45.32);
  px += d; py += d;
  return fr(px * py);
}
/** Distancia (m) ate o meio do rio (rioDist em glsl.ts). */
export function rioDist(x: number, z: number): number {
  return Math.abs(x * 0.42 + z * 0.91 + 3400 + 700 * Math.sin(x / 2100));
}
/** O lote (x, z) de fora do miolo cai numa quadra que o chao pinta como especial (usoDaQuadra em chao.ts)? */
export function naQuadraEspecial(x: number, z: number, S: number, NXM: number): boolean {
  const qx = Math.floor(x / NXM), qz = Math.floor(z / S);
  const h = h21(qx * 0.731 + 4.7, qz * 0.731 + 4.7);
  const uso = h < 0.035 ? 1 : h < 0.055 ? 2 : h < 0.065 ? 3 : h < 0.08 ? 4 : 0;
  if (!uso) return false;
  const lx = x - qx * NXM;
  // a faixa de x que o desenho ocupa (mais meio lote de folga), como em quadraEspecial (chao.ts)
  return uso === 1 ? lx > 33 && lx < 107 : uso === 2 ? lx > 12 && lx < 161 : uso === 3 ? lx > 18 && lx < 188 : lx > 75 && lx < 117;
}

interface Coisa { geo: number; x: number; z: number; rot: number; esc?: [number, number, number]; cor: [number, number, number]; v: [number, number, number, number] }

export interface Contexto {
  casas: [number, number, number, number];
  S: number; NXM: number; CX: number;
  dxRua: (x: number) => number;
  campo: [number, number];
  matInst: (frag: string) => ShaderMaterial;
  /** arvores da praca: entram na mesma lista das arvores de quintal (mesmo modelo, mesma sombra) */
  plantar: (x: number, z: number, t: number) => void;
  pequenos: boolean;
}

const COR_LIXEIRA: [number, number, number][] = [[0.18, 0.32, 0.12], [0.42, 0.2, 0.05], [0.12, 0.13, 0.15], [0.36, 0.3, 0.06]];

export function montarRua(c: Contexto): Object3D[] {
  const [x0, x1, z0, z1] = c.casas;
  const { S, NXM, CX } = c;
  const lst: Coisa[] = [];
  const add = (o: Coisa): void => { lst.push(o); };
  const rotLado = (s: number): number => (s > 0 ? 0 : Math.PI);

  for (let k = Math.floor(z0 / S); k <= Math.ceil(z1 / S); k++) {
    const zc = k * S;
    // cruzamentos: um semaforo em cada esquina, cada um olhando para quem chega por uma das quatro bocas
    for (let n = Math.ceil(x0 / NXM); n * NXM <= x1; n++) {
      const xa = n * NXM, fase = h1(n, k, 1);
      // cada um com o braco sobre a pista; os da rua (fase 0) e os da avenida (fase .5) se revezam
      const quinas: [number, number, number, number][] = [
        [xa + 6.6, zc + 6.6, 0, 0], [xa - 6.6, zc - 6.6, Math.PI, 0],
        [xa + 6.6, zc - 6.6, Math.PI / 2, 0.5], [xa - 6.6, zc + 6.6, -Math.PI / 2, 0.5],
      ];
      for (const [x, z, rot, f] of quinas) add({ geo: 0, x, z, rot, cor: [0.04, 0.04, 0.045], v: [fase, (fase + f) % 1, 2, 0] });
      // placa de rua numa quina, banca de jornal noutra (as vezes)
      add({ geo: 1, x: xa - 6.9, z: zc - 6.9, rot: 0, cor: [0.05, 0.22, 0.12], v: [0, 0, 0, 0] });
      if (h1(n, k, 2) < 0.55) add({ geo: 2, x: xa + 6.3, z: zc + 15 + 6 * h1(n, k, 3), rot: Math.PI / 2, cor: [0.08, 0.2, 0.13], v: [h1(n, k), 0, 1, 0] });
    }
    for (const s of [-1, 1]) {
      // ao longo da rua: lixeira em alguns lotes, um ponto de onibus por trecho entre avenidas (as vezes)
      for (let l = Math.floor(x0 / 12); l < Math.ceil(x1 / 12); l++) {
        const xc = (l + 0.5) * 12;
        if (c.dxRua(xc) < 14) continue;
        if (!c.pequenos) continue;
        const hl = h1(l, k, s + 7);
        let x = xc + (h1(l, k, s) - 0.5) * 6;
        if (Math.abs(((x % CX) + CX) % CX - CX / 2) < 1.6) x += 3;   // longe do poste
        if (hl < 0.22) add({ geo: 3, x, z: zc + s * 6.85, rot: rotLado(s), cor: COR_LIXEIRA[Math.floor(h1(l, k, 9) * 4)], v: [0, 0, 0, 0] });
      }
      for (let n = Math.floor(x0 / NXM); n * NXM <= x1; n++) {
        if (h1(n, k, s + 11) > 0.45) continue;
        const x = n * NXM + 40 + 90 * h1(n, k, s + 12);
        if (Math.abs(x - c.campo[0]) < 30 && Math.abs(zc - c.campo[1]) < 30) continue;
        add({ geo: 4, x, z: zc + s * 6.6, rot: rotLado(s), cor: [0.06, 0.07, 0.08], v: [h1(n, k), 0, 0, 0] });
      }
    }
  }

  // ---- quadras especiais: praca, campo de futebol, quadra, escola, ginasio e mercado (no lugar das casas)
  type Piso = { x: number; z: number; w: number; d: number; tipo: number; extra: number };
  type Bloco = { x: number; z: number; w: number; h: number; p: number; cor: [number, number, number]; hash: number };
  const pisos: Piso[] = [], predios: Bloco[] = [], galpoes: Bloco[] = [];
  const praRumo = (x: number, z: number, cx: number, cz: number): number => Math.atan2(cx - x, cz - z);   // vira +z para o centro
  for (let b = Math.floor(z0 / S); b <= Math.ceil(z1 / S); b++) {
    for (let nb = Math.floor(x0 / NXM); nb * NXM <= x1; nb++) {
      const e = especialDoQuarteirao(nb, b, S, NXM);
      if (!e || e.x1 < x0 || e.x0 > x1 || e.z1 < z0 || e.z0 > z1) continue;
      const cx = (e.x0 + e.x1) / 2, cz = (e.z0 + e.z1) / 2, hx = (e.x1 - e.x0) / 2, hz = (e.z1 - e.z0) / 2;
      if (Math.abs(cx - c.campo[0]) < 36 + hx && Math.abs(cz - c.campo[1]) < 12 + hz) continue;   // a quadra acesa de antes
      if (e.uso === 'praca') {
        // piso de pedra portuguesa, chafariz, lampioes, bancos e arvores
        pisos.push({ x: cx, z: cz, w: 2 * hx, d: 2 * hz, tipo: 0, extra: 0 });
        add({ geo: 5, x: cx, z: cz, rot: 0, cor: [0.3, 0.29, 0.27], v: [0, 0, 1, 0] });
        for (const k of [-2, -1, 1, 2]) add({ geo: 6, x: cx + 12 * k, z: cz + (k % 2 === 0 ? 6 : -6), rot: 0, cor: [0, 0, 0], v: [0, 0, 1, 0] });
        for (let k = -3; k < 3; k++) {
          const x = cx + 12 * k + 6;
          if (Math.abs(x - cx) < 5) continue;
          for (const sz of [-1, 1]) add({ geo: 7, x, z: cz + sz * 2.4, rot: sz > 0 ? 0 : Math.PI, cor: [0, 0, 0], v: [0, 0, 0, 0] });
          for (const sz of [-1, 1]) c.plantar(x + (h1(x, sz) - 0.5) * 3, cz + sz * Math.min(hz - 3.5, 8 + 2 * h1(sz, x)), 6 + 4 * h1(x, sz, 2));
        }
      } else if (e.uso === 'campo') {
        // society 60 x 22 m, quatro torres de refletor nos cantos e as traves
        pisos.push({ x: cx, z: cz, w: 2 * hx, d: 2 * hz, tipo: 1, extra: 0 });
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          const x = cx + sx * 33.5, z = cz + sz * 11.6;
          add({ geo: 8, x, z, rot: praRumo(x, z, cx, cz), cor: [0, 0, 0], v: [0, 0, 3, 0] });
        }
        add({ geo: 9, x: cx - 30.2, z: cz, rot: 0, cor: [0.85, 0.85, 0.85], v: [0, 0, 0, 0] });
        add({ geo: 9, x: cx + 30.2, z: cz, rot: Math.PI, cor: [0.85, 0.85, 0.85], v: [0, 0, 0, 0] });
      } else if (e.uso === 'quadra' || e.uso === 'escola') {
        // quadra poliesportiva com alambrado e tabelas; na escola, o predio comprido de dois andares na frente
        const zq = e.uso === 'escola' ? e.z0 + 9.5 + (2 * hz - 9.5) / 2 : cz;
        const dq = e.uso === 'escola' ? 2 * hz - 9.5 : 2 * hz;
        pisos.push({ x: cx, z: zq, w: 2 * hx, d: dq, tipo: 2, extra: 0 });
        for (const sz of [-1, 1]) add({ geo: 10, x: cx, z: zq + sz * 8.4, rot: 0, esc: [30, 1, 1], cor: [0, 0, 0], v: [0, 0, 0, 0] });
        for (const sx of [-1, 1]) add({ geo: 10, x: cx + sx * 15, z: zq, rot: Math.PI / 2, esc: [16.8, 1, 1], cor: [0, 0, 0], v: [0, 0, 0, 0] });
        add({ geo: 11, x: cx - 13.7, z: zq, rot: 0, cor: [0.85, 0.85, 0.85], v: [0, 0, 0, 0] });
        add({ geo: 11, x: cx + 13.7, z: zq, rot: Math.PI, cor: [0.85, 0.85, 0.85], v: [0, 0, 0, 0] });
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) add({ geo: 6, x: cx + sx * 16.5, z: zq + sz * 6.5, rot: 0, cor: [0, 0, 0], v: [0, 0, 1, 0] });
        if (e.uso === 'escola') {
          pisos.push({ x: cx, z: e.z0 + 4.75, w: 2 * hx, d: 9.5, tipo: 4, extra: 0 });
          predios.push({ x: cx, z: e.z0 + 4.6, w: 2 * hx - 6, h: 7.2, p: 8, cor: [0.62, 0.55, 0.38], hash: h1(nb, b, 8) });
        }
      } else if (e.uso === 'ginasio') {
        pisos.push({ x: cx, z: cz, w: 2 * hx, d: 2 * hz, tipo: 4, extra: 0 });
        galpoes.push({ x: cx, z: cz, w: 52, h: 9, p: 2 * hz - 2, cor: [0.42, 0.45, 0.50], hash: h1(nb, b, 9) });
      } else {
        // mercado grande, com letreiro aceso, e o estacionamento com postes e carros
        const xm = e.x0 + 46, xe = (e.x0 + 92 + e.x1) / 2;
        pisos.push({ x: cx, z: cz, w: 2 * hx, d: 2 * hz, tipo: 4, extra: 0 });
        pisos.push({ x: xe, z: cz, w: e.x1 - e.x0 - 92, d: 2 * hz, tipo: 3, extra: 0 });
        predios.push({ x: xm, z: cz, w: 88, h: 8.5, p: 2 * hz - 3, cor: [0.55, 0.52, 0.48], hash: h1(nb, b, 10) });
        add({ geo: 12, x: xm, z: e.z0 + 1.3, rot: 0, esc: [16, 2.4, 1], cor: [0, 0, 0], v: [h1(nb, b), 0, 0, 0] });
        for (let x = e.x0 + 100; x < e.x1 - 4; x += 20) for (const sz of [-1, 1]) add({ geo: 6, x, z: cz + sz * 5.5, rot: 0, cor: [0, 0, 0], v: [0, 0, 1, 0] });
      }
    }
  }

  // ---- uma malha por modelo (todas com o mesmo shader)
  const geos = [semaforo, placa, banca, lixeira, pontoOnibus, chafariz, lampiao, banco, torreLuz, trave, alambrado, tabela, letreiro];
  const M = new Matrix4(), V = new Vector3();
  const saida: Object3D[] = [];
  geos.forEach((fazer, gi) => {
    const sel = lst.filter((o) => o.geo === gi);
    if (sel.length === 0) return;
    const g = fazer();
    const m = new InstancedMesh(g, c.matInst(F_RUA), sel.length);
    const aCor = new Float32Array(sel.length * 3), aVar = new Float32Array(sel.length * 4);
    sel.forEach((o, i) => {
      M.makeRotationY(o.rot).scale(V.set(...(o.esc ?? [1, 1, 1]))).setPosition(o.x, 0, o.z);
      m.setMatrixAt(i, M); aCor.set(o.cor, i * 3); aVar.set(o.v, i * 4);
    });
    g.setAttribute('aCor', new InstancedBufferAttribute(aCor, 3));
    g.setAttribute('aVar', new InstancedBufferAttribute(aVar, 4));
    m.frustumCulled = false;
    saida.push(m);
  });
  if (pisos.length) {
    const g = quadrado();
    const mat = c.matInst(F_PISO);
    mat.polygonOffset = true; mat.polygonOffsetFactor = -2; mat.polygonOffsetUnits = -2;
    const m = new InstancedMesh(g, mat, pisos.length);
    const aVar = new Float32Array(pisos.length * 4);
    pisos.forEach((p, i) => {
      M.makeScale(p.w, 1, p.d).setPosition(p.x, 0.04, p.z);
      m.setMatrixAt(i, M); aVar.set([p.w / 2, p.d / 2, p.tipo, p.extra], i * 4);
    });
    g.setAttribute('aVar', new InstancedBufferAttribute(aVar, 4));
    m.frustumCulled = false; m.renderOrder = 2;
    saida.push(m);
  }
  // os predios das quadras especiais (escola, mercado: janelas em grade) e o ginasio (galpao): o shader das construcoes
  // de longe (F_LONGE), que ja sabe fazer janela de predio e telhado de galpao
  for (const [lista, fazer, tipo] of [[predios, predio, 1], [galpoes, galpao, 2]] as const) {
    if (lista.length === 0) continue;
    const g = fazer();
    const m = new InstancedMesh(g, c.matInst(F_LONGE), lista.length);
    const aCor = new Float32Array(lista.length * 3), aVar = new Float32Array(lista.length * 4);
    lista.forEach((o, i) => {
      M.makeScale(o.w, o.h, o.p).setPosition(o.x, 0, o.z);
      m.setMatrixAt(i, M); aCor.set(o.cor, i * 3); aVar.set([o.hash, tipo, Math.round(o.h / 3), o.w], i * 4);
    });
    g.setAttribute('aCor', new InstancedBufferAttribute(aCor, 3));
    g.setAttribute('aVar', new InstancedBufferAttribute(aVar, 4));
    m.frustumCulled = false;
    saida.push(m);
  }
  return saida;
}
