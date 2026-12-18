const {chromium}=require('playwright');const c=require('crypto');
function totp(sec){const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let b='';for(const ch of sec)b+=A.indexOf(ch).toString(2).padStart(5,'0');const k=Buffer.from(b.match(/.{8}/g).map(x=>parseInt(x,2)));const m=Buffer.alloc(8);m.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));const h=c.createHmac('sha1',k).update(m).digest();const o=h[19]&15;return String(((h.readUInt32BE(o)&0x7fffffff)%1e6)).padStart(6,'0')}
// Retenção pelo painel e Saúde (V30.2). Rode antes `maintenance.php dbbackup` e `dbtest` na instância (tests/operacao30.sh faz isso).
//   BASE=... EMAIL=... PASSWORD=... TOTP_SECRET=... node tests/operacao30.test.js
const BASE=process.env.BASE,EMAIL=process.env.EMAIL,PASSWORD=process.env.PASSWORD,SECRET=process.env.TOTP_SECRET;
if(!BASE||!EMAIL||!PASSWORD||!SECRET){console.error('Defina BASE, EMAIL, PASSWORD e TOTP_SECRET.');process.exit(2)}
(async()=>{const br=await chromium.launch({args:['--ignore-certificate-errors','--proxy-server=direct://','--proxy-bypass-list=*']});
const R=[];const ok=(n,v)=>R.push((v?'OK     ':'FALHOU ')+n);
const ctx=await br.newContext({ignoreHTTPSErrors:true,viewport:{width:1280,height:1000}});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(BASE+'/login');await p.fill('[name=email]',EMAIL);await p.fill('[name=password]',PASSWORD);await p.click('button.go');await p.waitForSelector('[name=otp]');await p.fill('[name=otp]',totp(SECRET));await p.waitForSelector('aside');
const call=(u,b)=>p.evaluate(async([u,b])=>{const r=await fetch('/api/admin'+u,b?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}:{});return {s:r.status,j:await r.json().catch(()=>({}))}},[u,b]);
const keep=(await call('/atendimento')).j.retention_days;
const sa=await call('/saude');const rows=Object.fromEntries((sa.j.checks||[]).map(x=>[x.id||x.key,x]));
const find=k=>(sa.j.checks||[]).find(x=>(x.id||x.key)===k);
ok('Saúde lista o backup do banco verificado',find('dbbackup')&&find('dbbackup').status==='ok'||(find('dbbackup')&&/verificada/.test(find('dbbackup').detail||find('dbbackup').text||'')));
ok('Saúde lista o teste de restauração aprovado',!!find('restore')&&(find('restore').status==='ok'));
ok('prazo menor que 30 dias é recusado',(await call('/atendimento',{return_note:'',retention_days:10})).s===400);
ok('prazo maior que 3650 dias é recusado',(await call('/atendimento',{return_note:'',retention_days:5000})).s===400);
ok('prazo de 90 dias salva',(await call('/atendimento',{return_note:'',retention_days:90})).s===200);
const pub=await (await br.newContext({ignoreHTTPSErrors:true})).newPage();
await pub.goto(BASE+'/privacidade');ok('Privacidade mostra o prazo de 90 dias',/prazo configurado para os pedidos concluídos é de 90 dias/.test(await pub.content()));
const sb=await call('/saude');const ret=(sb.j.checks||[]).find(x=>(x.id||x.key)==='retention');ok('Saúde mostra o prazo e quantos pedidos já passaram dele',!!ret&&/90 dias/.test(ret.detail||ret.text||'')&&/pedido\(s\) concluído\(s\)/.test(ret.detail||ret.text||''));
// tela
await p.evaluate(()=>document.querySelector('[data-nav=care29]').click());await p.waitForSelector('#ret30');
ok('tela Atendimento mostra o campo de retenção com o valor salvo',(await p.inputValue('#ret30'))==='90');
await p.fill('#ret30','120');await p.click('#retsave30');await p.waitForFunction(()=>/Prazo salvo/.test(document.querySelector('#retout30').textContent));ok('salvar pela tela',(await call('/atendimento')).j.retention_days==='120');
await p.setViewportSize({width:390,height:844});await p.waitForTimeout(300);ok('celular: sem rolagem horizontal',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
// restaura o que havia
await call('/atendimento',{return_note:'',retention_days:keep===''||keep==null?'':Number(keep)});
await pub.goto(BASE+'/privacidade');ok('limpeza: prazo anterior restaurado',(await call('/atendimento')).j.retention_days===keep);
ok('sem erros de JavaScript',errs.length===0);
console.log(R.join('\n'));console.log(R.filter(x=>x.startsWith('FALHOU')).length+' falha(s) de '+R.length);
await br.close();process.exit(R.some(x=>x.startsWith('FALHOU'))?1:0)})();
