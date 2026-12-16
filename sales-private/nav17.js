(function nav17(){
 const header=document.querySelector('header'),nav=document.querySelector('#nav'),menu=document.querySelector('#menu');
 if(!nav)return;
 const toggles=[...nav.querySelectorAll('button')];
 function close(except){
 for(const b of toggles)if(b!==except){b.setAttribute('aria-expanded','false');b.nextElementSibling.hidden=true}
 }
 function fit(){
 const mobile=matchMedia('(max-width:1050px)').matches;
 if(!mobile){
 header.classList.remove('collapsed17');
 const available=header.querySelector('.wrap').clientWidth;
 const needed=[...nav.parentElement.children].filter(e=>e!==menu).reduce((n,x)=>n+x.scrollWidth,0);
 header.classList.toggle('collapsed17',needed+44>available)
 }else header.classList.remove('collapsed17');
 menu.hidden=!nav.childElementCount
 }
 for(const b of toggles)b.onclick=e=>{
 e.stopPropagation();close(b);const show=b.nextElementSibling.hidden;
 b.setAttribute('aria-expanded',String(show));b.nextElementSibling.hidden=!show;
 const sub=b.nextElementSibling;sub.classList.remove('right17');
 if(show&&sub.getBoundingClientRect().right>innerWidth-12)sub.classList.add('right17')
 };
 document.addEventListener('click',()=>close());
 document.addEventListener('focusin',e=>{if(!nav.contains(e.target))close()});
 nav.addEventListener('keydown',e=>{
 if(e.key==='Escape'){const b=toggles.find(x=>!x.nextElementSibling.hidden);if(b){e.stopPropagation();close();b.focus()}}
 });
 fit();window.addEventListener('resize',fit);document.fonts?.ready.then(fit)
})();