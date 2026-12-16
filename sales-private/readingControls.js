(function readingControls(){
 const copy=document.querySelector('#copyLink'),font=document.querySelector('#larger'),column=document.querySelector('.textColumn');
 document.querySelector('#shareWA').onclick=()=>window.open('https://wa.me/?text='+encodeURIComponent(document.title+' '+location.origin+location.pathname),'_blank','noopener,noreferrer');
 copy.onclick=async()=>{try{await navigator.clipboard.writeText(location.href);copy.textContent='Link copiado'}catch{copy.textContent=location.href}};
 font.onclick=()=>{const large=column.classList.toggle('bigger');font.setAttribute('aria-pressed',large);font.textContent=large?'Tamanho original':'Aumentar texto'};
 const parts=[...column.querySelectorAll('h2')],links=[...document.querySelectorAll('.topics a')];
 const track=()=>{let idx=0;parts.forEach((el,i)=>{if(el.getBoundingClientRect().top<innerHeight*.38)idx=i});links.forEach((el,i)=>el.classList.toggle('selected',i===idx))};
 addEventListener('scroll',track,{passive:true});track()
})();