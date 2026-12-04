// O ceu de verdade, em duas partes que se somam:
//   1. a Via Lactea como luz difusa: mapa da NASA (Deep Star Maps 2020), camada SEM as estrelas brilhantes.
//      A faixa da galaxia (so o pedaco que este trecho mostra) vem em alta resolucao; o resto do ceu, que e
//      quase liso, num mapa pequeno.
//   2. as estrelas brilhantes como pontos, tiradas da camada de estrelas do mesmo mapa, cada uma com brilho e cor
//      (src/regua/estrelas.ts).
// Separar as duas e o que da um ceu fundo e limpo: ponto nitido em qualquer tela, nuvem de luz macia atras.
//
// Direcao de arte: o mapa e medida, nao foto. Aqui ele e revelado como um fotografo revelaria: o piso de
// estrelas fracas desce para o ceu ficar fundo, a cor e contida (prata nas bordas, ouro palido no miolo) e o
// miolo da galaxia entra na faixa alta, para vazar de leve no bloom. O ceu nao e parado: a camera anda pela
// orbita e ele gira devagar contra o horizonte; as estrelas cintilam ao atravessar o ar; satelites passam.

import { CEU } from './regiao';

const FAIXA = ((CEU.faixaGraus * Math.PI) / 180).toFixed(5);
const FAIXA_LON = ((CEU.faixaLonGraus * Math.PI) / 180).toFixed(5);

export const GLSL_CEU = /* glsl */ `
uniform sampler2D tViaLactea;  // a faixa da galaxia (latitude galactica de -30 a +30 graus)
uniform sampler2D tCeuFundo;   // o ceu inteiro, pequeno
uniform mat3 uCeuRot;          // direcao no mundo -> coordenadas galacticas
uniform float uTemFaixa;       // a faixa em alta resolucao ja chegou?
uniform float uLodCeu;         // nivel de detalhe da faixa para esta tela (pixel da tela / ponto do mapa)

const float FAIXA = ${FAIXA};
const float FAIXA_LON = ${FAIXA_LON};

// desfaz a curva de gravacao (scripts/regua/preparar-regua.py): v = (1 - exp(-x * 8)) ^ (1 / 2.4)
vec3 desgravar(vec3 v) { return -log(max(1. - pow(v, vec3(${CEU.gama.toFixed(1)})), 2e-4)) / ${CEU.k.toFixed(1)}; }

vec3 viaLactea(vec3 d) {
  vec3 g = uCeuRot * d;
  float lat = asin(clamp(g.y, -1., 1.));
  float u = atan(g.z, g.x) / (2. * PI) + .5;
  // textureLod: a emenda do mapa (onde u salta de 1 para 0) nao pode virar uma linha
  vec3 c = desgravar(textureLod(tCeuFundo, vec2(u, lat / PI + .5), 0.).rgb);
  float lon = (u - .5) * 2. * PI;   // a partir do centro da galaxia
  float naFaixa = (1. - smoothstep(FAIXA * .74, FAIXA * .97, abs(lat))) * (1. - smoothstep(FAIXA_LON * .88, FAIXA_LON * .99, abs(lon))) * uTemFaixa;
  if (naFaixa > 0.) c = mix(c, desgravar(textureLod(tViaLactea, vec2(lon / (2. * FAIXA_LON) + .5, lat / (2. * FAIXA) + .5), uLodCeu + .6).rgb), naFaixa);
  // revelacao: desce o piso, sobe a cor, e segura o miolo para ele nao estourar em branco chapado
  c = max(c - vec3(.00125, .00116, .00110), 0.) * 4.8;
  float lum = dot(c, vec3(.3, .5, .2));
  c = max(mix(vec3(lum), c, 1.05), 0.);
  // prata fria nas bordas da faixa, ouro palido no miolo: a galaxia tem um longe e um perto
  c *= mix(vec3(.78, .92, 1.16), vec3(1.12, .97, .80), smoothstep(.04, .55, lum));
  return c / (1. + .55 * lum);
}
`;
