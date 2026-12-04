// Plano 7: a estrela do close. A gigante azul de brilho contido aprovada pelo Gabriel nos esbocos 01 a 07
// ("ficou muito bom"): superficie em movimento, borda mais escura, e so. Sem raios, sem coroa, sem anel,
// sem halo grande. A superficie e o mesmo calculo do esbocos/07-colisao.html, com uma camada de grao fino
// a mais para aguentar o close (la a estrela era pequena na tela).
//
// De longe ela e um ponto no ceu como os outros, so que mais forte e azul. O close nao troca de objeto:
// o ponto cresce ate virar disco e o disco cresce ate nao caber na tela.

export const GLSL_ESTRELA = /* glsl */ `
uniform vec3 uEstrelaDir;    // direcao da estrela no ceu
uniform float uEstrelaRaio;  // raio aparente, em radianos
uniform float uEstrelaVis;   // 0..1: o ceu ja esta limpo o bastante para ela aparecer
uniform float uPxAng;        // radianos por pixel no meio da tela

const vec3 AZUL = vec3(.048, .159, .638);     // #3E6FD1 em luz linear
const vec3 AZUL_CLARO = vec3(.624, .745, 1.); // #CFE0FF em luz linear

vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);
  const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));
  vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);
  vec3 l=1.0-g;
  vec3 i1=min(g.xyz,l.zxy);
  vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;
  vec3 x2=x0-i2+C.yyy;
  vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;
  vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);
  vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;
  vec4 y=y_*ns.x+ns.yyyy;
  vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);
  vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;
  vec4 s1=floor(b1)*2.0+1.0;
  vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
  vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);
  vec3 p1=vec3(a0.zw,h.y);
  vec3 p2=vec3(a1.xy,h.z);
  vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);
  m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
float fbm3(vec3 p, int oitavas){
  float f=0.0,a=0.5;
  for(int i=0;i<6;i++){ if(i>=oitavas) break; f+=a*snoise(p);p*=2.02;a*=0.5; }
  return f;
}

// Soma a estrela por cima do ceu. d = direcao do olhar. Devolve cor (rgb) e cobertura do disco (a).
vec4 estrela(vec3 d) {
  float c = dot(d, uEstrelaDir);
  if (c < .2) return vec4(0.);
  float ang = acos(clamp(c, -1., 1.));
  float R = uEstrelaRaio;
  vec3 cor = vec3(0.);

  // enquanto ela e um ponto: nucleo claro e um brilho curto em volta, medidos em pixels
  float ponto = 1. - smoothstep(3. * uPxAng, 30. * uPxAng, R);
  if (ponto > 0.) {
    float px = ang / uPxAng;
    float r1 = max(R / uPxAng, 1.5), r2 = 6.5;
    cor += (AZUL_CLARO * 5. * exp(-px * px / (2. * r1 * r1)) + mix(AZUL, AZUL_CLARO, .4) * .5 * exp(-px * px / (2. * r2 * r2))) * ponto;
  }

  // quando ja da para ver o disco: a superficie
  float borda = max(uPxAng * .75, R * .002);
  float disco = 1. - smoothstep(R - borda, R + borda, ang);
  float visivel = smoothstep(1.5 * uPxAng, 6. * uPxAng, R);
  if (disco > 0. && visivel > 0.) {
    // normal da esfera neste ponto
    float s = clamp(ang / R, 0., 1.);
    float mu = sqrt(max(1. - s * s, 0.));
    vec3 lado = normalize(d - uEstrelaDir * c + 1e-6);
    vec3 n = normalize(lado * s - uEstrelaDir * mu);
    float t = uTempo;
    int oit = R > 60. * uPxAng ? 5 : 3;
    // a base aprovada no esboco 07: manchas largas que se mexem devagar
    float n1 = fbm3(n * 2.4 + vec3(0., t * .07, t * .05), oit);
    float cel = fbm3(n * 7. - t * .12, oit);
    // assim que o disco aparece ela ja e uma massa de luz (com manchas fortes, do tamanho de uma moeda, leria como planeta)
    float perto = smoothstep(.006, .07, R);
    float quente = smoothstep(-.4, .6, n1);
    // de longe, as manchas do 07; de perto o contraste delas cai e a estrela vira uma massa de luz azul
    vec3 sup = mix(AZUL * 1.7, AZUL_CLARO, mix(.12 + .68 * quente, .22 + .3 * quente, perto));
    sup *= .78 + .44 * cel;
    // de perto aparecem os granulos: celulas claras, largas, separadas por veios finos e escuros (gas subindo e descendo)
    if (perto > 0.) {
      vec3 corre = vec3(t * .035, -t * .02, t * .03);
      float g1 = pow(abs(snoise(n * 9. + corre + .35 * vec3(n1, cel, -n1))), .4);
      float g2 = pow(abs(snoise(n * 27. - corre * 1.6)), .4);
      float g3 = sqrt(abs(snoise(n * 80. + corre * 2.2)));
      float gran = g1 * (.6 + .4 * g2) * (.8 + .2 * g3);
      sup = mix(sup, sup * (.52 + .7 * gran) + AZUL_CLARO * .14 * gran * gran, perto);
    }
    // a borda escurece (e uma bola de gas), mas continua acesa: e o que separa estrela de planeta
    float limbo = .3 + .7 * pow(mu, .5);
    // enquanto e pequena ela brilha mais (o brilho vaza um pouco em volta); enchendo a tela, o brilho e contido
    vec3 sol = sup * limbo * mix(2.1, 1.12, smoothstep(.06, .4, R));
    cor = mix(cor, sol, disco * visivel);
  }
  // um ar raso por fora da borda, da largura de um fio: e o unico "efeito" em volta dela
  float fio = exp(-max(ang - R, 0.) / (R * .045 + uPxAng)) * (1. - disco) * visivel;
  cor += mix(AZUL * 1.5, AZUL_CLARO, .35) * fio * .5;
  return vec4(cor * uEstrelaVis, disco * visivel * uEstrelaVis);
}
`;
