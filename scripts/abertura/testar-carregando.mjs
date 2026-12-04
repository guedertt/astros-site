// Testa a tela de carregamento da abertura (2026-12-02): prints carregando, pronta e da explosão depois do clique na
// estrela (o clique é um clique de mouse de verdade, no meio da estrela). Imprime o tempo até ficar pronta e os erros.
// Uso: node scripts/abertura/testar-carregando.mjs <pasta-ABSOLUTA> [url] (padrão: /abertura?medir)
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const [, , dir, url = 'http://127.0.0.1:4330/abertura?medir'] = process.argv;
fs.mkdirSync(dir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const L = Number(process.env.LARGURA ?? 1600), A = Number(process.env.ALTURA ?? 900);
const PORT = 9850 + Math.floor(Math.random() * 100);
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${path.join(os.tmpdir(), 'carr-' + Date.now())}`, '--no-first-run', `--window-size=${L},${A}`, '--enable-gpu', '--ignore-gpu-blocklist', 'about:blank'], { stdio: 'ignore' });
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
const foto = async (nome) => { const f = await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 80 }); fs.writeFileSync(path.join(dir, nome), Buffer.from(f.result.data, 'base64')); };
await cmd('Runtime.enable');
await cmd('Page.enable');
await cmd('Emulation.setDeviceMetricsOverride', { width: L, height: A, deviceScaleFactor: 1, mobile: false });
const t0 = Date.now();
await cmd('Page.navigate', { url });
await sleep(120);
await foto('0-instante-zero.jpg');
await sleep(1400);
await foto('1-carregando.jpg');
console.log('barra em 1,5 s:', await avaliar("document.getElementById('ab-car-fio')?.style.transform"));
let pronta = false;
for (let i = 0; i < 240 && !pronta; i++) { pronta = await avaliar("!!document.querySelector('.ab-carregando.pronta')"); if (!pronta) await sleep(250); }
console.log(`pronta em ${((Date.now() - t0) / 1000).toFixed(1)} s:`, pronta);
await sleep(600);
await foto('2-pronta.jpg');
const c = await avaliar("(()=>{const r=document.getElementById('ab-estrela').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()");
for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await cmd('Input.dispatchMouseEvent', { type, x: c[0], y: c[1], button: 'left', clickCount: 1 });
for (const [ms, nome] of [[150, '3-explode-0.15.jpg'], [350, '4-explode-0.5.jpg'], [450, '5-explode-0.95.jpg'], [450, '6-explode-1.4.jpg'], [700, '7-site.jpg']]) { await sleep(ms); await foto(nome); }
console.log('tela de carregamento ainda existe:', await avaliar("!!document.getElementById('ab-carregando')"));
for (const l of logs.filter((x) => /EXCECAO|error|warn/i.test(x))) console.log('  ', l.slice(0, 300));
ws.close();
chrome.kill();
