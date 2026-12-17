/* Ferramentas previdenciárias (V30.0). Núcleo puro + componentes. Todo cálculo é local: nada é enviado.
   Regras, textos e valores vêm da configuração revisada pelo escritório; este arquivo não contém regra jurídica. */
(function(root){
 'use strict';
 const pad=n=>String(n).padStart(2,'0');
 const parseDate=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s||''));if(!m)return null;const d=new Date(Date.UTC(+m[1],+m[2]-1,+m[3]));return d.getUTCFullYear()===+m[1]&&d.getUTCMonth()===+m[2]-1&&d.getUTCDate()===+m[3]?d:null};
 const fmtISO=d=>d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1)+'-'+pad(d.getUTCDate());
 const fmtBR=d=>pad(d.getUTCDate())+'/'+pad(d.getUTCMonth()+1)+'/'+d.getUTCFullYear();
 function addPeriod(iso,amount,unit){
  const d=parseDate(iso);if(!d||!(amount>=1))return null;
  if(unit==='days'){d.setUTCDate(d.getUTCDate()+amount);return fmtISO(d)}
  const months=unit==='years'?amount*12:amount;const day=d.getUTCDate();
  const t=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+months,1));
  const last=new Date(Date.UTC(t.getUTCFullYear(),t.getUTCMonth()+1,0)).getUTCDate();
  t.setUTCDate(Math.min(day,last));return fmtISO(t)
 }
 const daysBetween=(aIso,bIso)=>Math.round((parseDate(bIso)-parseDate(aIso))/86400000);
 function milestones(decisionIso,todayIso,list){
  return list.map(m=>{const due=addPeriod(decisionIso,m.amount,m.unit);const left=due?daysBetween(todayIso,due):null;
   return {label:m.label,note:m.note||'',due,left,status:left===null?'invalid':left<0?'past':left===0?'today':'open'}})
 }
 function quiz(answers,questions){
  if(answers.length<questions.length||answers.some(a=>a==null))return 'incomplete';
  const eff=answers.map((a,i)=>questions[i].options[a].effect);
  return eff.includes('blocker')?'bad':eff.includes('missing')?'missing':'good'
 }
 function parseMoney(s){
  s=String(s==null?'':s).trim().replace(/[^\d.,]/g,'');if(!s)return null;
  if(s.includes(',')){s=s.replace(/\./g,'').replace(',','.')}else if(/^\d{1,3}(\.\d{3})+$/.test(s)){s=s.replace(/\./g,'')}
  const v=Number(s);return isFinite(v)&&v>=0?Math.round(v*100):null
 }
 const money=c=>'R$ '+(c/100).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
 function bpc(incomesCents,cfg){
  const people=incomesCents.length;if(!people)return null;
  const total=incomesCents.reduce((a,b)=>a+b,0);const per=Math.round(total/people);
  const wage=Math.round(parseFloat(cfg.minWage.value)*100);
  const limit=Math.round(wage*cfg.fractionNum/cfg.fractionDen);
  return {people,total,per,limit,under:per<=limit}
 }

 // ---------- calculadora de tempo de contribuição e leitura de CNIS (V30.3)
 // Todos os números das regras vêm da configuração revisada pelo advogado (cfg.params); aqui só há as fórmulas.
 const toBR=iso=>{const d=parseDate(iso);return d?fmtBR(d):''};
 const parseBR=s=>{const m=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(s||''));return m?(parseDate(m[3]+'-'+m[2]+'-'+m[1])?m[3]+'-'+m[2]+'-'+m[1]:null):null};
 function ageMonths(birthIso,atIso){
  const b=parseDate(birthIso),a=parseDate(atIso);if(!b||!a)return null;
  let m=(a.getUTCFullYear()-b.getUTCFullYear())*12+(a.getUTCMonth()-b.getUTCMonth());if(a.getUTCDate()<b.getUTCDate())m--;return m
 }
 function fmtMonths(total){
  total=Math.max(0,Math.round(total));const a=Math.floor(total/12),m=total%12,p=[];
  if(a)p.push(a+(a===1?' ano':' anos'));if(m)p.push(m+(m===1?' mês':' meses'));return p.length?p.join(' e '):'0 meses'
 }
 function tempoCalc(inp,cfg,todayIso){
  const P=cfg.params[inp.sex],base=+cfg.baseYear,step=+cfg.pointsStep,pstep=+cfg.progStepMonths,max50=+cfg.pedagio50Max;
  const fullM=P.fullYears*12,missing=Math.max(0,fullM-inp.contrib2019M),pre=inp.contrib2019M>0;
  const ageToday=ageMonths(inp.birth,todayIso),ptsToday=(ageToday+inp.contribTodayM)/12;
  const ptsReq=y=>Math.min(P.pointsCap,P.pointsBase+Math.max(0,y-base)*step);
  const progReq=y=>Math.min(P.progCapYears*12,P.progBaseYears*12+pstep*Math.max(0,y-base));
  const ageRuleM=P.ageYears*12,contribAge=(pre?P.ageContribPre:P.ageContribPost)*12;
  const yr=iso=>+iso.slice(0,4);
  const rules=[
   {id:'idade',name:'Aposentadoria por idade',req:'Idade de '+P.ageYears+' anos e '+(contribAge/12)+' anos de contribuição.',na:false,
    ok:(el,d)=>ageMonths(inp.birth,d)>=ageRuleM&&inp.contribTodayM+el>=contribAge},
   {id:'pontos',name:'Regra dos pontos',req:(fullM/12)+' anos de contribuição e soma de idade com tempo de contribuição de '+ptsReq(yr(todayIso))+' pontos em '+yr(todayIso)+'. Hoje você tem '+ptsToday.toFixed(1).replace('.',',')+'.',
    na:!pre,naReason:'Vale para quem já contribuía antes de '+toBR(cfg.reformDate)+'.',
    ok:(el,d)=>inp.contribTodayM+el>=fullM&&(ageMonths(inp.birth,d)+inp.contribTodayM+el)/12>=ptsReq(yr(d))},
   {id:'progressiva',name:'Idade mínima progressiva',req:(fullM/12)+' anos de contribuição e idade mínima de '+fmtMonths(progReq(yr(todayIso)))+' em '+yr(todayIso)+'.',
    na:!pre,naReason:'Vale para quem já contribuía antes de '+toBR(cfg.reformDate)+'.',
    ok:(el,d)=>inp.contribTodayM+el>=fullM&&ageMonths(inp.birth,d)>=progReq(yr(d))},
   {id:'pedagio50',name:'Pedágio de 50%',req:'Cumprir os '+(fullM/12)+' anos mais metade do que faltava em '+toBR(cfg.reformDate)+' ('+fmtMonths(missing/2)+'), sem idade mínima.',
    na:!(pre&&missing>0&&missing<max50),naReason:missing===0?'Você já tinha o tempo mínimo em '+toBR(cfg.reformDate)+': verifique o direito adquirido às regras anteriores.':'Só vale para quem estava a menos de '+(max50/12)+' anos do tempo mínimo em '+toBR(cfg.reformDate)+'.',
    ok:el=>inp.contribTodayM+el>=fullM+missing/2},
   {id:'pedagio100',name:'Pedágio de 100%',req:'Idade mínima de '+P.pedagio100Age+' anos e '+(fullM/12)+' anos de contribuição mais todo o tempo que faltava em '+toBR(cfg.reformDate)+' ('+fmtMonths(missing)+' a mais).',
    na:!pre||missing===0,naReason:(missing===0&&pre)?'Você já tinha o tempo mínimo em '+toBR(cfg.reformDate)+': verifique o direito adquirido às regras anteriores.':'Vale para quem já contribuía antes de '+toBR(cfg.reformDate)+'.',
    ok:(el,d)=>ageMonths(inp.birth,d)>=P.pedagio100Age*12&&inp.contribTodayM+el>=fullM+missing}
  ];
  rules.forEach(r=>{r.months=null;r.date=null;if(r.na)return;for(let el=0;el<=720;el++){const d=el===0?todayIso:addPeriod(todayIso,el,'months');if(r.ok(el,d)){r.months=el;r.date=d;break}}delete r.ok});
  const best=rules.filter(r=>!r.na&&r.months!==null).sort((a,b)=>a.months-b.months)[0]||null;
  return {rules,best,missing2019:missing,acquired:pre&&missing===0,ageToday,ptsToday,fullM}
 }
 function groupPdfItems(items){
  const its=items.filter(it=>it.str&&it.transform).map(it=>({y:it.transform[5],x:it.transform[4],s:it.str})).sort((a,b)=>b.y-a.y);
  const lines=[];let cur=null;
  its.forEach(it=>{if(!cur||Math.abs(cur.y-it.y)>2.5){cur={y:it.y,parts:[]};lines.push(cur)}cur.parts.push(it)});
  return lines.map(l=>l.parts.sort((a,b)=>a.x-b.x).map(p=>p.s).join(' ').replace(/\s+/g,' ').trim()).filter(Boolean)
 }
 function cleanOrigem(t){
  t=t.replace(/\d{3}\.\d{5}\.\d{2}-\d/g,' ').replace(/\b\d{11}\b/g,' ').replace(/^\s*\d{1,3}\s+/,' ').replace(/\s+/g,' ').trim();
  return t.length>64?t.slice(0,64).trim()+'…':t
 }
 function parseCnis(lines,todayIso,indicators){
  const periods=[],seen={},dateRe=/\b\d{2}\/\d{2}\/\d{4}\b/g;
  lines.forEach(line=>{
   const dates=line.match(dateRe)||[];if(!dates.length)return;
   if(/nascimento|emiss[ãa]o|data de hoje/i.test(line))return;
   const start=parseBR(dates[0]);if(!start||+start.slice(0,4)<1950||start>todayIso)return;
   let end=null,open=false;
   if(dates.length>=2){end=parseBR(dates[1]);if(!end||end<start)return;if(end>todayIso)end=todayIso}
   else if(/empregado|contribuinte|facultativo|dom[ée]stico|avulso|segurado|v[íi]nculo/i.test(line)){end=todayIso;open=true}
   else return;
   if(daysBetween(start,end)+1>55*366)return;
   const key=start+'|'+end,origem=cleanOrigem(line.slice(0,line.indexOf(dates[0])));
   if(seen[key]){if(origem.length>seen[key].origem.length)seen[key].origem=origem;return}
   const p={start,end,open,origem:origem||'Vínculo identificado no extrato'};seen[key]=p;periods.push(p)
  });
  periods.sort((a,b)=>a.start<b.start?-1:a.start>b.start?1:0);
  const all=lines.join('\n'),found={},unknown={},ind=indicators||{};
  (all.match(/\b[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*\b/g)||[]).forEach(c=>{if(Object.prototype.hasOwnProperty.call(ind,c))found[c]=ind[c];else if(c.includes('-')&&c.length<=22&&/^[A-Z]{2,}-/.test(c))unknown[c]=true});
  return {periods,indicators:found,unknown:Object.keys(unknown).slice(0,8)}
 }
 function mergePeriods(periods,clipIso){
  const items=periods.map(p=>({start:p.start,end:clipIso&&p.end>clipIso?clipIso:p.end})).filter(p=>p.end>=p.start).sort((a,b)=>a.start<b.start?-1:a.start>b.start?1:0);
  const out=[];items.forEach(p=>{const l=out[out.length-1];if(l&&daysBetween(l.end,p.start)<=1){if(p.end>l.end)l.end=p.end}else out.push({start:p.start,end:p.end})});return out
 }
 const totalDays=merged=>merged.reduce((s,p)=>s+daysBetween(p.start,p.end)+1,0);
 const daysToMonths=days=>{const y=Math.floor(days/365),r=days-y*365;return y*12+Math.floor(r/30)};
 function carencia(merged){
  const set={};merged.forEach(p=>{let y=+p.start.slice(0,4),m=+p.start.slice(5,7);const ey=+p.end.slice(0,4),em=+p.end.slice(5,7);let g=0;while((y<ey||(y===ey&&m<=em))&&g++<900){set[y+'-'+m]=1;m++;if(m>12){m=1;y++}}});
  return Object.keys(set).length
 }
 const SUGGESTED={reformDate:'2019-11-13',baseYear:2019,pointsStep:1,progStepMonths:6,pedagio50Max:24,
  params:{F:{fullYears:30,ageYears:62,ageContribPre:15,ageContribPost:15,pointsBase:86,pointsCap:100,progBaseYears:56,progCapYears:62,pedagio100Age:57},
          M:{fullYears:35,ageYears:65,ageContribPre:15,ageContribPost:20,pointsBase:96,pointsCap:105,progBaseYears:61,progCapYears:65,pedagio100Age:60}},
  indicators:['PEXT | Vínculo lançado fora do prazo (extemporâneo). Pode não contar até ser comprovado com documentos da época.','PREM-EXT | Remuneração lançada fora do prazo. Pode ficar fora do cálculo do benefício até ser validada.','IREM-INDPEND | Remuneração com informação pendente de confirmação. Vale conferir se o salário daquele período está correto.','AEXT-VT | Acerto de vínculo extemporâneo já validado. Em geral, é sinal de que a pendência foi resolvida.','PEND | Pendência registrada pelo INSS naquele vínculo ou contribuição. Precisa ser identificada e regularizada.','PSC-MEN-SM-EC103 | Contribuição abaixo do salário mínimo após a Reforma. Sem ajuste, esse mês pode não contar para tempo nem carência.','PREC-MENOR-MIN | Recolhimento menor que o salário mínimo. Pode exigir complementação para contar.','IREC-LC123 | Recolhimento pelo plano simplificado (LC 123). Pode exigir complementação para algumas regras.','IREC-FBR | Recolhimento como facultativo de baixa renda. Depende de validação do CadÚnico para contar.','IREC-MEI | Recolhimento como MEI. Pode exigir complementação para algumas regras.','AVRC-DEF | Averbação de tempo de outro regime registrada. Confira se o período averbado está completo.','PADM-EMPR | Vínculo admitido com base em informações do empregador, ainda sujeito a conferência.','PRPPS | Período ligado a regime próprio de servidor público. Tem regras próprias de contagem.'].join('\n')};
 const indMap=str=>{const o={};String(str||'').split(/\n/).forEach(l=>{const i=l.indexOf('|');if(i>0){const c=l.slice(0,i).trim(),t=l.slice(i+1).trim();if(c&&t)o[c]=t}});return o};
 const api2={toBR,parseBR,ageMonths,fmtMonths,tempoCalc,groupPdfItems,parseCnis,mergePeriods,totalDays,daysToMonths,carencia,SUGGESTED,indMap};
 const api=Object.assign({addPeriod,daysBetween,milestones,quiz,parseMoney,money,bpc,parseDate,fmtBR,fmtISO},api2);
 if(typeof module!=='undefined'&&module.exports){module.exports=api;return}
 // ---------- componentes (navegador)
 const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
 const todayISO=()=>{const p=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo'}).format(new Date());return p};
 function cta(box,opts,summary){
  const old=box.querySelector('.t30-cta');if(old)old.remove();
  if(!opts.whats)return;
  const a=el('a','btn t30-cta','Falar pelo WhatsApp');a.target='_blank';a.rel='noopener';
  // a mensagem nunca leva datas, rendas ou respostas digitadas: só o nome da ferramenta e a categoria do resultado
  a.href='https://wa.me/55'+opts.whats+'?text='+encodeURIComponent('Olá! Usei a ferramenta "'+opts.cfg.title+'" no site'+(summary?' ('+summary+')':'')+' e gostaria de orientação.');
  box.append(a)
 }
 function shell(opts){
  const r=opts.root;r.replaceChildren();r.classList.add('t30');
  return r
 }
 function solo(opts,title){
  const r=shell(opts),g=el('div','t30x t30x-solo'),m=el('div','t30x-main');g.append(m);r.append(g);
  const f=el('form','t30-form t30x-card');f.noValidate=true;f.append(el('h2',null,title));
  const out=el('div','t30-out t30x-out');out.setAttribute('role','status');out.setAttribute('aria-live','polite');
  m.append(f,out);return {r,f,out,m}
 }
 function mountPrazo(opts){
  const {r,f,out}=solo(opts,'Sua data');
  const id='t30d'+Math.random().toString(36).slice(2,7);
  const lab=el('label','t30x-field',null);lab.htmlFor=id;const lt=el('span',null,'Data da decisão ou da carta do INSS');
  const inp=el('input');inp.type='date';inp.id=id;inp.max=todayISO();
  const btn=el('button','btn','Calcular os prazos');btn.type='submit';
  lab.append(lt,inp);f.append(lab,btn);
  f.addEventListener('submit',e=>{
   e.preventDefault();out.replaceChildren();
   const d=parseDate(inp.value),t=todayISO();
   if(!d||inp.value>t){out.append(el('p','t30-err','Informe uma data válida que não seja futura.'));return}
   if(daysBetween(inp.value,t)>365*15){out.append(el('p','t30-err','Para datas com mais de 15 anos, converse com a equipe.'));return}
   const list=milestones(inp.value,t,opts.cfg.milestones);
   const ol=el('ol','t30-ms');
   list.forEach(m=>{
    const li=el('li','t30-m t30-'+m.status);
    li.append(el('b',null,m.label));
    li.append(el('span','t30-date',m.due?fmtBR(parseDate(m.due)):''));
    li.append(el('span','t30-left',m.status==='past'?'Data já passou há '+(-m.left)+(m.left===-1?' dia':' dias'):m.status==='today'?'É hoje':'Faltam '+m.left+(m.left===1?' dia':' dias')));
    if(m.note)li.append(el('small',null,m.note));
    ol.append(li)
   });
   out.append(ol);
   if(opts.cfg.resultNote)out.append(el('p','t30-note',opts.cfg.resultNote));
   cta(out,opts,list.some(m=>m.status==='open'||m.status==='today')?'há prazo em aberto':'prazos já passaram')
  })
 }
 function mountQuiz(opts){
  const qs=opts.cfg.questions,ans=qs.map(()=>null);const {f,out}=solo(opts,'Responda '+qs.length+(qs.length===1?' pergunta':' perguntas'));
  qs.forEach((q,i)=>{
   const fs=el('fieldset','t30-q'),lg=el('legend',null,(i+1)+'. '+q.text);fs.append(lg);
   if(q.help)fs.append(el('small',null,q.help));
   q.options.forEach((o,j)=>{const lb=el('label','t30-opt'),rd=el('input');rd.type='radio';rd.name='q'+i;rd.value=String(j);rd.addEventListener('change',()=>{ans[i]=j});lb.append(rd,document.createTextNode(' '+o.label));fs.append(lb)});
   f.append(fs)
  });
  const btn=el('button','btn','Ver resultado');btn.type='submit';f.append(btn);
  f.addEventListener('submit',e=>{
   e.preventDefault();out.replaceChildren();
   const res=quiz(ans,qs);
   if(res==='incomplete'){out.append(el('p','t30-err','Responda todas as perguntas para ver o resultado.'));return}
   const t=opts.cfg.results[res];const box=el('div','t30-res t30-res-'+res);box.append(el('h3',null,t.title),el('p',null,t.text));out.append(box);
   cta(out,opts,res==='good'?'resultado: vale analisar':res==='bad'?'resultado: provavelmente não se enquadra':'resultado: faltam informações')
  })
 }
 function mountBpc(opts){
  const cfg=opts.cfg;const {f,out}=solo(opts,'Quem mora na casa');
  if(cfg.includeNote)f.append(el('p','t30-note',cfg.includeNote));
  const wrap=el('div','t30-people');let n=0;
  const row=()=>{n++;const lb=el('label','t30x-field'),i=el('input');lb.append(el('span',null,'Renda mensal da pessoa '+n+' (R$)'));i.type='text';i.inputMode='decimal';i.placeholder='0,00';i.setAttribute('autocomplete','off');lb.append(i);wrap.append(lb)};
  row();
  const add=el('button','t30x-add','+ Adicionar pessoa da casa');add.type='button';add.addEventListener('click',()=>{if(n<12)row();if(n>=12)add.disabled=true});
  const btn=el('button','btn','Calcular');btn.type='submit';
  f.append(wrap,add,btn);
  f.addEventListener('submit',e=>{
   e.preventDefault();out.replaceChildren();
   const vals=[...wrap.querySelectorAll('input')].map(i=>parseMoney(i.value));
   if(vals.some(v=>v===null)){out.append(el('p','t30-err','Informe a renda de cada pessoa (use 0 se não houver renda).'));return}
   const c=bpc(vals,cfg);
   const tb=el('ul','t30-calc');
   [['Pessoas na casa',String(c.people)],['Renda total',money(c.total)],['Renda por pessoa',money(c.per)],['Referência ('+cfg.fractionNum+'/'+cfg.fractionDen+' do salário mínimo de '+money(Math.round(parseFloat(cfg.minWage.value)*100))+', vigente desde '+fmtBR(parseDate(cfg.minWage.since))+')',money(c.limit)]].forEach(([a,b])=>{const li=el('li');li.append(el('span',null,a+': '),el('b',null,b));tb.append(li)});
   const t=cfg.results[c.under?'under':'over'];const box=el('div','t30-res t30-res-'+(c.under?'good':'bad'));box.append(el('h3',null,t.title),el('p',null,t.text));
   out.append(tb,box);
   cta(out,opts,c.under?'resultado: abaixo da referência':'resultado: acima da referência')
  })
 }

 function loadPdfJs(){
  if(root.pdfjsLib)return Promise.resolve(root.pdfjsLib);
  return new Promise((ok,fail)=>{const s=document.createElement('script');s.src='/vendor/pdfjs/pdf.min.js';s.onload=()=>{root.pdfjsLib.GlobalWorkerOptions.workerSrc='/vendor/pdfjs/pdf.worker.min.js';ok(root.pdfjsLib)};s.onerror=()=>fail(new Error('pdf'));document.head.append(s)})
 }

 function mountTempo(opts){
  const r=shell(opts),cfg=opts.cfg,ind=indMap(cfg.indicators);let cnis=null;
  const today=todayISO(),rid=Math.random().toString(36).slice(2,7);
  const grid=el('div','t30x'),main=el('div','t30x-main'),side=el('aside','t30x-side');grid.append(main,side);r.append(grid);
  const unit=(id,label,max,suffix)=>{const w=el('label','t30x-unit'),i=el('input');i.type='number';i.min='0';i.max=String(max);i.inputMode='numeric';i.id=id;i.setAttribute('aria-label',label);const sp=el('span',null,suffix);w.append(i,sp);return [w,i]};
  const setYM=(a,m,total)=>{a.value=String(Math.floor(total/12));m.value=String(total%12)};
  const readYM=(a,m)=>{const x=a.value===''?null:+a.value,y=m.value===''?0:+m.value;return x===null||!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||y>11?null:x*12+y};
  // ---------- formulário (coluna principal)
  const form=el('form','t30-form t30x-card');form.noValidate=true;
  form.append(el('h2',null,'Seus dados'));
  const sx=el('fieldset','t30x-seg');sx.append(el('legend',null,'Sexo, para aplicar as regras de cada grupo'));
  const segs=el('div','t30x-segs');
  [['F','Mulher'],['M','Homem']].forEach(([v,t])=>{const lb=el('label','t30x-pill'),rd=el('input');rd.type='radio';rd.name='sx'+rid;rd.value=v;lb.append(rd,el('span',null,t));segs.append(lb)});sx.append(segs);form.append(sx);
  const bl=el('label','t30x-field',null),bi=el('input');bi.type='date';bi.max=today;bl.append(el('span',null,'Data de nascimento'),bi);form.append(bl);
  const g1=el('div','t30x-group');g1.append(el('b',null,'Tempo de contribuição até hoje'));const r1=el('div','t30x-row');const [hAw,hA]=unit('a'+rid,'Anos de contribuição até hoje',80,'anos'),[hMw,hM]=unit('b'+rid,'Meses de contribuição até hoje',11,'meses');r1.append(hAw,hMw);g1.append(r1);form.append(g1);
  const g2=el('div','t30x-group');g2.append(el('b',null,'Tempo de contribuição até '+toBR(cfg.reformDate)));const r2=el('div','t30x-row');const [rAw,rA]=unit('c'+rid,'Anos de contribuição até a data de referência',80,'anos'),[rMw,rM]=unit('d'+rid,'Meses de contribuição até a data de referência',11,'meses');r2.append(rAw,rMw);g2.append(r2,el('small',null,'Se você ainda não contribuía nessa data, deixe 0 e 0.'));form.append(g2);
  const go=el('button','btn','Calcular quanto falta');go.type='submit';form.append(go);
  const out=el('div','t30-out t30x-out');out.setAttribute('role','status');out.setAttribute('aria-live','polite');
  main.append(form,out);
  form.addEventListener('submit',e=>{
   e.preventDefault();out.replaceChildren();
   const err=t=>{out.append(el('p','t30-err',t))};
   const sex=(form.querySelector('input[type=radio]:checked')||{}).value;
   if(!sex){err('Escolha o grupo (mulher ou homem).');return}
   if(!parseDate(bi.value)||bi.value>today||ageMonths(bi.value,today)>120*12){err('Informe uma data de nascimento válida.');return}
   const ct=readYM(hA,hM),c19=readYM(rA,rM);
   if(ct===null||c19===null){err('Informe os tempos de contribuição (anos de 0 a 80 e meses de 0 a 11).');return}
   if(c19>ct){err('O tempo até '+toBR(cfg.reformDate)+' não pode ser maior que o tempo até hoje.');return}
   const res=tempoCalc({sex,birth:bi.value,contribTodayM:ct,contrib2019M:c19},cfg,today);
   const hero=el('div','t30x-hero');
   if(res.best){const b=res.best;hero.append(el('small',null,'Regra mais próxima'),el('h3',null,b.name),el('p','t30x-big',b.months===0?'Pelos dados informados, os requisitos já estariam cumpridos.':'Faltam cerca de '+fmtMonths(b.months)),el('p','t30x-sub',b.months===0?'Confirme os detalhes com a equipe.':'Por volta de '+toBR(b.date)+', contribuindo sem interrupção.'))}
   else hero.append(el('small',null,'Resultado'),el('h3',null,'Nenhuma regra é alcançada nos próximos 60 anos'),el('p','t30x-sub','Pelos dados informados e mantendo a contribuição. Converse com a equipe para avaliar outras possibilidades.'));
   out.append(hero);
   const top=el('div','t30-stats t30x-chips');[[fmtMonths(res.ageToday),'Idade hoje'],[fmtMonths(ct),'Contribuição hoje'],[res.ptsToday.toFixed(1).replace('.',','),'Pontos hoje (idade + tempo)']].forEach(([v,l])=>{const d=el('div','t30-stat');d.append(el('b',null,v),el('span',null,l));top.append(d)});out.append(top);
   if(res.acquired)out.append(el('p','t30-note','Você já tinha o tempo mínimo em '+toBR(cfg.reformDate)+'. Pode haver direito adquirido às regras anteriores: vale conversar com a equipe.'));
   out.append(el('h3','t30x-h3','Cada regra, uma a uma'));
   const ol=el('ol','t30-ms');
   res.rules.forEach(rl=>{
    const st=rl.na?'past':rl.months===null?'past':rl.months===0?'today':'open';
    const li=el('li','t30-m t30-'+st+(res.best&&res.best.id===rl.id?' t30-best':''));
    const left=el('div','t30x-rl');left.append(el('b',null,rl.name),el('small',null,rl.req));
    li.append(left,el('span','t30-left',rl.na?rl.naReason:rl.months===null?'Não alcançada em 60 anos':rl.months===0?'Já cumpre':'Faltam cerca de '+fmtMonths(rl.months)+' (≈ '+toBR(rl.date)+')'));
    ol.append(li)});
   out.append(ol);
   out.append(el('p','t30-note','Estimativa informativa: o INSS confere vínculos, carência e pendências. Pode haver regra mais vantajosa, direito adquirido ou tempo especial, rural, de professor ou de servidor que esta ferramenta não calcula, e o valor do benefício não é estimado.'));
   cta(out,opts,'tempo de contribuição '+fmtMonths(ct)+'; '+(res.best?'regra mais próxima: '+res.best.name:'nenhuma regra alcançada em 60 anos'))
  });
  // ---------- leitura do CNIS (coluna lateral)
  if(cfg.cnis){
   const cb=el('div','t30-cnis t30x-card');
   const hd=el('div','t30x-hd');hd.append(el('h2',null,'Ler o meu CNIS'),el('span','t30x-opt','opcional'));cb.append(hd);
   cb.append(el('p','t30-safe','A leitura acontece no seu aparelho: o arquivo não é enviado a nenhum servidor, nada fica guardado e, ao fechar a página, tudo some. Nunca peçaremos CPF, senha do gov.br, documentos ou dados bancários. Use apenas o PDF que você mesmo baixou do Meu INSS.'));
   const drop=el('div','t30-drop');drop.setAttribute('tabindex','-1');
   const pick=el('button','btn','Escolher o PDF do CNIS');pick.type='button';
   const fi=el('input');fi.type='file';fi.accept='application/pdf,.pdf';fi.hidden=true;
   const ex=el('button',null,'Ver com um exemplo fictício');ex.type='button';
   drop.append(el('p','t30-dz','Arraste o PDF para cá'),pick,ex,fi);cb.append(drop);
   const msg=el('p','t30-msg');msg.setAttribute('role','status');msg.setAttribute('aria-live','polite');cb.append(msg);
   const res=el('div','t30-cnis-res');cb.append(res);
   const say=(t,err)=>{msg.textContent=t;msg.className='t30-msg'+(err?' t30-err':'')};
   const show=(parsed,meta)=>{
    res.replaceChildren();
    if(!parsed.periods.length){say('Não consegui identificar períodos com data de início e fim neste PDF. O extrato pode ser de outro tipo, o PDF pode ser uma imagem ou ter outro formato. Preencha a calculadora manualmente.',true);return}
    say('');
    const merged=mergePeriods(parsed.periods,null),m19=mergePeriods(parsed.periods,cfg.reformDate);
    const mt=daysToMonths(totalDays(merged)),m2=daysToMonths(totalDays(m19)),car=carencia(merged);cnis={mt,m2};
    const gr=el('div','t30-stats');[[fmtMonths(mt),'Tempo total lido'],[fmtMonths(m2),'Até '+toBR(cfg.reformDate)],[car+' meses','Carência aproximada'],[String(parsed.periods.length),'Vínculos identificados']].forEach(([v,l])=>{const d=el('div','t30-stat');d.append(el('b',null,v),el('span',null,l));gr.append(d)});res.append(gr);
    const ov=parsed.periods.length-merged.length,op=parsed.periods.filter(p=>p.open).length;
    res.append(el('p','t30-note','Leitura de '+meta.pages+(meta.pages===1?' página':' páginas')+(ov>0?' · '+ov+(ov===1?' sobreposição fundida':' sobreposições fundidas')+' (cada dia contado uma vez)':' · sem sobreposições')+(op?' · '+op+(op===1?' vínculo sem data de fim, contado até hoje':' vínculos sem data de fim, contados até hoje'):'')+'.'));
    const use=el('button','btn','Usar estes tempos na calculadora');use.type='button';use.addEventListener('click',()=>{setYM(hA,hM,mt);setYM(rA,rM,m2);form.scrollIntoView({block:'center',behavior:'smooth'});say('Tempos do CNIS preenchidos. Informe o sexo e a data de nascimento e calcule.')});
    res.append(use);
    res.append(el('h3','t30x-h3','Períodos identificados'));
    const ul=el('ul','t30-periods');parsed.periods.forEach(p=>{const li=el('li');li.append(el('b',null,p.origem),el('span',null,toBR(p.start)+' a '+(p.open?'hoje (sem data de fim)':toBR(p.end))+' · '+fmtMonths(daysToMonths(daysBetween(p.start,p.end)+1))));ul.append(li)});res.append(ul);
    res.append(el('h3','t30x-h3','Pontos de atenção no extrato'));
    const fl=el('ul','t30-flags');
    Object.keys(parsed.indicators).forEach(c=>{const li=el('li');li.append(el('code',null,c),el('span',null,parsed.indicators[c]));fl.append(li)});
    parsed.unknown.forEach(c=>{const li=el('li');li.append(el('code',null,c),el('span',null,'Indicador encontrado no extrato, sem tradução aqui. Confira a legenda do próprio CNIS ou converse com a equipe.'));fl.append(li)});
    if(op){const li=el('li');li.append(el('code',null,'ABERTO'),el('span',null,'Há vínculo sem data de saída. Se você já saiu desse emprego, o INSS pode exigir comprovação do fim do vínculo.'));fl.append(li)}
    if(!fl.children.length)fl.append(el('li',null,'Nenhum indicador conhecido foi encontrado no texto lido. Isso não significa que o CNIS esteja perfeito: salários e períodos fora do extrato não aparecem.'));
    res.append(fl);
    res.append(el('h3','t30x-h3','O que esta leitura não alcançou'));
    const nf=el('ul','t30-flags t30x-plain');['Salários mês a mês: o valor do benefício não é estimado.','Tempo especial, rural ou de professor não é identificado a partir do CNIS.','Trabalho sem registro, carnês não lançados e períodos de outro regime não aparecem e podem aumentar o seu tempo.'].forEach(t=>nf.append(el('li',null,t)));res.append(nf);
    const clr=el('button',null,'Apagar esta leitura');clr.type='button';clr.addEventListener('click',()=>{cnis=null;res.replaceChildren();fi.value='';say('Leitura apagada.')});res.append(clr)
   };
   const handle=file=>{
    if(!file)return;
    if(file.type&&file.type!=='application/pdf'&&!/\.pdf$/i.test(file.name)){say('Este arquivo não parece ser um PDF. Baixe o extrato do CNIS em PDF no Meu INSS.',true);return}
    if(file.size>25*1024*1024){say('O arquivo é muito grande. Use o PDF do extrato do CNIS.',true);return}
    say('Lendo o PDF no seu aparelho…');
    loadPdfJs().then(lib=>file.arrayBuffer().then(buf=>lib.getDocument({data:buf,isEvalSupported:false,disableFontFace:true}).promise)).then(async pdf=>{
     const lines=[];for(let i=1;i<=pdf.numPages&&i<=60;i++){const pg=await pdf.getPage(i);const tc=await pg.getTextContent();lines.push(...groupPdfItems(tc.items))}
     show(parseCnis(lines,today,ind),{pages:Math.min(pdf.numPages,60)})
    }).catch(()=>say('Não foi possível ler este PDF. Ele pode estar protegido por senha ou danificado, ou o leitor não carregou. Baixe novamente o extrato no Meu INSS ou preencha a calculadora manualmente.',true))
   };
   pick.addEventListener('click',()=>fi.click());fi.addEventListener('change',e=>handle(e.target.files[0]));
   ['dragenter','dragover'].forEach(n=>drop.addEventListener(n,e=>{e.preventDefault();drop.classList.add('drag')}));
   ['dragleave','drop'].forEach(n=>drop.addEventListener(n,e=>{e.preventDefault();drop.classList.remove('drag')}));
   drop.addEventListener('drop',e=>handle(e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0]));
   ex.addEventListener('click',()=>{const t=today.split('-').reverse().join('/');show(parseCnis(['EXTRATO PREVIDENCIARIO - CNIS (EXEMPLO FICTICIO)','1 123.45678.90-1 INDUSTRIA ALFA LTDA Empregado 01/03/1989 31/07/1998 PEXT','2 123.45678.90-1 COMERCIO BETA S.A. Empregado 01/09/1998 30/06/2010','3 123.45678.90-1 CONTRIBUINTE INDIVIDUAL Contribuinte Individual 01/01/2008 31/12/2009 IREC-LC123','4 123.45678.90-1 TRANSPORTES GAMA LTDA Empregado 01/08/2010 '+t+' PSC-MEN-SM-EC103 IREM-INDPEND'],today,ind),{pages:1});say('Exemplo fictício: pessoa inventada, com sobreposição proposital. Nenhum dado real foi usado.')});
   side.append(cb)
  }else grid.classList.add('t30x-solo')
 }
 function mount(opts){return {prazo:mountPrazo,acidente:mountQuiz,bpc:mountBpc,tempo:mountTempo}[opts.kind](opts)}

 root.Tools30=Object.assign({mount},api)
})(typeof window!=='undefined'?window:globalThis);
