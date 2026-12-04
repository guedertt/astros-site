// Abre paginas num Chrome sem janela (GPU real), junta erros de console e tira print. Uso: node ver.mjs <pasta> <larg> <alt> nome=url ...
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
const [, , dir, w, h, ...itens] = process.argv; const PORT = 9300 + (+w % 97);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(dir, 'perfil' + w)}`,
  '--no-first-run', '--no-default-browser-check', `--window-size=${w},${h}`, '--hide-scrollbars', '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
  '--enable-gpu', '--ignore-gpu-blocklist', 'about:blank'], { stdio: 'ignore' });
async function alvo() { for (let i = 0; i < 80; i++) { try { const j = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); const p = j.find(x => x.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch (e) { } await sleep(250); } throw new Error('chrome nao respondeu'); }
const ws = new WebSocket(await alvo()); await new Promise(r => ws.addEventListener('open', r));
let id = 0; const pend = new Map(), ev = [];
ws.addEventListener('message', m => { const d = JSON.parse(m.data); if (d.id) { pend.get(d.id)?.(d); pend.delete(d.id); } else ev.push(d); });
const cmd = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await cmd('Runtime.enable'); await cmd('Page.enable'); await cmd('Log.enable');
await cmd('Emulation.setDeviceMetricsOverride', { width: +w, height: +h, deviceScaleFactor: 1, mobile: +w < 500 });
for (const it of itens) {
  const k = it.indexOf('='), nome = it.slice(0, k), url = it.slice(k + 1); ev.length = 0;
  await cmd('Page.navigate', { url }); await sleep(4200);
  const gpu = await cmd('Runtime.evaluate', { expression: "(()=>{try{const g=document.createElement('canvas').getContext('webgl');const e=g.getExtension('WEBGL_debug_renderer_info');return g.getParameter(e.UNMASKED_RENDERER_WEBGL)}catch(e){return 'sem webgl'}})()", returnByValue: true });
  const s = await cmd('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(dir, nome + '.png'), Buffer.from(s.result.data, 'base64'));
  const erros = ev.filter(e => e.method === 'Runtime.exceptionThrown' || (e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error') || (e.method === 'Log.entryAdded' && e.params.entry.level === 'error'))
    .map(e => e.params.exceptionDetails ? (e.params.exceptionDetails.exception?.description || e.params.exceptionDetails.text) : e.params.entry ? e.params.entry.text + ' ' + (e.params.entry.url || '') : JSON.stringify(e.params.args?.map(a => a.value || a.description)));
  console.log(nome, '| erros:', erros.length ? erros.join(' || ').slice(0, 600) : 0, '|', String(gpu.result?.result?.value).slice(0, 60));
}
ws.close(); chrome.kill();
