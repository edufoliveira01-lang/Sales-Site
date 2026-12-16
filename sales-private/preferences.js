(()=>{
 const panel=document.querySelector('#choice22'),adjust=document.querySelector('#adjust22');
 if(!panel)return;
 if(adjust)adjust.onclick=()=>{panel.hidden=false;panel.querySelector('button').focus()};
 panel.onclick=async e=>{
  if(e.target.tagName!=='BUTTON')return;
  const buttons=panel.querySelectorAll('button');buttons.forEach(b=>b.disabled=true);
  try{
   const res=await fetch('/preferencias',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({choice:e.target.value})});
   if(!res.ok)throw Error();
   window.salesStats23=e.target.value==='yes';if(window.salesStats23)window.track24?.();panel.hidden=true;
   if(adjust){adjust.textContent='Preferências salvas · Alterar';adjust.focus({preventScroll:true})}
  }catch{panel.querySelector('span').textContent='Não foi possível salvar. Tente novamente.'}
  finally{buttons.forEach(b=>b.disabled=false)}
 }
})();
