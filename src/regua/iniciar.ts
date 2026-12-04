// Liga a regua na pagina /regua: e a mesma regua embutivel (embutir.ts), comandada pelo scroll desta pagina.
//
// Enderecos para conferir sem interagir:
//   ?apaga=0 | 0.5 | 1   congela o estado (e o tempo: dois prints do mesmo endereco saem iguais)
//   ?nivel=alto|medio|baixo   forca o nivel de qualidade
//   ?semhdr   forca o caminho dos aparelhos sem meia precisao (sem faixa alta nem bloom)
//   ?medir    expoe window.__regua, com os numeros do relatorio (peso, memoria, tempo de quadro)
//   ?marcar   desenha um anel em volta de cada satelite (para provar num print onde eles estao)
//   ?mascara  desenha so terra branca e mar preto (para medir quanto da terra esta coberto de luz)

import { apagarDoScroll } from './apagar';
import { montarRegua } from './embutir';
import type { ChaveFraseRegua } from '../textos/regua';

export interface ElementosDaRegua {
  tela: HTMLCanvasElement;
  frases: Record<ChaveFraseRegua, HTMLElement>;
}

/** Quem pediu menos movimento ve a camera parada neste ponto do caminho (Terra embaixo, ceu em cima). */
const POSE_PARADA = 0.5;

export async function iniciarRegua(el: ElementosDaRegua): Promise<void> {
  const url = new URLSearchParams(location.search);
  const pedido = url.get('apaga');
  const congelado = pedido === null ? null : Math.min(1, Math.max(0, Number.parseFloat(pedido) || 0));
  const menosMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const raiz = document.documentElement;

  // estado congelado pela URL: as frases aparecem sem transicao (o print nao pode pegar a frase no meio)
  if (congelado !== null) raiz.classList.add('regua-sem-transicao');

  const regua = await montarRegua({
    tela: el.tela,
    frases: el.frases,
    nivel: url.get('nivel'),
    parado: congelado !== null || menosMovimento,
    // quem pediu menos movimento nao assiste a camera viajar: ela fica parada, e so o apagar segue o scroll
    poseFixa: menosMovimento && congelado === null ? POSE_PARADA : null,
    apagaInicial: congelado ?? 0,
    semHdr: url.has('semhdr'),
    mascara: url.has('mascara'),
    marcar: url.has('marcar'),
    // se a placa perder o contexto, a pagina volta para as frases paradas em vez de ficar com uma tela preta
    aoPerderContexto: () => raiz.classList.remove('regua-viva', 'regua-pronta'),
  });

  if (congelado === null) {
    const doScroll = (): void => {
      const curso = raiz.scrollHeight - innerHeight;
      regua.apagar(apagarDoScroll(curso > 0 ? scrollY / curso : 0));
    };
    addEventListener('scroll', doScroll, { passive: true });
    addEventListener('resize', doScroll);
    doScroll();
  }
  regua.ligar();
  raiz.classList.add('regua-pronta');
  void regua.completa.then(() => raiz.classList.add('regua-completa'));

  if (url.has('medir')) {
    Object.assign(window, { __regua: { tudo: regua.completa, relatorio: regua.relatorio, tempoDeQuadro: regua.tempoDeQuadro } });
  }
}
