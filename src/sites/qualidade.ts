// Os tres niveis de qualidade e o que cada um corta. Um lugar so: quem quiser saber o custo de um nivel le aqui.
// A ordem de corte segue o que pesa mais e aparece menos: primeiro resolucao, depois quantidade de coisas
// pequenas (copas, cones de luz, sombras), depois o tamanho das texturas. O que faz a imagem (luz, cor,
// nevoa, brilho) fica em todos.

import type { WebGLRenderer } from 'three';
import { nomeDaPlaca, placaIntegrada } from '../placa';

export type NomeNivel = 'alto' | 'medio' | 'baixo';

export interface Nivel {
  nome: NomeNivel;
  /** Teto da densidade de pixels do desenho (a tela pode ter mais; o navegador estica). */
  dprMax: number;
  /** Teto de pixels desenhados por quadro, em milhoes (protege monitor 4K e 5K). */
  megapixels: number;
  /** Quanto da cidade de perto vira modelo 3D: raio em torno do ponto de interesse (m). 0 = so o chao pintado. */
  raioCidade: number;
  /** Arvores (copas deformadas) em 3D. */
  arvores: boolean;
  /** Cone de luz no ar embaixo de cada poste. */
  cones: boolean;
  /** Sombra projetada de casa e arvore. */
  sombras: boolean;
  /** Carros parados em 3D (alem dos que andam). */
  carros: boolean;
  /** Pontos de luz dos postes de longe: 1 = todos, 2 = metade (a grade e raleada). */
  raleio: 1 | 2;
  /** Duas camadas de nuvem (profundidade) ou uma. */
  camadasNuvem: 1 | 2;
  /** Lado maior da textura de cada site no desenho (px); o site no celular usa a mesma conta. */
  texturaSite: number;
  /** Luzes e nuvens reais: 4k/2k ou 2k/2k. */
  luzes4k: boolean;
  /** Passos do brilho (bloom): cada passo e uma meia-resolucao a mais; o brilho vira meia resolucao no baixo. */
  bloomMeia: boolean;
  anisotropia: number;
  /** Amostras do antisserrilhado (MSAA) do desenho em faixa alta: 4, 2 ou 0. Caro em placa integrada. */
  amostras: number;
  /** A coroa de construcoes simples em volta do miolo detalhado (1 = ate ~2,6 km para os lados e ~4,8 km a frente;
   *  0 = nenhuma, so o chao pintado). */
  longe: number;
}

// (2026-11-25, Guilherme: a cidade "parecendo video de IA generico": brilho e nevoa demais) o cone de luz no ar embaixo
// de cada poste saiu de todos os niveis: era o halo de sonho que denunciava; de noite sem neblina ele nao se ve.
export const NIVEIS: Record<NomeNivel, Nivel> = {
  alto: {
    nome: 'alto', dprMax: 2, megapixels: 3.7, raioCidade: 1, arvores: true, cones: false, sombras: true, carros: true,
    raleio: 1, camadasNuvem: 2, texturaSite: 1440, luzes4k: true, bloomMeia: false, anisotropia: 16, amostras: 4, longe: 1,
  },
  medio: {
    nome: 'medio', dprMax: 1.5, megapixels: 2.4, raioCidade: 0.72, arvores: true, cones: false, sombras: false, carros: true,
    raleio: 1, camadasNuvem: 2, texturaSite: 1024, luzes4k: true, bloomMeia: true, anisotropia: 8, amostras: 2, longe: 0.85,
  },
  baixo: {
    nome: 'baixo', dprMax: 1, megapixels: 1.2, raioCidade: 0.45, arvores: false, cones: false, sombras: false, carros: false,
    raleio: 2, camadasNuvem: 1, texturaSite: 512, luzes4k: false, bloomMeia: true, anisotropia: 4, amostras: 0, longe: 0.6,
  },
};

/** O que a placa deste aparelho aguenta, lido uma vez. */
export interface Capacidade {
  texturaMax: number;
  /** A placa desenha em meia precisao (16 bits por cor)? Sem isso nao ha brilho. */
  meiaPrecisao: boolean;
  /** Placa integrada (notebook comum, celular): ver src/placa.ts. */
  integrada: boolean;
}

export function lerCapacidade(renderer: WebGLRenderer): Capacidade {
  const gl = renderer.getContext();
  return {
    texturaMax: gl.getParameter(gl.MAX_TEXTURE_SIZE) as number,
    meiaPrecisao: gl.getExtension('EXT_color_buffer_float') !== null || gl.getExtension('EXT_color_buffer_half_float') !== null,
    integrada: placaIntegrada(nomeDaPlaca(gl)),
  };
}

/** Escolhe o nivel de partida. `pedido` vem de ?nivel= e vence. */
export function escolherNivel(cap: Capacidade, pedido: string | null): Nivel {
  let nome: NomeNivel;
  if (pedido === 'alto' || pedido === 'medio' || pedido === 'baixo') nome = pedido;
  else if (cap.texturaMax <= 4096) nome = 'baixo';
  else {
    const celular = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;
    nome = celular || cap.integrada ? 'medio' : 'alto';
  }
  const nivel = { ...NIVEIS[nome] };
  // placa integrada (2026-11-18): o medio dela leva 27 a 35 ms por quadro numa Iris Xe a 1920x1080. Sem o
  // antisserrilhado e com menos pixels ele fica perto de 60 por segundo; a escala dinamica ajusta o resto.
  // Placa integrada: sem MSAA (caro nela), com o FXAA no lugar (iniciar.ts) e um teto de pixels que ainda deixa o
  // 1080p quase inteiro (2026-11-24, Guilherme: "os pixels chegam a piscar de tao baixa qualidade"; era 1,6 MP)
  if (cap.integrada && pedido === null) { nivel.amostras = 0; nivel.megapixels = Math.min(nivel.megapixels, 2.1); }
  return nivel;
}
