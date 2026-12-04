// Testa a abertura com o filme (2026-12-02): abre num Chrome sem janela, faz o gesto (?auto), espera a saída da tela e o
// trecho automático, e rola a página por uma lista de alturas (em telas), tirando um print de cada parada; no fim
// volta para cima. Imprime o estado (window.__abertura), os avisos do console e as paradas longas.
// Uso: node scripts/abertura/testar-filme.mjs <pasta-ABSOLUTA> "<url>" [alturas, ex. 0,1,4,8,9,10.5,14,4,0]
//      LARGURA=1920 ALTURA=1080 (padrão 1600x900) · ESPERA=1600 (ms parado em cada altura)
import { spawn } from 'node:child_process'; import path from 'node:path'; import fs from 'node:fs';
const [,, dir, url, lista] = process.argv; const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const alturas = (lista ?? '0,0.5,2,4,6,8,9,10.2,12,15,6,0').split(',').map(Number);
fs.mkdirSync(dir, { recursive: true });
const PORT = 9300 + Math.floor(Math.random() * 500);
const L = Number(process.env.LARGURA ?? 1600), A = Number(process.env.ALTURA ?? 900), ESPERA = Number(process.env.ESPERA ?? 1600);
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(dir, 'p-' + Date.now())}`, '--no-first-run', `--window-size=${L},${A}`, '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--enable-gpu', '--ignore-gpu-blocklist', 'about:blank'], { stdio: 'ignore' });
let wsu; for (let i = 0; i < 80 && !wsu; i++) { try { const j = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); wsu = j.find((x) => x.type === 'page')?.webSocketDebuggerUrl; } catch {} if (!wsu) await sleep(250); }
const ws = new WebSocket(wsu); await new Promise((r) => ws.addEventListener('open', r)); let id = 0; const pend = new Map(), logs = [];
ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); if (d.id) { pend.get(d.id)?.(d); pend.delete(d.id); } else if (d.method === 'Runtime.consoleAPICalled') logs.push(d.params.type + ': ' + d.params.args.map((a) => a.value ?? a.description).join(' ')); else if (d.method === 'Runtime.exceptionThrown') logs.push('EXCECAO: ' + (d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text)); });
const cmd = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const avaliar = async (e) => (await cmd('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result?.result?.value;
await cmd('Runtime.enable'); await cmd('Page.enable');
await cmd('Emulation.setDeviceMetricsOverride', { width: L, height: A, deviceScaleFactor: 1, mobile: false });
await cmd('Page.navigate', { url });
const t0 = Date.now();
let estado;
for (let i = 0; i < 240; i++) { await sleep(250); estado = await avaliar('JSON.stringify(window.__abertura ?? null)'); if (estado && JSON.parse(estado)?.fase === 'rolar') break; }
console.log(`rolagem liberada em ${((Date.now() - t0) / 1000).toFixed(1)} s:`, estado);
const foto = async (nome) => { const f = await cmd('Page.captureScreenshot', { format: process.env.PNG ? 'png' : 'jpeg', quality: process.env.PNG ? undefined : 75 }); fs.writeFileSync(path.join(dir, nome), Buffer.from(f.result.data, 'base64')); };
await foto('00-inicio.jpg');
let k = 1;
for (const h of alturas) {
  await avaliar(`scrollTo(0, ${h} * innerHeight)`);
  await sleep(ESPERA);
  const e = await avaliar('JSON.stringify(window.__abertura)');
  console.log(`altura ${h}:`, e);
  await foto(`${String(k++).padStart(2, '0')}-h${h}.jpg`);
}
const longas = await avaliar('JSON.stringify((window.__longas||[]).filter(x=>x[1]>80))');
const marcas = await avaliar('JSON.stringify(window.__marcas||[])');
console.log('marcas:', marcas); console.log('paradas longas:', longas);
for (const l of logs.filter((l) => !/X4000|Program Info Log|vite/.test(l))) console.log('  ', l.slice(0, 600));
ws.close(); chrome.kill();
