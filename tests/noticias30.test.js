const {chromium}=require('playwright');const c=require('crypto');
function totp(sec){const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let b='';for(const ch of sec)b+=A.indexOf(ch).toString(2).padStart(5,'0');const k=Buffer.from(b.match(/.{8}/g).map(x=>parseInt(x,2)));const m=Buffer.alloc(8);m.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));const h=c.createHmac('sha1',k).update(m).digest();const o=h[19]&15;return String(((h.readUInt32BE(o)&0x7fffffff)%1e6)).padStart(6,'0')}
// V30.5: artigo leva à área e à ferramenta; ritmo semanal e roteiro no calendário; trava do roteiro. Ambiente de teste.
//   BASE=... EMAIL=... PASSWORD=... TOTP_SECRET=... node tests/noticias30.test.js
const BASE=process.env.BASE,EMAIL=process.env.EMAIL,PASSWORD=process.env.PASSWORD,SECRET=process.env.TOTP_SECRET;
if(!BASE||!EMAIL||!PASSWORD||!SECRET){console.error('Defina BASE, EMAIL, PASSWORD e TOTP_SECRET.');process.exit(2)}
(async()=>{const br=await chromium.launch({args:['--ignore-certificate-errors','--proxy-server=direct://','--proxy-bypass-list=*']});
const R=[];const ok=(n,v)=>R.push((v?'OK     ':'FALHOU ')+n);const errs=[];
const p=await (await br.newContext({ignoreHTTPSErrors:true,viewport:{width:1280,height:900}})).newPage();p.on('pageerror',e=>errs.push(e.message));
await p.goto(BASE+'/login');await p.fill('[name=email]',EMAIL);await p.fill('[name=password]',PASSWORD);await p.click('button.go');await p.waitForSelector('[name=otp]');await p.fill('[name=otp]',totp(SECRET));await p.waitForSelector('aside');
const call=(u,b)=>p.evaluate(async([u,b])=>{const r=await fetch('/api/admin'+u,b?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}:{});return {s:r.status,j:await r.json().catch(()=>({}))}},[u,b]);
// ferramentas no ar para o teste (volta ao padrão no fim)
let g=(await call('/tools')).j;const T=JSON.parse(JSON.stringify(g.defaults));const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo'}).format(new Date());
for(const k of Object.keys(T)){T[k].on=true;T[k].reviewDate=today}await call('/tools-save',{tools:T,revision:g.revision});
const stamp=Date.now().toString(36),ids=[];
const mk=(cat,body,status='Publicado')=>{const slug='teste-v305-'+cat.normalize('NFD').replace(/[^a-z]/gi,'').toLowerCase().slice(0,12)+'-'+stamp;ids.push('post-'+slug);return {id:'post-'+slug,data:{title:'Teste V30.5 '+cat,summary:'Resumo de teste.',category:cat,slug,date:new Date(Date.now()-60000).toISOString().replace(/\.\d+Z$/,'Z'),body,status,art:'arcos',footer:'no',rev:0,author26:'',authorOab26:'',reviewer26:'',reviewerOab26:'',review23:'',source23:'',tags24:'',seoTitle:'',seoDescription:''}}};
try{
 const a=mk('Benefício negado ou suspenso','## Parte\n\nTexto de teste.');ok('artigo de teste salvo',(await call('/save',{item:a.id,data:a.data})).s===200);
 const pub=await (await br.newContext({ignoreHTTPSErrors:true,viewport:{width:390,height:844}})).newPage();
 await pub.goto(BASE+'/noticias/'+a.data.slug);
 ok('fim do artigo mostra "Próximo passo" com a ferramenta e a área da mesma categoria',await pub.locator('.next30').count()===1&&await pub.locator('.next30 a[href="/ferramentas/prazo-beneficio-negado"]').count()===1&&await pub.locator('.next30 a[href="/atuacao/beneficio-negado-ou-suspenso"]').count()===1);
 ok('celular: próximo passo sem rolagem horizontal',await pub.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 const b=mk('Segurança','Texto de teste.');await call('/save',{item:b.id,data:b.data});await pub.goto(BASE+'/noticias/'+b.data.slug);
 ok('categoria sem área (Segurança) não mostra o bloco',await pub.locator('.next30').count()===0);
 const c2=mk('Pensão por morte','Texto de teste.');await call('/save',{item:c2.id,data:c2.data});await pub.goto(BASE+'/noticias/'+c2.data.slug);
 ok('área sem ferramenta mostra só a área',await pub.locator('.next30 .next30-area').count()===1&&await pub.locator('.next30 .next30-tool').count()===0);
 // trava do roteiro
 const d=mk('Aposentadorias','[Escreva aqui: teste]\n\n## O que diz a regra\nTexto.');
 const r1=await call('/save',{item:d.id,data:d.data});ok('publicar com trecho do roteiro é recusado com mensagem clara',r1.s===400&&/colchetes do roteiro/.test(r1.j.error||''));
 const r2=await call('/save',{item:d.id,data:{...d.data,status:'Agendado',date:new Date(Date.now()+86400000).toISOString().replace(/\.\d+Z$/,'Z')}});ok('agendar com trecho do roteiro também é recusado',r2.s===400);
 const r3=await call('/save',{item:d.id,data:{...d.data,status:'Rascunho'}});ok('rascunho com roteiro é aceito',r3.s===200);
 // painel: calendário
 await p.evaluate(()=>document.querySelector('[data-nav=posts]').click());await p.waitForSelector('#pub27');
 await p.click('[data-act=planner26]');await p.waitForSelector('.week30');
 ok('calendário mostra o ritmo semanal: 8 semanas, a atual marcada e a meta de 1 por semana',await p.locator('.wk30').count()===8&&await p.locator('.wk30[aria-current]').count()===1&&/1 artigo útil por semana/.test(await p.textContent('.week30')));
 ok('esta semana aparece coberta pelos artigos publicados agora',/artigo/.test(await p.textContent('.wk30[aria-current] b')));
 // vai até uma semana com pauta e cria rascunho a partir dela
 await p.evaluate(()=>{pub27.month='2027-01';pub27.day='';planner26()});await p.waitForSelector('#planner26');
 const idea2=p.locator('button[data-idea]').filter({hasText:'negativa do INSS'});
 ok('pauta nova ligada à ferramenta de prazos aparece em janeiro de 2027',await idea2.count()===1);
 await idea2.click();await p.waitForTimeout(600);
 const body=await p.evaluate(()=>current&&current.body||'');
 ok('rascunho criado da pauta já vem com o roteiro (pauta + seções)',/\[Pauta: /.test(body)&&/## O que diz a regra/.test(body)&&/## Quando procurar o escritório/.test(body));
 ok('sem blocos que se abrem ao clicar no calendário',await p.locator('main details,main summary').count()===0);
 ok('sem erros de JavaScript',errs.length===0);
}finally{
 for(const id of ids){const st=(await call('')).j.state[id];if(st)await call('/save',{item:id,data:{...st,status:'Lixeira'}})}
 g=(await call('/tools')).j;await call('/tools-save',{tools:g.defaults,revision:g.revision});
}
console.log(R.join('\n'));console.log(R.filter(x=>x.startsWith('FALHOU')).length+' falha(s) de '+R.length);
await br.close();process.exit(R.some(x=>x.startsWith('FALHOU'))?1:0)})();
