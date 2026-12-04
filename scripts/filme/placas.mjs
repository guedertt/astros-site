// As placas da cidade para o filme da abertura (2026-12-02). Guilherme: "a cidade é pra voltar como era antes em
// sentido de elementos e distruibuição das coisas"; referência: referencias/cidade-2026-11-25/8-subindo-t29.5.png.
//
// A cidade do site (src/sites, modo ?placas em iniciar.ts) desenhada da câmera de cada quadro do filme
// (public/ativos/filme/<caminho>/camera.json), sem os prédios do centro: o Blender faz o quarto, o prédio e os
// vizinhos com fundo transparente, e scripts/abertura/filme-video.mjs põe um sobre o outro.
// Saída: blender/filme/quadros/placas/<a|b|comum>/png/NNNN.png (a mesma numeração dos quadros do Blender).
//
// Uso (com o `npm run dev` aberto): node scripts/filme/placas.mjs <a|b> [de] [ate]
//      (de/ate em quadros do caminho; padrão: da janela (89 no A, 111 no B) até o fim). Quadro que já existe é pulado.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')), '..', '..');
const [, , caminho = 'a', deArg, ateArg] = process.argv;
const dados = JSON.parse(fs.readFileSync(path.join(RAIZ, 'public', 'ativos', 'filme', caminho, 'camera.json'), 'utf8'));
const J = dados.j, N = dados.quadros;
const de = deArg ? Number(deArg) : caminho === 'a' ? 89 : 111, ate = ateArg ? Number(ateArg) : N - 1;
const PASTA = path.join(RAIZ, 'blender', 'filme', 'quadros', 'placas');
const destino = (f) => (f <= J ? path.join(PASTA, caminho, 'png', `${String(f).padStart(4, '0')}.png`)
  : path.join(PASTA, 'comum', 'png', `${String(f - (J + 1)).padStart(4, '0')}.png`));
for (const d of [caminho, 'comum']) fs.mkdirSync(path.join(PASTA, d, 'png'), { recursive: true });

// REDUZIR=2 (padrão): a cidade é desenhada em 3840x2160 e reduzida para 1920x1080 (mais nítida que o site ao vivo)
const REDUZIR = Number(process.env.REDUZIR ?? 2);
const LW = 1920 * REDUZIR, LH = 1080 * REDUZIR;
const URL_CIDADE = process.env.URL_CIDADE ?? `http://127.0.0.1:4330/sites?predio&placas&nivel=alto&escala=1&sem=nuvens&reduzir=${REDUZIR}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PORT = 9600 + Math.floor(Math.random() * 300);
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${path.join(os.tmpdir(), 'placas-' + Date.now())}`, '--no-first-run', `--window-size=${LW},${LH}`,
  '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--enable-gpu', '--ignore-gpu-blocklist', 'about:blank'], { stdio: 'ignore' });
let wsu;
for (let i = 0; i < 80 && !wsu; i++) { try { const j = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); wsu = j.find((x) => x.type === 'page')?.webSocketDebuggerUrl; } catch {} if (!wsu) await sleep(250); }
const ws = new WebSocket(wsu);
await new Promise((r) => ws.addEventListener('open', r));
let id = 0;
const pend = new Map(), logs = [];
ws.addEventListener('message', (m) => {
  const d = JSON.parse(m.data);
  if (d.id) { pend.get(d.id)?.(d); pend.delete(d.id); }
  else if (d.method === 'Runtime.consoleAPICalled') logs.push(d.params.type + ': ' + d.params.args.map((a) => a.value ?? a.description).join(' '));
  else if (d.method === 'Runtime.exceptionThrown') logs.push('EXCECAO: ' + (d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text));
});
const cmd = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const avaliar = async (e) => (await cmd('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result?.result?.value;
await cmd('Runtime.enable');
await cmd('Page.enable');
await cmd('Emulation.setDeviceMetricsOverride', { width: LW, height: LH, deviceScaleFactor: 1, mobile: false });
await cmd('Page.navigate', { url: URL_CIDADE });
const t0 = Date.now();
while (!(await avaliar('!!window.__placaPronta'))) {
  if (Date.now() - t0 > 180000) { console.error('a cidade não ficou pronta em 3 min'); for (const l of logs) console.error('  ', l.slice(0, 400)); process.exit(1); }
  await sleep(500);
}
console.log(`cidade pronta em ${((Date.now() - t0) / 1000).toFixed(1)} s, tela ${JSON.stringify(await avaliar('window.__placa.tamanho()'))}`);
let feitos = 0;
const tIni = Date.now();
for (let f = de; f <= ate; f++) {
  const arq = destino(f);
  if (fs.existsSync(arq) && fs.statSync(arq).size > 0) continue;
  const url = await avaliar(`window.__placa.quadro(${JSON.stringify(dados.cam[f])})`);
  if (typeof url !== 'string' || !url.startsWith('data:image/png;base64,')) { console.error('quadro', f, 'falhou'); continue; }
  fs.writeFileSync(arq, Buffer.from(url.slice('data:image/png;base64,'.length), 'base64'));
  feitos++;
  if (feitos % 20 === 0) console.log(`  ${caminho} ${f} (${((Date.now() - tIni) / feitos / 1000).toFixed(2)} s por quadro)`);
}
console.log(`${caminho}: ${feitos} placas em ${((Date.now() - tIni) / 1000).toFixed(0)} s`);
for (const l of logs.filter((x) => /EXCECAO|error/i.test(x))) console.log('  ', l.slice(0, 400));
ws.close();
chrome.kill();
