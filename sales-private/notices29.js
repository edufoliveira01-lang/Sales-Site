(()=>{
 const tpls=[...document.querySelectorAll('template[data-n29]')];if(!tpls.length)return;
 const mobile=matchMedia('(max-width:760px)').matches;
 const ICON={
  info:'<path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8h.01M11 11.5h1V17"/>',
  attention:'<path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7.5v5.5M12 16.5h.01"/>',
  warning:'<path d="M12 3.5l9.5 16.5h-19zM12 10v4.5M12 17.5h.01"/>',
  urgent:'<path d="M12 3l8 3v6c0 4.5-3.2 7.5-8 9-4.8-1.5-8-4.5-8-9V6zM12 8v5M12 16h.01"/>'
 };
 const LABEL={info:'Informação',attention:'Atenção',warning:'Advertência',urgent:'Aviso urgente'};
 const store=sess=>{try{return sess?sessionStorage:localStorage}catch{return null}};
 const get=(sess,k)=>{try{return store(sess)?.getItem(k)}catch{return null}};
 const set=(sess,k,v)=>{try{store(sess)?.setItem(k,v)}catch{}};
 const eligible=t=>{
  const d=t.dataset;
  if((d.device==='mobile'&&!mobile)||(d.device==='desktop'&&mobile))return false;
  if(d.test)return true;
  const key='sa_n29_'+d.id;
  if(d.freq==='always')return true;
  if(d.freq==='session')return get(true,key)!==d.version;
  const raw=get(false,key);if(!raw)return true;
  try{const o=JSON.parse(raw);if(o.v!==d.version)return true;if(d.freq==='once')return false;return Date.now()-o.t>Number(d.days)*864e5}catch{return true}
 };
 const remember=d=>{
  if(d.test)return;const key='sa_n29_'+d.id;
  if(d.freq==='session')set(true,key,d.version);
  else if(d.freq!=='always')set(false,key,JSON.stringify({v:d.version,t:Date.now()}))
 };
 const build=t=>{
  const d=t.dataset,fmt=d.format,kind=d.kind,el=document.createElement(fmt==='popup'?'dialog':'aside');
  el.className='n29 n29-'+fmt+' n29-'+kind;el.setAttribute('aria-labelledby','n29h-'+d.id);
  if(fmt!=='popup'){el.setAttribute('role',kind==='urgent'?'alert':'region')}
  const inner=document.createElement('div');inner.className='n29-in';
  inner.innerHTML='<span class="n29-ico" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false">'+ICON[kind]+'</svg></span><div class="n29-txt"><small class="n29-kind">'+LABEL[kind]+'</small></div>';
  const txt=inner.querySelector('.n29-txt'),frag=t.content.cloneNode(true),h=frag.querySelector('.n29-h');
  h.id='n29h-'+d.id;txt.append(h,frag.querySelector('.n29-b'));
  const btn=frag.querySelector('.n29-btn');if(btn)txt.append(btn);
  const x=document.createElement('button');x.type='button';x.className='n29-x';x.setAttribute('aria-label','Fechar comunicado');
  x.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  el.append(inner,x);return el
 };
 const bannerOffset=el=>{document.documentElement.style.setProperty('--n29h',(el?el.offsetHeight:0)+'px')};
 const show=t=>{
  const d=t.dataset,el=build(t),x=el.querySelector('.n29-x');let timer,hover=false,hold=false,prev=document.activeElement,done=false;
  const closeIt=()=>{
   if(done)return;done=true;clearTimeout(timer);remember(d);
   if(el.tagName==='DIALOG'&&el.open)el.close();el.remove();
   if(d.format==='banner'){document.documentElement.style.removeProperty('--n29h');removeEventListener('resize',fit)}
   if(d.format==='popup'&&prev&&prev.focus)try{prev.focus({preventScroll:true})}catch{}
  };
  const fit=()=>bannerOffset(el);
  if(d.format==='popup'){
   document.body.append(el);el.showModal();
   el.addEventListener('cancel',e=>{e.preventDefault();closeIt()});
   el.addEventListener('click',e=>{if(e.target===el)closeIt()});
  }else if(d.format==='banner'){
   document.body.prepend(el);requestAnimationFrame(fit);addEventListener('resize',fit);
  }else document.body.append(el);
  x.onclick=closeIt;
  el.querySelector('.n29-btn')?.addEventListener('click',()=>remember(d));
  const secs=Number(d.duration);
  if(secs>0){
   // O foco inicial do diálogo não conta; só o foco que a pessoa move depois dele.
   setTimeout(()=>{el.addEventListener('focusin',()=>hold=true);el.addEventListener('focusout',()=>hold=false)},0);
   const arm=()=>{timer=setTimeout(()=>{if(hover||hold)arm();else closeIt()},secs*1000)};
   arm();const box=el.querySelector('.n29-in');box.addEventListener('pointerenter',()=>hover=true);box.addEventListener('pointerleave',()=>hover=false)
  }
 };
 const schedule=t=>{
  const d=t.dataset,mode=d.delay,v=Number(d.delayValue);
  if(d.test||mode==='load'){show(t);return}
  if(mode==='seconds'){setTimeout(()=>show(t),v*1000);return}
  if(mode==='scroll'){
   const check=()=>{const h=document.documentElement.scrollHeight-innerHeight;if(h<=0||scrollY/h*100>=v){removeEventListener('scroll',check);show(t)}};
   addEventListener('scroll',check,{passive:true});check()
  }
 };
 const testing=tpls.filter(t=>t.dataset.test);
 const pool=(testing.length?testing:tpls).filter(eligible);
 for(const fmt of ['popup','banner','card']){
  const best=pool.filter(t=>t.dataset.format===fmt).sort((a,b)=>Number(b.dataset.priority)-Number(a.dataset.priority))[0];
  if(best)schedule(best)
 }
})();
