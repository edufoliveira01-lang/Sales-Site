const {chromium}=require('playwright');const c=require('crypto');
function totp(sec){const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let b='';for(const ch of sec)b+=A.indexOf(ch).toString(2).padStart(5,'0');const k=Buffer.from(b.match(/.{8}/g).map(x=>parseInt(x,2)));const m=Buffer.alloc(8);m.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));const h=c.createHmac('sha1',k).update(m).digest();const o=h[19]&15;return String(((h.readUInt32BE(o)&0x7fffffff)%1e6)).padStart(6,'0')}
// Tela "Central de segurança" do painel: edição, validação, prévia, salvar, restaurar e efeito no site.
// Uso (somente em ambiente de teste, conta fictícia, com a migração 29.4 aplicada; restaura o padrão ao final):
//   BASE=https://teste.exemplo.test EMAIL=... PASSWORD=... TOTP_SECRET=... node tests/verificador29.test.js
const BASE=process.env.BASE,EMAIL=process.env.EMAIL,PASSWORD=process.env.PASSWORD,SECRET=process.env.TOTP_SECRET;
if(!BASE||!EMAIL||!PASSWORD||!SECRET){console.error('Defina BASE, EMAIL, PASSWORD e TOTP_SECRET.');process.exit(2)}
(async()=>{const br=await chromium.launch({args:['--ignore-certificate-errors','--proxy-server=direct://','--proxy-bypass-list=*']});
const R=[];const ok=(n,v)=>R.push((v?'OK     ':'FALHOU ')+n);
const ctx=await br.newContext({ignoreHTTPSErrors:true,viewport:{width:1280,height:1000}});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(BASE+'/login');await p.fill('[name=email]',EMAIL);await p.fill('[name=password]',PASSWORD);await p.fill('[name=otp]',totp(SECRET));await p.click('button');await p.waitForSelector('aside');
const open=async()=>{await p.evaluate(()=>document.querySelector('[data-nav=verifier29]').click());await p.waitForSelector('#v29adm .v29wrap',{timeout:8000});await p.waitForSelector('#v29cardp .v29-box')};
await open();
ok('menu "Central de segurança" abre a tela',true);
const ready=await p.evaluate(()=>!document.querySelector('#v29save').disabled);
if(!ready){ok('sem migração: aviso e botão Salvar desativado',await p.locator('#v29adm .metricNotice').count()===1);console.log(R.join('\n'));await br.close();process.exit(R.some(x=>x.startsWith('FALHOU'))?1:0)}
const api=(u,b)=>p.evaluate(async([u,b])=>{const r=await fetch('/api/admin'+u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});return {s:r.status,j:await r.json().catch(()=>({}))}},[u,b]);
await api('/verifier-save',{reset:true,revision:0});await open();
// prévia e simulação
const st=()=>p.getAttribute('#v29cardp','data-state');
await p.click('[data-sim=official]');ok('prévia: oficial vira verde',(await st())==='official'&&await p.getAttribute('#v29artp','data-tone')==='ok');
await p.click('[data-sim=lookalike]');ok('prévia: parecido vira vermelho',(await st())==='lookalike'&&await p.getAttribute('#v29artp','data-tone')==='alert');
await p.click('[data-sim=unknown]');ok('prévia: desconhecido vira vermelho',(await st())==='unknown');
await p.click('[data-sim=idle]');ok('prévia: início neutro',(await st())==='idle');
// edição ao vivo
await p.fill('[data-p="states.official.pill.text"]','Número confirmado pelo escritório');await p.click('[data-sim=official]');await p.waitForTimeout(300);
ok('editar o selo atualiza a prévia',/Número confirmado pelo escritório/.test(await p.textContent('#v29cardp .v29-pill')));
await p.selectOption('[data-p="states.official.tone"]','alert');await p.waitForTimeout(300);
ok('trocar a cor do resultado atualiza a prévia',await p.getAttribute('#v29artp','data-tone')==='alert');
await p.selectOption('[data-p="states.official.tone"]','ok');
await p.selectOption('[data-p="states.official.shield"]','shield-question');await p.waitForTimeout(300);
ok('trocar o ícone do escudo atualiza o preview do ícone',(await p.locator('select[data-p="states.official.shield"]').evaluate(e=>e.closest('span').querySelector('svg path').getAttribute('d')))===await p.evaluate(()=>Verify29.ICONS['shield-question']));
await p.selectOption('[data-p="states.official.shield"]','shield-check');
// passos: adicionar, mover, remover
const nSteps=()=>p.locator('details:has([data-p="states.lookalike.title"]) .v29step').count();
ok('lookalike começa com 3 passos',await nSteps()===3);
await p.evaluate(()=>document.querySelectorAll('details')[1].open=true);
await p.click('[data-stp="add:lookalike:0"]');ok('adicionar passo (4)',await nSteps()===4);
await p.fill('[data-p="states.lookalike.steps.3.text"]','Avise um familiar');
await p.click('[data-stp="up:lookalike:3"]');ok('subir passo muda a ordem',await p.inputValue('[data-p="states.lookalike.steps.2.text"]')==='Avise um familiar');
await p.click('[data-stp="rm:lookalike:2"]');ok('remover passo (3)',await nSteps()===3);
await p.click('[data-stp="add:lookalike:0"]');await p.click('[data-stp="add:lookalike:0"]');ok('limite de 5 passos some o botão Adicionar',await p.locator('[data-stp="add:lookalike:0"]').count()===0);
await p.click('[data-stp="rm:lookalike:4"]');await p.click('[data-stp="rm:lookalike:3"]');
// botão com link
await p.evaluate(()=>document.querySelectorAll('details')[1].open=true);
await p.selectOption('[data-p="states.lookalike.secondary.action"]','link');await p.waitForSelector('[data-p="states.lookalike.secondary.value"]');
await p.fill('[data-p="states.lookalike.secondary.value"]','javascript:alert(1)');
let out=await p.evaluate(()=>0);await p.click('#v29save');await p.waitForFunction(()=>/Informe uma página/.test(document.querySelector('#v29out').textContent));ok('link inválido (javascript:) é recusado com mensagem clara',true);
await p.fill('[data-p="states.lookalike.secondary.value"]','/contato');
// campo inválido
await p.evaluate(()=>document.querySelectorAll('details').forEach(d=>d.open=true));
await p.fill('[data-p="states.unknown.body"]','Texto com {segredo}');await p.click('#v29save');await p.waitForFunction(()=>/Use apenas os campos/.test(document.querySelector('#v29out').textContent));ok('campo {segredo} desconhecido é recusado',true);
await p.fill('[data-p="states.unknown.body"]','Pare a conversa. Não reconhecemos este número como canal do escritório.');
// salvar e conferir no site
await p.click('#v29save');await p.waitForFunction(()=>/Salvo/.test(document.querySelector('#v29out').textContent));ok('salvar confirma',true);
const pub=await (await br.newContext({ignoreHTTPSErrors:true,viewport:{width:1280,height:900}})).newPage();
const typeNumber=async n=>{await pub.goto(BASE+'/');await pub.locator('#seguranca').scrollIntoViewIfNeeded();await pub.waitForSelector('.v29-box');await pub.locator('.v29-field input').click();await pub.keyboard.type(n)};
const fixed=await p.evaluate(async()=>(await (await fetch('/api/admin/verifier')).json()).official.fixed);const digits=fixed.replace(/\D/g,'').replace(/^55/,'');
await typeNumber(digits);await pub.waitForTimeout(400);
ok('site mostra o selo editado',/Número confirmado pelo escritório/.test(await pub.textContent('.v29-pill')));
await typeNumber('21 25551111');await pub.waitForTimeout(400);
ok('site mostra o texto editado do desconhecido',/Pare a conversa\. Não reconhecemos/.test(await pub.evaluate(()=>[...document.querySelectorAll('.v29-body')].map(e=>e.textContent).join(' '))));
await typeNumber(digits.slice(0,-1)+((+digits.slice(-1)+3)%10));await pub.waitForTimeout(400);
ok('site mostra o botão secundário (parecido) com link /contato',await pub.locator('.v29-secondary').evaluate(e=>e.tagName==='A'&&e.getAttribute('href')==='/contato').catch(()=>false));
// conflito de revisão
const conf=await api('/verifier-save',{config:(await p.evaluate(async()=>(await (await fetch('/api/admin/verifier')).json()).config)),revision:0});ok('revisão antiga é recusada (409)',conf.s===409);
// permissões: sem sessão
const anon=await (await br.newContext({ignoreHTTPSErrors:true})).request.get(BASE+'/api/admin/verifier');ok('sem login não lê a configuração (401/403)',[401,403].includes(anon.status()));
// restaurar padrão
await open();p.once('dialog',d=>d.accept());await p.click('#v29reset');await p.waitForSelector('#v29adm .v29wrap');await p.waitForTimeout(400);
ok('restaurar o padrão volta o selo original',(await p.inputValue('[data-p="states.official.pill.text"]'))==='Contato oficial verificado');
ok('restaurar desativa o botão Restaurar',await p.locator('#v29reset').isDisabled());
// celular
await p.setViewportSize({width:390,height:844});await open();
ok('celular: sem rolagem horizontal na tela',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
ok('sem erros de JavaScript',errs.length===0);
console.log(R.join('\n'));console.log(R.filter(x=>x.startsWith('FALHOU')).length+' falha(s) de '+R.length);
await br.close();process.exit(R.some(x=>x.startsWith('FALHOU'))?1:0)})();
