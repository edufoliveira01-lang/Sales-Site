const {chromium}=require('playwright');const c=require('crypto');
function totp(sec){const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let b='';for(const ch of sec)b+=A.indexOf(ch).toString(2).padStart(5,'0');const k=Buffer.from(b.match(/.{8}/g).map(x=>parseInt(x,2)));const m=Buffer.alloc(8);m.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));const h=c.createHmac('sha1',k).update(m).digest();const o=h[19]&15;return String(((h.readUInt32BE(o)&0x7fffffff)%1e6)).padStart(6,'0')}
// Relatos no Checklist do projeto e relatório completo (V30.0). Requer a migração 29.4. Remove os relatos que cria.
//   BASE=... EMAIL=... PASSWORD=... TOTP_SECRET=... node tests/checklist29.test.js
const BASE=process.env.BASE,EMAIL=process.env.EMAIL,PASSWORD=process.env.PASSWORD,SECRET=process.env.TOTP_SECRET;
if(!BASE||!EMAIL||!PASSWORD||!SECRET){console.error('Defina BASE, EMAIL, PASSWORD e TOTP_SECRET.');process.exit(2)}
(async()=>{const br=await chromium.launch({args:['--ignore-certificate-errors','--proxy-server=direct://','--proxy-bypass-list=*']});
const R=[];const ok=(n,v)=>R.push((v?'OK     ':'FALHOU ')+n);
const ctx=await br.newContext({ignoreHTTPSErrors:true,viewport:{width:1280,height:1000},acceptDownloads:true});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(BASE+'/login');await p.fill('[name=email]',EMAIL);await p.fill('[name=password]',PASSWORD);await p.click('button.go');await p.waitForSelector('[name=otp]');await p.fill('[name=otp]',totp(SECRET));await p.waitForSelector('aside');
const call=(u,b)=>p.evaluate(async([u,b])=>{const r=await fetch('/api/admin'+u,b?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}:{});return {s:r.status,j:await r.json().catch(()=>({}))}},[u,b]);
let g=(await call('/checklist')).j;const ids=Object.keys(g.items);const A=ids[0],B=ids[1];
ok('GET traz relatos, versão do sistema e estado da migração',g.ready===true&&g.app&&/^\d+\.\d+/.test(g.app.version)&&typeof g.reports==='object');
for(const x of Object.entries(g.reports))for(const r of x[1])await call('/checklist',{item:x[0],removeReport:r.id});
const rep=(item,r)=>call('/checklist',{item,report:r});
ok('resultado inválido é recusado',(await rep(A,{result:'talvez',device:'phone',note:''})).s===400);
ok('aparelho inválido é recusado',(await rep(A,{result:'ok',device:'tv',note:''})).s===400);
ok('problema sem descrição é recusado',(await rep(A,{result:'problem',device:'phone',note:'oi'})).s===400);
ok('relato com mais de 1.000 caracteres é recusado',(await rep(A,{result:'ok',device:'phone',note:'x'.repeat(1001)})).s===400);
ok('item inexistente é recusado',(await rep('XX-99',{result:'ok',device:'phone',note:''})).s===400);
ok('"funcionou" sem texto é aceito',(await rep(A,{result:'ok',device:'both',note:''})).s===200);
ok('problema com descrição é aceito',(await rep(B,{result:'problem',device:'phone',note:'No celular o botão fica cortado (teste fictício).'})).s===200);
ok('dúvida é aceita',(await rep(ids[2],{result:'doubt',device:'computer',note:'Qual texto devo usar aqui? (teste)'})).s===200);
g=(await call('/checklist')).j;ok('relatos gravados com autor, data e versão',g.reports[B][0].by===EMAIL&&/^\d{4}-/.test(g.reports[B][0].at)&&g.reports[B][0].app===g.app.version);
// tela
await p.evaluate(()=>document.querySelector('[data-nav=roadmap]').click());await p.waitForSelector('#list22 section');
ok('contador mostra relatos, problemas e dúvidas',/3 relatos \(1 com problema, 1 dúvidas\)/.test(await p.textContent('#count22')));
await p.check('#onlyprob22');ok('filtro "apenas com problema ou dúvida" lista 2 itens',(await p.locator('#list22 > section').count())===2);await p.uncheck('#onlyprob22');
await p.locator('#list22 [data-report]').first().click();await p.waitForSelector('dialog.rep22dlg[open] form');
ok('janela de relato tem resultado, aparelho e texto',(await p.locator('dialog.rep22dlg input[name=result]').count())===3&&(await p.locator('dialog.rep22dlg select[name=device]').count())===1);
await p.check('dialog.rep22dlg input[value=problem]');await p.click('dialog.rep22dlg button.blue');ok('problema sem texto mostra aviso e não fecha',/pelo menos 5/.test(await p.textContent('dialog.rep22dlg [role=alert]')));
await p.fill('dialog.rep22dlg textarea','Texto de teste pelo painel.');await p.click('dialog.rep22dlg button.blue');await p.waitForSelector('dialog.rep22dlg',{state:'detached'});
ok('relato feito pela tela aparece na lista',/Com problema/.test(await p.textContent('#list22 section:first-child')));
ok('após relatar, os relatos do item já aparecem com texto e autor',/Texto de teste pelo painel/.test(await p.textContent('#list22'))&&(await p.textContent('#list22')).includes(EMAIL));
await p.locator('#list22 [data-showrep]').first().click();ok('"Ocultar relatos" esconde o texto',!/Texto de teste pelo painel/.test(await p.textContent('#list22')));
await p.locator('#list22 [data-showrep]').first().click();
// relatório
const [pop]=await Promise.all([ctx.waitForEvent('page'),p.click('[data-rep=html]')]);await pop.waitForLoadState();
const html=await pop.content();
ok('relatório completo abre em nova aba com título, versão e resumo',/Relatório do checklist/.test(html)&&/Sistema V\d/.test(html)&&/<h2>Resumo<\/h2>/.test(html));
ok('problemas e dúvidas vêm antes dos demais itens',html.indexOf('Problemas relatados')<html.indexOf('Dúvidas e sugestões')&&html.indexOf('Dúvidas e sugestões')<html.indexOf('Todos os demais itens'));
ok('relatório traz os textos dos relatos e o botão de imprimir',/Texto de teste pelo painel/.test(html)&&/Imprimir ou salvar em PDF/.test(html));
ok('relatório lista todos os itens do checklist',(html.match(/class="it"/g)||[]).length===ids.length);
ok('relatório só tem o script do botão imprimir (sem endereços externos)',(html.match(/<script/g)||[]).length===1&&!/src=/.test(html));
await pop.evaluate(()=>{window.__p=0;window.print=()=>{window.__p++}});await pop.click('#pb');ok('botão Imprimir do relatório funciona (CSP com nonce)',(await pop.evaluate(()=>window.__p))===1);
await pop.close();
const dl=p.waitForEvent('download');await p.click('[data-rep=md]');const d=await dl;ok('relatório em texto (.md) é baixado',/^relatorio-checklist-\d{4}-\d{2}-\d{2}\.md$/.test(d.suggestedFilename()));
await p.setViewportSize({width:390,height:844});await p.waitForTimeout(300);ok('celular: sem rolagem horizontal',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
ok('botões do relatório têm 40 px ou mais no celular',await p.evaluate(()=>[...document.querySelectorAll('#rep22 button')].every(b=>b.getBoundingClientRect().height>=40)));
// limpeza
g=(await call('/checklist')).j;for(const x of Object.entries(g.reports))for(const r of x[1])await call('/checklist',{item:x[0],removeReport:r.id});
g=(await call('/checklist')).j;ok('limpeza: sem relatos',Object.keys(g.reports).length===0);
ok('sem erros de JavaScript',errs.length===0);
console.log(R.join('\n'));console.log(R.filter(x=>x.startsWith('FALHOU')).length+' falha(s) de '+R.length);
await br.close();process.exit(R.some(x=>x.startsWith('FALHOU'))?1:0)})();
