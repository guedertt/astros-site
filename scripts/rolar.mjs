// Rolar o site inteiro (/) do comeco ao ceu num Chrome sem janela e tirar 4 prints (criado em 2026-11-19).
// Uso: node scripts/rolar.mjs <pasta-ABSOLUTA-fora-do-projeto> <largura> <altura>
//   Prints: <largura>-a-inicio, -b-terra (a frase "Num mundo de sites iguais..."), -c-meio, -d-ceu; no fim, a
//   contagem de erros e avisos do console. Precisa do `npm run dev` rodando. A pasta recebe o perfil do Chrome.
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
const [,,dir,w,h] = process.argv; const W=+w,H=+h,PORT=9950+(W%40); const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new',`--remote-debugging-port=${PORT}`,`--user-data-dir=${path.join(dir,'p'+W+Date.now())}`,'--no-first-run',`--window-size=${W},${H}`,'--disable-background-timer-throttling','--disable-renderer-backgrounding','--enable-gpu','--ignore-gpu-blocklist','about:blank'],{stdio:'ignore'});
let wsu; for(let i=0;i<80&&!wsu;i++){try{const j=await(await fetch(`http://127.0.0.1:${PORT}/json`)).json();wsu=j.find(x=>x.type==='page')?.webSocketDebuggerUrl;}catch{} if(!wsu) await sleep(250);}
const ws=new WebSocket(wsu); await new Promise(r=>ws.addEventListener('open',r)); let id=0; const pend=new Map(), ev=[];
ws.addEventListener('message',m=>{const d=JSON.parse(m.data); if(d.id){pend.get(d.id)?.(d);pend.delete(d.id);} else ev.push(d);});
const cmd=(method,params={})=>new Promise(r=>{const i=++id;pend.set(i,r);ws.send(JSON.stringify({id:i,method,params}));});
await cmd('Runtime.enable'); await cmd('Page.enable'); await cmd('Log.enable');
await cmd('Emulation.setDeviceMetricsOverride',{width:W,height:H,deviceScaleFactor:1,mobile:W<500});
const ev_=async e=>(await cmd('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true})).result?.result?.value;
const shot=async n=>{const s=await cmd('Page.captureScreenshot',{format:'png'}); fs.writeFileSync(path.join(dir,n+'.png'),Buffer.from(s.result.data,'base64')); console.log(n,'|',await ev_("document.documentElement.className+' | frases: '+[...document.querySelectorAll('[data-vis]')].map(e=>e.dataset.frase||e.id||e.className).join(',')"));};
await cmd('Page.navigate',{url:'http://127.0.0.1:4330/antiga'}); await sleep(5000); await shot(W+'-a-inicio');
// rola devagar ate o fim da parte do filme (460/980 do curso), depois o resto
const alto = await ev_('document.documentElement.scrollHeight - innerHeight');
for (let f=0; f<=0.47; f+=0.01) { await ev_(`scrollTo(0, ${Math.round(alto*f)})`); await sleep(350); }
await sleep(9000); await shot(W+'-b-terra');
for (let f=0.47; f<=0.75; f+=0.01) { await ev_(`scrollTo(0, ${Math.round(alto*f)})`); await sleep(120); }
await sleep(2500); await shot(W+'-c-meio');
for (let f=0.75; f<=1.001; f+=0.01) { await ev_(`scrollTo(0, ${Math.round(alto*f)})`); await sleep(120); }
await sleep(3500); await shot(W+'-d-ceu');
const erros=ev.filter(e=>e.method==='Runtime.exceptionThrown'||(e.method==='Runtime.consoleAPICalled'&&['error','warning'].includes(e.params.type))||(e.method==='Log.entryAdded'&&e.params.entry.level==='error'));
console.log('erros/avisos:',erros.length); for(const e of erros) console.log('  ', JSON.stringify(e.params).slice(0,260));
ws.close(); chrome.kill();
