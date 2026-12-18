const {chromium}=require('playwright');const c=require('crypto');const {execSync}=require('child_process');
function totp(sec,off=0){const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let b='';for(const ch of sec)b+=A.indexOf(ch).toString(2).padStart(5,'0');const k=Buffer.from(b.match(/.{8}/g).map(x=>parseInt(x,2)));const m=Buffer.alloc(8);m.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)+off));const h=c.createHmac('sha1',k).update(m).digest();const o=h[19]&15;return String(((h.readUInt32BE(o)&0x7fffffff)%1e6)).padStart(6,'0')}
// V30.8: login em 2 passos, sessões que não caem à toa e Minha conta dentro do painel. Usa conta FICTÍCIA (tests/preparar-conta-teste.php).
//   BASE=... CONTA_EMAIL=... CONTA_PASSWORD=... CONTA_SECRET=... [TEST_DB=nome_do_banco_local] node tests/conta30.test.js   (cerca de 3 minutos)
const BASE=process.env.BASE,EM=process.env.CONTA_EMAIL,PW=process.env.CONTA_PASSWORD,SEC=process.env.CONTA_SECRET,DB=process.env.TEST_DB;
if(!BASE||!EM||!PW||!SEC){console.error('Defina BASE, CONTA_EMAIL, CONTA_PASSWORD e CONTA_SECRET.');process.exit(2)}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const br=await chromium.launch({args:['--ignore-certificate-errors','--proxy-server=direct://','--proxy-bypass-list=*']});
const R=[];const ok=(n,v)=>R.push((v?'OK     ':'FALHOU ')+n);
const ctx=async(w=1280,h=900)=>br.newContext({ignoreHTTPSErrors:true,viewport:{width:w,height:h}});
const step1=async(p,email,pass,keep)=>{await p.goto(BASE+'/login');await p.fill('[name=email]',email);await p.fill('[name=password]',pass);if(keep)await p.check('[name=keep]');await p.click('button.go');await p.waitForSelector('[name=otp],.err')};
const login=async(p,pass,secret,keep)=>{await step1(p,EM,pass,keep);if(await p.locator('[name=otp]').count()){await p.fill('[name=otp]',totp(secret));await p.waitForSelector('aside,.err',{timeout:15000}).catch(()=>{})}};
const sess=async x=>(await x.cookies()).find(k=>k.name==='sales22');
const errs=[];
// ---- passo 1
const c1=await ctx();const p=await c1.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.goto(BASE+'/login');
ok('passo 1 pede só e-mail e senha (o código vem depois)',await p.locator('[name=email]').count()===1&&await p.locator('[name=password]').count()===1&&await p.locator('[name=otp]').count()===0&&/Passo 1 de 2/.test(await p.textContent('body')));
ok('opção "manter conectado neste aparelho" disponível',await p.locator('[name=keep]').count()===1);
await p.click('button.show');ok('botão mostrar senha alterna o campo',await p.getAttribute('[name=password]','type')==='text');
await step1(p,EM,'senha-errada-000');const m1=await p.textContent('.err');
await step1(p,'naoexiste@exemplo.test','senha-errada-000');const m2=await p.textContent('.err');
ok('senha errada e e-mail inexistente recebem a mesma mensagem',/não conferem/.test(m1)&&m1===m2);
// ---- passo 2
await step1(p,EM,PW);
ok('senha certa leva ao passo 2: só o código, com e-mail mascarado',/Passo 2 de 2/.test(await p.textContent('body'))&&await p.locator('[name=password]').count()===0&&!(await p.textContent('body')).includes(EM));
await p.fill('[name=otp]','000000');await p.waitForSelector('.err');ok('código errado mostra aviso e continua no passo 2',/incorreto/.test(await p.textContent('.err'))&&await p.locator('[name=otp]').count()===1);
await p.fill('[name=otp]',totp(SEC));await p.waitForSelector('aside',{timeout:15000});ok('código certo entra no painel (envio automático ao completar 6 números)',/\/admin/.test(p.url()));
let k1=await sess(c1);const now=Date.now()/1000;
ok('cookie de acesso persiste ao fechar o navegador: vale até 12 horas',k1&&k1.expires>now+11*3600&&k1.expires<now+13*3600);
await p.goto(BASE+'/login');ok('abrir /login já conectado volta ao painel',/\/admin/.test(p.url()));
// ---- foto do perfil e Minha conta
await p.waitForSelector('#me30');
ok('foto do perfil mostra as iniciais do e-mail',/^[A-Z]{1,2}$/.test((await p.textContent('#me30')).trim()));
await p.click('#me30');await p.waitForSelector('#ac30 .n29card');
ok('tocar na foto do perfil abre Minha conta (também para perfis restritos)',/Minha conta/.test(await p.textContent('main h1'))&&/Verificação em duas etapas/.test(await p.textContent('#ac30'))&&/Aparelhos conectados/.test(await p.textContent('#ac30')));
ok('Minha conta sem blocos que se abrem ao clicar',await p.locator('main details,main summary').count()===0);
// ---- segundo aparelho, mantido conectado
await wait(31000);
const c2=await ctx(390,844);const q=await c2.newPage();q.on('pageerror',e=>errs.push(e.message));
await login(q,PW,SEC,true);ok('segundo aparelho entra com "manter conectado"',await q.locator('aside').count()>0||/\/admin/.test(q.url()));
const k2=await sess(c2);ok('com "manter conectado", o cookie vale cerca de 30 dias',k2&&k2.expires>Date.now()/1000+29*86400);
ok('no celular, a foto do perfil aparece no topo',await q.locator('#me30m').isVisible());
await p.click('[data-nav=account30]').catch(()=>p.evaluate(()=>go('account30')));await p.waitForSelector('.ac30-dev');
ok('lista mostra os 2 aparelhos e marca este',await p.locator('.ac30-dev').count()===2&&await p.locator('.ac30-dev .badge27').count()===1);
p.once('dialog',d=>d.accept());await p.click('[data-end=others]');await p.waitForFunction(()=>document.querySelectorAll('.ac30-dev').length===1);
ok('desconectar os outros aparelhos funciona',true);
await q.evaluate(()=>api('/ping').catch(()=>{}));await q.waitForSelector('#ended30[open]',{timeout:8000}).catch(()=>{});
ok('no aparelho desconectado aparece o aviso "Sua sessão terminou" sem perder a tela',await q.locator('#ended30[open]').count()===1&&await q.locator('main').count()===1);
await q.close();await c2.close();
// ---- expiração por falta de uso (só com banco local)
if(DB){
 const c3=await ctx();const s3=await c3.newPage();await wait(31000);await login(s3,PW,SEC);
 const ref=execSync(`mysql -N ${DB} -e "select id from sa_sessions where account=(select code from sa_users where email='${EM}') order by started desc limit 1"`).toString().trim();
 execSync(`mysql ${DB} -e "update sa_sessions set seen=unix_timestamp()-7300 where id='${ref}'"`);
 const st=await s3.evaluate(()=>fetch('/api/admin/ping').then(r=>r.status));ok('sem uso por mais de 2 horas, a sessão normal termina (401)',st===401);
 await c3.close();
}
// ---- trocar a senha
await p.click('[data-ac=pass]');await p.waitForSelector('#acf30');
await p.fill('#acf30 [name=password]',PW);await p.fill('#acf30 [name=newPassword]','NovaSenhaConta#2026');await p.fill('#acf30 [name=repeat]','Outra#2026xxxx');await p.fill('#acf30 [name=otp]','123456');await p.click('#acf30 button.primary');
ok('senhas novas diferentes são recusadas antes de enviar',/não são iguais/.test(await p.textContent('.ac30-err')));
await p.fill('#acf30 [name=repeat]','NovaSenhaConta#2026');await p.fill('#acf30 [name=password]','errada-errada-1');await p.click('#acf30 button.primary');await p.waitForFunction(()=>/não confere/.test(document.querySelector('.ac30-err').textContent));
ok('senha atual errada é recusada',true);
await wait(31000);
const NP='NovaSenhaConta#2026';
await p.fill('#acf30 [name=password]',PW);await p.fill('#acf30 [name=otp]',totp(SEC));await p.click('#acf30 button.primary');await p.waitForSelector('#ac30 .n29card');
ok('senha trocada com senha atual + código',/Senha trocada/.test(await p.textContent('output')));
// ---- trocar o celular
await wait(31000);
await p.click('[data-ac=totp]');await p.waitForSelector('#acf30');await p.fill('#acf30 [name=password]',NP);await p.fill('#acf30 [name=otp]',totp(SEC));await p.click('#acf30 button.primary');
await p.waitForSelector('.ac30-qr svg',{timeout:10000});const NS=(await p.textContent('.ac30-key')).replace(/\s+/g,'');
ok('trocar celular mostra QR code e a chave em grupos',/^[A-Z2-7]{32}$/.test(NS)&&NS!==SEC);
await p.fill('#acf30 [name=otp]','000000');await p.click('#acf30 button.primary');await p.waitForSelector('.ac30-err:not([hidden])');ok('código do celular novo errado é recusado (o antigo continua valendo)',/incorreto/i.test(await p.textContent('.ac30-err')));
await p.fill('#acf30 [name=otp]',totp(NS));await p.click('#acf30 button.primary');await p.waitForSelector('#ac30 .n29card');ok('troca confirmada com o código do celular novo',/celular novo/.test(await p.textContent('output')));
// ---- sair e entrar com as credenciais novas
await p.click('[data-ac=out]');await p.waitForURL(/\/login/);
await wait(31000);
const c4=await ctx();const o=await c4.newPage();await login(o,NP,SEC);ok('o código do celular antigo deixa de funcionar',await o.locator('aside').count()===0);await c4.close();
await wait(31000);
const c5=await ctx();const n=await c5.newPage();await login(n,NP,NS);ok('nova senha + celular novo entram',await n.locator('aside').count()>0);
ok('sem erros de JavaScript',errs.length===0);
console.log(R.join('\n'));console.log(R.filter(x=>x.startsWith('FALHOU')).length+' falha(s) de '+R.length);
await br.close();process.exit(R.some(x=>x.startsWith('FALHOU'))?1:0)})();
