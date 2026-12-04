// O relogio do filme: o tempo da abertura e o scroll depois dela. Tambem le os parametros de URL que
// congelam um momento (para print e para conferir um plano sem assistir tudo):
//   ?t=7.5    para o relogio da abertura neste segundo
//   ?g=2.4    pula a abertura e fixa o scroll neste numero de telas
//   ?pular    pula a abertura e deixa o scroll livre
//   ?print    troca de frase sem transicao (o print pega o estado final)

import { clamp } from './util';
import { T_FIM, TELAS } from './roteiro';

export interface Relogio {
  /** Segundos de abertura ja corridos (para em T_FIM). */
  t: number;
  /** Telas de scroll, amaciadas. */
  g: number;
  /** Segundos desde o carregamento (para o que se mexe sozinho: tremor das luzes, superficie da estrela). */
  vivo: number;
  /** Verdadeiro quando um parametro de URL congelou o filme. */
  congelado: boolean;
  semTransicao: boolean;
  /** Ate onde a abertura pode correr enquanto as texturas pesadas nao chegam. */
  limite: number;
  avancar(dt: number): void;
}

export function criarRelogio(alturaDaTela: () => number): Relogio {
  const url = new URLSearchParams(location.search);
  const num = (k: string): number | null => (url.has(k) && url.get(k) !== '' ? parseFloat(url.get(k)!) : null);
  const tFixo = num('t');
  const gFixo = num('g');
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // quem pediu menos movimento nao assiste ao recuo: chega direto no planeta, e o scroll continua sendo dele
  const pular = url.has('pular') || gFixo !== null || (calmo && tFixo === null);

  const raiz = document.documentElement;
  history.scrollRestoration = 'manual';
  scrollTo(0, 0);

  let empurrao = 0; // rolar durante a abertura adianta o filme, em vez de nao fazer nada
  const empurra = (d: number) => { if (r.t < T_FIM) empurrao = Math.min(empurrao + Math.abs(d) * 0.004, 1.5); };
  let toqueY: number | null = null;
  addEventListener('wheel', (e) => empurra(e.deltaY), { passive: true });
  addEventListener('touchstart', (e) => { toqueY = e.touches[0]!.clientY; }, { passive: true });
  addEventListener('touchmove', (e) => { const y = e.touches[0]!.clientY; if (toqueY !== null) empurra((y - toqueY) * 2); toqueY = y; }, { passive: true });
  addEventListener('keydown', (e) => { if (['ArrowDown', 'PageDown', ' '].includes(e.key)) empurra(200); });

  const r: Relogio = {
    t: tFixo ?? (pular ? T_FIM : 0),
    g: gFixo ?? 0,
    vivo: 0,
    congelado: tFixo !== null || gFixo !== null,
    semTransicao: url.has('print') || tFixo !== null || gFixo !== null,
    limite: T_FIM,
    avancar(dt) {
      r.vivo += dt;
      if (tFixo !== null) r.t = Math.min(tFixo, r.limite);
      else if (!pular && r.t < T_FIM) {
        const extra = Math.min(empurrao, dt * 2.5);
        empurrao -= extra;
        r.t = Math.min(r.t + dt + extra, r.limite, T_FIM);
      }
      // a pagina so rola depois que o planeta chegou
      raiz.classList.toggle('abertura', r.t < T_FIM);
      if (gFixo !== null) r.g = gFixo;
      else {
        const alvo = r.t < T_FIM ? 0 : clamp(scrollY / alturaDaTela(), 0, TELAS);
        r.g += (alvo - r.g) * (1 - Math.exp(-dt * 7));
        if (Math.abs(alvo - r.g) < 1e-4) r.g = alvo;
      }
    },
  };
  return r;
}
