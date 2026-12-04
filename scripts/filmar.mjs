// Filma uma pagina rodando de verdade (Chrome sem janela, placa real): um print a cada <passo> ms entre <de> e <ate>
// segundos depois de abrir. Serve para julgar movimento (a passagem, raios, estrelas cadentes), que print parado nao
// mostra. Uso: node scripts/filmar.mjs <pasta-ABSOLUTA> <url> <de> <ate> <passo>   (ROLA=<px> rola a pagina <px> a
// cada quadro, e 4 vezes por segundo antes de comecar). Imprime no fim o que saiu no console. Criado em 2026-11-24.
import { spawn } from 'node:child_process'; import path from 'node:path'; import fs from 'node:fs';
const [,,dir,url,de,ate,passo] = process.argv; const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const PORT=9300+Math.floor(Math.random()*500);
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new',`--remote-debugging-port=${PORT}`,`--user-data-dir=${path.join(dir,'p-'+Date.now())}`,'--no-first-run','--window-size=1280,720','--disable-background-timer-throttling','--disable-renderer-backgrounding','--enable-gpu','--ignore-gpu-blocklist','about:blank'],{stdio:'ignore'});
let wsu; for(let i=0;i<80&&!wsu;i++){try{const j=await(await fetch(`http://127.0.0.1:${PORT}/json`)).json();wsu=j.find(x=>x.type==='page')?.webSocketDebuggerUrl;}catch{} if(!wsu) await sleep(250);}
const ws=new WebSocket(wsu); await new Promise(r=>ws.addEventListener('open',r)); let id=0; const pend=new Map(), logs=[];
ws.addEventListener('message',m=>{const d=JSON.parse(m.data); if(d.id){pend.get(d.id)?.(d);pend.delete(d.id);} else if(d.method==='Runtime.consoleAPICalled') logs.push(d.params.type+': '+d.params.args.map(a=>a.value??a.description).join(' ')); else if(d.method==='Runtime.exceptionThrown') logs.push('EXCECAO: '+(d.params.exceptionDetails.exception?.description||d.params.exceptionDetails.text));});
const cmd=(method,params={})=>new Promise(r=>{const i=++id;pend.set(i,r);ws.send(JSON.stringify({id:i,method,params}));});
await cmd('Runtime.enable'); await cmd('Page.enable');
await cmd('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
const t0=Date.now(); await cmd('Page.navigate',{url});
if (process.env.ROLA) { for (let s=0; s<+de*4; s++) { await sleep(250); await cmd('Runtime.evaluate',{expression:'scrollBy(0,'+process.env.ROLA+')'}); } } else await sleep(+de*1000); let k=0;
while ((Date.now()-t0)/1000 < +ate) { if (process.env.ROLA) await cmd('Runtime.evaluate',{expression:'scrollBy(0,'+process.env.ROLA+')'}); const s=((Date.now()-t0)/1000).toFixed(1); const f=await cmd('Page.captureScreenshot',{format:'jpeg',quality:70}); fs.writeFileSync(path.join(dir, `q${String(k++).padStart(2,'0')}-${s}s.jpg`), Buffer.from(f.result.data,'base64')); await sleep(+passo); }
for (const l of logs.filter(l=>!/X4000|Program Info Log/.test(l))) console.log('  ', l.slice(0,900));
ws.close(); chrome.kill();
