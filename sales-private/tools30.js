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
 const api={addPeriod,daysBetween,milestones,quiz,parseMoney,money,bpc,parseDate,fmtBR,fmtISO};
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
  if(opts.cfg.intro){opts.cfg.intro.split(/\n+/).forEach(p=>r.append(el('p','t30-intro',p)))}
  return r
 }
 function mountPrazo(opts){
  const r=shell(opts),f=el('form','t30-form');f.noValidate=true;
  const id='t30d'+Math.random().toString(36).slice(2,7);
  const lab=el('label',null,'Data da decisão ou da carta do INSS');lab.htmlFor=id;
  const inp=el('input');inp.type='date';inp.id=id;inp.max=todayISO();
  const btn=el('button','btn','Calcular os prazos');btn.type='submit';
  f.append(lab,inp,btn);
  const out=el('div','t30-out');out.setAttribute('role','status');out.setAttribute('aria-live','polite');
  r.append(f,out);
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
  const r=shell(opts),f=el('form','t30-form'),qs=opts.cfg.questions,ans=qs.map(()=>null);f.noValidate=true;
  qs.forEach((q,i)=>{
   const fs=el('fieldset','t30-q'),lg=el('legend',null,(i+1)+'. '+q.text);fs.append(lg);
   if(q.help)fs.append(el('small',null,q.help));
   q.options.forEach((o,j)=>{const lb=el('label','t30-opt'),rd=el('input');rd.type='radio';rd.name='q'+i;rd.value=String(j);rd.addEventListener('change',()=>{ans[i]=j});lb.append(rd,document.createTextNode(' '+o.label));fs.append(lb)});
   f.append(fs)
  });
  const btn=el('button','btn','Ver resultado');btn.type='submit';f.append(btn);
  const out=el('div','t30-out');out.setAttribute('role','status');out.setAttribute('aria-live','polite');r.append(f,out);
  f.addEventListener('submit',e=>{
   e.preventDefault();out.replaceChildren();
   const res=quiz(ans,qs);
   if(res==='incomplete'){out.append(el('p','t30-err','Responda todas as perguntas para ver o resultado.'));return}
   const t=opts.cfg.results[res];const box=el('div','t30-res t30-res-'+res);box.append(el('h3',null,t.title),el('p',null,t.text));out.append(box);
   cta(out,opts,res==='good'?'resultado: vale analisar':res==='bad'?'resultado: provavelmente não se enquadra':'resultado: faltam informações')
  })
 }
 function mountBpc(opts){
  const r=shell(opts),cfg=opts.cfg,f=el('form','t30-form');f.noValidate=true;
  if(cfg.includeNote)r.append(el('p','t30-note',cfg.includeNote));
  const wrap=el('div','t30-people');let n=0;
  const row=()=>{n++;const lb=el('label',null,'Renda mensal da pessoa '+n+' (R$)'),i=el('input');i.type='text';i.inputMode='decimal';i.placeholder='0,00';i.setAttribute('autocomplete','off');lb.append(i);wrap.append(lb)};
  row();
  const add=el('button',null,'Adicionar pessoa da casa');add.type='button';add.addEventListener('click',()=>{if(n<12)row();if(n>=12)add.disabled=true});
  const btn=el('button','btn','Calcular');btn.type='submit';
  f.append(wrap,add,btn);
  const out=el('div','t30-out');out.setAttribute('role','status');out.setAttribute('aria-live','polite');r.append(f,out);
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
 function mount(opts){return {prazo:mountPrazo,acidente:mountQuiz,bpc:mountBpc}[opts.kind](opts)}
 root.Tools30=Object.assign({mount},api)
})(typeof window!=='undefined'?window:globalThis);
