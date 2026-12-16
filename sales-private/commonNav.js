(function commonNav(){
 const menu=document.querySelector('#menu'),nav=document.querySelector('#nav'),bar=document.querySelector('#progress');
 for(const a of nav.querySelectorAll('a'))if(a.pathname!=='/'&&(location.pathname===a.pathname||location.pathname.startsWith(a.pathname+'/'))){a.classList.add('active');a.setAttribute('aria-current','page')}
 const open=v=>{nav.classList.toggle('open',v);menu.setAttribute('aria-expanded',v)};
 menu.onclick=()=>open(!nav.classList.contains('open'));
 document.addEventListener('click',e=>{if(!menu.contains(e.target))open(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){open(false);menu.focus()}});
 function tick(){bar.style.transform='scaleX('+Math.max(0,Math.min(1,scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)))+')'}
 addEventListener('scroll',tick,{passive:true});tick()
})();