// Um filme sintético para testar o player da abertura (src/abertura/filme.ts) sem o render do Blender (2026-12-02).
// Gera public/ativos/filme-teste/a/{forte,fraco}.mp4 (o padrão de teste do ffmpeg, com o número do quadro),
// camera.json (a câmera recua de uma tela 16:9 que enche o quadro) e tela.json. Abrir /abertura?filmeTeste.
// Uso: node scripts/abertura/filme-teste.mjs   (apagar a pasta filme-teste depois: não vai ao ar)
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')), '..', '..');
const SAIDA = path.join(RAIZ, 'public', 'ativos', 'filme-teste');
const base = path.join(process.env.LOCALAPPDATA ?? '', 'Microsoft', 'WinGet', 'Packages');
let ff = process.env.FFMPEG ?? 'ffmpeg';
for (const d of fs.existsSync(base) ? fs.readdirSync(base) : []) {
  if (!/FFmpeg/i.test(d)) continue;
  for (const s of fs.readdirSync(path.join(base, d))) {
    const exe = path.join(base, d, s, 'bin', 'ffmpeg.exe');
    if (fs.existsSync(exe)) ff = exe;
  }
}
const N = 336, A = 36, P0 = 220, P1 = 280, Q = 310;
fs.mkdirSync(path.join(SAIDA, 'a'), { recursive: true });
for (const [v, tam, crf] of [['forte', '1920x1080', '22'], ['fraco', '1280x720', '24']]) {
  const r = spawnSync(ff, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', `testsrc2=size=${tam}:rate=24:duration=${N / 24}`,
    '-vf', "drawtext=fontfile=arial.ttf:text='%{n}':fontsize=96:fontcolor=white:x=40:y=40", '-c:v', 'libx264', '-profile:v', 'high',
    '-pix_fmt', 'yuv420p', '-crf', crf, '-g', '8', '-keyint_min', '8', '-sc_threshold', '0', '-bf', '0',
    '-movflags', '+faststart', path.join(SAIDA, 'a', `${v}.mp4`)], { stdio: 'inherit', cwd: 'C:/Windows/Fonts' });
  if (r.status !== 0) throw new Error('ffmpeg falhou');
}
// a tela de 0,597 x 0,336 m, de frente, a 0,4615 m da câmera do quadro 0 (enche o 16:9 com 40° de campo vertical)
const D0 = 0.4615;
const cantos = [[-0.2985, -0.168, -D0], [0.2985, -0.168, -D0], [0.2985, 0.168, -D0], [-0.2985, 0.168, -D0]];
const cam = [];
for (let i = 0; i < N; i++) {
  // recua devagar até A, depois anda para trás e sobe (só para ver a tela diminuir e sair)
  const t = i / 24;
  const d = i <= A ? 0.22 * (1 - Math.exp(-t / 0.6)) / (1 - Math.exp(-A / 24 / 0.6)) : 0.22 + (i - A) * 0.02;
  cam.push([0, i <= A ? 0 : (i - A) * 0.004, d, 0, 0, 0, 1, 40]);
}
fs.writeFileSync(path.join(SAIDA, 'a', 'camera.json'), JSON.stringify({ fps: 24, quadros: N, auto: [0, A], parada: [P0, P1], nuvem: Q, corNuvem: [0.55, 0.58, 0.66], cam }));
fs.writeFileSync(path.join(SAIDA, 'tela.json'), JSON.stringify({ cantos }));
console.log('filme-teste pronto em', SAIDA);
