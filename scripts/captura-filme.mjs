// Igual ao captura.mjs, com tres diferencas para o filme da parte 1:
//   - pede a placa de video dedicada (--force_high_performance_gpu) e imprime qual placa desenhou;
//   - o perfil temporario do Chrome vai para a pasta temporaria do sistema, nao para a pasta dos prints;
//   - sabe rolar a pagina de verdade (para conferir o scroll, nao so o parametro ?g=).
// Uso: node scripts/captura-filme.mjs <pasta> <larg> <alt> [--espera=4200] [--rolar=0.5,2,3.4] [--fps] [--gpu=integrada] nome=url ...
//   --fps: conta quadros por segundo durante 2 s.  --gpu=integrada: nao pede a placa dedicada (mede na Intel).
//   --rolar: depois de abrir cada url, rola ate cada numero de telas e salva nome-r<telas>.png
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const [, , dir, w, h, ...resto] = process.argv;
const opc = Object.fromEntries(resto.filter(a => a.startsWith('--')).map(a => a.slice(2).split('=')));
const itens = resto.filter(a => !a.startsWith('--'));
const espera = +(opc.espera ?? 4200), rolar = opc.rolar ? opc.rolar.split(',').map(Number) : [];
const PORT = 9400 + (+w % 97);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const perfil = path.join(os.tmpdir(), 'astros-chrome-' + w); // um perfil por largura, reaproveitado: nao junta lixo
fs.mkdirSync(dir, { recursive: true });
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${perfil}`,
  '--no-first-run', '--no-default-browser-check', `--window-size=${w},${h}`, '--hide-scrollbars', '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
  '--enable-gpu', '--ignore-gpu-blocklist', ...(opc.gpu === 'integrada' ? [] : ['--force_high_performance_gpu']), 'about:blank'], { stdio: 'ignore' });
async function alvo() { for (let i = 0; i < 80; i++) { try { const j = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); const p = j.find(x => x.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch (e) { } await sleep(250); } throw new Error('chrome nao respondeu'); }
let codigo = 0;
try {
  const ws = new WebSocket(await alvo()); await new Promise(r => ws.addEventListener('open', r));
  let id = 0; const pend = new Map(), ev = [];
  ws.addEventListener('message', m => { const d = JSON.parse(m.data); if (d.id) { pend.get(d.id)?.(d); pend.delete(d.id); } else ev.push(d); });
  const cmd = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const js = async expression => (await cmd('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.result?.value;
  const print = async nome => { const s = await cmd('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(dir, nome + '.png'), Buffer.from(s.result.data, 'base64')); };
  await cmd('Runtime.enable'); await cmd('Page.enable'); await cmd('Log.enable');
  await cmd('Emulation.setDeviceMetricsOverride', { width: +w, height: +h, deviceScaleFactor: 1, mobile: +w < 500 });
  for (const it of itens) {
    const k = it.indexOf('='), nome = it.slice(0, k), url = it.slice(k + 1); ev.length = 0;
    await cmd('Page.navigate', { url }); await sleep(espera);
    const gpu = await js("(()=>{try{const g=document.createElement('canvas').getContext('webgl');const e=g.getExtension('WEBGL_debug_renderer_info');return g.getParameter(e.UNMASKED_RENDERER_WEBGL)}catch(e){return 'sem webgl'}})()");
    const qps = 'fps' in opc ? await js('new Promise(r => { let n = 0; const t0 = performance.now(); const f = () => { n++; performance.now() - t0 < 2000 ? requestAnimationFrame(f) : r(Math.round(n / 2)); }; requestAnimationFrame(f); })') : null;
    if (rolar.length) for (const g of rolar) { await js(`scrollTo(0, ${g} * document.getElementById('filme').clientHeight)`); await sleep(1800); await print(`${nome}-r${g}`); }
    else await print(nome);
    const erros = ev.filter(e => e.method === 'Runtime.exceptionThrown' || (e.method === 'Runtime.consoleAPICalled' && (e.params.type === 'error' || e.params.type === 'warning')) || (e.method === 'Log.entryAdded' && e.params.entry.level === 'error'))
      .map(e => e.params.exceptionDetails ? (e.params.exceptionDetails.exception?.description || e.params.exceptionDetails.text) : e.params.entry ? e.params.entry.text + ' ' + (e.params.entry.url || '') : JSON.stringify(e.params.args?.map(a => a.value || a.description)));
    console.log(nome, '| erros e avisos:', erros.length ? erros.join(' || ').slice(0, 1800) : 0, '|', String(gpu).slice(0, 70), qps === null ? '' : '| quadros por segundo: ' + qps);
    if (erros.length) codigo = 1;
  }
  ws.close();
} finally {
  chrome.kill();
}
process.exit(codigo);
