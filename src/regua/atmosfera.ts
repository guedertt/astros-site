// O ar. E ele que faz a Terra parecer um planeta e nao um disco: na borda, uma camada com espessura que
// brilha, tem gradacao e cor, pega a luz das cidades de um lado e a do ceu do outro, e vaza (fala do Gabriel:
// "a luz atmosferica tem um glow, e ta faltando toda essa parte, tendo so uma linha estranha").
//
// O que se ve na borda, de baixo para cima:
//   1. o ar denso, colado no chao: quase branco-azulado, a parte que mais brilha (e que vaza no bloom);
//   2. o ar ralo: um halo azul largo, que da a gradacao ate o escuro do espaco;
//   3. a luminescencia: uma faixa palida e macia mais acima, detalhe dentro do brilho (nao um contorno);
//   4. onde ainda ha cidade acesa, o clarao quente: fio, halo e veu.
// A mesma camada existe NA FRENTE do chao distante: o longe se dissolve na cor do ar (perspectiva do ar), e a
// faixa de brilho continua para baixo da linha do horizonte. E isso que da espessura.
//
// Nada aqui e marcha de raio: cada camada e uma casca cuja densidade cai com a altura (escala H), e a
// quantidade de ar no caminho do olhar ("coluna") tem formula fechada. A luz que a casca recebe e lida em
// poucos pontos ao longo do caminho. O resultado nao tem faixas nem ruido e custa quase nada.
// Beleza antes de realismo: as alturas sao varias vezes as reais para o ar ter corpo na tela.

export const GLSL_ATMOSFERA = /* glsl */ `
uniform sampler2D tBrilho;   // luzes do planeta inteiro, borradas (o que o ar enxerga de longe)
uniform vec3 uLuzFria;       // direcao ate a luz fria do ceu
uniform float uFrio;         // 0..1: quanto a luz fria ja manda (existe desde o comeco)

const float H_DENSO = .0075;                 // escala do ar denso (real: .0013)
const float H_RALO = .0170;                  // a parte rala, que da o degrade macio por fora
const vec3 COR_DENSO = vec3(.40, .68, 1.);   // o ar denso: o azul vivo da linha que as fotos mostram na borda
const vec3 COR_RALO = vec3(.22, .47, 1.);    // o ar ralo so espalha o azul
const vec3 COR_FRIA = vec3(.60, .77, 1.);    // a luz do ceu: branco azulado
const vec3 EXTINCAO = vec3(.022, .040, .080); // quanto cada cor perde por "ar de zenite" atravessado

// Quantidade de ar num olhar que passa por fora do planeta, a distancia b do centro (vai e volta pela casca).
float colunaCeu(float b, float H) { return sqrt(2. * PI * b * H) * exp(-max(b - 1., 0.) / H); }
// Idem para um olhar que termina no chao; mu = cosseno entre o olhar e a vertical do lugar.
// Na borda (mu = 0) vale metade de colunaCeu(1): o raio para no meio do caminho.
float colunaChao(float mu, float H) { return H / (mu + sqrt(2. * H / PI)); }

// As duas formulas acima valem para uma camera fora do ar. A da regua voa baixo, dentro das camadas largas:
// o ar que ficou acima (atras) dela nao esta no caminho do olhar. Quem chama preenche estes dois valores.
float olharVertical = 0.;   // cosseno entre o olhar e a vertical da camera (> 0 = olhando para cima)
float alturaCamera = 1.;    // altura da camera acima do chao, em raios

float arCeu(float b, float H) {
  float acima = exp(-alturaCamera / H);
  if (olharVertical >= 0.) return colunaChao(olharVertical, H) * acima;       // so o ar acima da camera
  return max(colunaCeu(b, H) - colunaChao(-olharVertical, H) * acima, 0.);
}
float arChao(float mu, float H) {
  return max(colunaChao(mu, H) - colunaChao(-olharVertical, H) * exp(-alturaCamera / H), 0.);
}

// O que sobra da luz do chao depois de atravessar o ar ate a camera: longe, ela avermelha e some.
vec3 transmiteChao(float mu) { return exp(-EXTINCAO * max(arChao(mu, H_DENSO) / H_DENSO - 1., 0.)); }
// Idem para a luz de uma estrela que passa raspando o planeta.
vec3 transmiteCeu(float b) { return exp(-EXTINCAO * arCeu(b, H_DENSO) / H_DENSO); }

// Casca fina que brilha sozinha (luminescencia): caminho do olhar dentro dela. ra = raio da casca, s = espessura.
float casca(float b, float ra, float s, float vezes) {
  // olhando para cima de uma camera que ja esta acima da casca, ela ficou para tras
  if (olharVertical >= 0. && alturaCamera > ra - 1.) return 0.;
  float x = 1. - (b * b) / (ra * ra);
  return vezes * (1. / sqrt(max(x, 0.) + 2. * s)) * exp(-max(b - ra, 0.) / s);
}

// A luminescencia do ceu noturno: uma faixa palida, verde-dourada (oxigenio, ~95 km), solta acima do ar
// denso, e um resto rosado mais alto. Macia e fraca: e detalhe dentro do brilho, nao uma linha de contorno.
vec3 luminescencia(float b, float vezes, float fino) {
  float s = max(.0042, fino * 1.5);
  vec3 verde = vec3(.70, 1., .66) * casca(b, 1.019, s, vezes) * .00085;
  vec3 rosa = vec3(.85, .34, .40) * casca(b, 1.050, .014, vezes) * .00040;
  return (verde + rosa) * (.35 + .65 * uFrio);
}

// Fase de Mie (Henyey-Greenstein): a poeira joga a luz para a frente. c = cosseno entre o olhar e a luz.
float fase(float c, float g) { float k = 1. + g * g - 2. * g * c; return (1. - g * g) / (4. * PI * k * sqrt(k)); }

// O brilho do ar frio, dadas as colunas de ar denso e ralo no olhar. chegada = quanto da luz fria alcanca
// aquele pedaco de ar. O ar brilha em toda a volta (a luz das estrelas vem de todo lado) e mais do lado da
// galaxia; olhando contra a luz, a poeira a joga para a frente e a borda acende.
vec3 arFrio(float denso, float ralo, float chegada, vec3 d) {
  float frente = 1. + 3.2 * fase(dot(d, uLuzFria), .68);
  float luz = .22 + .78 * chegada * chegada;
  return (COR_DENSO * denso * 1.9 + COR_RALO * ralo * .44) * COR_FRIA * luz * frente * uFrio;
}

// O ar num olhar que passa por fora do planeta. limbo = ponto do horizonte sob o raio.
vec3 arNoCeu(float b, vec3 limbo, vec3 d) {
  return arFrio(arCeu(b, H_DENSO), arCeu(b, H_RALO), smoothstep(-.15, .60, dot(limbo, uLuzFria)), d);
}

// Idem, na frente do planeta: o chao distante se dissolve nesta luz.
vec3 arNoChao(float mu, vec3 p, vec3 d) {
  // na frente do chao o brilho e contido: a Terra escura continua escura, so o longe clareia
  return arFrio(arChao(mu, H_DENSO), arChao(mu, H_RALO), smoothstep(-.15, .60, dot(p, uLuzFria)), d) * .24;
}

// --- o clarao das cidades

float brilhoEm(vec3 g, float lod) {
  float v = textureLod(tBrilho, uvGlobo(lonLat(g)), lod).r;
  return v * v * .25;   // o mapa foi gravado como raiz(4 * brilho)
}

// Luz media que uma casca de escala H recebe das cidades, ao longo do caminho do olhar.
// chao: o raio termina no planeta em tFim (so ha ar do lado de ca). Senao, tMeio e o ponto mais perto do planeta.
float luzNaCasca(vec3 o, vec3 d, float b, float tMeio, float tFim, bool chao, float mu, float H, float lod, float largura) {
  float alcance = chao ? min(H / max(mu, .06), 1.3 * sqrt(H)) : 1.5 * sqrt(max(b, 1.) * H);
  // quanto mais alto o olhar passa, de mais longe vem a luz que o ar recebe: a cupula abre para cima
  lod += chao ? 0. : min(max(b - 1., 0.) / H, 3.) * .75;
  float soma = 0.;
  for (int i = 0; i < AMOSTRAS_CLARAO; i++) {
    float s = (float(i) + .5) / float(AMOSTRAS_CLARAO);
    float t = chao ? tFim - alcance * 2. * s : tMeio + alcance * (2. * s - 1.);
    vec3 g = normalize(o + d * max(t, 0.));
    soma += brilhoEm(g, lod) * acesoLargo(g, largura);
  }
  return soma / float(AMOSTRAS_CLARAO);
}

const float H_FIO = .0090, H_HALO = .034, H_VEU = .16;
const vec3 COR_FIO = vec3(1., .74, .44), COR_HALO = vec3(1., .52, .22), COR_VEU = vec3(1., .40, .17);

// Devolve a luz do clarao neste olhar. veu (saida) = so a parte larga, em brilho: e ela que lava as estrelas.
vec3 clarao(vec3 o, vec3 d, float b, float tMeio, float tFim, bool chao, float mu, out float veu) {
  float cFio = chao ? arChao(mu, H_FIO) : arCeu(b, H_FIO);
  float cHalo = chao ? arChao(mu, H_HALO) : arCeu(b, H_HALO);
  float cVeu = chao ? arChao(mu, H_VEU) : arCeu(b, H_VEU);
  float lFio = luzNaCasca(o, d, b, tMeio, tFim, chao, mu, H_FIO, 2.6, .30) * cFio * 150.;
  float lHalo = luzNaCasca(o, d, b, tMeio, tFim, chao, mu, H_HALO, 3.6, .45) * cHalo * 50.;
  // o veu enxerga longe: alem da luz embaixo do olhar, a media de tudo que ainda esta aceso em volta da camera
  vec3 embaixo = normalize(o);
  float geral = brilhoEm(embaixo, 6.4) * acesoLargo(embaixo, 2.0);
  float lVeu = (luzNaCasca(o, d, b, tMeio, tFim, chao, mu, H_VEU, 4.8, .8) * 36. + geral * 24.) * cVeu;
  // na frente do planeta o ar largo nao pode virar leite por cima das cidades: o chao precisa do escuro
  if (chao) { lFio *= .40; lHalo *= .45; lVeu *= .16; }
  veu = lVeu + .5 * lHalo;
  // a camera voa dentro do veu: ele lava as estrelas (veu), mas quase nao pinta o ceu. O clarao que se ve
  // e baixo, colado no horizonte, em cima das cidades que ainda estao acesas.
  return COR_FIO * lFio * .26 + COR_HALO * lHalo * .12 + COR_VEU * lVeu * .06;
}
`;
