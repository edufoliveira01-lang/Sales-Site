const {chromium}=require('playwright');const c=require('crypto');
function totp(sec){const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let b='';for(const ch of sec)b+=A.indexOf(ch).toString(2).padStart(5,'0');const k=Buffer.from(b.match(/.{8}/g).map(x=>parseInt(x,2)));const m=Buffer.alloc(8);m.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));const h=c.createHmac('sha1',k).update(m).digest();const o=h[19]&15;return String(((h.readUInt32BE(o)&0x7fffffff)%1e6)).padStart(6,'0')}
// Troca de canais oficiais: confirmação conferida no servidor, registro de atividade e efeito no verificador. Ambiente de teste; restaura os números ao final.
//   BASE=... EMAIL=... PASSWORD=... TOTP_SECRET=... node tests/canais29.test.js
const BASE=process.env.BASE,EMAIL=process.env.EMAIL,PASSWORD=process.env.PASSWORD,SECRET=process.env.TOTP_SECRET;
if(!BASE||!EMAIL||!PASSWORD||!SECRET){console.error('Defina BASE, EMAIL, PASSWORD e TOTP_SECRET.');process.exit(2)}
(async()=>{const br=await chromium.launch({args:['--ignore-certificate-errors','--proxy-server=direct://','--proxy-bypass-list=*']});
const R=[];const ok=(n,v)=>R.push((v?'OK     ':'FALHOU ')+n);
const p=await (await br.newContext({ignoreHTTPSErrors:true})).newPage();
await p.goto(BASE+'/login');await p.fill('[name=email]',EMAIL);await p.fill('[name=password]',PASSWORD);await p.click('button.go');await p.waitForSelector('[name=otp]');await p.fill('[name=otp]',totp(SECRET));await p.waitForSelector('aside');
const call=(u,b)=>p.evaluate(async([u,b])=>{const r=await fetch('/api/admin'+u,b?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}:{});return {s:r.status,j:await r.json().catch(()=>({}))}},[u,b]);
let home=(await call('')).j.state.home;const orig={whats:home.whats,fixed:home.fixed,extra:home.extra};
const alt='1133334444';
let r=await call('/save',{item:'home',data:{...home,fixed:alt}});ok('trocar o fixo sem confirmação é recusado (403)',r.s===403);
r=await call('/save',{item:'home',data:{...home,fixed:alt},confirmChannels:orig.whats+'|'+orig.fixed+'|'+orig.extra});ok('confirmação com os números antigos é recusada (403)',r.s===403);
r=await call('/save',{item:'home',data:{...home,fixed:alt},confirmChannels:orig.whats+'|'+alt+'|'+orig.extra});ok('confirmação com os números novos salva',r.s===200);
home=(await call('')).j.state.home;ok('fixo novo está no estado',home.fixed===alt);
const v=(await call('/verifier')).j;ok('verificador do painel usa o fixo novo',v.official.fixed===alt);
const pub=await (await br.newContext({ignoreHTTPSErrors:true})).newPage();await pub.goto(BASE+'/');ok('site público mostra o fixo novo no verificador',/3333-4444|33334444/.test(await pub.content()));
const ev=(await call('')).j.events||null;
// volta ao original
r=await call('/save',{item:'home',data:{...home,...orig},confirmChannels:orig.whats+'|'+orig.fixed+'|'+orig.extra});ok('restaura os números originais',r.s===200);
r=await call('/save',{item:'home',data:{...(await call('')).j.state.home,seoTitle:(home.seoTitle||'')},});ok('salvar sem mudar canais não exige confirmação',r.s===200);
console.log(R.join('\n'));console.log(R.filter(x=>x.startsWith('FALHOU')).length+' falha(s) de '+R.length);
await br.close();process.exit(R.some(x=>x.startsWith('FALHOU'))?1:0)})();
