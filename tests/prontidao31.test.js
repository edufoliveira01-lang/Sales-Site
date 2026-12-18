const {chromium}=require('playwright');const c=require('crypto');
function totp(sec){const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let b='';for(const ch of sec)b+=A.indexOf(ch).toString(2).padStart(5,'0');const k=Buffer.from(b.match(/.{8}/g).map(x=>parseInt(x,2)));const m=Buffer.alloc(8);m.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));const h=c.createHmac('sha1',k).update(m).digest();const o=h[19]&15;return String(((h.readUInt32BE(o)&0x7fffffff)%1e6)).padStart(6,'0')}
// V31.0: Prontidão para publicar (só leitura + decisões anotadas). Ambiente de teste.
//   BASE=... EMAIL=... PASSWORD=... TOTP_SECRET=... node tests/prontidao31.test.js
const BASE=process.env.BASE,EMAIL=process.env.EMAIL,PASSWORD=process.env.PASSWORD,SECRET=process.env.TOTP_SECRET;
if(!BASE||!EMAIL||!PASSWORD||!SECRET){console.error('Defina BASE, EMAIL, PASSWORD e TOTP_SECRET.');process.exit(2)}
(async()=>{const br=await chromium.launch({args:['--ignore-certificate-errors','--proxy-server=direct://','--proxy-bypass-list=*']});
const R=[];const ok=(n,v)=>R.push((v?'OK     ':'FALHOU ')+n);const errs=[];
const p=await (await br.newContext({ignoreHTTPSErrors:true,viewport:{width:1280,height:900}})).newPage();p.on('pageerror',e=>errs.push(e.message));
await p.goto(BASE+'/login');await p.fill('[name=email]',EMAIL);await p.fill('[name=password]',PASSWORD);await p.click('button.go');await p.waitForSelector('[name=otp]');await p.fill('[name=otp]',totp(SECRET));await p.waitForSelector('aside');
const call=(u,b)=>p.evaluate(async([u,b])=>{const r=await fetch('/api/admin'+u,b?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}:{});return {s:r.status,j:await r.json().catch(()=>({}))}},[u,b]);
const home=(await call('')).j.state.home;const before=JSON.stringify((await call('')).j.state);
let r=(await call('/prontidao')).j;
const ids=r.items.map(i=>i.id);
ok('verificação cobre conteúdo, operação e decisões do escritório',['whats','endereco','equipe','areas','ferramentas','artigos','dbbackup','restore','admins','codigos','dominio','autorizacao'].every(k=>ids.includes(k))&&new Set(r.items.map(i=>i.group)).size===3);
ok('WhatsApp principal (13) 99705-2730 é conferido',r.items.find(i=>i.id==='whats').status===(home.whats==='13997052730'?'ok':'warn'));
ok('decisões do escritório começam pendentes e o site não se declara pronto',r.items.filter(i=>r.manualKeys.includes(i.id)).every(i=>i.status==='office'||i.status==='ok')&&r.ready===false);
ok('resumo conta os três estados',r.counts.ok+r.counts.warn+r.counts.office===r.items.length);
// registrar e reabrir decisão
let s=await call('/prontidao',{id:'dominio',note:'Teste: decidido sem www'});
ok('registrar decisão grava data, autor e anotação',s.s===200&&/Decidido em .* por .*: Teste: decidido sem www/.test(s.j.items.find(i=>i.id==='dominio').detail)&&s.j.items.find(i=>i.id==='dominio').status==='ok');
ok('anotação com < > é recusada',(await call('/prontidao',{id:'email',note:'<b>x</b>'})).s===400);
ok('item inexistente é recusado',(await call('/prontidao',{id:'qualquer'})).s===400);
s=await call('/prontidao',{id:'dominio',undo:true});ok('reabrir decisão volta para pendente',s.s===200&&s.j.items.find(i=>i.id==='dominio').status==='office');
ok('nada no conteúdo do site mudou',JSON.stringify((await call('')).j.state)===before);
// tela
await p.evaluate(()=>document.querySelector('[data-nav=ready31]').click());await p.waitForSelector('#rd31 .rd31-list');
ok('tela mostra resumo e três grupos em cartões, sem blocos que se abrem ao clicar',await p.locator('#rd31 .n29card').count()===4&&await p.locator('main details,main summary').count()===0);
await p.click('[data-mark31=ensaio]');await p.waitForSelector('#rdf31');await p.fill('#rdf31 textarea','Ensaio de teste');await p.click('#rdf31 button.primary');await p.waitForSelector('#rd31 .rd31-list');
ok('registrar decisão pela tela funciona e volta à lista',/Ensaio de teste/.test(await p.textContent('#rd31')));
p.once('dialog',d=>d.accept());await p.click('[data-undo31=ensaio]');await p.waitForFunction(()=>document.querySelector('[data-mark31=ensaio]'));ok('reabrir pela tela funciona',true);
await p.click('[data-go31=health]');await p.waitForTimeout(800);ok('botão Abrir leva à tela certa (Saúde)',/Saúde|saúde/.test(await p.textContent('main')));
await p.setViewportSize({width:390,height:844});await p.evaluate(()=>go('ready31'));await p.waitForSelector('#rd31 .rd31-list');
ok('celular: sem rolagem horizontal',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
// acesso restrito
const anon=await (await br.newContext({ignoreHTTPSErrors:true})).request.get(BASE+'/api/admin/prontidao');ok('sem login: 401',anon.status()===401);
ok('sem erros de JavaScript',errs.length===0);
console.log(R.join('\n'));console.log(R.filter(x=>x.startsWith('FALHOU')).length+' falha(s) de '+R.length);
await br.close();process.exit(R.some(x=>x.startsWith('FALHOU'))?1:0)})();
