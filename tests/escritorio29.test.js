const {chromium}=require('playwright');const c=require('crypto');
function totp(sec){const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let b='';for(const ch of sec)b+=A.indexOf(ch).toString(2).padStart(5,'0');const k=Buffer.from(b.match(/.{8}/g).map(x=>parseInt(x,2)));const m=Buffer.alloc(8);m.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));const h=c.createHmac('sha1',k).update(m).digest();const o=h[19]&15;return String(((h.readUInt32BE(o)&0x7fffffff)%1e6)).padStart(6,'0')}
// Dados do escritório (V29.7): e-mail público e advogados só aparecem com OAB. Usa e-mail e OAB fictícios; restaura ao final.
//   BASE=... EMAIL=... PASSWORD=... TOTP_SECRET=... node tests/escritorio29.test.js
const BASE=process.env.BASE,EMAIL=process.env.EMAIL,PASSWORD=process.env.PASSWORD,SECRET=process.env.TOTP_SECRET;
if(!BASE||!EMAIL||!PASSWORD||!SECRET){console.error('Defina BASE, EMAIL, PASSWORD e TOTP_SECRET.');process.exit(2)}
(async()=>{const br=await chromium.launch({args:['--ignore-certificate-errors','--proxy-server=direct://','--proxy-bypass-list=*']});
const R=[];const ok=(n,v)=>R.push((v?'OK     ':'FALHOU ')+n);
const p=await (await br.newContext({ignoreHTTPSErrors:true,viewport:{width:1280,height:1000}})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(BASE+'/login');await p.fill('[name=email]',EMAIL);await p.fill('[name=password]',PASSWORD);await p.click('button.go');await p.waitForSelector('[name=otp]');await p.fill('[name=otp]',totp(SECRET));await p.waitForSelector('aside');
const call=(u,b)=>p.evaluate(async([u,b])=>{const r=await fetch('/api/admin'+u,b?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}:{});return {s:r.status,j:await r.json().catch(()=>({}))}},[u,b]);
const pub=await (await br.newContext({ignoreHTTPSErrors:true})).newPage();
const home=async()=>{await pub.goto(BASE+'/');return pub.content()};
let g=(await call('/office')).j;const orig=JSON.parse(JSON.stringify(g.office));const rev0=g.revision;
ok('padrão traz os dois nomes informados, sem OAB',g.ready&&g.office.team.some(m=>m.name==='Antônio Messias Sales Júnior'&&m.oab==='')&&g.office.team.some(m=>m.name==='Bianca Alves Ferreira'&&m.oab===''));
// restaura qualquer salvamento anterior de teste
let html=await home();
ok('sem OAB, nenhum nome é publicado no site',!html.includes('Bianca Alves')&&!html.includes('Antônio Messias'));
const save=(o,rev)=>call('/office-save',{office:o,revision:rev});
const base=JSON.parse(JSON.stringify(orig));
ok('e-mail inválido é recusado',(await save({...base,email:'sem-arroba'},g.revision)).s===400);
ok('OAB em formato inválido é recusada',(await save({...base,team:[{...base.team[0],oab:'123'}]},g.revision)).s===400);
ok('nome vazio é recusado',(await save({...base,team:[{...base.team[0],name:' '}]},g.revision)).s===400);
ok('HTML no nome é recusado',(await save({...base,team:[{...base.team[0],name:'<b>x</b> y'}]},g.revision)).s===400);
const test={email:'Contato@Exemplo-Teste.com.br',team:[{...base.team[0]},{...base.team[1],oab:'sp 123456',role:'Advogada'}]};
const r=await save(test,g.revision);ok('salvar e-mail e uma OAB fictícia',r.s===200);
ok('revisão antiga é recusada (409)',(await save(test,g.revision)).s===409);
html=await home();
ok('com OAB, a pessoa aparece com a inscrição em maiúsculas',html.includes('Bianca Alves Ferreira')&&html.includes('OAB/SP 123456')&&html.includes('Advogada'));
ok('quem não tem OAB continua fora do site',!html.includes('Antônio Messias'));
ok('e-mail (em minúsculas) aparece em Contato e em Canais oficiais com mailto',(html.match(/mailto:contato@exemplo-teste\.com\.br/g)||[]).length>=2);
// página O escritório
const es=await pub.goto(BASE+'/escritorio');const eh=await pub.content();
ok('/escritorio abre (200) com título e identificação do local',es.status()===200&&/<h1>O <em>escritório<\/em><\/h1>/.test(eh)&&/Atendimento presencial em Praia Grande e também on-line/.test(eh));
ok('mostra endereço, horário, telefone, WhatsApp e mapa',/Boqueirão, Praia Grande/.test(eh)&&/Horário/.test(eh)&&/tel:\+55\d{10}/.test(eh)&&/wa\.me\/55\d{11}/.test(eh)&&/google\.com\/maps/.test(eh));
ok('mostra a advogada com OAB e o e-mail, e não mostra quem está sem OAB',eh.includes('Bianca Alves Ferreira')&&eh.includes('OAB/SP 123456')&&!eh.includes('Antônio Messias')&&/mailto:contato@exemplo-teste\.com\.br/.test(eh));
ok('página tem canonical e dados estruturados',/rel="canonical" href="[^"]*\/escritorio"/.test(eh)&&/application\/ld\+json/.test(eh));
const sm=await (await br.newContext({ignoreHTTPSErrors:true})).request.get(BASE+'/sitemap.xml');ok('sitemap inclui /escritorio',/\/escritorio</.test(await sm.text()));
await pub.goto(BASE+'/');ok('seção do escritório na inicial leva à página',(await pub.locator('a[href="/escritorio"]').count())>=1);
await pub.goto(BASE+'/buscar');ok('busca lista "O escritório"',/<h2>O escritório<\/h2>/.test(await pub.content()));
const lk=(await call('/links29')).j;ok('/escritorio está entre as páginas conhecidas (relatório e redirecionamentos)',lk.routes.some(r=>r.path==='/escritorio'));
// destaque fixo no lugar do carrossel
let hm=(await call('')).j.state.home;const iv0=hm.interval;
ok('salvar destaque fixo',(await call('/save',{item:'home',data:{...hm,interval:'fixed'}})).s===200);
await pub.goto(BASE+'/');ok('destaque fixo: só 1 painel e sem controles de troca',(await pub.locator('.deck .pane').count())===1&&(await pub.locator('.footHero .controls').count())===0);
hm=(await call('')).j.state.home;await call('/save',{item:'home',data:{...hm,interval:iv0}});
await pub.goto(BASE+'/');ok('voltando ao carrossel, os painéis e controles retornam',(await pub.locator('.deck .pane').count())>=2||iv0==='fixed');
// tela
await p.evaluate(()=>document.querySelector('[data-nav=office29]').click());await p.waitForSelector('#of29 #of29save');
ok('tela mostra a pessoa sem OAB como "Não aparece: falta a OAB"',/Não aparece: falta a OAB/.test(await p.textContent('#of29')));
await p.setViewportSize({width:390,height:844});await p.waitForTimeout(300);ok('celular: sem rolagem horizontal',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
// limpeza: volta ao estado original
g=(await call('/office')).j;await save(orig,g.revision);
html=await home();ok('limpeza: nome some do site novamente',!html.includes('Bianca Alves Ferreira'));
ok('sem erros de JavaScript',errs.length===0);
console.log(R.join('\n'));console.log(R.filter(x=>x.startsWith('FALHOU')).length+' falha(s) de '+R.length);
await br.close();process.exit(R.some(x=>x.startsWith('FALHOU'))?1:0)})();
