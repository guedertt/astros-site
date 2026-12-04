// A Terra a noite, vista de perto e de lado. Camadas reais empilhadas, cada uma na sua altura:
//   chao    Blue Marble (cor do solo) sobre o relevo (NOAA: altura do terreno; o mar e a altura abaixo de zero)
//   luzes   Black Marble 2016, 500 m por ponto, em cima do relevo
//   ar      a luz das cidades espalhada no ar acima delas, em fatias com altura
//   nuvens  foto de um dia de verdade (VIIRS, 2 de julho de 2023), acima de tudo
// Luzes, nuvens e relevo existem em duas escalas: a regiao inteira (America do Sul) e um recorte de perto em
// volta de Sao Paulo, onde o filme comeca.
//
// Profundidade (o Gabriel: "parece so um wallpaper, falta depth"). Nada aqui e textura colada na esfera: cada
// camada e lida no ponto em que o olhar a atravessa, entao, quando a camera anda, serra, luz, ar e nuvem passam
// em velocidades diferentes. A serra esconde e revela as luzes; a nuvem faz sombra e acende por baixo.
//
// A cidade tem anatomia (revisao de design sobre fotos da estacao espacial). O mapa de luzes nao e mais
// desenhado como mancha: ele vira a DENSIDADE de um desenho feito aqui, que o Gabriel liberou ("as luzes nao
// precisam ser realistas geograficamente"):
//   - graos: pontos de 1 a 1,5 pixel, um por quadra de ~3 pixels de tela, mais juntos onde o mapa e claro e
//     rareando na periferia. E o menor ponto de luz que da o tamanho do mundo;
//   - fios: as estradas, correntes de pontos (as linhas finas que o proprio mapa tem, mais uma malha desenhada);
//   - placas: os bairros, tom chapado e baixo, borda dura, buracos pretos dentro;
//   - miolo: so o centro das metropoles e branco e estoura (e so ele vaza no bloom).
// Tres familias de lampada (sodio, ambar antigo puxando para o rosa, branco). Nao e o laranja da marca.
// Nao ha luz em encosta ingreme nem na agua: o relevo e as represas cortam os campos de luz em veias pretas.
//
// Duas luzes. De baixo, quente: as cidades, e so perto delas. De cima, fria: um luar baixo, sobre o mar, do
// lado da galaxia, o mesmo nos dois periodos. Ele bate de lado: a encosta virada para ele e ardosia clara, a
// outra quase preta, e e isso que faz o relevo existir. Entre as cidades o chao e frio, nunca da cor da luz.
// Uma cidade nao desliga como interruptor: ela esfria (branco, ambar, brasa) e cai.

/** Uniformes, constantes e leituras de mapa: o desenho (GLSL_PLANETA) e o pre-calculo (pronto.ts) usam os mesmos. */
export const GLSL_PLANETA_BASE = /* glsl */ `
uniform sampler2D tLuzes;        // brilho das cidades na regiao (gravado como raiz)
uniform sampler2D tNuvens;       // nuvens na regiao
uniform sampler2D tRelevo;       // altura do terreno na regiao (gravada como raiz)
uniform sampler2D tChao;         // cor do chao (rgb) e agua (a)
uniform sampler2D tChaoPerto;    // a cor do chao em volta de Sao Paulo, 500 m por ponto (rgb) e agua (a)
uniform sampler2D tLuzesPerto;   // as luzes em volta de Sao Paulo, 500 m por ponto
uniform sampler2D tNuvensPerto;  // as nuvens em volta de Sao Paulo
uniform sampler2D tRelevoPerto;  // o relevo em volta de Sao Paulo
uniform vec4 uPerto;             // longitude e latitude de origem (rad) e 1 / tamanho do recorte de perto

const vec3 SODIO = vec3(1., .60, .24);     // lampada de vapor de sodio: a maioria
const vec3 ANTIGO = vec3(.92, .40, .22);   // ambar fundo puxando para o rosa: bairros antigos
const vec3 BRANCO = vec3(1., .92, .78);    // branco quente: miolos, portos, industria
const vec3 FRIO = vec3(.78, .90, 1.);      // branco azulado: alguns pontos novos
const vec3 BRASA = vec3(1., .26, .06);     // a lampada esfriando
const vec3 AR_QUENTE = vec3(1., .50, .19); // a luz das cidades espalhada no ar
const vec3 PRATA = vec3(.78, .86, 1.);     // o luar em nuvem e mar: prata, quase sem azul
const vec3 LUA = vec3(1., .80, .54);       // a luz baixa do lado da galaxia: dourada, como toda luz perto do horizonte
const vec3 CEU = vec3(.40, .56, 1.);       // a luz que vem do resto do ceu: azul, e ela que enche as sombras
// Alturas em raios da Terra, exageradas para existirem na tela (da orbita, 2 km de serra somem):
const float NUVEM_BASE = .0010;           // a base das nuvens e o topo das torres (real: ate ~.002).
const float NUVEM_TOPO = .0016;           // Com a luz a 13 graus, uma torre deita uma sombra de 4 vezes a altura.
                                          // (era .0027: as torres viravam montes de merengue; Guilherme, 2026-11-18)
const float ALT_SERRA = .0080;            // altura que o teto do mapa de relevo (6400 m) ganha: 8 vezes o real

float luzDoMapa(vec2 uv, float borrao) { float v = texture(tLuzes, uv, borrao).r; return v * v; }

// A luz de uma regiao inteira (~1 grau), lida numa copia pequena do mapa. Quatro leituras em volta do ponto:
// uma so deixaria ver os quadrados da copia pequena quando a onda usa este valor como limiar.
float luzDaRegiao(vec2 uv) {
  vec2 e = .5 / vec2(textureSize(tLuzes, 5));
  float v = textureLod(tLuzes, uv + e, 5.).r + textureLod(tLuzes, uv - e, 5.).r
    + textureLod(tLuzes, uv + vec2(e.x, -e.y), 5.).r + textureLod(tLuzes, uv + vec2(-e.x, e.y), 5.).r;
  v *= .25;
  return v * v;
}

// 1 dentro do recorte de perto, caindo a 0 na beira (a emenda com o mapa da regiao nao aparece)
float noPerto(vec2 up) { vec2 m = smoothstep(vec2(0.), vec2(.07), up) * (1. - smoothstep(vec2(.93), vec2(1.), up)); return m.x * m.y; }

// Nuvem num ponto dado em longitude e latitude: o recorte de perto onde ele existe, a regiao no resto.
// porPixel = radianos de chao por pixel (escolhe a copia do mapa); borrao = quantas vezes mais macia.
// Leitura com nivel explicito: e usada dentro das buscas (marcha), onde a placa nao sabe escolher sozinha.
float nuvemEm(vec2 ll, float borrao, float porPixel) {
  vec2 uv = uvRegiao(ll);
  vec2 up = (ll - uPerto.xy) * uPerto.zw;
  float nR = log2(max(porPixel * uRegiao.z * float(textureSize(tNuvens, 0).x), 1.)) + borrao;
  float nP = log2(max(porPixel * uPerto.z * 2048., 1.)) + borrao + .8;
  return mix(textureLod(tNuvens, uv, nR).r * naRegiao(uv), textureLod(tNuvensPerto, up, nP).r, noPerto(up));
}

// A nuvem inteira: o mapa do dia mais as fileiras de nuvens miudas (ruas de cumulos alinhadas com o vento)
// que cobrem o mar nas fotos. fileiras = quanto ha delas neste lugar (0 = nenhuma).
float densNuvem(vec2 ll, float borrao, float porPixel, float fileiras) {
  float n = nuvemEm(ll, borrao, porPixel);
  vec2 q = vec2(dot(ll, vec2(.8, .6)) * 760., dot(ll, vec2(-.6, .8)) * 2300.);
  // (valem ate 0,36: cobrem, mas ficam baixas; mais que isso virariam espinhos na busca da altura)
  return max(n, smoothstep(.56, .80, ruido(q)) * fileiras * .36);
}

// A altura do topo de uma nuvem: a rala fica baixa (manta); a densa sobe em torre.
// O topo satura cedo: a torre tem lado ingreme e cabeca chata (um cone seria um espinho).
float topoNuvem(float n) { return NUVEM_BASE + (NUVEM_TOPO - NUVEM_BASE) * smoothstep(.30, .60, n) * (.55 + .45 * smoothstep(.55, .95, n)); }

// Quanta sombra de nuvem cai num ponto a altura h: anda na direcao da luz e ve se alguma nuvem passa do raio.
float sombraDeNuvem(vec2 ll, float h, vec2 paraLuz, float tanLuz, float porPixel, float fileiras) {
  float alcance = min((NUVEM_TOPO - h) / tanLuz, .030);
  float s = 0.;
  for (int j = 0; j < PASSOS_SOMBRA; j++) {
    float d = alcance * (float(j) + .5) / float(PASSOS_SOMBRA);
    float n = densNuvem(ll + paraLuz * d, 1.4, porPixel, fileiras);
    s = max(s, smoothstep(0., .0010, topoNuvem(n) - (h + d * tanLuz)) * smoothstep(.10, .30, n));
  }
  return s;
}

// Altura do terreno num ponto, em raios da Terra (ja exagerada). Leitura um pouco borrada: a serra e forma,
// nao ruido.
float alturaEm(vec2 ll) {
  vec2 uv = uvRegiao(ll);
  vec2 up = (ll - uPerto.xy) * uPerto.zw;
  float v = mix(textureLod(tRelevo, uv, 0.).r * naRegiao(uv), textureLod(tRelevoPerto, up, 1.).r, noPerto(up));
  return v * v * ALT_SERRA;
}

// Uma camada de graos: um ponto por quadra de lado c. densidade = chance de a quadra ter luz.
// Devolve (brilho do ponto neste pixel, sorteio de cor da quadra).
vec2 camadaDeGraos(vec2 ll, float c, float densidade) {
  vec2 g = ll / c;
  vec2 q = floor(g);
  float h1 = hash12(q), h2 = hash12(q + 31.7), h3 = hash12(q * 1.7 + 5.3), h4 = hash12(q - 11.9);
  // (2026-11-18: o desalinhamento era .44 e a grade de quadras aparecia como um tecido quadriculado; .70 a esconde)
  vec2 d = fract(g) - (.5 + (vec2(h1, h2) - .5) * .70);
  float aceso = step(h3, densidade);
  // poucos pontos fortes, muitos fracos: e a lei de qualquer cidade
  float forca = .15 + 2.3 * h4 * h4 * h4 * h4;
  return vec2(aceso * forca * exp(-dot(d, d) * 26.), h4 * .6 + h1 * .4);
}

// Os graos na escala da tela: a quadra tem sempre ~3 pixels, entao o ponto tem sempre 1 a 1,5 pixel, perto ou
// longe, no computador ou no celular. A quadra muda de tamanho em oitavas, com passagem macia entre duas.
vec2 graos(vec2 ll, float porPixel, float densidade) {
  float nivel = log2(max(porPixel, 1e-7) * 3.1 / .0001);
  float n0 = floor(nivel);
  vec2 a = camadaDeGraos(ll, .0001 * exp2(n0), densidade);
  vec2 b = camadaDeGraos(ll + 7.7, .0001 * exp2(n0 + 1.), densidade);
  return mix(a, b, nivel - n0);
}

// Faiscas na agua: cada quadra de ~2 pixels de largura e uma ondinha (de lado ela se espreme, como na agua de verdade); ela devolve a luz para a camera so de vez em
// quando. chance = quanto do reflexo cai aqui (0 a 1). O sorteio muda com o tempo: a superficie se mexe.
float faiscas(vec2 ll, float porPixel, float chance) {
  float nivel = log2(max(porPixel, 1e-7) * 2.0 / .0001);
  float n0 = floor(nivel);
  float soma = 0.;
  for (int k = 0; k < 2; k++) {
    vec2 g = ll / (.0001 * exp2(n0 + float(k))) + float(k) * 5.3;
    vec2 q = floor(g);
    float h = hash12(q);
    float vez = floor(uTempo * (.5 + .9 * h) + h * 31.);   // cada ondinha troca devagar (era 1,6 a 3,8 vezes por segundo)
    float sorte = hash12(q + vez * 7.31);
    vec2 d = fract(g) - (.5 + (vec2(hash12(q + 3.7), h) - .5) * .5);
    float peso = k == 0 ? 1. - (nivel - n0) : nivel - n0;
    soma += peso * step(1. - chance, sorte) * (.3 + 1.1 * sorte * sorte) * exp(-dot(d, d) * 22.);
  }
  return soma;
}

#ifdef PRONTO
// --- O que ja vem calculado (src/regua/pronto.ts, uma vez ao montar; a la igloo.inc: o caro e preparado antes, o
// quadro so le). Dois pares de mapas, a regiao inteira e o recorte de perto, como os mapas de origem:
//   relevo: r,g = para onde o terreno sobe (comprimido), b = crista (comprimida), a = sombra da serra (1 = sem)
//   nuvem:  r = sombra da nuvem no chao, g = sombra da nuvem vizinha no topo dela, b = face virada para a luz,
//           a = altura do topo (0 a 1 entre NUVEM_BASE e NUVEM_TOPO). A nuvem e lida no espaco que anda com o vento.
uniform sampler2D tProntoRelevo, tProntoRelevoPerto, tProntoNuvem, tProntoNuvemPerto;
float descomprime(float v) { float y = clamp(2. * v - 1., -.996, .996); return y / (1. - abs(y)); }
vec4 relevoPronto(vec2 ll) {
  vec2 uv = uvRegiao(ll); vec2 up = (ll - uPerto.xy) * uPerto.zw;
  return mix(mix(vec4(.5, .5, .5, 1.), texture(tProntoRelevo, uv), naRegiao(uv)), texture(tProntoRelevoPerto, up), noPerto(up));
}
// leitura com nivel explicito (usada dentro da busca): borrao = quantas vezes mais macia
vec4 nuvemPronta(vec2 ll, float porPixel, float borrao) {
  vec2 uv = uvRegiao(ll); vec2 up = (ll - uPerto.xy) * uPerto.zw;
  float nR = log2(max(porPixel * uRegiao.z * float(textureSize(tProntoNuvem, 0).x), 1.)) + borrao;
  float nP = log2(max(porPixel * uPerto.z * float(textureSize(tProntoNuvemPerto, 0).x), 1.)) + borrao;
  return mix(mix(vec4(0., 0., .55, 0.), textureLod(tProntoNuvem, uv, nR), naRegiao(uv)), textureLod(tProntoNuvemPerto, up, nP), noPerto(up));
}
float topoPronto(vec2 ll, float porPixel) { return NUVEM_BASE + (NUVEM_TOPO - NUVEM_BASE) * nuvemPronta(ll, porPixel, .8).a; }
#endif
`;

export const GLSL_PLANETA = /* glsl */ `
// Cor de um ponto do planeta ja com o ar na frente. p = ponto na esfera, ao nivel do mar (e a normal de la).
// v = do ponto para a camera. fino = tamanho de um pixel na borda do planeta; pixelNoChao = no ponto.
vec3 planeta(vec3 p, vec3 v, float fino, float pixelNoChao) {
  vec2 llMar = lonLat(p);
  float mu = max(dot(p, v), 0.);

  // eixos do lugar (leste, norte) e quanto 1 raio de deslocamento vale em longitude e latitude
  vec3 leste = normalize(cross(vec3(0., 1., 0.), p));
  vec3 norte = cross(p, leste);
  vec2 porRaio = vec2(1. / max(cos(llMar.y), .25), 1.);
  // para onde o olhar "escorrega" no mapa a cada unidade de altura: e isto que separa as camadas
  vec2 deLado = vec2(dot(v, leste), dot(v, norte)) / max(mu, .14) * porRaio;

  // --- relevo: onde o olhar bate de verdade no terreno (a serra da frente tapa o que esta atras dela)
  vec2 ll = llMar;
#if PASSOS_RELEVO > 0
  // (sem saida antecipada: todo passo roda e a primeira batida e guardada por conta. O compilador de shader
  // do Windows levava 20 segundos para montar a versao com "break"; esta monta em poucos.)
  float passo = ALT_SERRA * .42 / float(PASSOS_RELEVO);   // comeca do alto das serras e desce ate tocar o chao
  float camada = 0.;
  float bateu = 0.;
  for (int i = 0; i < PASSOS_RELEVO; i++) {
    float c = ALT_SERRA * .42 - passo * float(i);
    float h = alturaEm(llMar + deLado * c);
    float agora = step(c, h) * (1. - bateu);
    camada = mix(camada, min(h, c + passo), agora);
    bateu = max(bateu, agora);
  }
  ll = llMar + deLado * camada;
#else
  ll = llMar + deLado * alturaEm(llMar);
#endif
  vec2 uv = uvRegiao(ll);
  vec2 up = (ll - uPerto.xy) * uPerto.zw;
  float dentro = naRegiao(uv);
  float perto = noPerto(up);

  // a forma do terreno: para onde ele sobe (em volta do ponto, com ~4 km de base)
#ifdef PRONTO
  vec4 rp = relevoPronto(ll);                                  // uma leitura no lugar de seis (pronto.ts)
  vec2 sobe = vec2(descomprime(rp.r), descomprime(rp.g));
  float crista = descomprime(rp.b) / 1500.;
#else
  const float BASE = .00065;
  float hAqui = alturaEm(ll);
  float hL = alturaEm(ll + vec2(BASE, 0.) * porRaio), hO = alturaEm(ll - vec2(BASE, 0.) * porRaio);
  float hN = alturaEm(ll + vec2(0., BASE)), hS = alturaEm(ll - vec2(0., BASE));
  vec2 sobe = vec2(hL - hO, hN - hS) / (2. * BASE);
  float crista = hAqui - .25 * (hL + hO + hN + hS);          // > 0 no alto da serra, < 0 no fundo do vale
#endif
  vec3 nTerreno = normalize(p - (leste * sobe.x + norte * sobe.y) * 2.6);
  float ingreme = min(length(sobe) * 1.5, 1.5);

  vec4 chao = mix(texture(tChao, uv), texture(tChaoPerto, up), perto);
  float agua = mix(1., chao.a, max(dentro, perto));
  // rios e represas: no mapa de cor a agua doce e azulada e escura. Aqui ela vira agua de verdade.
  float rio = smoothstep(.012, .05, chao.b - max(chao.r, chao.g) * .92) * (1. - agua);
  // a beira raso: perto da costa o fundo aparece (lido no mapa bem borrado: meio terra, meio mar)
  float beiraMar = textureLod(tChaoPerto, up, 4.5).a * perto + textureLod(tChao, uv, 2.5).a * (1. - perto) * dentro;
  float raso = agua * (1. - smoothstep(.55, .98, beiraMar));
  agua = max(agua, rio);
#ifdef MASCARA
  return vec3(1. - agua) * 8.;   // conferencia: terra branca, mar preto (para medir a luz so sobre a terra)
#endif

  // --- a luz baixa (o luar do lado da galaxia): de onde vem e com que inclinacao bate neste lugar
  float sinLuz = dot(p, uLuzFria);
  float tanLuz = max(sinLuz, .05) / sqrt(max(1. - sinLuz * sinLuz, 1e-4));
  vec2 paraLuz = normalize(vec2(dot(uLuzFria, leste), dot(uLuzFria, norte)) + 1e-5) * porRaio;
  float porPixel = pixelNoChao / max(mu, .14);     // radianos de chao por pixel, neste ponto
  float luz = .36 + .64 * uFrio;                   // e a mesma luz nos dois periodos; com as cidades acesas o olho a ve mais fraca

  // --- nuvens: tem altura. A densa e uma torre; a rala, uma manta baixa. O olhar atravessa a camada de cima
  // para baixo ate bater numa (a torre da frente tapa o que esta atras), e cada uma deita sombra comprida.
  // O vento as leva devagar para leste (o chao fica).
  // (2026-11-24, Guilherme: as nuvens com movimento na tela) 8 vezes o vento de antes: um time-lapse, uns 3 px/s
  // (2026-11-25, de novo: "a nuvem de cima tem que se mexer") 15 vezes o vento original: uns 7 px/s na vista da frase
  vec2 vento = vec2(uTempo * .00045, uTempo * .00009);
  vec2 llV = llMar - vento;
  float fileiras = smoothstep(.44, .62, fbm(llV * 55.)) * (.30 + .70 * agua) * smoothstep(1.3, .45, porPixel * 2300.);
  float nHit = 0.;
  float hHit = NUVEM_BASE;
  vec2 llHit = llV + deLado * NUVEM_BASE;
#if defined(PRONTO) && PASSOS_NUVEM > 0
  // a mesma busca, lendo a altura do topo ja pronta (uma leitura por passo, sem refazer a densidade)
  float dH = (NUVEM_TOPO - NUVEM_BASE) / float(PASSOS_NUVEM);
  float hTopo = NUVEM_TOPO - dH * .5 * hash12(gl_FragCoord.xy);   // embaralha o degrau: vira grao, nao faixa
  float achou = 0.;
  for (int i = 0; i < PASSOS_NUVEM; i++) {
    float hK = hTopo - dH * float(i);
    float agora = step(hK, topoPronto(llV + deLado * hK, porPixel)) * (1. - achou);
    hHit = mix(hHit, hK, agora);
    achou = max(achou, agora);
  }
  float alto = hHit + dH, baixo = hHit;
  for (int k = 0; k < 2; k++) {
    float meioH = .5 * (alto + baixo);
    float dentroDela = step(meioH, topoPronto(llV + deLado * meioH, porPixel)) * achou;
    baixo = mix(baixo, meioH, dentroDela);
    alto = mix(meioH, alto, dentroDela);
  }
  hHit = mix(hHit, baixo, achou);
  llHit = llV + deLado * hHit;
  if (achou > 0.) nHit = densNuvem(llHit, 1.8, porPixel, fileiras);
#elif defined(PRONTO)
  // sem busca (nivel baixo, placa integrada): duas voltas de paralaxe na altura pronta. A nuvem alta desliza mais
  // que a baixa quando a camera anda; e o volume que esse nivel nao tinha (2026-11-18).
  float h1 = topoPronto(llV + deLado * NUVEM_BASE, porPixel);
  float h2 = topoPronto(llV + deLado * h1, porPixel);
  hHit = .5 * (h1 + h2);
  llHit = llV + deLado * hHit;
#elif PASSOS_NUVEM > 0
  float dH = (NUVEM_TOPO - NUVEM_BASE) / float(PASSOS_NUVEM);
  float hTopo = NUVEM_TOPO - dH * .5 * hash12(gl_FragCoord.xy);   // embaralha o degrau: vira grao, nao faixa
  float achou = 0.;
  for (int i = 0; i < PASSOS_NUVEM; i++) {
    float hK = hTopo - dH * float(i);
    float n = densNuvem(llV + deLado * hK, 1.8, porPixel, fileiras);   // lida macia: a cabeca da torre sai redonda
    float agora = step(hK, topoNuvem(n)) * (1. - achou);
    nHit = mix(nHit, n, agora);
    hHit = mix(hHit, hK, agora);
    achou = max(achou, agora);
  }
  // afina a batida entre o degrau achado e o de cima (sem isto o lado da torre sai em escada)
  float alto = hHit + dH, baixo = hHit;
  for (int k = 0; k < 2; k++) {
    float meioH = .5 * (alto + baixo);
    float nM = densNuvem(llV + deLado * meioH, 1.8, porPixel, fileiras);
    float dentroDela = step(meioH, topoNuvem(nM)) * achou;
    baixo = mix(baixo, meioH, dentroDela);
    alto = mix(meioH, alto, dentroDela);
    nHit = mix(nHit, nM, dentroDela);
  }
  hHit = mix(hHit, baixo, achou);
  llHit = llV + deLado * hHit;
#endif
  if (nHit == 0.) nHit = densNuvem(llHit, .5, porPixel, fileiras);   // nada alto no caminho: a manta, vista de cima
  float altRel = (hHit - NUVEM_BASE) / (NUVEM_TOPO - NUVEM_BASE);
  // (2026-11-18, Guilherme: "a qualidade pessima que estao as nuvens".) O mapa de nuvens e borrado (2k para a regiao
  // inteira): de perto virava mancha de tinta ou monte liso. Um ruido fino, em duas escalas, come a nuvem por dentro
  // e na borda: a rala se desfaz em fiapos e buracos, a grossa ganha caroço. Cada escala some quando fica menor que
  // um pixel (senao vira chiado).
  // (o vento ficou 15 vezes mais rapido em 2026-11-24/25; o miolo da nuvem continua mudando no ritmo de antes)
  float dGrosso = fbm(llHit * 1500. + vento * 160.);
  float dFino = mix(.5, ruido(llHit * 6200. - vento * 333.), smoothstep(1.3, .45, porPixel * 6200.));
  float textura = dGrosso * .75 + dFino * .25;
  float corroi = .10 + .40 * (1. - smoothstep(.25, .85, nHit));
  nHit = clamp((nHit - corroi * textura) / max(1. - corroi * textura, .25), 0., 1.);

  // --- luzes: o mapa vira densidade; o desenho e feito aqui
  float lPerto = texture(tLuzesPerto, up).r;
  float l = mix(luzDoMapa(uv, 0.) * dentro, lPerto * lPerto, perto);
  float halo = luzDoMapa(uv, 2.6) * dentro;      // a cidade borrada: onde ela e grande de verdade
  float mancha = luzDaRegiao(uv) * dentro;       // a regiao inteira
  mancha = max(mancha, brilhoEm(p, 2.) * (1. - dentro));
  float peso = smoothstep(.0, .10, mancha);
  float on = aceso(p, peso);
  float onLargo = acesoLargo(p, .30);
  float viva = on * mix(onLargo, 1., .35);

  // onde nao ha lampada: encosta ingreme e agua (represa, rio largo, mar). Sao as veias pretas da cidade.
  float semLuz = (1. - smoothstep(.22, .60, ingreme)) * (1. - agua);
  // fios de estrada: o que no mapa e linha fina (mais claro que a vizinhanca), e uma malha desenhada que
  // liga as cidades do interior
  vec2 eF = vec2(3.2 / 4096.);
  float vizinhos = texture(tLuzesPerto, up + vec2(eF.x, 0.)).r + texture(tLuzesPerto, up - vec2(eF.x, 0.)).r
    + texture(tLuzesPerto, up + vec2(0., eF.y)).r + texture(tLuzesPerto, up - vec2(0., eF.y)).r;
  float fio = max(lPerto - .25 * vizinhos, 0.) * perto;
  fio = fio * fio * 9.;
#ifdef DETALHE_FINO
  float f1 = fbm(ll * 42.), f2 = fbm(ll * 57. + 23.);
  float malha = max(1. - abs(f1 - .5) / (fwidth(f1) * 1.1 + 1e-5), 1. - abs(f2 - .47) / (fwidth(f2) * 1.1 + 1e-5));
  fio += clamp(malha, 0., 1.) * smoothstep(.002, .03, mancha) * .16;
#endif

  // graos: mais juntos onde o mapa e claro, rareando na periferia; em cima dos fios, uma corrente de pontos
  float densidade = clamp(pow(l, .60) * .72 + fio * 1.6, 0., .60) * semLuz;
  vec2 gr = graos(ll, porPixel, densidade);
  // tres familias de lampada: a quadra sorteia a sua; o miolo puxa para o branco
  float sorteio = gr.y + (fbm(ll * 160.) - .5) * .5;
  vec3 familia = sorteio < .62 ? SODIO : (sorteio < .84 ? ANTIGO : mix(BRANCO, FRIO, step(.95, sorteio)));
  float miolo = smoothstep(.80, 1., l) * smoothstep(.62, .92, halo);       // so o coracao das metropoles
  vec3 pontos = mix(familia, BRANCO, miolo) * gr.x * (.42 + .58 * sqrt(l) + 6.5 * miolo);
  // placas: os bairros, tom chapado e baixo, borda dura e irregular, buracos pretos dentro
  float beiraPlaca = l + (fbm(ll * 1300.) - .5) * .16;
  float placa = smoothstep(.20, .235, beiraPlaca) * (1. - smoothstep(.60, .66, fbm(ll * 2900. + 7.))) * semLuz;
  vec3 tomPlaca = mix(ANTIGO, mix(SODIO, BRANCO, .45), step(.5, fbm(ll * 210. + 3.)));
  vec3 placas = tomPlaca * placa * (.022 + .036 * l + .25 * miolo);

  // a cidade esfria antes de cair: branco, ambar, brasa
  vec3 cid = (pontos + placas) * on * sqrt(on) * mix(BRASA, vec3(1.), smoothstep(.10, .85, on));
  float beira = on * (1. - on) * 4.;
#ifdef DETALHE_FINO
  // o ar treme: a cidade cintila de leve, devagar. (2026-11-18, Guilherme: as luzes "parecendo uma arvore de natal
  // com luzes piscando loucamente". Saiu o pisca de 1 vez por segundo na frente da onda; esta e quase parada.)
  float fase1 = hash12(floor(ll * 13751.)) * 6.2832;      // uma fase por quadra de 500 m
  cid *= 1. + .03 * sin(uTempo * .6 + fase1 * 3.);
#endif

  // brilho em dois raios, e so perto de cidade: um halo curto em toda cidade, e um largo e fraco so nas
  // metropoles. Entre as cidades nao ha quente nenhum.
  float haloCurto = luzDoMapa(uv, 1.5) * dentro;
  float grande = smoothstep(.02, .14, mancha);                               // isto e uma metropole?
  vec3 vazada = (vec3(1., .54, .21) * haloCurto * .13 + vec3(1., .44, .15) * mancha * grande * .09) * viva;

  // --- a luz no ar: fatias acima da cidade, cada uma lida onde o olhar a atravessa (o clarao tem altura e
  // desliza sobre as luzes quando a camera anda). So as metropoles tem; a nevoa quente pousa nos vales.
  vec3 noAr = vec3(0.);
  for (int k = 1; k <= FATIAS_AR; k++) {
    float alt = .0016 * float(k * k);                       // 10, 40 e 90 km (exagerado, como o resto)
    vec2 uvK = uvRegiao(llMar + deLado * alt);
    noAr += AR_QUENTE * luzDoMapa(uvK, 2.2 + float(k)) * naRegiao(uvK) * (.11 / float(k));
  }
  noAr *= viva * grande * (1. + clamp(-crista * 9000., 0., 1.5)) / max(mu + .25, .3);

  // --- a Terra em si. Uma luz baixa e forte desenha tudo (a licao das fotos do Gabriel): dourada onde bate,
  // azul onde so chega o resto do ceu. Mas cada coisa responde a ela do seu jeito (fala dele: "parece algo
  // solido feito de argila, ate a agua"): a agua e lisa e devolve a luz em faiscas; a terra e fosca e aspera;
  // a nuvem deixa a luz atravessar.
  vec3 materia = pow(chao.rgb, vec3(2.2));                                    // mata, campo, serra, fundo do mar
  // mata e campo: a mata e mais escura e mais aspera (copa de arvore faz sombra em si mesma); o campo e liso
  float mata = smoothstep(.0, .035, materia.g - materia.r) * (1. - agua);
  materia = mix(vec3(dot(materia, vec3(.3, .5, .2))), materia, .55);   // e noite: a cor existe, mas baixa
  float aspero = 1.;
#ifdef DETALHE_FINO
  // o grao do terreno, em duas escalas (some de longe, onde seria menor que um pixel)
  float grosso = mix(.5, fbm(ll * 3800.), smoothstep(1.4, .5, porPixel * 3800.));
  float fininho = mix(.5, ruido(ll * 21000.), smoothstep(1.2, .4, porPixel * 21000.));
  aspero = mix(.88 + .24 * grosso, .50 + .70 * grosso * (.45 + 1.1 * fininho), mata);
#endif
  float ndl = dot(mix(nTerreno, p, agua), uLuzFria);
  float claro = smoothstep(-.10, .46, ndl);   // a encosta virada para a luz acende; a outra fica no azul
  // a serra que esta do lado da luz faz sombra comprida no vale
#ifdef PRONTO
  float sombraSerra = rp.a;
  // a sombra das nuvens, comprida, no chao e no mar: ja pronta, no espaco das nuvens (anda com elas)
  float sombraNoChao = nuvemPronta(ll - vento, porPixel, 0.).r;
#else
  float sombraSerra = 1. - .85 * smoothstep(0., .00030, alturaEm(ll + paraLuz * .0011) - hAqui - .00025);
  // a sombra das nuvens, comprida, no chao e no mar
  float sombraNoChao = sombraDeNuvem(ll - vento, hAqui, paraLuz, tanLuz, porPixel, fileiras);
#endif
  float direta = claro * (1. - .90 * sombraNoChao);
  // nevoa palida deitada nos vales: fios claros que desenham o terreno
  float nevoa = smoothstep(.000004, .000030, -crista) * (1. - agua);

  vec3 terra = materia * aspero * mix(1., .62, mata) * (LUA * direta * sombraSerra * .36 * clamp(1. + 2600. * crista, .35, 2.0)
    + CEU * (.016 + .030 * clamp(.5 + 1800. * crista, 0., 1.))) + PRATA * nevoa * .006 * (.3 + direta);

  // a agua: escura, lisa e brilhante. Fora do reflexo ela e quase preta; no reflexo, faiscas vivas (cada
  // ondinha acende e apaga), mais juntas no meio do caminho de luz e rareando para os lados. Onde o vento
  // encrespa a agua o caminho abre; onde ela esta lisa, fecha. Na beira raso ela clareia e esverdeia.
  vec2 corre = vec2(uTempo * .00006, uTempo * .00002);                        // o vento empurra as manchas
  float ventoNoMar = fbm((ll + corre) * 120.);
  vec3 meio = normalize(uLuzFria + v);
  vec2 marola = vec2(fbm((ll + corre * .3) * 540.), fbm((ll - corre * .3) * 418. + 9.)) - .5;
  float ndh = max(dot(normalize(p + (leste * marola.x + norte * marola.y) * (.014 + .060 * ventoNoMar)), meio), 0.);
  float fresnel = .03 + .97 * pow(1. - max(dot(v, meio), 0.), 5.);
  float visivel = smoothstep(-.05, .25, sinLuz) * (1. - .94 * sombraNoChao);
  // (2026-11-18, Guilherme: "a agua tem esse tanto de brilho que fica muito esquisito". O caminho de luz era largo
  // e cheio de faiscas fortes. Agora e estreito, um lencol prateado baixo com poucas faiscas.)
  float espelhoDoMar = pow(ndh, 260.);                                               // o espelho, no eixo da luz
  float caminho = pow(ndh, mix(80., 30., ventoNoMar));                        // ate onde as faiscas chegam
  float brilhoDaAgua = (espelhoDoMar * .9 + faiscas(ll, pixelNoChao, clamp(caminho * .5, 0., .30)) * (.25 + .9 * caminho)
    + caminho * .05) * fresnel * visivel;
  float rasante = pow(1. - mu, 5.);
  vec3 fundoDoMar = mix(vec3(.004, .014, .050), materia * 1.2, .30);
  fundoDoMar = mix(fundoDoMar, vec3(.012, .070, .062), raso * .85);          // a beira raso: verde-agua
  vec3 mar = fundoDoMar * (CEU * .075 + LUA * direta * (.020 + .10 * raso))
    + mix(LUA, vec3(1., .60, .34), rasante) * brilhoDaAgua * .75 + CEU * rasante * .006;
  // (2026-11-25, Guilherme: "a agua nao parece agua") fora do caminho de luz a agua era preta como a terra. Agora ela
  // devolve o ceu num lencol largo e fraco, onde as marolas pegam o luar, e, na beira das cidades, a luz delas treme
  // na agua: e o que diz "agua" de noite, vista de cima.
  float lencol = pow(ndh, 10.) * (.6 + .8 * ventoNoMar);
  float tremor = .55 + .9 * fbm((ll + corre) * 2600.);
  float naBeira = textureLod(tLuzes, uv, 4.5).r;
  mar += PRATA * lencol * .12 * visivel + CEU * .010 * (1.1 + .8 * marola.x)
    + AR_QUENTE * naBeira * naBeira * tremor * .9 * (.4 + .6 * raso);

  vec3 base = mix(terra, mar, agua) * luz;

  // perto da cidade o chao recebe a luz dela, e o relevo a desenha: a luz vem de onde ha mais cidade, a
  // encosta virada para la pega um pouco de ambar, a de tras fica no escuro
  vec2 eG = vec2(.006, .006 * uRegiao.w / uRegiao.z);
  vec2 deOnde = vec2(textureLod(tLuzes, uv + vec2(eG.x, 0.), 4.).r - textureLod(tLuzes, uv - vec2(eG.x, 0.), 4.).r,
                     textureLod(tLuzes, uv + vec2(0., eG.y), 4.).r - textureLod(tLuzes, uv - vec2(0., eG.y), 4.).r);
  deOnde /= length(deOnde) + .02;
  float encosta = clamp(1. - 3.2 * dot(sobe, deOnde), .10, 2.6);
  base += (.25 + materia * 2.4) * vazada * (1. - .8 * agua) * .55 * encosta;

  // --- a nuvem: dourada do lado da luz, azul do outro; mais clara quanto mais alta (a torre pega a luz
  // primeiro); a vizinha do lado da luz faz sombra nela. Por baixo, a cidade: a nevoa fina acende por dentro;
  // a nuvem grossa entre a camera e a cidade fica escura, com a borda quente.
  // Nuvem nao e monte de argila: e nevoa. A borda se desfaz em fiapos (o grao fino come a beira), a parte
  // fina deixa ver o que esta embaixo e deixa a luz atravessar, e, olhando contra a luz, a beira acende.
  float fiapo = 1.;
#ifdef DETALHE_FINO
  fiapo = mix(.35, 1.25, fbm(llHit * 2600. + vento * 267.)) ;
#endif
  float grossa = smoothstep(.06, .78, nHit * mix(fiapo, 1., smoothstep(.30, .70, nHit)));   // quanto ela tapa
  float nuv = grossa * (1. - .30 * peso);
  float sombraNaNuvem = 0.;
  float faceDaLuz = 1.;
#ifdef PRONTO
  // a sombra da vizinha mais alta e a face virada para a luz: prontas, em todos os niveis (antes so no alto e medio)
  vec4 np = nuvemPronta(llHit, porPixel, 0.);
  sombraNaNuvem = np.g;
  faceDaLuz = np.b + .45;
#elif defined(RELEVO_NUVEM)
  sombraNaNuvem = sombraDeNuvem(llHit, hHit + .0004, paraLuz, tanLuz, porPixel, fileiras);
  faceDaLuz = clamp(.85 + (nHit - densNuvem(llHit + paraLuz * .0016, 1.6, porPixel, fileiras)) * 1.5, .45, 1.45);
#endif
  float fina = 1. - smoothstep(.20, .70, nHit);                              // 1 na beira e na nevoa rala
#if PASSOS_NUVEM == 0 && !defined(PRONTO)
  // sem a busca da altura (nivel baixo, placa integrada) a nuvem nao tem topo: a grossa faz as vezes de alta, para a
  // luz da lua nao bater igual em tudo (era o que deixava a nuvem chapada, uma mancha de tinta)
  altRel = smoothstep(.30, .95, nHit) * .7;
#endif
  float caroco = mix(.70, 1.30, textura);                                     // o caroço pega luz; o vale entre eles, nao
  // a luz atravessa: a parte fina quase nao tem sombra propria, e contra a luz ela brilha (a beira acesa)
  float contraLuz = pow(max(dot(-v, uLuzFria), 0.), 3.);
  float atravessa = fina * (.55 + 2.2 * contraLuz);
  vec3 nuvem = (LUA * smoothstep(-.08, .30, sinLuz) * ((1. - .88 * sombraNaNuvem * (1. - .7 * fina)) * faceDaLuz * caroco * (.45 + .60 * altRel) * (.30 + .40 * nHit) + atravessa * .55) * .30
    + CEU * (.018 + .022 * altRel) * (.5 + .5 * nHit)) * luz;
  vec3 porBaixo = (vec3(1., .54, .21) * halo * 1.4 + noAr * 1.6) * viva;
  nuvem += porBaixo * (1. - smoothstep(.25, .75, nHit)) * .55 + porBaixo * nuv * (1. - nuv) * .9;
  // raios: dentro das nuvens grossas, de vez em quando, a nuvem acende por dentro (uma tempestade la embaixo).
  // (2026-11-18, Guilherme: os trovoes estavam quadrados e estranhos. O clarao era cortado na borda da celula
  // onde morava; agora ele nunca chega a ela, e a luz segue a textura da nuvem.)
  // (2026-11-24, Guilherme: as nuvens com raios. Em todos os niveis (antes so alto e medio, e a placa integrada
  // cai no baixo: la nao havia raio nenhum), mais vezes, mais fortes e com repique, como um raio de verdade.)
  vec2 quadra = llHit * 55.;
  vec2 cel = floor(quadra);
  float tRaio = uTempo * .42 + hash12(cel) * 53.;
  float vez = floor(tRaio);
  vec2 centro = fract(quadra) - .5 - (vec2(hash12(cel + vez), hash12(cel - vez)) - .5) * .30;
  float forma = 1. - smoothstep(0., .36, length(centro));
  float fr = fract(tRaio);
  float pulsos = exp(-fr * 7.) * (.55 + .45 * sin(fr * 46.)) + .6 * step(.18, fr) * exp(-max(fr - .18, 0.) * 14.);
  float raio = step(.955, hash12(cel + vez * 3.17)) * pulsos;
  nuvem += vec3(.52, .62, 1.) * raio * forma * sqrt(forma) * smoothstep(.45, .85, nHit) * (.35 + textura) * 1.5;
  vec3 cor = mix(base, nuvem, nuv);
  cor += cid * (1. - .96 * nuv) + (vazada * .4 + noAr) * (1. - .8 * nuv);

  // --- o ar entre o ponto e a camera. O longe e mais apagado e mais azul que o perto: cada camada (chao,
  // nuvem, horizonte) fica num plano diferente, em vez de tudo colado no mesmo.
  float longe = 1. - exp(-max(pixelNoChao / uPx - .10, 0.) * 3.0);
  cor = mix(cor, CEU * (.010 + .020 * uFrio), longe * .62);
  cor *= transmiteChao(mu);
  float b = sqrt(max(1. - mu * mu, 0.));
  cor += arNoChao(mu, p, -v) + luminescencia(b, 1., fino);
  return cor;
}
`;
