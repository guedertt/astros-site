// Trechos de shader usados por mais de um plano: constantes de cor, ruido e a cor da luz das cidades.
// A cor da cidade vista de longe mora aqui porque a cidade (cidade.ts) e o planeta (planeta.ts) precisam
// devolver exatamente a mesma cor no momento em que um vira o outro.

import { VAO } from './camera';

export const GLSL_COMUM = /* glsl */ `
#define PI 3.14159265359
#define VAO ${VAO.toFixed(4)}
// vazio #05070D em luz linear
const vec3 VAZIO = vec3(.0015, .0021, .0040);
// luz de vapor de sodio (poste antigo) e de LED branco-quente (avenida). Nao e o laranja da marca.
const vec3 SODIO = vec3(1., .66, .30);
const vec3 LED = vec3(1., .90, .74);
const float RAIO_POSTE = .085;
const float SIG_POSTE = .075;
const float BRILHO_POSTE = 2.4;
uniform float uExpo;   // exposicao das luzes de cidade: sobe conforme a camera recua (como abrir o diafragma)

float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float ruido(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash12(i), hash12(i + vec2(1., 0.)), f.x), mix(hash12(i + vec2(0., 1.)), hash12(i + vec2(1., 1.)), f.x), f.y);
}
float fbm2(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * ruido(p); p = p * 2.03 + 17.3; a *= .5; } return s; }

// Brilho do mapa de luzes (0..1) -> cor da cidade vista da orbita. Passa de 1 no miolo das metropoles (o bloom pega).
vec3 corCidade(float l) {
  float e = pow(l, 1.7);
  return (SODIO * e * 1.5 + LED * pow(l, 4.) * 2.2) * uExpo;
}
`;
