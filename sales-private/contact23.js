(()=>{
 const page=location.pathname;
 let started=false,completed=false;
 window.track24=()=>{
 const q=new URLSearchParams(location.search);
 if(!window.salesStats23||q.has('teste')||!['utm_source','utm_medium','utm_campaign'].some(x=>q.has(x)))return;
 const parts=['utm_source','utm_medium','utm_campaign'].map(k=>q.get(k)||'');
 const code=parts.every(x=>/^[a-z0-9_-]{1,40}$/.test(x))?parts.join('/'):'';
 window.tracking24=fetch('/campanha',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code}),keepalive:true}).catch(()=>{});
 };
 window.track24();
 const emit=kind=>{
 if(!window.salesStats23||window.top!==window||new URLSearchParams(location.search).has('teste'))return;
 fetch('/acao',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({kind,page})}).catch(()=>{});
 };
 const startOnce=()=>{if(!started){started=true;emit('Triagem iniciada')}};
 const finish=()=>{startOnce();if(!completed){completed=true;emit('Triagem concluída')}};
 document.addEventListener('click',e=>{
 const a=e.target.closest('a');if(!a)return;
 if(a.hostname==='wa.me'){emit('WhatsApp');if(a.closest('#guide23'))finish()}
 else if(a.protocol==='tel:')emit('Telefone');
 else if(a.hostname==='www.google.com'&&a.pathname.startsWith('/maps/'))emit('Mapa');
 else if(a.id==='callback23'){finish();try{sessionStorage.setItem('sa_origin',location.pathname)}catch{}}
 });
 const group=document.querySelector('#guide23');
 if(group){
 const [goal,mode,time,sit]=group.querySelectorAll('select'),wa=group.querySelector('a'),back=group.querySelector('#callback23');
 const dec=group.querySelector('#decDate29'),unk=group.querySelector('#decUnknown29'),decBox=group.querySelector('#dec29'),err=group.querySelector('#decErr29'),copy=group.querySelector('#copy29');
 const today=new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);dec.max=today;
 const base=wa.href;
 function update(){
 const sIdx=sit.selectedIndex;decBox.hidden=!(sIdx===3||sIdx===4);
 dec.disabled=unk.checked;if(unk.checked)dec.value='';
 const future=!!dec.value&&dec.value>today;err.textContent=future?'A data da decisão não pode ser futura.':'';
 const msg='Olá! Gostaria de '+goal.value+' sobre '+group.dataset.area+'. Prefiro atendimento '+mode.value+' e retorno '+time.value+'.'+(sIdx>0?' Minha situação: '+sit.value+'.':'');
 group.querySelector('output').textContent=msg;
 wa.href=base+'?text='+encodeURIComponent(msg);
 back.href='/#retorno-'+mode.selectedIndex+'-'+time.selectedIndex+'-'+sIdx;
 try{if(decBox.hidden||unk.checked||!dec.value||future)sessionStorage.removeItem('sa_decisao');else sessionStorage.setItem('sa_decisao',dec.value)}catch{}
 }
 copy.onclick=async()=>{const t=group.querySelector('output').textContent;try{await navigator.clipboard.writeText(t);copy.textContent='Resumo copiado'}catch{copy.textContent='Selecione e copie o texto acima'}setTimeout(()=>copy.textContent='Copiar resumo',2500)};
 group.onchange=()=>{startOnce();update()};update();
 const floating=document.querySelector('.float17');
 if(floating)floating.href=base+'?text='+encodeURIComponent('Olá! Gostaria de orientação sobre '+group.dataset.area+'.');
 }
 const request=document.querySelector('#request');
 if(request){
 const m=location.hash.match(/^#retorno-([01])-([012])(?:-([0-5]))?$/);
 if(m){
 request.elements.kind.value=+m[1]?'Consulta presencial':'Consulta online';
 request.elements.subject.value=['Sem preferência','Manhã','Tarde'][+m[2]];
 request.elements.kind.dispatchEvent(new Event('change'));
 request.dataset.channel='Guia de atendimento';
 if(m[3]&&request.elements.situation){request.elements.situation.selectedIndex=+m[3];request.elements.situation.dispatchEvent(new Event('change'));try{const d=sessionStorage.getItem('sa_decisao');if(d&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&request.elements.decision)request.elements.decision.value=d}catch{}}
 history.replaceState(null,'',location.pathname+location.search+'#retorno');
 request.scrollIntoView({block:'center'});
 }
 }
})();

(()=>{
 const prep=document.querySelector('#prep25');if(!prep)return;
 const count=()=>{const n=prep.querySelectorAll('input:checked').length;
 prep.querySelector('output').textContent=n+' de '+prep.querySelectorAll('input').length+' itens marcados'};
 prep.addEventListener('change',count);count();
 prep.querySelector('button').onclick=()=>window.print()
})();
