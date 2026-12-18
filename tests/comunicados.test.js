const {chromium}=require('playwright');const c=require('crypto');
function totp(sec){const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let b='';for(const ch of sec)b+=A.indexOf(ch).toString(2).padStart(5,'0');const k=Buffer.from(b.match(/.{8}/g).map(x=>parseInt(x,2)));const m=Buffer.alloc(8);m.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));const h=c.createHmac('sha1',k).update(m).digest();const o=h[19]&15;return String((h.readUInt32BE(o)&0x7fffffff)%1000000).padStart(6,'0')}
// Comportamento dos comunicados no navegador (atraso, rolagem, frequência, aparelho, prioridade, faixa, cartão, acessibilidade).
// Uso (somente em ambiente de teste, conta fictícia, com a migração 29.3 aplicada; APAGA todos os comunicados):
//   BASE=https://teste.exemplo.test EMAIL=... PASSWORD=... TOTP_SECRET=... node tests/comunicados.test.js
// Exige o pacote "playwright" (NODE_PATH) e Chromium. Não grave credenciais neste arquivo.
const BASE=process.env.BASE,EMAIL=process.env.EMAIL,PASSWORD=process.env.PASSWORD,SECRET=process.env.TOTP_SECRET;
if(!BASE||!EMAIL||!PASSWORD||!SECRET){console.error('Defina BASE, EMAIL, PASSWORD e TOTP_SECRET.');process.exit(2)}
const base={title:'T',kind:'attention',format:'popup',heading:'Comunicado de teste',body:'Corpo do **comunicado** com [link](/noticias).',buttonLabel:'',buttonTarget:'none',buttonValue:'',start:null,end:null,delayMode:'load',delayValue:0,duration:0,freq:'always',days:1,pages:'all',paths:[],device:'all',weekdays:[],hourFrom:'',hourTo:'',priority:3};
(async()=>{const br=await chromium.launch({args:['--ignore-certificate-errors','--proxy-server=direct://','--proxy-bypass-list=*']});
const adm=await (await br.newContext({ignoreHTTPSErrors:true,viewport:{width:1280,height:900}})).newPage();
await adm.goto(BASE+'/login');await adm.fill('[name=email]',EMAIL);await adm.fill('[name=password]',PASSWORD);await adm.click('button.go');await adm.waitForSelector('[name=otp]');await adm.fill('[name=otp]',totp(SECRET));await adm.waitForSelector('aside');
const make=async o=>adm.evaluate(async d=>{const r=await fetch('/api/admin/notice-save',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:'',revision:0,enabled:true,data:d})});return (await r.json()).id},{...base,...o});
const wipe=async()=>adm.evaluate(async()=>{const l=await (await fetch('/api/admin/notices')).json();for(const i of l.items)await fetch('/api/admin/notice-delete',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:i.id})})});
const R=[];const ok=(n,v)=>{R.push((v?'OK     ':'FALHOU ')+n);};
const visit=async(vp,fn,opts={})=>{const ctx=await br.newContext({ignoreHTTPSErrors:true,viewport:vp,reducedMotion:opts.reduce?'reduce':'no-preference',hasTouch:!!opts.mobile,isMobile:!!opts.mobile,storageState:opts.state});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await fn(p,ctx,errs);return ctx};
const D={width:1280,height:900},M={width:390,height:844};
const open=p=>p.locator('dialog.n29[open]').count();
// 1. atraso em segundos + fechar com Esc + foco + sessão
await wipe();let id=await make({delayMode:'seconds',delayValue:2,freq:'session'});
let ctx=await visit(D,async(p,c,errs)=>{await p.goto(BASE+'/');await p.focus('a');const prev=await p.evaluate(()=>document.activeElement.tagName);
 await p.waitForTimeout(900);ok('popup NÃO aparece antes do atraso (1 s de 2 s)',await open(p)===0);
 await p.waitForSelector('dialog.n29[open]',{timeout:4000});ok('popup aparece após 2 s',true);
 const labelled=await p.evaluate(()=>{const d=document.querySelector('dialog.n29');const h=document.getElementById(d.getAttribute('aria-labelledby'));return !!h&&h.textContent==='Comunicado de teste'});ok('diálogo com aria-labelledby e título',labelled);
 ok('negrito e link do texto renderizados',await p.locator('dialog.n29 .n29-b strong').count()===1&&await p.locator('dialog.n29 .n29-b a[href="/noticias"]').count()===1);
 const sz=await p.locator('.n29-x').boundingBox();ok('botão fechar com 44 px',sz.width>=44&&sz.height>=44);
 await p.keyboard.press('Escape');await p.waitForTimeout(200);ok('Esc fecha',await open(p)===0);
 ok('foco volta ao elemento anterior',(await p.evaluate(()=>document.activeElement.tagName))===prev);
 await p.reload();await p.waitForTimeout(2800);ok('frequência "por visita": não reaparece ao recarregar',await open(p)===0);
 ok('sem erros de JavaScript',errs.length===0)});
await ctx.close();
ctx=await visit(D,async p=>{await p.goto(BASE+'/');await p.waitForSelector('dialog.n29[open]',{timeout:4000});ok('nova visita (sessão limpa): reaparece',true)});await ctx.close();
// 2. dias / uma vez / sempre / versão
await wipe();id=await make({freq:'days',days:7});
ctx=await visit(D,async p=>{await p.goto(BASE+'/');await p.waitForSelector('dialog.n29[open]');await p.click('.n29-x');await p.reload();await p.waitForTimeout(500);ok('"a cada 7 dias": não reaparece logo',await open(p)===0);
 await p.evaluate(id=>{const k='sa_n29_'+id,o=JSON.parse(localStorage.getItem(k));o.t=Date.now()-8*864e5;localStorage.setItem(k,JSON.stringify(o))},id);await p.reload();await p.waitForTimeout(500);ok('passados 8 dias: reaparece',await open(p)===1)});await ctx.close();
await wipe();id=await make({freq:'once'});
ctx=await visit(D,async p=>{await p.goto(BASE+'/');await p.waitForSelector('dialog.n29[open]');await p.click('.n29-x');await p.evaluate(()=>sessionStorage.clear());await p.reload();await p.waitForTimeout(500);ok('"uma única vez": não reaparece nem em nova sessão',await open(p)===0);
 await adm.evaluate(async id=>{const l=await (await fetch('/api/admin/notices')).json();const it=l.items.find(x=>x.id===id);await fetch('/api/admin/notice-save',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,revision:it.revision,enabled:true,data:{...it.data,heading:'Versão nova'}})})},id);
 await p.reload();await p.waitForTimeout(600);ok('comunicado editado (nova versão): reaparece',await open(p)===1)});await ctx.close();
await wipe();id=await make({freq:'always'});
ctx=await visit(D,async p=>{await p.goto(BASE+'/');await p.waitForSelector('dialog.n29[open]');await p.click('.n29-x');await p.reload();await p.waitForSelector('dialog.n29[open]');ok('"sempre": reaparece a cada página',true)});await ctx.close();
// 3. aparelho
await wipe();await make({device:'mobile'});
ctx=await visit(D,async p=>{await p.goto(BASE+'/');await p.waitForTimeout(600);ok('só celular: não aparece no computador',await open(p)===0)});await ctx.close();
ctx=await visit(M,async p=>{await p.goto(BASE+'/');await p.waitForSelector('dialog.n29[open]',{timeout:3000});ok('só celular: aparece em 390 px',true)},{mobile:true});await ctx.close();
// 4. rolagem
await wipe();await make({delayMode:'scroll',delayValue:50});
ctx=await visit(D,async p=>{await p.goto(BASE+'/');await p.waitForTimeout(700);ok('rolagem 50%: não aparece no topo',await open(p)===0);await p.evaluate(()=>scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*.6));await p.waitForSelector('dialog.n29[open]',{timeout:3000});ok('rolagem 50%: aparece após rolar 60%',true)});await ctx.close();
// 5. fecha sozinho + pausa no mouse
await wipe();await make({duration:5});
ctx=await visit(D,async p=>{await p.goto(BASE+'/');await p.waitForSelector('dialog.n29[open]');await p.locator('dialog.n29 .n29-in').hover();await p.waitForTimeout(6200);ok('fecha sozinho: pausa com o mouse em cima',await open(p)===1);await p.mouse.move(5,5);await p.waitForTimeout(6000);ok('fecha sozinho após 5 s sem interação',await open(p)===0)});await ctx.close();
// 6. prioridade: um pop-up por vez
await wipe();await make({heading:'Baixa',priority:1});await make({heading:'Alta',priority:5});
ctx=await visit(D,async p=>{await p.goto(BASE+'/');await p.waitForSelector('dialog.n29[open]');ok('dois pop-ups: só um, o de maior prioridade',(await p.locator('dialog.n29').count())===1&&(await p.locator('dialog.n29 .n29-h').textContent())==='Alta')});await ctx.close();
// 7. faixa, cartão, botão
await wipe();await make({format:'banner',kind:'urgent',heading:'Faixa urgente',buttonLabel:'Falar no WhatsApp',buttonTarget:'whatsapp'});
ctx=await visit(D,async p=>{await p.goto(BASE+'/');await p.waitForSelector('aside.n29-banner');await p.waitForTimeout(700);
 const [bh,ht]=await p.evaluate(()=>[document.querySelector('.n29-banner').offsetHeight,Math.round(document.querySelector('header').getBoundingClientRect().top)]);
 ok('faixa: cabeçalho desce a altura da faixa ('+bh+' px)',Math.abs(ht-bh)<=1&&bh>0);
 ok('faixa urgente com role=alert',(await p.getAttribute('aside.n29-banner','role'))==='alert');
 const a=p.locator('.n29-btn');ok('botão WhatsApp oficial com rel',(await a.getAttribute('href')).startsWith('https://wa.me/55')&&(await a.getAttribute('rel'))==='noopener noreferrer');
 await p.click('.n29-x');await p.waitForTimeout(700);
 ok('fechar a faixa devolve o cabeçalho ao topo',(await p.evaluate(()=>Math.round(document.querySelector('header').getBoundingClientRect().top)))===0)});await ctx.close();
await wipe();await make({format:'card',kind:'warning',heading:'Cartão de advertência'});
ctx=await visit(M,async p=>{await p.goto(BASE+'/');await p.waitForSelector('aside.n29-card');const bx=await p.locator('aside.n29-card').boundingBox();ok('cartão no celular dentro da tela (largura '+Math.round(bx.width)+' de 390)',bx.x>=0&&bx.x+bx.width<=390);
 const fl=await p.locator('.float17').boundingBox().catch(()=>null);ok('cartão não cobre o botão de WhatsApp',!fl||bx.y+bx.height<=fl.y+2);},{mobile:true});await ctx.close();
// 8. movimento reduzido
await wipe();await make({});
ctx=await visit(D,async p=>{await p.goto(BASE+'/');await p.waitForSelector('dialog.n29[open]');ok('movimento reduzido: sem animação',(await p.evaluate(()=>getComputedStyle(document.querySelector('dialog.n29')).animationName))==='none')},{reduce:true});await ctx.close();
// 9. popup final: capturas e foco preso
await wipe();await make({kind:'urgent',heading:'Atenção ao falso advogado',body:'Desconfie de pedidos urgentes de pagamento.\nConfirme o número oficial **(13) 99705-2730** antes de qualquer valor.',buttonLabel:'Verificar contato',buttonTarget:'page',buttonValue:'/#seguranca'});
ctx=await visit(D,async p=>{await p.goto(BASE+'/');await p.waitForSelector('dialog.n29[open]');await p.waitForTimeout(400);await p.keyboard.press('Tab');await p.keyboard.press('Tab');await p.keyboard.press('Tab');
 ok('foco fica dentro do diálogo (modal)',await p.evaluate(()=>document.querySelector('dialog.n29').contains(document.activeElement)));});await ctx.close();
ctx=await visit(M,async p=>{await p.goto(BASE+'/');await p.waitForSelector('dialog.n29[open]');await p.waitForTimeout(400);const o=await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);ok('popup a 390 px sem rolagem horizontal',o===0);},{mobile:true});await ctx.close();
// 10. modo teste do titular
await wipe();id=await make({delayMode:'seconds',delayValue:60,freq:'once',device:'all'});
await adm.goto(BASE+'/?aviso='+id);await adm.waitForSelector('dialog.n29[open]',{timeout:3000});ok('Testar agora: aparece na hora, ignorando atraso e frequência',true);
await wipe();
console.log(R.join('\n'));console.log('RESUMO:',R.filter(x=>x.startsWith('OK')).length,'ok /',R.filter(x=>x.startsWith('FALHOU')).length,'falhas');
await br.close();process.exit(R.some(x=>x.startsWith('FALHOU'))?1:0)})();
