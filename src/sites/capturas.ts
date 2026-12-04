// As imagens dos sites da parede. Quem entrega os sites (o design) so poe os arquivos em public/ativos/sites/ e os
// lista em lista.json: o desenho espalha as imagens pelas celulas sem padrao visivel e nao precisa mudar.
// Tudo vai para UMA textura em camadas (uma camada por site), com mipmap e filtro anisotropico, para a parede
// de longe nao ter costura nem cintilar.

import { DataArrayTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, RGBAFormat, SRGBColorSpace, Texture, UnsignedByteType } from 'three';

const PASTA = '/ativos/sites/';

interface Lista { pc: string[]; cel: string[] }

/** As imagens reais do destino (luzes, relevo e nuvens da NASA em volta de Sao Paulo), as MESMAS da regua: o
 *  navegador guarda o arquivo na primeira pagina e a segunda o pega do cache. Um canal so (so se le o vermelho). */
export async function carregarReal(nome: string, anisotropia: number): Promise<{ textura: Texture; bytes: number }> {
  const r = await fetch('/ativos/regua/' + nome);
  if (!r.ok) throw new Error(`sites: ${nome} respondeu ${r.status}`);
  const blob = await r.blob();
  const imagem = await createImageBitmap(blob, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const t = new Texture(imagem);
  t.flipY = false;
  t.colorSpace = NoColorSpace;   // a curva de cada mapa e desfeita no shader
  t.generateMipmaps = true;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.anisotropy = anisotropia;
  t.needsUpdate = true;
  return { textura: t, bytes: blob.size };
}

export interface Capturas {
  textura: DataArrayTexture;
  quantos: number;
  /** Bytes baixados (para o relatorio de peso). */
  bytes: number;
}

/**
 * @param celular usa as capturas do celular (390x780) em vez das do computador (1440x900)
 * @param lado maior lado de cada camada, em pixels (o nivel de qualidade escolhe)
 */
export async function carregarCapturas(celular: boolean, lado: number, anisotropia: number): Promise<Capturas> {
  const r = await fetch(PASTA + 'lista.json');
  if (!r.ok) throw new Error(`sites: lista.json respondeu ${r.status}`);
  const lista = (await r.json()) as Lista;
  const nomes = celular ? lista.cel : lista.pc;
  if (nomes.length === 0) throw new Error('sites: a lista de capturas esta vazia');
  // proporcao do site (1440x900 ou 390x780): a camada tem essa proporcao
  const prop = celular ? 390 / 780 : 1440 / 900;
  const w = prop >= 1 ? lado : Math.round(lado * prop);
  const h = prop >= 1 ? Math.round(lado / prop) : lado;
  const dados = new Uint8Array(w * h * 4 * nomes.length);
  let bytes = 0;
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;
  await Promise.all(nomes.map(async (nome, i) => {
    const resp = await fetch(PASTA + nome);
    if (!resp.ok) throw new Error(`sites: ${nome} respondeu ${resp.status}`);
    const blob = await resp.blob();
    bytes += blob.size;
    const imagem = await createImageBitmap(blob, { resizeWidth: w, resizeHeight: h, resizeQuality: 'high' });
    // uma a uma: o mesmo canvas serve para todas (a leitura e imediata)
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(imagem, 0, 0, w, h);
    dados.set(ctx.getImageData(0, 0, w, h).data, i * w * h * 4);
    imagem.close();
  }));
  const textura = new DataArrayTexture(dados, w, h, nomes.length);
  textura.format = RGBAFormat;
  textura.type = UnsignedByteType;
  textura.colorSpace = SRGBColorSpace;
  textura.generateMipmaps = true;
  textura.minFilter = LinearMipmapLinearFilter;
  textura.magFilter = LinearFilter;
  textura.anisotropy = anisotropia;
  textura.needsUpdate = true;
  return { textura, quantos: nomes.length, bytes: bytes + JSON.stringify(lista).length };
}
