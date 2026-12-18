const {chromium}=require('playwright');const c=require('crypto');
function totp(sec){const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let b='';for(const ch of sec)b+=A.indexOf(ch).toString(2).padStart(5,'0');const k=Buffer.from(b.match(/.{8}/g).map(x=>parseInt(x,2)));const m=Buffer.alloc(8);m.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));const h=c.createHmac('sha1',k).update(m).digest();const o=h[19]&15;return String(((h.readUInt32BE(o)&0x7fffffff)%1e6)).padStart(6,'0')}
// Painel em 320, 390 e 430 px: sem rolagem horizontal, alvos de toque, rótulos, movimento reduzido e teclado.
//   BASE=... EMAIL=... PASSWORD=... TOTP_SECRET=... node tests/acessibilidade29.test.js
const BASE=process.env.BASE,EMAIL=process.env.EMAIL,PASSWORD=process.env.PASSWORD,SECRET=process.env.TOTP_SECRET;
if(!BASE||!EMAIL||!PASSWORD||!SECRET){console.error('Defina BASE, EMAIL, PASSWORD e TOTP_SECRET.');process.exit(2)}
(async()=>{const br=await chromium.launch({args:['--ignore-certificate-errors','--proxy-server=direct://','--proxy-bypass-list=*']});
const ctx=await br.newContext({ignoreHTTPSErrors:true,viewport:{width:1280,height:900},reducedMotion:'reduce'});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(BASE+'/login');await p.fill('[name=email]',EMAIL);await p.fill('[name=password]',PASSWORD);await p.click('button.go');await p.waitForSelector('[name=otp]');await p.fill('[name=otp]',totp(SECRET));await p.waitForSelector('aside');
const navs=await p.evaluate(()=>[...document.querySelectorAll('[data-nav]')].map(b=>b.dataset.nav));
const bad=[];let checks=0;
for(const w of [320,390,430]){await p.setViewportSize({width:w,height:800});
 for(const n of navs){
  await p.evaluate(n=>document.querySelector('[data-nav="'+n+'"]').click(),n);await p.waitForTimeout(450);
  const r=await p.evaluate(()=>{const m=document.querySelector('main');
   const over=document.documentElement.scrollWidth>innerWidth+1;
   const vis=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'&&e.offsetParent!==null};
   const small=[...m.querySelectorAll('button,a[href],select,input:not([type=hidden]):not([type=checkbox]):not([type=radio]),textarea')].filter(vis).filter(e=>{const r=e.getBoundingClientRect();return r.height<40||r.width<40}).map(e=>(e.tagName+'.'+(e.name||e.className||e.id||'')+':'+(e.textContent||e.value||'').trim().slice(0,20)+' '+Math.round(e.getBoundingClientRect().width)+'x'+Math.round(e.getBoundingClientRect().height))).slice(0,5);
   const unlabeled=[...m.querySelectorAll('input:not([type=hidden]),select,textarea')].filter(vis).filter(e=>!(e.closest('label')||e.getAttribute('aria-label')||e.getAttribute('aria-labelledby')||(e.id&&document.querySelector('label[for="'+e.id+'"]')))).map(e=>e.tagName+'.'+(e.name||e.id||e.className)).slice(0,5);
   const anim=[...m.querySelectorAll('*')].some(e=>{const s=getComputedStyle(e);return parseFloat(s.animationDuration)>0.05&&s.animationIterationCount==='infinite'});
   return {over,small,unlabeled,anim}});
  checks++;if(r.over)bad.push(w+' '+n+': rolagem horizontal');if(r.small.length)bad.push(w+' '+n+': alvo pequeno '+r.small.join(' | '));if(r.unlabeled.length)bad.push(w+' '+n+': sem rótulo '+r.unlabeled.join(' | '));if(r.anim)bad.push(w+' '+n+': animação infinita com movimento reduzido');
 }}
// teclado: Tab alcança o menu e o foco é visível
await p.setViewportSize({width:1280,height:800});await p.keyboard.press('Tab');const f=await p.evaluate(()=>{const e=document.activeElement;const s=getComputedStyle(e);return {tag:e.tagName,outline:s.outlineStyle!=='none'||s.boxShadow!=='none'}});
console.log('telas verificadas:',checks);console.log(bad.length?bad.join('\n'):'nenhum problema');console.log('foco inicial por Tab:',JSON.stringify(f),'| erros JS:',errs.length);
await br.close();process.exit(bad.length||errs.length?1:0)})();
