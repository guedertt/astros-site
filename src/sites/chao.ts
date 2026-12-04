// O chao: UM plano so, com um shader que sabe o que cada celula e. Primeiro um site (a textura do site, com
// mipmap e derivadas, para nao dar costura de longe); conforme a onda passa o conteudo vira cor de tela, o
// azulejo encolhe numa faisca e desliza para o meio-fio, e o chao da cidade aparece, aceso pelo poste.
// Tambem moram aqui o plano real das luzes (o destino: as luzes da NASA) e as nuvens.

import { CIDADE, FIM, RUIDO, V_PLANO } from './glsl';

export const F_CHAO = /* glsl */ `
${CIDADE}
varying vec3 vW;
uniform highp sampler2DArray uSites; uniform float uNSites; uniform float uExpo; uniform vec4 uCasas; uniform float uSome;

// metros por pixel neste ponto (o main poe antes de chamar chaoCidade): o desenho mais fino que isso vira a media dele,
// nao chiado (2026-11-25, Guilherme: "umas linhas falhadas na tela, como sem anti aliasing")
float gMpp = 1.;
// O que uma quadra (entre duas avenidas e duas ruas) e, fora do miolo: 0 casas, 1 campo de futebol iluminado, 2 escola
// com quadra, 3 mercado com estacionamento, 4 quadra poliesportiva. O mesmo sorteio esta em cidade.ts (usoDaQuadra):
// la ele tira as casas 3D de cima (2026-11-25: "campo de futebol, quadra de basquete, ginasio, escola, shopping")
float usoDaQuadra(vec2 q){ float h = h21(q*.731 + 4.7); return h < .035 ? 1. : h < .055 ? 2. : h < .065 ? 3. : h < .08 ? 4. : 0.; }
// A luz propria do que a quadra especial desenha (refletor do campo e da quadra, poste do estacionamento): de noite e
// o que se ve de cima. quadraEspecial poe; o main soma (e nao mistura com o tom medio de longe).
vec3 gLuzP = vec3(0.); float gEsp = 0.;
// O desenho de uma quadra especial. lx: 0..192 m entre avenidas; lz: 0..40 m entre ruas (o miolo util e 7,5..32,5).
// Devolve o albedo e 'ok' = 1 onde ha desenho.
vec3 quadraEspecial(float uso, float lx, float lz, out float ok){
  ok = 0.;
  float aa = smoothstep(.15, .6, gMpp);                            // 1 = as linhas brancas ja sao mais finas que o pixel
  if(uso == 1.){                                                    // campo society: 60 x 22 m, refletores acesos
    vec2 c = vec2(lx - 70., lz - 20.); vec2 a = abs(c);
    if(a.x > 31. || a.y > 12.) return vec3(0.);
    ok = 1.; gLuzP = vec3(.95,1.,.95)*1.9;
    float lin = max(max(step(abs(a.x - 30.), .15), step(abs(a.y - 11.), .15)), max(step(a.x, .15), step(abs(length(c) - 4.), .15)));
    vec3 g = vec3(.05,.24,.07)*(.88 + .12*mix(step(.5, fract(lx/5.)), .5, smoothstep(1.5, 4., gMpp)));
    return mix(g, vec3(.75), mix(lin, .06, aa));
  }
  if(uso == 2.){                                                    // escola: o predio comprido e a quadra azul
    if(lx > 18. && lx < 112. && lz > 8. && lz < 17.){ ok = 1.; return vec3(.24,.24,.26)*(.85 + .3*mix(step(.5, fract(lx/9.)), .5, smoothstep(2., 6., gMpp))); }
    vec2 c = vec2(lx - 140., lz - 22.); vec2 a = abs(c);
    if(a.x < 15. && a.y < 8.5){ ok = 1.; gLuzP = vec3(1.,.97,.9)*1.5; float lin = min(step(abs(a.x - 14.), .12) + step(abs(a.y - 7.5), .12) + step(a.x, .12), 1.);
      return mix(vec3(.05,.11,.26), vec3(.7), mix(lin, .05, aa)); }
    return vec3(0.);
  }
  if(uso == 3.){                                                    // mercado grande e o estacionamento com postes
    if(lx > 24. && lx < 118. && lz > 9. && lz < 31.){ ok = 1.; return vec3(.30,.31,.33)*(.9 + .1*mix(step(.5, fract(lz/3.)), .5, smoothstep(1., 3., gMpp))); }
    if(lx > 122. && lx < 182. && lz > 9. && lz < 31.){ ok = 1.;
      float vaga = step(.85, fract(lx/2.6))*step(abs(fract(lz/11.) - .5), .38);
      vec2 l = vec2(fract(lx/20.) - .5, fract(lz/11.) - .5)*vec2(20., 11.);
      gLuzP = vec3(1.,.85,.6)*(mix(2.4*exp(-dot(l,l)/18.), .55, smoothstep(2., 6., gMpp)));
      return mix(vec3(.08), vec3(.30), mix(vaga, .12, smoothstep(.2, .7, gMpp))); }
    return vec3(0.);
  }
  if(uso == 4.){                                                    // quadra poliesportiva (piso laranja, iluminada)
    vec2 c = vec2(lx - 96., lz - 20.); vec2 a = abs(c);
    if(a.x > 15. || a.y > 8.5) return vec3(0.);
    ok = 1.; gLuzP = vec3(1.,.97,.9)*1.5;
    float lin = min(step(abs(a.x - 14.), .12) + step(abs(a.y - 7.5), .12) + step(a.x, .12) + step(abs(length(c) - 1.8), .1), 1.);
    return mix(vec3(.30,.11,.05), vec3(.75), mix(lin, .05, aa));
  }
  return vec3(0.);
}
// o chao da cidade (asfalto, faixas, calcada, quintais e, de longe, telhados pintados). 'somb' = quanto da luz do poste chega.
vec3 chaoCidade(vec2 p, out float somb){
  somb = 1.;
  float CZ2 = 2.*uCel.y;
  float zr = mod(p.y + uCel.y, CZ2) - uCel.y; float dz = abs(zr);
  float NX = 6.*uCel.x; float xr = mod(p.x + .5*NX, NX) - .5*NX; float dx = abs(xr);
  bool tresD = p.x>uCasas.x && p.x<uCasas.y && p.y>uCasas.z && p.y<uCasas.w;   // aqui as casas sao 3D de verdade
  vec2 dc = abs(p - uCampo.xy);
  if(uCampo.z > .5 && dc.x < 24. && dc.y < 12.){
    vec3 g = vec3(.045,.19,.065)*(.82+.18*step(.5,fract(p.x/5.5)));
    float li = step(abs(dc.x-22.), .14)*step(dc.y, 10.6);
    li = max(li, step(abs(dc.y-10.5), .14)*step(dc.x, 22.1));
    li = max(li, step(abs(p.x-uCampo.x), .12)*step(dc.y,10.5));
    li = max(li, step(abs(length(p-uCampo.xy)-4.), .12));
    if(dc.x>22.3||dc.y>10.8) return vec3(.10,.085,.07);
    return mix(g, vec3(.8), li);
  }
  if(dz < 5. || dx < 5.){                      // rua
    vec3 c = vec3(.105,.105,.112)*(.75+.5*vn(p*1.7))*(.8+.4*vn(p*.21));
    c *= .85 + .25*vn(p*vec2(.9,.35));          // asfalto remendado
    // faixa de pedestre (listras de 1,2 m) e tracejado: viram a media quando ficam mais finos que o pixel (era o moire)
    float fino = smoothstep(.25, .7, gMpp);
    if(dz < 5. && dx > 7.5){ c = mix(c, vec3(.42,.34,.14), step(abs(zr), .1)*mix(step(.5, fract(p.x/8.)), .5, smoothstep(1., 3., gMpp))*.8*(1. - smoothstep(2., 5., gMpp))); }
    if(dz < 4.6 && dx > 8.3 && dx < 11.3) c = mix(c, vec3(.5), mix(step(.5, fract(p.y/1.2)), .5, fino));
    if(dx < 4.6 && dz > 8.3 && dz < 11.3) c = mix(c, vec3(.5), mix(step(.5, fract(p.x/1.2)), .5, fino));
    if(!tresD && dz > 2.9 && dz < 4.8 && dx > 13.){   // carros parados (os de perto sao instancias)
      vec2 id = vec2(floor(p.x/6.), floor(p.y/uCel.y)*2. + (zr>0.?1.:0.)); float hc = h21(id);
      if(hc > .55){ vec2 l = vec2(fract(p.x/6.)*6.-3., dz-3.85); float car = step(abs(l.x),2.15)*step(abs(l.y),.86);
        vec3 cc = mix(vec3(.16,.17,.19), vec3(.50,.50,.52), h21(id+3.)); if(hc > .92) cc = vec3(.36,.05,.04);
        float teto = step(abs(l.x+.25),1.05)*step(abs(l.y),.7); c = mix(c, mix(cc, cc*.4, teto), car); }
    }
    return c;
  }
  if(dz < 7.5 || dx < 7.5){ return vec3(.22,.21,.20)*(.8+.4*vn(p*2.6)); }  // calcada
  if(!tresD){
    vec2 qd = vec2(floor(p.x/NX), floor(p.y/CZ2));
    float uso = usoDaQuadra(qd);
    if(uso > 0.){ float ok; vec3 e = quadraEspecial(uso, p.x - qd.x*NX, p.y - qd.y*CZ2, ok); if(ok > .5){ somb = .35; gEsp = 1.; return e; } gLuzP = vec3(0.); }
    vec2 bid = vec2(floor((p.x + .5*NX)/NX), floor((p.y + uCel.y)/CZ2)); float hb = h21(bid*1.37+11.);
    if(hb < .10){ somb = .45; float cp = smoothstep(.42,.6, vn(p/5.+3.)); return mix(vec3(.05,.07,.04), vec3(.02,.05,.025)*(.5+vn(p*1.1)), cp); }  // pracas
    if(hb < .22){ somb = .55; float gx = (fract(p.x/46.)-.5)*46.; float tel = step(abs(gx), 20.)*step(8.5, dz); vec3 r = vec3(.26,.27,.30)*(.8+.2*step(.5, fract(p.x/2.4))); return mix(vec3(.13,.13,.14), r, tel); }  // galpoes
  }
  float lado = zr > 0. ? 1. : 0.;
  float fil = floor((p.y + uCel.y)/CZ2)*2. + lado;
  float LWd = 12.; float lid = floor(p.x/LWd); vec2 id = vec2(lid, fil);
  float hh = h21(id); float fx = (fract(p.x/LWd)-.5)*LWd;
  float recuo = 9. + 2.*h21(id+2.1);
  float prof = min(8.5 + 3.*h21(id+1.3), uCel.y - recuo - .8);
  float larg = LWd*.5 - (.8 + 1.2*h21(id+4.2));
  float dentro = step(abs(fx), larg)*step(recuo, dz)*step(dz, recuo+prof);
  vec3 quintal = mix(vec3(.035,.05,.03), vec3(.085,.07,.055), vn(p*.23));
  float copa = smoothstep(.60,.72, vn(p/4.5+9.));
  quintal = mix(quintal, vec3(.022,.05,.024)*(.6+.8*vn(p*1.3)), copa);
  if(tresD) return quintal*(.8+.4*vn(p*.9));
  quintal = mix(quintal, vec3(.12,.115,.105), step(larg+.5, abs(fx))*step(abs(fx), larg+.75)*.6);
  float agua = (dz - recuo)/prof < .5 ? 1. : .55;
  // telhados de cores diferentes (barro, cinza, fibrocimento, azul desbotado, verde musgo)
  vec3 telha = hh < .45 ? vec3(.30,.17,.12) : (hh < .62 ? vec3(.34,.20,.13) : (hh < .78 ? vec3(.24,.24,.26) : (hh < .90 ? vec3(.30,.28,.26) : vec3(.16,.19,.22))));
  telha *= (.8+.4*vn(p*vec2(.4,6.)));
  somb = dentro > .5 ? .30 : (dz > recuo ? .16 : .8);
  return mix(quintal, telha*agua, dentro);
}

void main(){
  vec2 p = vW.xz;
  vec3 prontaAqui = luzProntaEm(p);   // fora do "if": a leitura do ladrilho com mipmap precisa das derivadas
  vec2 ex = vec2(dFdx(p.x), dFdy(p.x)), ez = vec2(dFdx(p.y), dFdy(p.y));
  float ax = abs(ex.x)+abs(ex.y), az = abs(ez.x)+abs(ez.y);
  float mpp = max(ax, az);
  gMpp = mpp;
  vec2 ij = floor(p/uCel); vec2 cc = (ij+.5)*uCel;
  float m = onda(cc);
  float cid = smoothstep(.35,.75,m);
  // o vao entre os azulejos nunca e preto puro: conforme a onda se aproxima ele ja pega o brilho da cidade (e o que tira os "dentes")
  float alt = 1. - smoothstep(300., 3000., cameraPosition.y);   // de alto o chao e escuro: so as luzes contam (sem lama marrom)
  vec3 cor = mix(vec3(.0015,.0021,.004), vec3(.024,.0135,.007), smoothstep(.0,.3,m)*uCidade*alt);
  if(cid > 0.){
    gEsp = 0.; gLuzP = vec3(0.);
    float somb; vec3 alb = chaoCidade(p, somb);
    float kL = smoothstep(1.5, 5., mpp);   // (era 3 a 12 m por pixel: do alto as ruas viravam uma grade de 5 a 8 px; 2026-11-18)
    // (2026-11-25) de longe o chao pintado tem o tom medio das casas 3D (que de longe tambem viram media, F_LONGE): era
    // mais escuro, e a borda das casas 3D aparecia como um retangulo ("a cidade acaba, meio quadrada"). As quadras
    // especiais (campo, escola, mercado) sao grandes: guardam o desenho e a luz propria.
    float kLc = kL*(1. - gEsp);
    alb = mix(alb, vec3(.115,.098,.086)*(.82 + .36*vn(p/140.)), kLc); somb = mix(somb, .62, kLc);
    vec3 L = luzPostesCom(p, prontaAqui);
    // de longe cada quadra vira um ponto de cor sorteado; mais longe ainda (quadra com menos de ~3 pixels) o sorteio
    // vira trama quadriculada e cintila quando a camera anda: ali a luz passa a ser continua, por bairro
    float kM = smoothstep(2.5, 9., mpp);
    vec3 Lm = vec3(1.,.66,.36)*1.1*mix(aceso(ij, m), acesoLiso(p, m), kM);
    L = mix(L, Lm, kL) + luzCarros(p)*(1.-kL)*step(.99, m) + luzCampo(p)*step(.9, m);
    cor = mix(cor, alb*(uAmb + L*somb + gLuzP*smoothstep(.7, .95, m)*uCidade), cid);
    // de longe: as janelas acesas viram um brilho medio, e as ruas e avenidas viram linhas de luz (assim e uma cidade
    // vista do alto), filtradas pelo pixel: nunca mais finas que ~1,6 px e somem antes de virar trama
    float NXl = 6.*uCel.x; float xa = mod(p.x + .5*NXl, NXl) - .5*NXl;
    float zs = mod(p.y + uCel.y, 2.*uCel.y) - uCel.y;
    float wA = max(5., 1.6*mpp), wR = max(4., 1.6*mpp);
    // cada trecho (entre duas esquinas) tem o seu brilho: uns acesos, outros fracos; sem isso, de longe, as linhas
    // formavam uma grade regular, com cara de malha desenhada por cima
    float trA = .35 + 1.1*h21(vec2(floor((p.x + .5*NXl)/NXl), floor(p.y/(2.*uCel.y))) + 3.3);
    float trR = .30 + 1.2*h21(vec2(floor(p.x/NXl), floor((p.y + uCel.y)/(2.*uCel.y))) + 8.1);
    float linhas = exp(-xa*xa/(wA*wA))*(5./wA)*(1. - smoothstep(30., 70., mpp))*1.1*trA
                 + exp(-zs*zs/(wR*wR))*(4./wR)*(1. - smoothstep(7., 16., mpp))*.45*trR;
    float acesoAqui = acesoLiso(p, m);
    cor += (vec3(1.,.72,.46)*linhas*.15 + vec3(.030,.021,.012))*kL*acesoAqui*cid;
    // o rio (o mesmo de distrito(), em glsl.ts): agua escura com o reflexo das margens esticado na direcao da camera,
    // um brilho de lua e pontes acesas (2026-11-25: "a agua nao parece agua"; antes era so um vao sem luz)
    float rd = rioDist(p);
    float agua = (1. - smoothstep(52., 66., rd))*uDistritos;
    if(agua > 0.){
      vec2 dirR = normalize(vec2(.91, -.42));                         // ao longo do rio
      vec2 aCam = normalize(p - cameraPosition.xz + 1e-3);
      vec2 perp = vec2(-aCam.y, aCam.x);
      float listra = vn(vec2(dot(p, aCam)/38., dot(p, perp)/2.6) + uTempo*vec2(0., .25));   // o reflexo estica para a camera
      float margem = exp(-max(66. - rd, 0.)/14.);                        // perto da margem o reflexo e forte
      vec3 ref = vec3(1.,.70,.42)*margem*(.25 + 1.1*listra*listra)*max(acesoAqui, .35)*.55;
      float lua = .5 + .5*vn(p/60. + uTempo*.05);
      vec3 w = vec3(.006,.010,.018) + vec3(.020,.028,.045)*lua + ref;
      float ponte = 1. - smoothstep(5., 7.5, abs(mod(dot(p, dirR) + 400., 900.) - 450.));
      w = mix(w, vec3(.09,.08,.075) + vec3(1.,.74,.46)*.45*max(acesoAqui, .35), ponte);
      cor = mix(cor, w, agua*cid);
    }
  }
  float t1 = smoothstep(.0,.35,m), t2 = smoothstep(.25,.85,m);
  vec2 q = poste(ij, m);
  vec2 hs = mix(uCel*.47, vec2(.7), t2);
  vec2 d = abs(p-q) - hs;
  float rx = clamp(.5 - d.x/max(ax,1e-4), 0., 1.), rz = clamp(.5 - d.y/max(az,1e-4), 0., 1.);
  rx = mix(rx, 2.*hs.x/uCel.x, smoothstep(.35,.9, ax/(2.*hs.x)));
  rz = mix(rz, 2.*hs.y/uCel.y, smoothstep(.35,.9, az/(2.*hs.y)));
  vec2 uv = vec2((p.x-q.x)/(2.*hs.x)+.5, .5+(p.y-q.y)/(2.*hs.y));   // a textura em camadas nao e virada: v=0 e a linha de cima
  float lay = min(floor(h21(ij+.37)*uNSites), uNSites-1.);   // qual site mora nesta celula
  if(ij.x == 0. && ij.y == 0.) lay = 0.;                      // a da origem e o site 01: o mesmo que abre a pagina em HTML
  vec3 site = textureGrad(uSites, vec3(clamp(uv,0.,1.), lay), vec2(ex.x/(2.*hs.x), ez.x/(2.*hs.y)), vec2(ex.y/(2.*hs.x), ez.y/(2.*hs.y))).rgb;
  site *= .95 + .08*h21(ij+9.1);                  // cada tela com um tico de brilho proprio
  vec3 brilho = mix(vec3(.78,.87,1.), vec3(1.,.70,.40), smoothstep(.45,.9,m));
  float tb = mix(uExpo*.9, .22, smoothstep(.12,.42,m));   // o azulejo esmaece enquanto o vao acende: os dois se igualam e a faixa deixa de ter dentes
  tb = mix(tb, 3.2, smoothstep(.75,1.,t2));
  vec3 tile = mix(site*uExpo, brilho*tb, t1);
  cor = mix(cor, tile, rx*rz*(1.-smoothstep(.93,1.,m)));
  // a faisca derrete: um halo quente em volta do azulejo que encolhe (em vez de borda dura)
  vec2 rr = (p-q)/uCel;
  float derrete = smoothstep(.10,.40,m)*(1.-smoothstep(.65,.97,m))*uCidade*alt;
  cor += vec3(1.,.64,.34)*derrete*(.20 + .12*exp(-dot(rr,rr)*3.));
  gl_FragColor = vec4(nevoa(cor, vW, m), 1. - uSome);
${FIM}
}`;

/** O plano real das luzes (o destino): as luzes da NASA em volta de Sao Paulo, em km convertidos para metros no desenho. */
export const F_REAL = /* glsl */ `
${RUIDO}
varying vec3 vW; varying vec2 vUv;
uniform sampler2D uLuz, uRel; uniform float uNevoaD; uniform vec3 uNevoaQuente;
// Le o mapa sem o quadriculado da interpolacao comum: cada ponto do mapa mede 464 m e, a 7 km de altura, ocupa uns
// 100 pixels; a leitura comum mostrava os quadrados ("da pra ver a textura da terra em quadrado", Guilherme
// 2026-11-18). Esta curva (Inigo Quilez, "improved texture filtering") deixa a passagem entre pontos macia.
float lerMacio(sampler2D t, vec2 uv){
  vec2 res = vec2(textureSize(t, 0)); vec2 st = uv*res + .5; vec2 i = floor(st); vec2 f = fract(st);
  f = f*f*f*(f*(f*6. - 15.) + 10.);
  return texture2D(t, (i + f - .5)/res).r;
}
// Graos de luz do tamanho da tela (o mesmo desenho da Terra, src/regua/planeta.ts): um ponto por quadra de ~3 pixels,
// mais junto onde o mapa e claro. E o que faz a cidade de cima parecer feita de lampadas, nao de mancha.
float graoReal(vec2 w, float c, float dens){
  vec2 g = w/c; vec2 q = floor(g);
  vec2 d = fract(g) - (.5 + (vec2(h21(q), h21(q + 31.7)) - .5)*.7);
  float forca = .2 + 2.*pow(h21(q - 11.9), 4.);
  return step(h21(q*1.7 + 5.3), dens) * forca * exp(-dot(d, d)*26.);
}
void main(){
  float l = lerMacio(uLuz, vUv); l *= l; float rel = lerMacio(uRel, vUv); vec2 p = vW.xz/1000.;
  float veia = vn(p*2.4)*vn(p*7.3+4.); float g = .45 + 1.6*veia;
  vec3 quente = mix(vec3(1.,.52,.20), vec3(1.,.86,.66), smoothstep(.1,.75,l));
  float mpp = max(length(fwidth(vW.xz)), 1.);
  float niv = log2(mpp*3.1); float n0 = floor(niv);
  float dens = clamp(pow(l, .6)*.75, 0., .7);
  float gr = mix(graoReal(vW.xz, exp2(n0), dens), graoReal(vW.xz + 7.7, exp2(n0 + 1.), dens), niv - n0);
  vec3 cor = quente*(pow(l,1.35)*.75*g + gr*(.25 + .9*sqrt(l)));
  cor += vec3(.0030,.0036,.0058) + vec3(.020,.018,.015)*rel*(.6+.8*fbm(p*.05));
  float f = exp(-length(vW-cameraPosition)*uNevoaD);
  gl_FragColor = vec4(mix(uNevoaQuente, cor, f), 1.);
${FIM}
}`;

/** As nuvens: de baixo acesas pela cidade (onde sao finas), frias por cima. De perto sao ruido; de longe, as nuvens reais. */
export const F_NUVEM = /* glsl */ `
${CIDADE}
varying vec3 vW; varying vec2 vUv;
uniform float uNuvLim; uniform float uSemente; uniform float uReal; uniform sampler2D uNuvTex, uLuz;
uniform float uNuvAlfa;
void main(){
  // (2026-11-24, Guilherme: as nuvens com movimento e raios) a camada anda com o vento, uns 40 m/s
  vec2 p = vW.xz + uSemente - vec2(uTempo*40., uTempo*9.);
  // de longe os detalhes finos somem (senao viram chiado): cada oitava sai quando um pixel passa a ser maior que ela
  float dist = length(vW - cameraPosition);
  float k2 = 1. - smoothstep(60000., 250000., dist), k3 = 1. - smoothstep(12000., 50000., dist);
  float d1 = fbm(p/5200. + 11.), d2 = mix(.5, fbm(p/1300. + 3.), k2), d3 = mix(.5, fbm(p/330. + 7.), k3);
  float dens = d1*.72 + d2*.36 + d3*.10;
  // (2026-11-18) vista de cima, a 5-10 km, a camada era um borrao: um detalhe de ~100 m come a borda em fiapos e a
  // passagem nuvem/vao fica mais curta (borda mais definida)
  float k4 = 1. - smoothstep(3000., 14000., dist);
  float d4 = mix(.5, fbm(p/105. + 1.3), k4);
  dens += (d4 - .5)*.16*(1. - smoothstep(uNuvLim + .05, uNuvLim + .30, dens));
  float a = smoothstep(uNuvLim, uNuvLim+.10, dens);
  float fino = 1. - smoothstep(uNuvLim+.04, uNuvLim+.30, dens);
  vec3 cor = vec3(.034,.042,.066)*(.3+1.5*dens) + vec3(1.,.55,.24)*.30*fino*distrito(p) + vec3(.10,.12,.17)*pow(d2,3.)*1.8;
  cor += vec3(.04,.05,.08)*smoothstep(.0,.5,d3-.35);          // crista fria no topo
  cor *= .80 + .45*d4;                                          // o caroco pega luz, o vao entre eles nao
  // raio dentro da camada: de vez em quando uma celula de ~2,6 km acende por dentro, com repique
  vec2 cq = p/2600.; vec2 ci = floor(cq);
  float tr = uTempo*.55 + h21(ci)*37.; float vz = floor(tr); float fr = fract(tr);
  vec2 cc = fract(cq) - .5 - (vec2(h21(ci + vz), h21(ci - vz)) - .5)*.3;
  float pulso = exp(-fr*7.)*(.55 + .45*sin(fr*50.)) + .6*step(.16, fr)*exp(-max(fr - .16, 0.)*13.);
  float raio = step(.92, h21(ci + vz*1.37))*pulso*(1. - smoothstep(0., .42, length(cc)));
  cor += vec3(.50,.60,.95)*raio*(.25 + dens)*1.6*(1. - uReal);
  // as nuvens reais (mapa da NASA) assumem a medida que a camera sobe
  float n = texture2D(uNuvTex, vUv).r; n = n*(.75+.5*fbm(vW.xz/1000.*.09));
  // a mesma corrosao fina das nuvens da Terra (src/regua/planeta.ts): fiapos e buracos em vez de mancha borrada
  float det = fbm(vW.xz/1000.*.32 + 3.);
  float corr = .10 + .40*(1. - smoothstep(.25, .85, n));
  n = clamp((n - corr*det)/max(1. - corr*det, .25), 0., 1.);
  float aR = smoothstep(.22,.62,n);
  float lb = texture2D(uLuz, vUv, 4.5).r; lb *= lb;
  vec3 corR = vec3(.012,.015,.024)*(.5+1.4*n) + vec3(1.,.58,.28)*lb*.45*(1.-.55*aR);
  float al = mix(a*.94, aR*.72, uReal);
  gl_FragColor = vec4(mix(nevoa(cor, vW, 1.), corR, uReal), al*uNuvAlfa);
${FIM}
}`;

export { V_PLANO };
