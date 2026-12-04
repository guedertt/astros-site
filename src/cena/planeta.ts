// Planos 4 a 6: a Terra a noite vista da orbita, com as luzes reais (NASA Black Marble 2016).
// O planeta e desenhado por conta (raio contra esfera), nao por malha: a borda sai lisa em qualquer tela
// e o ar pode ser calculado do mesmo jeito dentro e fora do disco.
//
// O ar a noite: quase nada de azul (nao ha sol), e a luminescencia do ceu noturno, que nas fotos da
// Estacao Espacial e um fio verde-dourado fino a ~95 km de altura, solto da borda do planeta.

export const GLSL_PLANETA = /* glsl */ `
uniform sampler2D tLuzes;   // brilho das cidades, planeta inteiro
uniform sampler2D tBase;    // continentes e oceano a noite
uniform vec4 uSP;           // uv do planeta -> uv do recorte de Sao Paulo (origem, 1/tamanho)
uniform float uApaga;       // 0 = tudo aceso; 1 = tudo apagado
uniform vec3 uOnda;         // para onde a onda corre
uniform float uSenDisco;

const float ALT_BRILHO = .013;                 // ~85 km: a camada de luminescencia
const vec3 COR_BRILHO = vec3(.42, .78, .40);   // verde-dourado do oxigenio
const vec3 COR_AR = vec3(.16, .30, .70);

vec2 uvDaTerra(vec3 p) {
  return vec2(atan(-p.z, p.x) / (2. * PI) + .5, 1. - acos(clamp(p.y, -1., 1.)) / PI);
}

// 1 = a cidade neste ponto ainda esta acesa. A frente da onda e irregular: cada regiao cai na sua hora.
float aceso(vec3 p) {
  float x = dot(p, uOnda) / uSenDisco;
  float torta = (ruido(p.xy * 9. + p.z * 5.) - .5) * .28;
  float frente = mix(-1.38, 1.16, uApaga);
  return smoothstep(frente, frente + .22, x + torta);
}

// Luminescencia: caminho do olhar por dentro de uma casca fina. b = distancia do raio ao centro do planeta.
// foraDoDisco: o raio passa direto (atravessa a casca duas vezes); dentro do disco, uma vez so.
float luminescencia(float b, bool foraDoDisco, float fino) {
  float rg = 1. + ALT_BRILHO;
  float s = max(.0016, fino);
  float x = 1. - (b * b) / (rg * rg);
  float dentro = 1. / sqrt(max(x, 0.) + 2. * s);
  float acima = exp(-max(b - rg, 0.) / s);
  return (foraDoDisco ? 2. : 1.) * dentro * acima;
}

// Cor de um ponto do planeta. p = ponto na esfera (tambem a normal). v = direcao do ponto para a camera.
vec3 planeta(vec3 p, vec3 v, float fino) {
  vec2 uv = uvDaTerra(p);
  vec2 gx = dFdx(uv), gy = dFdy(uv);
  gx.x -= floor(gx.x + .5); gy.x -= floor(gy.x + .5);        // a emenda do mapa nao pode virar borrao
  float mu = max(dot(p, v), 0.);

  float l = textureGrad(tLuzes, uv, gx, gy).r;
  vec2 ps = (uv - uSP.xy) * uSP.zw;
  if (ps.x > 0. && ps.x < 1. && ps.y > 0. && ps.y < 1.) {      // perto de Sao Paulo ha um mapa 10x mais fino
    vec2 beira = smoothstep(vec2(0.), vec2(.12), ps) * (1. - smoothstep(vec2(.88), vec2(1.), ps));
    // nunca mais nitido que 1,6 pixel do mapa: de perto ele mostraria os proprios quadrados de 500 m
    vec2 px = gx * uSP.zw, py = gy * uSP.zw;
    float piso = 1.6 / 4096.;
    if (length(px) < piso) px = vec2(piso, 0.);
    if (length(py) < piso) py = vec2(0., piso);
    l = mix(l, textureGrad(tSP, ps, px, py).r, beira.x * beira.y);
  }
  float on = aceso(p);
  // a cidade pisca antes de cair
  float beiraDaOnda = on * (1. - on) * 4.;
  float pisca = 1. - beiraDaOnda * (.5 + .5 * sin(uTempo * 13. + uv.x * 900. + uv.y * 500.)) * .7;

  // o ar entre a cidade e a camera: perto da borda o olhar atravessa muito mais ar
  float ar = 1. / (mu + .14);
  vec3 some = exp(-vec3(.05, .075, .13) * (ar - .88));

  vec3 cid = corCidade(l) * on * pisca * some;
  float halo = textureLod(tLuzes, uv, 4.5).r;
  float mancha = textureLod(tLuzes, uv, 6.5).r;
  cid += SODIO * halo * on * .22 * some;                        // a luz que vaza em volta da cidade

  vec3 base = texture(tBase, uv).rgb * (.25 + .75 * mu) * .5;

  vec3 nevoa = COR_AR * .002 * ar + SODIO * vec3(1., .85, .7) * mancha * on * ar * .05;
  float b = sqrt(max(1. - mu * mu, 0.));
  vec3 brilho = COR_BRILHO * luminescencia(b, false, fino) * .0030;
  return base + cid + nevoa + brilho;
}
`;
