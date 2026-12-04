// Luzes desenhadas como pontos: os postes de longe (um ponto por celula da grade, tirado da mesma conta do chao,
// entao o poste que o chao acende e o ponto sao a mesma coisa) e as luzes soltas (farois, refletores da quadra).
// De longe um poste nao e uma forma: e brilho. Cada ponto tem tamanho em pixels pela distancia, com piso, e some
// na nevoa; o halo e uma gaussiana somada ao quadro (o bloom completa).

import { CIDADE, FIM } from './glsl';

export const V_POSTES = /* glsl */ `
${CIDADE}
attribute vec2 aIj; varying float vI; varying vec3 vCor;
uniform float uTamPx, uRaio, uMinPx, uQueda, uGanho, uAltP, uJit, uFrac, uRaleio;
void main(){
  float m = onda((aIj+.5)*uCel);
  vec2 q = poste(aIj, m);
  float lg = mix(smoothstep(700., 2600., length(vec3(q.x, 0., q.y) - cameraPosition)), 1., step(.95, uJit));   // a grade desmancha com a distancia da CAMERA (e nao do centro): de longe nao ha grade para o olho ver
  q += (vec2(h21(aIj+1.1), h21(aIj+2.2))-.5)*uCel*uJit*lg;       // de longe a grade desmancha: a cidade nao e um tecido
  float sobe = smoothstep(.6,1.,m);
  float rumo = mod(aIj.y, 2.) < .5 ? -1. : 1.;
  vec3 w = vec3(q.x, uAltP*sobe, q.y + rumo*1.6*sobe);
  vec4 mv = viewMatrix*vec4(w,1.);
  gl_Position = projectionMatrix*mv;
  float ideal = uTamPx*uRaio/max(-mv.z, .1);
  gl_PointSize = clamp(ideal, uMinPx, 260.);
  float on = aceso(aIj, m);
  on *= 1. - smoothstep(.55, 1., max(abs(q.x)/9500., abs(q.y + 4200.)/9800.));   // a borda do campo de pontos some macia: sem retangulo de luz
  vI = on * pow(clamp(ideal/uMinPx, 0., 1.), uQueda) * uGanho * exp(-length(mv.xyz)*uNevoaD*.5);
  // do alto os pontos dos postes viram um tecido de faiscas menores que um pixel que cintilam quando a camera anda
  // ("arvore de natal", Guilherme 2026-11-18): eles saem entre 2,5 e 6 km de altura; o chao continua com a luz da
  // cidade, e la em cima assumem as luzes reais
  vI *= 1. - smoothstep(2500., 6000., cameraPosition.y);
  vCor = corPoste(aIj);
  if(on < .01 || vI < .002 || h21(aIj+5.5) > mix(1., uFrac*uRaleio, lg)) gl_Position = vec4(2.,2.,2.,1.);
}`;

// Farois dos carros e refletores da quadra. So acendem onde a onda ja virou cidade: antes, os farois dos carros que
// andam passavam por cima dos sites falsos, nos vaos entre um site e outro (Guilherme, 2026-11-18: "tem umas luzes
// laranjas passando nos sites fakes, nao era pra ter").
export const V_LIVRES = /* glsl */ `
${CIDADE}
attribute vec3 aCor; attribute float aTam; varying float vI; varying vec3 vCor;
uniform float uTamPx, uMinPx;
void main(){
  vec4 mv = viewMatrix*vec4(position,1.); gl_Position = projectionMatrix*mv;
  float ideal = uTamPx*aTam/max(-mv.z,.1); gl_PointSize = clamp(ideal, uMinPx, 300.);
  float cidadeAqui = smoothstep(.9, 1., onda(position.xz));
  vI = pow(clamp(ideal/uMinPx,0.,1.), .7)*uCidade*cidadeAqui*exp(-length(mv.xyz)*uNevoaD*.5); vCor = aCor;
  if(cidadeAqui < .001) gl_Position = vec4(2.,2.,2.,1.); }`;

export const F_PONTO = /* glsl */ `
varying float vI; varying vec3 vCor;
void main(){
  float r = length(gl_PointCoord-.5)*2.; if(r > 1.) discard;
  float a = exp(-r*r*22.)*2.2 + exp(-r*r*4.)*.24*(1.-r);
  gl_FragColor = vec4(vCor*a*vI, 1.);
${FIM}
}`;
