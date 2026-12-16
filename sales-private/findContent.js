(function findContent(){
 const box=document.querySelector('#siteQuery'),list=document.querySelector('#results'),entries=[...list.querySelectorAll('a')],label=document.querySelector('#hits');
 const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 const norm=s=>clean(s).replace(/auxilio doenca/g,'incapacidade').replace(/aposentar|aposentadorias?/g,'aposentadoria').replace(/golpes?|fraudes?/g,'seguranca');
 const data=entries.map(a=>({a,title:norm(a.querySelector('h2').textContent),text:norm(a.textContent+' '+a.dataset.index)}));
 function update(){
 const q=norm(box.value),terms=q.split(' ').filter(t=>t&&!['a','o','e','de','do','da','me','no','na','para','com'].includes(t));
 let matches=0;
 for(const row of data){
 const score=terms.every(t=>row.text.includes(t))?1+terms.filter(t=>row.title.includes(t)).length+(row.title.includes(q)?4:0):0;
 row.a.hidden=!score;row.score=score;if(score)matches++
 }
 const ordered=[...data].sort((x,y)=>y.score-x.score);if(ordered.some((row,i)=>row.a!==list.children[i]))list.replaceChildren(...ordered.map(row=>row.a));
 label.textContent=matches?(matches===1?'1 resultado':matches+' resultados'):'Nenhum resultado. Tente outro termo ou entre em contato.';
 }
 box.oninput=update;
 for(const b of document.querySelectorAll('.suggest button'))b.onclick=()=>{box.value=b.dataset.term;update();box.focus()};
 update()
})();