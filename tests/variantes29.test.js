const {chromium}=require('playwright');const c=require('crypto');
function totp(sec){const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let b='';for(const ch of sec)b+=A.indexOf(ch).toString(2).padStart(5,'0');const k=Buffer.from(b.match(/.{8}/g).map(x=>parseInt(x,2)));const m=Buffer.alloc(8);m.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));const h=c.createHmac('sha1',k).update(m).digest();const o=h[19]&15;return String(((h.readUInt32BE(o)&0x7fffffff)%1e6)).padStart(6,'0')}
// Variantes menores das imagens enviadas (V29.6). Requer a migração 29.6. Ambiente de teste.
//   BASE=... EMAIL=... PASSWORD=... TOTP_SECRET=... node tests/variantes29.test.js
const BASE=process.env.BASE,EMAIL=process.env.EMAIL,PASSWORD=process.env.PASSWORD,SECRET=process.env.TOTP_SECRET;
if(!BASE||!EMAIL||!PASSWORD||!SECRET){console.error('Defina BASE, EMAIL, PASSWORD e TOTP_SECRET.');process.exit(2)}
(async()=>{const br=await chromium.launch({args:['--ignore-certificate-errors','--proxy-server=direct://','--proxy-bypass-list=*']});
const R=[];const ok=(n,v)=>R.push((v?'OK     ':'FALHOU ')+n);
const p=await (await br.newContext({ignoreHTTPSErrors:true})).newPage();
await p.goto(BASE+'/login');await p.fill('[name=email]',EMAIL);await p.fill('[name=password]',PASSWORD);await p.click('button.go');await p.waitForSelector('[name=otp]');await p.fill('[name=otp]',totp(SECRET));await p.waitForSelector('aside');
const call=(u,b)=>p.evaluate(async([u,b])=>{const r=await fetch('/api/admin'+u,b?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}:{});return {s:r.status,j:await r.json().catch(()=>({}))}},[u,b]);
const up=await p.evaluate(async()=>{const cv=document.createElement('canvas');cv.width=1440;cv.height=720;const g=cv.getContext('2d');const gr=g.createLinearGradient(0,0,1440,720);gr.addColorStop(0,'#0b2349');gr.addColorStop(1,'#bd8d45');g.fillStyle=gr;g.fillRect(0,0,1440,720);g.fillStyle='#fff';g.font='80px Arial';g.fillText('Teste de variantes',100,380);
 const blob=await new Promise(r=>cv.toBlob(r,'image/webp',0.9));const r=await fetch('/api/admin/media?nome=Teste%20variantes',{method:'POST',headers:{'Content-Type':'image/webp'},body:blob});return {s:r.status,j:await r.json()}});
ok('envio de imagem 1440×720 funciona',up.s===200&&/^foto-[0-9a-f]{32}$/.test(up.j.key));
const key=up.j.key;ok('upload gera 2 variantes (480 e 840)',up.j.variants===2);
const dims=await p.evaluate(async k=>{const o={};for(const w of [480,840]){const r=await fetch('/media/'+k+'-'+w+'.webp');const b=await createImageBitmap(await r.blob());o[w]=[r.status,r.headers.get('content-type'),b.width,b.height]}return o},key);
ok('variante 480: 480×240 (proporção 2:1 preservada)',dims[480][0]===200&&dims[480][2]===480&&dims[480][3]===240);
ok('variante 840: 840×420 (proporção 2:1 preservada)',dims[840][0]===200&&dims[840][2]===840&&dims[840][3]===420);
const anon=await (await br.newContext({ignoreHTTPSErrors:true})).request;
ok('imagem ainda não usada: variante não é pública (404)',(await anon.get(BASE+'/media/'+key+'-480.webp')).status()===404);
const slug='teste-variantes-'+Date.now().toString(36),id='post-'+slug;
const post={title:'Teste de variantes de imagem',summary:'Resumo do teste de variantes.',category:'Notícias',slug,date:new Date().toISOString().replace(/\.\d+Z$/,'Z'),body:'## Título\n\nTexto.',status:'Publicado',art:key,footer:'no',rev:0,author26:'',authorOab26:'',reviewer26:'',reviewerOab26:'',review23:'',source23:'',tags24:'',seoTitle:'',seoDescription:''};
let r=await call('/save',{item:id,data:post});ok('matéria com a imagem salva',r.s===200);
await anon.get(BASE+'/').catch(()=>0);
const html=await (await anon.get(BASE+'/noticias')).text();
ok('lista de matérias usa srcset com as variantes',html.includes('/media/'+key+'-480.webp 480w')&&html.includes('/media/'+key+'-840.webp 840w')&&html.includes('/media/'+key+'.webp 1440w'));
ok('com a imagem publicada, a variante é pública (200)',(await anon.get(BASE+'/media/'+key+'-480.webp')).status()===200);
ok('variante de largura não prevista é recusada',(await anon.get(BASE+'/media/'+key+'-500.webp')).status()>=400);
const info=(await call('/links29')).j.variants;ok('painel informa imagens com variantes',info.ready&&info.done>=1&&info.total>=info.done);
const b=await call('/variants-build',{});ok('gerar variantes sem pendência não falha',b.s===200&&b.j.left===0);
const fin=(await call('')).j.state[id];await call('/save',{item:id,data:{...fin,status:'Lixeira'}});
console.log(R.join('\n'));console.log(R.filter(x=>x.startsWith('FALHOU')).length+' falha(s) de '+R.length);
await br.close();process.exit(R.some(x=>x.startsWith('FALHOU'))?1:0)})();
