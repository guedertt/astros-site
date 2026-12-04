// A regua embutivel: monta a cena da Terra (lavada e ceu limpo) dentro de qualquer pagina.
// A pagina /regua usa esta mesma funcao (src/regua/iniciar.ts); outra pagina pode montar a regua como um trecho
// de um filme maior e comanda-la de fora.
//
// O que quem chama precisa saber:
//   - montarRegua() comeca DESLIGADA e INVISIVEL (o canvas fica com visibility: hidden). Ela carrega o minimo,
//     desenha o primeiro quadro (apaga 0) e so entao a promessa resolve: da para ligar sem buraco preto.
//   - ligar() mostra o canvas e comeca a desenhar a cada quadro; desligar() para e esconde. Desligada, a regua
//     nao gasta placa.
//   - apagar(v) recebe o valor do apagar, de 0 (cidades acesas, olhando para baixo) a 1 (ceu limpo). A regua
//     NAO le o scroll: quem chama decide de onde vem o valor. Ela o segue com peso (a onda e a camera tem
//     inercia), a nao ser que tenha sido montada com parado: true.
//   - camera() informa a camera do primeiro quadro, para a cena anterior chegar exatamente nela.
//   - As duas frases sao elementos de quem chama. A regua so liga e desliga o atributo data-vis na frase da
//     vez (apaga < 0,1: "lavado"; apaga > 0,93: "limpo"; no meio, nenhuma). O estilo e de quem chama
//     (src/regua/regua.css traz o da pagina /regua).
//   - Sem WebGL2 com placa de verdade a promessa REJEITA: quem chama mostra as frases paradas.
//
// Exemplo:
//
//   import { montarRegua } from '../regua/embutir';
//
//   const regua = await montarRegua({
//     tela: document.querySelector('canvas#regua')!,
//     frases: { lavado: document.querySelector('#frase-1')!, limpo: document.querySelector('#frase-2')! },
//   });                                  // aqui o primeiro quadro (apaga 0) ja esta desenhado, ainda invisivel
//   const c = regua.camera();            // altitude, ponto embaixo, rumo, inclinacao e lente do primeiro quadro
//   // ... a cena anterior leva a camera dela ate c ...
//   regua.ligar();                       // o canvas aparece e a regua passa a desenhar
//   addEventListener('scroll', () => regua.apagar(progressoDoTrecho()), { passive: true });   // 0 a 1
//   // ao sair do trecho: regua.desligar();
//
// Unidades da camera: 1 = raio da Terra, centro do planeta na origem. O ponto de latitude e longitude (graus)
// fica em (cos(lat) cos(lon), sen(lat), -cos(lat) sen(lon)): y aponta para o polo norte, longitude 0 em +x.

import { Camera, DataTexture, RedFormat, Scene, Vector3, Vector4, WebGLRenderer, type Texture } from 'three';
import { avancarApagar, criarApagar, fraseDe } from './apagar';
import { carregarDados, carregarTextura, criarRegistro, memoriaDeTextura, totalBaixado } from './ativos';
import { ALTITUDE, criarCamara, medir, posicionar, posicionarExterna, type PoseExterna, type Quadro } from './camera';
import { criarCena, type TexturasDaCena } from './cena';
import { criarEstrelas } from './estrelas';
import { escolherNivel, lerCapacidade, type NomeNivel } from './qualidade';
import { criarEscala } from '../placa';
import { criarPasse, criarRevelacao, revelacaoDireta } from './revelacao';
import { criarPronto } from './pronto';
type ShaderMaterialComDefines = { needsUpdate: boolean };
import { criarSatelites } from './satelites';
import type { ChaveFraseRegua } from '../textos/regua';

export interface OpcoesDaRegua {
  /** Onde a cena e desenhada. O tamanho vem do CSS de quem chama (a regua acompanha as mudancas). */
  tela: HTMLCanvasElement;
  /** Os elementos das duas frases. A regua so liga e desliga o atributo data-vis de cada um. */
  frases: Record<ChaveFraseRegua, HTMLElement>;
  /** Forca o nivel de qualidade. Sem isto, a regua escolhe pelo aparelho. */
  nivel?: NomeNivel | string | null;
  /** Estado parado: sem inercia, sem deriva, sem mouse, tempo fixo (prints de conferencia; menos movimento). */
  parado?: boolean;
  /** Com `parado`: prende a camera neste ponto do caminho (0 a 1) em vez de ela seguir o apagar. */
  poseFixa?: number | null;
  /** Valor do apagar no primeiro quadro (padrao 0). */
  apagaInicial?: number;
  /** Conferencias: sem faixa alta nem bloom; terra branca e mar preto; anel em volta dos satelites. */
  semHdr?: boolean;
  mascara?: boolean;
  marcar?: boolean;
  /** Espera (ms) antes de baixar e subir as texturas pesadas que so aparecem depois do primeiro quadro. */
  atrasoResto?: number;
  /**
   * Esperada antes de cada passo que trava a pagina (subir uma textura, o calculo de uma vez, o primeiro desenho).
   * Cada um custa de ~0,1 a ~0,4 s numa placa integrada, e nao da para dividir; a abertura (src/abertura/pagina.ts)
   * passa uma que so resolve com a pessoa parada ou dentro da nuvem fechada. Sem ela, tudo segue direto.
   */
  folga?: () => Promise<void>;
  /** Medir: chamada no fim de cada etapa da montagem (texturas, preparar, assar, compilar, primeiro desenho). */
  passo?: (nome: string) => void;
  /** Chamada se a placa perder o contexto (a regua para sozinha; quem chama mostra as frases paradas). */
  aoPerderContexto?: () => void;
}

/** A camera do primeiro quadro (apaga 0), para a cena anterior chegar nela. */
export interface CameraDaRegua {
  /** Altitude acima do chao, em raios da Terra e em quilometros. */
  altitude: number;
  altitudeKm: number;
  /** O ponto do planeta embaixo da camera (graus). */
  embaixo: { lat: number; lon: number };
  /** Rumo do voo, em graus a partir do norte, para leste. O alto da tela aponta para ele. */
  rumoGraus: number;
  /** Quantos graus o olhar esta abaixo da horizontal (90 = reto para baixo). */
  inclinacaoGraus: number;
  /** Angulo de visao vertical da lente, em graus. */
  lenteGraus: number;
  /** A mesma camera em vetores do mundo (1 = raio da Terra): posicao e os tres eixos. */
  posicao: [number, number, number];
  frente: [number, number, number];
  cima: [number, number, number];
  direita: [number, number, number];
}

export interface ReguaMontada {
  /** Mostra o canvas e comeca a desenhar a cada quadro. */
  ligar(): void;
  /** Para de desenhar e esconde o canvas. */
  desligar(): void;
  readonly ligada: boolean;
  /** Diz o valor do apagar, de 0 a 1. A regua o segue com peso (ou na hora, se montada com `parado`). */
  /** `direto`: sem o atraso proprio da regua (quem chama ja suaviza; a abertura, na emenda da subida). */
  apagar(valor: number, direto?: boolean): void;
  /** A camera do primeiro quadro para o tamanho atual da tela (no celular o ponto de partida e outro). */
  camera(): CameraDaRegua;
  /** A pose da camera da regua num valor do apagar (negativo = o caminho continuado para tras), sem a deriva e sem o
   *  ponteiro. A subida da abertura emenda nela ja andando (src/abertura/pagina.ts, terra()). */
  poseEm(apaga: number): PoseExterna;
  /** Desenha da camera dada (a subida da entrada) em vez da propria; null volta para a propria, no apagar atual.
   *  Enquanto segue, nao ha frase, deriva nem ponteiro: quem manda e o filme. */
  seguir(pose: PoseExterna | null): void;
  /** A travessia das nuvens por cima do desenho: quanto (0 a 1), o voo (s), o raio (0 a 1) e a luz da cidade por baixo. */
  veu(quanto: number, voo: number, raio: number, calor: number): void;
  /** Resolve quando as texturas pesadas (as que entram depois do primeiro quadro) terminaram de chegar. */
  completa: Promise<void>;
  /** O nivel de qualidade em uso. */
  nivel: NomeNivel;
  /** Numeros para medicao: arquivos baixados, memoria, e o tempo de desenho de um quadro. */
  relatorio(): Record<string, unknown>;
  tempoDeQuadro(quadros: number, apaga: number): number;
  /** Solta a placa e os ouvintes (a regua nao pode ser religada depois). */
  desmontar(): void;
}

/** Quantas estrelas cada quantidade de arquivos soma (scripts/regua/preparar-regua.py). */
const ESTRELAS_ATE = { 1: 15502, 2: 28302 } as const;
/** O instante em que o tempo para no estado parado. */
const TEMPO_PARADO = 20;
const GRAU = Math.PI / 180;

/** Uma textura de 1 ponto, preta: ocupa o lugar de um mapa que ainda nao chegou. */
function vazia(): Texture {
  const t = new DataTexture(new Uint8Array([0]), 1, 1, RedFormat);
  t.needsUpdate = true;
  return t;
}

export async function montarRegua(o: OpcoesDaRegua): Promise<ReguaMontada> {
  const parado = o.parado === true;
  o.tela.style.visibility = 'hidden';

  // failIfMajorPerformanceCaveat: sem placa de verdade o navegador nega o contexto, e quem chama mostra as
  // frases paradas em vez de um desenho a 3 quadros por segundo. O contexto e pedido aqui, antes do three,
  // para a falta de WebGL ser um caminho normal (a promessa rejeita) e nao uma pilha de erros no console.
  const opcoes: WebGLContextAttributes = {
    antialias: false, alpha: false, depth: false, stencil: false,
    powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true,
  };
  const contexto = o.tela.getContext('webgl2', opcoes);
  if (!contexto) throw new Error('sem WebGL2 com placa de verdade');
  const renderer = new WebGLRenderer({ canvas: o.tela, context: contexto, ...opcoes });
  renderer.setPixelRatio(1);
  renderer.autoClear = false; // todo passe cobre a tela inteira; e o bloom soma por cima do que ja esta la

  const cap = lerCapacidade(renderer);
  const nivel = escolherNivel(cap, o.nivel ?? null);
  const direto = !cap.meiaPrecisao || o.semHdr === true;
  const registro = criarRegistro();
  const folga = o.folga ?? ((): Promise<void> => Promise.resolve());
  const aniso = { anisotropia: nivel.anisotropia, folga: o.folga };
  const cinza = { cinza: true, ...aniso };
  // (2026-12-03) com folga (a abertura), as texturas do primeiro quadro chegam só decodificadas e sobem depois, uma
  // por folga, para o shader grande começar a compilar antes (ver "compilando", mais abaixo)
  const subirDepois = !!o.folga;
  const prim = { semSubir: subirDepois };

  // --- o minimo para o primeiro quadro: o filme comeca de perto, em cima de Sao Paulo
  const [brilho, luzes, luzesPerto, nuvensPerto, relevoPerto, chao, chaoPerto, ceuFundo, catalogoA] = await Promise.all([
    carregarTextura('brilho-global.jpg', 'brilho', registro, renderer, { cinza: true, repete: true, folga: o.folga, ...prim }),
    carregarTextura('luzes-4k.webp', 'luzes', registro, renderer, { ...cinza, ...prim }),
    carregarTextura(nivel.pertoGrande ? 'luzes-sp-4k.webp' : 'luzes-sp-2k.webp', 'luzesPerto', registro, renderer, { ...cinza, ...prim }),
    carregarTextura('nuvens-sp-2k.webp', 'nuvensPerto', registro, renderer, { ...cinza, ...prim }),
    carregarTextura('relevo-sp-2k.webp', 'relevoPerto', registro, renderer, { ...cinza, ...prim }),
    carregarTextura('chao-2k.webp', 'chao', registro, renderer, { ...aniso, ...prim }),
    carregarTextura(nivel.pertoGrande ? 'chao-sp-2k.webp' : 'chao-sp-1k.webp', 'chaoPerto', registro, renderer, { ...aniso, ...prim }),
    carregarTextura('ceu-fundo-1k.webp', 'ceuFundo', registro, renderer, { repete: true, folga: o.folga, ...prim }),
    carregarDados('estrelas-a.bin', registro),
  ]);
  o.passo?.('regua-texturas');
  const texturas: TexturasDaCena = {
    luzes, nuvens: vazia(), relevo: vazia(), luzesPerto, nuvensPerto, relevoPerto, chao, chaoPerto, brilho, ceuFundo, viaLactea: null,
  };

  const cena = criarCena(texturas, nivel, direto, o.mascara === true);
  const estrelas = criarEstrelas(ESTRELAS_ATE[nivel.estrelas], cena.uniformes, direto);
  estrelas.receber(catalogoA);
  const satelites = criarSatelites(cena.uniformes, direto, o.marcar === true);
  const revelacao = direto ? revelacaoDireta() : criarRevelacao(nivel, cena.uniformes, criarPasse(cena.malha.geometry));
  // o que a Terra calcula uma vez (relevo, sombras e altura das nuvens), em vez de a cada pixel a cada quadro
  const pronto = criarPronto(cena.uniformes, criarPasse(cena.malha.geometry), cena.defines);
  cena.uniformes.tProntoRelevo.value = pronto.texturas.relevo;
  cena.uniformes.tProntoRelevoPerto.value = pronto.texturas.relevoPerto;
  cena.uniformes.tProntoNuvem.value = pronto.texturas.nuvem;
  cena.uniformes.tProntoNuvemPerto.value = pronto.texturas.nuvemPerto;
  let luzAssada: { x: number; y: number; z: number } | null = null;
  if (new URLSearchParams(location.search).has('medir')) Object.assign(window, { __pronto: { ler: (papel: 'relevo' | 'relevoPerto' | 'nuvem' | 'nuvemPerto', x: number, y: number) => pronto.ler(renderer, papel, x, y), assar: () => pronto.assar(renderer) } });
  const mundo = new Scene();
  mundo.add(cena.malha, estrelas.pontos, satelites.pontos);
  const semCamera = new Camera(); // a cena e desenhada por raio; o three so precisa de uma camera qualquer
  // (2026-12-03) A compilacao do shader grande (medida: ~8 s numa placa integrada, sem travar a pagina) comeca aqui,
  // antes das texturas subirem. Com folga, cada subida espera a pessoa parar ou a nuvem fechar; antes a compilacao so
  // comecava depois de todas, e quem rolava sem parar ficava ~10 s parado dentro da nuvem esperando a Terra.
  let compilando: Promise<unknown> | null = null;
  if (subirDepois) {
    try {
      renderer.setRenderTarget(revelacao.alvo);
      compilando = renderer.compileAsync(mundo, semCamera)
        .catch((e) => console.warn('Astros: a compilacao antecipada da regua falhou; ela monta no primeiro quadro.', e));
    } finally {
      renderer.setRenderTarget(null);
    }
    for (const t of [brilho, luzes, luzesPerto, nuvensPerto, relevoPerto, chao, chaoPerto, ceuFundo]) {
      await folga();
      renderer.initTexture(t);
    }
    o.passo?.('regua-subidas');
  }

  const cam = criarCamara();
  const estado = criarApagar(Math.min(1, Math.max(0, o.apagaInicial ?? 0)));
  let quadro: Quadro;
  let alturaPx = 1;
  let sujo = true;

  const escala = criarEscala(20, 0.55);
  function medirTela(): void {
    const W = o.tela.clientWidth || innerWidth;
    const H = o.tela.clientHeight || innerHeight;
    // escala.valor: a resolucao que se ajusta ao que a placa aguenta (src/placa.ts); parado, fica em 1
    const dpr = Math.min(devicePixelRatio || 1, nivel.dprMax, Math.sqrt((nivel.megapixels * 1e6) / (W * H))) * escala.valor;
    const w = Math.max(2, Math.round(W * dpr));
    alturaPx = Math.max(2, Math.round(H * dpr));
    renderer.setSize(w, alturaPx, false);
    revelacao.redimensionar(w, alturaPx);
    quadro = medir(W, H);
    cena.medir(quadro, alturaPx, dpr);
    estrelas.compor(quadro.estrela, quadro.ceu);
    // a direcao da luz depende da proporcao da tela: se ela mudou, o que foi calculado com ela e refeito
    const l = quadro.luzFria;
    if (luzAssada && l.x * luzAssada.x + l.y * luzAssada.y + l.z * luzAssada.z < 0.99999) { pronto.assar(renderer); luzAssada = { x: l.x, y: l.y, z: l.z }; }
    sujo = true;
  }
  medirTela();
  // o tamanho e do CSS de quem chama: acompanha o canvas, nao a janela
  const observador = new ResizeObserver(medirTela);
  observador.observe(o.tela);

  // O ponteiro puxa o olhar um pouco, com atraso macio (fala do Gabriel: "mover o mouse nao da uma mexidinha
  // na camera, que ja ajuda muito"). So onde ha ponteiro de verdade; no celular a deriva lenta faz esse papel.
  // No estado parado nao ha.
  const espia = { x: 0, y: 0, alvoX: 0, alvoY: 0 };
  // quando a regua solta a camera do filme (seguir(null)), o olhar parte do eixo e vai ate o ponteiro devagar: antes
  // o desvio guardado entrava de uma vez e a tela pulava ate 3 graus (o corte que o Guilherme viu, 2026-11-24)
  let soltouEm = -1e9;
  const aoMover = (ev: PointerEvent): void => {
    if (ev.pointerType !== 'mouse') return;
    espia.alvoX = (ev.clientX / innerWidth) * 2 - 1;
    espia.alvoY = 1 - (ev.clientY / innerHeight) * 2;
  };
  const aoSair = (): void => { espia.alvoX = 0; espia.alvoY = 0; };
  const comMouse = !parado && matchMedia('(pointer: fine)').matches;
  if (comMouse) {
    addEventListener('pointermove', aoMover, { passive: true });
    document.addEventListener('pointerleave', aoSair);
  }

  let comeco = performance.now() / 1000;
  let externa: PoseExterna | null = null;

  // --- estrelas cadentes (2026-11-24, Guilherme: "de vez enquando umas estrelas cadentes sutis"; 2026-11-25: "a
  // estrela e so pro final, quando tiver a visao do mundo por fora"): so com o apagar a partir de 0,9 (o ceu limpo
  // da frase final) e a camera propria; nem na cidade, nem na subida. No maximo duas ao mesmo tempo, uma a cada 5 a 12 s. Cada uma nasce num ponto da tela, na casca de ~100 km de altura (onde os
  // meteoros queimam), e corre de 40 a 80 km em menos de um segundo. Parado (prints), nao ha.
  const RAIO_METEORO = 1 + 100 / 6371;
  const meteoros = [0, 1].map(() => ({ ini: -1, dur: 1, p0: new Vector3(), trecho: new Vector3(), brilho: 0 }));
  let proximoMeteoro = -1;
  const mDir = new Vector3(), mN = new Vector3(), mE1 = new Vector3(), mE2 = new Vector3();
  function sortearMeteoro(tempo: number): void {
    const livre = meteoros.find((m) => tempo - m.ini > m.dur);
    if (!livre) return;
    for (let tentativa = 0; tentativa < 6; tentativa++) {
      const x = (Math.random() * 2 - 1) * 0.85, y = Math.random() * 1.7 - 0.8;
      mDir.copy(cam.frente).addScaledVector(cam.direita, x * cam.tg * cam.aspecto).addScaledVector(cam.cima, y * cam.tg).normalize();
      const b = cam.pos.dot(mDir), c = cam.pos.lengthSq() - RAIO_METEORO * RAIO_METEORO, disc = b * b - c;
      const t1 = disc > 0 ? -b - Math.sqrt(disc) : -1;
      if (t1 > 0) {
        // na casca de ~100 km, sobre o planeta ou rente a borda: 40 a 80 km, quase deitada
        livre.p0.copy(cam.pos).addScaledVector(mDir, t1);
        mN.copy(livre.p0).normalize();
        mE1.set(0, 1, 0).cross(mN).normalize();
        mE2.copy(mN).cross(mE1);
        const ang = Math.random() * Math.PI * 2, L = (40 + 40 * Math.random()) / 6371;
        livre.trecho.copy(mE1).multiplyScalar(Math.cos(ang) * L).addScaledVector(mE2, Math.sin(ang) * L).addScaledVector(mN, -12 / 6371);
      } else {
        // no ceu aberto (o universo do fim): um risco de 3 a 7 graus que desce em diagonal, longe da camera
        livre.p0.copy(cam.pos).addScaledVector(mDir, 2.2);
        mN.copy(cam.pos).normalize();
        mE1.copy(mN).multiplyScalar(-1).addScaledVector(cam.direita, Math.random() < 0.5 ? -0.8 : 0.8);
        mE1.addScaledVector(mDir, -mE1.dot(mDir)).normalize();
        livre.trecho.copy(mE1).multiplyScalar(2.2 * (0.06 + 0.06 * Math.random()));
      }
      livre.ini = tempo;
      livre.dur = 0.45 + 0.5 * Math.random();
      livre.brilho = 0.7 + 0.9 * Math.random();
      return;
    }
  }
  function atualizarMeteoros(tempo: number): void {
    const noFim = !parado && externa === null && estado.valor >= 0.9;
    if (!noFim) proximoMeteoro = -1;                                   // fora do fim: nenhuma nova (a que corre termina)
    else {
      if (proximoMeteoro < 0) proximoMeteoro = tempo + 1.5 + 2 * Math.random();
      if (tempo >= proximoMeteoro) { sortearMeteoro(tempo); proximoMeteoro = tempo + 5 + 7 * Math.random(); }
    }
    const uA = cena.uniformes.uMetA.value as Vector4[], uB = cena.uniformes.uMetB.value as Vector4[];
    meteoros.forEach((m, i) => {
      const prog = (tempo - m.ini) / m.dur;
      uA[i].set(m.p0.x, m.p0.y, m.p0.z, prog > 0 && prog < 1 ? prog : -1);
      uB[i].set(m.trecho.x, m.trecho.y, m.trecho.z, m.brilho);
    });
  }

  function desenhar(tempo: number): void {
    if (externa) {
      posicionarExterna(cam, quadro, externa);
      cena.ajustar(cam, estado, tempo);
      atualizarMeteoros(tempo);
      satelites.ajustar(tempo, quadro);
      renderer.setRenderTarget(revelacao.alvo);
      renderer.render(mundo, semCamera);
      revelacao.revelar(renderer);
      return;
    }
    // o universo nunca fica parado: o planeta passa devagar por baixo mesmo sem ninguem mexer. A deriva comeca
    // viva (uns 4 pixels por segundo no chao de perto) e vai assentando ao longo de minutos, para o quadro nao
    // fugir da composicao; o que continua andando depois sao as nuvens, os raios, as estrelas e os satelites.
    const idade = tempo - comeco;
    const deriva = parado ? 0 : 0.026 * (1 - Math.exp(-idade / 75)) + 0.00002 * idade;
    posicionar(cam, quadro, parado && o.poseFixa != null ? o.poseFixa : estado.valor, deriva, espia.x, espia.y);
    cena.ajustar(cam, estado, tempo);
    atualizarMeteoros(tempo);
    satelites.ajustar(tempo, quadro);
    renderer.setRenderTarget(revelacao.alvo);
    renderer.render(mundo, semCamera);
    revelacao.revelar(renderer);
  }

  let fraseNaTela: ChaveFraseRegua | null | undefined;
  function trocarFrase(visivel: boolean): void {
    const f = visivel ? fraseDe(estado.valor) : null;
    if (f === fraseNaTela) return;
    fraseNaTela = f;
    for (const [chave, p] of Object.entries(o.frases)) p.toggleAttribute('data-vis', chave === f);
  }

  let antes = performance.now();
  let ligada = false;
  let vivo = true;
  let pedido = 0;
  let ultimoAlvo = -1;
  function passo(agora: number): void {
    if (!ligada || !vivo) return;
    const dt = Math.min(0.1, (agora - antes) / 1000);
    antes = agora;
    if (!parado && escala.medir(dt)) medirTela();
    const mexeu = avancarApagar(estado, dt, parado);
    // o olhar segue o ponteiro com peso (meio segundo de atraso)
    const k = 1 - Math.exp(-dt / (agora - soltouEm < 3000 ? 2.0 : 0.5));
    espia.x += (espia.alvoX - espia.x) * k;
    espia.y += (espia.alvoY - espia.y) * k;
    // as estrelas de perto andam até ~2,5% da tela a mais que as de longe (no sentido contrário ao olhar)
    // e, mesmo com o mouse parado, um balanço lento (o céu nunca fica uma foto parada); parado (prints), nada anda
    if (!parado) {
      const tb = agora / 1000;
      (cena.uniformes.uParalaxe.value as { set(x: number, y: number): void }).set(
        -espia.x * 0.05 + 0.006 * Math.sin(tb * 0.29), -espia.y * 0.035 + 0.004 * Math.sin(tb * 0.23 + 1.3));
    }
    // parado de verdade: so redesenha quando algo muda
    if (!parado || mexeu || sujo || estado.alvo !== ultimoAlvo) {
      desenhar(parado ? TEMPO_PARADO : agora / 1000);
      ultimoAlvo = estado.alvo;
      sujo = false;
    }
    trocarFrase(externa === null);
    pedido = requestAnimationFrame(passo);
  }

  // o primeiro quadro, ainda invisivel: quando a promessa resolver, ligar() nao mostra buraco
  avancarApagar(estado, 0, true);
  // Monta os shaders sem travar a pagina: a placa compila em paralelo (KHR_parallel_shader_compile). Antes disso
  // esta montagem parava a pagina inteira por 4 a 7 s numa placa integrada, no meio do filme da entrada, que roda
  // junto (2026-11-18). Compila para o alvo de faixa alta onde a cena e desenhada, senao compila de novo no quadro.
  try {
    if (cena.defines.PRONTO) {
      await pronto.preparar(renderer, cena.malha.geometry);
      o.passo?.('regua-preparar');
      await folga();
      o.passo?.('regua-folga-assar');
      pronto.assar(renderer);
      o.passo?.('regua-assar');
    }
    if (cena.defines.PRONTO && !pronto.valido(renderer)) {
      // o assar falhou: a Terra volta para a conta antiga, feita a cada quadro (mais pesada, mas certa)
      console.error('Astros: o pre-calculo da regua falhou; voltando para a conta a cada quadro.');
      delete cena.defines.PRONTO;
      (cena.malha.material as ShaderMaterialComDefines).needsUpdate = true;
    }
    const lf = cena.uniformes.uLuzFria.value as { x: number; y: number; z: number };
    luzAssada = { x: lf.x, y: lf.y, z: lf.z };
    if (compilando) await compilando;
    else {
      renderer.setRenderTarget(revelacao.alvo);
      await renderer.compileAsync(mundo, semCamera);
    }
    o.passo?.('regua-compilar');
  } catch (e) {
    console.warn('Astros: a montagem antecipada dos shaders da regua falhou; eles montam no primeiro quadro.', e);
  } finally {
    renderer.setRenderTarget(null);
  }
  // o primeiro desenho de verdade: no Windows o shader grande termina de montar aqui (~0,4 s)
  await folga();
  o.passo?.('regua-folga-desenho');
  desenhar(parado ? TEMPO_PARADO : comeco);
  o.passo?.('regua-desenho');

  // se a placa perder o contexto (aba em segundo plano num celular, driver reiniciado), a regua para
  o.tela.addEventListener('webglcontextlost', (ev) => {
    ev.preventDefault();
    vivo = false;
    ligada = false;
    o.aoPerderContexto?.();
  });

  // --- o que e pesado ou so aparece quando o olhar levanta chega depois, e troca de lugar com o leve
  const trocar = (papel: keyof TexturasDaCena, nova: Texture): void => {
    o.passo?.(`regua-troca-${papel}`);
    const velha = texturas[papel];
    texturas[papel] = nova;
    cena.receber({ [papel]: nova });
    if (velha && velha !== nova) velha.dispose();
    // um mapa de origem melhor chegou: o que depende dele e calculado de novo
    if (cena.defines.PRONTO && papel === 'nuvens') pronto.assar(renderer, ['nuvem']);
    if (cena.defines.PRONTO && papel === 'relevo') pronto.assar(renderer, ['relevo']);
    cena.medir(quadro, alturaPx, cena.uniformes.uPxTela.value as number);
    sujo = true;
  };
  // Quando: logo (pagina /regua), ou depois de `atrasoResto` ms (pagina do site, embutida): subir estas texturas para a
  // placa trava a pagina por meio segundo, e no meio do filme da entrada isso aparecia (2026-11-18). O site pede o
  // atraso para cair na travessia das nuvens. ligar() chama de qualquer jeito, se ainda nao tiver chamado.
  let soltar: () => void = () => {};
  const vez = new Promise<void>((r) => { soltar = r; });
  if (!o.atrasoResto) soltar(); else setTimeout(soltar, o.atrasoResto);
  const depois: Promise<void>[] = [
    vez.then(() => carregarTextura(nivel.nuvens4k ? 'nuvens-4k.webp' : 'nuvens-2k.webp', 'nuvens', registro, renderer, cinza)).then((t) => trocar('nuvens', t)),
    vez.then(() => carregarTextura(`via-lactea-${nivel.viaLactea}.webp`, 'viaLactea', registro, renderer)).then((t) => trocar('viaLactea', t)),
  ];
  if (nivel.relevoLonge) depois.push(vez.then(() => carregarTextura('relevo-2k.webp', 'relevo', registro, renderer, cinza)).then((t) => trocar('relevo', t)));
  if (nivel.luzes8k) depois.push(vez.then(() => carregarTextura('luzes-8k.webp', 'luzes', registro, renderer, cinza)).then((t) => trocar('luzes', t)));
  if (nivel.estrelas >= 2) {
    depois.push((async () => {
      await vez;
      estrelas.receber(await carregarDados('estrelas-b.bin', registro));
      sujo = true;
    })());
  }
  const completa = Promise.allSettled(depois).then((r) => {
    for (const x of r) if (x.status === 'rejected') console.warn('Astros: um arquivo da regua nao chegou.', x.reason);
    // desligada, ninguem redesenha: garante que o quadro guardado ja tem as texturas pesadas
    if (!ligada && vivo) desenhar(parado ? TEMPO_PARADO : performance.now() / 1000);
  });

  const gl = renderer.getContext();
  const lista = (v: { x: number; y: number; z: number }): [number, number, number] => [v.x, v.y, v.z];

  return {
    ligar() {
      if (ligada || !vivo) return;
      soltar();
      ligada = true;
      antes = performance.now();
      // a deriva (o planeta passando devagar) comeca a contar de quando a regua entra em cena
      comeco = antes / 1000;
      sujo = true;
      o.tela.style.visibility = 'visible';
      pedido = requestAnimationFrame(passo);
    },
    desligar() {
      ligada = false;
      cancelAnimationFrame(pedido);
      o.tela.style.visibility = 'hidden';
      trocarFrase(false);
    },
    get ligada() { return ligada; },
    apagar(valor, direto) {
      estado.alvo = Math.min(1, Math.max(0, valor));
      if (direto) estado.valor = estado.alvo;
      // desligada, nao ha quadro correndo: o estado vai direto para o valor pedido
      if (!ligada) {
        avancarApagar(estado, 0, true);
        sujo = true;
      }
    },
    camera() {
      const c = criarCamara();
      posicionar(c, quadro, 0, 0);
      const vertical = c.pos.clone().normalize();
      const norte = { x: -vertical.y * vertical.x, y: 1 - vertical.y * vertical.y, z: -vertical.y * vertical.z };
      const nN = Math.hypot(norte.x, norte.y, norte.z);
      // o rumo: a direcao do voo (tangente ao chao) medida a partir do norte, para leste
      const leste = { x: norte.y * vertical.z - norte.z * vertical.y, y: norte.z * vertical.x - norte.x * vertical.z, z: norte.x * vertical.y - norte.y * vertical.x };
      const r = quadro.rumo;
      const rumo = Math.atan2((r.x * leste.x + r.y * leste.y + r.z * leste.z) / nN, (r.x * norte.x + r.y * norte.y + r.z * norte.z) / nN);
      return {
        altitude: ALTITUDE,
        altitudeKm: ALTITUDE * 6371,
        embaixo: { lat: Math.asin(vertical.y) / GRAU, lon: Math.atan2(-vertical.z, vertical.x) / GRAU },
        rumoGraus: rumo / GRAU,
        inclinacaoGraus: Math.asin(-c.frente.dot(vertical)) / GRAU,
        lenteGraus: (2 * Math.atan(quadro.tg)) / GRAU,
        posicao: lista(c.pos), frente: lista(c.frente), cima: lista(c.cima), direita: lista(c.direita),
      };
    },
    poseEm(apaga) {
      const c = criarCamara();
      posicionar(c, quadro, apaga, 0);
      const v = c.pos.clone().normalize();
      const norte = new Vector3(-v.y * v.x, 1 - v.y * v.y, -v.y * v.z).normalize();
      const leste = new Vector3().crossVectors(norte, v);
      // o rumo: para onde a camera olha, deitado no chao, a partir do norte para leste (como em camera())
      const f = c.frente.clone().addScaledVector(v, -c.frente.dot(v)).normalize();
      return {
        lat: Math.asin(v.y) / GRAU, lon: Math.atan2(-v.z, v.x) / GRAU, altitudeKm: ALTITUDE * 6371,
        rumoGraus: Math.atan2(f.dot(leste), f.dot(norte)) / GRAU,
        inclinacaoGraus: Math.asin(-c.frente.dot(v)) / GRAU,
        lenteGraus: (2 * Math.atan(quadro.tg)) / GRAU,
      };
    },
    seguir(pose) {
      const soltou = externa !== null && pose === null;
      externa = pose;
      sujo = true;
      // a deriva comeca a contar de quando a regua passa a mandar na camera: o primeiro quadro dela e o de apaga 0;
      // e o olhar parte do eixo (sem o desvio do ponteiro guardado), indo ate ele devagar
      if (soltou) { comeco = performance.now() / 1000; espia.x = 0; espia.y = 0; soltouEm = performance.now(); }
    },
    veu(quanto, voo, raio, calor) {
      (cena.uniformes.uVeu.value as Vector4).set(quanto, voo, raio, calor);
      sujo = true;
    },
    completa,
    nivel: nivel.nome,
    relatorio() {
      const info = gl.getExtension('WEBGL_debug_renderer_info');
      return {
        nivel: nivel.nome,
        direto,
        placa: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'desconhecida',
        desenho: [gl.drawingBufferWidth, gl.drawingBufferHeight],
        arquivos: registro.arquivos,
        baixadoMB: totalBaixado(registro) / 1e6,
        texturasMB: memoriaDeTextura(registro) / 1e6,
        alvosMB: revelacao.memoria() / 1e6,
        estrelas: estrelas.pontos.geometry.drawRange.count,
      };
    },
    // Desenha n quadros seguidos esperando a placa terminar cada um; devolve o tempo medio em ms.
    // Ler um pixel de volta e o que obriga a placa a terminar (no Chrome, gl.finish nao espera).
    tempoDeQuadro(n, apaga) {
      const pixel = new Uint8Array(4);
      const esperarPlaca = (): void => {
        renderer.setRenderTarget(null);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      };
      estado.alvo = estado.valor = apaga;
      avancarApagar(estado, 0, true);
      desenhar(TEMPO_PARADO);
      esperarPlaca();
      const t0 = performance.now();
      for (let i = 0; i < n; i++) {
        desenhar(TEMPO_PARADO + i * 0.016);
        esperarPlaca();
      }
      return (performance.now() - t0) / n;
    },
    desmontar() {
      vivo = false;
      ligada = false;
      cancelAnimationFrame(pedido);
      observador.disconnect();
      if (comMouse) {
        removeEventListener('pointermove', aoMover);
        document.removeEventListener('pointerleave', aoSair);
      }
      for (const t of Object.values(texturas)) t?.dispose();
      renderer.dispose();
    },
  };
}
