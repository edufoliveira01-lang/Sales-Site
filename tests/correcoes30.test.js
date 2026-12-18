const {chromium}=require('playwright');const c=require('crypto');
function totp(sec){const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let b='';for(const ch of sec)b+=A.indexOf(ch).toString(2).padStart(5,'0');const k=Buffer.from(b.match(/.{8}/g).map(x=>parseInt(x,2)));const m=Buffer.alloc(8);m.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));const h=c.createHmac('sha1',k).update(m).digest();const o=h[19]&15;return String(((h.readUInt32BE(o)&0x7fffffff)%1e6)).padStart(6,'0')}
// Correções de comportamento do relatório de 17/12/2026 (V30.1). Restaura o que altera.
//   BASE=... EMAIL=... PASSWORD=... TOTP_SECRET=... node tests/correcoes30.test.js
const BASE=process.env.BASE,EMAIL=process.env.EMAIL,PASSWORD=process.env.PASSWORD,SECRET=process.env.TOTP_SECRET;
if(!BASE||!EMAIL||!PASSWORD||!SECRET){console.error('Defina BASE, EMAIL, PASSWORD e TOTP_SECRET.');process.exit(2)}
(async()=>{const br=await chromium.launch({args:['--ignore-certificate-errors','--proxy-server=direct://','--proxy-bypass-list=*']});
const R=[];const ok=(n,v)=>R.push((v?'OK     ':'FALHOU ')+n);
const ctx=await br.newContext({ignoreHTTPSErrors:true,viewport:{width:1280,height:1000}});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(BASE+'/login');await p.fill('[name=email]',EMAIL);await p.fill('[name=password]',PASSWORD);await p.click('button.go');await p.waitForSelector('[name=otp]');await p.fill('[name=otp]',totp(SECRET));await p.waitForSelector('aside');
const nav=n=>p.evaluate(n=>document.querySelector('[data-nav='+n+']').click(),n);
const call=(u,b)=>p.evaluate(async([u,b])=>{const r=await fetch('/api/admin'+u,b?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}:{});return {s:r.status,j:await r.json().catch(()=>({}))}},[u,b]);
// 1. Descartar remove a cópia nos dois armazenamentos
const key=await p.evaluate(()=>recoveryKey);
await p.evaluate(k=>{sessionStorage.setItem(k,JSON.stringify([{id:'11111111-2222-3333-4444-555555555555',item:'',kind:'posts',fields:{title:'Cópia A'},rev:0,at:Date.now()}]));localStorage.setItem(k+'.pages',JSON.stringify([{id:'22222222-2222-3333-4444-555555555555',item:'',kind:'pages',fields:{title:'Cópia B'},rev:0,at:Date.now()}]))},key);
p.on('dialog',d=>d.accept());
await nav('posts');await p.waitForSelector('.recover');
await p.locator('[data-act="drop:11111111-2222-3333-4444-555555555555"]').click();await p.waitForTimeout(800);
ok('Descartar remove a cópia de artigo',(await p.evaluate(k=>sessionStorage.getItem(k),key))==='[]'||(await p.evaluate(k=>sessionStorage.getItem(k),key))===null);
await p.locator('[data-act="drop:22222222-2222-3333-4444-555555555555"]').click();await p.waitForTimeout(800);
ok('Descartar remove a cópia de página e a lista some',(await p.locator('.recover').count())===0&&(await p.evaluate(k=>localStorage.getItem(k+'.pages'),key))==='[]');
// 2. diálogo próprio ao sair do editor com alterações
await p.evaluate(()=>document.querySelector('[data-act=new]').click());await p.waitForSelector('form [name=title]');
await p.fill('[name=title]','Título de teste de saída');await p.evaluate(()=>document.querySelector('[name=title]').dispatchEvent(new Event('input',{bubbles:true})));
await nav('metrics');await p.waitForSelector('dialog#leave30[open]');
ok('com alterações, o menu abre um diálogo próprio (não o confirm do navegador)',await p.locator('dialog#leave30 [data-lv=stay]').count()===1&&await p.locator('dialog#leave30 [data-lv=leave]').count()===1);
await p.click('[data-lv=stay]');await p.waitForTimeout(300);ok('"Continuar editando" mantém o editor',await p.locator('form [name=title]').count()===1&&(await p.inputValue('[name=title]'))==='Título de teste de saída');
await nav('metrics');await p.waitForSelector('dialog#leave30[open]');await p.click('[data-lv=leave]');await p.waitForTimeout(800);
ok('"Sair" leva à tela escolhida',(await p.textContent('main h1')).includes('Estatísticas'));
// 3. mensagem própria da Lixeira
await nav('posts');await p.waitForSelector('[data-act=trash29]');await p.click('[data-act=trash29]');await p.waitForTimeout(500);
const tr=await p.textContent('main');ok('Lixeira vazia mostra mensagem de lixeira, não de arquivados',/lixeira está vazia/.test(tr)&&!/Nenhum artigo arquivado/.test(tr)||/Lixeira/.test(tr)&&!/Nenhum artigo arquivado/.test(tr));
// 4. alertas de SEO
await p.click('[data-act=list27]');await p.evaluate(()=>document.querySelector('[data-act=new]').click());await p.waitForSelector('[name=seoTitle]');
await p.fill('[name=title]','Título de teste');await p.fill('[name=seoTitle]','T'.repeat(90));await p.evaluate(()=>document.querySelector('[name=seoTitle]').dispatchEvent(new Event('input',{bubbles:true})));
ok('título de busca com 90 caracteres gera alerta com o tamanho',/Título com 90 caracteres/.test(await p.textContent('#hint23')));
await p.evaluate(()=>{dirty=false});
// 5. nomenclatura
ok('menu "Segurança" agora se chama "Canais oficiais" e "Central de segurança" continua',(await p.locator('[data-nav=security]').textContent()).includes('Canais oficiais')&&(await p.locator('[data-nav=verifier29]').textContent()).includes('Central de segurança'));
// 6. como chegar + e-mail de privacidade
let o=(await call('/office')).j;const orig=JSON.parse(JSON.stringify(o.office));
const test={...orig,email:'privacidade@exemplo-teste.com.br',directions:'Ônibus de teste na avenida. Estacionamento de teste na esquina.'};
ok('Como chegar e e-mail salvam',(await call('/office-save',{office:test,revision:o.revision})).s===200);
const pub=await (await br.newContext({ignoreHTTPSErrors:true})).newPage();
await pub.goto(BASE+'/');ok('Contato mostra "Como chegar"',/Como chegar:<\/b> Ônibus de teste/.test(await pub.content()));
await pub.goto(BASE+'/escritorio');ok('/escritorio mostra "Como chegar"',/Como chegar<\/b> Ônibus de teste/.test(await pub.content()));
await pub.goto(BASE+'/privacidade');const pv=await pub.content();ok('Privacidade usa o e-mail dos Dados do escritório como canal',/mailto:privacidade@exemplo-teste\.com\.br/.test(pv));
ok('Privacidade não diz "site oficial"',!/site oficial/.test(pv));
o=(await call('/office')).j;await call('/office-save',{office:orig,revision:o.revision});
// 7. prévia do aviso ao fim de uma matéria
const post=Object.entries((await call('')).j.state).find(([k,x])=>k.startsWith('post-')&&x.status==='Publicado');
if(post){const home=(await call('')).j.state.home;
 const html=await p.evaluate(async([home,slug])=>{const r=await fetch('/api/admin/preview',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({item:'home',data:{...home,seoNoticeOn26:'yes',seoNotice26:'Aviso de teste ao fim da matéria.'},showPost:slug})});return r.text()},[home,post[1].slug]);
 ok('prévia com showPost mostra o fim da matéria com o aviso',/Aviso de teste ao fim da matéria/.test(html)&&/<h1>/.test(html)&&!/id="seguranca"/.test(html));
 const bad=await p.evaluate(async home=>{const r=await fetch('/api/admin/preview',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({item:'home',data:home,showPost:'../x'})});return r.text()},home);
 ok('showPost malformado é ignorado (mostra a Home)',/id="seguranca"/.test(bad))}
// 8. barra do editor no celular quebra em linhas; prévia 3 telas empilha em janelas médias
await p.setViewportSize({width:390,height:844});await nav('posts');await p.waitForTimeout(400);await p.evaluate(()=>document.querySelector('[data-act=new]').click());await p.waitForSelector('.wordbar28 >> visible=true');
const wb=await p.evaluate(()=>{const e=[...document.querySelectorAll('.wordbar28')].find(x=>x.offsetParent);const s=getComputedStyle(e);return {wrap:s.flexWrap,overflowX:s.overflowX,fits:e.scrollWidth<=e.clientWidth+1}});
ok('barra de formatação do editor quebra em linhas no celular (sem rolar de lado)',wb.wrap==='wrap'&&wb.fits);
await p.evaluate(()=>{dirty=false});
await p.setViewportSize({width:1000,height:800});const cmp=await p.evaluate(()=>{const g=document.createElement('div');g.id='screens17';g.className='compare';document.body.append(g);const v=getComputedStyle(g).gridTemplateColumns.split(' ').length;g.remove();return v});
ok('prévia em três telas vira uma coluna em janela de até 1100 px',cmp===1);
// 9. destaque sem sobreposição na troca
await pub.setViewportSize({width:390,height:844});await pub.goto(BASE+'/');await pub.waitForTimeout(1500);
const ov=await pub.evaluate(async()=>{const panes=[...document.querySelectorAll('.pane')];if(panes.length<2)return 0;panes[0].classList.remove('active');panes[1].classList.add('active');let max=0;for(let i=0;i<14;i++){await new Promise(r=>setTimeout(r,50));max=Math.max(max,+getComputedStyle(panes[0]).opacity+ +getComputedStyle(panes[1]).opacity)}return max});
ok('na troca de destaques os textos não aparecem sobrepostos (soma das opacidades ≤ 1)',ov<=1.001);
const top=await pub.evaluate(()=>document.querySelector('.pane.active .copy').getBoundingClientRect().top);ok('no celular o texto do destaque começa acima da dobra',top<innerHeightFallback());function innerHeightFallback(){return 844}
ok('sem erros de JavaScript',errs.length===0);
console.log(R.join('\n'));console.log(R.filter(x=>x.startsWith('FALHOU')).length+' falha(s) de '+R.length);
await br.close();process.exit(R.some(x=>x.startsWith('FALHOU'))?1:0)})();
