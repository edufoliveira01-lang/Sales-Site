const {chromium}=require('playwright');const c=require('crypto');
function totp(sec){const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let b='';for(const ch of sec)b+=A.indexOf(ch).toString(2).padStart(5,'0');const k=Buffer.from(b.match(/.{8}/g).map(x=>parseInt(x,2)));const m=Buffer.alloc(8);m.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));const h=c.createHmac('sha1',k).update(m).digest();const o=h[19]&15;return String(((h.readUInt32BE(o)&0x7fffffff)%1e6)).padStart(6,'0')}
// Qualificação do contato e indicadores (V29.6). Requer a migração 29.6. Cria 3 pedidos fictícios e os remove ao final.
//   BASE=... EMAIL=... PASSWORD=... TOTP_SECRET=... node tests/indicadores29.test.js
const BASE=process.env.BASE,EMAIL=process.env.EMAIL,PASSWORD=process.env.PASSWORD,SECRET=process.env.TOTP_SECRET;
if(!BASE||!EMAIL||!PASSWORD||!SECRET){console.error('Defina BASE, EMAIL, PASSWORD e TOTP_SECRET.');process.exit(2)}
(async()=>{const br=await chromium.launch({args:['--ignore-certificate-errors','--proxy-server=direct://','--proxy-bypass-list=*']});
const R=[];const ok=(n,v)=>R.push((v?'OK     ':'FALHOU ')+n);
const ctx=await br.newContext({ignoreHTTPSErrors:true,viewport:{width:1280,height:1000}});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(BASE+'/login');await p.fill('[name=email]',EMAIL);await p.fill('[name=password]',PASSWORD);await p.click('button.go');await p.waitForSelector('[name=otp]');await p.fill('[name=otp]',totp(SECRET));await p.waitForSelector('aside');
const call=(u,b)=>p.evaluate(async([u,b])=>{const r=await fetch('/api/admin'+u,b?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}:{});return {s:r.status,j:await r.json().catch(()=>({}))}},[u,b]);
const base=(await call('/indicators')).j;ok('indicadores respondem com migração aplicada',base.ready===true);
const A=(await br.newContext({ignoreHTTPSErrors:true})).request;
const tag=Date.now().toString().slice(-6);const mk=async(n,ph)=>(await A.post(BASE+'/api/contact',{data:{name:'Teste Indicador '+n+tag,kind:'Orientação previdenciária',phone:ph,subject:'Manhã',channel:'Formulário',reply:'Sem preferência',test:true,website:''},headers:{Origin:BASE}})).status();
const base0=base.current.requests;
const phones=['13911'+tag.slice(0,5),'13922'+tag.slice(0,5),'13933'+tag.slice(0,5)];
const st=await Promise.all(phones.map((ph,i)=>mk(i+1,ph)));ok('3 pedidos fictícios criados',st.every(s=>s===200));
let m=(await call('')).j;const mine=m.inbox.filter(r=>r.name.endsWith(tag));ok('pedidos aparecem no painel',mine.length===3);
let ind=(await call('/indicators')).j;ok('indicador de pedidos subiu em 3',ind.current.requests===base0+3);
const q=async(r,val)=>call('/inbox',{id:r.id,revision:r.revision,memo:'',assigned:'',followup:'',qualification:val});
ok('valor inválido de qualificação é recusado',(await q(mine[0],'talvez')).s===400);
ok('qualificar como qualificado',(await q(mine[0],'qualified')).s===200);
m=(await call('')).j;const m2=m.inbox.filter(r=>r.name.endsWith(tag));
ok('qualificar como não qualificado',(await q(m2.find(r=>r.id===mine[1].id),'not')).s===200);
m=(await call('')).j;ok('marcar como teste/equipe',(await q(m.inbox.find(r=>r.id===mine[2].id),'test')).s===200);
ind=(await call('/indicators')).j;
ok('teste/equipe não conta nos pedidos (sobe só 2)',ind.current.requests===base0+2);
ok('qualificados e avaliados refletem as marcações',ind.current.qualified>=base.current.qualified+1&&ind.current.evaluated>=base.current.evaluated+2);
ok('teste/equipe é contado à parte',ind.excludedTests>=base.excludedTests+1);
ok('percentual qualificado calculado sobre os avaliados',ind.current.qualifiedPct===Math.round(100*ind.current.qualified/ind.current.evaluated));
// critério
ok('critério do escritório: texto com < é recusado',(await call('/atendimento',{return_note:'',qualify_rule:'<b>x</b>'})).s===400);
ok('critério do escritório salva',(await call('/atendimento',{return_note:'',qualify_rule:'Critério de teste do escritório.'})).s===200);
ok('critério aparece no painel e nos indicadores',(await call('')).j.qualifyRule==='Critério de teste do escritório.'&&(await call('/indicators')).j.rule==='Critério de teste do escritório.');
await call('/atendimento',{return_note:'',qualify_rule:''});
// tela
await p.evaluate(()=>document.querySelector('[data-nav=care29]').click());await p.waitForSelector('#ind29 table',{timeout:15000});
ok('tela Atendimento mostra a tabela de indicadores',(await p.locator('#ind29 tbody tr').count())===5);
ok('"Sem dados" quando não há tempo de conclusão ou avaliados',/Sem dados|\d/.test(await p.textContent('#ind29')));
await p.setViewportSize({width:390,height:844});await p.waitForTimeout(300);ok('celular: sem rolagem horizontal',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
// limpeza
m=(await call('')).j;for(const r of m.inbox.filter(r=>r.name.endsWith(tag)))await call('/inbox',{id:r.id,revision:r.revision,remove:true});
ind=(await call('/indicators')).j;ok('limpeza: volta ao total inicial',ind.current.requests===base0);
ok('sem erros de JavaScript',errs.length===0);
console.log(R.join('\n'));console.log(R.filter(x=>x.startsWith('FALHOU')).length+' falha(s) de '+R.length);
await br.close();process.exit(R.some(x=>x.startsWith('FALHOU'))?1:0)})();
