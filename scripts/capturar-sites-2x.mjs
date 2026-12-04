// Recaptura os sites falsos (referencias/sites-genericos/html) para a abertura nova (src/abertura/):
//   - site-NN-pc-2x.webp: a primeira tela, 1440x900 com densidade 2 (2880x1800), nítida em tela retina
//     (Guilherme, 2026-11-25: "parece que ta em uma resolucao menor");
//   - site-NN-uso.webp: a página até 3000 px de altura, a 0,6 (864 px de largura): as telas do túnel que alguém "usa"
//     rolam por ela (pequena de propósito: dez páginas inteiras em 2x passariam de 1 GB na placa);
//   - a Astros falsa (site-astros.html; Guilherme, 2026-11-25: "faz uma pagina generica da astros"): a página vai para
//     public/ativos/sites/astros-falso.html (ela roda de verdade num iframe) e duas fotos 1440x1100 em 2x, no topo e
//     rolada ROLADO px (onde a versão A da passagem solta a página): no instante em que a página real some, a foto
//     toma o lugar dela sem salto. As duas fotos saem sem o botão fixo de WhatsApp: a altura da janela de quem visita
//     muda o lugar dele, então ele vem à parte (site-astros-wa-2x.png, fundo transparente, 110x110 css no canto de
//     baixo à direita) e o desenho o põe no canto da janela de cada um.
// Uso: node scripts/capturar-sites-2x.mjs <pasta-temporaria-ABSOLUTA>
import { spawn } from 'node:child_process'; import path from 'node:path'; import fs from 'node:fs'; import url from 'node:url';
const ROLADO = 500;   // o mesmo valor de ROLADO em src/abertura/passagem.ts
const [, , tmp] = process.argv; if (!tmp) { console.error('falta a pasta temporaria'); process.exit(1); }
const raiz = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PORT = 9300 + Math.floor(Math.random() * 500);
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(tmp, 'p-' + Date.now())}`, '--no-first-run', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
let wsu; for (let i = 0; i < 80 && !wsu; i++) { try { const j = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); wsu = j.find((x) => x.type === 'page')?.webSocketDebuggerUrl; } catch {} if (!wsu) await sleep(250); }
const ws = new WebSocket(wsu); await new Promise((r) => ws.addEventListener('open', r)); let id = 0; const pend = new Map();
ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); if (d.id) { pend.get(d.id)?.(d); pend.delete(d.id); } });
const cmd = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await cmd('Page.enable'); await cmd('Runtime.enable');
const salvar = (nome, f) => { const saida = path.join(raiz, 'public/ativos/sites', nome); fs.writeFileSync(saida, Buffer.from(f.result.data, 'base64')); console.log(nome, fs.statSync(saida).size); };
const abrir = async (arq, alto, escala) => {
  await cmd('Emulation.setDeviceMetricsOverride', { width: 1440, height: alto, deviceScaleFactor: escala, mobile: false });
  await cmd('Page.navigate', { url: url.pathToFileURL(arq).href });
  await sleep(1500);
};
const foto = (y, alto, escala, q = 92) => cmd('Page.captureScreenshot', { format: 'webp', quality: q, captureBeyondViewport: true, clip: { x: 0, y, width: 1440, height: alto, scale: escala } });
for (const nn of process.env.SO_ASTROS ? [] : Array.from({ length: 10 }, (_, i) => String(i + 1).padStart(2, '0'))) {
  const arq = path.join(raiz, 'referencias/sites-genericos/html', `site-${nn}.html`);
  await abrir(arq, 900, 2);
  salvar(`site-${nn}-pc-2x.webp`, await foto(0, 900, 1));
  await abrir(arq, 900, 1);
  const alto = (await cmd('Runtime.evaluate', { expression: 'document.documentElement.scrollHeight', returnByValue: true })).result.result.value;
  salvar(`site-${nn}-uso.webp`, await foto(0, Math.min(3000, alto), 0.6, 88));
}
const astros = path.join(raiz, 'referencias/sites-genericos/html/site-astros.html');
const css = (regra) => cmd('Runtime.evaluate', { expression: `document.head.insertAdjacentHTML('beforeend', '<style>${regra}</style>')` });
await abrir(astros, 1100, 2);
await css('.zap{display:none!important}'); await sleep(300);
salvar('site-astros-topo-2x.webp', await foto(0, 1100, 1));
await cmd('Runtime.evaluate', { expression: `scrollTo(0, ${ROLADO})` }); await sleep(400);
salvar('site-astros-rolado-2x.webp', await cmd('Page.captureScreenshot', { format: 'webp', quality: 92 }));
// o botão de WhatsApp sozinho, com a sombra, sobre fundo transparente
await abrir(astros, 900, 2);
await css('html,body{background:transparent!important}body>*:not(.zap){visibility:hidden!important}');
await cmd('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } }); await sleep(300);
salvar('site-astros-wa-2x.png', await cmd('Page.captureScreenshot', { format: 'png', clip: { x: 1330, y: 790, width: 110, height: 110, scale: 1 } }));
ws.close(); chrome.kill();
