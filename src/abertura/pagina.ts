// A página da abertura nova (/abertura): o site falso, a passagem para o túnel, o túnel, o filme pré-renderizado (do
// monitor até as nuvens, pelo scroll) e a Terra. Tirado de src/pages/abertura.astro em 2026-12-02 para a checagem de
// tipos (tsc) ler o código: dentro do .astro ela não lia, e um nome repetido passou.
import { HalfFloatType, WebGLRenderTarget } from 'three';
import { criarPassagem, LARGURA, ROLADO, type Retangulo, type Versao } from './passagem';
import { criarFilme } from './filme';
import { ligarCursor } from '../cursor';
import { criarEscala } from '../placa';
import { montarRegua, type ReguaMontada } from '../regua/embutir';
import { DURACAO, LIGA, poseDaSubida, RAIOS, raioDe, veuDaSubida, type PoseDaRegua } from '../regua/subida';
import { destinoDaRegua, type Destino } from '../sites/caminho';
import type { ChaveFraseRegua } from '../textos/regua';

const params = new URLSearchParams(location.search);
// ?medir: as paradas longas (segundo, ms) ficam em window.__longas (scripts/medir.mjs as lê)
if (params.has('medir') && 'PerformanceObserver' in window) {
  const longas: [number, number][] = ((window as unknown as { __longas: [number, number][] }).__longas = []);
  new PerformanceObserver((l) => { for (const e of l.getEntries()) longas.push([+(e.startTime / 1000).toFixed(1), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true });
}
// a escolhida (Guilherme, 2026-11-25: "a do cursor ficou legal") é a B; A e C seguem no botão para comparar
const versao: Versao = (['a', 'b', 'c'] as const).find((v) => v === params.get('v')) ?? 'b';
const auto = params.has('auto');
const congelado = params.has('t') ? Number(params.get('t')) : null;
document.querySelector(`.ab-versoes a[data-v="${versao}"]`)?.setAttribute('aria-current', 'page');
// (2026-12-02) a saída do quarto: A pela janela, B atravessando o teto (para o Guilherme comparar)
const saidaEscolhida = params.get('saida') === 'b' ? 'b' : 'a';
document.querySelector(`.ab-versoes a[data-s="${saidaEscolhida}"]`)?.setAttribute('aria-current', 'page');
document.querySelectorAll<HTMLAnchorElement>('.ab-versoes a[data-v]').forEach((a) => { a.href = `?v=${a.dataset.v}&saida=${saidaEscolhida}`; });
document.querySelectorAll<HTMLAnchorElement>('.ab-versoes a[data-s]').forEach((a) => { a.href = `?v=${versao}&saida=${a.dataset.s}`; });
const deNovo = document.getElementById('ab-de-novo') as HTMLAnchorElement | null;   // (só na conferência, /abertura)
if (deNovo) deNovo.href = `?v=${versao}&saida=${saidaEscolhida}`;

const ceu = document.getElementById('ab-ceu') as HTMLCanvasElement;
const tela = document.getElementById('ab-3d') as HTMLCanvasElement;
const site = document.getElementById('ab-site') as HTMLIFrameElement;

// ---------- a tela de carregamento (2026-12-02, Guilherme: "se achar que uma tela de carregando ajudaria na questao
// da experiencia do usuario, pra dar tempo do site carregar tudo [...] uma especie de estrela e quando carregar a
// pessoa tem que clicar nela e ela explode e preenche a tela mostrando o site fake"). Ela cobre a página desde o
// primeiro instante; por baixo chegam o site falso, as fotos e texturas do túnel (e os programas da placa) e o vídeo
// do filme (a parte grande, lida aos pedaços). Pronta, a estrela pede o clique; o clique estoura a estrela, a luz
// dela enche a tela e o branco vira o site falso. ?semCarregar pula; ?auto entra sozinha quando fica pronta.
const carregando = document.getElementById('ab-carregando') as HTMLElement | null;
const estrela = document.getElementById('ab-estrela') as HTMLButtonElement | null;
let entrou = !carregando;
const partes = { fontes: 0, site: 0, passagem: 0, filme: 0 };
const PESOS: Record<keyof typeof partes, number> = { fontes: 0.05, site: 0.15, passagem: 0.3, filme: 0.5 };
let liberada = false, saindo = false;
function progredir(): void {
  if (!carregando) return;
  let p = 0;
  for (const k of Object.keys(partes) as (keyof typeof partes)[]) p += PESOS[k] * partes[k];
  const fio = document.getElementById('ab-car-fio');
  if (fio) fio.style.transform = `scaleX(${Math.min(1, p).toFixed(3)})`;
  if (!liberada && p >= 0.999) liberar();
}
function liberar(): void {
  if (!carregando || liberada) return;
  liberada = true;
  const toque = matchMedia('(hover: none)').matches;
  (document.getElementById('ab-car-texto') as HTMLElement).textContent = toque ? 'Toque na estrela.' : 'Clique na estrela.';
  carregando.classList.add('pronta');
  if (estrela) { estrela.disabled = false; estrela.focus({ preventScroll: true }); }
  if (params.has('auto')) setTimeout(entrar, 250);
}
function entrar(): void {
  if (!carregando || !estrela || saindo) return;
  saindo = true;
  // quanto a luz da estrela precisa crescer para a parte branca dela cobrir a janela inteira
  const r = estrela.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const longe = Math.max(Math.hypot(cx, cy), Math.hypot(innerWidth - cx, cy), Math.hypot(cx, innerHeight - cy), Math.hypot(innerWidth - cx, innerHeight - cy));
  carregando.style.setProperty('--enche', String(Math.ceil((longe / (0.5 * r.width * 0.5)) * 1.1)));
  carregando.classList.add('explode');
  // (2026-12-03) a Terra começa a montar já, por baixo da explosão (que é só CSS e não engasga): o começo dela trava a
  // página ~0,5 s (medido), e a compilação do shader grande (~8 s, sem travar) termina enquanto a pessoa passa pelo
  // site falso, pelo túnel e pelo filme. Antes ela começava no meio do filme e quem rolava direto esperava na nuvem.
  montarTerra();
  const fim = matchMedia('(prefers-reduced-motion: reduce)').matches ? 550 : 1850;
  setTimeout(() => { carregando.remove(); entrou = true; }, fim);
}
if (carregando) {
  if (params.has('semCarregar')) { carregando.remove(); entrou = true; }
  else {
    estrela?.addEventListener('click', entrar);
    document.fonts?.ready.then(() => { partes.fontes = 1; progredir(); });
    if (site.contentDocument?.readyState === 'complete' && site.contentWindow?.location.href !== 'about:blank') partes.site = 1;
    site.addEventListener('load', () => { partes.site = 1; progredir(); }, { once: true });
    // nada pode prender a pessoa aqui: se algo não chegar em 30 s, a estrela libera com o que tiver
    setTimeout(() => { if (!liberada) { for (const k of Object.keys(partes) as (keyof typeof partes)[]) partes[k] = 1; progredir(); } }, 30000);
  }
}
const cursor = document.getElementById('ab-cursor') as unknown as SVGElement;
const frase = document.getElementById('ab-frase') as HTMLElement;
if (versao !== 'c') frase.classList.add('ab-baixa');

// o céu atrás: estrelas miúdas, de brilhos diferentes (aparece quando a página sai)
function pintarCeu(): void {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  ceu.width = (innerWidth + 48) * dpr; ceu.height = (innerHeight + 48) * dpr;
  const g = ceu.getContext('2d')!;
  g.fillStyle = '#000'; g.fillRect(0, 0, ceu.width, ceu.height);
  let s = 5; const r = (): number => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  for (let i = 0; i < 900; i++) {
    const b = Math.pow(r(), 3);
    g.fillStyle = `rgba(${r() < .2 ? '255,224,196' : r() < .3 ? '200,220,255' : '255,255,255'},${.25 + .75 * b})`;
    const t = (.6 + 1.4 * b) * dpr;
    g.fillRect(r() * ceu.width, r() * ceu.height, t, t);
  }
}
pintarCeu();
// (2026-12-02, Guilherme: "quando mexa o mouse as estrelas do fundo se mexam suavemente juntas") o fundo de estrelas
// anda até 18 px para o lado oposto do mouse, numa mola lenta (chega devagar, sem passar)
const paralaxe = { alvoX: 0, alvoY: 0, x: 0, y: 0, vx: 0, vy: 0 };
const olharMouse = (e: PointerEvent): void => {
  paralaxe.alvoX = (e.clientX / innerWidth - 0.5) * -36;
  paralaxe.alvoY = (e.clientY / innerHeight - 0.5) * -36;
  // (2026-12-03, noite) a poeira de luz do túnel em volta do ponteiro (src/abertura/passagem.ts, V_POEIRA)
  passagem?.ponteiro(e.clientX, e.clientY);
};
addEventListener('pointermove', olharMouse, { passive: true });
function moverEstrelas(dt: number): void {
  const w = 2.4;
  paralaxe.vx += (w * w * (paralaxe.alvoX - paralaxe.x) - 2 * w * paralaxe.vx) * dt; paralaxe.x += paralaxe.vx * dt;
  paralaxe.vy += (w * w * (paralaxe.alvoY - paralaxe.y) - 2 * w * paralaxe.vy) * dt; paralaxe.y += paralaxe.vy * dt;
  ceu.style.transform = `translate3d(${paralaxe.x.toFixed(2)}px, ${paralaxe.y.toFixed(2)}px, 0)`;
}

const raiz = document.documentElement;
raiz.classList.add('sites-viva');
const passagem = criarPassagem(tela, versao);
passagem.pronto.then(() => { partes.passagem = 1; progredir(); });
passagem.usarCeu(ceu);
const ASPECTO_TELA = 16 / 9;

// ---------- (2026-12-02) o filme pré-renderizado: do monitor até as nuvens (src/abertura/filme.ts), na mesma tela do
// túnel. ?saida=a|b: a saída do quarto (A, pela janela; B, atravessando o teto). A versão: o forte (1920x1080) em
// tela grande com memória; o fraco (1280x720) em tela pequena, pouca memória ou rede lenta (?filme=forte|fraco força).
const saida = params.get('saida') === 'b' ? 'b' : 'a';
const rede = (navigator as unknown as { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
const memoria = (navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 8;
const versaoFilme: 'forte' | 'fraco' = params.get('filme') === 'forte' || params.get('filme') === 'fraco'
  ? (params.get('filme') as 'forte' | 'fraco')
  : (screen.width * devicePixelRatio < 1400 || memoria <= 4 || rede?.saveData || /2g|3g/.test(rede?.effectiveType ?? '') ? 'fraco' : 'forte');
// ?filmeTeste: um filme sintético (scripts/abertura/filme-teste.mjs) para testar o player sem o render
const raizFilme = params.has('filmeTeste') ? '/ativos/filme-teste' : '/ativos/filme';
let filme = criarFilme(passagem.renderer, saida, versaoFilme, raizFilme, (f) => { partes.filme = Math.max(partes.filme, 0.9 * f); progredir(); });
let filmePronto = false;
// o filme aquece (filme.aquecer) junto com o túnel, ao abrir; se ele terminar de carregar depois, aquece ao terminar
let aquecido = false;
const esperarFilme = (f: typeof filme): void => {
  f.pronto.then(() => { filmePronto = true; partes.filme = 1; progredir(); if (aquecido) f.aquecer(); }).catch((e) => {
    // a saída B ainda pode não ter sido renderizada: volta para a A
    if (f === filme && saida === 'b') {
      console.warn('Astros: a saída B não carregou; segue com a A.', e);
      filme = criarFilme(passagem.renderer, 'a', versaoFilme, raizFilme);
      filme.medir(innerWidth, innerHeight);
      esperarFilme(filme);
    } else console.warn('Astros: o filme não carregou; a abertura fica no túnel.', e);
  });
};
esperarFilme(filme);
// o túnel dentro do monitor: uma textura do tamanho com que a tela aparece (cresce e encolhe em degraus de 64 px)
const rtTunel = new WebGLRenderTarget(256, 144, { type: HalfFloatType });
function ajustarTunel(px: number): void {
  const w = Math.min(Math.max(256, Math.ceil(px / 64) * 64), Math.max(256, tela.width));
  // cresce na hora; encolhe só quando sobra muito: trocar o tamanho realoca a textura e redesenha o túnel nela (um
  // quadro pesado). Ela já nasce do tamanho da janela (ao abrir, abaixo), então a saída da tela não realoca, e no
  // trecho automático (a tela vai de 100% a ~68% da janela) também não.
  if (w > rtTunel.width || w < rtTunel.width * 0.55) rtTunel.setSize(w, Math.round(w / ASPECTO_TELA));
}

// a resolução que se ajusta à placa (mira 22 ms por quadro; nunca abaixo de 60% da resolução da tela)
const escalaPlaca = criarEscala(22, 0.6);
let escala = 1;
function medir(): void {
  escala = innerWidth / LARGURA;
  site.style.transform = `scale(${escala})`;
  document.documentElement.classList.add('ab-medido');
  site.style.height = `${innerHeight / escala}px`;
  passagem.medir();
  filme.medir(innerWidth, innerHeight);
}
medir();
addEventListener('resize', () => { medir(); pintarCeu(); passagem.usarCeu(ceu); });

await passagem.pronto;
// aquece o desenho do túnel dentro do monitor (a textura e as estrelas): sem isso a 1ª vez travava (2026-11-26); a
// textura já no tamanho da janela (o tamanho que ela tem na saída da tela) e o filme junto (2026-12-02)
ajustarTunel(tela.width);
passagem.aquecerTela(rtTunel, ASPECTO_TELA);
passagem.desenhar(0);
// o filme numa folga à parte: junto com o túnel, os dois somavam um bloco só, mais longo, ao abrir
const aquecerFilme = (): void => { filme.aquecer(); aquecido = true; };
if ('requestIdleCallback' in window) requestIdleCallback(aquecerFilme, { timeout: 1500 });
else setTimeout(aquecerFilme, 200);
if (site.contentDocument?.readyState !== 'complete' || site.contentWindow?.location.href === 'about:blank') {
  await new Promise((ok) => site.addEventListener('load', ok, { once: true }));
}
const win = site.contentWindow as Window;
const doc = site.contentDocument as Document;
// é um site de mentira: os links não levam a lugar nenhum
doc.addEventListener('click', (e) => e.preventDefault());
// na B a pessoa rola à vontade (2026-11-26); só a C precisa da página parada no topo
if (versao === 'c') doc.documentElement.style.overflow = 'hidden';

// ---------- a Terra (src/regua): montada por baixo e desligada; liga nas nuvens, no fim do filme
const telaRegua = document.getElementById('regua-tela') as HTMLCanvasElement;
const frasesRegua = {} as Record<ChaveFraseRegua, HTMLElement>;
document.querySelectorAll<HTMLElement>('.regua-frase').forEach((p) => { frasesRegua[p.dataset.frase as ChaveFraseRegua] = p; });
let regua: ReguaMontada | null = null;
let fimTerra: Destino | null = null;
const marca = (o: string): void => { if (params.has('medir')) ((window as unknown as { __marcas?: string[] }).__marcas ??= []).push(`${o} ${(performance.now() / 1000).toFixed(1)}`); };
let terraPedida = false;
// (2026-12-02, Guilherme: "na hora que sai do monitor ta travando bastante") a Terra monta enquanto o filme corre, e
// cada passo pesado dela trava a página de ~0,1 a ~0,4 s (subir uma textura grande, o cálculo de uma vez, o primeiro
// desenho). Esses passos só acontecem com a pessoa parada (o quadro assentado) ou já dentro da nuvem fechada, onde
// uma travada não aparece; baixar e decodificar os arquivos segue em paralelo, fora da página.
// (2026-12-03, noite; Guilherme: "pode fazer isso do tranco de 0,5") Parada não basta: logo depois do trecho automático
// a pessoa está parada olhando o quarto, e o túnel no monitor está vivo; os passos da Terra (~1,2 s somados, medidos)
// travavam o túnel bem ali. Agora eles esperam a pessoa parar com o monitor fora da tela (da fachada em diante a imagem
// parada é um quadro do filme, imóvel: a travada não aparece) ou a nuvem fechar.
function folgaDaTerra(): Promise<void> {
  return new Promise((ok) => {
    const ver = (): void => {
      const parada = fase === 'rolar' && tempo - ultimoRolar > 0.45 && Math.abs(atual.vf) < 0.3 && Math.abs(atual.vu) < 0.01
        && (filme.telaPx(atual.f) <= 2 || !filme.telaAparece());
      const naNuvem = fase === 'rolar' && atual.f >= filme.dados.quadros - 3;
      if (parada || naNuvem) ok(); else setTimeout(ver, 80);
    };
    ver();
  });
}
function montarTerra(): void {
  if (terraPedida) return;
  terraPedida = true;
  marca('terra-comeca');
  // as texturas pesadas da Terra sobem para a placa só quando ela liga (ligar() as chama), dentro do branco da nuvem:
  // ali um engasgo de meio segundo não aparece; durante o filme, aparecia
  montarRegua({ tela: telaRegua, frases: frasesRegua, nivel: params.get('nivel'), parado: false, atrasoResto: 3600000, folga: folgaDaTerra, passo: marca })
    .then((r) => { regua = r; fimTerra = destinoDaRegua(r.camera()); marca('terra-pronta'); })
    .catch((e) => console.warn('Astros: a Terra não montou.', e));
}

let tempo = 0;
let trocouEm = -1;    // a página real saiu e a foto (ou os pedaços) tomou o lugar
let soltouEm = -1;    // a página foi de vez: daqui corre o resto (frase, túnel)
const trocar = (): void => { trocouEm = tempo; site.classList.add('ab-fora'); };
// a página foi de vez: daqui em diante é o nosso site, com o cursor da Astros (src/cursor.ts)
const soltar = (): void => { if (soltouEm < 0) { soltouEm = tempo; ligarCursor(mx >= 0 ? mx : undefined, my >= 0 ? my : undefined); } };

// ---------- A: rolar normalmente; ao chegar em ROLADO, a página se solta e continuar rolando a puxa para trás
let puxado = 0, ultimoPuxao = 0;
if (versao === 'a') {
  win.addEventListener('scroll', () => {
    if (trocouEm >= 0 || win.scrollY < ROLADO - 1) return;
    win.scrollTo(0, ROLADO);
    passagem.trocarPorFoto('rolado');
    trocar();
    puxado = .06; passagem.puxar(puxado); ultimoPuxao = tempo;
  });
  addEventListener('wheel', (e) => {
    if (trocouEm < 0 || soltouEm >= 0) return;
    puxado = Math.min(1, puxado + Math.max(0, e.deltaY) / 1400);
    ultimoPuxao = tempo;
    if (puxado > .2) { passagem.puxar(1); soltar(); } else passagem.puxar(puxado);
  }, { passive: true });
  addEventListener('keydown', (e) => {
    if (trocouEm < 0 && ['ArrowDown', ' ', 'PageDown'].includes(e.key)) win.scrollBy({ top: 160, behavior: 'smooth' });
    else if (trocouEm >= 0 && soltouEm < 0) { passagem.puxar(1); soltar(); }
  });
}

// ---------- B: no primeiro gesto (mexer o mouse, rolar, clicar), o cursor da pessoa é "tomado": some o de verdade,
// entra um desenhado no mesmo lugar e com a mesma cara, e ele vai sozinho até "Orçamento grátis", passa por cima,
// clica, e a página recua (Guilherme, 2026-11-25: "ele vai pegar o meu cursor mesmo e levar pra orcamento")
// (2026-11-25, Guilherme: "quero que de uns 2 segundos pra que o mouse se movimente sozinho caso a pessoa faça uma
// interação") depois do primeiro gesto o mouse ainda é da pessoa por 2 s; aí é tomado de onde estiver
// (2026-12-01: "o tempo que a pessoa pode mexer no inicio tem que diminuir pela metade") 2 -> 1 s
const ESPERA = 1;
let cursorEm = -1, chegaEm = 0, pegarEm = -1;
// (2026-11-26: "quero que a pessoa consiga rolar pra baixo no site fake, porem se a pessoa rolar pra baixo e mexer no
// mouse, ele tem que rolar pra cima de volta e clicar no botao de orçamento") rolar não dispara: mexer ou clicar sim.
// Quem só rola (sem mexer o mouse) é pego depois de ROLANDO s.
const ROLANDO = 3;   // (2026-12-01: pela metade, como a ESPERA; era 6)
const agendar = (espera = ESPERA): void => { if (pegarEm < 0 || tempo + espera < pegarEm) pegarEm = tempo + espera; };
let y0 = 0, subir = 0;     // de onde a página volta para o topo, e em quanto tempo
let mx = -1, my = -1;                       // onde o mouse de verdade está (px da janela)
const de = { x: 0, y: 0 }, para = { x: 0, y: 0 }, curva = { x: 0, y: 0 };
const cta = doc.querySelector('.nav .cta') as HTMLElement;
// a seta com a cara do sistema: no Windows é branca com contorno preto; no resto, preta com contorno branco
if (/Win/i.test(navigator.platform || navigator.userAgent)) {
  const seta = cursor.querySelector('path') as SVGPathElement;
  seta.setAttribute('fill', '#fff'); seta.setAttribute('stroke', '#000');
}
const semCursor = (d: Document, sim: boolean): void => {
  let el = d.getElementById('ab-sem-cursor');
  if (sim && !el) { el = d.createElement('style'); el.id = 'ab-sem-cursor'; el.textContent = '*{cursor:none!important}'; d.head.append(el); }
  if (!sim) el?.remove();
};
function comecarCursor(): void {
  if (cursorEm >= 0 || trocouEm >= 0) return;
  cursorEm = tempo;
  // se a pessoa rolou, primeiro a página sobe de volta ao topo (como alguém rolando para cima), e o botão é medido
  // onde vai estar quando ela chegar lá
  y0 = win.scrollY;
  subir = y0 > 2 ? Math.min(1.4, .45 + y0 / 2500) : 0;
  const r = cta.getBoundingClientRect();
  para.x = (r.left + r.width * .44) * escala; para.y = (r.top + y0 + r.height * .56) * escala;
  if (mx >= 0) { de.x = mx; de.y = my; } else { de.x = innerWidth * .56; de.y = innerHeight * .74; }
  // uma curva leve para um lado, proporcional à distância (mão de gente não anda em linha reta)
  const dx = para.x - de.x, dy = para.y - de.y, dist = Math.hypot(dx, dy) || 1;
  curva.x = (de.x + para.x) / 2 - (dy / dist) * dist * .12; curva.y = (de.y + para.y) / 2 + (dx / dist) * dist * .12;
  chegaEm = .18 + subir + Math.min(1.5, .55 + dist / 1500);
  semCursor(document, true); semCursor(doc, true);
  cursor.style.transition = 'none'; cursor.style.opacity = '1';
  cursor.style.transform = `translate(${de.x}px, ${de.y}px)`;
}
function andarCursor(): void {
  if (cursorEm < 0 && pegarEm >= 0 && tempo >= pegarEm) comecarCursor();
  if (cursorEm < 0) return;
  const t = tempo - cursorEm;
  // segura um instante (foi "pego"); se a página estava rolada, ela sobe até o topo; então o cursor anda com
  // aceleração de mão e freia em cima do botão
  if (subir > 0 && trocouEm < 0) {
    const q = Math.min(1, Math.max(0, (t - .18) / subir));
    win.scrollTo(0, y0 * (1 - q * q * (3 - 2 * q)));
  }
  const inicio = .18 + subir;
  const k = Math.min(1, Math.max(0, (t - inicio) / (chegaEm - inicio)));
  const m = k * k * k * (k * (k * 6 - 15) + 10);
  const x = (1 - m) * (1 - m) * de.x + 2 * (1 - m) * m * curva.x + m * m * para.x;
  const y = (1 - m) * (1 - m) * de.y + 2 * (1 - m) * m * curva.y + m * m * para.y;
  cursor.style.transform = `translate(${x}px, ${y}px)`;
  const sobre = t - chegaEm;
  cta.style.filter = sobre > -.05 && trocouEm < 0 ? 'brightness(.86)' : '';
  cta.style.transform = sobre > .45 && sobre < .58 ? 'scale(.965)' : '';
  if (sobre > .66 && trocouEm < 0) {
    cta.style.filter = ''; cta.style.transform = '';
    passagem.trocarPorFoto('topo');
    trocar();
    passagem.puxar(1);
    soltar();
    // o cursor desenhado some e o de verdade volta onde a pessoa deixou o mouse
    cursor.style.transition = ''; cursor.style.opacity = '0';
    semCursor(document, false);
  }
}
if (versao === 'b') {
  const naBarra = (e: Event): boolean => !!(e.target as Element | null)?.closest?.('.ab-versoes');
  const onde = (e: Event, deDentro: boolean): void => {
    if (!('clientX' in e)) return;
    const p = e as MouseEvent;
    mx = p.clientX * (deDentro ? escala : 1); my = p.clientY * (deDentro ? escala : 1);
  };
  // mexer agenda (2 s); clicar toma na hora (Guilherme, 2026-11-26: "se clicar, ele ja assume o controle, nao
  // precisa esperar o tempo")
  for (const ev of ['pointermove', 'pointerdown'] as const) {
    const espera = ev === 'pointerdown' ? 0 : ESPERA;
    doc.addEventListener(ev, (e) => { onde(e, true); agendar(espera); }, { passive: true });
    addEventListener(ev, (e) => { if (naBarra(e) || !entrou) return; onde(e, false); agendar(espera); }, { passive: true });
  }
  // rolar (roda ou teclado) é livre; só marca o relógio de quem nunca mexe o mouse
  const rolando = (e: Event): void => {
    if (!entrou) return;
    // depois de pego, ninguém rola mais: a página está voltando ao topo sozinha
    if (cursorEm >= 0) { e.preventDefault(); return; }
    agendar(ROLANDO);
  };
  doc.addEventListener('wheel', (e) => { onde(e, true); rolando(e); }, { passive: false });
  doc.addEventListener('keydown', rolando);
  addEventListener('keydown', rolando);
}

// ---------- C: ao rolar, a página se desmonta, uma fileira de cada vez; os pedaços viram telas do túnel
let ultimaSolta = -1;
function fileiras(): Retangulo[][] {
  const alto = innerHeight / escala;
  const R = (sel: string): DOMRect => (doc.querySelector(sel) as HTMLElement).getBoundingClientRect();
  const nav = R('.nav'), logo = R('.nav .logo'), links = R('.nav .links'), botao = R('.nav .cta');
  const textos = ['.hero h1', '.hero .l', '.hero .bts'].map(R);
  const esq = Math.min(...textos.map((r) => r.left)) - 28, dir = Math.max(...textos.map((r) => r.right)) + 28;
  const corte = R('.hero .l').top - 14;
  const cartoes = [...doc.querySelectorAll('.fx-cards .card')].map((e) => e.getBoundingClientRect());
  const cTopo = Math.min(...cartoes.map((r) => r.top)) - 10, cBase = Math.max(...cartoes.map((r) => r.bottom)) + 16;
  const rotulo = R('.fx-logos span');
  const fila = (y0: number, y1: number, xs: number[]): Retangulo[] => {
    y0 = Math.max(0, y0); y1 = Math.min(alto, y1);
    if (y1 - y0 < 6) return [];
    return xs.slice(0, -1).map((x, i) => ({ x, y: y0, w: xs[i + 1] - x, h: y1 - y0 }));
  };
  const meios = cartoes.slice(1).map((r, i) => (cartoes[i].right + r.left) / 2);
  const lista = [
    fila(0, nav.bottom, [0, (logo.right + links.left) / 2, (links.right + botao.left) / 2, LARGURA]),
    fila(nav.bottom, corte, [0, esq, dir, LARGURA]),
    fila(corte, cTopo, [0, esq, dir, LARGURA]),
    fila(cTopo, cBase, [0, ...meios, LARGURA]),
    fila(cBase, alto, [0, rotulo.right + 40, LARGURA]),
  ].filter((f) => f.length);
  lista[lista.length - 1].push({ x: LARGURA - 110, y: alto - 110, w: 110, h: 110, wa: true });
  return lista;
}
function desmontar(): void {
  if (trocouEm < 0) {
    passagem.desmontar(fileiras());
    trocar();
  }
  if (tempo - ultimaSolta < .22 || soltouEm >= 0) return;
  ultimaSolta = tempo;
  if (!passagem.soltarProxima()) soltar();
}
if (versao === 'c') {
  for (const ev of ['wheel', 'pointerdown', 'keydown'] as const) doc.addEventListener(ev, desmontar);
  addEventListener('wheel', desmontar, { passive: true });
  addEventListener('keydown', desmontar);
}

// ---------- depois que a página sai (em segundos desde que ela foi de vez): a frase no universo; o túnel acende em
// volta, do perto para o longe; a câmera começa a recuar pelo corredor
const atrasoFrase = versao === 'c' ? 1.6 : 1.0;
// (2026-12-02, Guilherme: "no tunel a camera se movimenta pra tras lentamente, quando sai do pc ela ta super rapida,
// tem que ter uma transicao de velocidade [...] voce pode escolher o que acha melhor") o recuo começa parado e
// acelera o tempo todo até a saída da tela (TROCA_RECUO): é ali que ele é mais rápido. Na saída, o filme recua do
// monitor no mesmo ritmo aparente e freia até parar com o monitor no meio; o túnel, dentro da tela, desacelera
// para um passo lento (LENTO) enquanto a pessoa decide rolar.
const INICIO_RECUO = 3.6, TROCA_RECUO = 4.2, VELOCIDADE = 2.6, LENTO = 0.8, TAU_LENTO = 1.6;
function depois(): void {
  const u = trocouEm < 0 ? 0 : Math.min(1, (tempo - trocouEm) / 1.6);
  passagem.universo(u * u * (3 - 2 * u));
  ceu.style.opacity = String(u);
  if (soltouEm < 0) return;
  const t = tempo - soltouEm;
  frase.toggleAttribute('data-vis', t > atrasoFrase && t < atrasoFrase + 2.6);
  passagem.tunel.aparecer(Math.max(0, t - (atrasoFrase + 2.2)));
  passagem.desvioCamera.set(0, 0, recuo(Math.max(0, t - (atrasoFrase + INICIO_RECUO))));
}
function recuo(r: number): number {
  // até a saída: velocidade em curva suave (0 -> VELOCIDADE, sem tranco nas pontas)
  const x = Math.min(1, r / TROCA_RECUO);
  let p = VELOCIDADE * TROCA_RECUO * (x * x * x - (x * x * x * x) / 2);
  // depois: cai em exponencial até LENTO
  if (r > TROCA_RECUO) {
    const s = r - TROCA_RECUO;
    p += LENTO * s + (VELOCIDADE - LENTO) * TAU_LENTO * (1 - Math.exp(-s / TAU_LENTO));
  }
  // bem longe assenta devagar, antes do fim do corredor (z = 70)
  const P0 = 40, S = 12;
  if (p > P0) p = P0 + S * (1 - Math.exp(-(p - P0) / S));
  return p;
}

// ---------- o filme: trecho automático (da tela cheia até o monitor no meio) e depois o scroll
type Fase = 'tunel' | 'auto' | 'rolar';
let fase: Fase = 'tunel';
let autoEm = -1;
// o curso do scroll (em alturas de tela): o filme, a subida até a Terra e o apagar das cidades (o .ab-rolagem tem a
// soma disto + uma tela; montarPesos acerta a altura dele)
const ROLA_TERRA = 2.2, ROLA_APAGAR = 4.8;
let rolaFilme = 8;
// (2026-12-02, tarde; Guilherme: "demora muito pra subir pras nuvens, pode ser linear, scrolla sai do quarto, sobe,
// cidade de cima, ja sobe com o scroll passa pelas nuvens") o scroll é distribuído pelo quanto a imagem muda de um
// quadro para o outro (camera.json "ritmo", de blender/filme/ritmo.py): cada pixel de scroll mexe a imagem mais ou
// menos o mesmo tanto, do quarto às nuvens. VISUAL_POR_TELA é esse tanto por altura de tela (o passo que o quarto já
// tinha); onde a câmera quase não anda (a cidade de cima), PISO_RITMO garante um momento curto, sem parar o scroll.
// Antes a parada lá em cima pesava 2,6x e ocupava 43% do scroll do filme.
const VISUAL_POR_TELA = 2.4, PISO_RITMO = 0.006;
// (2026-12-03, noite; Guilherme: "parece que tem que scrollar muito pra subir pela cidade [...] tem que arrumar o tanto
// que a pessoa tem que scrollar pra navegar nessa introducao") da fachada para cima (a subida sobre a cidade até as
// nuvens) cada pixel de scroll anda quase o dobro: o trecho pede 45% menos scroll. O quarto e a janela ficam como
// estavam.
const CIDADE_DE = 140, CIDADE_PESO = 0.55;
let pesos: number[] = [];
// o relógio do véu de nuvem (segundos de voo) por quadro do filme: o mesmo passo por pixel de scroll que o véu tem na
// subida da Terra (DURACAO - LIGA em ROLA_TERRA telas), para a nuvem não mudar de ritmo quando o filme acaba
let vooPorQuadro = 0.08;
function montarPesos(): void {
  const d = filme.dados, a = d.auto[1];
  const peso = (i: number): number => (d.ritmo ? Math.max(PISO_RITMO, d.ritmo[i] ?? 0) * (i >= CIDADE_DE ? CIDADE_PESO : 1) : i >= d.parada[0] && i < d.parada[1] ? 2.6 : 1);
  pesos = [0];
  for (let i = a; i < d.quadros - 1; i++) pesos.push(pesos[pesos.length - 1] + peso(i));
  const total = pesos[pesos.length - 1] || 1;
  pesos = pesos.map((x) => x / total);
  // sem o ritmo (camera.json antigo): o curso de antes, 8 telas
  rolaFilme = d.ritmo ? total / VISUAL_POR_TELA : 8;
  const quadrosPorTelaNoFim = total / rolaFilme / peso(d.quadros - 2);
  vooPorQuadro = (DURACAO - LIGA) / ROLA_TERRA / quadrosPorTelaNoFim;
  (document.querySelector('.ab-rolagem') as HTMLElement).style.height = `${((rolaFilme + ROLA_TERRA + ROLA_APAGAR + 1) * 100).toFixed(1)}lvh`;
}
function quadroDaRolagem(x: number): number {
  const a = filme.dados.auto[1];
  let lo = 0, hi = pesos.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (pesos[m] <= x) lo = m; else hi = m; }
  const k = (x - pesos[lo]) / Math.max(1e-9, pesos[hi] - pesos[lo]);
  return a + lo + Math.min(1, Math.max(0, k));
}
// o que o scroll pede agora, e o que está na tela (seguindo o pedido numa mola: chega sem tranco e sem passar)
const alvo = { f: 0, u: 0, apagar: 0 };
// a velocidade máxima da subida da Terra (u por segundo; ver o uso) e a do apagar das cidades depois dela
const VMAX_SUBIDA = params.has('semLimite') ? Infinity : 0.3;   // (?semLimite: sem limite, para comparar)
const VMAX_APAGAR = params.has('semLimite') ? Infinity : 0.3;
// os raios da nuvem: quando cada um disparou (segundos da página; -1 = ainda não)
const raioDisparado: number[] = RAIOS.map(() => -1);
let tVeuAntes = -1e9;
const atual = { f: 0, vf: 0, u: 0, vu: 0, s: 0, vs: 0, apagar: 0 };
// de 0 (segue o scroll) a 1 (no quadro inteiro mais perto): ver "assentar" no quadro()
let assento = 0;
const semAssentar = params.has('semAssentar');
// conferência: ?f=104.5 prende o filme nesse quadro (contínuo: entre dois, mostra a mistura) para tirar print
const quadroFixo = params.has('f') ? Number(params.get('f')) : null;
// conferência: ?u=0.6 prende a subida da Terra (0 a 1) e, acima de 1, o apagar (?u=1.3 = subida inteira e apagar 0,3)
const subidaFixa = params.has('u') ? Number(params.get('u')) : null;
function lerRolagem(): void {
  if (quadroFixo !== null) { alvo.f = quadroFixo; alvo.u = 0; alvo.apagar = 0; return; }
  if (subidaFixa !== null) { alvo.f = filme.dados.quadros - 1; alvo.u = Math.min(1, subidaFixa); alvo.apagar = Math.max(0, Math.min(1, subidaFixa - 1)); return; }
  const H = innerHeight, y = scrollY;
  const yF = rolaFilme * H, yT = ROLA_TERRA * H, yA = ROLA_APAGAR * H;
  const n = filme.dados.quadros - 1;
  if (y <= yF) { alvo.f = quadroDaRolagem(y / yF); alvo.u = 0; alvo.apagar = 0; }
  else if (y <= yF + yT) { alvo.f = n; alvo.u = (y - yF) / yT; alvo.apagar = 0; }
  else { alvo.f = n; alvo.u = 1; alvo.apagar = Math.min(1, (y - yF - yT) / yA); }
}
// o símbolo de rolar: aparece com a pessoa parada; some (rápido) quando ela rola; não aparece no fim
const dica = document.getElementById('ab-dica') as HTMLElement;
let ultimoRolar = 0;
addEventListener('scroll', () => { if (fase !== 'rolar') return; ultimoRolar = tempo; dica.classList.remove('vis'); lerRolagem(); }, { passive: true });
const topo = document.querySelector('.sites-topo') as HTMLElement;
let quadrosAuto = 0, atrasadosAuto = 0;
function entrarRolagem(): void {
  if (params.has('medir')) console.log(`trecho automático: ${atrasadosAuto} de ${quadrosAuto} quadros da tela mostraram um quadro do filme atrasado`);
  fase = 'rolar';
  montarPesos();
  raiz.classList.add('ab-rolando');
  scrollTo(0, 0);
  lerRolagem();
  atual.f = filme.dados.auto[1]; atual.vf = 0;
  ultimoRolar = tempo;
  topo.toggleAttribute('data-vis', true);
}
function mola(x: number, v: number, alvoX: number, w: number, dt: number, vMax = Infinity): [number, number] {
  v += (w * w * (alvoX - x) - 2 * w * v) * dt;
  v = Math.max(-vMax, Math.min(vMax, v));
  return [x + v * dt, v];
}
// a Terra pelo scroll: liga quando a subida começa (u > 0) e desliga se a pessoa voltar para o filme. `veuAgora` é o
// véu deste quadro, o mesmo que o filme recebe.
let quadrosLigada = 0;
// (2026-12-03, noite; Guilherme: "ele da uma travada [...] como se tivesse segurando o scroll e depois passa rapido pra
// frente"; "é uma travada de animação mesmo") A subida foi desenhada para frear até parar no quadro da frase (curvas
// suaves no fim), e o apagar começa andando pela órbita em velocidade constante: rolando sem parar, a câmera parava e
// arrancava. No último trecho da subida (u de EMENDA0 a 1) a pose vai se misturando com o caminho do apagar
// continuado para trás (regua.poseEm com apagar negativo, no mesmo passo que o scroll vai ter depois): na emenda a
// câmera já anda para a frente na velocidade do apagar, e nada para.
const EMENDA0 = 0.6;
function poseNaEmenda(u: number, subida: PoseDaRegua, r: ReguaMontada): PoseDaRegua {
  if (u <= EMENDA0) return subida;
  const k = Math.min(1, (u - EMENDA0) / (1 - EMENDA0)), w = k * k * (3 - 2 * k);
  const apagar = r.poseEm((u - 1) * (ROLA_TERRA / ROLA_APAGAR));
  const giro = ((apagar.rumoGraus - subida.rumoGraus + 540) % 360) - 180;
  return {
    lat: subida.lat + (apagar.lat - subida.lat) * w, lon: subida.lon + (apagar.lon - subida.lon) * w,
    altitudeKm: subida.altitudeKm + (apagar.altitudeKm - subida.altitudeKm) * w,
    rumoGraus: subida.rumoGraus + giro * w,
    inclinacaoGraus: subida.inclinacaoGraus + (apagar.inclinacaoGraus - subida.inclinacaoGraus) * w,
    lenteGraus: subida.lenteGraus + (apagar.lenteGraus - subida.lenteGraus) * w,
  };
}
function terra(u: number, veuAgora: [number, number, number, number]): number {
  if (!regua || !fimTerra) return 0;
  const t = LIGA + u * (DURACAO - LIGA);
  if (u <= 1e-4) {
    if (regua.ligada) { regua.desligar(); raiz.classList.remove('regua-viva', 'regua-pronta'); }
    return 0;
  }
  if (!regua.ligada) {
    regua.apagar(0);
    regua.seguir(poseDaSubida(t, fimTerra));
    regua.veu(...veuAgora);
    regua.ligar();
    raiz.classList.add('regua-viva', 'regua-pronta');
    telaRegua.style.transition = 'none';
    quadrosLigada = 0;
  }
  quadrosLigada++;
  if (t < DURACAO - 1e-3) { regua.seguir(poseNaEmenda(u, poseDaSubida(t, fimTerra), regua)); regua.veu(...veuAgora); }
  else { regua.seguir(null); regua.veu(0, 0, 0, 0); regua.apagar(atual.apagar, true); }
  // (2026-12-02, Guilherme: "quando ele passa pelas nuvens da pra ver uma transicao estranha também, parece que tem
  // meio que um corte") o filme e a Terra desenham a MESMA nuvem (GLSL_VEU, mesmo uVeu): a Terra entra por cima do
  // filme no começo da subida (até u = 0,05), quando a nuvem ainda cobre ~95% do quadro nos dois; o que troca por
  // baixo dela (a cidade pela Terra) não aparece. Os dois primeiros quadros depois de ligar ficam invisíveis: o
  // canvas da Terra ainda mostra o último desenho dela até o primeiro quadro novo.
  const k = quadrosLigada < 3 ? 0 : Math.min(1, Math.max(0, u / 0.05));
  const cob = k * k * (3 - 2 * k);
  telaRegua.style.opacity = String(cob);
  return cob;
}

// conferência: ?auto faz o gesto da versão sozinho
let gestoAuto = false;
function gesto(): void {
  if (!auto || gestoAuto || tempo < .5 || !entrou) return;
  gestoAuto = true;
  if (versao === 'a') {
    win.scrollTo({ top: ROLADO, behavior: 'smooth' });
    const puxa = (): void => { if (trocouEm >= 0) { passagem.puxar(1); soltar(); } else setTimeout(puxa, 100); };
    setTimeout(puxa, 900);
  } else if (versao === 'b') comecarCursor();
  else { desmontar(); const mais = (): void => { if (soltouEm < 0) { ultimaSolta = -1; desmontar(); setTimeout(mais, 700); } }; setTimeout(mais, 700); }
}

// ?gpu (medida; 2026-12-03, noite): o tempo de placa de cada parte do desenho do filme (consulta de tempo da WebGL),
// em window.__gpu: [parte, f, ms]. scripts/abertura/medir-filme.mjs resume por trecho. Foi o que mostrou que o
// desenho em si custava pouco (3-15 ms) e que a travada estava fora dele (o decodificador da placa).
const glx = passagem.renderer.getContext() as WebGL2RenderingContext;
const extGpu = params.has('gpu') ? glx.getExtension('EXT_disjoint_timer_query_webgl2') : null;
const pendGpu: { q: WebGLQuery; nome: string; f: number }[] = [];
const gpuMs: [string, number, number][] = ((window as unknown as { __gpu: [string, number, number][] }).__gpu = []);
function medirGpu<T>(nome: string, f: number, fn: () => T): T {
  if (!extGpu) return fn();
  const q = glx.createQuery() as WebGLQuery;
  glx.beginQuery(extGpu.TIME_ELAPSED_EXT, q);
  const r = fn();
  glx.endQuery(extGpu.TIME_ELAPSED_EXT);
  pendGpu.push({ q, nome, f });
  return r;
}
function colherGpu(): void {
  if (!extGpu) return;
  for (let i = pendGpu.length - 1; i >= 0; i--) {
    const p = pendGpu[i];
    if (!glx.getQueryParameter(p.q, glx.QUERY_RESULT_AVAILABLE)) continue;
    if (!glx.getParameter(extGpu.GPU_DISJOINT_EXT)) gpuMs.push([p.nome, +p.f.toFixed(2), +(glx.getQueryParameter(p.q, glx.QUERY_RESULT) / 1e6).toFixed(2)]);
    glx.deleteQuery(p.q);
    pendGpu.splice(i, 1);
  }
}
(window as unknown as { __temGpu: boolean }).__temGpu = !!extGpu;

const t0 = performance.now();
let antesQuadro = -1;
const quadro = (agora: number): void => {
  const real = (agora - t0) / 1000;
  tempo = congelado !== null ? Math.min(real, congelado) : real;
  const dt = antesQuadro < 0 ? 0 : Math.min(0.05, (agora - antesQuadro) / 1000); antesQuadro = agora;
  moverEstrelas(dt);
  if (escalaPlaca.medir(dt)) {
    // (2026-12-02, Guilherme: "a qualidade do quarto e da cidade ta bem estranha, parece que ta com um blur") no túnel a
    // resolução da página inteira se ajusta à placa; no filme a página fica sempre na resolução cheia (é um vídeo:
    // baixar a resolução só borrava a imagem) e o ajuste vale só para o túnel dentro do monitor (ajustarTunel)
    if (fase === 'tunel') passagem.escalar(escalaPlaca.valor);
    filme.medir(innerWidth, innerHeight);
  }
  gesto();
  // A: se a pessoa parou de puxar no meio, a página termina de sair sozinha
  if (versao === 'a' && trocouEm >= 0 && soltouEm < 0 && tempo - ultimoPuxao > 1.2) { passagem.puxar(1); soltar(); }
  // C: depois do primeiro gesto, o resto se desmonta sozinho no seu ritmo (rolar adianta)
  if (versao === 'c' && trocouEm >= 0 && soltouEm < 0 && tempo - ultimaSolta > .75) desmontar();
  andarCursor();
  depois();
  // a saída da tela: quando o recuo chega a TROCA_RECUO e o primeiro grupo de quadros do filme (0 a 8: um quadro-chave
  // a cada 8) já está decodificado. Não pedir mais que isso: a versão forte guarda só até o quadro 10 em volta do
  // começo (Decodificador.manter), e esperar o 12 deixava a abertura presa no túnel (achado no teste de 2026-12-02).
  const r = soltouEm < 0 ? -1 : tempo - soltouEm - (atrasoFrase + INICIO_RECUO);
  const comecoPronto = (): boolean => filmePronto && filme.prontosEm(0, Math.min(8, filme.dados.auto[1]));
  if (fase === 'tunel' && r >= TROCA_RECUO && comecoPronto()) {
    fase = 'auto'; autoEm = tempo;
    passagem.escalar(1);
    marca('saida-da-tela');
  }
  // enquanto o túnel corre, o filme já decodifica o começo
  if (fase === 'tunel' && filmePronto && soltouEm >= 0) filme.pedir(0, 1);
  if (fase === 'tunel' && params.has('medir')) {
    (window as unknown as { __abertura: unknown }).__abertura = {
      fase, r: +r.toFixed(2), filmePronto, prontos: comecoPronto(),
    };
  }
  if (fase === 'tunel') {
    passagem.desenhar(tempo);
  } else {
    let f: number, direcao = 1;
    if (fase === 'auto') {
      f = (tempo - autoEm) * filme.dados.fps;
      if (f >= filme.dados.auto[1]) { f = filme.dados.auto[1]; entrarRolagem(); }
    } else {
      const antes = atual.f;
      // o filme e a subida da Terra se revezam, e a troca acontece sempre dentro da nuvem fechada (o mesmo véu nos
      // dois): a subida só anda com o filme no fim, e o filme só volta com a subida no zero. Sem isso, uma volta
      // rápida do planeta para a cidade levava os dois juntos, e a Terra sumia por cima do quarto em vez de dentro da
      // nuvem (achado no teste de 2026-12-02).
      const nFim = filme.dados.quadros - 1;
      const alvoF = atual.u > 0 ? nFim : alvo.f;
      // e se a Terra ainda está montando, a subida espera dentro da nuvem fechada (antes, sem ela, o véu acabava e
      // aparecia a cidade lá de cima, limpa)
      const alvoU = atual.f < nFim - 0.5 || !regua || !fimTerra ? 0 : alvo.u;
      [atual.f, atual.vf] = mola(atual.f, atual.vf, alvoF, 5.5, dt);
      // (2026-12-03, noite; Guilherme: "a transicao de quando voce ve o mundo de cima e passa pra frente [...] está
      // literalmente um corte e ele vai pra frente do nada") a subida endireita o olhar ~49 graus, gira 30 e sobe de 80
      // a ~500 km; um giro de roda fazia isso em meio segundo (~90 graus/s: lia como corte). Agora a subida tem
      // velocidade máxima (VMAX_SUBIDA): o scroll ainda manda, mas a câmera anda no máximo ~25 graus/s, e um gesto
      // grande vira um movimento contínuo de ~3 s.
      // (2026-12-03, noite; Guilherme: "depois dessa parte onde ele vai mais pra frente na terra vista de cima, ele da
      // uma travada [...] como se tivesse segurando o scroll e depois passa rapido pra frente") a subida e o apagar são
      // um caminho só, com uma mola e uma velocidade máxima: antes a subida freava até parar no fim (a mola chegando
      // em u = 1) enquanto o scroll já ia adiantado no apagar; na troca, a Terra corria atrás do apagar acumulado.
      // Agora a câmera passa pela emenda andando, e o apagar começa do zero, contínuo.
      const alvoS = alvoU * ROLA_TERRA + (alvoU >= 1 ? alvo.apagar * ROLA_APAGAR : 0);
      // (a velocidade máxima passa da da subida para a do apagar devagar, na primeira tela do apagar: sem degrau)
      const kv = Math.min(1, Math.max(0, (atual.s - ROLA_TERRA) / 1.2));
      const vMax = VMAX_SUBIDA * ROLA_TERRA + (VMAX_APAGAR * ROLA_APAGAR - VMAX_SUBIDA * ROLA_TERRA) * kv * kv * (3 - 2 * kv);
      [atual.s, atual.vs] = mola(atual.s, atual.vs, alvoS, 5.5, dt, vMax);
      // a subida que volta a quase nada zera de vez (ainda dentro da nuvem fechada: não aparece) e libera o filme
      if (alvoS === 0 && atual.s < 0.004 * ROLA_TERRA) { atual.s = 0; atual.vs = 0; }
      atual.u = Math.min(1, Math.max(0, atual.s / ROLA_TERRA));
      atual.vu = atual.s < ROLA_TERRA ? atual.vs / ROLA_TERRA : 0;
      atual.apagar = Math.min(1, Math.max(0, (atual.s - ROLA_TERRA) / ROLA_APAGAR));
      f = atual.f;
      direcao = atual.f >= antes ? 1 : -1;
      const parado = tempo - ultimoRolar > 1.4, noFim = alvo.apagar >= 0.999;
      dica.classList.toggle('vis', parado && !noFim);
      // a Terra monta (o fim dela trava a página ~0,5 s) quando a pessoa para de rolar e a imagem assenta: ali o
      // congelamento não aparece; quem rola sem parar, ela monta antes do meio do filme mesmo assim
      if (!terraPedida && ((tempo - ultimoRolar > 0.7 && Math.abs(atual.vf) < 0.4) || atual.f > filme.dados.quadros * 0.45)) montarTerra();
    }
    filme.pedir(f, direcao);
    // a nuvem: o relógio dela anda com o filme (negativo antes do fim: a chegada por baixo) e segue na subida da Terra
    let cobertura = 0;
    if (fase === 'rolar') {
      const tVeu = LIGA + (atual.f - (filme.dados.quadros - 1)) * vooPorQuadro + Math.max(0, atual.u) * (DURACAO - LIGA);
      const veuAgora = veuDaSubida(tVeu);
      // (2026-12-03, noite; Guilherme: "se voce scrolla muito o trovao parece só um pisca na tela") o raio acende quando
      // a câmera passa pelo ponto dele (subindo) e dura o tempo dele de verdade (~0,7 s), por mais rápido que role
      for (let i = 0; i < RAIOS.length; i++) if (tVeuAntes < RAIOS[i][0] && tVeu >= RAIOS[i][0]) raioDisparado[i] = tempo;
      tVeuAntes = tVeu;
      veuAgora[2] = raioDisparado.reduce((m, em, i) => (em < 0 ? m : Math.max(m, raioDe(tempo - em, RAIOS[i][1]))), 0);
      filme.veu(...veuAgora);
      cobertura = terra(Math.max(0, atual.u), veuAgora);
    } else filme.veu(0, 0, 0, 0);
    if (params.has('medir')) {
      // (a câmera da Terra, quando ela está ligada: inclinação, rumo e altitude, para medir a subida)
      const tSub = LIGA + atual.u * (DURACAO - LIGA);
      const c = !regua?.ligada || !fimTerra ? null : tSub < DURACAO - 1e-3 ? poseNaEmenda(atual.u, poseDaSubida(tSub, fimTerra), regua) : regua.poseEm(atual.apagar);
      (window as unknown as { __abertura: unknown }).__abertura = { fase, f: +f.toFixed(2), u: +atual.u.toFixed(3), apagar: +atual.apagar.toFixed(3), vu: +atual.vu.toFixed(3), dt: +dt.toFixed(4), cobertura: +cobertura.toFixed(3), terra: !!regua,
        cam: c ? [+c.inclinacaoGraus.toFixed(3), +c.rumoGraus.toFixed(3), +c.altitudeKm.toFixed(2), +c.lat.toFixed(4), +c.lon.toFixed(4)] : null };
    }
    // assentar (2026-12-03): parada entre dois quadros, a mistura mostrava os dois ao mesmo tempo (imagem dupla). Com a
    // pessoa parada, a imagem vai em ~0,2 s para o quadro inteiro mais perto; ao voltar a rolar, segue o scroll de novo.
    // O monitor usa o mesmo quadro (o túnel não escorrega). (2026-12-03, tarde) Vale em todo o filme: parado, o que
    // aparece é sempre um quadro do render, inteiro (Guilherme: "o quarto ainda tem blur [...] só quando to olhando
    // pela janela"; ali o plano alinhava a fachada e dobrava o quarto). (?semAssentar: sem isso, para comparar)
    if (fase === 'rolar' && !semAssentar && quadroFixo === null) {
      const quieto = tempo - ultimoRolar > 0.2 && Math.abs(atual.vf) < 0.25;
      assento = quieto ? Math.min(1, assento + dt / 0.2) : Math.max(0, assento - dt / 0.08);
    } else assento = 0;
    const fv = f + (Math.round(f) - f) * assento * assento * (3 - 2 * assento);
    colherGpu();
    if (cobertura < 1) {
      // o túnel ao vivo na tela do monitor, só quando ela aparece
      const px = filme.telaPx(fv);
      let tunel = null;
      const m0 = performance.now();
      // (2026-12-03, noite) atrás da parede (vista de fora, da fachada para cima) a tela nem aparece: o túnel não é
      // desenhado (a tela continua sendo desenhada, barata, para a placa contar se ela voltou a aparecer)
      if (px > 2) {
        if (filme.telaAparece()) { ajustarTunel(px * escalaPlaca.valor); medirGpu('tunel', fv, () => passagem.desenharNaTela(tempo, rtTunel, ASPECTO_TELA)); }
        tunel = rtTunel.texture;
      }
      const m1 = performance.now();
      const mostrado = medirGpu('filme', fv, () => filme.desenhar(fv, tunel));
      if (fase === 'auto') { quadrosAuto++; if (mostrado !== Math.floor(f)) atrasadosAuto++; }
      // ?medir: o quadro que de fato apareceu (outro que o pedido = o decodificador atrasado; scripts/abertura/medir-filme.mjs)
      if (params.has('medir')) Object.assign((window as unknown as { __abertura: object }).__abertura, { mostrado, fv: +fv.toFixed(3) });
      const m2 = performance.now();
      if (params.has('medir') && fase === 'auto' && m2 - m0 > 30) console.log(`quadro do filme ${f.toFixed(1)}: túnel ${(m1 - m0).toFixed(0)} ms, filme ${(m2 - m1).toFixed(0)} ms (tela ${px.toFixed(0)} px)`);
    }
  }
  requestAnimationFrame(quadro);
};
ceu.style.opacity = '0';
requestAnimationFrame(quadro);
