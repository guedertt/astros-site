// O cursor do site da Astros (Guilherme, 2026-12-02: "mudar o cursor do mouse no nosso site, transformando em um
// circulo com um espiral em volta talvez meio transparente, isso voce pode colocar e depois vamos ajeitando certinho").
//
// Um ponto cheio no lugar exato do mouse e, em volta, uma espiral fina e meio transparente que gira devagar e segue o
// ponto com um atraso pequeno (uma mola criticamente amortecida: chega sem passar do ponto). Só com mouse de verdade
// (pointer: fine); no toque não existe cursor. Quem pediu menos movimento no sistema vê a espiral parada.
// Uso: ligarCursor() mostra e esconde o cursor do sistema; desligarCursor() devolve o do sistema.

const ESPIRAL = (() => {
  // espiral de Arquimedes de 1,75 volta, do raio 6 ao 15 (em unidades do desenho, 40 x 40)
  const pts: string[] = [];
  const voltas = 1.75, n = 90;
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = t * voltas * 2 * Math.PI, r = 6 + 9 * t;
    pts.push(`${(r * Math.cos(a)).toFixed(2)},${(r * Math.sin(a)).toFixed(2)}`);
  }
  return `M${pts.join(' L')}`;
})();

let raiz: HTMLDivElement | null = null;
let ligado = false;
const alvo = { x: -100, y: -100 }, ponto = { x: -100, y: -100 }, aro = { x: -100, y: -100 }, vel = { x: 0, y: 0 };
let antes = 0, laco = 0;

function montar(): HTMLDivElement {
  const d = document.createElement('div');
  d.className = 'astros-cursor';
  d.setAttribute('aria-hidden', 'true');
  d.innerHTML = `
    <svg class="astros-cursor-aro" viewBox="-20 -20 40 40" width="40" height="40"><path d="${ESPIRAL}" /></svg>
    <span class="astros-cursor-ponto"></span>`;
  const css = document.createElement('style');
  css.textContent = `
    html.astros-cursor-vivo, html.astros-cursor-vivo * { cursor: none !important; }
    .astros-cursor { position: fixed; left: 0; top: 0; width: 0; height: 0; pointer-events: none; z-index: 2147483000;
      opacity: 0; transition: opacity .35s ease; }
    .astros-cursor.vis { opacity: 1; }
    .astros-cursor-ponto { position: absolute; left: -3px; top: -3px; width: 6px; height: 6px; border-radius: 50%;
      background: #E6E1D6; box-shadow: 0 0 6px rgba(230,225,214,.35); }
    .astros-cursor-aro { position: absolute; left: -20px; top: -20px; overflow: visible; }
    .astros-cursor-aro path { fill: none; stroke: #E6E1D6; stroke-width: 1; stroke-linecap: round; opacity: .42;
      transform-origin: 0 0; animation: astros-espiral 9s linear infinite; }
    @keyframes astros-espiral { to { transform: rotate(360deg); } }
    @media (prefers-reduced-motion: reduce) { .astros-cursor-aro path { animation: none; } }`;
  document.head.append(css);
  document.body.append(d);
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    alvo.x = e.clientX; alvo.y = e.clientY;
    if (ponto.x < -50) { ponto.x = aro.x = alvo.x; ponto.y = aro.y = alvo.y; }
    if (ligado) d.classList.add('vis');
  }, { passive: true });
  document.documentElement.addEventListener('mouseleave', () => d.classList.remove('vis'));
  return d;
}

function quadro(agora: number): void {
  const dt = Math.min(0.05, antes ? (agora - antes) / 1000 : 0); antes = agora;
  // o ponto vai junto com o mouse; a espiral vem atrás numa mola (sem passar do ponto)
  ponto.x = alvo.x; ponto.y = alvo.y;
  const w = 22;
  vel.x += (w * w * (alvo.x - aro.x) - 2 * w * vel.x) * dt; aro.x += vel.x * dt;
  vel.y += (w * w * (alvo.y - aro.y) - 2 * w * vel.y) * dt; aro.y += vel.y * dt;
  if (raiz) {
    (raiz.lastElementChild as HTMLElement).style.transform = `translate3d(${ponto.x}px, ${ponto.y}px, 0)`;
    (raiz.firstElementChild as SVGElement).style.transform = `translate3d(${aro.x}px, ${aro.y}px, 0)`;
  }
  laco = ligado ? requestAnimationFrame(quadro) : 0;
}

/** Mostra o cursor da Astros (a partir de x, y, se dados) e esconde o do sistema. */
export function ligarCursor(x?: number, y?: number): void {
  if (!matchMedia('(pointer: fine)').matches) return;
  raiz ??= montar();
  if (x !== undefined && y !== undefined) { alvo.x = ponto.x = aro.x = x; alvo.y = ponto.y = aro.y = y; }
  ligado = true;
  document.documentElement.classList.add('astros-cursor-vivo');
  if (alvo.x > -50) raiz.classList.add('vis');
  if (!laco) { antes = 0; laco = requestAnimationFrame(quadro); }
}

/** Devolve o cursor do sistema. */
export function desligarCursor(): void {
  ligado = false;
  document.documentElement.classList.remove('astros-cursor-vivo');
  raiz?.classList.remove('vis');
}
