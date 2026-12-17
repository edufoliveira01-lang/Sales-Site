const {chromium}=require('playwright');const c=require('crypto');
function totp(sec){const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let b='';for(const ch of sec)b+=A.indexOf(ch).toString(2).padStart(5,'0');const k=Buffer.from(b.match(/.{8}/g).map(x=>parseInt(x,2)));const m=Buffer.alloc(8);m.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));const h=c.createHmac('sha1',k).update(m).digest();const o=h[19]&15;return String(((h.readUInt32BE(o)&0x7fffffff)%1e6)).padStart(6,'0')}
// Ferramentas (V30.0). Usa regras FICTÍCIAS só para testar o mecanismo (não são regra jurídica); desliga tudo ao final.
//   BASE=... EMAIL=... PASSWORD=... TOTP_SECRET=... node tests/ferramentas30.test.js
const BASE=process.env.BASE,EMAIL=process.env.EMAIL,PASSWORD=process.env.PASSWORD,SECRET=process.env.TOTP_SECRET;
if(!BASE||!EMAIL||!PASSWORD||!SECRET){console.error('Defina BASE, EMAIL, PASSWORD e TOTP_SECRET.');process.exit(2)}
(async()=>{const br=await chromium.launch({args:['--ignore-certificate-errors','--proxy-server=direct://','--proxy-bypass-list=*']});
const R=[];const ok=(n,v)=>R.push((v?'OK     ':'FALHOU ')+n);
const ctx=await br.newContext({ignoreHTTPSErrors:true,viewport:{width:1280,height:1000}});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(BASE+'/login');await p.fill('[name=email]',EMAIL);await p.fill('[name=password]',PASSWORD);await p.fill('[name=otp]',totp(SECRET));await p.click('button');await p.waitForSelector('aside');
const call=(u,b)=>p.evaluate(async([u,b])=>{const r=await fetch('/api/admin'+u,b?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}:{});return {s:r.status,j:await r.json().catch(()=>({}))}},[u,b]);
let g=(await call('/tools')).j;const D=JSON.parse(JSON.stringify(g.defaults));
ok('padrão: as quatro ferramentas vêm do sistema, desligadas e sem data de revisão',['prazo','acidente','bpc','tempo'].every(k=>D[k].on===false&&D[k].reviewDate===''&&D[k].title!==''&&D[k].packVersion>=1)&&D.prazo.milestones.length>=1&&D.acidente.questions.length>=2&&D.bpc.minWage.value!=='');
ok('o painel recebe o pacote do sistema e informa que não há atualização pendente',g.pack&&g.pack.version>=1&&Object.keys(g.updates).length===0&&g.defaults.prazo.title===D.prazo.title);
const save=(t,rev)=>call('/tools-save',{tools:t,revision:rev??g.revision});
const clone=()=>JSON.parse(JSON.stringify(D));
let t=clone();t.prazo.on=true;ok('ligar sem preencher é recusado',(await save(t)).s===400);
const full=()=>{const x=clone();
 x.prazo={on:true,title:'Prazo (TESTE)',intro:'Introdução de teste.\nSegundo parágrafo.',disclaimer:'Aviso de teste.',reviewDate:today,sources:'Meu INSS | https://www.gov.br/meuinss',milestones:[{label:'Marco curto',amount:30,unit:'days',note:'Explicação do marco curto.'},{label:'Marco longo',amount:2,unit:'years',note:''}],resultNote:'Observação de teste.'};
 x.acidente={on:true,title:'Teste (TESTE)',intro:'Perguntas de teste.',disclaimer:'Aviso de teste.',reviewDate:today,sources:'',questions:[{text:'Primeira?',help:'Ajuda.',options:[{label:'Sim',effect:'ok'},{label:'Não',effect:'blocker'}]},{text:'Segunda?',help:'',options:[{label:'Sim',effect:'ok'},{label:'Não sei',effect:'missing'}]}],results:{good:{title:'Bom',text:'Texto bom.'},bad:{title:'Ruim',text:'Texto ruim.'},missing:{title:'Meio',text:'Texto meio.'}}};
 x.bpc={on:true,title:'Renda (TESTE)',intro:'Renda de teste.',disclaimer:'Aviso de teste.',reviewDate:today,sources:'',minWage:{value:'1000,00',since:'2026-01-01'},fractionNum:1,fractionDen:4,includeNote:'Nota do que entra.',results:{under:{title:'Abaixo',text:'Texto abaixo.'},over:{title:'Acima',text:'Texto acima.'}}};return x};
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo'}).format(new Date());
let x=full();x.prazo.reviewDate='';ok('ligar sem data de revisão é recusado',(await save(x)).s===400);
x=full();x.prazo.reviewDate='2999-01-01';ok('data de revisão futura é recusada',(await save(x)).s===400);
x=full();x.prazo.sources='Site | https://exemplo.com';ok('fonte fora de gov/jus/leg é recusada',(await save(x)).s===400);
x=full();x.prazo.milestones[0].amount=0;ok('prazo zero é recusado',(await save(x)).s===400);
x=full();x.prazo.milestones[0].unit='semanas';ok('unidade inválida é recusada',(await save(x)).s===400);
x=full();x.acidente.questions[0].options[0].effect='talvez';ok('efeito inválido é recusado',(await save(x)).s===400);
x=full();x.acidente.questions=[x.acidente.questions[0]];ok('menos de 2 perguntas não liga',(await save(x)).s===400);
x=full();x.acidente.results.bad.text='';ok('resultado sem texto não liga',(await save(x)).s===400);
x=full();x.bpc.minWage.value='abc';ok('salário mínimo inválido é recusado',(await save(x)).s===400);
x=full();x.bpc.fractionNum=5;x.bpc.fractionDen=4;ok('fração maior que 1 é recusada',(await save(x)).s===400);
x=full();x.bpc.minWage.value='';ok('BPC sem salário mínimo não liga',(await save(x)).s===400);
x=full();x.prazo.intro='<script>alert(1)</script>';ok('HTML no texto é recusado',(await save(x)).s===400);
const r=await save(full());ok('configuração completa de teste salva',r.s===200);
ok('revisão antiga é recusada (409)',(await save(full(),g.revision)).s===409);
const pub=await (await br.newContext({ignoreHTTPSErrors:true,viewport:{width:390,height:844}})).newPage();const reqs=[];pub.on('request',q=>reqs.push(q.method()+' '+q.url()));const perr=[];pub.on('pageerror',e=>perr.push(e.message));
await pub.goto(BASE+'/ferramentas');ok('/ferramentas lista as 3 ferramentas',(await pub.locator('a.story').count())===3);
const sm=await (await br.newContext({ignoreHTTPSErrors:true})).request.get(BASE+'/sitemap.xml');const smt=await sm.text();ok('sitemap inclui a lista e as 3 páginas',/\/ferramentas</.test(smt)&&/prazo-beneficio-negado</.test(smt)&&/teste-auxilio-acidente</.test(smt)&&/renda-per-capita-bpc</.test(smt));
// prazo
await pub.goto(BASE+'/ferramentas/prazo-beneficio-negado');await pub.waitForSelector('#t30root form');
ok('página mostra aviso, data da revisão e fonte oficial',/Aviso de teste/.test(await pub.content())&&/Regra revisada pelo escritório em/.test(await pub.content())&&/gov\.br\/meuinss/.test(await pub.content()));
const d10=new Date(Date.now()-10*864e5);const d10s=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo'}).format(d10);
await pub.fill('#t30root input[type=date]',d10s);await pub.click('#t30root button[type=submit]');await pub.waitForSelector('.t30-ms');
const ms=await pub.locator('.t30-m').allTextContents();
ok('marcos calculados: 30 dias a partir de 10 dias atrás faltam 20',ms.length===2&&/Faltam 20 dias/.test(ms[0])&&/Marco curto/.test(ms[0])&&/Explicação do marco curto/.test(ms[0]));
const href=await pub.getAttribute('.t30-cta','href');
ok('botão de WhatsApp não leva a data digitada',/^https:\/\/wa\.me\/55\d{10,11}\?text=/.test(href)&&!href.includes(encodeURIComponent(d10s))&&!decodeURIComponent(href).includes(d10s));
await pub.fill('#t30root input[type=date]','2000-01-01');await pub.click('#t30root button[type=submit]');ok('data muito antiga pede conversar com a equipe',/mais de 15 anos/.test(await pub.textContent('.t30-form .signal38[data-tone=bad]')));
await pub.evaluate(()=>{document.querySelector('#t30root input[type=date]').removeAttribute('max')});await pub.fill('#t30root input[type=date]','2999-01-01');await pub.click('#t30root button[type=submit]');ok('data futura é recusada',/não seja futura/.test(await pub.textContent('.t30-form .signal38[data-tone=bad]')));
// quiz
await pub.goto(BASE+'/ferramentas/teste-auxilio-acidente');await pub.waitForSelector('#t30root form');
await pub.click('#t30root button[type=submit]');ok('sem responder tudo: pede para responder',/Escolha uma resposta/.test(await pub.textContent('.t30-form .signal38[data-tone=bad]')));
const advance=()=>pub.click('#t30root button[type=submit]');
const review=()=>pub.click('.t30-out button:has-text("Rever respostas")');
await pub.check('input[name=q0][value="0"]');
ok('progresso de uma resposta',await pub.textContent('.progress38 span')==='50%');
await advance();await pub.check('input[name=q1][value="0"]');await advance();
ok('todas "favorece": resultado positivo',/Bom/.test(await pub.textContent('.t30-res h3'))&&await pub.isVisible('.t30-res [data-tone=good]'));
await review();ok('mantém a escolha anterior',await pub.isChecked('input[name=q0][value="0"]'));
await pub.check('input[name=q0][value="1"]');await advance();await advance();
ok('uma resposta que impede: resultado negativo',/Ruim/.test(await pub.textContent('.t30-res h3'))&&await pub.isVisible('.t30-res [data-tone=bad]'));
await review();await pub.check('input[name=q0][value="0"]');await advance();await pub.check('input[name=q1][value="1"]');await advance();
ok('faltam informações: resultado intermediário',/Meio/.test(await pub.textContent('.t30-res h3'))&&await pub.isVisible('.t30-res [data-tone=warn]'));
const qh=decodeURIComponent(await pub.getAttribute('.t30-cta','href'));ok('WhatsApp do teste leva só a categoria do resultado',/faltam informações/.test(qh)&&!/Não sei/.test(qh));
await pub.click('.t30-out button:has-text("Refazer teste")');
ok('refazer limpa o progresso',await pub.textContent('.progress38 span')==='0%'&&!await pub.isChecked('input[name=q0][value="0"]'));
// bpc
await pub.goto(BASE+'/ferramentas/renda-per-capita-bpc');await pub.waitForSelector('#t30root form');
ok('nota do que entra aparece antes de calcular',/Nota do que entra/.test(await pub.textContent('#t30root')));
await pub.fill('#t30root .t30-people input','200,00');await pub.click('#t30root button:has-text("Adicionar pessoa")');await pub.locator('#t30root .t30-people input').nth(1).fill('300,00');await pub.click('#t30root button[type=submit]');
ok('renda por pessoa 250,00 contra referência 250,00: abaixo (até a referência)',/R\$ 250,00/.test(await pub.textContent('.t30-calc'))&&/Abaixo/.test(await pub.textContent('.t30-res h3')));
await pub.locator('#t30root .t30-people input').nth(1).fill('400,00');await pub.click('#t30root button[type=submit]');ok('renda por pessoa 300,00: acima da referência',/Acima/.test(await pub.textContent('.t30-res h3')));
await pub.locator('#t30root .t30-people input').nth(1).fill('');await pub.click('#t30root button[type=submit]');ok('renda em branco pede preenchimento',/Informe a renda/.test(await pub.textContent('.t30-form .signal38[data-tone=bad]')));
ok('nada é enviado: nenhuma requisição POST nem para outro domínio durante o uso',!reqs.some(q=>q.startsWith('POST'))&&reqs.every(q=>q.includes(new URL(BASE).host)||q.startsWith('GET data:')));
ok('páginas sem erros de JavaScript e sem rolagem horizontal no celular',perr.length===0&&await pub.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
// painel
await p.evaluate(()=>document.querySelector('[data-nav=tools30]').click());await p.waitForSelector('#tl30 .n29card:not(.home30)');
ok('tela Ferramentas segue o padrão do sistema: 4 cartões com situação e botões, sem blocos que se abrem ao clicar',(await p.locator('#tl30 .n29card:not(.home30)').count())===4&&(await p.locator('#tl30 details,#tl30 summary').count())===0&&(await p.locator('#tl30 .badge27').count())>=4);
await p.setViewportSize({width:390,height:844});await p.waitForTimeout(300);ok('painel no celular: sem rolagem horizontal',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await p.setViewportSize({width:1280,height:1000});
// desligar uma ferramenta tira a página do ar
g=(await call('/tools')).j;const off=JSON.parse(JSON.stringify(g.tools));off.bpc.on=false;ok('desligar uma ferramenta',(await save(off,g.revision)).s===200);
const gone=await (await br.newContext({ignoreHTTPSErrors:true})).request.get(BASE+'/ferramentas/renda-per-capita-bpc');ok('ferramenta desligada responde 404',gone.status()===404);
// fluxo pelo painel: aprovar, tirar do ar, ajustar e atualização do pacote
g=(await call('/tools')).j;await save(D,g.revision);
p.on('dialog',d=>d.accept());
await p.evaluate(()=>document.querySelector('[data-nav=tools30]').click());await p.waitForSelector('#tl30 .n29card:not(.home30)');
const card=k=>p.locator('#tl30 .n29card:not(.home30)').nth(['prazo','acidente','bpc','tempo'].indexOf(k));
await card('prazo').locator('button:has-text("Aprovar e colocar no ar")').click();await p.waitForTimeout(800);
let sv=(await call('/tools')).j.tools.prazo;ok('"Aprovar e colocar no ar" liga a ferramenta com a data de hoje, sem digitar nada',sv.on===true&&sv.reviewDate===today);
ok('a página pública aparece com o conteúdo do sistema',(await (await br.newContext({ignoreHTTPSErrors:true})).request.get(BASE+'/ferramentas/prazo-beneficio-negado')).status()===200);
await card('prazo').locator('button:has-text("Tirar do ar")').click();await p.waitForTimeout(800);ok('"Tirar do ar" desliga',(await call('/tools')).j.tools.prazo.on===false);
await card('prazo').locator('button:has-text("Ajustar")').click();await p.waitForSelector('[data-p="prazo.milestones.0.label"]');
ok('"Ajustar" abre uma tela própria com tudo visível (sem blocos escondidos) e botão de voltar',(await p.locator('#tl30 details').count())===0&&(await p.locator('#tl30 button:has-text("Ferramentas")').count())===1&&(await p.locator('#tl30 .v29sec').count())>=2);
await p.fill('[data-p="prazo.milestones.0.label"]','Marco alterado no teste');await p.click('#tl30save');await p.waitForFunction(()=>/Salvo/.test(document.querySelector('#tl30out').textContent));
ok('alteração manual é salva',(await call('/tools')).j.tools.prazo.milestones[0].label==='Marco alterado no teste');
await p.click('button:has-text("Voltar às regras do sistema")');await p.waitForTimeout(300);ok('"Voltar às regras do sistema" restaura o texto original na tela',(await p.inputValue('[data-p="prazo.milestones.0.label"]'))===D.prazo.milestones[0].label);
// atualização do pacote: uma ferramenta salva com versão antiga
g=(await call('/tools')).j;const old=JSON.parse(JSON.stringify(g.tools));old.bpc.packVersion=0;old.bpc.title='BPC com regra antiga (teste)';await save(old,g.revision);
await p.evaluate(()=>document.querySelector('[data-nav=tools30]').click());await p.waitForSelector('#tl30 .n29card:not(.home30)');
ok('versão antiga do pacote mostra "Atualização disponível" e as novidades',/Atualização disponível/.test(await card('bpc').textContent())&&/Novidades da versão/.test(await card('bpc').textContent()));
await card('bpc').locator('button:has-text("Atualizar sem ligar")').click();await p.waitForTimeout(800);
sv=(await call('/tools')).j;ok('atualizar traz o conteúdo novo do sistema, na versão atual e fora do ar',sv.tools.bpc.packVersion===sv.pack.version&&sv.tools.bpc.title===D.bpc.title&&sv.tools.bpc.on===false&&Object.keys(sv.updates).length===0);
// limpeza: tudo desligado e vazio
g=(await call('/tools')).j;await save(D,g.revision);g=(await call('/tools')).j;
// bloco da Home: texto editável
ok('/tools-home recusa HTML no título',(await call('/tools-home',{title:'<b>x</b>',text:''})).s===400);
ok('/tools-home recusa texto longo',(await call('/tools-home',{title:'ok',text:'a'.repeat(161)})).s===400);
g=(await call('/tools')).j;const D2=JSON.parse(JSON.stringify(g.defaults));for(const k of Object.keys(D2)){D2[k].on=true;D2[k].reviewDate=today}await save(D2,g.revision);
ok('/tools-home grava título e texto',(await call('/tools-home',{title:'Calculadoras (TESTE)',text:'Texto simples de teste.'})).s===200&&(await call('/tools')).j.home.title==='Calculadoras (TESTE)');
const hm=await (await br.newContext({ignoreHTTPSErrors:true})).newPage();await hm.goto(BASE+'/');
ok('Home mostra o título e o texto editados, em faixa simples',/Calculadoras \(TESTE\)/.test(await hm.textContent('#ferramentas h2'))&&/Texto simples de teste/.test(await hm.textContent('#ferramentas p'))&&(await hm.locator('#ferramentas .toolChip30').count())===4);
ok('/tools-home vazio volta ao padrão',(await call('/tools-home',{title:'',text:''})).s===200);await hm.reload();ok('Home volta ao título padrão',/Ferramentas gratuitas/.test(await hm.textContent('#ferramentas h2')));
g=(await call('/tools')).j;await save(g.defaults,g.revision);g=(await call('/tools')).j;
ok('limpeza: tudo desligado',['prazo','acidente','bpc','tempo'].every(k=>g.tools[k].on===false));
const off2=await (await br.newContext({ignoreHTTPSErrors:true})).request.get(BASE+'/ferramentas');ok('sem ferramentas no ar, /ferramentas responde 404',off2.status()===404);
ok('sem erros de JavaScript no painel',errs.length===0);
console.log(R.join('\n'));console.log(R.filter(x=>x.startsWith('FALHOU')).length+' falha(s) de '+R.length);
await br.close();process.exit(R.some(x=>x.startsWith('FALHOU'))?1:0)})();
