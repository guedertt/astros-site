// Mede o filme da abertura como a pessoa vê (2026-12-03, noite; Guilherme: "ainda está travando no meu pc, a partir do
// momento em que ele sai do monitor ja começa a travar e gargalar"). Abre a abertura (?auto&medir), espera o scroll e
// rola o filme inteiro até as nuvens com um jeito de rolar escolhido; a cada quadro da página anota o tempo, o quadro
// pedido (fv) e o que de fato apareceu (mostrado). Duas coisas travam para quem olha:
//   - o quadro da página que demora (> 25 ms = perdeu uma batida da tela de 60 Hz; > 50 ms = travada);
//   - o quadro do filme atrasado: a página anda, mas o vídeo mostra outro quadro (o pedido ainda não decodificou) e
//     a imagem para e depois pula. Isso não aparece no tempo por quadro.
// Uso: node scripts/abertura/medir-filme.mjs [--janela] [--modo roda|rapido] [--url URL] [--saida arq.json]
//   --janela abre o Chrome de verdade, com janela (o caminho até a tela é o da pessoa); sem ela, sem janela.
//   MEDIR SEMPRE COM --janela: sem janela o Chrome não mostrou a travada do decodificador da placa (2026-12-03).
//   Na url, &gpu junta o tempo de placa de cada parte (filme, túnel) por trecho.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const args = process.argv.slice(2);
const opc = (n, p) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : p; };
const janela = args.includes('--janela');
const modo = opc('--modo', 'roda');
const url = opc('--url', 'http://127.0.0.1:4330/abertura?auto&medir');
const W = 1920, H = 1080;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PORT = 9300 + Math.floor(Math.random() * 400);
const flags = [`--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(os.tmpdir(), 'medir-filme-' + Date.now())}`,
  '--no-first-run', '--no-default-browser-check', `--window-size=${W},${H}`, '--window-position=0,0',
  // a janela de teste pode ficar atrás de outra (o Windows não deixa ela tomar a frente): sem estas, o Chrome a trata
  // como escondida e segura os quadros, e a medida mede isso
  '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', 'about:blank'];
if (!janela) flags.unshift('--headless=new', '--enable-gpu', '--ignore-gpu-blocklist');
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', flags, { stdio: 'ignore' });
let wsu;
for (let i = 0; i < 80 && !wsu; i++) {
  try { const j = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); wsu = j.find((x) => x.type === 'page')?.webSocketDebuggerUrl; } catch {}
  if (!wsu) await sleep(250);
}
const ws = new WebSocket(wsu);
await new Promise((r) => ws.addEventListener('open', r));
let id = 0; const pend = new Map(); const erros = [];
ws.addEventListener('message', (m) => {
  const d = JSON.parse(m.data);
  if (d.id) { pend.get(d.id)?.(d); pend.delete(d.id); }
  else if (d.method === 'Runtime.exceptionThrown') erros.push(d.params.exceptionDetails?.exception?.description?.slice(0, 200));
  else if (d.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(d.params.type)) erros.push(d.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 200));
});
const cmd = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const avaliar = async (e) => (await cmd('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result?.result?.value;
await cmd('Runtime.enable'); await cmd('Page.enable');
if (!janela) await cmd('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
await cmd('Page.addScriptToEvaluateOnNewDocument', { source: `window.__q = []; (function c(t){ const a = window.__abertura; window.__q.push([t, a && a.fv !== undefined ? a.fv : -1, a && a.mostrado !== undefined ? a.mostrado : -1, a ? a.fase : '']); requestAnimationFrame(c); })(performance.now());` });
await cmd('Page.navigate', { url });
const info = await (async () => {
  for (let i = 0; i < 40; i++) {
    await sleep(250);
    const g = await avaliar(`(async () => { const c = document.createElement('canvas').getContext('webgl2'); const e = c && c.getExtension('WEBGL_debug_renderer_info'); if (!e) return null;
      const hw = await VideoDecoder.isConfigSupported({ codec: 'avc1.640028', codedWidth: 1920, codedHeight: 1080, hardwareAcceleration: 'prefer-hardware' }).then((r) => r.supported).catch(() => 'erro');
      return { placa: c.getParameter(e.UNMASKED_RENDERER_WEBGL), decodificadorNaPlaca: hw, dpr: devicePixelRatio, janela: innerWidth + 'x' + innerHeight }; })()`);
    if (g) return g;
  }
})();
console.log(`modo ${modo}, ${janela ? 'com janela' : 'sem janela'}:`, JSON.stringify(info));
const t0 = Date.now();
for (let i = 0; i < 480; i++) {
  await sleep(250);
  const e = JSON.parse((await avaliar('JSON.stringify(window.__abertura ?? null)')) ?? 'null');
  if (e?.fase === 'rolar') break;
}
console.log(`scroll liberado depois de ${((Date.now() - t0) / 1000).toFixed(1)} s; visível: ${await avaliar('document.visibilityState')}, foco: ${await avaliar('document.hasFocus()')}`);
await sleep(1500);
const inicio = await avaliar('performance.now()');
const fAgora = async () => JSON.parse((await avaliar('JSON.stringify(window.__abertura ?? null)')) ?? 'null')?.fv ?? 0;
const roda = (dy) => cmd('Input.dispatchMouseEvent', { type: 'mouseWheel', x: W / 2, y: H / 2, deltaX: 0, deltaY: dy });
// um "gesto" de rolar em cada modo: a roda do mouse (dentes de 100 px a cada 40 ms), o touchpad (deltas pequenos a cada
// 16 ms, com a inércia caindo) ou rápido (dentes de 100 px a cada 16 ms)
async function gesto(sentido, forca) {
  if (modo === 'touchpad') {
    let v = 40 * forca;
    while (v > 1.5) { await roda(sentido * Math.round(v)); await sleep(16); v *= 0.955; }
  } else if (modo === 'rapido') {
    for (let i = 0; i < 10 * forca; i++) { await roda(sentido * 100); await sleep(16); }
  } else {
    for (let i = 0; i < 8 * forca; i++) { await roda(sentido * 100); await sleep(40); }
  }
}
// o roteiro: desce o filme inteiro, com pausas e duas voltas (na janela e na cidade), até a beira da nuvem
let voltas = 0;
for (let k = 0; k < 200; k++) {
  const f = await fAgora();
  if (f >= 262) break;
  if ((voltas === 0 && f > 95) || (voltas === 1 && f > 170)) { await gesto(-1, 0.6); await sleep(500); voltas++; }
  await gesto(1, 1);
  await sleep(k % 3 === 2 ? 900 : 250);
}
await sleep(800);
const q = JSON.parse(await avaliar(`JSON.stringify(window.__q.filter((x) => x[0] >= ${inicio}))`));
const longas = JSON.parse(await avaliar('JSON.stringify(window.__longas || [])'));
const marcas = JSON.parse(await avaliar('JSON.stringify(window.__marcas || [])'));
// por quadro da página: [dt, fv, mostrado]
const linhas = [];
for (let i = 1; i < q.length; i++) if (q[i][3] === 'rolar' && q[i][1] >= 0) linhas.push([q[i][0] - q[i - 1][0], q[i][1], q[i][2], q[i][0]]);
const resumo = (ls) => {
  const o = ls.map((l) => l[0]).sort((a, b) => a - b);
  const p = (x) => o[Math.min(o.length - 1, Math.floor(x * o.length))];
  const atras = ls.filter((l) => l[2] >= 0 && l[2] !== Math.floor(l[1] + 1e-6));
  const lag = atras.length ? atras.reduce((s, l) => s + Math.abs(Math.floor(l[1] + 1e-6) - l[2]), 0) / atras.length : 0;
  return `${String(ls.length).padStart(4)} quadros  mediana ${p(.5).toFixed(1).padStart(5)} p90 ${p(.9).toFixed(1).padStart(5)} p99 ${p(.99).toFixed(1).padStart(6)} ms  ` +
    `>25ms ${(100 * ls.filter((l) => l[0] > 25).length / ls.length).toFixed(0).padStart(3)}%  >50ms ${String(ls.filter((l) => l[0] > 50).length).padStart(3)}  ` +
    `filme atrasado ${(100 * atras.length / ls.length).toFixed(0).padStart(3)}% (média ${lag.toFixed(1)} quadros)`;
};
console.log(`TUDO            ${resumo(linhas)}`);
for (let a = 36; a < 279; a += 20) {
  const ls = linhas.filter((l) => l[1] >= a && l[1] < a + 20);
  if (ls.length > 5) console.log(`f ${String(a).padStart(3)}-${String(a + 19).padEnd(3)}      ${resumo(ls)}`);
}
console.log('travadas > 50 ms (s, ms, f):', linhas.filter((l) => l[0] > 50).map((l) => `${((l[3] - inicio) / 1000).toFixed(1)}/${l[0].toFixed(0)}/${l[1].toFixed(0)}`).join(' '));
console.log('tarefas longas (s, ms):', JSON.stringify(longas.filter((x) => x[0] * 1000 >= inicio && x[1] > 50)));
// cada marca da Terra com o quadro do filme que estava na tela naquela hora (a travada de um passo só some se a imagem
// estiver parada, sem o túnel vivo no monitor)
const fNa = (t) => { const x = q.find((e) => e[0] >= t * 1000); return x ? (x[1] >= 0 ? `f ${x[1].toFixed(0)}` : x[3] || '-') : 'depois'; };
console.log('marcas da Terra:', marcas.map((m) => { const [n, t] = m.split(' '); return `${n} ${t} (${fNa(Number(t))})`; }).join(' | '));
// ?gpu: o tempo de placa de cada parte, por trecho do filme (consulta de tempo da WebGL)
const gpu = JSON.parse((await avaliar('JSON.stringify(window.__gpu || [])')) ?? '[]');
if (gpu.length) {
  const med = (xs, p) => { const o = [...xs].sort((a, b) => a - b); return o.length ? o[Math.min(o.length - 1, Math.floor(p * o.length))].toFixed(1) : '-'; };
  for (let a = 36; a < 279; a += 20) {
    const fl = gpu.filter((g) => g[0] === 'filme' && g[1] >= a && g[1] < a + 20).map((g) => g[2]);
    const tu = gpu.filter((g) => g[0] === 'tunel' && g[1] >= a && g[1] < a + 20).map((g) => g[2]);
    if (fl.length) console.log(`placa f ${String(a).padStart(3)}-${String(a + 19).padEnd(3)}  filme mediana ${med(fl, .5).padStart(6)} p90 ${med(fl, .9).padStart(6)} ms (${fl.length})   túnel mediana ${med(tu, .5).padStart(6)} p90 ${med(tu, .9).padStart(6)} ms (${tu.length})`);
  }
} else console.log('sem tempos de placa (?gpu desligado ou sem a extensão):', await avaliar('window.__temGpu'));
if (erros.length) console.log('CONSOLE:', [...new Set(erros)].join('\n  '));
if (opc('--saida')) fs.writeFileSync(opc('--saida'), JSON.stringify({ info, modo, janela, linhas, inicio, longas, marcas, gpu }));
ws.close();
chrome.kill();
