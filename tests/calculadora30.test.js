const {chromium}=require('playwright');const c=require('crypto');const fs=require('fs'),os=require('os'),path=require('path');
const T=require('../sales-private/tools30.js');
function totp(sec){const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let b='';for(const ch of sec)b+=A.indexOf(ch).toString(2).padStart(5,'0');const k=Buffer.from(b.match(/.{8}/g).map(x=>parseInt(x,2)));const m=Buffer.alloc(8);m.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));const h=c.createHmac('sha1',k).update(m).digest();const o=h[19]&15;return String(((h.readUInt32BE(o)&0x7fffffff)%1e6)).padStart(6,'0')}
// Calculadora de tempo de contribuição e leitura de CNIS (V30.3). Usa a proposta do protótipo SÓ para testar o mecanismo (não é validação jurídica)
// e PDFs de CNIS FICTÍCIOS gerados aqui. Desliga tudo ao final.
//   BASE=... EMAIL=... PASSWORD=... TOTP_SECRET=... node tests/calculadora30.test.js
const BASE=process.env.BASE,EMAIL=process.env.EMAIL,PASSWORD=process.env.PASSWORD,SECRET=process.env.TOTP_SECRET;
if(!BASE||!EMAIL||!PASSWORD||!SECRET){console.error('Defina BASE, EMAIL, PASSWORD e TOTP_SECRET.');process.exit(2)}
function pdf(lines){ // PDF mínimo, 1 página, texto Helvetica
 let y=780,ops='BT /F1 11 Tf\n';lines.forEach(l=>{ops+='1 0 0 1 40 '+y+' Tm ('+l.replace(/[()\\]/g,'\\$&')+') Tj\n';y-=18});ops+='ET';
 const objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Length '+ops.length+' >>\nstream\n'+ops+'\nendstream'];
 let out='%PDF-1.4\n';const off=[];objs.forEach((o,i)=>{off.push(out.length);out+=(i+1)+' 0 obj\n'+o+'\nendobj\n'});
 const x=out.length;out+='xref\n0 '+(objs.length+1)+'\n0000000000 65535 f \n'+off.map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+(objs.length+1)+' /Root 1 0 R >>\nstartxref\n'+x+'\n%%EOF';return Buffer.from(out,'latin1')}
(async()=>{const br=await chromium.launch({args:['--ignore-certificate-errors','--proxy-server=direct://','--proxy-bypass-list=*']});
const R=[];const ok=(n,v)=>R.push((v?'OK     ':'FALHOU ')+n);
const ctx=await br.newContext({ignoreHTTPSErrors:true,viewport:{width:1280,height:1000}});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(BASE+'/login');await p.fill('[name=email]',EMAIL);await p.fill('[name=password]',PASSWORD);await p.fill('[name=otp]',totp(SECRET));await p.click('button');await p.waitForSelector('aside');
const call=(u,b)=>p.evaluate(async([u,b])=>{const r=await fetch('/api/admin'+u,b?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}:{});return {s:r.status,j:await r.json().catch(()=>({}))}},[u,b]);
let g=(await call('/tools')).j;const D=JSON.parse(JSON.stringify(g.defaults));
if(process.env.DEPURAR)console.log('DBG',D.tempo.on,JSON.stringify(D.tempo.params)===JSON.stringify(T.SUGGESTED.params),D.tempo.reformDate,T.SUGGESTED.reformDate,D.tempo.indicators===T.SUGGESTED.indicators,D.tempo.cnis,Object.keys(D.tempo).join(','));ok('padrão: calculadora desligada, com os números do protótipo vindos do pacote do sistema e leitura de CNIS permitida',D.tempo.on===false&&JSON.stringify(D.tempo.params)===JSON.stringify(T.SUGGESTED.params)&&D.tempo.reformDate===T.SUGGESTED.reformDate&&D.tempo.indicators===T.SUGGESTED.indicators&&D.tempo.cnis===true);
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo'}).format(new Date());
const S=JSON.parse(JSON.stringify(T.SUGGESTED));
const full=()=>{const x=JSON.parse(JSON.stringify(D));x.tempo={...x.tempo,on:true,title:'Tempo de contribuição (TESTE)',intro:'Introdução de teste.',disclaimer:'Aviso de teste.',reviewDate:today,sources:'Meu INSS | https://www.gov.br/meuinss',cnis:true,...JSON.parse(JSON.stringify(S))};return x};
const save=(t,rev)=>call('/tools-save',{tools:t,revision:rev??g.revision});
let x=full();x.tempo.params.F.fullYears='';ok('ligar com parâmetro faltando é recusado',(await save(x)).s===400);
x=full();x.tempo.params.M.pointsCap=50;ok('teto de pontos menor que o inicial é recusado',(await save(x)).s===400);
x=full();x.tempo.params.M.ageYears=500;ok('idade fora da faixa é recusada',(await save(x)).s===400);
x=full();x.tempo.reformDate='2019-02-31';ok('data de referência inválida é recusada',(await save(x)).s===400);
x=full();x.tempo.indicators='codigo minusculo | texto';ok('indicador com código fora do padrão é recusado',(await save(x)).s===400);
x=full();x.tempo.indicators='PEXT | <b>texto</b>';ok('HTML na explicação do indicador é recusado',(await save(x)).s===400);
x=full();x.tempo.reviewDate='';ok('ligar sem data de revisão é recusado',(await save(x)).s===400);
x=full();x.tempo.on=false;x.tempo.params.F.fullYears='';ok('rascunho incompleto (desligado) é aceito',(await save(x)).s===200);
g=(await call('/tools')).j;
{const sv=await save(full(),g.revision);ok('configuração completa de teste salva '+(sv.s===200?'':JSON.stringify(sv.j)),sv.s===200);if(sv.s!==200){console.log(R.join('\n'));await br.close();process.exit(1)}}
// arquivos do leitor
const anon=(await br.newContext({ignoreHTTPSErrors:true})).request;
for(const f of ['pdf.min.js','pdf.worker.min.js']){const r=await anon.get(BASE+'/vendor/pdfjs/'+f);ok('/vendor/pdfjs/'+f+' é servido do próprio site (JavaScript, com cache privado)',r.status()===200&&/javascript/.test(r.headers()['content-type']||'')&&/private/.test(r.headers()['cache-control']||'')&&(await r.body()).length>200000)}
ok('caminho fora da lista não é servido (404)',[404,403].includes((await anon.get(BASE+'/vendor/pdfjs/LICENSE.txt')).status())&&[404,403].includes((await anon.get(BASE+'/vendor/pdfjs/../../core.php')).status()));
// página pública
const pub=await (await br.newContext({ignoreHTTPSErrors:true,viewport:{width:390,height:844},acceptDownloads:false})).newPage();const reqs=[];pub.on('request',q=>reqs.push(q.method()+' '+q.url()));const perr=[],cons=[];pub.on('pageerror',e=>perr.push(e.message));pub.on('console',m=>{if(m.type()==='error')cons.push(m.text())});
await pub.goto(BASE+'/ferramentas/calculadora-tempo-contribuicao');await pub.waitForSelector('.t30-cnis');
ok('página mostra a leitura local, o aviso de privacidade e a calculadora',/não é enviado a nenhum servidor/.test(await pub.textContent('.t30-safe'))&&await pub.locator('.t30-form').count()===1);
ok('o leitor de PDF só carrega quando o visitante usa o CNIS',!reqs.some(q=>q.includes('/vendor/pdfjs/')));
// exemplo fictício
await pub.click('.t30-drop button:has-text("exemplo fictício")');await pub.waitForSelector('.t30-stats');
const st=await pub.locator('.t30-cnis-res .t30-stat b').allTextContents();
ok('exemplo: 4 vínculos e sobreposição fundida',st[3]==='4'&&/1 sobreposição fundida/.test(await pub.textContent('.t30-cnis-res')));
ok('exemplo: indicadores conhecidos traduzidos',/PEXT/.test(await pub.textContent('.t30-flags'))&&/IREM-INDPEND/.test(await pub.textContent('.t30-flags')));
await pub.click('button:has-text("Usar estes tempos")');
ok('"Usar estes tempos" preenche anos e meses',(await pub.locator('.t30-form input[type=number]').evaluateAll(a=>a.map(i=>i.value))).every(v=>v!==''));
await pub.check('input[type=radio][value=M]',{force:true});await pub.fill('.t30-form input[type=date]','1967-05-20');await pub.click('.t30-form button[type=submit]');await pub.waitForSelector('.t30-ms');
ok('resultado mostra as 5 regras e destaca a mais próxima',(await pub.locator('.t30-ms > li').count())===5&&(await pub.locator('.t30-best').count())===1);
const wa=decodeURIComponent(await pub.getAttribute('.t30-cta','href'));
ok('WhatsApp leva só o tempo e a regra, sem data de nascimento nem datas do CNIS',/tempo de contribuição/.test(wa)&&!/1967|20\/05|1989|1998/.test(wa));
// validações do formulário
await pub.fill('.t30-form input[type=date]','');await pub.click('.t30-form button[type=submit]');ok('data de nascimento vazia é recusada',/nascimento válida/.test(await pub.textContent('.t30-out')));
// PDF fictício (usa o leitor)
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'cnis-'));
const lines=['EXTRATO PREVIDENCIARIO - CNIS (FICTICIO)','Data de nascimento 20/05/1967','1 123.45678.90-1 INDUSTRIA ALFA LTDA Empregado 01/03/1989 31/07/1998 PEXT','2 123.45678.90-1 COMERCIO BETA S.A. Empregado 01/09/1998 30/06/2010','3 123.45678.90-1 CONTRIBUINTE INDIVIDUAL Contribuinte Individual 01/01/2008 31/12/2009 IREC-LC123'];
fs.writeFileSync(path.join(tmp,'cnis.pdf'),pdf(lines));
await pub.click('button:has-text("Apagar esta leitura")');await pub.setInputFiles('.t30-drop input[type=file]',path.join(tmp,'cnis.pdf'));await pub.waitForFunction(()=>document.querySelectorAll('.t30-cnis-res .t30-stat').length===4,null,{timeout:30000});
const st2=await pub.locator('.t30-cnis-res .t30-stat b').allTextContents();
if(process.env.DEPURAR)console.log('DBG',st2,(await pub.textContent('.t30-cnis-res')).slice(0,500));ok('PDF fictício lido no aparelho: 3 vínculos e sobreposição fundida',st2[3]==='3'&&/1 sobreposição fundida/.test(await pub.textContent('.t30-cnis-res')));
const esperado=T.fmtMonths(T.daysToMonths(T.totalDays(T.mergePeriods(T.parseCnis(lines,today,{}).periods,null))));
ok('tempo do PDF igual ao do núcleo testado',st2[0]===esperado);
ok('o PDF carregou o leitor do próprio site e nada foi enviado (nenhum POST, nenhum outro domínio)',reqs.some(q=>q.includes('/vendor/pdfjs/pdf.min.js'))&&!reqs.some(q=>q.startsWith('POST'))&&reqs.every(q=>q.includes(new URL(BASE).host)||q.startsWith('GET data:')||q.startsWith('GET blob:')));
ok('sem violações de segurança (CSP) nem erros no console',!cons.some(t=>/Content Security Policy|Refused to/.test(t))&&perr.length===0);
await pub.click('button:has-text("Apagar esta leitura")');ok('"Apagar esta leitura" limpa o resultado',await pub.locator('.t30-stat').count()===0);
// arquivo que não é PDF e PDF inválido
fs.writeFileSync(path.join(tmp,'nao.txt'),'texto');await pub.setInputFiles('.t30-drop input[type=file]',path.join(tmp,'nao.txt'));ok('arquivo que não é PDF é recusado com mensagem clara',/não parece ser um PDF/.test(await pub.textContent('.t30-msg')));
fs.writeFileSync(path.join(tmp,'quebrado.pdf'),'%PDF-1.4 isto não é um pdf de verdade');await pub.setInputFiles('.t30-drop input[type=file]',path.join(tmp,'quebrado.pdf'));await pub.waitForFunction(()=>/Não foi possível ler/.test(document.querySelector('.t30-msg').textContent),null,{timeout:20000});ok('PDF danificado dá mensagem clara e orienta preencher à mão',true);
fs.writeFileSync(path.join(tmp,'vazio.pdf'),pdf(['Documento sem vinculos','nada aqui']));await pub.setInputFiles('.t30-drop input[type=file]',path.join(tmp,'vazio.pdf'));await pub.waitForFunction(()=>/Não consegui identificar períodos/.test(document.querySelector('.t30-msg').textContent),null,{timeout:20000});ok('PDF sem vínculos reconhecíveis não finge precisão',true);
ok('celular: sem rolagem horizontal',await pub.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
// leitura de CNIS desligada
g=(await call('/tools')).j;const off=JSON.parse(JSON.stringify(g.tools));off.tempo.cnis=false;await save(off,g.revision);
await pub.goto(BASE+'/ferramentas/calculadora-tempo-contribuicao');await pub.waitForSelector('.t30-form');ok('com a leitura de CNIS desligada, só a calculadora aparece',(await pub.locator('.t30-cnis').count())===0);
// painel
await p.evaluate(()=>document.querySelector('[data-nav=tools30]').click());await p.waitForSelector('#tl30 .n29card:not(.home30)');
ok('tela Ferramentas: cartão da calculadora com resumo das regras e botão de ajuste',/Mulher: 30 anos/.test(await p.textContent('#tl30 .n29card:not(.home30):nth-of-type(4)'))||/Mulher: 30 anos/.test(await p.textContent('#tl30')));
await p.locator('#tl30 .n29card:not(.home30)').nth(3).locator('button:has-text("Ajustar")').click();await p.waitForSelector('[data-p="tempo.params.M.pointsBase"]');ok('ajuste mostra todos os números das regras à vista, sem blocos escondidos',(await p.locator('#tl30 details').count())===0&&(await p.locator('[data-p^="tempo.params"]').count())===18);
// limpeza
g=(await call('/tools')).j;await save(D,g.revision);g=(await call('/tools')).j;
ok('limpeza: tudo desligado',['prazo','acidente','bpc','tempo'].every(k=>g.tools[k].on===false));
ok('sem erros de JavaScript no painel',errs.length===0);
fs.rmSync(tmp,{recursive:true,force:true});
console.log(R.join('\n'));console.log(R.filter(x=>x.startsWith('FALHOU')).length+' falha(s) de '+R.length);
await br.close();process.exit(R.some(x=>x.startsWith('FALHOU'))?1:0)})();
