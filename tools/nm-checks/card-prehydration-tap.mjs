import {spawn} from 'child_process';
const PORT=9411, PROFILE='/tmp/nm-pre-'+PORT;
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
// Simulate "tapped before the JS was ready": block script execution, then tap.
await send('Emulation.setScriptExecutionDisabled',{value:true});
await send('Page.navigate',{url:'http://localhost:4010/collections/new-arrivals'}); await sleep(4000);
console.log('before tap:', await ev('location.pathname'), '| circles in HTML:', await ev(`document.querySelector('a[href*="velum-officer-pants-dust-2"]').closest('[class*="group/card"]').querySelectorAll('[role=link][aria-label]').length`));
// Runtime.evaluate is also blocked when scripts are disabled, so tap via a real synthesized click
const r=await (async()=>{await send('Emulation.setScriptExecutionDisabled',{value:false});const b=await ev(`(()=>{const e=document.querySelector('a[href*="velum-officer-pants-dust-2"]').closest('[class*="group/card"]').querySelector('[role=link][aria-label="Olive"]');e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`);await send('Emulation.setScriptExecutionDisabled',{value:true});return b;})();
await send('Input.dispatchMouseEvent',{type:'mousePressed',x:r.x,y:r.y,button:'left',clickCount:1});
await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:r.x,y:r.y,button:'left',clickCount:1});
await sleep(2500); await send('Emulation.setScriptExecutionDisabled',{value:false}); await sleep(300);
console.log('after tap with no JS yet:', await ev('location.pathname'));
try{process.kill(-ch.pid);}catch{} process.exit(0);
