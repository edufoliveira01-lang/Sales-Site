const {chromium}=require('playwright');const c=require('crypto');
function totp(sec){const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let b='';for(const ch of sec)b+=A.indexOf(ch).toString(2).padStart(5,'0');const k=Buffer.from(b.match(/.{8}/g).map(x=>parseInt(x,2)));const m=Buffer.alloc(8);m.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));const h=c.createHmac('sha1',k).update(m).digest();const o=h[19]&15;return String(((h.readUInt32BE(o)&0x7fffffff)%1e6)).padStart(6,'0')}
// Revisor vinculado a conta ativa e aprovação da versão exata (V29.5). Ambiente de teste, conta fictícia.
//   BASE=... EMAIL=... PASSWORD=... TOTP_SECRET=... node tests/editorial29.test.js
const BASE=process.env.BASE,EMAIL=process.env.EMAIL,PASSWORD=process.env.PASSWORD,SECRET=process.env.TOTP_SECRET;
if(!BASE||!EMAIL||!PASSWORD||!SECRET){console.error('Defina BASE, EMAIL, PASSWORD e TOTP_SECRET.');process.exit(2)}
(async()=>{const br=await chromium.launch({args:['--ignore-certificate-errors','--proxy-server=direct://','--proxy-bypass-list=*']});
const R=[];const ok=(n,v)=>R.push((v?'OK     ':'FALHOU ')+n);
const p=await (await br.newContext({ignoreHTTPSErrors:true})).newPage();
await p.goto(BASE+'/login');await p.fill('[name=email]',EMAIL);await p.fill('[name=password]',PASSWORD);await p.click('button.go');await p.waitForSelector('[name=otp]');await p.fill('[name=otp]',totp(SECRET));await p.waitForSelector('aside');
const call=(u,b)=>p.evaluate(async([u,b])=>{const r=await fetch('/api/admin'+u,b?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}:{});return {s:r.status,j:await r.json().catch(()=>({}))}},[u,b]);
const rv=await call('/reviewers');ok('lista de revisores elegíveis inclui contas ativas de titular/advogado',rv.s===200&&rv.j.items.length>=1&&rv.j.items.every(u=>['owner','reserve','lawyer'].includes(u.role)));
const owner=rv.j.items.find(u=>u.role==='owner');
// Opcional: LAWYER_CODE (advogado com conta ativa), PENDING_CODE (advogado convidado sem senha) e SERVICE_CODE (atendimento)
const LAW=process.env.LAWYER_CODE,PEND=process.env.PENDING_CODE,SERV=process.env.SERVICE_CODE;
const slug='teste-editorial-29-'+Date.now().toString(36),id='post-'+slug;
const base={title:'Teste editorial 29',summary:'Resumo do teste editorial.',category:'Notícias',slug,date:new Date().toISOString().replace(/\.\d+Z$/,'Z'),body:'## Título\n\nTexto da matéria de teste.',status:'Rascunho',art:'',footer:'no',rev:0,author26:'',authorOab26:'',reviewer26:'',reviewerOab26:'',review23:'',source23:'',tags24:'',seoTitle:'',seoDescription:''};
const st=await call('');const cat=(st.j.state&&Object.values(st.j.state).find(x=>x&&x.art))||{};base.art=cat.art||'cover-1';
const today=new Date().toISOString().slice(0,10);
const withRev=o=>({...base,reviewer26:'Revisor Fictício',reviewerOab26:'SP 123456',review23:today,...o});
let r=await call('/save',{item:id,data:base});
if(r.s!==200){console.log('Falha ao criar o rascunho base:',r.s,JSON.stringify(r.j));await br.close();process.exit(1)}
let rev=(await call('')).j.state[id].rev;
r=await call('/save',{item:id,data:withRev({status:'Rascunho',rev,reviewerAccount29:''})});ok('rascunho com revisor sem conta é permitido',r.s===200);rev=(await call('')).j.state[id].rev;
r=await call('/save',{item:id,data:withRev({status:'Publicado',rev,reviewerAccount29:''}),creditsConfirmed:true});ok('publicar com revisor sem conta é recusado',r.s>=400&&/revisor/i.test(r.j.error||''));
r=await call('/save',{item:id,data:withRev({status:'Publicado',rev,reviewerAccount29:'0'.repeat(32)}),creditsConfirmed:true});ok('publicar com conta inexistente é recusado (403)',r.s===403);
r=await call('/save',{item:id,data:withRev({status:'Publicado',rev,reviewerAccount29:owner.code})});ok('publicar com revisor exige confirmação dos créditos (403)',r.s===403);
r=await call('/save',{item:id,data:withRev({status:'Publicado',rev,reviewerAccount29:owner.code}),creditsConfirmed:true});ok('conta ativa + confirmação: publica',r.s===200);
const saved=(await call('')).j.state[id];
ok('aprovação da versão exata gravada no servidor',/^[a-f0-9]{64}$/.test(saved.approval29||'')&&saved.reviewerAccount29===owner.code);
if(LAW){ok('advogado com conta ativa aparece na lista de revisores',rv.j.items.some(u=>u.code===LAW));
 let cur=(await call('')).j.state[id];r=await call('/save',{item:id,data:{...cur,reviewerAccount29:LAW},creditsConfirmed:true});ok('advogado com conta ativa pode ser o revisor',r.s===200)}
if(PEND){ok('advogado convidado sem senha não aparece na lista',!rv.j.items.some(u=>u.code===PEND));
 let cur=(await call('')).j.state[id];r=await call('/save',{item:id,data:{...cur,reviewerAccount29:PEND},creditsConfirmed:true});ok('conta pendente (sem senha) não aprova (403)',r.s===403)}
if(SERV){ok('perfil de atendimento não aparece na lista',!rv.j.items.some(u=>u.code===SERV));
 let cur=(await call('')).j.state[id];r=await call('/save',{item:id,data:{...cur,reviewerAccount29:SERV},creditsConfirmed:true});ok('perfil de atendimento não aprova (403)',r.s===403)}
const pub=await (await br.newContext({ignoreHTTPSErrors:true})).newPage();
await pub.goto(BASE+'/noticias/'+slug);ok('página pública mostra o crédito de revisão da versão aprovada',/Revisão/.test(await pub.textContent('body'))&&/Revisor Fictício/.test(await pub.textContent('body')));
// remover o revisor despublicado e voltar a rascunho para limpar
if(process.env.KEEP){console.log('SLUG='+slug)}else{const fin=(await call('')).j.state[id];r=await call('/save',{item:id,data:{...fin,status:'Lixeira'}});ok('limpeza: envia o teste para a lixeira',r.s===200)}
console.log(R.join('\n'));console.log(R.filter(x=>x.startsWith('FALHOU')).length+' falha(s) de '+R.length);
await br.close();process.exit(R.some(x=>x.startsWith('FALHOU'))?1:0)})();
