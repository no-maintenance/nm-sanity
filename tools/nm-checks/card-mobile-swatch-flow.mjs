// Phone emulation (no hover): tapping a colour circle on a collection card must
// switch the card in place (photo, colour line, sizes, ring, photo link) without
// navigating; tapping the photo opens the selected colour's product page.
import {spawn} from 'child_process';
const BASE=process.argv[2]||'http://localhost:4010'; const PORT=9381, PROFILE='/tmp/nm-mob-'+PORT;
const ch=spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless=new','--disable-gpu','--hide-scrollbars',`--remote-debugging-port=${PORT}`,`--user-data-dir=${PROFILE}`],{stdio:'ignore',detached:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function ws(){for(let i=0;i<40;i++){try{const j=await(await fetch(`http://localhost:${PORT}/json/list`)).json();const p=j.find(t=>t.type==='page');if(p?.webSocketDebuggerUrl)return p.webSocketDebuggerUrl;}catch{}await sleep(300);}throw new Error('no ws');}
const sock=new WebSocket(await ws()); let id=0;const pend=new Map();
const send=(m,p={})=>new Promise(r=>{const i=++id;pend.set(i,r);sock.send(JSON.stringify({id:i,method:m,params:p}));});
await new Promise(r=>sock.onopen=r); sock.onmessage=e=>{const d=JSON.parse(e.data);if(d.id&&pend.has(d.id)){pend.get(d.id)(d.result);pend.delete(d.id);}};
const ev=x=>send('Runtime.evaluate',{expression:x,returnByValue:true}).then(r=>r.result?.value);
await send('Page.enable');await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:3,mobile:true});
await send('Emulation.setTouchEmulationEnabled',{enabled:true});
await send('Emulation.setEmulatedMedia',{features:[{name:'hover',value:'none'},{name:'pointer',value:'coarse'}]});
await send('Page.navigate',{url:BASE+'/collections/new-arrivals'});
const CARD0='a[href*="velum-officer-pants-dust-2"]'; const CARD='[data-nm-card]';
for(let i=0;i<40;i++){if(await ev(`!!document.querySelector('${CARD0} [role=link][aria-label]')`))break;await sleep(400);} await sleep(1200);
await ev(`document.querySelectorAll('.nm-ds-backdrop').forEach(e=>e.remove()); const c0=document.querySelector('${CARD0}').closest('[class*="group/card"]'); c0.setAttribute('data-nm-card','1'); c0.scrollIntoView({block:'center'})`); await sleep(400);
const state=async()=>ev(`(()=>{const c=document.querySelector('${CARD}');const imgs=[...c.querySelectorAll('img')];const top=imgs.find(i=>i.className.includes('z-[2]'))||imgs[0];const lines=[...c.querySelectorAll('.truncate')].map(e=>e.textContent.trim());const sizes=[...c.querySelectorAll('h4')].map(h=>h.textContent.trim()+(h.querySelector('.strike')?'(x)':'')).join(' ');const vis=el=>!!el&&el.getClientRects().length>0;const h4=c.querySelector('h4');const priceEl=[...c.querySelectorAll('span,div')].find(e=>e.children.length===0&&/\$\s?\d/.test(e.textContent));return JSON.stringify({sizesVisible:vis(h4),priceVisible:vis(priceEl),path:location.pathname,photoLink:c.querySelector('a[href*="/products/"]').getAttribute('href').split('/').pop(),hoverNone:matchMedia('(hover: none)').matches,photo:(top.currentSrc||top.src).split('/').pop().split('?')[0].slice(0,28),name:lines[0],colour:lines[1],sizes,ring:[...c.querySelectorAll('[role=link][aria-label]')].map(x=>x.getAttribute('aria-label')+(x.getAttribute('aria-current')?'*':'')).join(', ')})})()`);
const log=(k,v)=>console.log(k.padEnd(30),v);
log('initial', await state());
await ev(`document.querySelector('${CARD} [role=link][aria-label="Olive"]').click()`); await sleep(900);
log('tap Olive circle', await state());
await ev(`document.querySelector('${CARD} [role=link][aria-label="Dust"]').click()`); await sleep(900);
log('tap Dust (own) circle', await state());
await ev(`document.querySelector('${CARD} [role=link][aria-label="Olive"]').click()`); await sleep(900);
await ev(`document.querySelector('${CARD} img').click()`);
for(let i=0;i<40;i++){if(await ev(`location.pathname.includes('/products/') && document.querySelectorAll('div[aria-label="Colour"] a').length>1`))break;await sleep(300);} await sleep(600);
log('tap PHOTO (expect olive PDP)', await ev(`location.pathname+'  swatches: '+[...document.querySelectorAll('div[aria-label="Colour"] a')].map(a=>a.getAttribute('aria-label')+(a.getAttribute('aria-current')?'*':'')).join(', ')`));
try{process.kill(-ch.pid);}catch{} process.exit(0);
