/* Central de segurança: verificador de número (V29.4). Núcleo puro + componente.
   Usado no site e na prévia do painel. Todo texto vem da configuração e entra na página por textContent. */
(function(root){
 'use strict';
 const ICONS={
  'shield-check':'M12 3l8 3v6c0 4.5-3.2 7.5-8 9-4.8-1.5-8-4.5-8-9V6zM8.5 12l2.5 2.5L15.5 9.5',
  'shield-alert':'M12 3l8 3v6c0 4.5-3.2 7.5-8 9-4.8-1.5-8-4.5-8-9V6zM12 8v5M12 16h.01',
  'shield-question':'M12 3l8 3v6c0 4.5-3.2 7.5-8 9-4.8-1.5-8-4.5-8-9V6zM9.8 9.6a2.3 2.3 0 1 1 3.3 2c-.7.4-1.1.9-1.1 1.6M12 16.2h.01',
  'shield-x':'M12 3l8 3v6c0 4.5-3.2 7.5-8 9-4.8-1.5-8-4.5-8-9V6zM9.5 9.5l5 5M14.5 9.5l-5 5',
  'check':'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 12l3 3 5-6',
  'alert':'M12 3.5l9.5 16.5h-19zM12 10v4.5M12 17.5h.01',
  'info':'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8h.01M11 11.5h1V17',
  'phone':'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z',
  'whatsapp':'M4 20l1.3-4A8 8 0 1 1 8 18.7zM9 9.5c0 3 2.5 5.5 5.5 5.5M9 9.5l1-1M14.5 15l1-1',
  'flag':'M5 21V4M5 4h11l-2 4 2 4H5',
  'block':'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM5.6 5.6l12.8 12.8',
  'camera':'M4 8h3l1.5-2h7L17 8h3v11H4zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
  'lock':'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3M12 15v2',
  'clock':'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',
  'eye':'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  'x':'M6 6l12 12M18 6L6 18'
 };
 const ICON_NAMES={'shield-check':'Escudo com confirmação','shield-alert':'Escudo de alerta','shield-question':'Escudo com interrogação','shield-x':'Escudo com X','check':'Confirmação','alert':'Alerta','info':'Informação','phone':'Telefone','whatsapp':'WhatsApp','flag':'Bandeira (denunciar)','block':'Proibido','camera':'Câmera (print)','lock':'Cadeado','clock':'Relógio','eye':'Olho','x':'Fechar'};
 const GLYPH={'shield-check':'M82 106l20 21 37-43','shield-alert':'M110 78v38M110 134h.01','shield-question':'M94 92a16 16 0 1 1 25 13c-6 4-9 8-9 15M110 140h.01','shield-x':'M90 86l40 40M130 86l-40 40'};
 const ACTIONS={none:'Sem botão',call:'Ligar para o telefone fixo oficial',whatsapp:'Abrir o WhatsApp oficial',report:'Relatar contato suspeito (formulário)',again:'Verificar outro número',link:'Abrir uma página do site'};
 const TONES={neutral:'Neutro (azul e dourado)',ok:'Verde (confirmado)',alert:'Vermelho (alerta)'};
 // ---------- núcleo puro
 function onlyDigits(v){return String(v||'').replace(/\D/g,'')}
 function national(v){let d=onlyDigits(v);if(d.length>11&&d.startsWith('55'))d=d.slice(2);if(d.length>11)d=d.slice(0,11);if(d.length>10&&d[2]!=='9')d=d.slice(0,10);return d}
 function isComplete(d){return d.length>=10&&(d[2]==='9'?d.length===11:d.length===10)}
 function maskPhone(v){
  const d=national(v);if(!d)return '';
  if(d.length<3)return '('+d;
  const area=d.slice(0,2),rest=d.slice(2),mobile=rest[0]==='9',cut=mobile?5:4;
  return '('+area+') '+(rest.length<=cut?rest:rest.slice(0,cut)+'-'+rest.slice(cut))
 }
 function format(d){d=national(d);return d.length>=10?maskPhone(d):d}
 function dl(a,b){ // Damerau-Levenshtein (com transposição)
  const n=a.length,m=b.length,t=[];for(let i=0;i<=n;i++){t[i]=[i];}for(let j=0;j<=m;j++)t[0][j]=j;
  for(let i=1;i<=n;i++)for(let j=1;j<=m;j++){
   const c=a[i-1]===b[j-1]?0:1;t[i][j]=Math.min(t[i-1][j]+1,t[i][j-1]+1,t[i-1][j-1]+c);
   if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])t[i][j]=Math.min(t[i][j],t[i-2][j-2]+1)
  }
  return t[n][m]
 }
 function classify(input,officials,similarity){
  const d=national(input);
  if(!d)return {state:'idle'};
  if(!isComplete(d))return {state:'incomplete',digits:d};
  const list=officials.filter(o=>o&&o.n);
  const hit=list.find(o=>o.n===d);
  if(hit)return {state:'official',digits:d,match:hit,distance:0};
  let best=null;
  for(const o of list){
   const full=dl(d,o.n),last8=dl(d.slice(-8),o.n.slice(-8)),score=Math.min(full,last8===0?1:last8+1);
   if(!best||score<best.score)best={o,score,full,last8}
  }
  const limit=Math.max(0,Math.min(3,similarity==null?2:similarity));
  if(best&&limit>0&&(best.full<=limit||(best.last8<=Math.max(0,limit-1)&&limit>1)||best.last8===0))return {state:'lookalike',digits:d,match:best.o,distance:best.full};
  return {state:'unknown',digits:d,match:best?best.o:(list[0]||null),distance:best?best.full:null}
 }
 function fill(text,vars){return String(text||'').replace(/\{(numero|oficial|tipo|fixo)\}/g,(m,k)=>vars[k]!=null?vars[k]:'')}
 const api={ICONS,ICON_NAMES,ACTIONS,TONES,onlyDigits,national,isComplete,maskPhone,format,dl,classify,fill};
 if(typeof module!=='undefined'&&module.exports){module.exports=api;return}
 // ---------- componente (navegador)
 const NS='http://www.w3.org/2000/svg';
 const svg=(name,cls)=>{const s=document.createElementNS(NS,'svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.setAttribute('focusable','false');if(cls)s.setAttribute('class',cls);const p=document.createElementNS(NS,'path');p.setAttribute('d',ICONS[name]||ICONS.info);s.append(p);return s};
 const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
 function artSvg(shield){
  const s=document.createElementNS(NS,'svg');s.setAttribute('viewBox','0 0 220 220');s.setAttribute('class','v29-shield');s.setAttribute('aria-hidden','true');s.setAttribute('fill','none');
  s.innerHTML='<circle class="v29-ring" cx="110" cy="110" r="106" stroke-dasharray="2 9"/><circle class="v29-circle" cx="110" cy="110" r="92"/><path class="v29-body" d="M110 37Q135 55 171 61V106Q171 149 110 184Q49 149 49 106V61Q85 55 110 37Z"/><path class="v29-line" d="M110 51Q134 67 159 70V106Q159 144 110 170Q61 144 61 106V70Q86 67 110 51Z"/><path class="v29-glyph" d="'+(GLYPH[shield]||GLYPH['shield-check'])+'"/>';
  return s
 }
 function mount(opts){
  const cfg=opts.cfg,off=opts.official,art=opts.art,card=opts.card;
  const officials=[];
  const add=(n,type)=>{n=national(n);if(/^[1-9]\d{9,10}$/.test(n))officials.push({n,type})};
  add(off.fixed,'fixed');add(off.whats,'whats');(Array.isArray(off.extra)?off.extra:String(off.extra||'').split(',')).forEach(x=>add(x,'extra'));
  const fixedLabel=off.fixed?format(off.fixed):'';
  const typeName=t=>(cfg.types&&cfg.types[t])||'';
  card.classList.add('v29-card');art&&art.classList.add('v29-art');
  card.querySelector('.v29-box')?.remove();
  const box=el('div','v29-box');
  const form=el('form','v29-form');form.noValidate=true;
  const id='v29i'+Math.random().toString(36).slice(2,8);
  const lab=el('label','v29-lab',cfg.inputLabel);lab.htmlFor=id;
  const field=el('div','v29-field');
  const input=el('input');input.id=id;input.type='tel';input.inputMode='tel';input.autocomplete='off';input.maxLength=17;input.placeholder=cfg.placeholder||'';input.setAttribute('aria-describedby',id+'r');
  const clear=el('button','v29-clear',cfg.clear);clear.type='button';clear.hidden=true;
  field.append(input,clear);
  const go=el('button','v29-go btn',cfg.verifyButton);
  form.append(lab,field,go);
  const res=el('div','v29-res');res.id=id+'r';res.setAttribute('role','status');res.setAttribute('aria-live','polite');
  const foot=el('p','v29-foot');
  const parts=String(cfg.footnote||'').split('{fixo}');
  parts.forEach((t,i)=>{foot.append(document.createTextNode(t));if(i<parts.length-1&&fixedLabel){const a=el('a',null,fixedLabel);a.href='tel:+55'+national(off.fixed);foot.append(a)}});
  const report=el('a','v29-report',cfg.reportLink);report.href='#retorno';
  report.addEventListener('click',()=>{if(opts.onReport)opts.onReport(national(input.value))});
  box.append(form,res,foot,report);card.append(box);
  let artEl=null;
  const setArt=(shield,tone)=>{
   if(!art)return;art.dataset.tone=tone;
   const n=artSvg(shield);if(artEl)artEl.replaceWith(n);else art.append(n);artEl=n
  };
  const vars=r=>({numero:r.digits?format(r.digits):'',oficial:r.match?format(r.match.n):fixedLabel,tipo:r.match?typeName(r.match.type):'',fixo:fixedLabel});
  const act=(a,v)=>{
   if(a==='call')return {href:'tel:+55'+national(off.fixed)};
   if(a==='whatsapp')return {href:'https://wa.me/55'+national(off.whats),ext:true};
   if(a==='link')return {href:v||'/'};
   return null
  };
  function button(conf,vv,kind,r){
   if(!conf||!conf.label||conf.action==='none')return null;
   const text=fill(conf.label,vv);let n;
   if(conf.action==='report'||conf.action==='again'){
    n=el('button','v29-btn '+kind);n.type='button';
    n.addEventListener('click',()=>{if(conf.action==='again'){input.value='';reset();input.focus()}else if(opts.onReport)opts.onReport(r&&r.digits||'')})
   }else{const a=act(conf.action,conf.value);if(!a)return null;n=el('a','v29-btn '+kind);n.href=a.href;if(a.ext){n.target='_blank';n.rel='noopener noreferrer'}}
   if(conf.icon)n.append(svg(conf.icon));n.append(document.createTextNode(text));return n
  }
  function show(state,r){
   r=r||{};const st=state==='idle'||state==='incomplete'?null:cfg.states[state];
   card.dataset.state=state;art&&(art.dataset.state=state);
   res.replaceChildren();
   if(!st){
    const idle=cfg.idle||{};setArt(idle.shield||'shield-check',idle.tone||'neutral');card.dataset.tone=idle.tone||'neutral';
    res.append(el('p','v29-hint',state==='incomplete'?cfg.incompleteHint:cfg.idleHint));return
   }
   const vv=vars(r);setArt(st.shield,st.tone);card.dataset.tone=st.tone;
   const blk=el('div','v29-out v29-'+st.tone);
   if(st.pill&&st.pill.text){const p=el('p','v29-pill');if(st.pill.icon)p.append(svg(st.pill.icon));p.append(document.createTextNode(fill(st.pill.text,vv)));blk.append(p)}
   if(state==='official'){blk.append(el('p','v29-num',vv.numero));const sub=[fill(st.label,vv),vv.tipo].filter(Boolean).join(' • ');if(sub)blk.append(el('p','v29-sub',sub))}
   if(st.title)blk.append(el('h4','v29-title',fill(st.title,vv)));
   if(st.body)blk.append(el('p','v29-body',fill(st.body,vv)));
   if(st.tip&&(st.tip.title||st.tip.text)){const t=el('div','v29-tip');if(st.tip.icon)t.append(svg(st.tip.icon));const tx=el('p');if(st.tip.title)tx.append(el('b',null,fill(st.tip.title,vv)+' '));tx.append(document.createTextNode(fill(st.tip.text,vv)));t.append(tx);blk.append(t)}
   if(st.steps&&st.steps.length){const ol=el('ol','v29-steps');st.steps.forEach((s,i)=>{const li=el('li');if(s.icon)li.append(svg(s.icon,'v29-si'));li.append(el('span',null,(i+1)+'. '+fill(s.text,vv)));ol.append(li)});blk.append(ol)}
   const acts=el('div','v29-acts');
   const b1=button(st.primary,vv,'v29-primary',r),b2=button(st.secondary,vv,'v29-secondary',r);
   if(b1)acts.append(b1);if(b2)acts.append(b2);
   if(st.again){const ag=el('button','v29-again',fill(st.again,vv));ag.type='button';ag.addEventListener('click',()=>{input.value='';reset();input.focus()});acts.append(ag)}
   if(acts.childNodes.length)blk.append(acts);
   if(st.note)blk.append(el('p','v29-note',fill(st.note,vv)));
   res.append(blk)
  }
  function evaluate(force){
   const r=classify(input.value,officials,cfg.similarity);
   clear.hidden=!input.value;
   if(r.state==='incomplete'&&force){show('incomplete',r);return r}
   show(r.state==='incomplete'?'incomplete':r.state,r);return r
  }
  function reset(){clear.hidden=true;show('idle')}
  input.addEventListener('input',e=>{
   const prev=input.dataset.prev||'';let digits=national(input.value);
   // apagar só a pontuação remove também o último dígito
   if(e.inputType&&e.inputType.startsWith('delete')&&national(prev)===digits&&digits.length)digits=digits.slice(0,-1);
   const caretDigits=national(input.value.slice(0,input.selectionStart||0)).length;
   const masked=maskPhone(digits);input.value=masked;input.dataset.prev=masked;
   const atEnd=(input.selectionStart||0)>=masked.length-1;
   if(!atEnd){let c=0,pos=0;for(;pos<masked.length&&c<caretDigits;pos++)if(/\d/.test(masked[pos]))c++;input.setSelectionRange(pos,pos)}
   const r=classify(masked,officials,cfg.similarity);clear.hidden=!masked;
   if(r.state==='idle')reset();else if(r.state==='incomplete')show('incomplete',r);else show(r.state,r)
  });
  form.addEventListener('submit',e=>{e.preventDefault();evaluate(true)});
  clear.addEventListener('click',()=>{input.value='';input.dataset.prev='';reset();input.focus()});
  show('idle');
  return {show,input,officials,preview(state,number){input.value=number?maskPhone(number):'';input.dataset.prev=input.value;clear.hidden=!input.value;const r=classify(input.value,officials,cfg.similarity);show(state||r.state,r)},destroy(){box.remove()}}
 }
 function attachMask(input){
  if(!input||input.dataset.v29mask)return;input.dataset.v29mask='1';input.maxLength=17;input.inputMode='tel';
  input.addEventListener('input',e=>{
   const prev=input.dataset.prev||'';let digits=national(input.value);
   if(e.inputType&&e.inputType.startsWith('delete')&&national(prev)===digits&&digits.length)digits=digits.slice(0,-1);
   const caretDigits=national(input.value.slice(0,input.selectionStart||0)).length,masked=maskPhone(digits);
   input.value=masked;input.dataset.prev=masked;
   if((input.selectionStart||0)<masked.length-1){let c=0,pos=0;for(;pos<masked.length&&c<caretDigits;pos++)if(/\d/.test(masked[pos]))c++;input.setSelectionRange(pos,pos)}
  })
 }
 root.Verify29=Object.assign({mount,attachMask},api)
})(typeof window!=='undefined'?window:globalThis);
