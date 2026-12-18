const {chromium}=require('playwright');const c=require('crypto');
function totp(sec){const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let b='';for(const ch of sec)b+=A.indexOf(ch).toString(2).padStart(5,'0');const k=Buffer.from(b.match(/.{8}/g).map(x=>parseInt(x,2)));const m=Buffer.alloc(8);m.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));const h=c.createHmac('sha1',k).update(m).digest();const o=h[19]&15;return String(((h.readUInt32BE(o)&0x7fffffff)%1e6)).padStart(6,'0')}
// Cabeçalhos de cache por rota (V29.6): público revalida com ETag; logado e privado nunca ficam em cache. Ambiente de teste.
//   BASE=... EMAIL=... PASSWORD=... TOTP_SECRET=... node tests/cache29.test.js
const BASE=process.env.BASE,EMAIL=process.env.EMAIL,PASSWORD=process.env.PASSWORD,SECRET=process.env.TOTP_SECRET;
if(!BASE||!EMAIL||!PASSWORD||!SECRET){console.error('Defina BASE, EMAIL, PASSWORD e TOTP_SECRET.');process.exit(2)}
(async()=>{const br=await chromium.launch({args:['--ignore-certificate-errors','--proxy-server=direct://','--proxy-bypass-list=*']});
const R=[];const ok=(n,v)=>R.push((v?'OK     ':'FALHOU ')+n);
const anonCtx=await br.newContext({ignoreHTTPSErrors:true});const A=anonCtx.request;
const get=async(rq,u,h)=>{const r=await rq.get(BASE+u,{headers:h||{},maxRedirects:0});return {s:r.status(),h:r.headers(),b:await r.text()}};
for(const u of ['/','/noticias','/privacidade']){
 const r=await get(A,u);ok(u+': público anônimo revalida (no-cache) com ETag',r.s===200&&/no-cache/.test(r.h['cache-control'])&&!/no-store/.test(r.h['cache-control'])&&/^"[0-9a-f]{32}(?:-gzip)?"$/.test(r.h.etag||''));
 const r2=await get(A,u,{'If-None-Match':r.h.etag});ok(u+': mesmo conteúdo → 304 sem corpo',r2.s===304&&r2.b==='');
 ok(u+': 304 mantém a política de segurança (CSP)',/script-src/.test(r2.h['content-security-policy']||''));
 ok(u+': CSP com nonce diferente a cada resposta',(r.h['content-security-policy']||'')!==(r2.h['content-security-policy']||''));
}
const r=await get(A,'/');const r3=await get(A,'/',{'If-None-Match':'"0000"'});ok('ETag diferente → resposta completa',r3.s===200&&r3.b.length>1000);
const nf=await get(A,'/nao-existe-29');ok('404 não recebe ETag nem cache público',nf.s===404&&!nf.h.etag&&!/public/.test(nf.h['cache-control']||''));
const ck=await br.newContext({ignoreHTTPSErrors:true});await ck.addCookies([{name:'sales_choice24',value:'yes',url:BASE}]);
const rc=await get(ck.request,'/');ok('com consentimento aceito a resposta continua revalidada',rc.s===200&&/no-cache/.test(rc.h['cache-control']));
for(const u of ['/admin','/login','/api/admin','/sitemap.xml','/robots.txt']){const x=await get(A,u);ok(u+': sem cache público (privado/no-store) e sem ETag',!x.h.etag&&!/public|max-age=[1-9]/.test(x.h['cache-control']||'')&&/no-store|no-cache/.test(x.h['cache-control']||''))}
// logado: nunca em cache
const ctx=await br.newContext({ignoreHTTPSErrors:true});const p=await ctx.newPage();
await p.goto(BASE+'/login');await p.fill('[name=email]',EMAIL);await p.fill('[name=password]',PASSWORD);await p.click('button.go');await p.waitForSelector('[name=otp]');await p.fill('[name=otp]',totp(SECRET));await p.waitForSelector('aside');
const lg=await get(ctx.request,'/');ok('com sessão: página inicial sem ETag e com no-store',!lg.h.etag&&/no-store/.test(lg.h['cache-control']||''));
const ad=await get(ctx.request,'/admin');ok('com sessão: /admin com no-store',/no-store/.test(ad.h['cache-control']||'')&&!ad.h.etag);
const api=await get(ctx.request,'/api/admin');ok('com sessão: API com no-store',/no-store/.test(api.h['cache-control']||''));
// edição reflete na hora: o ETag muda
const call=(u,b)=>p.evaluate(async([u,b])=>{const r=await fetch('/api/admin'+u,b?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}:{});return {s:r.status,j:await r.json().catch(()=>({}))}},[u,b]);
const before=(await get(A,'/noticias')).h.etag;
const slug='teste-cache-'+Date.now().toString(36),id='post-'+slug;
const art=(Object.values((await call('')).j.state).find(x=>x&&x.art)||{}).art||'arcos';
const post={title:'Teste de cache do painel',summary:'Resumo do teste de cache.',category:'Notícias',slug,date:new Date().toISOString().replace(/\.\d+Z$/,'Z'),body:'## Título\n\nTexto.',status:'Publicado',art,footer:'no',rev:0,author26:'',authorOab26:'',reviewer26:'',reviewerOab26:'',review23:'',source23:'',tags24:'',seoTitle:'',seoDescription:''};
await call('/save',{item:id,data:post});
const mid=await get(A,'/noticias',{'If-None-Match':before});ok('após publicar, a lista muda na hora (200 e novo ETag, não 304)',mid.s===200&&mid.h.etag!==before&&mid.b.includes('Teste de cache do painel'));
const fin=(await call('')).j.state[id];await call('/save',{item:id,data:{...fin,status:'Lixeira'}});
const after=await get(A,'/noticias',{'If-None-Match':mid.h.etag});ok('após enviar à lixeira, a matéria some na hora',after.s===200&&!after.b.includes('Teste de cache do painel'));
console.log(R.join('\n'));console.log(R.filter(x=>x.startsWith('FALHOU')).length+' falha(s) de '+R.length);
await br.close();process.exit(R.some(x=>x.startsWith('FALHOU'))?1:0)})();
