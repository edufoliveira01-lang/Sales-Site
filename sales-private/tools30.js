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
  return {...readCnisFields(lines,todayIso),periods,indicators:found,unknown:Object.keys(unknown).slice(0,8)}
 }
 // Apenas valores identificados por rótulo. Não inferir pelo nome do titular ou da mãe.
 function readCnisFields(lines,todayIso){
  const births=new Set(),sexes=new Set();
  const rows=lines.map(s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim().toUpperCase());
  for(let i=0;i<rows.length;i++){
   const row=rows[i];
   if(/\b(?:DEPENDENTE|DEPENDENTES|REPRESENTANTE|PROCURADOR)\b/.test(row))continue;
   const next=rows[i+1]||'';
   const birthLabel=/\b(?:(?:DATA|DT)\.?\s*(?:DE\s*)?)?NASC(?:IMENTO|\.)?\s*[:–-]?\s*/g;
   for(const m of row.matchAll(birthLabel)){
    const rest=row.slice(m.index+m[0].length);
    const val=rest||next;
    const d=val.match(/^(\d{1,2})\s*[.\/-]\s*(\d{1,2})\s*[.\/-]\s*(\d{4})\b/);
    if(!d||(!rest&&/\d{2}\/\d{2}\/\d{4}/.test(val.slice(d[0].length))))continue;
    const iso=d[3]+'-'+pad(+d[2])+'-'+pad(+d[1]);
    if(parseDate(iso)&&iso<todayIso&&ageMonths(iso,todayIso)<=120*12)births.add(iso)
   }
   for(const m of row.matchAll(/\bSEXO\b(?: DO (?:SEGURADO|TITULAR))?\s*[:–-]?\s*/g)){
    const val=row.slice(m.index+m[0].length)||next;
    const sex=val.match(/^(FEMININO|FEM|MASCULINO|MASC|F|M)\b(?!\s*[/|]\s*(?:F|M)\b)/);
    if(sex)sexes.add(sex[1][0])
   }
  }
  const unique=set=>set.size===1?[...set][0]:'';
  return {birth:unique(births),sex:unique(sexes)}
 }
 function parseBirth(lines,todayIso){return readCnisFields(lines,todayIso).birth}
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
 const api2={toBR,parseBR,ageMonths,fmtMonths,tempoCalc,groupPdfItems,parseCnis,parseBirth,readCnisFields,mergePeriods,totalDays,daysToMonths,carencia,SUGGESTED,indMap};
 const api=Object.assign({addPeriod,daysBetween,milestones,quiz,parseMoney,money,bpc,parseDate,fmtBR,fmtISO},api2);
 if(typeof module!=='undefined'&&module.exports){module.exports=api;return}
 // ---------- componentes (navegador)
 const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
 const todayISO=()=>{const p=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo'}).format(new Date());return p};
 function cta(box,opts,summary,label='Falar pelo WhatsApp',message=''){
  const old=box.querySelector('.t30-cta');if(old)old.remove();
  if(!opts.whats)return;
  const a=el('a','btn t30-cta',label);a.target='_blank';a.rel='noopener';
  // a mensagem nunca leva datas, rendas ou respostas digitadas: só o nome da ferramenta e a categoria do resultado
  a.href='https://wa.me/55'+opts.whats+'?text='+encodeURIComponent(message||'Olá! Usei a ferramenta "'+opts.cfg.title+'" no site'+(summary?' ('+summary+')':'')+' e gostaria de orientação.');
  box.append(a);return a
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
 // Feedback local. A cor vem sempre acompanhada de um símbolo e texto.
 const motion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth';
 function reveal(node){
  node.tabIndex=-1;node.focus({preventScroll:true});
  const rect=node.getBoundingClientRect();
  if(rect.top<90||rect.bottom>innerHeight-24)node.scrollIntoView({block:'start',behavior:motion()})
 }
 function signal(tone,text){
  const bar=el('div','signal38');
  bar.setAttribute('aria-live','polite');
  const paths={info:'M12 11v5 M12 7.5v.1',good:'M7 12l3.5 3.5L17 9',warn:'M12 7v5l3 2',bad:'M12 7v6 M12 16v.1'};
  const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');
  icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('aria-hidden','true');
  const title=el('strong');bar.append(icon,title);
  bar.update=(key,label)=>{
   if(bar.dataset.tone!==key){
    bar.dataset.tone=key;
    const path=document.createElementNS(icon.namespaceURI,'path');
    path.setAttribute('d',paths[key]);icon.replaceChildren(path)
   }
   if(title.textContent!==label)title.textContent=label
  };
  bar.update(tone,text);return bar
 }
 function mountPrazo(opts){
  const {r,f,out}=solo(opts,'Sua data');
  const id='t30d'+Math.random().toString(36).slice(2,7);
  const lab=el('label','t30x-field',null);lab.htmlFor=id;const lt=el('span',null,'Data da decisão ou da carta do INSS');
  const inp=el('input');inp.type='date';inp.id=id;inp.max=todayISO();
  const btn=el('button','btn','Calcular os prazos');btn.type='submit';
  const status=signal('info','Informe a data para calcular');
  const problem=()=>!parseDate(inp.value)||inp.value>todayISO()?'Informe uma data válida que não seja futura.':
   daysBetween(inp.value,todayISO())>365*15?'Para datas com mais de 15 anos, converse com a equipe.':'';
  lab.append(lt,inp);f.append(lab,status,btn);
  inp.oninput=()=>{
   out.replaceChildren();
   if(!inp.value)status.update('info','Informe a data para calcular');
   else if(problem())status.update('bad',problem());
   else status.update('good','Data válida para o cálculo')
  };
  f.addEventListener('submit',e=>{
   e.preventDefault();out.replaceChildren();
   if(problem()){status.update('bad',problem());inp.focus();return}
   const t=todayISO();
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
   const today=list.some(m=>m.status==='today'),past=list.some(m=>m.status==='past');
   out.append(signal(today?'warn':past?'bad':'good',today?'Há uma data marcada para hoje':past?'Uma ou mais datas já passaram':'As datas calculadas ainda estão por vir'),ol);
   reveal(out);
   if(opts.cfg.resultNote)out.append(el('p','t30-note',opts.cfg.resultNote));
   cta(out,opts,list.some(m=>m.status==='open'||m.status==='today')?'há prazo em aberto':'prazos já passaram')
  })
 }
 function mountQuiz(opts){
  const qs=opts.cfg.questions,ans=qs.map(()=>null),{f,out}=solo(opts,'');
  const head=el('div','progress38'),count=el('h2'),percent=el('span'),track=el('div'),fill=el('i');
  track.append(fill);head.append(count,percent,track);
  const state=signal('info','Selecione uma opção'),body=el('div'),nav=el('div','actions38');
  const prev=el('button','back38','Voltar'),next=el('button','btn');
  prev.type='button';next.type='submit';nav.append(prev,next);
  f.replaceChildren(head,body,state,nav);
  const hint='Toque ou clique em uma opção para avançar.';
  let i=0,timer;
  function cancel(){clearTimeout(timer);timer=null}
  function update(){
   const done=ans.filter(a=>a!==null).length,pct=Math.round(done*100/qs.length)+'%';
   percent.textContent=pct;fill.style.width=pct;
   next.hidden=ans[i]===null;nav.hidden=prev.hidden&&next.hidden;
   if(ans[i]===null)state.update('info',hint);
   else state.update('good',done===qs.length?'Tudo respondido':'Resposta marcada')
  }
  function show(index,focus=true){
   cancel();i=index;f.hidden=false;out.replaceChildren();
   count.textContent='Pergunta '+(i+1)+' de '+qs.length;
   prev.hidden=i===0;next.textContent=i===qs.length-1?'Ver resultado':'Continuar';
   const q=qs[i],fs=el('fieldset','t30-q'),choices=el('div','choices38');
   if(q.options.every(o=>o.label.length<=9))choices.classList.add('short38');
   fs.append(el('legend',null,q.text));
   if(q.help)fs.append(el('small',null,q.help));
   q.options.forEach((o,j)=>{
    const lb=el('label','t30-opt'),rd=el('input');rd.type='radio';rd.name='q'+i;rd.value=String(j);rd.checked=ans[i]===j;
    // As setas do teclado percorrem as opções sem mudar a pergunta.
    let pointer=false;
    lb.addEventListener('pointerdown',()=>{pointer=true});
    rd.addEventListener('change',()=>{if(!timer){ans[i]=j;update()}});
    rd.addEventListener('click',e=>{
     if(!pointer&&!e.detail)return;
     pointer=false;
     cancel();ans[i]=j;update();next.hidden=true;nav.hidden=prev.hidden;
     timer=setTimeout(()=>{if(f.isConnected)f.requestSubmit()},420)
    });
    rd.addEventListener('keydown',e=>{
     cancel();update();
     if(e.key==='Enter'&&rd.checked){e.preventDefault();f.requestSubmit()}
    });
    lb.append(rd,el('span',null,o.label));choices.append(lb)
   });
   fs.append(choices);body.replaceChildren(fs);update();
   if(focus){f.setAttribute('aria-label',count.textContent+'. '+q.text);reveal(f)}
  }
  prev.onclick=()=>show(i-1);
  f.addEventListener('submit',e=>{
   e.preventDefault();cancel();
   if(ans[i]===null){state.update('bad','Escolha uma resposta para continuar.');body.querySelector('input').focus();return}
   if(i<qs.length-1){show(i+1);return}
   const res=quiz(ans,qs);
   if(res==='incomplete'){show(ans.indexOf(null));return}
   const t=opts.cfg.results[res],box=el('div','t30-res t30-res-'+res);
   const badge=signal(res==='missing'?'warn':res,res==='good'?'Indícios favoráveis':res==='bad'?'Ponto de atenção':'Faltam informações');
   box.append(badge,el('h3',null,t.title),el('p',null,t.text));f.hidden=true;out.append(box);
   if(res==='good'){
    const panel=el('div','consult39');
    const doc=qs.findIndex(q=>q.text==='Você tem um laudo ou relatório médico que descreve as limitações após o acidente?');
    const answer=doc<0?'':qs[doc].options[ans[doc]].label;
    const tip=answer==='Sim'?'Tenha o laudo em mãos. Um especialista pode ajudar a identificar como as limitações descritas afetam as tarefas do seu trabalho.':
     answer==='Não'?'Conte quais tarefas ficaram mais difíceis depois do acidente. A equipe pode orientar você sobre quais documentos reunir.':
     'Conte o que mudou no seu trabalho após o acidente. Um especialista pode ajudar a identificar quais documentos explicam essas dificuldades.';
    panel.append(el('h3',null,answer==='Sim'?'Como usar seu laudo na análise?':answer==='Não'?'Por onde começar sem um laudo?':'Quais documentos vale separar?'),el('p',null,tip));
    const link=cta(panel,opts,'','Conversar com um especialista no WhatsApp','Olá! Fiz o teste de auxílio-acidente no site e gostaria de conversar com um especialista sobre meu caso. Quais documentos devo separar?');
    if(link)panel.append(el('small',null,'Você pode revisar a mensagem antes de enviar. As respostas do teste não são enviadas.'));
    out.append(panel)
   }else{
    const link=cta(out,opts,'',res==='missing'?'Tirar dúvidas com a equipe no WhatsApp':'Ainda tenho dúvidas sobre meu caso','Olá! Fiz o teste de auxílio-acidente no site e gostaria de esclarecer uma dúvida.');
    if(link)link.className='t30-cta quiet39'
   }
   const actions=el('div','actions38'),review=el('button','back38','Rever respostas'),reset=el('button','back38','Refazer teste');
   review.onclick=()=>show(0);reset.onclick=()=>{ans.fill(null);show(0)};
   actions.append(review,reset);out.append(actions);reveal(out)
  });
  show(0,false)
 }
 function mountBpc(opts){
  const cfg=opts.cfg;const {f,out}=solo(opts,'Quem mora na casa');
  if(cfg.includeNote)f.append(el('p','t30-note',cfg.includeNote));
  const wrap=el('div','t30-people'),status=signal('info','Informe a renda mensal');
  const add=el('button','t30x-add','+ Adicionar pessoa da casa');add.type='button';
  const inputs=()=>[...wrap.querySelectorAll('input')];
  const income=i=>/^(?:R\$\s*)?(?:\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)$/.test(i.value.trim())?parseMoney(i.value):null;
  function update(){
   out.replaceChildren();const all=inputs(),empty=all.filter(i=>!i.value.trim()).length;
   add.disabled=all.length>=12;
   all.forEach((i,j)=>{i.previousSibling.textContent='Renda mensal da pessoa '+(j+1)+' (R$)'});
   if(all.some(i=>i.value.trim()&&income(i)===null))status.update('bad','Confira os valores. Use o formato 1.200,00.');
   else if(empty)status.update(all.length===1?'info':'warn','Preencha cada renda ou digite 0 se não houver.');
   else status.update('good',all.length===1?'Renda preenchida':all.length+' rendas preenchidas')
  }
  function row(){
   const group=el('div','person38'),lb=el('label','t30x-field'),i=el('input');
   i.type='text';i.inputMode='decimal';i.placeholder='0,00';i.autocomplete='off';lb.append(el('span'),i);group.append(lb);
   if(wrap.childElementCount){
    const del=el('button','remove38','Remover');del.type='button';
    del.onclick=()=>{group.remove();update();add.focus()};group.append(del)
   }
   wrap.append(group);update();return i
  }
  row();wrap.oninput=update;add.onclick=()=>{if(!add.disabled)row().focus()};
  const btn=el('button','btn','Calcular');btn.type='submit';
  f.append(wrap,add,status,btn);
  f.addEventListener('submit',e=>{
   e.preventDefault();out.replaceChildren();
   const vals=inputs().map(income);
   if(vals.includes(null)){status.update('bad','Informe a renda de cada pessoa. Use 0 se não houver renda.');inputs()[vals.indexOf(null)].focus();return}
   const c=bpc(vals,cfg);
   const tb=el('ul','t30-calc');
   [['Pessoas na casa',String(c.people)],['Renda total',money(c.total)],['Renda por pessoa',money(c.per)],['Referência ('+cfg.fractionNum+'/'+cfg.fractionDen+' do salário mínimo de '+money(Math.round(parseFloat(cfg.minWage.value)*100))+', vigente desde '+fmtBR(parseDate(cfg.minWage.since))+')',money(c.limit)]].forEach(([a,b])=>{const li=el('li');li.append(el('span',null,a+': '),el('b',null,b));tb.append(li)});
   const t=cfg.results[c.under?'under':'over'];const box=el('div','t30-res t30-res-'+(c.under?'good':'missing'));box.append(el('h3',null,t.title),el('p',null,t.text));
   out.append(signal(c.under?'good':'warn',money(c.per)+' por pessoa · '+(c.under?'Dentro da referência':'Acima da referência')),tb,box);
   reveal(out);
   cta(out,opts,c.under?'resultado: abaixo da referência':'resultado: acima da referência')
  })
 }

 function loadPdfJs(){
  if(root.pdfjsLib)return Promise.resolve(root.pdfjsLib);
  return new Promise((ok,fail)=>{const s=document.createElement('script');s.src='/vendor/pdfjs/pdf.min.js';s.onload=()=>{root.pdfjsLib.GlobalWorkerOptions.workerSrc='/vendor/pdfjs/pdf.worker.min.js';ok(root.pdfjsLib)};s.onerror=()=>fail(new Error('pdf'));document.head.append(s)})
 }

 function mountTempo(opts){
  const r=shell(opts),cfg=opts.cfg,ind=indMap(cfg.indicators);
  const today=todayISO(),rid=Math.random().toString(36).slice(2,7);
  const grid=el('div','t30x t30x-solo'),main=el('div','t30x-main'),card=el('div','t30w t30x-card');main.append(card);grid.append(main);r.append(grid);
  const order=cfg.cnis?['src','data','res']:['data','res'],names={src:'Seu tempo',data:'Seus dados',res:'Resultado'};
  const st={cnis:null,manual:false,birth:'',sex:'',ct:null,c19:null,first:true};
  const unit=(id,label,max,suffix,val)=>{const w=el('label','t30x-unit'),i=el('input');i.type='number';i.min='0';i.max=String(max);i.inputMode='numeric';i.id=id;i.setAttribute('aria-label',label);if(val!==undefined&&val!==null)i.value=String(val);w.append(i,el('span',null,suffix));return [w,i]};
  const readYM=(a,m)=>{const x=a.value===''?null:+a.value,y=m.value===''?0:+m.value;return x===null||!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||y>11?null:x*12+y};
  const view=id=>{
   card.replaceChildren();
   const ol=el('ol','t30w-steps');ol.setAttribute('aria-label','Etapas');
   order.forEach((k,i)=>{const li=el('li',k===id?'on':order.indexOf(id)>i?'done':'');if(k===id)li.setAttribute('aria-current','step');li.append(el('i',null,String(i+1)),el('span',null,names[k]));ol.append(li)});
   card.append(ol);
   const h=PANELS[id]();h.setAttribute('tabindex','-1');
   if(!st.first){h.focus({preventScroll:true});card.scrollIntoView({block:'start',behavior:motion()})}st.first=false
  };
  const back=(id,txt)=>{const b=el('button','t30w-back',txt||'← Voltar');b.type='button';b.addEventListener('click',()=>view(id));return b};
  const PANELS={
   // ---------- etapa 1: de onde vem o tempo
   src(){
    const h=el('h2',null,'Como você quer informar o seu tempo?');card.append(h);
    const row=el('div','t30w-opts');
    const drop=el('div','t30-drop t30w-opt');
    const pick=el('button','btn','Ler o meu CNIS');pick.type='button';
    const fi=el('input');fi.type='file';fi.accept='application/pdf,.pdf';fi.hidden=true;
    drop.append(el('b',null,'Tenho o CNIS em PDF'),el('p','t30-dz','É o jeito mais rápido: lemos o seu tempo e a data de nascimento por você.'),pick,fi);
    const ex=el('button','t30w-link','Ver com um exemplo fictício');ex.type='button';
    const mn=el('div','t30w-opt');const mb=el('button','btn t30w-alt','Digitar o meu tempo');mb.type='button';
    mn.append(el('b',null,'Eu mesmo digito'),el('p',null,'Se você já sabe quantos anos e meses contribuiu.'),mb);
    row.append(drop,mn);card.append(row);
    card.append(el('p','t30-safe','Tudo acontece no seu aparelho: o PDF não é enviado nem guardado. Nunca pedimos CPF, senha do gov.br ou dados bancários.'));
    const msg=el('p','t30-msg');msg.setAttribute('role','status');msg.setAttribute('aria-live','polite');card.append(msg,ex);
    const say=(t,err)=>{msg.replaceChildren();if(t)msg.append(signal(err?'bad':'info',t));msg.className='t30-msg'+(err?' t30-err':'')};
    const accept=(parsed,meta)=>{
     if(!card.contains(drop))return;
     if(!parsed.periods.length){say('Não consegui identificar períodos neste PDF. Ele pode ser de outro tipo ou uma imagem. Tente de novo ou digite o seu tempo.',true);return}
     const merged=mergePeriods(parsed.periods,null),m19=mergePeriods(parsed.periods,cfg.reformDate);
     st.cnis={mt:daysToMonths(totalDays(merged)),m2:daysToMonths(totalDays(m19)),n:parsed.periods.length,over:parsed.periods.length-merged.length,open:parsed.periods.filter(p=>p.open).length,parsed,pages:meta.pages};
     st.manual=false;st.birth=parsed.birth;st.sex=parsed.sex;view('data')
    };
    let reading=0;
    const handle=file=>{
     if(!file)return;
     const attempt=++reading;
     if(file.type&&file.type!=='application/pdf'&&!/\.pdf$/i.test(file.name)){say('Este arquivo não parece ser um PDF. Baixe o extrato do CNIS em PDF no Meu INSS.',true);return}
     if(file.size>25*1024*1024){say('O arquivo é muito grande. Use o PDF do extrato do CNIS.',true);return}
     say('Lendo o PDF no seu aparelho…');
     loadPdfJs().then(lib=>file.arrayBuffer().then(buf=>lib.getDocument({data:buf,isEvalSupported:false,disableFontFace:true}).promise)).then(async pdf=>{
      const lines=[];for(let i=1;i<=pdf.numPages&&i<=60;i++){const pg=await pdf.getPage(i);const tc=await pg.getTextContent();lines.push(...groupPdfItems(tc.items))}
      if(attempt!==reading)return;
      const parsed=parseCnis(lines,today,ind);accept(parsed,{pages:Math.min(pdf.numPages,60)})
     }).catch(()=>attempt===reading&&say('Não foi possível ler este PDF. Ele pode ter senha ou estar danificado. Baixe de novo no Meu INSS ou digite o seu tempo.',true))
    };
    pick.addEventListener('click',()=>fi.click());fi.addEventListener('change',e=>handle(e.target.files[0]));
    ['dragenter','dragover'].forEach(n=>drop.addEventListener(n,e=>{e.preventDefault();drop.classList.add('drag')}));
    ['dragleave','drop'].forEach(n=>drop.addEventListener(n,e=>{e.preventDefault();drop.classList.remove('drag')}));
    drop.addEventListener('drop',e=>handle(e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0]));
    mb.addEventListener('click',()=>{st.cnis=null;st.sex='';st.birth='';st.ct=null;st.c19=null;st.manual=true;view('data')});
    ex.addEventListener('click',()=>{const t=today.split('-').reverse().join('/');const lines=['EXTRATO PREVIDENCIARIO - CNIS (EXEMPLO FICTICIO)','Data de nascimento: 20/05/1967  Sexo: Masculino','1 123.45678.90-1 INDUSTRIA ALFA LTDA Empregado 01/03/1989 31/07/1998 PEXT','2 123.45678.90-1 COMERCIO BETA S.A. Empregado 01/09/1998 30/06/2010','3 123.45678.90-1 CONTRIBUINTE INDIVIDUAL Contribuinte Individual 01/01/2008 31/12/2009 IREC-LC123','4 123.45678.90-1 TRANSPORTES GAMA LTDA Empregado 01/08/2010 '+t+' PSC-MEN-SM-EC103 IREM-INDPEND'];const parsed=parseCnis(lines,today,ind);accept(parsed,{pages:1})});
    return h
   },
   // ---------- etapa 2: dados
   data(){
    const h=el('h2',null,st.cnis?'Confirme os seus dados':'Conte o seu tempo');card.append(h);
    const form=el('form','t30-form');form.noValidate=true;
    let hA,hM,rA,rM;
    if(st.cnis){
     const ok=el('div','t30w-found');ok.append(el('span','t30w-tick','✓'),el('div',null));
     ok.lastChild.append(el('b',null,'Lemos o seu CNIS: '+fmtMonths(st.cnis.mt)+' de contribuição'),el('small',null,st.cnis.n+(st.cnis.n===1?' vínculo encontrado':' vínculos encontrados')+(st.cnis.over>0?'; períodos ao mesmo tempo contam uma vez só':'')+'.'));
     form.append(ok)
    }else{
     const g1=el('div','t30x-group');g1.append(el('b',null,'Quanto tempo você já contribuiu até hoje?'));const r1=el('div','t30x-row');let w1,w2;[w1,hA]=unit('a'+rid,'Anos de contribuição até hoje',80,'anos',st.ct===null?'':Math.floor(st.ct/12));[w2,hM]=unit('b'+rid,'Meses de contribuição até hoje',11,'meses',st.ct===null?'':st.ct%12);r1.append(w1,w2);g1.append(r1);form.append(g1);
     const g2=el('div','t30x-group');g2.append(el('b',null,'E até '+toBR(cfg.reformDate)+'?'));const r2=el('div','t30x-row');let w3,w4;[w3,rA]=unit('c'+rid,'Anos de contribuição até a data de referência',80,'anos',st.c19===null?'':Math.floor(st.c19/12));[w4,rM]=unit('d'+rid,'Meses de contribuição até a data de referência',11,'meses',st.c19===null?'':st.c19%12);r2.append(w3,w4);g2.append(r2,el('small',null,'Se você ainda não contribuía nessa data, deixe 0 e 0.'));form.append(g2)
    }
    const sx=el('fieldset','t30x-seg');sx.append(el('legend',null,'Sexo para a simulação'));
    const segs=el('div','t30x-segs');
    [['F','Mulher'],['M','Homem']].forEach(([v,t])=>{const lb=el('label','t30x-pill'),rd=el('input');rd.type='radio';rd.name='sx'+rid;rd.value=v;rd.checked=st.sex===v;lb.append(rd,el('span',null,t));segs.append(lb)});sx.append(segs);form.append(sx);
    const bl=el('label','t30x-field',null),bi=el('input');bi.type='date';bi.max=today;bi.value=st.birth||'';bl.append(el('span',null,'Data de nascimento'),bi);form.append(bl);
    if(st.cnis){
     const {birth,sex}=st.cnis.parsed;
     const hint=el('small','t30-note');
     const updateHint=()=>{
      const selected=form.querySelector('input[type=radio]:checked')?.value;
      if(!selected||!bi.value){
       hint.textContent=!selected&&!bi.value?'Selecione o sexo e informe sua data de nascimento.':!selected?'Selecione o sexo para completar a simulação.':'Informe sua data de nascimento.';
      }else{
       hint.textContent=selected===sex&&bi.value===birth?'Sexo e data de nascimento preenchidos pelo CNIS. Confira antes de calcular.':'Confira os dados antes de calcular.'
      }
     };
     hint.setAttribute('aria-live','polite');hint.style.display='block';hint.style.marginTop='6px';form.querySelector('.t30w-found div').append(hint);
     form.addEventListener('input',updateHint);updateHint()
    }
    const progress=signal('info','Complete seus dados');
    const er=el('p','t30-err');er.setAttribute('role','alert');er.hidden=true;form.append(progress,er);
    function refresh(){
     progress.hidden=false;er.hidden=true;
     if(!st.cnis){
      const ct=readYM(hA,hM),old=readYM(rA,rM);
      if(ct===null||old===null||!hA.validity.valid||!rA.validity.valid)return progress.update('info','Confira o tempo de contribuição');
      if(old>ct)return progress.update('bad','O tempo anterior supera o total informado.')
     }
     if(!segs.querySelector(':checked'))return progress.update('info','Selecione o sexo para a simulação');
     if(!bi.value)return progress.update('info','Informe sua data de nascimento');
     if(!parseDate(bi.value)||bi.value>today||ageMonths(bi.value,today)>120*12)return progress.update('bad','Confira a data de nascimento');
     progress.update('good','Dados preenchidos. Confira antes de calcular.')
    }
    form.addEventListener('input',refresh);refresh();
    const go=el('button','btn','Ver o resultado');go.type='submit';form.append(go);
    const nav=el('div','t30w-nav');nav.append(back(cfg.cnis?'src':'data',cfg.cnis?'← Trocar a forma de informar':'')) ;
    if(!cfg.cnis)nav.replaceChildren();
    card.append(form);if(cfg.cnis)card.append(nav);
    form.addEventListener('submit',e=>{
     e.preventDefault();const bad=t=>{progress.hidden=true;er.replaceChildren(signal('bad',t));er.hidden=false};
     const sex=(form.querySelector('input[type=radio]:checked')||{}).value;
     if(!sex){bad('Escolha mulher ou homem.');return}
     if(!parseDate(bi.value)||bi.value>today||ageMonths(bi.value,today)>120*12){bad('Informe uma data de nascimento válida.');return}
     if(st.cnis){st.ct=st.cnis.mt;st.c19=st.cnis.m2}
     else{const ct=readYM(hA,hM),c19=readYM(rA,rM);
      if(ct===null||c19===null||!hA.validity.valid||!rA.validity.valid){bad('Informe o tempo de contribuição: anos de 0 a 80 e meses de 0 a 11.');return}
      if(c19>ct){bad('O tempo até '+toBR(cfg.reformDate)+' não pode ser maior que o tempo até hoje.');return}
      st.ct=ct;st.c19=c19}
     st.sex=sex;st.birth=bi.value;view('res')
    });
    return h
   },
   // ---------- etapa 3: resultado
   res(){
    const res=tempoCalc({sex:st.sex,birth:st.birth,contribTodayM:st.ct,contrib2019M:st.c19},cfg,today);
    const h=el('h2',null,'Seu resultado');card.append(h);
    const out=el('div','t30-out t30x-out estimate32');out.setAttribute('role','status');
    const list=el('ol','t30-ms rules32');
    list.setAttribute('aria-label','Comparação das regras por tempo estimado');
    const rank=r=>r.na?722:r.months??721;
    const ordered=[...res.rules].sort((a,b)=>rank(a)-rank(b));
    if(!res.best){
     const empty=el('div','t30x-hero');
     empty.append(el('h3',null,'Nenhuma regra é alcançada nos próximos 60 anos'),el('p','t30x-sub','Converse com a equipe para avaliar outras possibilidades.'));
     out.append(empty)
    }
    for(const rule of ordered){
     if(rule===res.best){
      const hero=el('li','t30x-hero t30-best');
      const tied=ordered.some(r=>r!==rule&&r.months===rule.months);
      hero.append(el('small',null,tied?'Uma das regras mais próximas':'Regra mais próxima'),el('h3',null,rule.name));
      if(rule.months===0){
       hero.append(el('p','ready32','Pelos dados informados, os requisitos já estariam cumpridos.'),el('p','t30x-sub','Confirme os detalhes com a equipe.'))
      }else{
       const when=el('p','t30x-sub','Previsão para ');
       when.append(el('strong',null,toBR(rule.date)),', se continuar contribuindo sem interrupção.');
       hero.append(el('p','time32',fmtMonths(rule.months)),el('p','remaining32','Tempo restante estimado'),when)
      }
      list.append(hero);
      continue
     }
     const row=el('li','rule32');
     const name=el('div','name32',rule.name);
     const available=!rule.na&&rule.months!==null;
     if(available&&rule.months>0)name.append(el('small',null,'Previsão para '+toBR(rule.date)));
     const value=rule.na?'Não se aplica':!available?'Não alcançada em 60 anos':rule.months===0?'Já cumpriria os requisitos':fmtMonths(rule.months);
     row.append(name,el('span',available?'duration32':'muted32',value));
     list.append(row)
    }
    out.append(list);
    if(res.acquired)out.append(el('p','t30-note','Você já tinha o tempo mínimo em '+toBR(cfg.reformDate)+'. Pode haver direito adquirido às regras anteriores. Vale conversar com a equipe.'));
    if(st.cnis){
     const p=st.cnis.parsed,fl=[];
     Object.keys(p.indicators).forEach(c=>fl.push(p.indicators[c]));
     if(p.unknown.length)fl.push('O extrato tem marcações que esta ferramenta não explica. A equipe pode conferir.');
     if(st.cnis.open)fl.push('Há vínculo sem data de saída. Se você já saiu desse emprego, o INSS pode pedir comprovação.');
     if(fl.length){out.append(el('h3','t30x-h3','Pontos para conferir no seu CNIS'));const ul=el('ul','t30-flags t30x-plain');fl.forEach(t=>ul.append(el('li',null,t)));out.append(ul)}
    }
    out.append(el('p','t30-note','É uma estimativa: o INSS confere vínculos, carência e pendências. Pode haver regra mais vantajosa (direito adquirido, tempo especial, rural ou de professor), e o valor do benefício não é calculado.'));
    cta(out,opts,'tempo de contribuição '+fmtMonths(st.ct)+'; '+(res.best?'regra mais próxima: '+res.best.name:'nenhuma regra alcançada em 60 anos'));
    const nav=el('div','t30w-nav');nav.append(back('data','← Corrigir meus dados'));
    const again=el('button','t30w-back','Recomeçar');again.type='button';again.addEventListener('click',()=>{st.cnis=null;st.birth='';st.sex='';st.ct=null;st.c19=null;view(order[0])});nav.append(again);
    const flagged=out.querySelector('.t30-flags');
    out.prepend(signal(flagged||!res.best?'warn':'good',flagged?'Simulação concluída. Há pontos a conferir no CNIS.':!res.best?'Revise os dados da simulação':'Simulação concluída'));
    out.append(nav);card.append(out);
    return h
   }
  };
  view(order[0])
 }
 function mount(opts){return {prazo:mountPrazo,acidente:mountQuiz,bpc:mountBpc,tempo:mountTempo}[opts.kind](opts)}

 root.Tools30=Object.assign({mount},api)
})(typeof window!=='undefined'?window:globalThis);
