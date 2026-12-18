const {chromium}=require('playwright');const c=require('crypto');
function totp(sec){const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let b='';for(const ch of sec)b+=A.indexOf(ch).toString(2).padStart(5,'0');const k=Buffer.from(b.match(/.{8}/g).map(x=>parseInt(x,2)));const m=Buffer.alloc(8);m.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));const h=c.createHmac('sha1',k).update(m).digest();const o=h[19]&15;return String(((h.readUInt32BE(o)&0x7fffffff)%1e6)).padStart(6,'0')}
// Canais de WhatsApp por página (V29.6) e propagação da troca do número principal. Ambiente de teste; restaura tudo ao final.
//   BASE=... EMAIL=... PASSWORD=... TOTP_SECRET=... node tests/canais-whatsapp29.test.js
const BASE=process.env.BASE,EMAIL=process.env.EMAIL,PASSWORD=process.env.PASSWORD,SECRET=process.env.TOTP_SECRET;
if(!BASE||!EMAIL||!PASSWORD||!SECRET){console.error('Defina BASE, EMAIL, PASSWORD e TOTP_SECRET.');process.exit(2)}
(async()=>{const br=await chromium.launch({args:['--ignore-certificate-errors','--proxy-server=direct://','--proxy-bypass-list=*']});
const R=[];const ok=(n,v)=>R.push((v?'OK     ':'FALHOU ')+n);
const p=await (await br.newContext({ignoreHTTPSErrors:true})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(BASE+'/login');await p.fill('[name=email]',EMAIL);await p.fill('[name=password]',PASSWORD);await p.click('button.go');await p.waitForSelector('[name=otp]');await p.fill('[name=otp]',totp(SECRET));await p.waitForSelector('aside');
const call=(u,b)=>p.evaluate(async([u,b])=>{const r=await fetch('/api/admin'+u,b?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}:{});return {s:r.status,j:await r.json().catch(()=>({}))}},[u,b]);
const pub=await (await br.newContext({ignoreHTTPSErrors:true})).newPage();
const wa=async path=>{await pub.goto(BASE+path);const hrefs=await pub.evaluate(()=>[...document.querySelectorAll('a[href*="wa.me/55"]')].filter(a=>!a.closest('.official29')).map(a=>a.getAttribute('href')));return [...new Set(hrefs.map(h=>(h.match(/wa\.me\/55(\d{10,11})/)||[])[1]))]};
let g=(await call('/channels')).j;ok('tela lê a configuração (principal e tabela de páginas)',g.ready&&/^\d{11}$/.test(g.main)&&g.table.length>=2);
const main=g.main;const area=g.routes.find(r=>r.path.startsWith('/atuacao/'));const area2=g.routes.filter(r=>r.path.startsWith('/atuacao/'))[1];
await call('/channels-save',{config:{channels:[],rules:[]},revision:g.revision,confirm:main});g=(await call('/channels')).j;
ok('sem regras: todas as páginas usam o principal',(await wa('/')).join()===main&&(await wa(area.path)).join()===main);
const V='13988887777';const cfg={channels:[{id:'vendas1',name:'Vendas',number:V}],rules:[{match:'/atuacao/*',channel:'vendas1'}]};
let r=await call('/channels-save',{config:cfg,revision:g.revision});ok('adicionar número sem confirmação é recusado (403)',r.s===403);
r=await call('/channels-save',{config:{channels:[{id:'vendas1',name:'Vendas',number:main}],rules:[]},revision:g.revision,confirm:main+'|'+main});ok('número igual ao principal é recusado',r.s===400);
r=await call('/channels-save',{config:{channels:[{id:'vendas1',name:'Vendas',number:'1338782730'}],rules:[]},revision:g.revision,confirm:''});ok('telefone fixo não é aceito como WhatsApp',r.s===400);
r=await call('/channels-save',{config:{channels:cfg.channels,rules:[{match:'/atuacao/*',channel:'inexistente'}]},revision:g.revision,confirm:main+'|'+V});ok('regra com canal inexistente é recusada',r.s===400);
r=await call('/channels-save',{config:{channels:cfg.channels,rules:[{match:'//evil.com',channel:'main'}]},revision:g.revision,confirm:main+'|'+V});ok('regra com página inválida é recusada',r.s===400);
r=await call('/channels-save',{config:cfg,revision:g.revision,confirm:main+'|'+V});ok('com a confirmação dos números, salva',r.s===200);
ok('revisão antiga é recusada (409)',(await call('/channels-save',{config:cfg,revision:g.revision,confirm:main+'|'+V})).s===409);
ok('página inicial segue com o número principal',(await wa('/')).join()===main);
ok('áreas de atuação usam o canal de vendas em todos os links',(await wa(area.path)).join()===V);
// regra específica vence o grupo
g=(await call('/channels')).j;r=await call('/channels-save',{config:{...cfg,rules:[...cfg.rules,{match:area.path,channel:'main'}]},revision:g.revision});ok('regra de página específica salva',r.s===200);
ok('página específica volta ao principal (mais específica vence)',(await wa(area.path)).join()===main);
if(area2)ok('outra área continua no canal de vendas',(await wa(area2.path)).join()===V);
// regra por palavra no endereço (ex.: páginas de contato)
g=(await call('/channels')).j;
r=await call('/channels-save',{config:{channels:cfg.channels,rules:[{match:'contem:contato',channel:'vendas1'}]},revision:g.revision});ok('regra "endereço contém contato" salva',r.s===200);
ok('regra por palavra inválida é recusada',(await call('/channels-save',{config:{channels:cfg.channels,rules:[{match:'contem:A B',channel:'vendas1'}]},revision:(await call('/channels')).j.revision})).s===400);
const tb=(await call('/channels-preview',{config:{channels:cfg.channels,rules:[{match:'contem:contato',channel:'vendas1'},{match:'/atuacao/*',channel:'main'}]}})).j.table;
ok('na prévia, só endereços com "contato" usam o canal (nenhum da base atual)',tb.filter(x=>x.path.includes('contato')).every(x=>x.channel==='Vendas')&&tb.find(x=>x.path==='/').channel==='Principal');
const px=(await call('/channels-preview',{config:{channels:[{id:'vendas1',name:'Vendas',number:V}],rules:[{match:'contem:contato',channel:'vendas1'}]}})).j;
ok('página inicial nunca é afetada pela regra por palavra',px.table.find(x=>x.path==='/').channel==='Principal');
{const w=area.path.split('/').pop().slice(0,8);g=(await call('/channels')).j;
 await call('/channels-save',{config:{channels:cfg.channels,rules:[{match:'contem:'+w,channel:'vendas1'}]},revision:g.revision});
 ok('página real cujo endereço contém "'+w+'" usa o canal escolhido (regra por palavra)',(await wa(area.path)).join()===V);
 ok('página inicial continua com o número principal',(await wa('/')).join()===main)}
g=(await call('/channels')).j;await call('/channels-save',{config:cfg,revision:g.revision});
// verificador: todos os números são oficiais
await pub.goto(BASE+'/');const off=await pub.evaluate(()=>document.documentElement.innerHTML.match(/official:\{[^}]*\}/)?.[0]||'');ok('verificador da página inicial reconhece o número de vendas como oficial',off.includes(V));
// troca do principal propaga para todo o site e para os links
let home=(await call('')).j.state.home;const o={whats:home.whats,fixed:home.fixed,extra:home.extra};const N='13977776666';
r=await call('/save',{item:'home',data:{...home,whats:N},confirmChannels:N+'|'+o.fixed+'|'+o.extra});ok('troca do principal (com confirmação) salva',r.s===200);
const homeHtml=await (async()=>{await pub.goto(BASE+'/');return pub.content()})();
ok('todos os links de WhatsApp da inicial (fora da lista de canais oficiais) usam o novo principal',(await wa('/')).join()===N);
ok('página com regra de vendas continua no canal de vendas',area2?(await wa(area2.path)).join()===V:true);
// limpeza
home=(await call('')).j.state.home;await call('/save',{item:'home',data:{...home,...o},confirmChannels:o.whats+'|'+o.fixed+'|'+o.extra});
g=(await call('/channels')).j;await call('/channels-save',{config:{channels:[],rules:[]},revision:g.revision,confirm:o.whats});
ok('limpeza: volta ao número original em todo o site',(await wa('/')).join()===o.whats&&(await wa(area.path)).join()===o.whats);
// painel (tela)
await p.setViewportSize({width:1280,height:1000});await p.evaluate(()=>document.querySelector('[data-nav=channels29]').click());await p.waitForSelector('#ch29 #ch29save');await p.waitForSelector('#ch29tab table');
ok('tela do painel mostra a tabela de páginas',(await p.locator('#ch29tab tbody tr').count())>=2);
await p.click('#ch29add');await p.fill('[data-k=name]','Vendas');await p.fill('[data-k=number]','13955554444');ok('máscara do número no painel',(await p.inputValue('[data-k=number]'))==='(13) 95555-4444');
await p.click('#ch29rule');await p.selectOption('[data-ru="0"][data-k=match]','/atuacao/*');await p.waitForTimeout(600);
ok('tabela do painel recalcula com a regra',(await p.locator('#ch29tab tbody tr',{hasText:'Vendas'}).count())>=1);
ok('sem erros de JavaScript',errs.length===0);
console.log(R.join('\n'));console.log(R.filter(x=>x.startsWith('FALHOU')).length+' falha(s) de '+R.length);
await br.close();process.exit(R.some(x=>x.startsWith('FALHOU'))?1:0)})();
