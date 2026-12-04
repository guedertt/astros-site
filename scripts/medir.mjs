// Medir uma pagina num Chrome sem janela (criado em 2026-11-19, na otimizacao; ver HANDOFF.md).
// Uso: node scripts/medir.mjs <pasta-ABSOLUTA-fora-do-projeto> <largura> <altura> <espera_ms> "nome=url @@ expressao" ...
//   Abre cada url, espera, avalia a expressao (pode ser promessa) e imprime o resultado, mais os avisos do console
//   e as paradas longas (window.__longas: [segundo, ms]). FOTO=<pasta> tambem salva um print de cada uma.
//   A pasta recebe os perfis do Chrome (p-*): use uma pasta temporaria, nao o projeto.
// Exemplo (ms por quadro da Terra no nivel baixo, resolucao travada, 60 quadros com as cidades acesas):
//   node scripts/medir.mjs C:/temp/m 1920 1080 20000 "baixo=http://127.0.0.1:4330/regua?nivel=baixo&medir&escala=1 @@ window.__regua.tudo.then(() => window.__regua.tempoDeQuadro(60, 0))"
import { spawn } from 'node:child_process'; import path from 'node:path';
const [,,dir,w,h,espera,...itens] = process.argv; const W=+w,H=+h; const sleep=ms=>new Promise(r=>setTimeout(r,ms));
for (const it of itens) {
  const nome = it.slice(0, it.indexOf('=')); const resto = it.slice(it.indexOf('=')+1); const k = resto.indexOf(' @@ ');
  const url = k < 0 ? resto : resto.slice(0, k); const expr = k < 0 ? 'null' : resto.slice(k+4);
  const PORT=9300+Math.floor(Math.random()*500);
  const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new',`--remote-debugging-port=${PORT}`,`--user-data-dir=${path.join(dir,'p-'+nome+'-'+Date.now())}`,'--no-first-run',`--window-size=${W},${H}`,'--disable-background-timer-throttling','--disable-renderer-backgrounding','--enable-gpu','--ignore-gpu-blocklist','about:blank'],{stdio:'ignore'});
  let wsu; for(let i=0;i<80&&!wsu;i++){try{const j=await(await fetch(`http://127.0.0.1:${PORT}/json`)).json();wsu=j.find(x=>x.type==='page')?.webSocketDebuggerUrl;}catch{} if(!wsu) await sleep(250);}
  const ws=new WebSocket(wsu); await new Promise(r=>ws.addEventListener('open',r)); let id=0; const pend=new Map(), logs=[];
  ws.addEventListener('message',m=>{const d=JSON.parse(m.data); if(d.id){pend.get(d.id)?.(d);pend.delete(d.id);} else if(d.method==='Runtime.consoleAPICalled') logs.push(d.params.type+': '+d.params.args.map(a=>a.value??a.description).join(' ')); else if(d.method==='Log.entryAdded') logs.push('LOG '+d.params.entry.level+': '+d.params.entry.text); else if(d.method==='Runtime.exceptionThrown') logs.push('EXCECAO: '+(d.params.exceptionDetails.exception?.description||d.params.exceptionDetails.text));});
  const cmd=(method,params={})=>new Promise(r=>{const i=++id;pend.set(i,r);ws.send(JSON.stringify({id:i,method,params}));});
  await cmd('Runtime.enable'); await cmd('Page.enable'); await cmd('Log.enable');
  await cmd('Emulation.setDeviceMetricsOverride',{width:W,height:H,deviceScaleFactor:1,mobile:false});
  await cmd('Page.addScriptToEvaluateOnNewDocument',{source:`window.__longas=[];try{new PerformanceObserver(l=>{for(const e of l.getEntries()) if(e.duration>200) window.__longas.push([Math.round(e.startTime/100)/10, Math.round(e.duration)]);}).observe({type:'longtask',buffered:true});}catch(e){}`});
  const t0=Date.now(); await cmd('Page.navigate',{url}); await sleep(+espera);
  const r=await cmd('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:true});
  if (process.env.FOTO) { const f=await cmd('Page.captureScreenshot',{format:'png'}); (await import('node:fs')).writeFileSync(path.join(process.env.FOTO, nome+'.png'), Buffer.from(f.result.data,'base64')); }
  console.log(`== ${nome} (${((Date.now()-t0)/1000).toFixed(1)} s)`, JSON.stringify(r.result?.result?.value ?? r.result?.exceptionDetails?.exception?.description ?? r.result?.exceptionDetails?.text));
  for (const l of logs.filter(l=>!/X4000|Program Info Log/.test(l)).slice(-30)) console.log('   ', l.slice(0,220));
  ws.close(); chrome.kill(); await sleep(500);
}
