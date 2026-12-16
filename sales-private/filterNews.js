(function filterNews(){
 let cat='',box=document.querySelector('.listing .find input'),buttons=[...document.querySelectorAll('.filters button')];
 const info=document.createElement('div');
 info.className='matches27';
 info.innerHTML='<span role="status"></span><button type="button" hidden>Limpar filtros</button>';
 document.querySelector('.listing .tools').after(info);
 info.lastChild.onclick=()=>{box.value='';buttons[0].click();box.focus()};
 const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 function apply(){let n=0;for(const a of document.querySelectorAll(".magazine .story")){let ok=(!cat||a.dataset.cat.trim().toLowerCase()===cat.trim().toLowerCase())&&norm(a.textContent+" "+(a.dataset.tags||'')).includes(norm(box.value.trim()));a.hidden=!ok;a.classList.toggle('lead',ok&&!n);if(ok)n++}document.querySelector('#empty').hidden=n>0;
 info.firstChild.textContent=n+(n===1?' publicação':' publicações');
 info.lastChild.hidden=!cat&&!box.value.trim()}
 const url=new URL(location.href),initial=url.searchParams.get('categoria');
 function select(b){cat=b===buttons[0]?'':b.textContent;buttons.forEach(x=>x.setAttribute('aria-pressed',x===b));apply()}
 buttons.forEach(b=>b.onclick=()=>{select(b);if(cat)url.searchParams.set('categoria',cat);else url.searchParams.delete('categoria');history.replaceState(null,'',url)});
 new MutationObserver(apply).observe(document.querySelector('.magazine'),{childList:true,subtree:true,characterData:true});
 box.oninput=apply;select(buttons.slice(1).find(b=>b.textContent===initial)||buttons[0])
})();