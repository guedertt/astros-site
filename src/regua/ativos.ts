// Carrega as imagens e o catalogo da regua, e anota o peso de cada coisa (para o relatorio e para a conta
// de memoria). As imagens sao decodificadas fora da linha principal (createImageBitmap): uma textura de 8k
// decodificada na linha principal trava a pagina por um instante.

import {
  LinearFilter, LinearMipmapLinearFilter, NoColorSpace, RedFormat, RepeatWrapping, Texture, type WebGLRenderer,
} from 'three';

const PASTA = '/ativos/regua/';

export interface OpcoesDeTextura {
  /** Imagem de um canal so (luzes, nuvens): ocupa 1 byte por ponto na placa em vez de 4. */
  cinza?: boolean;
  /** Repete na horizontal (mapas do ceu inteiro: a emenda fica invisivel). */
  repete?: boolean;
  /** Filtro anisotropico: nitidez quando a superficie e vista de lado (perto do horizonte). */
  anisotropia?: number;
  /** Esperada antes de subir para a placa (o passo que trava a pagina): ver OpcoesDaRegua.folga. */
  folga?: () => Promise<void>;
  /** Devolve a textura decodificada sem subir para a placa: quem chama sobe depois (renderer.initTexture). */
  semSubir?: boolean;
}

/** O que ja foi baixado e quanto ocupa na placa. */
export interface Registro {
  arquivos: { nome: string; bytes: number }[];
  /** Memoria de placa por arquivo, ja com as copias menores (mipmaps). A troca 4k -> 8k substitui a entrada. */
  memoria: Map<string, number>;
}

export function criarRegistro(): Registro {
  return { arquivos: [], memoria: new Map() };
}

async function baixar(nome: string, registro: Registro): Promise<Blob> {
  const r = await fetch(PASTA + nome);
  if (!r.ok) throw new Error(`regua: ${nome} respondeu ${r.status}`);
  const blob = await r.blob();
  registro.arquivos.push({ nome, bytes: blob.size });
  return blob;
}

/**
 * @param papel nome do lugar que a textura ocupa na cena (ex.: "luzes"): quando a versao maior chega,
 *   a memoria da menor deixa de contar
 */
export async function carregarTextura(
  nome: string, papel: string, registro: Registro, renderer: WebGLRenderer, o: OpcoesDeTextura = {},
): Promise<Texture> {
  const blob = await baixar(nome, registro);
  // flipY na decodificacao: a placa nao vira um ImageBitmap na hora de subir
  const imagem = await createImageBitmap(blob, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const t = new Texture(imagem);
  t.flipY = false;
  t.colorSpace = NoColorSpace; // as curvas de cada mapa sao desfeitas no shader, a mao
  t.generateMipmaps = true;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  if (o.cinza) t.format = RedFormat;
  if (o.repete) t.wrapS = RepeatWrapping;
  t.anisotropy = Math.min(o.anisotropia ?? 1, renderer.capabilities.getMaxAnisotropy());
  t.needsUpdate = true;
  registro.memoria.set(papel, Math.round(imagem.width * imagem.height * (o.cinza ? 1 : 4) * (4 / 3)));
  if (o.semSubir) return t;
  // sobe para a placa ja, fora do quadro de desenho, e solta a copia decodificada da memoria comum (quando quem chama
  // deixa: subir um mapa grande trava a pagina por ate ~0,1 s)
  if (o.folga) await o.folga();
  renderer.initTexture(t);
  return t;
}

export async function carregarDados(nome: string, registro: Registro): Promise<ArrayBuffer> {
  return (await baixar(nome, registro)).arrayBuffer();
}

export function totalBaixado(registro: Registro): number {
  return registro.arquivos.reduce((s, a) => s + a.bytes, 0);
}

export function memoriaDeTextura(registro: Registro): number {
  let s = 0;
  for (const v of registro.memoria.values()) s += v;
  return s;
}
