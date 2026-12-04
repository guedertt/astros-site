// Transforma os quadros do filme da abertura (renderizados no Blender, blender/filme/renderizar.py) em vídeo H.264
// para o site: public/ativos/filme/<a|b>/<forte|fraco>.mp4 (2026-12-02).
//
// De onde vêm os quadros: blender/filme/quadros/<final|rascunho>/<trabalho>/png/NNNN.png, em três trabalhos por
// caminho: auto (quadros 0..A), o do caminho (a ou b: A+1..J, numerados pelo quadro) e o comum (J+1 em diante,
// numerado a partir de 0). Os marcos (A, J, quadros) vêm de public/ativos/filme/<caminho>/camera.json.
// Quadro que ainda não existe vira uma cópia do último que existe (dá para testar o player com o render pela metade).
//
// Como o site toca (src/abertura/filme.ts): o scroll anda para frente e para trás e a página decodifica só o trecho em
// volta; por isso um quadro-chave a cada 8 (voltar custa no máximo 8 quadros), sem quadros B (a ordem de decodificar é
// a de mostrar) e o índice (moov) no começo.
//
// Uso: node scripts/abertura/filme-video.mjs [a|b ...]   (padrão: a)
//      FONTE=rascunho (padrão final1080) · CRF=19 (forte) · CRF_FRACO=22 · FFMPEG=caminho\ffmpeg.exe
//      RESERVA=pasta: o quadro que ainda não existe na FONTE vem desta pasta (esticado para o tamanho da FONTE), para
//      testar enquanto um render novo anda (ex.: FONTE=teste RESERVA=final1080). Só até J: depois de J o caminho da
//      câmera mudou (2026-12-02) e os quadros antigos não servem.
// As placas (2026-12-02, noite): blender/filme/quadros/placas/<a|comum>/png/NNNN.png, a cidade do site desenhada da
// câmera de cada quadro (scripts/filme/placas.mjs). Quando o quadro do Blender tem fundo transparente (modo
// --placas), ele vai por cima da placa do mesmo quadro; sem placa, por cima de preto.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')), '..', '..');
const FONTE = path.join(RAIZ, 'blender', 'filme', 'quadros', process.env.FONTE ?? 'final1080');
const RESERVA = process.env.RESERVA ? path.join(RAIZ, 'blender', 'filme', 'quadros', process.env.RESERVA) : null;
const PLACAS = path.join(RAIZ, 'blender', 'filme', 'quadros', 'placas');
const SAIDA = path.join(RAIZ, 'public', 'ativos', 'filme');
// DESTINO=pasta: os MP4 vão para <pasta>/<caminho>/ em vez de public/ativos/filme (para testar peso e qualidade
// sem mexer no vídeo do site); o camera.json continua vindo de public/ativos/filme
const DESTINO = process.env.DESTINO ? path.resolve(process.env.DESTINO) : SAIDA;

function acharFfmpeg() {
  if (process.env.FFMPEG) return process.env.FFMPEG;
  if (spawnSync('ffmpeg', ['-version']).status === 0) return 'ffmpeg';
  const base = path.join(process.env.LOCALAPPDATA ?? '', 'Microsoft', 'WinGet', 'Packages');
  for (const d of fs.existsSync(base) ? fs.readdirSync(base) : []) {
    if (!/FFmpeg/i.test(d)) continue;
    for (const s of fs.readdirSync(path.join(base, d))) {
      const exe = path.join(base, d, s, 'bin', 'ffmpeg.exe');
      if (fs.existsSync(exe)) return exe;
    }
  }
  throw new Error('ffmpeg não encontrado (winget install Gyan.FFmpeg, ou FFMPEG=caminho)');
}

// O PNG termina no bloco IEND (tamanho 0, CRC fixo); arquivo cortado não termina.
const FIM_PNG = Buffer.from('0000000049454e44ae426082', 'hex');
function pngInteiro(arq) {
  const n = fs.statSync(arq).size;
  if (n < 64) return false;
  const fd = fs.openSync(arq, 'r');
  const b = Buffer.alloc(12);
  try { fs.readSync(fd, b, 0, 12, n - 12); } finally { fs.closeSync(fd); }
  return b.equals(FIM_PNG);
}

// Largura, altura e tipo de cor (6 = RGBA) do cabeçalho do PNG.
function cabecalho(arq) {
  const fd = fs.openSync(arq, 'r');
  const b = Buffer.alloc(26);
  try { fs.readSync(fd, b, 0, 26, 0); } finally { fs.closeSync(fd); }
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), bits: b[24], cor: b[25] };
}

// Passa para RGBA 8 bits de w x h todo PNG da pasta que não estiver assim; devolve quantos converteu.
function uniformizar(pasta, w, h) {
  let n = 0;
  for (const nome of fs.readdirSync(pasta).filter((x) => /^\d{4}\.png$/.test(x))) {
    const arq = path.join(pasta, nome);
    const k = cabecalho(arq);
    if (k.w === w && k.h === h && k.cor === 6 && k.bits === 8) continue;
    const novo = arq.replace(/\.png$/, '-rgba.png');
    const r = spawnSync(ff, ['-y', '-loglevel', 'error', '-i', arq, '-vf', `scale=${w}:${h}:flags=lanczos,format=rgba`, '-compression_level', '1', novo]);
    if (r.status !== 0 || !fs.existsSync(novo)) throw new Error(`não converteu ${arq}: ${r.stderr}`);
    fs.renameSync(novo, arq);
    n++;
  }
  return n;
}

const ff = acharFfmpeg();
const caminhos = process.argv.slice(2).length ? process.argv.slice(2) : ['a'];
for (const c of caminhos) {
  const dados = JSON.parse(fs.readFileSync(path.join(SAIDA, c, 'camera.json'), 'utf8'));
  const A = dados.auto[1], J = dados.j, N = dados.quadros;
  // de onde vem cada quadro do caminho
  const origemEm = (raiz, f) => (f <= A ? path.join(raiz, 'auto', 'png', `${String(f).padStart(4, '0')}.png`)
    : f <= J ? path.join(raiz, c, 'png', `${String(f).padStart(4, '0')}.png`)
      : path.join(raiz, 'comum', 'png', `${String(f - (J + 1)).padStart(4, '0')}.png`));
  // (2026-12-03) PNG cortado (o Blender parado no meio da gravação) conta como quadro que ainda não existe, e avisa
  const cortados = [];
  const existe = (o) => {
    if (!fs.existsSync(o)) return false;
    if (pngInteiro(o)) return true;
    cortados.push(path.relative(RAIZ, o));
    return false;
  };
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), `filme-${c}-`));
  const tmpPlaca = path.join(tmp, 'placas');
  fs.mkdirSync(tmpPlaca);
  let ultimo = null, faltam = 0, daReserva = 0, daFonte = null, comPlaca = 0;
  let placaPreta = null;
  for (let f = 0; f < N; f++) {
    const o = origemEm(FONTE, f);
    if (existe(o)) { ultimo = o; daFonte ??= o; }
    else if (RESERVA && f <= J && existe(origemEm(RESERVA, f))) { ultimo = origemEm(RESERVA, f); daReserva++; }
    else faltam++;
    if (!ultimo) continue;
    const nome = `${String(f).padStart(4, '0')}.png`;
    fs.copyFileSync(ultimo, path.join(tmp, nome));
    const pl = origemEm(PLACAS, f).replace(path.join(PLACAS, 'auto'), path.join(PLACAS, c));
    if (existe(pl)) { fs.copyFileSync(pl, path.join(tmpPlaca, nome)); comPlaca++; }
    else {
      // sem placa: preto do tamanho de 1080p (o quadro do Blender cobre tudo nesses, o quarto por dentro)
      if (!placaPreta) {
        placaPreta = path.join(tmp, 'preto.png');
        // em RGBA, como as placas de verdade (ver uniformizar)
        spawnSync(ff, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=black:s=1920x1080,format=rgba', '-frames:v', '1', placaPreta]);
      }
      fs.copyFileSync(placaPreta, path.join(tmpPlaca, nome));
    }
  }
  if (cortados.length) console.warn(`${c}: PNG cortado, tratado como quadro que ainda não existe: ${cortados.join(', ')}`);
  if (!ultimo) { console.log(`${c}: nenhum quadro renderizado ainda`); continue; }
  const primeiro = fs.readdirSync(tmp).sort()[0];
  const inicio = Number(primeiro.slice(0, 4));
  // o tamanho do render (cabeçalho do PNG de um quadro da FONTE): o forte fica nele (até 1920x1080), o fraco com 2/3
  // dele, até 960 de largura
  const cab = fs.readFileSync(daFonte ?? path.join(tmp, primeiro)).subarray(16, 24);
  const larg = cab.readUInt32BE(0), alt = cab.readUInt32BE(4);
  // todos os quadros de cada entrada com o mesmo tamanho e em RGBA: quando o formato muda no meio da sequência (o
  // quarto em RGB até o 88, os quadros com fundo transparente em RGBA depois; o preto em RGB e as placas em RGBA), o
  // ffmpeg remonta os filtros e perde os quadros que estavam na fila (no vídeo de 03/12, 87 e 88 saíram pretos e o
  // 89 sem o prédio)
  const convertidos = uniformizar(tmp, larg, alt) + uniformizar(tmpPlaca, 1920, 1080);
  if (convertidos) console.log(`${c}: ${convertidos} quadros passados para RGBA do mesmo tamanho`);
  const fx = Math.min(1, 1920 / larg);
  const forte = `${Math.round((larg * fx) / 2) * 2}:${Math.round((alt * fx) / 2) * 2}`;
  // o fraco (celular, pouca memória, economia de dados) não cresce junto com o render: no máximo 960 de largura
  // (2026-12-02: com o render em 1080p, 2/3 dele seria 1280x720 e ~2,5x o peso do fraco de antes)
  const fx2 = Math.min((2 / 3) * fx, 960 / larg);
  const fraco = `${Math.round((larg * fx2) / 2) * 2}:${Math.round((alt * fx2) / 2) * 2}`;
  fs.mkdirSync(path.join(DESTINO, c), { recursive: true });
  for (const [versao, escala, crf] of [['forte', forte, process.env.CRF ?? '19'], ['fraco', fraco, process.env.CRF_FRACO ?? '22']]) {
    const destino = path.join(DESTINO, c, `${versao}.mp4`);
    // a placa (1920x1080) embaixo; o quadro do Blender, levado a 1920x1080, por cima (a transparência dele mostra a
    // cidade); depois o tamanho da versão
    const r = spawnSync(ff, [
      '-y', '-loglevel', 'error', '-framerate', '24', '-start_number', String(inicio), '-i', path.join(tmp, '%04d.png'),
      '-framerate', '24', '-start_number', String(inicio), '-i', path.join(tmpPlaca, '%04d.png'),
      '-filter_complex', `[1:v]scale=1920:1080:flags=lanczos,format=rgb24[p];[0:v]scale=1920:1080:flags=lanczos,format=rgba[b];[p][b]overlay=format=auto,scale=${escala}:flags=lanczos[v]`,
      '-map', '[v]',
      '-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-preset', 'slow', '-tune', 'film', '-crf', crf,
      '-g', '8', '-keyint_min', '8', '-sc_threshold', '0', '-bf', '0', '-movflags', '+faststart', '-an', destino,
    ], { stdio: 'inherit' });
    if (r.status !== 0) { console.error(`falhou: ${c}/${versao}`); process.exitCode = 1; continue; }
    console.log(`${c}/${versao}.mp4: ${N} quadros (${faltam} ainda repetidos${RESERVA ? `, ${daReserva} da reserva` : ''}, ${comPlaca} com placa), ${(fs.statSync(destino).size / 1048576).toFixed(1)} MB`);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
}
