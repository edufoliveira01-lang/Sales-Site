(()=>{
 const page=location.pathname;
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
 document.addEventListener('click',e=>{
 const a=e.target.closest('a');if(!a)return;
 if(a.hostname==='wa.me')emit('WhatsApp');
 else if(a.protocol==='tel:')emit('Telefone');
 else if(a.hostname==='www.google.com'&&a.pathname.startsWith('/maps/'))emit('Mapa');
 else if(a.id==='callback23'){emit('Triagem');try{sessionStorage.setItem('sa_origin',location.pathname)}catch{}}
 });
 const group=document.querySelector('#guide23');
 if(group){
 const [goal,mode,time]=group.querySelectorAll('select'),wa=group.querySelector('a'),back=group.querySelector('#callback23');
 const base=wa.href;
 function update(){
 const msg='Olá! Gostaria de '+goal.value+' sobre '+group.dataset.area+'. Prefiro atendimento '+mode.value+' e retorno '+time.value+'.';
 group.querySelector('output').textContent=msg;
 wa.href=base+'?text='+encodeURIComponent(msg);
 back.href='/#retorno-'+mode.selectedIndex+'-'+time.selectedIndex;
 }
 group.onchange=update;update();
 const floating=document.querySelector('.float17');
 if(floating)floating.href=base+'?text='+encodeURIComponent('Olá! Gostaria de orientação sobre '+group.dataset.area+'.');
 }
 const request=document.querySelector('#request');
 if(request){
 const m=location.hash.match(/^#retorno-([01])-([012])$/);
 if(m){
 request.elements.kind.value=+m[1]?'Consulta presencial':'Consulta online';
 request.elements.subject.value=['Sem preferência','Manhã','Tarde'][+m[2]];
 request.elements.kind.dispatchEvent(new Event('change'));
 request.dataset.channel='Guia de atendimento';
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
