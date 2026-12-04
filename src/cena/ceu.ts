// Planos 5 e 6: o ceu. Em cima do planeta, primeiro lavado pelo clarao das cidades, depois limpo.
// O ceu limpo e o ceu de verdade: o mapa da Via Lactea da NASA (Deep Star Maps 2020), em coordenadas
// galacticas, girado para o centro da galaxia nascer atras do horizonte.
//
// O clarao e luz, nao filtro: nasce na borda do planeta, e mais forte em cima das regioes com cidade acesa,
// e some junto com elas. As estrelas nao sao "cobertas": elas perdem para o brilho do ceu, das fracas para
// as fortes, e voltam na ordem contraria.

export const GLSL_CEU = /* glsl */ `
uniform sampler2D tCeu;
uniform mat3 uCeuRot;     // direcao no mundo -> coordenadas galacticas
uniform float uCeuGanho;
uniform float uClarao;    // 0..1: o clarao existe (entra quando o planeta aparece)
uniform float uVeuEscala; // no celular a Terra e pequena na tela: o veu alcanca mais longe para lavar o ceu inteiro

vec3 viaLactea(vec3 d) {
  vec3 g = uCeuRot * d;
  vec2 uv = vec2(atan(g.z, g.x) / (2. * PI) + .5, 1. - acos(clamp(g.y, -1., 1.)) / PI);
  vec3 c = textureLod(tCeu, uv, 0.).rgb;
  // o fundo do mapa nao e preto (estrelas fracas demais para separar): desce o preto e abre o contraste
  c = max(c - vec3(.0165, .0158, .0168), 0.) * 2.0 * uCeuGanho;
  return c / (1. + .5 * dot(c, vec3(.3333)));        // o miolo da galaxia nao pode estourar em branco
}

// Clarao das cidades no ceu. a = altura do raio acima da borda do planeta (em raios).
// limbo = ponto do horizonte embaixo do raio; nadir = ponto embaixo da camera.
vec3 clarao(float a, vec3 limbo, vec3 nadir, out float forca) {
  // embaixo desta parte do ceu a onda ja passou? (ligado) e quanta cidade acesa ha ali (cid)
  float cid = 0., ligado = 0.;
  for (int i = 0; i < 4; i++) {
    float k = .06 + .17 * float(i);
    vec3 p = normalize(mix(limbo, nadir, k));
    float on = aceso(p);
    ligado += on * .25;
    cid += textureLod(tLuzes, uvDaTerra(p), 7.).r * on;
  }
  float geral = 1. - uApaga;
  // o ceu limpa por cima de onde as cidades ja apagaram: a luz de baixo apaga, a de cima acende
  forca = uClarao * (.16 * geral + .62 * ligado * (.35 + .65 * geral) + 2.2 * cid);
  // tres camadas: o fio claro colado na borda, o halo, e o veu largo que lava o ceu inteiro
  a *= uVeuEscala;
  vec3 fio = vec3(1., .74, .50) * exp(-a / .011) * .34;
  vec3 halo = vec3(.74, .50, .38) * exp(-a / .075) * .34;
  vec3 veu = vec3(.46, .385, .375) * exp(-a / .65) * .31;
  return forca * (fio + halo + veu);
}
`;
