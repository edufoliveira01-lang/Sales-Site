const {chromium}=require('playwright');const c=require('crypto');
function totp(sec){const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let b='';for(const ch of sec)b+=A.indexOf(ch).toString(2).padStart(5,'0');const k=Buffer.from(b.match(/.{8}/g).map(x=>parseInt(x,2)));const m=Buffer.alloc(8);m.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));const h=c.createHmac('sha1',k).update(m).digest();const o=h[19]&15;return String(((h.readUInt32BE(o)&0x7fffffff)%1e6)).padStart(6,'0')}
// Onde as ferramentas aparecem no site e o visual de "Prepare seu contato" (V30.4). Liga as ferramentas do pacote só para o teste e desliga ao final.
//   BASE=... EMAIL=... PASSWORD=... TOTP_SECRET=... node tests/descoberta30.test.js
const BASE=process.env.BASE,EMAIL=process.env.EMAIL,PASSWORD=process.env.PASSWORD,SECRET=process.env.TOTP_SECRET;
if(!BASE||!EMAIL||!PASSWORD||!SECRET){console.error('Defina BASE, EMAIL, PASSWORD e TOTP_SECRET.');process.exit(2)}
(async()=>{const br=await chromium.launch({args:['--ignore-certificate-errors','--proxy-server=direct://','--proxy-bypass-list=*']});
const R=[];const ok=(n,v)=>R.push((v?'OK     ':'FALHOU ')+n);
const a=await (await br.newContext({ignoreHTTPSErrors:true})).newPage();
await a.goto(BASE+'/login');await a.fill('[name=email]',EMAIL);await a.fill('[name=password]',PASSWORD);await a.click('button.go');await a.waitForSelector('[name=otp]');await a.fill('[name=otp]',totp(SECRET));await a.waitForSelector('aside');
const call=(u,b)=>a.evaluate(async([u,b])=>{const r=await fetch('/api/admin'+u,b?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}:{});return {s:r.status,j:await r.json().catch(()=>({}))}},[u,b]);
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo'}).format(new Date());
const open=async()=>{const g=(await call('/tools')).j;const t=JSON.parse(JSON.stringify(g.defaults));for(const k of Object.keys(t)){t[k].on=true;t[k].reviewDate=today}return (await call('/tools-save',{tools:t,revision:g.revision})).s};
const close=async()=>{const g=(await call('/tools')).j;return (await call('/tools-save',{tools:g.defaults,revision:g.revision})).s};
await close();
const pub=async(w,h)=>(await (await br.newContext({ignoreHTTPSErrors:true,viewport:{width:w,height:h}})).newPage());
let p=await pub(1280,900);await p.goto(BASE+'/');
ok('sem ferramentas no ar: nenhum link nem seção de ferramentas na Home',(await p.locator('#ferramentas').count())===0&&!/Ferramentas<\/a>/.test(await p.locator('#nav').innerHTML()));
ok('abre as 4 ferramentas',(await open())===200);
await p.goto(BASE+'/');
ok('menu principal ganha o link "Ferramentas" (leva à seção da Home)',(await p.locator('#nav a:has-text("Ferramentas")').getAttribute('href'))==='/#ferramentas');
ok('Home tem a seção "Ferramentas gratuitas" logo depois das áreas, com 4 cartões',(await p.locator('#ferramentas .toolChip30').count())===4&&await p.evaluate(()=>document.querySelector('#areas').nextElementSibling.id==='ferramentas'));
ok('cada cartão leva à página da ferramenta',(await p.locator('#ferramentas .toolChip30').evaluateAll(a=>a.map(x=>x.getAttribute('href')))).every(h=>/^\/ferramentas\/[a-z-]+$/.test(h)));
await p.goto(BASE+'/noticias');ok('nas páginas internas o link do menu leva à lista /ferramentas',(await p.locator('#nav a:has-text("Ferramentas")').getAttribute('href'))==='/ferramentas');
const map={'aposentadorias':'calculadora-tempo-contribuicao','auxilio-acidente':'teste-auxilio-acidente','bpc-loas':'renda-per-capita-bpc','beneficio-negado-ou-suspenso':'prazo-beneficio-negado'};
for(const [area,tool] of Object.entries(map)){await p.goto(BASE+'/atuacao/'+area);ok('área '+area+' oferece a sua ferramenta',(await p.locator('.toolCard30 a.btn').getAttribute('href'))==='/ferramentas/'+tool)}
await p.goto(BASE+'/atuacao/pensao-por-morte');ok('área sem ferramenta correspondente não mostra cartão',(await p.locator('.toolCard30').count())===0);
// visual do guia
for(const [n,w,h] of [['computador',1280,900],['celular',390,844]]){
 p=await pub(w,h);await p.goto(BASE+'/atuacao/aposentadorias');const g=await p.evaluate(()=>{const e=document.querySelector('#guide23'),cs=getComputedStyle(e),r=e.getBoundingClientRect();const sels=[...e.querySelectorAll('select')].map(s=>Math.round(s.getBoundingClientRect().height));const lab=[...e.querySelectorAll('label')].map(l=>Math.round(l.getBoundingClientRect().left));return {pl:parseFloat(cs.paddingLeft),pr:parseFloat(cs.paddingRight),pt:parseFloat(cs.paddingTop),cols:cs.gridTemplateColumns.split(' ').length,sels,lab,over:document.documentElement.scrollWidth>innerWidth+1,rad:cs.borderRadius}});
 ok(n+': "Prepare seu contato" tem respiro nas laterais (não encosta nas bordas)',g.pl>=18&&g.pr>=18&&g.pt>=18&&g.pt<=60);
 ok(n+': campos com a mesma altura (≥48 px)',g.sels.every(x=>x>=48)&&new Set(g.sels).size===1);
 ok(n+': '+(w>700?'perguntas em duas colunas':'perguntas em uma coluna'),g.cols===(w>700?2:1));
 ok(n+': sem rolagem horizontal',!g.over);
 ok(n+': botões Copiar resumo e Revisar no WhatsApp com 44 px ou mais',await p.evaluate(()=>[...document.querySelectorAll('#copy29,#guide23 .btn')].every(b=>b.getBoundingClientRect().height>=44)));
}
ok('fecha as ferramentas',(await close())===200);
await p.goto(BASE+'/');ok('depois de fechar, o link e a seção somem',(await p.locator('#ferramentas').count())===0);
console.log(R.join('\n'));console.log(R.filter(x=>x.startsWith('FALHOU')).length+' falha(s) de '+R.length);
await br.close();process.exit(R.some(x=>x.startsWith('FALHOU'))?1:0)})();
