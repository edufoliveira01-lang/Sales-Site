const {chromium}=require('playwright');const c=require('crypto');
function totp(sec,off=0){const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let b='';for(const ch of sec)b+=A.indexOf(ch).toString(2).padStart(5,'0');const k=Buffer.from(b.match(/.{8}/g).map(x=>parseInt(x,2)));const m=Buffer.alloc(8);m.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)+off));const h=c.createHmac('sha1',k).update(m).digest();const o=h[19]&15;return String(((h.readUInt32BE(o)&0x7fffffff)%1e6)).padStart(6,'0')}
// Conta de emergência: códigos de reserva e recuperação assistida (V30.2). Usa conta FICTÍCIA criada por tests/preparar-conta-teste.php.
//   BASE=... RESERVA_EMAIL=... RESERVA_PASSWORD=... RESERVA_SECRET=... node tests/contas30.test.js   (leva cerca de 3 minutos por causa dos códigos de 30 s)
const BASE=process.env.BASE,EM=process.env.RESERVA_EMAIL,PW=process.env.RESERVA_PASSWORD,SEC=process.env.RESERVA_SECRET;
if(!BASE||!EM||!PW||!SEC){console.error('Defina BASE, RESERVA_EMAIL, RESERVA_PASSWORD e RESERVA_SECRET.');process.exit(2)}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const br=await chromium.launch({args:['--ignore-certificate-errors','--proxy-server=direct://','--proxy-bypass-list=*']});
const R=[];const ok=(n,v)=>R.push((v?'OK     ':'FALHOU ')+n);
const fresh=async()=>(await br.newContext({ignoreHTTPSErrors:true,viewport:{width:1280,height:900}})).newPage();
const login=async(p,pass,secret)=>{await p.goto(BASE+'/login');await p.fill('[name=email]',EM);await p.fill('[name=password]',pass);await p.click('button.go');await p.waitForSelector('[name=otp],.err');if(await p.locator('[name=otp]').count()){await p.fill('[name=otp]',totp(secret));await p.waitForSelector('aside,.err',{timeout:15000}).catch(()=>{})}};
const gen=async(p,pass)=>{await p.click('[data-ac=codes]');await p.fill('#acf30 [name=password]',pass);await p.click('#acf30 button.primary');await p.waitForSelector('.ac30-codes code,.ac30-err:not([hidden])');};
const keyOf=async p=>(await p.textContent('code.key')).replace(/\s+/g,'');
let p=await fresh();await login(p,PW,SEC);await p.waitForSelector('aside',{timeout:15000});
ok('conta de emergência entra com senha e segundo fator',true);
await p.waitForFunction(()=>/emergência/i.test(document.querySelector('#roleName').textContent),null,{timeout:8000}).catch(()=>{});ok('papel exibido é Administrador de emergência',/emergência/i.test(await p.textContent('#roleName')));
await p.goto(BASE+'/conta');await p.waitForSelector('#ac30 .n29card');
ok('/conta leva para Minha conta dentro do painel, com códigos de reserva e o aparelho atual',/Códigos de reserva/.test(await p.textContent('main'))&&/Este aparelho/.test(await p.textContent('main')));
await gen(p,'senha-errada-123');ok('gerar códigos com senha errada é recusado',/senha atual não confere/.test(await p.textContent('.ac30-err')));
await p.fill('#acf30 [name=password]',PW);await p.click('#acf30 button.primary');await p.waitForSelector('.ac30-codes code');
let codes=await p.locator('.ac30-codes code').allTextContents();ok('gera 8 códigos de uso único, mostrados uma só vez',codes.length===8&&codes.every(x=>/^[0-9a-f]{6}(-[0-9a-f]{6}){3}$/.test(x)));
const first=codes;await p.click('[data-ac=back]');await p.waitForSelector('#ac30 .n29card');ok('depois de sair da tela, os códigos não aparecem de novo (só a contagem)',(await p.locator('.ac30-codes').count())===0&&/8 disponíveis/.test(await p.textContent('#ac30')));
await gen(p,PW);codes=await p.locator('.ac30-codes code').allTextContents();
ok('nova lista invalida a anterior (códigos diferentes)',codes.length===8&&!codes.some(x=>first.includes(x)));
await p.close();
// recuperação 1: perdi a SENHA (tenho o autenticador)
const bad=await fresh();await bad.goto(BASE+'/recuperar');await bad.fill('[name=email]',EM);await bad.selectOption('[name=mode]','password');await bad.fill('[name=backup]','000000-000000-000000-000000');await bad.fill('[name=factor]',totp(SEC,1));await bad.click('button');
const m1=await bad.textContent('main,body');
const bad2=await fresh();await bad2.goto(BASE+'/recuperar');await bad2.fill('[name=email]','naoexiste@exemplo.test');await bad2.selectOption('[name=mode]','password');await bad2.fill('[name=backup]',codes[0]);await bad2.fill('[name=factor]','123456');await bad2.click('button');
ok('código inválido e e-mail inexistente recebem a mesma mensagem (sem revelar contas)',/Confira os dados, use um código de reserva válido/.test(m1)&&/Confira os dados, use um código de reserva válido/.test(await bad2.textContent('body')));
await bad.close();await bad2.close();
await wait(31000);
const NEWPW='NovaSenhaReserva#2026z';
let r=await fresh();await r.goto(BASE+'/recuperar');await r.fill('[name=email]',EM);await r.selectOption('[name=mode]','password');await r.fill('[name=backup]',codes[0]);await r.fill('[name=factor]',totp(SEC));await r.click('button');
await r.waitForSelector('code.key',{timeout:10000});let secB=await keyOf(r);
ok('recuperação por código + autenticador mostra uma NOVA chave do autenticador, com QR code',/^[A-Z2-7]{32}$/.test(secB)&&secB!==SEC&&await r.locator('.qr svg').count()===1);
await r.fill('[name=password]',NEWPW);await r.fill('[name=otp]',totp(secB));await r.click('button.go');
await r.waitForSelector('#ac30 .n29card',{timeout:15000});ok('conclui a recuperação com nova senha e novo autenticador e já entra em Minha conta',/Minha conta/.test(await r.textContent('main')));await r.close();
await wait(31000);
let o=await fresh();await login(o,PW,SEC);ok('senha antiga deixa de funcionar',await o.locator('aside').count()===0);await o.close();
let n=await fresh();await login(n,NEWPW,secB);await n.waitForSelector('aside',{timeout:15000});ok('senha nova + autenticador novo entram',true);await n.close();
// código consumido não serve de novo
await wait(31000);
let u=await fresh();await u.goto(BASE+'/recuperar');await u.fill('[name=email]',EM);await u.selectOption('[name=mode]','password');await u.fill('[name=backup]',codes[0]);await u.fill('[name=factor]',totp(secB));await u.click('button');
ok('o código de reserva já usado é recusado',await u.locator('code').count()===0&&/Confira os dados/.test(await u.textContent('body')));await u.close();
// depois de recuperar, os demais códigos perdem a validade (nova geração de credenciais)
await wait(31000);
let v=await fresh();await v.goto(BASE+'/recuperar');await v.fill('[name=email]',EM);await v.selectOption('[name=mode]','device');await v.fill('[name=backup]',codes[1]);await v.fill('[name=factor]',NEWPW);await v.click('button');
ok('após a recuperação, os outros códigos antigos deixam de valer',await v.locator('code').count()===0&&/Confira os dados/.test(await v.textContent('body')));await v.close();
// novos códigos com as credenciais novas
let g=await fresh();await login(g,NEWPW,secB);await g.waitForSelector('aside',{timeout:15000});await g.goto(BASE+'/conta');await g.waitForSelector('#ac30 .n29card');await gen(g,NEWPW);codes=await g.locator('.ac30-codes code').allTextContents();ok('gera novos códigos com as credenciais novas',codes.length===8);await g.close();
// recuperação 2: perdi o AUTENTICADOR (sei a senha)
await wait(31000);
let d=await fresh();await d.goto(BASE+'/recuperar');await d.fill('[name=email]',EM);await d.selectOption('[name=mode]','device');await d.fill('[name=backup]',codes[1]);await d.fill('[name=factor]',NEWPW);await d.click('button');
await d.waitForSelector('code.key',{timeout:10000});const secC=await keyOf(d);
ok('recuperação por código + senha mostra outra chave nova',/^[A-Z2-7]{32}$/.test(secC)&&secC!==secB&&secC!==SEC);
await d.fill('[name=password]',NEWPW);await d.fill('[name=otp]',totp(secC));await d.click('button.go');await d.waitForSelector('#ac30 .n29card',{timeout:15000});ok('conclui e entra com o autenticador novo',/Minha conta/.test(await d.textContent('main')));await d.close();
await wait(31000);
let old=await fresh();await login(old,NEWPW,secB);ok('o autenticador anterior deixa de funcionar',await old.locator('aside').count()===0);await old.close();
console.log(R.join('\n'));console.log(R.filter(x=>x.startsWith('FALHOU')).length+' falha(s) de '+R.length);
await br.close();process.exit(R.some(x=>x.startsWith('FALHOU'))?1:0)})();
