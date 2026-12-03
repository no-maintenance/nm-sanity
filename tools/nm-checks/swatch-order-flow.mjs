// Click-flow check for colour-swatch ORDER: direct visit, swatch clicks on the
// PDP (client navigation), and card-circle click into the PDP.
import {spawn} from 'child_process';
const BASE=process.argv[2]||'http://localhost:4010'; const PORT=9371, PROFILE='/tmp/nm-flow-'+PORT;
const ch=spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless=new','--disable-gpu','--hide-scrollbars',`--remote-debugging-port=${PORT}`,`--user-data-dir=${PROFILE}`],{stdio:'ignore',detached:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function ws(){for(let i=0;i<40;i++){try{const j=await(await fetch(`http://localhost:${PORT}/json/list`)).json();const p=j.find(t=>t.type==='page');if(p?.webSocketDebuggerUrl)return p.webSocketDebuggerUrl;}catch{}await sleep(300);}throw new Error('no ws');}
const sock=new WebSocket(await ws()); let id=0;const pend=new Map();
const send=(m,p={})=>new Promise(r=>{const i=++id;pend.set(i,r);sock.send(JSON.stringify({id:i,method:m,params:p}));});
await new Promise(r=>sock.onopen=r); sock.onmessage=e=>{const d=JSON.parse(e.data);if(d.id&&pend.has(d.id)){pend.get(d.id)(d.result);pend.delete(d.id);}};
const ev=x=>send('Runtime.evaluate',{expression:x,returnByValue:true}).then(r=>r.result?.value);
await send('Page.enable');await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
const ORDER=`[...document.querySelectorAll('div[aria-label="Colour"] a')].map(a=>a.getAttribute('aria-label')+(a.getAttribute('aria-current')?'*':'')).join(', ')`;
const goto=async u=>{await send('Page.navigate',{url:u});for(let i=0;i<40;i++){if(await ev(`document.querySelectorAll('div[aria-label="Colour"] a, [role=link][aria-label]').length>0`))break;await sleep(400);}await sleep(800);await ev(`document.querySelectorAll('.nm-ds-backdrop').forEach(e=>e.remove())`);};
const waitPath=async part=>{for(let i=0;i<40;i++){if(await ev(`location.pathname.includes(${JSON.stringify(part)}) && document.querySelectorAll('div[aria-label="Colour"] a').length>1`))break;await sleep(300);}await sleep(600);};
const clickSwatch=async label=>{await ev(`[...document.querySelectorAll('div[aria-label="Colour"] a')].find(a=>a.getAttribute('aria-label')===${JSON.stringify(label)}).click()`);};
const log=(k,v)=>console.log(k.padEnd(46),v);
await goto(BASE+'/products/202xx-leather-trucker-jacket-brown'); log('direct: brown PDP', await ev(ORDER));
await clickSwatch('Black'); await waitPath('jacket-black'); log('  click Black  (expect Brown, Black*)', await ev(ORDER));
await clickSwatch('Brown'); await waitPath('jacket-brown'); log('  click Brown  (expect Brown*, Black)', await ev(ORDER));
await goto(BASE+'/products/202xx-leather-trucker-jacket-black'); log('direct: black PDP (expect Black*, Brown)', await ev(ORDER));
await clickSwatch('Brown'); await waitPath('jacket-brown'); log('  click Brown  (expect Black, Brown*)', await ev(ORDER));
await goto(BASE+'/collections/new-arrivals');
const cardOrder=await ev(`[...document.querySelector('a[href*="velum-officer-pants-dust-2"]').closest('[class*="group/card"]').querySelectorAll('[role=link][aria-label]')].map(x=>x.getAttribute('aria-label')+(x.getAttribute('aria-current')?'*':'')).join(', ')`);
log('card velum dust-2', cardOrder);
await ev(`document.querySelector('a[href*="velum-officer-pants-dust-2"]').closest('[class*="group/card"]').querySelector('[role=link][aria-label="Olive"]').click()`); await waitPath('velum-officer-pants'); 
log('  click Olive circle (expect Dust, …, Olive*)', await ev(ORDER)+'   @ '+await ev('location.pathname'));
// Regression (Daniel, 2026-12-03 recording): picking a SIZE after switching colour
// must not re-order the row (size nav replaces history state; anchor must survive).
await goto(BASE+'/products/dark-wash-japanese-haze-denim'); log('direct: haze dark-wash PDP', await ev(ORDER));
await clickSwatch('Garage-Wash'); await waitPath('garage-wash'); log('  click Garage-Wash (expect Dark-Wash, Garage-Wash*)', await ev(ORDER));
const SIZE_BTN=`[...document.querySelectorAll('button')].find(b=>/^(30|32|34|36)$/.test(b.textContent.trim()) && !b.disabled)`;
const sizeLabel=await ev(SIZE_BTN+'?.textContent.trim()');
await ev(SIZE_BTN+'.click()'); for(let i=0;i<30;i++){if(await ev('location.search.includes("variant=")'))break;await sleep(300);} await sleep(800);
log('  click size '+sizeLabel+' (expect Dark-Wash, Garage-Wash*)', await ev(ORDER)+'   @ '+await ev('location.pathname+location.search'));
const SIZE_BTN2=`[...document.querySelectorAll('button')].find(b=>/^(30|32|34|36)$/.test(b.textContent.trim()) && !b.disabled && b.textContent.trim()!==${JSON.stringify(sizeLabel)})`;
const sizeLabel2=await ev(SIZE_BTN2+'?.textContent.trim()');
await ev(SIZE_BTN2+'.click()'); await sleep(1500);
log('  click size '+sizeLabel2+' (expect same order)', await ev(ORDER)+'   @ '+await ev('location.pathname+location.search'));
try{process.kill(-ch.pid);}catch{} process.exit(0);
