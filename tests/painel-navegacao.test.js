const {chromium}=require('playwright');const c=require('crypto');
function totp(sec){const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let b='';for(const ch of sec)b+=A.indexOf(ch).toString(2).padStart(5,'0');const k=Buffer.from(b.match(/.{8}/g).map(x=>parseInt(x,2)));const m=Buffer.alloc(8);m.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));const h=c.createHmac('sha1',k).update(m).digest();const o=h[19]&15;return String((h.readUInt32BE(o)&0x7fffffff)%1000000).padStart(6,'0')}
// Navega de cada menu do painel para todos os outros e falha se algum erro de JavaScript aparecer.
// Uso (somente em ambiente de teste, com conta fictícia):
//   BASE=https://teste.exemplo.test EMAIL=... PASSWORD=... TOTP_SECRET=... node tests/painel-navegacao.test.js
// Exige o pacote "playwright" (NODE_PATH) e Chromium. Não grave credenciais neste arquivo.
const BASE=process.env.BASE,EMAIL=process.env.EMAIL,PASSWORD=process.env.PASSWORD,SECRET=process.env.TOTP_SECRET;
if(!BASE||!EMAIL||!PASSWORD||!SECRET){console.error('Defina BASE, EMAIL, PASSWORD e TOTP_SECRET.');process.exit(2)}
(async()=>{const br=await chromium.launch({args:['--ignore-certificate-errors','--proxy-server=direct://','--proxy-bypass-list=*']});
const ctx=await br.newContext({ignoreHTTPSErrors:true,viewport:{width:1280,height:900}});const p=await ctx.newPage();let errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());
await p.goto(BASE+'/login');
await p.fill('[name=email]',EMAIL);await p.fill('[name=password]',PASSWORD);await p.click('button.go');await p.waitForSelector('[name=otp]');await p.fill('[name=otp]',totp(SECRET));
await p.waitForSelector('aside');
const navs=await p.$$eval('aside [data-nav]',els=>els.map(e=>e.dataset.nav));
const bad=[];let n=0;
for(const from of navs){await p.click('aside [data-nav="'+from+'"]');await p.waitForTimeout(250);
 for(const to of navs){if(to===from)continue;errs=[];await p.click('aside [data-nav="'+to+'"]');await p.waitForTimeout(220);n++;
  if(errs.length)bad.push(from+' -> '+to+': '+errs[0]);
  await p.click('aside [data-nav="'+from+'"]');await p.waitForTimeout(200)}}
console.log('transições testadas:',n,'| com erro:',bad.length);[...new Set(bad)].slice(0,12).forEach(b=>console.log('  ',b));
await br.close();process.exit(bad.length?1:0)})();
