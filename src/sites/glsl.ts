// Os trechos de GLSL dos sites e da cidade. Um arquivo so porque os shaders dividem as mesmas funcoes (a "onda"
// que vira site em luz, a luz dos postes, a nevoa): o que muda aqui muda no chao, nas casas e nos pontos juntos.
// Unidade do mundo: o metro. x para leste, z para o sul (a camera olha para -z), y para cima.

/** Ruido de valor: o hash, o ruido suave e a soma de oitavas. */
export const RUIDO = /* glsl */ `
float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x), mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x), f.y); }
float fbm(vec2 p){ float a=.5, s=0.; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.03+17.; a*=.5; } return s; }
`;

/** O que todo material enxerga: a grade de sites, a onda da virada, as luzes da cidade e a nevoa. */
export const CIDADE = RUIDO + /* glsl */ `
uniform vec2 uCel;          // uma celula = um site = um poste (m)
uniform vec4 uOnda;         // x,z do centro; 'front' (m): celulas alem dele ja sao cidade; largura da faixa (m)
uniform float uDistritos;   // 0 = cidade lisa, 1 = com vazios e rio (de longe)
uniform vec3 uNevoaFrio;    // nevoa sobre o que ainda e site
uniform vec3 uNevoaQuente;  // nevoa sobre a cidade
uniform float uNevoaD;
uniform vec3 uCarros[4];    // x, z, sentido: farois dos carros que andam
uniform vec3 uCampo;        // x, z, ligado: a quadra acesa
uniform vec3 uAmb;
uniform float uTempo;
uniform float uCidade;      // 1 = a cidade existe; cai a 0 quando a camera passa das nuvens

float onda(vec2 c){ return clamp((length(c-uOnda.xy)-uOnda.z)/uOnda.w, 0., 1.); }
// distancia (m) ate o meio do rio que corta a cidade (cidade.ts tem a mesma conta, para nao por casa em cima dele)
float rioDist(vec2 c){ return abs(c.x*.42 + c.y*.91 + 3400. + 700.*sin(c.x/2100.)); }
float distrito(vec2 c){
  if(uDistritos < .001) return 1.;
  // (2026-11-25) os bairros escuros comecam bem depois da borda das casas 3D (era de 1,5 a 4,5 km: logo depois da
  // borda, e a cidade parecia acabar ali, "meio quadrada")
  float longe = smoothstep(4500., 9000., length(c));
  float n = fbm(c/2600. + 3.1);
  float cheio = .12 + .88*smoothstep(.36, .48, n);
  float rio = smoothstep(55., 90., rioDist(c));   // so a agua fica sem poste; as margens continuam acesas
  float borda = 1. - .8*smoothstep(14000., 30000., length(c));
  // bairros mais e menos acesos tambem perto do centro (fora do miolo de 500 m): sem isto, do alto, a cidade era um
  // tecido igual ate 1,5 km (2026-11-18)
  float bairro = mix(1., .55 + .6*vn(c/650. + 7.), smoothstep(500., 1200., length(c)));
  return mix(1., cheio*borda, longe*uDistritos) * mix(1., rio*bairro, uDistritos);
}
// a luz da cidade sem o sorteio de quadra a quadra: o que o chao usa quando uma quadra fica menor que uns 3 pixels
float acesoLiso(vec2 c, float m){ return smoothstep(.5,.9,m) * distrito(c) * mix(1., .45 + 1.1*vn(c/240. + 5.)*vn(c/83. + 1.), uDistritos) * uCidade; }
// onde o poste da celula fica: no centro enquanto e site; no meio-fio da rua que a fileira divide quando vira cidade
vec2 poste(vec2 ij, float m){
  vec2 c = (ij+.5)*uCel;
  float par = mod(ij.y, 2.);
  float alvo = par < .5 ? ij.y*uCel.y + 6.2 : (ij.y+1.)*uCel.y - 6.2;
  c.y = mix(c.y, alvo, smoothstep(.45, .95, m));
  return c;
}
// acesoBase: o poste aceso sem o bairro. O bairro (distrito, com ruido de 5 camadas) muda a cada quilometro; os nove
// postes vizinhos de um pixel estao a poucos metros: luzPostes o calcula uma vez so (era nove por pixel, no chao e em
// cada casa, arvore, muro e carro: a imagem e a mesma, a conta e um nono. 2026-11-18)
// O sorteio dos postes (cor e brilho) se repete a cada LADRILHO celulas: e o que deixa a luz deles ser calculada uma
// vez so, num ladrilho que se repete (luzPronta, abaixo; 2026-11-18, a la igloo.inc: o caro e preparado antes). 24 e
// multiplo de 6 (o trecho de rua entre avenidas) e par (os dois lados de uma rua).
const float LADRILHO = 24.;
float acesoBase(vec2 ij, float m){ return smoothstep(.5,.9,m) * mix(1., .3+1.2*h21(mod(ij, LADRILHO)+3.3), uDistritos) * uCidade; }
float aceso(vec2 ij, float m){ return acesoBase(ij, m) * distrito((ij+.5)*uCel); }
// cor do poste: sodio (laranja) na maioria das ruas, LED branco frio em umas poucas, vapor claro em alguns
vec3 corPoste(vec2 ij){
  float rua = mod(floor((ij.y+1.)/2.), LADRILHO*.5);
  // o LED e sorteado por trecho de rua (entre duas avenidas), nao pela rua inteira: sorteado pela rua inteira, uma
  // fileira branca atravessava quilometros e, do alto, a cidade virava um tecido listrado (2026-11-18)
  float trecho = mod(floor((ij.x + 3.)/6.), LADRILHO/6.);
  // 2026-11-24 (Guilherme: a cidade continua muito amarela): LED branco em ~40% dos trechos e o sodio menos laranja
  vec3 c = h21(vec2(rua, trecho*1.37 + 9.)) > .6 ? vec3(.82,.90,1.) : vec3(1.,.70,.42);
  return mix(c, vec3(1.,.78,.52), step(.9, h21(mod(ij, LADRILHO)+7.7)));
}
// A luz dos postes ja pronta: um ladrilho de LADRILHO x LADRILHO celulas, calculado uma vez ao abrir (cidade.ts,
// assarLuz) com estas mesmas funcoes, em dois canais (sem e com o sorteio de brilho dos bairros). Gravada como raiz
// de L/4 em 8 bits. uLuzPronta = 0 enquanto nao foi assada.
uniform sampler2D uLuzA, uLuzB; uniform float uLuzPronta;
vec3 luzProntaEm(vec2 p){
  vec2 uv = p/(uCel*LADRILHO);
  vec3 a = texture2D(uLuzA, uv).rgb, b = texture2D(uLuzB, uv).rgb;
  return mix(4.*a*a, 4.*b*b, uDistritos) * uCidade;
}
// A conta ao vivo (nove postes vizinhos) so onde a onda ainda esta passando: ali o poste anda do meio do azulejo para
// o meio-fio e acende aos poucos. Onde a onda ja passou com folga (ate o vizinho mais perto do centro dela), vale a
// pronta. "pronta" vem de luzProntaEm lida fora de qualquer "if" (a leitura com mipmap precisa disso).
vec3 luzPostesCom(vec2 p, vec3 pronta){
  vec2 ij0 = floor(p/uCel); vec3 L = vec3(0.);
  float mMin = clamp((length((ij0+.5)*uCel - uOnda.xy) - length(uCel) - uOnda.z)/uOnda.w, 0., 1.);
  if(uLuzPronta > .5 && mMin >= .95){
    L = pronta;
  } else {
    for(int a=-1;a<=1;a++) for(int b=-1;b<=1;b++){
      vec2 ij = ij0 + vec2(float(a), float(b));
      float m = onda((ij+.5)*uCel);
      vec2 q = poste(ij, m);
      vec2 d = p-q; float d2 = dot(d,d);
      // (2026-11-25) a cauda larga caiu de .10 para .04: cada poste faz a sua poca e o escuro entre elas aparece
      // (era a luz espalhada por igual que lavava a cidade: "brilho e nevoa demais")
      L += corPoste(ij) * (2.1*exp(-d2/42.) + .04*exp(-d2/520.)) * acesoBase(ij, m);
    }
  }
  // a rua transversal (a cada 6 colunas) tem a luz dela, mais fraca e continua
  float NXt = 6.*uCel.x; float xt = mod(p.x + .5*NXt, NXt) - .5*NXt;
  L += vec3(1.,.74,.46)*1.1*exp(-xt*xt/46.)*(.3+.7*pow(.5+.5*cos(6.2832*p.y/(2.*uCel.y)), 3.))*acesoBase(ij0, onda((ij0+.5)*uCel));
  return L * distrito((ij0+.5)*uCel);
}
vec3 luzPostes(vec2 p){ return luzPostesCom(p, luzProntaEm(p)); }
vec3 luzCarros(vec2 p){
  vec3 L = vec3(0.);
  for(int i=0;i<4;i++){ vec3 k = uCarros[i]; vec2 d = p-k.xy; float f = d.x*k.z;
    if(f > 1.5 && abs(d.y) < 30.){ float w = 1.3 + .2*f; L += vec3(.92,.96,1.)*1.5*exp(-d.y*d.y/(w*w))*exp(-f/24.)*smoothstep(1.5,4.5,f); } }
  return L*uCidade;
}
vec3 luzCampo(vec2 p){ vec2 d = abs(p-uCampo.xy) - vec2(22.,10.5); float e = max(max(d.x,d.y),0.); return vec3(.80,.94,1.)*2.6*exp(-e*e/70.)*uCampo.z*uCidade; }
// a nevoa tem a cor do que esta por tras: fria sobre os sites, quente sobre a cidade
vec3 nevoa(vec3 cor, vec3 w, float m){
  float f = exp(-length(w-cameraPosition)*uNevoaD);
  return mix(mix(uNevoaFrio, uNevoaQuente, smoothstep(.2,.8,m)), cor, f);
}
`;

/** O ladrilho da luz dos postes (assado uma vez, cidade.ts). Mesmas funcoes do desenho: as cores batem com as
 *  lampadas. uCanal 0 = sem o sorteio de brilho dos bairros; 1 = com ele (o desenho mistura pelo uDistritos). */
export const V_ASSAR = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }
`;
export const F_ASSAR_LUZ = /* glsl */ `
${CIDADE}
varying vec2 vUv; uniform float uCanal;
void main(){
  vec2 p = vUv*uCel*LADRILHO;
  vec2 ij0 = floor(p/uCel); vec3 L = vec3(0.);
  for(int a=-1;a<=1;a++) for(int b=-1;b<=1;b++){
    vec2 ij = ij0 + vec2(float(a), float(b));
    vec2 q = poste(ij, 1.);
    vec2 d = p-q; float d2 = dot(d,d);
    float brilho = uCanal < .5 ? 1. : .3+1.2*h21(mod(ij, LADRILHO)+3.3);
    L += corPoste(ij) * (2.1*exp(-d2/42.) + .04*exp(-d2/520.)) * brilho;   // a mesma conta de luzPostesCom
  }
  gl_FragColor = vec4(sqrt(clamp(L/4., 0., 1.)), 1.);
}`;

/** Fim de todo fragment: a faixa de brilho e a cor de saida (sem efeito quando desenha no alvo do composer). */
export const FIM = /* glsl */ `
#include <tonemapping_fragment>
#include <colorspace_fragment>
`;

/** Vertex do chao, do ceu e de tudo que nao e instancia: so passa a posicao no mundo. */
export const V_PLANO = /* glsl */ `
varying vec3 vW; varying vec3 vL; varying vec2 vUv;
void main(){ vL = position; vUv = uv; vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }
`;

/** O ceu: preso ao fundo (z = w), nao depende de near/far. */
export const V_CEU = /* glsl */ `
varying vec3 vL;
void main(){ vL = position; vec4 p = projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position = p.xyww; }
`;

export const F_CEU = /* glsl */ `
varying vec3 vL; uniform vec3 uCeu; uniform float uTempo; uniform float uEstrelas; uniform vec3 uNevoaFrio;
${RUIDO}
void main(){
  vec3 d = normalize(vL); float y = d.y;
  vec3 topo = vec3(.0015,.0021,.004) + uCeu*.18;
  vec3 c = mix(uCeu*.7, topo, smoothstep(-.01,.34,y));
  c += uCeu*2.4*exp(-max(y,0.)*34.) + uCeu*.6*exp(-max(y,0.)*9.);
  // estrelas miudas so sobre o escuro do alto (onde mora a frase); somem quando o ceu esquenta
  vec2 sp = vec2(atan(d.x, d.z)*260., d.y*260./(.35+d.y));
  vec2 id = floor(sp); float h = h21(id);
  float estrela = step(.9965, h) * smoothstep(.12,.45,y) * (.4+.6*h21(id+3.1)) * (.75+.25*sin(uTempo*(1.+3.*h)+h*40.));
  vec2 f = fract(sp)-.5; estrela *= exp(-dot(f,f)*14.);
  c += vec3(.55,.65,.95)*estrela*uEstrelas;
  gl_FragColor = vec4(c, 1.);
${FIM}
}`;
