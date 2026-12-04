// O caminho da camera e o ritmo do filme: uma linha do tempo de quadros-chave e uma curva suave por cima.
//
// A escolha da camera (pedida no brief): a camera SOBE SEMPRE. O que muda de sentido e so o olhar:
//   1. de cima, olhando reto para baixo para o azulejo do site (90 graus);
//   2. levanta o olhar enquanto recua e sobe: a parede "deita" e vira chao ate o horizonte (9 graus);
//   3. depois baixa o olhar devagar, subindo, ate ver a cidade de cima e de lado (14 -> 38 graus);
//   4. o horizonte sai pelo alto do quadro e nao volta: a regua comeca sem ceu.
// Nunca ha "subir, descer e subir de novo": a altura so cresce (de 27 m a 280 km, em escala de dez em dez).
//
// Unidade: metro; segundos. Os tempos sao os do filme sozinho; rolar a pagina so adianta o relogio.

const GRAU = Math.PI / 180;

/** Duracao do filme (s). Depois dela o ultimo quadro fica parado: e o primeiro da regua. */
export const DURACAO = 40.5;

/** Quando cada coisa do texto aparece (s). */
export const TEMPO = {
  siteParado: 3.2,       // o site generico fica de pe sozinho ate aqui (3 s de leitura, mais a saida)
  siteSaiu: 3.9,
  inicioRecuo: 3.6,
  fraseEntra: 6.4,       // a frase, a marca e o link entram juntos, quando a parede ja deitou
  fraseSai: 17.5,
  quadroFrase: 9.4,      // o quadro parado de quem pediu menos movimento
} as const;

/** Curva cubica monotona por pontos (x crescente): suave, sem passar do ponto, parte e chega sem tranco. */
export function curva(pontos: readonly (readonly [number, number])[], x: number): number {
  const n = pontos.length;
  if (x <= pontos[0][0]) return pontos[0][1];
  if (x >= pontos[n - 1][0]) return pontos[n - 1][1];
  let i = 0;
  while (x > pontos[i + 1][0]) i++;
  const inclinacao = (k: number): number => (pontos[k + 1][1] - pontos[k][1]) / (pontos[k + 1][0] - pontos[k][0]);
  const tangente = (k: number): number => {
    if (k === 0 || k === n - 1) return 0;
    const a = inclinacao(k - 1);
    const b = inclinacao(k);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const h = pontos[i + 1][0] - pontos[i][0];
  const s = (x - pontos[i][0]) / h;
  const s2 = s * s;
  const s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * pontos[i][1] + (s3 - 2 * s2 + s) * h * tangente(i)
    + (-2 * s3 + 3 * s2) * pontos[i + 1][1] + (s3 - s2) * h * tangente(i + 1);
}

export const suave = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Tudo que o desenho precisa saber de um instante. */
export interface Instante {
  x: number; y: number; z: number;
  /** graus abaixo do horizonte (90 = olhando reto para baixo) e rumo (graus a leste do norte) */
  pitch: number; yaw: number; fov: number;
  /** a onda da virada: celulas alem de `front` metros do centro ja sao cidade; a faixa mede `faixa` m */
  front: number;
  quente: number;          // 0 = ceu frio dos sites, 1 = ceu quente da cidade
  nevoaD: number;          // densidade da nevoa (1/m), ja com o mergulho na nuvem
  nuvem: number;           // 0..1: o quanto a camera esta dentro da camada de nuvens (tela de nevoa clara)
  real: number;            // 0..1: o quanto as luzes reais (NASA) ja aparecem
  cidade: number;          // 1..0: o quanto a cidade inventada ainda existe
  bloom: [number, number, number];
  ganho: number; queda: number; frac: number; jit: number; distritos: number;
  estrelas: number;
  nuvemLim: number;
  fraseVisivel: boolean; topoVisivel: boolean;
  siteOpacidade: number;
}

export const FAIXA_ONDA = 850;
/** O centro da onda: o pe da camera no fim da virada. Fixo: a onda nao anda junto com a camera. */
export function centroOnda(celular: boolean): [number, number] {
  return celular ? [9, 215] : [16, 235];
}

/** Destino do filme: o primeiro quadro da regua (src/regua/camera.ts): a camera a 497 km, sobre o ponto de partida
 *  dela, olhando para o nordeste ao longo da costa, com Sao Paulo (a origem deste mundo) logo adiante.
 *  O plano de luzes tem a Praca da Se na origem; x para leste, z para o sul, em metros (1 grau ~ 111 km). */
export interface Destino { x: number; y: number; z: number; pitch: number; yaw: number; fov: number }

export function destino(celular: boolean): Destino {
  const KM = 111000;
  const lat = celular ? -27.6 : -26.2, lon = celular ? -48.4 : -49.1;
  const SP = { lat: -23.55, lon: -46.63 };
  const meio = (lat + SP.lat) / 2;
  const fov = celular ? 64 : 50, tg = Math.tan((fov * GRAU) / 2);
  const mergulho = Math.acos(1 / 1.078) / GRAU;     // o quanto o horizonte esta abaixo da horizontal, a 497 km
  const horizonte = celular ? -0.05 : -0.15;           // onde o horizonte cai na tela no primeiro quadro (fracao da altura)
  return {
    x: (lon - SP.lon) * KM * Math.cos(meio * GRAU), y: 497000, z: (SP.lat - lat) * KM,
    pitch: mergulho + Math.atan((1 - 2 * horizonte) * tg) / GRAU, yaw: celular ? 30 : 40, fov,
  };
}

/** O destino vindo da propria regua montada (src/regua/embutir.ts, camera()): o ultimo quadro chega exatamente nela. */
export function destinoDaRegua(c: { embaixo: { lat: number; lon: number }; altitudeKm: number; rumoGraus: number; inclinacaoGraus: number; lenteGraus: number }): Destino {
  const KM = 111000, SP = { lat: -23.55, lon: -46.63 };
  const meio = (c.embaixo.lat + SP.lat) / 2;
  return {
    x: (c.embaixo.lon - SP.lon) * KM * Math.cos(meio * GRAU), y: c.altitudeKm * 1000, z: (SP.lat - c.embaixo.lat) * KM,
    pitch: c.inclinacaoGraus, yaw: c.rumoGraus, fov: c.lenteGraus,
  };
}

interface Chave {
  t: number; x: number; y: number; z: number; pitch: number; yaw: number; fov: number;
  nevoa: number; bloom: [number, number, number]; ganho: number; queda: number; frac: number;
}

function chaves(celular: boolean, yTopo: number, D: Destino): Chave[] {
  const cx = celular ? 9 : 16;
  const cz0 = celular ? 18 : 10;
  const fv = celular ? 55 : 40;
  const f = (t: number, y: number, z: number, pitch: number, nevoa: number, bloom: [number, number, number], ganho: number, queda: number, frac: number, x = cx, yaw = 0, fov = fv): Chave =>
    ({ t, x, y, z, pitch, yaw, fov, nevoa, bloom, ganho, queda, frac });
  // as alturas e distancias da subida: de debaixo das nuvens, atravessa a camada e chega em orbita
  const subida = [
    f(31.4, 1500, 1700, 33, 1 / 20000, [0.75, 0.8, 0.9], 3, 0.6, 0.45),
    f(32.6, 4200, 4900, 37, 1 / 60000, [0.8, 0.8, 0.82], 6, 0.3, 0.45),
    f(35.3, 7000, 9000, 38, 1 / 60000, [0.8, 0.8, 0.8], 7, 0.25, 0.5),
    f(DURACAO, D.y, D.z, D.pitch, 1e-9, [0.5, 0.7, 0.92], 4.4, 0.35, 0.42, D.x, D.yaw, D.fov),
  ];
  const comeco = [
    f(0, yTopo, cz0, 90, 1 / 1500, [0.35, 0.8, 1.02], 1.1, 0.9, 1),
    f(3.6, yTopo, cz0, 90, 1 / 1500, [0.35, 0.8, 1.02], 1.1, 0.9, 1),
  ];
  if (celular) {
    return [
      ...comeco,
      f(8.6, 34, 104, 11, 1 / 1500, [0.35, 0.8, 1.02], 1.1, 0.9, 1),
      f(12.6, 36, 112, 11.4, 1 / 1500, [0.4, 0.8, 1.02], 1.1, 0.9, 1),
      f(18.5, 52, 160, 14, 1 / 2200, [0.6, 0.8, 1.02], 1.15, 0.9, 0.55),
      f(25, 80, 218, 17, 1 / 2400, [0.7, 0.8, 1.0], 1.15, 0.9, 0.55),
      f(29, 230, 480, 24, 1 / 3500, [0.72, 0.8, 0.95], 1.6, 0.8, 0.5),
      ...subida,
    ];
  }
  return [
    ...comeco,
    f(8.6, 46, 115, 9, 1 / 1500, [0.35, 0.8, 1.02], 1.1, 0.9, 1),
    f(12.6, 49, 126, 9.4, 1 / 1500, [0.4, 0.8, 1.02], 1.1, 0.9, 1),
    f(18.5, 62, 185, 11, 1 / 2200, [0.6, 0.8, 1.02], 1.15, 0.9, 0.55),
    f(25, 70, 215, 16, 1 / 2400, [0.7, 0.8, 1.0], 1.15, 0.9, 0.55),
    f(29, 260, 520, 22, 1 / 3500, [0.72, 0.8, 0.95], 2, 0.8, 0.5),
    ...subida,
  ];
}

export interface Caminho {
  em(t: number): Instante;
}

// ---------------------------------------------------------------- a subida do prédio (abertura nova, 2026-12-01)
// Guilherme: "tá demorando muito pra passar pra cima, pensa que ele vai ter que ir subindo e subindo até chegar na
// visualização de cima da cidade"; "sobe recuando, prédio no meio". A câmera sai da janela do quarto (src/abertura) e
// se afasta do prédio de forma exponencial: a distância cresce sempre na mesma proporção por segundo, então ela sai
// na velocidade em que deixou o quarto (~2 m/s) e acelera sozinha, sem tranco, até as nuvens em 5 s. O olhar vai do
// quase horizontal (5°) a 63° para baixo; o alvo passa da janela ao meio do prédio e dele ao chão do centro: o prédio
// fica no meio do quadro o caminho todo. Depois das nuvens, a régua (a Terra) assume como no filme de antes.

/** O instante do filme da cidade em que a câmera sai da janela (a cidade já está pronta e o céu frio). */
export const INICIO_PREDIO = 26.4;
/** A janela do quarto (o plano do vidro, no meio do vão) e o meio do prédio, no mundo (src/sites/centro.ts). */
const JANELA = [96, 8 * 2.9 + 1.55, -129.16] as const;
const MEIO = [96, 19, -135.5] as const, CHAO = [96, 0, -150] as const;
export const SAIDA = { d0: 1.6, olhar0: 5, k: Math.log(1700 / 1.6) / 5 };
/** A pose da câmera na subida, s segundos depois de sair da janela (s pode ser negativo: o fim do recuo no quarto). */
export function poseSubida(s: number): { x: number; y: number; z: number; pitch: number; yaw: number; fov: number } {
  const sv = (a: number, b: number, x: number): number => { const q = Math.min(1, Math.max(0, (x - a) / (b - a))); return q * q * (3 - 2 * q); };
  const d = SAIDA.d0 * Math.exp(SAIDA.k * s);
  // (a janela fica no meio do quadro no primeiro segundo; depois o meio do prédio, depois o chão do centro)
  const p = (SAIDA.olhar0 + (63 - SAIDA.olhar0) * sv(0.6, 4.6, s)) * GRAU;
  const a = sv(1.0, 2.8, s), b = sv(2.4, 4.6, s);
  const tx = JANELA[0], ty = JANELA[1] + (MEIO[1] - JANELA[1]) * a, tz = JANELA[2] + (MEIO[2] - JANELA[2]) * a;
  const T = [tx + (CHAO[0] - tx) * b, ty + (CHAO[1] - ty) * b, tz + (CHAO[2] - tz) * b];
  return { x: T[0], y: T[1] + d * Math.sin(p), z: T[2] + d * Math.cos(p), pitch: p / GRAU, yaw: 0, fov: 40 };
}

/** @param yTopo altura da camera olhando reto para baixo, para o azulejo de origem encher a tela */
export function criarCaminho(celular: boolean, yTopo: number, alvo: Destino = destino(celular), predio = false): Caminho {
  const K = chaves(celular, yTopo, alvo);
  const canal = (g: (k: Chave) => number): [number, number][] => K.map((k) => [k.t, g(k)]);
  const cX = canal((k) => k.x), cY = canal((k) => Math.log(k.y)), cZ = canal((k) => k.z), cP = canal((k) => k.pitch), cYaw = canal((k) => k.yaw);
  const cN = canal((k) => Math.log(k.nevoa)), cG = canal((k) => k.ganho), cQ = canal((k) => k.queda), cF = canal((k) => k.frac), cFov = canal((k) => k.fov);
  const cB = [0, 1, 2].map((i) => canal((k) => k.bloom[i]));
  // a onda: celulas alem de "front" ja sao cidade. Comeca alem do horizonte e anda ate passar da camera.
  // (em escala de log: a onda vem de muito longe, alem do horizonte, e chega rapido ao que se enxerga)
  const D0 = FAIXA_ONDA + 20;
  const ONDA: [number, number][] = [[11, 20000], [14, 3600], [17, 1800], [19.5, 800], [22, 150], [24.5, -FAIXA_ONDA - 19], [60, -FAIXA_ONDA - 19]].map(([t, v]) => [t, Math.log(v + D0)]);
  return {
    em(t: number): Instante {
      // a abertura nova: da janela até passar das nuvens, a câmera é a da subida do prédio
      const sub = predio && t >= INICIO_PREDIO - 1 && t < 36 ? poseSubida(t - INICIO_PREDIO) : null;
      const y = sub ? sub.y : Math.exp(curva(cY, t));
      const front = Math.exp(curva(ONDA, t)) - D0;
      // a camera sai de baixo da camada de nuvens, atravessa (tela de nevoa clara) e sai por cima; as luzes reais so
      // assumem la em cima (de 80 a 280 km): de mais perto, o mapa da NASA (464 m por ponto) vira mingau; a cidade
      // inventada fica no lugar do miolo de Sao Paulo, que e onde o mapa tem o centro
      const nuvem = suave(2000, 2600, y) * (1 - suave(2600, 3150, y));
      const real = suave(50000, 200000, y);
      const cidade = 1 - suave(30000, 150000, y);
      const nevoaBase = Math.exp(curva(cN, t));
      return {
        x: sub ? sub.x : curva(cX, t), y, z: sub ? sub.z : curva(cZ, t), pitch: sub ? sub.pitch : curva(cP, t), yaw: sub ? sub.yaw : curva(cYaw, t), fov: sub ? sub.fov : curva(cFov, t),
        front,
        quente: 1 - suave(600, 3000, front),
        nevoaD: nevoaBase + nuvem * (1 / 160),
        nuvem,
        real, cidade,
        bloom: [curva(cB[0], t), curva(cB[1], t), curva(cB[2], t)],
        ganho: curva(cG, t), queda: curva(cQ, t), frac: curva(cF, t),
        jit: 0.9 + 1.3 * suave(1500, 6000, y),   // de longe a grade desmancha de vez (senao vira um tecido de pontos)
        distritos: suave(14, 20, t),
        estrelas: 1 - suave(15, 22, t),
        nuvemLim: 0.5 - 0.07 * nuvem,
        fraseVisivel: t >= TEMPO.fraseEntra && t < TEMPO.fraseSai,
        topoVisivel: t >= TEMPO.fraseEntra,
        siteOpacidade: 1 - suave(TEMPO.siteParado, TEMPO.siteSaiu, t),
      };
    },
  };
}
