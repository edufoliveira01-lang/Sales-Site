const {chromium}=require('playwright');const c=require('crypto');
function totp(sec){const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let b='';for(const ch of sec)b+=A.indexOf(ch).toString(2).padStart(5,'0');const k=Buffer.from(b.match(/.{8}/g).map(x=>parseInt(x,2)));const m=Buffer.alloc(8);m.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));const h=c.createHmac('sha1',k).update(m).digest();const o=h[19]&15;return String(((h.readUInt32BE(o)&0x7fffffff)%1e6)).padStart(6,'0')}
// Conteúdo completo das áreas (V29.9): só publica com texto, data de revisão e fontes oficiais válidas. Texto de teste fictício; restaura ao final.
//   BASE=... EMAIL=... PASSWORD=... TOTP_SECRET=... node tests/areas29.test.js
const BASE=process.env.BASE,EMAIL=process.env.EMAIL,PASSWORD=process.env.PASSWORD,SECRET=process.env.TOTP_SECRET;
if(!BASE||!EMAIL||!PASSWORD||!SECRET){console.error('Defina BASE, EMAIL, PASSWORD e TOTP_SECRET.');process.exit(2)}
(async()=>{const br=await chromium.launch({args:['--ignore-certificate-errors','--proxy-server=direct://','--proxy-bypass-list=*']});
const R=[];const ok=(n,v)=>R.push((v?'OK     ':'FALHOU ')+n);
const p=await (await br.newContext({ignoreHTTPSErrors:true,viewport:{width:1280,height:1000}})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(BASE+'/login');await p.fill('[name=email]',EMAIL);await p.fill('[name=password]',PASSWORD);await p.click('button.go');await p.waitForSelector('[name=otp]');await p.fill('[name=otp]',totp(SECRET));await p.waitForSelector('aside');
const call=(u,b)=>p.evaluate(async([u,b])=>{const r=await fetch('/api/admin'+u,b?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}:{});return {s:r.status,j:await r.json().catch(()=>({}))}},[u,b]);
const pub=await (await br.newContext({ignoreHTTPSErrors:true})).newPage();
let home=(await call('')).j.state.home;const orig=home.layout;
const mod=fn=>{const L=JSON.parse(orig);const b=L.find(x=>x.id==='areas');fn(b.items.find(x=>x.on));return JSON.stringify(L)};
const area=JSON.parse(orig).find(x=>x.id==='areas').items.find(x=>x.on);const path='/atuacao/'+area.slug;
const save=async fn=>{home=(await call('')).j.state.home;return call('/save',{item:'home',data:{...home,layout:mod(fn)}})};
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo'}).format(new Date());
ok('publicar sem texto e sem data é recusado',(await save(t=>{t.contentOn26='yes'})).s===400);
ok('publicar sem data da revisão é recusado',(await save(t=>{t.contentOn26='yes';t.content26='## X\n\ntexto'})).s===400);
ok('data futura é recusada',(await save(t=>{t.contentOn26='yes';t.content26='## X';t.contentDate26='2999-01-01'})).s===400);
ok('fonte que não é gov.br/jus.br/leg.br é recusada',(await save(t=>{t.sources26='Site qualquer | https://exemplo.com/x'})).s===400);
ok('fonte com http (sem TLS) é recusada',(await save(t=>{t.sources26='INSS | http://www.gov.br/inss'})).s===400);
ok('fonte sem nome é recusada',(await save(t=>{t.sources26='https://www.gov.br/inss'})).s===400);
const r=await save(t=>{t.contentOn26='yes';t.content26='## Conteúdo de teste\n\n- Primeiro item de teste\n- Segundo item de teste\n\nParágrafo com **negrito**.';t.contentDate26=today;t.sources26='Meu INSS | https://www.gov.br/meuinss\nLei | https://www.planalto.gov.br/ccivil_03/leis/l8213cons.htm'});
ok('texto de teste, data e fontes oficiais válidas salvam '+(r.s===200?'':JSON.stringify(r.j)),r.s===200);
let h=await (async()=>{await pub.goto(BASE+path);return pub.content()})();
ok('área mostra o conteúdo completo com título, lista e negrito',/<h2[^>]*>Conteúdo de teste<\/h2>/.test(h)&&/<li>Primeiro item de teste<\/li>/.test(h)&&/<strong>negrito<\/strong>/.test(h));
ok('mostra a data da revisão',h.includes('Conteúdo revisado em '+today.split('-').reverse().join('/')));
ok('mostra as fontes oficiais com rel seguro',/<a target="_blank" rel="noopener noreferrer" href="https:\/\/www\.gov\.br\/meuinss">Meu INSS<\/a>/.test(h));
ok('a lista de preparação e o resto da página continuam',/id="prep25"/.test(h)&&/Prepare seu contato/.test(h));
const rd=await save(t=>{t.contentOn26='no';t.content26='## Conteúdo de teste\n\n- Primeiro item de teste';t.contentDate26=today});
h=await (async()=>{await pub.goto(BASE+path);return pub.content()})();
ok('com "Não (rascunho)" o conteúdo não aparece no site',rd.s===200&&!h.includes('Conteúdo de teste'));
// HTML injetado vira texto
await save(t=>{t.contentOn26='yes';t.content26='## Título\n\n<script>alert(1)</script> [x](javascript:alert(1))';t.contentDate26=today;t.sources26=''});
h=await (async()=>{await pub.goto(BASE+path);return pub.content()})();
ok('HTML e links javascript: no conteúdo não viram código',!/<script>alert\(1\)/.test(h)&&!/href="javascript:/.test(h));
// limpeza
home=(await call('')).j.state.home;await call('/save',{item:'home',data:{...home,layout:orig}});
h=await (async()=>{await pub.goto(BASE+path);return pub.content()})();ok('limpeza: conteúdo de teste removido',!h.includes('areaContent26'));
ok('sem erros de JavaScript',errs.length===0);
console.log(R.join('\n'));console.log(R.filter(x=>x.startsWith('FALHOU')).length+' falha(s) de '+R.length);
await br.close();process.exit(R.some(x=>x.startsWith('FALHOU'))?1:0)})();
