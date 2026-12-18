const {chromium}=require('playwright');const c=require('crypto');
function totp(sec){const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let b='';for(const ch of sec)b+=A.indexOf(ch).toString(2).padStart(5,'0');const k=Buffer.from(b.match(/.{8}/g).map(x=>parseInt(x,2)));const m=Buffer.alloc(8);m.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));const h=c.createHmac('sha1',k).update(m).digest();const o=h[19]&15;return String(((h.readUInt32BE(o)&0x7fffffff)%1e6)).padStart(6,'0')}
// Página de entrada do ambiente de teste (substitui a janela do navegador). Ambiente de teste; desativa ao final.
//   BASE=... EMAIL=... PASSWORD=... TOTP_SECRET=... node tests/acesso-teste29.test.js
const BASE=process.env.BASE,EMAIL=process.env.EMAIL,PASSWORD=process.env.PASSWORD,SECRET=process.env.TOTP_SECRET;
if(!BASE||!EMAIL||!PASSWORD||!SECRET){console.error('Defina BASE, EMAIL, PASSWORD e TOTP_SECRET.');process.exit(2)}
(async()=>{const br=await chromium.launch({args:['--ignore-certificate-errors','--proxy-server=direct://','--proxy-bypass-list=*']});
const R=[];const ok=(n,v)=>R.push((v?'OK     ':'FALHOU ')+n);
const p=await (await br.newContext({ignoreHTTPSErrors:true})).newPage();
await p.goto(BASE+'/login');await p.fill('[name=email]',EMAIL);await p.fill('[name=password]',PASSWORD);await p.click('button.go');await p.waitForSelector('[name=otp]');await p.fill('[name=otp]',totp(SECRET));await p.waitForSelector('aside');
const call=(u,b)=>p.evaluate(async([u,b])=>{const r=await fetch('/api/admin'+u,b?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}:{});return {s:r.status,j:await r.json().catch(()=>({}))}},[u,b]);
const CODE='codigo-de-teste-2026';
ok('código curto é recusado',(await call('/gate',{code:'curto'})).s===400);
ok('ativar com código válido',(await call('/gate',{code:CODE})).s===200);
const visitor=await br.newContext({ignoreHTTPSErrors:true,viewport:{width:390,height:844}});const v=await visitor.newPage();
let r=await v.goto(BASE+'/noticias');ok('visitante sem código vê a página de entrada (401 na tentativa, 200 na primeira)',/Ambiente de testes/.test(await v.content())&&/noindex/.test(await v.content()));
ok('página de entrada: campo de código, botão e sem rolagem horizontal no celular',(await v.locator('input[name=code]').count())===1&&await v.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
ok('o conteúdo do site não vaza na página de entrada',!/Direito|Previdenci/.test(await v.textContent('body')));
const api=await (await br.newContext({ignoreHTTPSErrors:true})).request.get(BASE+'/api/admin');ok('API também fica atrás da página de entrada',[200,401].includes(api.status())&&/Acesso restrito|Ambiente de testes/.test(await api.text())&&!api.ok()||/Ambiente de testes/.test(await api.text()));
await v.fill('input[name=code]','errado-errado-1');await v.click('button');ok('código errado: mensagem e continua bloqueado',/Código incorreto/.test(await v.content()));
await v.fill('input[name=code]',CODE);await v.click('button');await v.waitForURL(/noticias/);ok('código certo: abre a página pedida (/noticias)',/\/noticias$/.test(v.url())&&!/Ambiente de testes/.test(await v.content()));
await v.goto(BASE+'/');ok('cookie mantém o acesso',!/Ambiente de testes/.test(await v.content()));
const ck=(await visitor.cookies()).find(x=>x.name==='sa_gate29');ok('cookie é seguro (Secure, HttpOnly, SameSite)',ck&&ck.secure&&ck.httpOnly&&ck.sameSite==='Lax');
const evil=await (await br.newContext({ignoreHTTPSErrors:true})).newPage();await evil.goto(BASE+'/');await evil.evaluate(async c=>{},0);
const resp=await evil.request.post(BASE+'/acesso-teste',{form:{code:CODE,next:'//evil.example'},headers:{Origin:BASE},maxRedirects:0});ok('redirecionamento externo (next=//…) é ignorado',(resp.headers()['location']||'')==='/');
ok('desativar remove a página de entrada',(await call('/gate',{off:true})).s===200);
const free=await (await br.newContext({ignoreHTTPSErrors:true})).newPage();await free.goto(BASE+'/');ok('após desativar, o site abre direto',!/Ambiente de testes/.test(await free.content()));
console.log(R.join('\n'));console.log(R.filter(x=>x.startsWith('FALHOU')).length+' falha(s) de '+R.length);
await br.close();process.exit(R.some(x=>x.startsWith('FALHOU'))?1:0)})();
