// Trechos de shader usados por mais de um modulo: constantes, ruido, e a conversao ponto -> mapa.
// Tudo em luz linear. A unidade de brilho: 1,0 = o branco da tela antes da curva de filme; o que passa
// disso e a "faixa alta", que a curva comprime e o brilho que vaza (bloom) espalha.

export const GLSL_COMUM = /* glsl */ `
#define PI 3.14159265359
uniform float uTempo;   // segundos; parado quando o endereco congela o estado

// "hash without sine", Dave Hoskins (MIT)
float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float ruido(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash12(i), hash12(i + vec2(1., 0.)), f.x), mix(hash12(i + vec2(0., 1.)), hash12(i + vec2(1., 1.)), f.x), f.y);
}
float fbm(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * ruido(p); p = p * 2.03 + 17.3; a *= .5; } return s; }

// --- do ponto na esfera (raio 1) para os mapas
uniform vec4 uRegiao;   // longitude e latitude de origem (rad) e 1 / tamanho da regiao em alta resolucao
vec2 lonLat(vec3 p) { return vec2(atan(-p.z, p.x), asin(clamp(p.y, -1., 1.))); }
vec2 uvRegiao(vec2 ll) { return (ll - uRegiao.xy) * uRegiao.zw; }
vec2 uvGlobo(vec2 ll) { return vec2(ll.x / (2. * PI) + .5, ll.y / PI + .5); }
// 1 dentro da regiao, caindo a 0 na beira (o que esta fora usa o mapa pequeno do planeta inteiro)
float naRegiao(vec2 uv) { vec2 m = smoothstep(vec2(0.), vec2(.03), uv) * (1. - smoothstep(vec2(.97), vec2(1.), uv)); return m.x * m.y; }
`;

/** Um triangulo que cobre a tela inteira; vNdc vai de -1 a 1 (x para a direita, y para cima). */
export const VERTICE_DE_TELA = /* glsl */ `
out vec2 vNdc;
out vec2 vUv;
void main() { vNdc = position.xy; vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }
`;

/**
 * O véu de nuvem da subida (precisa de GLSL_COMUM antes: fbm). Mora aqui porque dois desenhos usam a MESMA conta: a
 * régua (revelacao.ts, no fim de tudo) e o filme pré-renderizado da abertura (src/abertura/filme.ts, por cima do
 * vídeo). Com o mesmo uVeu, os dois mostram a mesma nuvem no mesmo pixel, e a troca do filme para a Terra acontece
 * dentro dela sem corte (2026-12-02, Guilherme: "quando ele passa pelas nuvens [...] parece que tem meio que um corte").
 * `c` e a saída estão na luz linear da tela (depois da curva de filme, antes do sRGB).
 */
export const GLSL_VEU = /* glsl */ `
uniform vec4 uVeu;   // x: o voo (s) em que a camera sai da camada (0 = sem nuvem), y: o voo (s), z: raio (0 a 1),
                     // w: luz da cidade por baixo (0 a 1)

// A travessia das nuvens na subida (2026-11-25, Guilherme: "ele tem que ir subindo passando pelas nuvens, nao elas
// se desfazendo"). A camera sobe olhando para baixo: cada lencol de nuvem que ela atravessa fica para tras e se
// afasta la embaixo, encolhendo para o ponto logo abaixo do meio do quadro (o nadir). Um lencol novo nasce a cada
// pouco enquanto a camera esta dentro da camada; quando ela sai por cima, nao nasce mais nenhum, e os ultimos vao
// embora encolhendo: o planeta aparece pelas bordas, ja subindo junto. Nada some no lugar.
// (2026-12-02) O voo negativo e a chegada por baixo, ainda no filme da cidade: a nevoa engrossa aos poucos desde
// VEU_NEVOA0 e os lencois nascem desde VEU_NASCE0, os primeiros ralos (fiapos soltos abaixo da base da camada) e os
// seguintes cada vez mais cheios. Na regua (voo >= 0) a conta e a mesma; so os lencois que nasceram antes de entrar
// passaram a contar la tambem (antes eram cortados em -0,6 s), para nada mudar de um desenho para o outro.
const float VEU_NEVOA0 = -2.8;
const float VEU_NASCE0 = -2.7;
vec3 veuDeNuvem(vec3 c, vec2 uv) {
  if (uVeu.x <= 0. || uVeu.y <= VEU_NEVOA0) return c;
  float asp = abs(dFdy(uv.y) / dFdx(uv.x));
  vec2 q = (uv - vec2(.5, .39)) * vec2(asp, 1.);
  const float RITMO = .45;                       // lencois por segundo (cada um vive 1/RITMO s)
  float passa = 1.;                              // quanto do fundo ainda passa (produto de 1 - a)
  vec3 soma = vec3(0.);
  float pesos = 0.;
  vec3 tom = mix(vec3(.050, .058, .080), vec3(.170, .135, .130), uVeu.w);
  for (int k = 0; k < 5; k++) {
    float fase = fract(uVeu.y * RITMO + float(k) / 5.);     // 0 = acabou de ficar para tras (enorme), 1 = longe
    float nasceu = uVeu.y - fase / RITMO;
    if (nasceu > uVeu.x || nasceu < VEU_NASCE0) continue;    // nada nasce depois de sair (nem antes de chegar)
    float esc = exp2(mix(-1.6, 2.8, fase));
    vec2 p = q * esc + vec2(float(k) * .26, float(k) * -.19);
    // perto do topo da camada os lencois sao mais ralos: a abertura so cresce (sem abrir e fechar de novo)
    float topo = smoothstep(uVeu.x - 1.3, uVeu.x, nasceu);
    // e abaixo da base tambem: os que nasceram na chegada sao fiapos
    float base = 1. - smoothstep(VEU_NASCE0, -.3, nasceu);
    float borda = length(p) / 1.5 + (fbm(p * 1.2 + float(k) * 9.1) - .5) * (.7 + .5 * base);
    float lencol = 1. - smoothstep(.55, 1.05, borda);
    float dens = smoothstep(.28 + .20 * topo + .07 * base, .70 + .10 * topo + .04 * base, fbm(p * 2.4 + vec2(float(k) * 7.31, float(k) * 3.17)));
    float a = lencol * mix(.55, .97, dens) * mix(1., .55, topo) * mix(1., .66, base) * smoothstep(0., .12, fase) * (1. - smoothstep(.55, 1., fase));
    vec3 cor = tom * (.62 + .76 * dens) * mix(1., .78, fase);   // o que esta mais longe fica um pouco mais escuro
    vec2 dr = p - vec2(.35, .15);
    cor += vec3(.62, .70, .95) * uVeu.z * (.35 + .90 * dens) * (.55 + .45 * exp(-dot(dr, dr) * 2.));
    soma += cor * a;
    pesos += a;
    passa *= 1. - a;
  }
  // dentro da camada, antes de sair por cima, a nevoa enche o quadro todo; na chegada ela engrossa devagar e por
  // ultimo (primeiro passam os fiapos; a nevoa uniforme so fecha perto da base da camada)
  float chega = pow(smoothstep(VEU_NEVOA0, -.15, uVeu.y), 2.2);
  float dentro = chega * (1. - smoothstep(uVeu.x - 1.1, uVeu.x - .2, uVeu.y));
  vec3 nevoa = tom * .95;
  vec3 nuvem = pesos > 1e-4 ? soma / pesos : nevoa;
  float cobre = 1. - passa * (1. - dentro);
  return mix(c, mix(nevoa, nuvem, min(pesos, 1.)), cobre);
}
`;
