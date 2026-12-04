// Mede a regua num Chrome sem janela (placa real): peso baixado, memoria de textura e tempo de quadro.
// Uso: node scripts/regua/medir.mjs <pasta-ABSOLUTA-para-o-perfil> <endereco-base> [nivel ...]
//   ex.: node scripts/regua/medir.mjs C:/Temp/medir http://127.0.0.1:4341/regua alto medio baixo
//
// Dois numeros de velocidade, porque medem coisas diferentes:
//   "ms por quadro"  a pagina desenha 120 quadros seguidos esperando a placa terminar cada um (le um pixel).
//                    E o custo do desenho; 1000 / ms = quantos quadros por segundo a placa daria sem trava.
//   "fps da pagina"  quadros por segundo contados na pagina rodando normal, com o Chrome sem a trava de
//                    sincronia da tela (--disable-frame-rate-limit). Inclui o custo do navegador.
import { spawn } from 'node:child_process';
import path from 'node:path';

const [, , pasta, base, ...niveis] = process.argv;
const PORTA = 9397; // fora da faixa que scripts/captura.mjs usa (9300 a 9396)
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', `--remote-debugging-port=${PORTA}`, `--user-data-dir=${path.join(pasta, 'perfil-medir')}`,
  '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--enable-gpu', '--ignore-gpu-blocklist',
  '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
  '--disable-frame-rate-limit', '--disable-gpu-vsync', 'about:blank',
], { stdio: 'ignore' });

async function alvo() {
  for (let i = 0; i < 80; i++) {
    try {
      const j = await (await fetch(`http://127.0.0.1:${PORTA}/json`)).json();
      const p = j.find((x) => x.type === 'page');
      if (p) return p.webSocketDebuggerUrl;
    } catch { /* o Chrome ainda esta subindo */ }
    await espera(250);
  }
  throw new Error('o Chrome nao respondeu');
}
const ws = new WebSocket(await alvo());
await new Promise((r) => ws.addEventListener('open', r));
let id = 0;
const pendentes = new Map();
ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); if (d.id) { pendentes.get(d.id)?.(d); pendentes.delete(d.id); } });
const cmd = (method, params = {}) => new Promise((r) => { const i = ++id; pendentes.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const avaliar = async (expression) => {
  const r = await cmd('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description ?? r.result.exceptionDetails.text);
  return r.result?.result?.value;
};
await cmd('Runtime.enable');
await cmd('Page.enable');

const TELAS = [
  { nome: 'computador 1441x900 (1x)', w: 1441, h: 900, dpr: 1, celular: false },
  { nome: 'computador 1441x900 (2x, tela retina)', w: 1441, h: 900, dpr: 2, celular: false },
  { nome: 'celular 391x780 (3x)', w: 391, h: 780, dpr: 3, celular: true },
];

for (const nivel of niveis.length ? niveis : ['alto', 'medio', 'baixo']) {
  for (const t of TELAS) {
    await cmd('Emulation.setDeviceMetricsOverride', { width: t.w, height: t.h, deviceScaleFactor: t.dpr, mobile: t.celular });
    await cmd('Page.navigate', { url: `${base}?apaga=0.5&nivel=${nivel}&medir` });
    await espera(1500);
    await avaliar('new Promise((ok) => { const e = () => window.__regua ? window.__regua.tudo.then(() => ok(1)) : setTimeout(e, 100); e(); })');
    await espera(600);
    const rel = await avaliar('window.__regua.relatorio()');
    const ms = [];
    for (const a of [0, 0.5, 1]) ms.push(await avaliar(`window.__regua.tempoDeQuadro(120, ${a})`));
    // a pagina rodando normal (sem congelar): conta os quadros de 3 segundos
    await cmd('Page.navigate', { url: `${base}?nivel=${nivel}&medir` });
    await espera(1500);
    await avaliar('new Promise((ok) => { const e = () => window.__regua ? window.__regua.tudo.then(() => ok(1)) : setTimeout(e, 100); e(); })');
    await espera(800);
    const fps = await avaliar('new Promise((ok) => { let n = 0; const t0 = performance.now(); const f = (t) => { n++; t - t0 < 3000 ? requestAnimationFrame(f) : ok(n / ((t - t0) / 1000)); }; requestAnimationFrame(f); })');
    console.log(`\n== nivel ${rel.nivel} | ${t.nome} | desenho ${rel.desenho.join('x')} | ${rel.placa}`);
    console.log(`   ms por quadro (apaga 0 / 0,5 / 1): ${ms.map((v) => v.toFixed(2)).join(' / ')}  -> ${ms.map((v) => (1000 / v).toFixed(0)).join(' / ')} quadros por segundo`);
    console.log(`   fps da pagina rodando: ${fps.toFixed(0)}`);
    console.log(`   baixado: ${rel.baixadoMB.toFixed(2)} MB | texturas na placa: ${rel.texturasMB.toFixed(1)} MB | alvos de desenho: ${rel.alvosMB.toFixed(1)} MB | estrelas: ${rel.estrelas}`);
    if (t === TELAS[0]) console.log('   arquivos: ' + rel.arquivos.map((a) => `${a.nome} ${(a.bytes / 1e6).toFixed(2)}`).join(', '));
  }
}
ws.close();
chrome.kill();
