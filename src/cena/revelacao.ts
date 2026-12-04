// A "revelacao" do filme: o ultimo passo antes da tela. Curva de filme, vinheta leve, grao.
// uNoite = 0 na parede de sites: as cores saem exatas, iguais as do site em HTML que esta por cima (o
// visitante nao pode ver a troca). uNoite = 1 do poste em diante: curva de cinema (ACES, a mesma dos
// esbocos 01 a 07) e grao, para o escuro ter textura e os degrades nao fazerem faixas.

export const REVELACAO = {
  name: 'Revelacao',
  uniforms: {
    tDiffuse: { value: null },
    uNoite: { value: 0 },
    uTempo: { value: 0 },
    uExposicao: { value: 1 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uNoite, uTempo, uExposicao;
    varying vec2 vUv;

    // curva ACES do three.js (ACESFilmicToneMapping)
    vec3 RRTAndODTFit(vec3 v) { vec3 a = v * (v + .0245786) - .000090537; vec3 b = v * (.983729 * v + .4329510) + .238081; return a / b; }
    vec3 aces(vec3 c) {
      const mat3 ENT = mat3(vec3(.59719, .07600, .02840), vec3(.35458, .90834, .13383), vec3(.04823, .01566, .83777));
      const mat3 SAI = mat3(vec3(1.60475, -.10208, -.00327), vec3(-.53108, 1.10813, -.07276), vec3(-.07367, -.00605, 1.07602));
      c *= uExposicao / .6;
      return clamp(SAI * RRTAndODTFit(ENT * c), 0., 1.);
    }
    vec3 paraTela(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
    float hash(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }

    void main() {
      vec3 c = max(texture2D(tDiffuse, vUv).rgb, 0.);
      vec3 exata = min(c, 1.);
      vec2 p = vUv - .5;
      // nada no filme e mais escuro que o "vazio" do contrato (#05070D): preto puro nao entra
      vec3 cinema = max(aces(c * (1. - .28 * smoothstep(.35, .95, length(p) * 1.25))), vec3(.0015, .0021, .0040));
      c = paraTela(mix(exata, cinema, uNoite));
      float g = hash(gl_FragCoord.xy + fract(uTempo) * 61.) - .5;
      c += g * (1. / 255. + uNoite * .016 * (1. - .7 * dot(c, vec3(.3, .5, .2))));
      gl_FragColor = vec4(c, 1.);
    }`,
};
