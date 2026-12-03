// Hover one colour circle and dump the *other* circles' computed box-shadow.
// Usage: node tools/nm-checks/swatch-hover-check.mjs <url> <selector-of-circles> [port]
import {spawn} from 'child_process';
const [,, URL_, SEL, PORTA='9361'] = process.argv; const PORT=+PORTA, PROFILE='/tmp/nm-hover-'+PORT;
const ch=spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless=new','--disable-gpu','--hide-scrollbars',`--remote-debugging-port=${PORT}`,`--user-data-dir=${PROFILE}`],{stdio:'ignore',detached:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function ws(){for(let i=0;i<40;i++){try{const j=await(await fetch(`http://localhost:${PORT}/json/list`)).json();const p=j.find(t=>t.type==='page');if(p?.webSocketDebuggerUrl)return p.webSocketDebuggerUrl;}catch{}await sleep(300);}throw new Error('no ws');}
const sock=new WebSocket(await ws()); let id=0;const pend=new Map();
const send=(m,p={})=>new Promise(r=>{const i=++id;pend.set(i,r);sock.send(JSON.stringify({id:i,method:m,params:p}));});
await new Promise(r=>sock.onopen=r); sock.onmessage=e=>{const d=JSON.parse(e.data);if(d.id&&pend.has(d.id)){pend.get(d.id)(d.result);pend.delete(d.id);}};
const ev=x=>send('Runtime.evaluate',{expression:x,returnByValue:true}).then(r=>r.result?.value);
await send('Page.enable');await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
await send('Page.navigate',{url:URL_}); for(let i=0;i<40;i++){if(await ev(`document.querySelectorAll(${JSON.stringify(SEL)}).length>1`))break;await sleep(400);} await sleep(1200);
await ev(`document.querySelectorAll('.nm-ds-backdrop,.klaviyo-form').forEach(e=>e.remove())`);
const n=await ev(`document.querySelectorAll(${JSON.stringify(SEL)}).length`);
const dump=async()=>ev(`[...document.querySelectorAll(${JSON.stringify(SEL)})].map(a=>({label:a.getAttribute('aria-label'),current:!!a.getAttribute('aria-current'),shadow:getComputedStyle(a).boxShadow}))`);
console.log('circles:',n); console.log('IDLE   :',JSON.stringify(await dump()));
// hover the first NON-current circle
const r=await ev(`(()=>{const a=[...document.querySelectorAll(${JSON.stringify(SEL)})].find(x=>!x.getAttribute('aria-current'));a.scrollIntoView({block:'center'});const b=a.getBoundingClientRect();return {x:b.left+b.width/2,y:b.top+b.height/2}})()`);
// Force :hover via devtools (synthetic mouse moves don't reliably hover in headless):
await send('DOM.enable'); await send('CSS.enable');
const doc=await send('DOM.getDocument',{depth:-1});
const groupSel=SEL.split(' ').slice(0,-1).join(' ')||'[role=list]';
const grp=await send('DOM.querySelector',{nodeId:doc.root.nodeId,selector:groupSel});
const circles=await send('DOM.querySelectorAll',{nodeId:doc.root.nodeId,selector:SEL});
const curIdx=await ev(`[...document.querySelectorAll(${JSON.stringify(SEL)})].findIndex(x=>!x.getAttribute('aria-current'))`);
if(grp?.nodeId) await send('CSS.forcePseudoState',{nodeId:grp.nodeId,forcedPseudoClasses:['hover']});
await send('CSS.forcePseudoState',{nodeId:circles.nodeIds[curIdx],forcedPseudoClasses:['hover']});
await sleep(500);
console.log('HOVER  :',JSON.stringify(await dump()));
try{process.kill(-ch.pid);}catch{} process.exit(0);
