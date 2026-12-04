// Leitor mínimo de MP4 (só o necessário para o filme da abertura, src/abertura/filme.ts): uma trilha de vídeo H.264
// sem quadros B (gerada por scripts/abertura/filme-video.mjs), com o moov no começo. Devolve, para cada quadro, onde
// estão os bytes, se é quadro-chave, e o avcC (a configuração do decodificador). Sem dependência nova: o formato é
// uma árvore de caixas (tamanho + tipo de 4 letras), e só precisamos de seis delas.

export interface Amostra { offset: number; tamanho: number; chave: boolean }
export interface TrilhaH264 { largura: number; altura: number; codec: string; avcC: Uint8Array; amostras: Amostra[] }

function caixas(d: DataView, ini: number, fim: number): { tipo: string; ini: number; fim: number }[] {
  const r: { tipo: string; ini: number; fim: number }[] = [];
  let p = ini;
  while (p + 8 <= fim) {
    let tam = d.getUint32(p);
    const tipo = String.fromCharCode(d.getUint8(p + 4), d.getUint8(p + 5), d.getUint8(p + 6), d.getUint8(p + 7));
    let cab = 8;
    if (tam === 1) { tam = Number(d.getBigUint64(p + 8)); cab = 16; }
    if (tam === 0) tam = fim - p;
    r.push({ tipo, ini: p + cab, fim: p + tam });
    p += tam;
  }
  return r;
}

function achar(d: DataView, ini: number, fim: number, caminho: string[]): { ini: number; fim: number } | null {
  let atual = { ini, fim };
  for (const tipo of caminho) {
    const c = caixas(d, atual.ini, atual.fim).find((x) => x.tipo === tipo);
    if (!c) return null;
    atual = { ini: c.ini, fim: c.fim };
  }
  return atual;
}

export function lerMp4(buf: ArrayBuffer): TrilhaH264 {
  const d = new DataView(buf);
  const moov = caixas(d, 0, buf.byteLength).find((x) => x.tipo === 'moov');
  if (!moov) throw new Error('mp4 sem moov');
  // a primeira trilha de vídeo
  const trak = caixas(d, moov.ini, moov.fim).filter((x) => x.tipo === 'trak').find((t) => {
    const hdlr = achar(d, t.ini, t.fim, ['mdia', 'hdlr']);
    return hdlr && String.fromCharCode(d.getUint8(hdlr.ini + 8), d.getUint8(hdlr.ini + 9), d.getUint8(hdlr.ini + 10), d.getUint8(hdlr.ini + 11)) === 'vide';
  });
  if (!trak) throw new Error('mp4 sem trilha de vídeo');
  const stbl = achar(d, trak.ini, trak.fim, ['mdia', 'minf', 'stbl']);
  if (!stbl) throw new Error('mp4 sem stbl');
  const filho = (tipo: string): { ini: number; fim: number } => {
    const c = caixas(d, stbl.ini, stbl.fim).find((x) => x.tipo === tipo);
    if (!c) throw new Error(`mp4 sem ${tipo}`);
    return c;
  };
  // stsd -> avc1 -> avcC
  const stsd = filho('stsd');
  const avc1 = caixas(d, stsd.ini + 8, stsd.fim)[0];
  if (!avc1 || (avc1.tipo !== 'avc1' && avc1.tipo !== 'avc3')) throw new Error(`codec ${avc1?.tipo} não é H.264`);
  const largura = d.getUint16(avc1.ini + 24), altura = d.getUint16(avc1.ini + 26);
  const avcCx = caixas(d, avc1.ini + 78, avc1.fim).find((x) => x.tipo === 'avcC');
  if (!avcCx) throw new Error('mp4 sem avcC');
  const avcC = new Uint8Array(buf.slice(avcCx.ini, avcCx.fim));
  const hex = (n: number): string => n.toString(16).padStart(2, '0');
  const codec = `avc1.${hex(avcC[1])}${hex(avcC[2])}${hex(avcC[3])}`;
  // tamanhos (stsz), pedaços (stco/co64), amostras por pedaço (stsc), quadros-chave (stss)
  const stsz = filho('stsz');
  const tamFixo = d.getUint32(stsz.ini + 4), n = d.getUint32(stsz.ini + 8);
  const tamanhos: number[] = [];
  for (let i = 0; i < n; i++) tamanhos.push(tamFixo || d.getUint32(stsz.ini + 12 + 4 * i));
  const cs = caixas(d, stbl.ini, stbl.fim);
  const stco = cs.find((x) => x.tipo === 'stco'), co64 = cs.find((x) => x.tipo === 'co64');
  const pedacos: number[] = [];
  if (stco) { const m = d.getUint32(stco.ini + 4); for (let i = 0; i < m; i++) pedacos.push(d.getUint32(stco.ini + 8 + 4 * i)); }
  else if (co64) { const m = d.getUint32(co64.ini + 4); for (let i = 0; i < m; i++) pedacos.push(Number(d.getBigUint64(co64.ini + 8 + 8 * i))); }
  else throw new Error('mp4 sem stco');
  const stsc = filho('stsc');
  const ne = d.getUint32(stsc.ini + 4);
  const regras: { primeiro: number; porPedaco: number }[] = [];
  for (let i = 0; i < ne; i++) regras.push({ primeiro: d.getUint32(stsc.ini + 8 + 12 * i), porPedaco: d.getUint32(stsc.ini + 12 + 12 * i) });
  const stss = cs.find((x) => x.tipo === 'stss');
  const chaves = new Set<number>();
  if (stss) { const m = d.getUint32(stss.ini + 4); for (let i = 0; i < m; i++) chaves.add(d.getUint32(stss.ini + 8 + 4 * i) - 1); }
  const amostras: Amostra[] = [];
  let a = 0;
  for (let p = 0; p < pedacos.length && a < n; p++) {
    let regra = regras[0];
    for (const r of regras) if (r.primeiro - 1 <= p) regra = r;
    let off = pedacos[p];
    for (let k = 0; k < regra.porPedaco && a < n; k++, a++) {
      amostras.push({ offset: off, tamanho: tamanhos[a], chave: stss ? chaves.has(a) : true });
      off += tamanhos[a];
    }
  }
  return { largura, altura, codec, avcC, amostras };
}
