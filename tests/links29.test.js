const {chromium}=require('playwright');const c=require('crypto');
function totp(sec){const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let b='';for(const ch of sec)b+=A.indexOf(ch).toString(2).padStart(5,'0');const k=Buffer.from(b.match(/.{8}/g).map(x=>parseInt(x,2)));const m=Buffer.alloc(8);m.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));const h=c.createHmac('sha1',k).update(m).digest();const o=h[19]&15;return String(((h.readUInt32BE(o)&0x7fffffff)%1e6)).padStart(6,'0')}
// Links quebrados, redirecionamentos e revisão de SEO (V29.6). Ambiente de teste; limpa o que cria.
//   BASE=... EMAIL=... PASSWORD=... TOTP_SECRET=... node tests/links29.test.js
const BASE=process.env.BASE,EMAIL=process.env.EMAIL,PASSWORD=process.env.PASSWORD,SECRET=process.env.TOTP_SECRET;
if(!BASE||!EMAIL||!PASSWORD||!SECRET){console.error('Defina BASE, EMAIL, PASSWORD e TOTP_SECRET.');process.exit(2)}
(async()=>{const br=await chromium.launch({args:['--ignore-certificate-errors','--proxy-server=direct://','--proxy-bypass-list=*']});
const R=[];const ok=(n,v)=>R.push((v?'OK     ':'FALHOU ')+n);
const ctx=await br.newContext({ignoreHTTPSErrors:true,viewport:{width:1280,height:1000}});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(BASE+'/login');await p.fill('[name=email]',EMAIL);await p.fill('[name=password]',PASSWORD);await p.click('button.go');await p.waitForSelector('[name=otp]');await p.fill('[name=otp]',totp(SECRET));await p.waitForSelector('aside');
const call=(u,b)=>p.evaluate(async([u,b])=>{const r=await fetch('/api/admin'+u,b?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}:{});return {s:r.status,j:await r.json().catch(()=>({}))}},[u,b]);
let L=(await call('/links29')).j;
await call('/redirects-save',{redirects:[],revision:L.revision});L=(await call('/links29')).j;
const area=L.routes.find(r=>r.path.startsWith('/atuacao/'));
const slug='teste-links-'+Date.now().toString(36),id='post-'+slug;
const base={title:'Teste de links do painel',summary:'Resumo curto.',category:'Notícias',slug,date:new Date().toISOString().replace(/\.\d+Z$/,'Z'),body:'## Título\n\nVeja [área](' +area.path+') e [outra](/noticias/nao-existe-29) e [mais](/paginas/fantasma-29#topo) e [site](https://www.gov.br/inss).',status:'Publicado',art:'',footer:'no',rev:0,author26:'',authorOab26:'',reviewer26:'',reviewerOab26:'',review23:'',source23:'',tags24:'',seoTitle:'',seoDescription:''};
const st=await call('');base.art=(Object.values(st.j.state).find(x=>x&&x.art)||{}).art||'cover-1';
let r=await call('/save',{item:id,data:base});if(r.s!==200){console.log('Falha ao criar a matéria de teste',r.s,JSON.stringify(r.j));await br.close();process.exit(1)}
L=(await call('/links29')).j;const mine=L.broken.filter(b=>b.item===id).map(b=>b.link);
ok('link válido para área não é marcado como quebrado',!mine.some(l=>l.startsWith('/atuacao/')));
ok('2 links quebrados da matéria encontrados (inclusive com âncora)',mine.length===2&&mine.includes('/noticias/nao-existe-29')&&mine.includes('/paginas/fantasma-29#topo'));
ok('link externo é contado e não vira quebrado',L.external>=1&&!L.broken.some(b=>b.link.startsWith('http')));
ok('revisão de SEO lista a matéria com pontos de atenção',L.seo.some(s=>s.path==='/noticias/'+slug&&s.notes.length>0));
const rv=L.revision;
const S=x=>call('/redirects-save',{redirects:x,revision:rv});
ok('origem que ainda existe é recusada',(await S([{from:area.path,to:'/'}])).s===400);
ok('destino inexistente é recusado',(await S([{from:'/antigo-29',to:'/nao-existe'}])).s===400);
ok('origem igual ao destino é recusada',(await S([{from:'/noticias/'+slug,to:'/noticias/'+slug}])).s===400);
ok('endereço do sistema (/admin) é recusado',(await S([{from:'/admin',to:'/'}])).s===400);
ok('endereço repetido é recusado',(await S([{from:'/antigo-29',to:'/'},{from:'/antigo-29',to:area.path}])).s===400);
ok('cadeia/ciclo (destino que é origem) é recusado',(await S([{from:'/antigo-a',to:'/'},{from:'/',to:'/'}])).s===400);
ok('origem com // ou .. é recusada',(await S([{from:'/a//b',to:'/'}])).s===400&&(await S([{from:'/a/../b',to:'/'}])).s===400);
r=await S([{from:'/noticias/nao-existe-29',to:area.path},{from:'/antigo-29',to:'/'}]);ok('redirecionamentos válidos salvam',r.s===200);
ok('revisão antiga é recusada (409)',(await S([])).s===409);
const anon=await (await br.newContext({ignoreHTTPSErrors:true})).request;
const g=await anon.get(BASE+'/antigo-29',{maxRedirects:0});ok('endereço antigo redireciona (302 em teste) para o destino',[301,302].includes(g.status())&&/\/$/.test(g.headers()['location']||''));
const g2=await anon.get(BASE+'/noticias/nao-existe-29',{maxRedirects:0});ok('matéria removida redireciona para a área',[301,302].includes(g2.status())&&(g2.headers()['location']||'').endsWith(area.path));
L=(await call('/links29')).j;ok('link que agora redireciona sai de "quebrados" e entra em "passam por redirecionamento"',!L.broken.some(b=>b.link==='/noticias/nao-existe-29')&&L.via.some(v=>v.link==='/noticias/nao-existe-29'));
// tela
await p.evaluate(()=>document.querySelector('[data-nav=links29]').click());await p.waitForSelector('#lk29 #rd29save',{timeout:15000});
ok('tela do painel mostra redirecionamentos e tabela de SEO',(await p.locator('#lk29 [data-rd]').count())>=2&&(await p.locator('#lk29 table').count())>=2);
await p.setViewportSize({width:390,height:844});await p.waitForTimeout(300);ok('celular: sem rolagem horizontal',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
// mapa de URLs em lote (tela)
await p.evaluate(()=>document.querySelector('[data-nav=links29]').click());await p.waitForSelector('#map29');
await p.fill('#map29','https://saleseassociados.com.br/blog/antigo-um/;'+area.path+'\n/antigo-dois -> /\n/sem-destino;/nao-existe\n'+area.path+';/\nlinha sem separador');
await p.click('#map29go');await p.waitForSelector('#map29out ul');
ok('mapa em lote: 2 linhas válidas viram redirecionamentos na lista',(await p.locator('#lk29 [data-rd]').count())>=4&&/2<\/b>|<b>2<\/b>/.test(await p.innerHTML('#map29out')));
ok('mapa em lote: 3 linhas com problema são explicadas (destino inexistente, origem ainda existe, sem separador)',(await p.locator('#map29out li').count())===3);
await p.click('#rd29save');await p.waitForFunction(()=>/Salvo/.test(document.querySelector('#rd29out').textContent));
const gm=await anon.get(BASE+'/blog/antigo-um',{maxRedirects:0});ok('endereço colado com domínio completo e barra final redireciona',[301,302].includes(gm.status())&&(gm.headers()['location']||'').endsWith(area.path));
const dl=p.waitForEvent('download');await p.click('#map29csv');const d=await dl;ok('CSV das páginas novas é baixado',/paginas-novas\.csv$/.test(d.suggestedFilename()));
// limpeza
L=(await call('/links29')).j;await call('/redirects-save',{redirects:[],revision:L.revision});
const fin=(await call('')).j.state[id];await call('/save',{item:id,data:{...fin,status:'Lixeira'}});
const g3=await anon.get(BASE+'/antigo-29',{maxRedirects:0});ok('limpeza: sem regra, o endereço antigo volta a 404',g3.status()===404);
ok('sem erros de JavaScript',errs.length===0);
console.log(R.join('\n'));console.log(R.filter(x=>x.startsWith('FALHOU')).length+' falha(s) de '+R.length);
await br.close();process.exit(R.some(x=>x.startsWith('FALHOU'))?1:0)})();
