// Os tres niveis de qualidade e o que cada um corta. Um lugar so: quem quiser saber o custo de um nivel le aqui.
// A ordem de corte segue o que pesa mais e aparece menos: primeiro resolucao, depois amostras do ar,
// depois texturas grandes e quantidade de estrelas. O que faz a imagem (luz, cor, atmosfera, grao) fica em todos.

import type { WebGLRenderer } from 'three';
import { nomeDaPlaca, placaIntegrada } from '../placa';

export type NomeNivel = 'alto' | 'medio' | 'baixo';

export interface Nivel {
  nome: NomeNivel;
  /** Teto da densidade de pixels do desenho (a tela pode ter mais; o navegador estica). */
  dprMax: number;
  /** Teto de pixels desenhados por quadro, em milhoes (protege monitor 4K e 5K). */
  megapixels: number;
  /** Luzes das cidades: 4k (42 pontos por grau) em todos; o alto troca pela 8k depois do primeiro quadro. */
  luzes8k: boolean;
  /** Nuvens da regiao em 4k (o baixo fica na 2k). */
  nuvens4k: boolean;
  /** O recorte de perto das luzes em 4k (o baixo, feito para tela de celular, usa o de 2k). */
  pertoGrande: boolean;
  /** Relevo tambem fora do recorte de perto (a serra distante, ate o horizonte). */
  relevoLonge: boolean;
  /** Passos da busca do relevo: e ela que faz a serra tapar as luzes atras (0 = so desloca, sem tapar). */
  passosRelevo: number;
  /** Passos da busca das nuvens: e ela que da altura as torres (0 = a nuvem e uma manta sem altura). */
  passosNuvem: number;
  /** Passos da sombra comprida das nuvens no chao, no mar e umas nas outras. */
  passosSombra: number;
  /** Escalas de lampadas desenhadas de perto (1 = so as grandes; 2 = tambem as miudas). */
  lampadas: 1 | 2;
  /** Fatias de ar iluminado acima das cidades (a luz com volume). */
  fatiasAr: 1 | 2 | 3;
  /** Via Lactea: nenhuma faixa extra (so o ceu inteiro em 1k), faixa 4k ou faixa 8k. */
  viaLactea: '4k' | '8k';
  /** Arquivos de estrelas: 1 = ate magnitude 7 (15 mil), 2 = ate 8 (28 mil). */
  estrelas: 1 | 2;
  /** Amostras de luz por camada do clarao das cidades (sao 3 camadas). */
  amostrasClarao: number;
  /** A nuvem tem relevo e sombra propria na luz fria (2 leituras a mais do mapa de nuvens). */
  relevoNuvem: boolean;
  /** A nuvem fica acima do chao (paralaxe) e a cidade tem cor de lampada variada e cintila. */
  detalheFino: boolean;
  /** Passos do brilho que vaza (0 = sem bloom). Cada passo dobra a largura do halo. */
  bloom: number;
  /** Franja de cor nas bordas do quadro (lente). Desligada em todos desde 2026-11-18: partia as faiscas do mar em
   *  pontos roxos e verdes (o "brilho esquisito" da agua no print do Guilherme). */
  aberracao: boolean;
  /** Filtro anisotropico das texturas do planeta (nitidez perto do horizonte). */
  anisotropia: number;
}

export const NIVEIS: Record<NomeNivel, Nivel> = {
  alto: {
    // 3 milhoes de pixels: as nuvens com altura (quinta volta) custam caro por pixel; com 3,7 milhoes uma
    // tela retina de 1440x900 caia para 51 a 61 quadros por segundo numa RTX 3050 (medido).
    nome: 'alto', dprMax: 2, megapixels: 3.0, luzes8k: true, nuvens4k: true, viaLactea: '8k', estrelas: 2,
    pertoGrande: true, relevoLonge: true, passosRelevo: 6, passosNuvem: 6, passosSombra: 3, lampadas: 2, fatiasAr: 3,
    amostrasClarao: 5, relevoNuvem: true, detalheFino: true, bloom: 6, aberracao: false, anisotropia: 16,
  },
  medio: {
    nome: 'medio', dprMax: 1.5, megapixels: 2.6, luzes8k: false, nuvens4k: true, viaLactea: '4k', estrelas: 2,
    pertoGrande: true, relevoLonge: true, passosRelevo: 5, passosNuvem: 5, passosSombra: 3, lampadas: 1, fatiasAr: 2,
    amostrasClarao: 3, relevoNuvem: true, detalheFino: true, bloom: 5, aberracao: false, anisotropia: 8,
  },
  baixo: {
    nome: 'baixo', dprMax: 1, megapixels: 1.4, luzes8k: false, nuvens4k: false, viaLactea: '4k', estrelas: 1,
    pertoGrande: false, relevoLonge: false, passosRelevo: 0, passosNuvem: 0, passosSombra: 2, lampadas: 1, fatiasAr: 1,
    amostrasClarao: 2, relevoNuvem: false, detalheFino: false, bloom: 4, aberracao: false, anisotropia: 4,
  },
};

/** O que a placa deste aparelho aguenta, lido uma vez. */
export interface Capacidade {
  /** Maior lado de textura aceito. Cerca de 1 em 5 celulares Android para em 4096. */
  texturaMax: number;
  /** A placa desenha em meia precisao (16 bits por cor)? Sem isso nao ha faixa alta de brilho nem bloom. */
  meiaPrecisao: boolean;
  /** Placa integrada (notebook comum, celular): ver src/placa.ts. */
  integrada: boolean;
}

export function lerCapacidade(renderer: WebGLRenderer): Capacidade {
  const gl = renderer.getContext();
  return {
    texturaMax: gl.getParameter(gl.MAX_TEXTURE_SIZE) as number,
    // no WebGL2 a meia precisao como alvo de desenho vem por uma destas duas extensoes; alguns celulares
    // nao tem nenhuma e falham calados (tela preta) se o codigo nao conferir
    meiaPrecisao: gl.getExtension('EXT_color_buffer_float') !== null || gl.getExtension('EXT_color_buffer_half_float') !== null,
    integrada: placaIntegrada(nomeDaPlaca(gl)),
  };
}

/** Escolhe o nivel de partida. `pedido` vem de ?nivel= e vence, menos onde a placa nao aceita. */
export function escolherNivel(cap: Capacidade, pedido: string | null): Nivel {
  let nome: NomeNivel;
  if (pedido === 'alto' || pedido === 'medio' || pedido === 'baixo') nome = pedido;
  else if (cap.texturaMax <= 4096) nome = 'baixo';
  else {
    // sem medidor de quadros ainda (ticket 03): parte de medio no celular e de alto no computador
    const celular = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;
    // placa integrada (2026-11-18, Intel Iris Xe a 1920x1080): alto 43 a 66 ms por quadro, medio 52 a 65 ms,
    // baixo 18 a 25 ms. So o baixo anda; a escala dinamica (src/placa.ts) cuida do resto.
    nome = cap.integrada ? 'baixo' : celular ? 'medio' : 'alto';
  }
  const nivel = { ...NIVEIS[nome] };
  // limites duros da placa valem para qualquer nivel, inclusive o pedido pela URL
  if (cap.texturaMax < 8192) {
    nivel.luzes8k = false;
    nivel.viaLactea = '4k';
  }
  return nivel;
}
