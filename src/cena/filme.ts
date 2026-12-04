// O filme da parte 1: liga relogio, camera e planos, e desenha um quadro por vez.
// Ordem dos planos (design/parte-1.md): site generico -> parede de sites -> cidade -> planeta ->
// cidades apagam e o ceu acende -> close na estrela. A parte 1 termina com a estrela enchendo a tela.

import {
  DataTexture, ImageBitmapLoader, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, OrthographicCamera,
  RedFormat, RepeatWrapping, RGBAFormat, Scene, SRGBColorSpace, Texture, UnsignedByteType, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

import type { ChaveFrase } from '../textos/frases';
import { chaoNaTela, criarCamera, medir, posicionar, type Quadro } from './camera';
import { criarCidade } from './cidade';
import { criarEspaco } from './espaco';
import { texturaDoSite } from './parede';
import { criarRelogio } from './relogio';
import { REVELACAO } from './revelacao';
import {
  alturaDoAzulejo, apagao, close, fraseDaParede, fraseDaRolagem, olharSobe, recuoDaAbertura, ROLAGEM,
  T_FIM, T_POSTES, T_SITE, viraCidade, viraPoste,
} from './roteiro';
import { lerp, suave } from './util';

export interface Palco {
  tela: HTMLCanvasElement;
  /** O site generico em HTML, por cima do filme no primeiro plano. */
  folha: HTMLElement;
  marca: HTMLElement;
  frases: Record<ChaveFrase, HTMLElement>;
}

/** Altitudes (em raios da Terra) em que a cidade desenhada passa o bastao para o planeta. */
const ALT_PLANETA_APARECE = 0.012;
const ALT_CIDADE_SOME: [number, number] = [0.03, 0.06];
const ALT_SO_BRILHO: [number, number] = [0.007, 0.026];
/** A mancha de Sao Paulo ainda mostra o desenho dos bairros ate esta faixa de altitude. */
const ALT_MANCHA_LISA: [number, number] = [0.012, 0.03];
/** Exposicao das luzes de cidade: de perto (a cidade enche a tela) ate a orbita. */
const EXPO_PERTO = 0.16;

/** Raio aparente da estrela: de um ponto (meio pixel) ate nao caber na tela. */
const ESTRELA_RAIO_FINAL = 0.46;

function pixel(r: number, g: number, b: number): DataTexture {
  const t = new DataTexture(new Uint8Array([r, g, b, 255]), 1, 1, RGBAFormat, UnsignedByteType);
  t.needsUpdate = true;
  return t;
}

/** O que o resto do site precisa do filme: onde ele esta, e poder poupa-lo quando outra cena cobre a tela. */
export interface Filme {
  /**
   * t, g e vivo: os relogios. estrela: para onde a estrela do close esta, vista da camera (x direita, y cima,
   * z para tras), com o raio aparente dela (rad) e o campo de visao (graus): com isso a galeria comeca exatamente
   * no enquadramento em que o filme termina.
   */
  estado(): { t: number; g: number; vivo: number; semTransicao: boolean; estrela: { x: number; y: number; z: number; raio: number }; fov: number };
  /** Pausado, o filme continua contando tempo e scroll, mas nao desenha. */
  pausar(pausado: boolean): void;
}

export async function iniciarFilme(palco: Palco): Promise<Filme | null> {
  const { tela, folha, marca, frases } = palco;
  const leve = matchMedia('(pointer: coarse)').matches || innerWidth < 768;
  const PR = Math.min(devicePixelRatio || 1, leve ? 1.25 : 1.5);

  let renderer: WebGLRenderer;
  try {
    // high-performance: em notebook com duas placas, pede a dedicada
    renderer = new WebGLRenderer({ canvas: tela, antialias: false, alpha: false, powerPreference: 'high-performance' });
  } catch {
    document.documentElement.classList.remove('abertura');
    document.documentElement.classList.add('sem-filme'); // o CSS mostra as tres frases paradas
    return null;
  }
  renderer.setPixelRatio(PR);
  renderer.setClearColor(0x000000, 1); // a revelacao levanta o preto ate o "vazio" do contrato

  const cam = criarCamera();
  let W = tela.clientWidth;
  let H = tela.clientHeight;
  let q: Quadro = medir(W, H, cam);
  const relogio = criarRelogio(() => H);

  // ---------- texturas ----------
  const anis = renderer.capabilities.getMaxAnisotropy();
  const grande = !leve && renderer.capabilities.maxTextureSize >= 8192;
  const preto = pixel(0, 0, 0);
  const cidade = criarCidade(await texturaDoSite(W, H, PR, anis), preto);
  const espaco = criarEspaco({ luzes: preto, sp: preto, base: preto, ceu: preto });

  const leitor = new ImageBitmapLoader().setOptions({ imageOrientation: 'flipY', colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  async function carregar(arquivo: string, tipo: 'brilho' | 'cor' | 'ceu'): Promise<Texture> {
    const t = new Texture(await leitor.loadAsync('/ativos/' + arquivo));
    t.flipY = false; // a imagem ja chega virada (imageOrientation)
    if (tipo === 'brilho') { t.format = RedFormat; t.colorSpace = NoColorSpace; } else t.colorSpace = SRGBColorSpace;
    if (tipo === 'ceu') { t.minFilter = LinearFilter; t.generateMipmaps = false; t.wrapS = RepeatWrapping; }
    else { t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = anis; t.wrapS = RepeatWrapping; }
    t.magFilter = LinearFilter;
    t.needsUpdate = true;
    renderer.initTexture(t); // manda para a placa agora, enquanto o site generico ainda esta parado na tela
    return t;
  }
  let pronto = false;
  relogio.limite = T_POSTES - 1.4; // sem as texturas, o filme espera na parede
  Promise.all([
    carregar('terra-luzes-sp-4k.jpg', 'brilho'),
    carregar(grande ? 'terra-luzes-8k.jpg' : 'terra-luzes-4k.jpg', 'brilho'),
    carregar('terra-base-2k.jpg', 'cor'),
    carregar(grande ? 'ceu-8k.jpg' : 'ceu-4k.jpg', 'ceu'),
  ]).then(([sp, luzes, base, ceu]) => {
    cidade.receberLuzes(sp);
    espaco.receber({ sp, luzes, base, ceu });
    pronto = true;
    relogio.limite = T_FIM;
  }).catch((erro) => {
    // sem o planeta o filme nao tem como seguir: mostra as tres frases paradas em vez de prender o visitante na parede
    console.error('Astros: uma textura do planeta nao carregou.', erro);
    document.documentElement.classList.remove('abertura');
    document.documentElement.classList.add('sem-filme');
  });

  // ---------- cena e revelacao ----------
  const cena = new Scene();
  cena.add(espaco.malha, cidade.malha);
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(cena, new OrthographicCamera(-1, 1, 1, -1, 0, 1)));
  const bloom = new UnrealBloomPass(new Vector2(W, H), 0.6, 0.55, 0.92);
  composer.addPass(bloom);
  const revelacao = new ShaderPass(REVELACAO);
  composer.addPass(revelacao);

  function ajustarTamanho(): void {
    W = tela.clientWidth;
    H = tela.clientHeight;
    q = medir(W, H, cam);
    renderer.setSize(W, H, false);
    composer.setPixelRatio(PR);
    composer.setSize(W, H);
    cidade.medir(W, H);
    espaco.medir(q, PR);
  }
  ajustarTamanho();
  let espera = 0;
  addEventListener('resize', () => {
    ajustarTamanho();
    clearTimeout(espera);
    espera = window.setTimeout(async () => { // o azulejo e a foto do site no tamanho da janela: refaz
      cidade.trocarSite(await texturaDoSite(W, H, PR, anis));
    }, 250);
  });

  // ---------- as frases ----------
  let fraseAtual: ChaveFrase | null = null;
  function falar(chave: ChaveFrase | null): void {
    if (chave === fraseAtual) return;
    fraseAtual = chave;
    for (const k of Object.keys(frases) as ChaveFrase[]) frases[k].toggleAttribute('data-vis', k === chave);
  }
  if (relogio.semTransicao) document.documentElement.classList.add('sem-transicao');

  // ---------- um quadro ----------
  let antes = performance.now();
  let pausado = false;
  function quadro(agora: number): void {
    const dt = Math.min(0.05, (agora - antes) / 1000);
    antes = agora;
    relogio.avancar(dt);
    // a galeria esta cobrindo a tela: o relogio segue (e ele que diz quando voltar), mas nada e desenhado
    if (pausado) { requestAnimationFrame(quadro); return; }
    const { t, g } = relogio;

    // onde a camera esta
    const z = recuoDaAbertura(t, H, q.z1);
    const alt = q.alt0 * Math.exp(z);
    const px = alturaDoAzulejo(z, H);
    const la = Math.log(alt);
    const noPlaneta = t >= T_FIM;
    const ap = apagao(g);
    const zc = close(g);
    posicionar(cam, q, alt, g, olharSobe(g), zc);

    // o site em HTML encolhe junto com o azulejo do meio e some quando ja nao da para ver a diferenca
    const s = Math.exp(-z);
    const folhaVis = suave(0.3, 0.55, s);
    folha.style.transform = `scale(${s})`;
    folha.style.opacity = String(folhaVis);
    folha.style.visibility = folhaVis > 0 && t < T_FIM ? 'visible' : 'hidden';

    // parede e cidade
    const morfo = viraPoste(px);
    const alfaCidade = 1 - suave(Math.log(ALT_CIDADE_SOME[0]), Math.log(ALT_CIDADE_SOME[1]), la);
    const chao = chaoNaTela(cam, q, alt);
    chao.porPx /= PR;
    const expo = lerp(EXPO_PERTO, 1, suave(Math.log(0.03), Math.log(q.alt1 * 0.85), la));
    cidade.ajustar(chao, {
      morfo,
      cidade: viraCidade(px),
      longe: suave(Math.log(ALT_SO_BRILHO[0]), Math.log(ALT_SO_BRILHO[1]), la),
      liso: suave(Math.log(ALT_MANCHA_LISA[0]), Math.log(ALT_MANCHA_LISA[1]), la),
      expo,
      sombra: suave(170, 85, px),
      alfa: alfaCidade,
      tempo: relogio.vivo,
    });

    // planeta, ceu e estrela
    espaco.malha.visible = pronto && alt > ALT_PLANETA_APARECE;
    const chegada = suave(Math.log(0.05), Math.log(q.alt1), la);
    espaco.ajustar(cam, {
      apaga: ap,
      expo,
      clarao: chegada,
      ceuGanho: lerp(0.8, 1.2, suave(ROLAGEM.apagaFim - 0.9, ROLAGEM.apagaFim + 0.4, g)) * (1 - 0.35 * zc),
      estrelaRaio: (0.5 * 2 * q.tg / (H * PR)) * Math.pow(ESTRELA_RAIO_FINAL / (0.5 * 2 * q.tg / (H * PR)), zc),
      estrelaVis: suave(0.62, 0.97, ap),
      tempo: relogio.vivo,
    });

    // revelacao
    const noite = suave(0.1, 0.85, morfo);
    bloom.enabled = noite > 0;
    bloom.strength = noite * lerp(0.34, 0.6, chegada) * (1 - 0.4 * ap) * (1 - 0.55 * zc);
    revelacao.uniforms.uNoite!.value = noite;
    revelacao.uniforms.uTempo!.value = relogio.vivo;
    composer.render();

    // o que e da Astros
    marca.toggleAttribute('data-vis', t >= T_FIM - 0.8);
    if (!noPlaneta) falar(t > T_SITE && fraseDaParede(px) ? 'parede' : t >= T_FIM - 0.5 ? 'lavado' : null);
    else falar(fraseDaRolagem(g));

    requestAnimationFrame(quadro);
  }
  requestAnimationFrame(quadro);

  const naCamera = new Vector3();
  return {
    estado: () => {
      naCamera.copy(q.estrela).transformDirection(cam.matrixWorldInverse);
      return {
        t: relogio.t, g: relogio.g, vivo: relogio.vivo, semTransicao: relogio.semTransicao,
        estrela: { x: naCamera.x, y: naCamera.y, z: naCamera.z, raio: ESTRELA_RAIO_FINAL }, fov: cam.fov,
      };
    },
    pausar: (p) => { pausado = p; },
  };
}
