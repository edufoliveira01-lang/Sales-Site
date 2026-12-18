<?php
function areas21($c){
 $out=[];foreach(json_decode($c['layout'],true) as $b)if($b['id']==='areas')foreach($b['items'] as $t)if($t['on'])$out[$t['slug']]=$t;return $out;
}
function lines21($v){return array_values(array_filter(array_map('trim',explode("\n",$v)),'strlen'));}
function closer28($h,$from,$tok){
 // Há um fechamento do tipo certo adiante? '*' fecha com 1 ou 3 asteriscos; '**' com 2 ou 3; os demais com 2 ou mais.
 $c=$tok[0];$n=strlen($h);$i=$from;
 while($i<$n){
  if($h[$i]!==$c){$i++;continue;}
  $j=$i;while($j<$n&&$h[$j]===$c)$j++;$run=$j-$i;
  if($c==='*'){if($tok==='*'?($run===1||$run>=3):($run===2||$run>=3))return true;}
  elseif($run>=2)return true;
  $i=$j;
 }
 return false;
}
function emph21($h){
 // Marcadores aninháveis: ** negrito, * itálico, __ sublinhado, ~~ riscado, == destaque.
 // Só abre se houver fechamento adiante; caso contrário o texto fica literal.
 $tag=['**'=>'strong','*'=>'em','__'=>'u','~~'=>'s','=='=>'mark'];
 $out='';$stack=[];$n=strlen($h);$i=0;
 while($i<$n){
  $c=$h[$i];
  if($c!=='*'&&$c!=='_'&&$c!=='~'&&$c!=='='){$out.=$c;$i++;continue;}
  $j=$i;while($j<$n&&$h[$j]===$c)$j++;$run=$j-$i;
  if($c==='*'){$lit=max(0,$run-3);$tokens=$run>=3?['**','*']:($run===2?['**']:['*']);}
  else{$lit=max(0,$run-2);$tokens=$run>=2?[$c.$c]:[];$lit=$run>=2?$lit:$run;}
  $out.=str_repeat($c,$lit);
  foreach($tokens as $tok){
   $k=array_search($tok,$stack,true);
   if($k!==false){
    $above=array_slice($stack,$k+1);
    foreach(array_reverse($above) as $m)$out.='</'.$tag[$m].'>';
    $out.='</'.$tag[$tok].'>';
    foreach($above as $m)$out.='<'.$tag[$m].'>';
    $stack=array_merge(array_slice($stack,0,$k),$above);
   }elseif(closer28($h,$j,$tok)){$out.='<'.$tag[$tok].'>';$stack[]=$tok;}
   else $out.=$tok;
  }
  $i=$j;
 }
 foreach(array_reverse($stack) as $m)$out.='</'.$tag[$m].'>';
 return preg_replace('~<(strong|em|u|s|mark)></\1>~','',$out);
}
function inline21($s){
 // Links só com https, mailto, tel ou caminho interno. O restante fica como texto.
 $keep=[];
 $h=preg_replace_callback('/\[([^\[\]\n]{1,200})\]\((https:\/\/[^\s()<>"]{4,500}|mailto:[^\s()<>"]{3,200}|tel:\+?[0-9]{8,15}|\/[A-Za-z0-9\/_\-#?=&;.%]{0,300})\)/u',function($m)use(&$keep){
  $ext=str_starts_with($m[2],'https:');$n=count($keep);
  $keep[]='<a href="'.$m[2].'"'.($ext?' target="_blank" rel="noopener noreferrer"':'').'>';$keep[]='</a>';
  return "\x01".$n."\x02".$m[1]."\x01".($n+1)."\x02";
 },esc(str_replace(["\x01","\x02"],'',$s)));
 $h=emph21($h);
 return preg_replace_callback('/\x01(\d+)\x02/',fn($m)=>$keep[(int)$m[1]]??'',$h);
}
function align28($line){
 if(preg_match('/^\{([crj])\}(.*)$/su',$line,$m))return [['c'=>'center','r'=>'right','j'=>'justify'][$m[1]],ltrim($m[2])];
 return ['',$line];
}
function sources24($k,$small=false){
 if(preg_match('/^foto-[0-9a-f]{32}$/D',$k)){
  $ws=variants29Index()[$k]??[];if(!$ws)return '';sort($ws);
  return 'srcset="'.implode(', ',array_map(fn($w)=>'/media/'.$k.'-'.$w.'.webp '.$w.'w',$ws)).', /media/'.$k.'.webp 1440w" sizes="'.($small?'(max-width:700px) 100vw, 520px':'100vw').'" ';
 }
 if(!in_array($k,['justica','arcos','escudo','folhas'],true))return '';
 return 'srcset="/media/'.$k.'-480.webp 480w, /media/'.$k.'-840.webp 840w, /media/'.$k.'.webp '.($k==='justica'?1774:1024).'w" sizes="'.($small?'(max-width:700px) 100vw, 520px':'100vw').'" ';
}
function rich21($s,$article=false){
 $r='';$list='';foreach(lines21($s) as $i=>$line){
  [$al,$line]=align28($line);
  $type=str_starts_with($line,'- ')?'ul':(preg_match('/^\d{1,2}\. /',$line)?'ol':'');
  if($type!==$list)$r.=($list?'</'.$list.'>':'').($type?'<'.$type.'>':'');$list=$type;
  $cls=$al?' class="ta28-'.$al.'"':'';
  if($article&&preg_match('~^\[\[imagem:([a-z0-9-]+)\|([^|\[\]]{1,180})\]\]$~uD',$line,$im)){
   $r.='<figure class="photo24"><img loading="lazy" decoding="async" '.sources24($im[1]).'src="/media/'.esc($im[1]).'.webp" alt="'.esc($im[2]).'"></figure>';continue;
  }
  if($type==='ul')$r.='<li>'.inline21(substr($line,2)).'</li>';
  elseif($type==='ol')$r.='<li>'.inline21(preg_replace('/^\d{1,2}\. /','',$line)).'</li>';
  elseif($line==='---')$r.='<hr>';
  elseif(str_starts_with($line,'### '))$r.='<h3'.$cls.'>'.inline21(substr($line,4)).'</h3>';
  elseif(str_starts_with($line,'## '))$r.='<h2'.$cls.' id="part'.$i.'">'.inline21(substr($line,3)).'</h2>';
  elseif(str_starts_with($line,'> '))$r.='<blockquote'.$cls.'>'.inline21(substr($line,2)).'</blockquote>';
  elseif(str_starts_with($line,'!! '))$r.='<div class="call28'.($al?' ta28-'.$al:'').'" role="note">'.inline21(substr($line,3)).'</div>';
  else $r.='<p'.$cls.'>'.inline21($line).'</p>';
 }return $r.($list?'</'.$list.'>':'');
}
function short21($s,$n){return mb_strlen($s)<=$n?$s:preg_replace('/\s+\S*$/u','',mb_substr($s,0,$n-1)).'…';}
function minutes21($p){return max(1,ceil(preg_match_all('/[\pL\pN]+/u',$p['body'])/200));}
function art21($k,$lazy=false){
 $alt=['justica'=>'Estátua da Justiça com balança dourada','escudo'=>'Escudo dourado com marca de verificação','arcos'=>'Colunas de uma fachada clássica','folhas'=>'Caneta azul e dourada sobre um documento'];
 return '<img class="art" '.sources24($k,$lazy).'width="1024"  height="510" decoding="async" '.($lazy?'loading="lazy"':'fetchpriority="high"').' src="/media/'.esc($k).'.webp" alt="'.($lazy?'':esc($alt[$k]??'')).'">';
}
function cards21($posts,$pages=false){
 $r='';foreach($posts as $p){$cat=$pages?'Página':esc($p['category']);
 $r.='<a class="story" data-tags="'.esc($p['tags24']??'').'" data-cat="'.$cat.'" href="/'.($pages?'paginas':'noticias').'/'.esc($p['slug']).'"><figure>'.art21($p['art'],true).'<span>'.$cat.'</span></figure><div><small>'.date('d/m/Y',strtotime($p['date'])).' · '.minutes21($p).' min de leitura</small><h3>'.esc($p['title']).'</h3><p>'.esc($p['summary']).'</p><u>'.($pages?'Abrir página':'Ler artigo').'</u></div></a>';
 }return $r;
}
function component21($b,$c){
 global $seed;if(!$b['on'])return '';
 $kind=$b['type'];$title=esc($b['title']??'');$body=rich21($b['body']??'');$photo='<img loading="lazy" src="/media/'.esc($b['image']??'').'.webp" alt="'.esc($b['alt']??'').'">';
 $target=$b['target']??'';$url=$target==='whats'?'https://wa.me/55'.$c['whats']:($seed['destinations'][$target][1]??(preg_match('~^/(paginas|noticias|atuacao)/[a-z0-9-]+$~D',$target)?$target:'/'));
 $content=match($kind){
 'text'=>$body,'heading'=>'<h2>'.$title.'</h2>','photo'=>$photo,'split'=>$photo.'<div><h3>'.$title.'</h3>'.$body.'</div>',
 'columns'=>'<div>'.$body.'</div><div>'.rich21($b['second']).'</div>',
 'list','steps'=>'<ol><li>'.implode('</li><li>',array_map('esc',lines21($b['body']))).'</li></ol>',
 'button'=>'<a class="cbAction" href="'.esc($url).'">'.$title.'</a>','divider'=>'<hr>',default=>'<h3>'.$title.'</h3>'.$body};
 return '<div class="cb cb-'.esc($kind).' device-'.esc($b['device']).' motion-'.esc($b['motion']).'">'.preg_replace('/ id="part\d+"/','',$content).'</div>';
}
function slides21($c,$posts){
 $out=$dots='';$i=0;$keys=explode(',',$c['slides']);$fixed=($c['interval']??'')==='fixed';
 foreach($keys as $key){
 if($fixed&&$i>=1)break;
 $intro=$key==='intro';$icon='';
 if($intro){[$title,$tag,$desc,$pic,$cta]=[$c['title'],$c['label'],$c['hero'],'justica','Falar pelo WhatsApp'];$url='https://wa.me/55'.$c['whats'].'?text='.rawurlencode('Olá! Gostaria de orientação previdenciária.');$icon='<svg class="ico"><use href="#whats"/></svg>';}
 elseif($key==='notice'){[$title,$tag,$desc,$pic,$cta]=[$c['noticeTitle'],'Comunicado do escritório',$c['noticeBody'],$c['noticeImage'],$c['noticeButton']];$url='#'.$c['noticeLink'];}
 elseif(isset($posts[substr($key,5)])){$p=$posts[substr($key,5)];[$title,$tag,$desc,$pic,$cta]=[short21($p['title'],78),$p['category'],short21($p['summary'],165),$p['art'],'Ler publicação'];$url='/noticias/'.$p['slug'];}
 else continue;
 $h=$i?'h2':'h1';
 $out.='<div class="pane '.($i?'':'active ').($intro?'institutional':'editorial').'" role="group" '.($i?'inert':'').'><div class="scene"><img '.sources24($pic).'src="/media/'.esc($pic).'.webp" alt="'.($intro?'Estátua da Justiça com balança dourada':'').'" fetchpriority="'.($i?'low':'high').'"></div><div class="wrap copy"><div class="tag">'.esc($tag).'</div><'.$h.'>'.esc($title).($intro?' <em>'.esc($c['accent']).'</em>':'').'</'.$h.'><p>'.esc($desc).'</p><a class="btn" href="'.esc($url).'">'.$icon.esc($cta).'</a></div></div>';
 $dots.='<button class="slideDot" aria-pressed="'.($i?'false':'true').'" aria-label="Exibir '.esc($title).'"><b></b></button>';$i++;
 }
 if(!$i){$c['slides']='intro';return slides21($c,$posts);}
 return '<div class="deck" data-delay="'.((int)$c['interval']*1000).'">'.$out.'</div><div class="wrap flex footHero">'.($i>1?'<div class="controls">'.$dots.'<button id="pause" aria-label="Pausar destaques"></button></div>':'').'<a class="down" href="#areas"><svg class="ico" viewBox="0 0 24 32"><rect x="4" y="2" width="16" height="28" rx="8"/><path d="M12 8v6"/></svg>Role para explorar</a></div><span class="sr" id="slideMessage" aria-live="polite"></span>';
}
function heading21($b){
 $em=$b['id']==='atendimento'?'em':'i';
 return ($b['tag']?'<div class="tag">'.esc($b['tag']).'</div>':'').'<h2>'.esc($b['heading']).' <'.$em.'>'.esc($b['accent']).'</'.$em.'></h2>';
}
function landing21($tpl,$c,$menu,$posts,$pages,$active,$extra){
 preg_match_all('/<!--block:(\w+)-->([\s\S]*?)(?=<!--block:)/',$tpl,$matches);
 $templates=array_combine($matches[1],$matches[2]);$sections='';$blocks=json_decode($c['layout'],true);
 $parts=['carousel'=>slides21($c,$posts),'pageLinks'=>'','officialList'=>officialList29($c),'toolsLinks'=>toolsLinks30(),'teamList'=>teamList29(),'officeDirections'=>officeDirections29(),'officeEmail'=>officeEmail29()];
 $links='';foreach($pages as $p)if($p['footer']==='yes')$links.='<a href="/paginas/'.esc($p['slug']).'">'.esc($p['title']).'</a>';
 if($links)$parts['pageLinks']='<div class="pageLinks"><h3>'.esc($menu['footTitle']).'</h3>'.$links.'</div>';
 foreach($blocks as $b){
 $id=$b['id'];if(!isset($active[$id]))continue;
 $items=array_values(array_filter($b['items']??[],fn($t)=>$t['on']));
 if(isset($templates[$id])){
 if($id==='faixa'){$parts['bandAction']=esc($b['action']);if(!isset($active['seguranca']))continue;}
 else{
 if($id!=='seguranca')$parts['head_'.$id]=heading21($b);
 $list='';foreach($items as $t){
 $text=($t['title']?'<h3>'.esc($t['title']).'</h3>':'').'<p>'.nl2br(esc($t['body'])).'</p>';
 $list.=$id==='atendimento'?'<article data-icon="'.esc($t['icon']).'" id="passo-'.esc($t['slug']).'"><div>'.$text.'</div></article>':'<div class="infoText">'.$text.'</div>';
 }$parts['list_'.$id]=$list;
 }
 $sections.=$templates[$id];continue;
 }
 $key='fragment_'.str_replace('-','_',$id);$sections.='{{'.$key.'}}';$text='';
 if($id==='areas'){
 foreach($items as $n=>$t)$text.='<a class="practice" href="/atuacao/'.esc($t['slug']).'"><span>'.sprintf('%02d',$n+1).'</span><h3>'.esc($t['title']).'</h3><p>'.esc($t['body']).'</p><b>Conhecer a área →</b></a>';
 $parts[$key]='<section id="areas"><div class="wrap">'.heading21($b).'<div class="practiceCards">'.$text.'</div></div></section>'.toolsHome30();
 }elseif($id==='duvidas'){
 foreach($items as $t)$text.='<div class="answer" id="duvida-'.esc($t['slug']).'"><h3>'.esc($t['title']).'</h3><p>'.esc($t['body']).'</p></div>';
 $parts[$key]='<section id="duvidas"><div class="wrap grid"><div>'.heading21($b).'</div><div>'.$text.'</div></div></section>';
 }elseif(isset($b['keys'])){
 $isBlog=$id==='noticias';$pool=$isBlog?$posts:$pages;
 $list=$b['auto']?array_slice($pool,0,$b['limit']):array_filter(array_map(fn($k)=>$pool[substr($k,5)]??null,$b['keys']));
 $parts[$key]=$list?'<section id="'.esc($id).'"><div class="wrap">'.heading21($b).($isBlog?'<a class="link" href="/noticias">Todas as publicações</a>':'').'<div class="cards">'.cards21($list,!$isBlog).'</div></div></section>':'';
 }else $parts[$key]='<section class="extraBlock '.esc($b['tone']).'" id="'.esc($id).'"><div class="wrap grid reveal"><h2>'.esc($b['title']).'</h2><div>'.rich21($b['body']).'</div></div></section>';
 }
 $tpl=preg_replace_callback('/<!--block:faixa-->[\s\S]*?<!--block:end-->/',fn()=>$sections,$tpl);
 $fmt=fn($p)=>'('.substr($p,0,2).') '.substr($p,2,-4).'-'.substr($p,-4);
 $l=0;foreach([.2126,.7152,.0722] as $i=>$w){$v=hexdec(substr($c['stripColor'],1+2*$i,2))/255;$l+=$w*($v<=.04045?$v/12.92:(($v+.055)/1.055)**2.4);}
 $parts+=['verifierJson'=>'<script type="application/json" id="v29cfg">'.encode(verifier29Cfg()).'</script>','v29v'=>filemtime(BASE.'verify29.js'),'returnNote'=>esc(setting29('return_note','')),'bandInk'=>$l>.179?'#000000':'#ffffff','bandAccent'=>$l>.179?'#000000':($l<.085?'#eac48b':'#ffffff'),'fixedLabel'=>$fmt($c['fixed']),'whatsLabel'=>$fmt($c['whats']),'map'=>rawurlencode($c['address'].' Boqueirão Praia Grande SP')];
 foreach(['footerTag'=>'eyebrow','footerHeading'=>'headline','footerAccent'=>'accent','footerButton'=>'button','footerHours'=>'hoursTitle'] as $k=>$v)$parts[$k]=esc($menu[$v]);
 $tpl=preg_replace_callback('/{{(\w+)}}/',fn($m)=>$parts[$m[1]]??esc($c[$m[1]]??''),$tpl);
 if(!$menu['admin'])$tpl=str_replace('<a href="/login">Administração</a>','',$tpl);
 $tpl=preg_replace_callback('~<a href="https://www.google.com/maps/search/[^"]+"[^>]*>Ver no mapa</a>~',fn($m)=>$menu['map']?str_replace('Ver no mapa',esc($menu['mapLabel']),$m[0]):'',$tpl);
 $tpl=str_replace('<div class="flex"><a class="brand"',$extra.'<div class="flex"><a class="brand"',$tpl);
 if(!isset($active['areas']))$tpl=str_replace('class="down" href="#areas"','class="down" href="#contato"',$tpl);
 return $tpl;
}
function script21($key){return '<script>'.file_get_contents(BASE.$key.'.js').'</script>';}
function nextStep30($p,$c){
 // V30.5: fim do artigo leva, sem configuração, à área e à ferramenta da mesma categoria.
 $area=null;foreach(areas21($c) as $t)if(($t['topic']??'')===($p['category']??'')){$area=$t;break;}
 $tool='';
 if($area){$map=['aposentadorias'=>'tempo','auxilio-acidente'=>'acidente','bpc-loas'=>'bpc','beneficio-negado-ou-suspenso'=>'prazo'];$k=$map[$area['slug']]??null;
  if($k)foreach(toolsFlat30() as $slug=>[$kk,$t])if($kk===$k){$tool='<a class="next30-tool" href="/ferramentas/'.esc($slug).'"><span class="symbol31">'.toolIcon31($k).'</span><span><small>Ferramenta gratuita</small><b>'.esc($t['title']).'</b></span><i aria-hidden="true">→</i></a>';break;}}
 if(!$area&&!$tool)return '';
 return '<aside class="next30" aria-label="Próximo passo"><div class="tag">Próximo passo</div><h2>Quer olhar para o seu caso?</h2><div class="next30-opts">'.$tool.($area?'<a class="next30-area" href="/atuacao/'.esc($area['slug']).'"><span><small>Área de atuação</small><b>'.esc($area['title']).'</b></span><i aria-hidden="true">→</i></a>':'').'</div></aside>';
}
function reading21($p,$posts,$c,$article){
 $links='';$body='';$related='';
 if(isset($p['blocks']))foreach($p['blocks'] as $b)$body.=component21($b,$c);
 else{
 foreach(lines21($p['body']) as $i=>$line){$line=align28($line)[1];if(str_starts_with($line,'## '))$links.='<a href="#part'.$i.'">'.inline21(substr($line,3)).'</a>';}
 $body=rich21($p['body'],$article);
 }
 $tag=$article?esc($p['category']):'<a href="/">Sales &amp; Associados</a>';
 $meta=$article?'<div class="byline"><time>'.date('d/m/Y',strtotime($p['date'])).'</time><span>'.minutes21($p).' min de leitura</span></div>':'';
 $guide=($links?'<div class="tag">Nesta matéria</div><div class="topics">'.$links.'</div>':'').($article?'<a class="link" href="/noticias">Todas as publicações</a>':'<a class="link" href="/">Página inicial</a>');
 $actions='<div class="readActions"><button id="copyLink">Copiar link</button><button id="shareWA">Compartilhar no WhatsApp</button><button id="larger" aria-pressed="false">Aumentar texto</button></div>';
 if($article){
 unset($posts[$p['slug']]);$same=array_filter($posts,fn($x)=>$x['category']===$p['category']);
 if($posts)$related='<div class="related"><div class="wrap"><h2>Continue <i>lendo</i></h2>'.($same?'<a class="topicMore" href="/noticias?categoria='.rawurlencode($p['category']).'">Mais sobre '.esc($p['category']).' →</a>':'').'<div class="cards">'.cards21(array_slice($same+$posts,0,2)).'</div></div></div>';
 if(!empty($p['tags24']))$body.='<p class="labels24">'.esc($p['tags24']).'</p>';
 if(!empty($p['review23']))$body.='<p>Revisado em '.esc(date('d/m/Y',strtotime($p['review23']))).'</p>';
 if(!empty($p['source23']))$body.='<p><a class="link" target="_blank" rel="noopener noreferrer" href="'.esc($p['source23']).'">Consultar fonte oficial · '.esc(parse_url($p['source23'],PHP_URL_HOST)).'</a></p>';
 $credits='';
 foreach(['author'=>'Autoria','reviewer'=>'Revisão'] as $credit=>$label)if(trim($p[$credit.'26']??'')!==''&&($credit!=='reviewer'||empty($p['approval29'])||hash_equals($p['approval29'],approval29Hash($p))))$credits.='<p><b>'.$label.'</b> '.esc($p[$credit.'26']).' · OAB/'.esc($p[$credit.'Oab26']).'</p>';
 if($credits)$body.='<div class="credits26">'.$credits.'</div>';
 if(($c['seoNoticeOn26']??'no')==='yes')$body.='<div class="note26"><strong>Sobre este conteúdo</strong><p>'.esc($c['seoNotice26']).'</p></div>';
 $body.='<div class="signature">Sales &amp; Associados Advocacia</div>';
 $body.=nextStep30($p,$c);
 }
 $body.=$article&&$p['art']==='escudo'?'<a class="btn" href="/#seguranca">Verificar contato</a>':'<a class="btn" href="/#contato">Falar com o escritório</a>';
 return '<main id="conteudo" class="reading"><div class="feature"><div class="featureArt">'.art21($p['art']).'</div><div class="wrap leadText"><div class="tag">'.$tag.'</div><h1>'.esc($p['title']).'</h1><p>'.esc($p['summary']).'</p>'.$meta.'</div></div><div class="wrap readingGrid"><aside class="guide articleIndex18">'.$guide.'</aside><div class="textColumn">'.$actions.$body.'</div></div>'.$related.'</main>'.script21('readingControls');
}


function teamList29(){
 $rows='';foreach(office29Cfg()['team'] as $m){if($m['oab']==='')continue;$rows.='<li><b>'.esc($m['name']).'</b>'.($m['role']!==''?' · '.esc($m['role']):'').' · OAB/'.esc($m['oab']).'</li>';}
 return $rows?'<div class="team29"><h3>Advogados responsáveis</h3><ul>'.$rows.'</ul></div>':'';
}
function officeDirections29(){$d=office29Cfg()['directions']??'';return $d!==''?'<p class="dir29"><b>Como chegar:</b> '.nl2br(esc($d)).'</p>':'';}
function officeEmail29(){$e=office29Cfg()['email'];return $e!==''?'<p><a href="mailto:'.esc($e).'">'.esc($e).'</a></p>':'';}
function officialList29($c){
 $fmt=fn($p)=>'('.substr($p,0,2).') '.substr($p,2,-4).'-'.substr($p,-4);
 $names=[];foreach(channels29Cfg()['channels'] as $ch)$names[$ch['number']]=$ch['name'];
 $em=office29Cfg()['email'];$items='<li><span>Telefone fixo</span> <a href="tel:+55'.esc($c['fixed']).'">'.esc($fmt($c['fixed'])).'</a></li>';
 $nums=array_merge([$c['whats']],$c['extra']==='Nenhum'?[]:array_filter(explode(',',$c['extra'])));
 foreach($nums as $n){if(!preg_match('/^\d{10,11}$/D',$n))continue;
  $items.='<li><span>'.esc(isset($names[$n])?'WhatsApp · '.$names[$n]:'WhatsApp oficial').'</span> <a target="_blank" rel="noopener" href="https://wa.me/55'.esc($n).'">'.esc($fmt($n)).'</a></li>';}
 if($em!=='')$items.='<li><span>E-mail</span> <a href="mailto:'.esc($em).'">'.esc($em).'</a></li>';
 return '<div class="official29"><h3>Canais oficiais do escritório</h3><ul>'.$items.'</ul><p>Qualquer outro número que se apresente como o escritório deve ser conferido no verificador.</p></div>';
}
function search21($areas,$posts,$pages,$blocks){
 $entries=[];foreach($areas as $t)$entries[]=['Área de atuação',$t['title'],$t['body'],'/atuacao/'.$t['slug'],$t['guide']];
 foreach($blocks as $b)if($b['on']&&$b['id']!=='areas'){
 if(str_starts_with($b['id'],'bloco-'))$entries[]=['Página inicial',$b['title'],$b['body'],'/#'.$b['id'],''];
 foreach($b['items']??[] as $t)if($t['on'])$entries[]=['Página inicial',$t['title']?:($b['heading']??'Segurança'),$t['body'],'/#'.($b['id']==='duvidas'?'duvida-'.$t['slug']:$b['id']),''];
 }
 $merged=[];foreach($entries as $e){$k=$e[0].'|'.mb_strtolower(trim((string)$e[1])).'|'.$e[3];if(isset($merged[$k])){if(!str_contains($merged[$k][2],(string)$e[2]))$merged[$k][2].=' '.$e[2];}else $merged[$k]=$e;}
 $entries=array_values($merged);
 foreach($blocks as $b)if($b['id']==='escritorio'&&$b['on']&&array_filter($b['items']??[],fn($x)=>$x['on'])){$entries[]=['Página','O escritório',$b['items'][0]['body']??'','/escritorio',''];break;}
 foreach(toolsFlat30() as $sl=>[$k,$t])$entries[]=['Ferramenta',$t['title'],preg_split('/\n/',$t['intro'])[0]??'','/ferramentas/'.$sl,''];
 foreach($pages as $p)$entries[]=['Página',$p['title'],$p['summary'],'/paginas/'.$p['slug'],$p['body']];
 foreach($posts as $p)$entries[]=['Matéria · '.$p['category'],$p['title'],$p['summary'],'/noticias/'.$p['slug'],$p['body']];
 $r='<main id="conteudo" class="searchArea"><div class="journal"><div class="wrap"><div class="tag">Busca no site</div><h1>O que você procura?</h1><input type="search" aria-label="Buscar" id="siteQuery" maxlength="100" placeholder="Digite um assunto ou uma dúvida"><div class="suggest">';
 foreach(['Aposentadoria','Auxílio-acidente','BPC','Segurança',''] as $s)$r.='<button data-term="'.$s.'">'.($s?:'Limpar').'</button>';
 $r.='</div></div></div><div class="wrap"><p id="hits" role="status"></p><div id="results">';
 foreach($entries as [$kind,$title,$summary,$url,$more])$r.='<a href="'.esc($url).'" data-index="'.esc($more).'"><small>'.esc($kind).'</small><h2>'.esc($title).'</h2><p>'.esc(short21($summary,175)).'</p></a>';
 return $r.'</div><a class="btn" href="/#contato">Falar com o escritório</a></div></main>'.script21('findContent');
}
function service21($t,$areas,$posts,$c){
 $faq='';foreach($t['faqs25']??[] as $pair)$faq.='<div><h3>'.esc($pair['q']).'</h3><p>'.esc($pair['a']).'</p></div>';
 if($faq)$faq='<div id="faq25"><h2>Perguntas frequentes</h2>'.$faq.'</div>';
 $alert=trim($t['alert26']??'');
$content='';
 if(($t['contentOn26']??'no')==='yes'&&trim($t['content26']??'')!==''){
  $content='<section class="areaContent26"><div class="tag">Entenda o tema</div>'.rich21($t['content26']).(!empty($t['contentDate26'])?'<p class="reviewed26">Conteúdo revisado em '.esc(date('d/m/Y',strtotime($t['contentDate26']))).'.</p>':'');
  $src='';foreach(preg_split('/\R/u',trim($t['sources26']??''),-1,PREG_SPLIT_NO_EMPTY) as $ln){$pp=explode('|',$ln,2);if(count($pp)===2&&preg_match('~^https://~',trim($pp[1])))$src.='<li><a target="_blank" rel="noopener noreferrer" href="'.esc(trim($pp[1])).'">'.esc(trim($pp[0])).'</a></li>';}
  if($src)$content.='<div class="sources26"><h3>Fontes oficiais</h3><ul>'.$src.'</ul></div>';
  $content.='</section>';
 }
 $alert=$alert!==''?'<div class="note26"><strong>Atenção aos prazos</strong><p>'.esc($alert).'</p></div>':'';
 $tasks='';foreach(lines21($t['guide']) as $line)$tasks.='<label><input type="checkbox"><span>'.esc($line).'</span></label>';
 $prep='<div id="prep25"><div class="tag">Antes da consulta</div><h2>Como se preparar</h2><h3 class="print25">'.esc($t['title']).' · Sales &amp; Associados</h3><div id="tasks25">'.$tasks.'</div><div class="tools25"><output aria-live="polite"></output><button type="button">Imprimir ou salvar em PDF</button> <a class="link" href="/atuacao/'.esc($t['slug']).'.pdf" download>Baixar o roteiro em PDF</a></div></div>';

 $links='';foreach($areas as $s)if($s['slug']!==$t['slug'])$links.='<a href="/atuacao/'.esc($s['slug']).'">'.esc($s['title']).' →</a>';
 $related=array_slice(array_filter($posts,fn($p)=>$p['category']===$t['topic']),0,3);
 $pic=['aposentadorias'=>'folhas','beneficios-por-incapacidade'=>'justica','pensao-por-morte'=>'folhas','beneficio-negado-ou-suspenso'=>'escudo'][$t['slug']]??'arcos';
 return '<main id="conteudo" class="servicePage"><div class="feature specialist"><div class="featureArt">'.art21($pic).'</div><div class="wrap leadText"><a class="tag" href="/#areas">← Áreas de atuação</a><h1>'.esc($t['title']).'</h1><p>'.esc($t['body']).'</p></div></div><div class="wrap serviceBody"><div>'.$alert.$content.toolForArea30($t['slug']).$prep.$faq.'<section id="guide23" data-area="'.esc($t['title']).'"><h2>Prepare seu contato</h2><p>Responda as perguntas e confira a mensagem antes de enviar. A situação com o INSS é opcional. Não inclua documentos ou dados de saúde.</p><label>1. O que você procura?<select><option>tirar uma dúvida</option><option>solicitar uma consulta</option><option>entender os próximos passos</option></select></label><label>2. Como prefere conversar?<select><option>online</option><option>presencial em Praia Grande</option></select></label><label>3. Quando prefere o retorno?<select><option>em qualquer período</option><option>pela manhã</option><option>à tarde</option></select></label><label>4. Qual é a sua situação com o INSS? <small>(opcional)</small><select id="sit29"><option>prefiro não informar</option><option>ainda não fiz o pedido</option><option>fiz o pedido e aguardo</option><option>pedido negado</option><option>benefício suspenso ou cortado</option><option>não sei</option></select></label><div id="dec29" hidden><label>Quando recebeu a decisão? <small>(opcional)</small><input type="date" id="decDate29"></label><label class="check29"><input type="checkbox" id="decUnknown29"> Não sei a data</label><p id="decErr29" role="alert"></p></div><output aria-live="polite"></output><p class="note29">A data da decisão não vai para o WhatsApp nem para a medição do site. Ela só segue se você solicitar retorno pelo formulário.</p><button type="button" id="copy29">Copiar resumo</button><a class="btn" href="https://wa.me/55'.esc($c['whats']).'" target="_blank" rel="noopener">Revisar no WhatsApp</a><a id="callback23" href="/#retorno">Prefiro solicitar retorno pelo site</a></section><div class="officeCard"><h2>Atendimento em Praia Grande e online</h2><p>'.esc($c['address']).', Boqueirão, Praia Grande – SP.<br>'.esc($c['hours']).'</p><p>A equipe confirma a disponibilidade antes do agendamento.</p></div></div><div class="otherServices"><div class="tag">Outras áreas</div>'.$links.'</div></div>'.($related?'<div class="wrap"><h2>Leituras sobre '.esc($t['title']).'</h2><div class="cards">'.cards21($related).'</div></div>':'').'</main>';
}
function frame21($tpl,$c,$brand,$m,$active,$routes,$landing){
 $url=function($k)use($c,$active,$routes,$landing){
 if($k==='whatsapp')return 'https://wa.me/55'.$c['whats'];
 if($k==='telefone')return 'tel:+55'.$c['fixed'];
 if($k==='#noticias'&&(!$landing||!isset($active['noticias'])))return '/noticias';
 if(str_starts_with($k,'#')&&(isset($active[substr($k,1)])||in_array($k,['#inicio','#contato','#retorno'])))return $landing?$k:($k==='#inicio'?'/':'/'.$k);
 return isset($routes[$k])||in_array($k,['/buscar','/privacidade'],true)?$k:'';
 };
 $link=fn($b)=>$b['on']&&$url($b['url'])?'<a href="'.esc($url($b['url'])).'"'.($b['url']==='#seguranca'?' class="safe"':'').'>'.esc($b['label']).'</a>':'';
 $nav='';foreach($m['links'] as $i=>$b)if($b['on']){
 $kids=implode('',array_map($link,$b['children']));$top=$link($b);
 $nav.=$kids?'<div class="group17">'.$top.'<button type="button" aria-expanded="false" aria-controls="sub17-'.(int)$i.'" aria-label="Opções de '.esc($b['label']).'">'.($top?'':esc($b['label'])).'<svg viewBox="0 0 16 16"><path d="m3 6 5 5 5-5"/></svg></button><div hidden id="sub17-'.(int)$i.'" class="sub17">'.$kids.'</div></div>':$top;
 }
 if(toolsFlat30()&&!preg_match('~href="/ferramentas"~',$nav))$nav.='<a href="'.($landing?'/#ferramentas':'/ferramentas').'">Ferramentas</a>';
 if($m['search'])$nav.='<a href="/buscar" class="lookup"><svg class="ico" viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>Buscar</a>';
 $tpl=preg_replace_callback('~<nav id="nav">.*?</nav>~s',fn()=>'<nav id="nav" aria-label="Principal">'.$nav.'</nav>',$tpl);
 $tpl=str_replace('<header>','<header data-solid="'.($m['solid']?'true':'false').'"'.($landing?'':' class="solid"').'>',$tpl);
 $tpl=str_replace(['href="#contato" aria-label="Contato"','<span>Contato</span>'],['href="'.esc($url($m['destination'])?:'/#contato').'" aria-label="'.esc($m['header']).'"','<span>'.esc($m['header']).'</span>'],$tpl);
 if($c['logo']!=='default')$tpl=str_replace('<svg class="mark" aria-hidden="true"><use href="#logo"/></svg>','<img class="mark customLogo" alt="" src="'.esc($c['logo']).'">',$tpl);
 $links=implode('',array_map($link,$m['bottom']));
 foreach(['instagram'=>['Instagram','https://www.instagram.com/'],'facebook'=>['Facebook','https://www.facebook.com/'],'linkedin'=>['LinkedIn','https://www.linkedin.com/company/'],'email'=>[$m['email'],'mailto:']] as $k=>[$n,$prefix])if($m[$k])$links.='<a href="'.$prefix.esc($m[$k]).'" rel="noopener noreferrer">'.esc($n).'</a>';
 $extra=($links?'<div class="footLinks17">'.$links.'</div>':'').($m['note']?'<p class="footNote17">'.esc($m['note']).'</p>':'');
 $float=$m['float']?'<a class="float17" aria-label="Falar pelo WhatsApp" href="https://wa.me/55'.esc($c['whats']).'" target="_blank" rel="noopener"><svg class="ico"><use href="#whats"/></svg><span>WhatsApp</span></a>':'';
 return [$tpl,$extra,$float];
}
function notices29Render($path,$c){
 global $user;
 if(!has293())return '';
 $rows=dbq('SELECT id,data,enabled,revision FROM sa_notices')->fetchAll();if(!$rows)return '';
 $test=$user&&preg_match('/^[a-f0-9]{32}$/D',$_GET['aviso']??'')?$_GET['aviso']:null;
 $now=time();$wd=(int)date('w',$now);$hm=date('H:i',$now);$out='';$n=0;
 $areaPath=str_starts_with($path,'/atuacao/');$blog=$path==='/noticias'||str_starts_with($path,'/noticias/');
 foreach($rows as $row){
  $d=json_decode($row['data'],true);if(!is_array($d))continue;
  $isTest=$test===$row['id'];
  if(!$isTest){
   if(!(int)$row['enabled'])continue;
   if($d['start']&&strtotime($d['start'])>$now)continue;
   if($d['end']&&strtotime($d['end'])<=$now)continue;
   if($d['weekdays']&&!in_array($wd,$d['weekdays'],true))continue;
   if($d['hourFrom']!==''){$f=$d['hourFrom'];$t=$d['hourTo'];$in=$f<$t?($hm>=$f&&$hm<$t):($hm>=$f||$hm<$t);if(!$in)continue;}
   $ok=match($d['pages']){'all'=>true,'home'=>$path==='/','areas'=>$areaPath,'blog'=>$blog,'pages'=>str_starts_with($path,'/paginas/'),'custom'=>in_array($path,$d['paths'],true),default=>false};
   if(!$ok)continue;
  }
  $body='';foreach(array_values(array_filter(array_map('trim',explode("\n",$d['body'])),'strlen')) as $line)$body.='<p>'.inline21($line).'</p>';
  $btn='';
  if($d['buttonLabel']!==''){
   $t=$d['buttonTarget'];$v=$d['buttonValue'];
   $href=$t==='whatsapp'?'https://wa.me/55'.$c['whats']:($t==='phone'?'tel:+55'.$c['fixed']:$v);
   $ext=$t==='whatsapp'||$t==='url';
   $btn='<a class="n29-btn" href="'.esc($href).'"'.($ext?' target="_blank" rel="noopener noreferrer"':'').'>'.esc($d['buttonLabel']).'</a>';
  }
  $out.='<template data-n29 data-id="'.esc($row['id']).'" data-version="'.(int)$row['revision'].'" data-kind="'.esc($d['kind']).'" data-format="'.esc($d['format']).'" data-delay="'.esc($d['delayMode']).'" data-delay-value="'.(int)$d['delayValue'].'" data-duration="'.(int)$d['duration'].'" data-freq="'.esc($d['freq']).'" data-days="'.(int)$d['days'].'" data-device="'.esc($d['device']).'" data-priority="'.(int)$d['priority'].'"'.($isTest?' data-test="1"':'').'><h2 class="n29-h">'.esc($d['heading']).'</h2><div class="n29-b">'.$body.'</div>'.$btn.'</template>';
  $n++;
 }
 return $n?$out.script21('notices29'):'';
}
function renderSite($s,$path,$preview=null){
 global $origin,$live,$seed,$user,$method,$cfg;
 $c=channels29Apply($s['home'],$path);$posts=publicItems($s,'post-');$pages=publicItems($s,'page-');$areas=areas21($c);
 $routes=['/'=>'home','/noticias'=>'blog'];
 if(escritorioBlock21($c))$routes['/escritorio']='office';
 if(toolsFlat30()){$routes['/ferramentas']='tools';foreach(toolsFlat30() as $sl=>$_)$routes['/ferramentas/'.$sl]='tool';}
 foreach($areas as $k=>$p)$routes['/atuacao/'.$k]='area';
 foreach($pages as $k=>$p)$routes['/paginas/'.$k]='page';
 foreach($posts as $k=>$p)$routes['/noticias/'.$k]='post';
 if(!$preview&&preg_match('~^/atuacao/([a-z0-9-]{1,95})\.pdf$~D',$path,$pm)&&isset($areas[$pm[1]])){
 $t=$areas[$pm[1]];$blocks=[['h1',$t['title']],['h2','Como se preparar para a consulta']];
 foreach(lines21($t['guide']??'') as $line)$blocks[]=['check',$line];
 $al=trim($t['alert26']??'');if($al!=='')$blocks[]=['note','Atenção aos prazos: '.$al];
 $blocks[]=['p','Confirme com a equipe quais documentos separar. Este roteiro é um guia de preparação e não substitui a orientação do advogado.'];
 $rv=one("SELECT stamp FROM sa_revisions WHERE item='home' ORDER BY seq DESC LIMIT 1");
 $blocks[]=['small','Sales & Associados Advocacia · Atendimento presencial em Praia Grande e on-line · Telefone ('.substr($c['fixed'],0,2).') '.substr($c['fixed'],2,4).'-'.substr($c['fixed'],6).' · WhatsApp ('.substr($c['whats'],0,2).') '.substr($c['whats'],2,5).'-'.substr($c['whats'],7)];
 $blocks[]=['small',($rv?'Conteúdo atualizado em '.date('d/m/Y',strtotime($rv['stamp'])).'. ':'').$origin.'/atuacao/'.$pm[1]];
 $pdf=pdf29($t['title'].' · Sales & Associados',$blocks);
 header('Content-Type: application/pdf');header('Content-Disposition: inline; filename="'.$pm[1].'-roteiro.pdf"');header('X-Robots-Tag: noindex');
 $etag='"'.substr(hash('sha256',$pdf),0,32).'"';header('ETag: '.$etag);header('Cache-Control: no-cache');
 if(trim(preg_replace('/-(?:gzip|br|deflate)(?=")/','',(string)($_SERVER['HTTP_IF_NONE_MATCH']??'')),'W/ ')===$etag){http_response_code(304);exit;}
 exit($pdf);
 }
 $dest=redirect29Dest($path);
 if(!$preview&&!isset($routes[$path])&&is_string($dest)&&isset($routes[$dest])&&preg_match('~^/[a-zA-Z0-9._/-]+$~D',$path)&&!in_array($path,['/privacidade','/buscar','/sitemap.xml','/robots.txt'],true)){
 header('Location: '.$origin.$dest,true,$live?301:302);exit;
 }
 if($path==='/robots.txt'){
 header('Content-Type: text/plain; charset=utf-8');
 exit("User-agent: *\nDisallow: /admin\nDisallow: /login\nDisallow: /recuperar\nDisallow: /conta\nDisallow: /ativar\nDisallow: /api/\n".($live?'Sitemap: '.$origin.'/sitemap.xml':''));
 }
 if($path==='/sitemap.xml'){
 header('Content-Type: application/xml; charset=utf-8');if($live)header_remove('X-Robots-Tag');
 echo '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';
 foreach($routes as $url=>$v)echo '<url><loc>'.esc($origin.$url).'</loc></url>';exit('</urlset>');
 }
 if($preview&&$preview!=='home'){
 $p=$s[$preview];$k=$p['slug'];
 if(str_starts_with($preview,'post-')){$posts[$k]=$p;$path='/noticias/'.$k;$routes[$path]='post';}
 else{$pages[$k]=$p;$path='/paginas/'.$k;$routes[$path]='page';}
 }
 $landing=$path==='/';$kind=$routes[$path]??'';$blocks=json_decode($c['layout'],true);$active=[];
 foreach($blocks as $b){
 if(!$b['on']||isset($b['items'])&&$b['id']!=='seguranca'&&!array_filter($b['items'],fn($x)=>$x['on']))continue;
 if(isset($b['keys'])){$pool=$b['id']==='paginas'?$pages:$posts;if(!$pool||!$b['auto']&&!array_filter($b['keys'],fn($k)=>isset($pool[substr($k,5)])))continue;}
 $active[$b['id']]=true;
 }
 $m=json_decode($c['menu17'],true);$t=json_decode($c['brand17'],true);
 $tpl=file_get_contents(BASE.'home.html');
 if(!$landing)$tpl=str_replace('href="#inicio"','href="/"',explode('</header>',$tpl)[0].'</header>');
 [$tpl,$extra,$float]=frame21($tpl,$c,$t,$m,$active,$routes,$landing);
 $status=200;$title='Sales & Associados';$desc=$c['seoDescription'];$key=basename($path);$pic='arcos';$type='WebPage';$schema=[];
 $name='Sales & Associados Advocacia';$office=['@type'=>'LegalService','name'=>$name,'url'=>$origin.'/','@id'=>$origin.'/#escritorio'];
 if($landing){
 $title=$c['seoTitle'];$pic='justica';$type='LegalService';$schema=$office+['telephone'=>'+55'.$c['fixed'],'address'=>['@type'=>'PostalAddress','streetAddress'=>$c['address'].', Boqueirão','addressLocality'=>'Praia Grande','addressRegion'=>'SP','addressCountry'=>'BR']];
 $body=landing21($tpl,$c,$m,$posts,$pages,$active,$extra);
 }elseif($kind==='blog'){
 $type='Blog';$title='Notícias e orientações | Sales & Associados';$desc='Leituras sobre o INSS, documentos e segurança no atendimento.';
 $filters='<button aria-pressed="true">Todos</button>';foreach(array_unique(array_column($posts,'category')) as $category)$filters.='<button aria-pressed="false">'.esc($category).'</button>';
 $body='<main id="conteudo"><div class="journal"><div class="wrap"><div class="tag">Sales &amp; Associados</div><h1>Notícias e <em>orientações</em></h1><p>'.$desc.'</p></div></div><div class="wrap listing"><div class="tools"><div class="filters">'.$filters.'</div><label class="find"><input aria-label="Buscar no blog" type="search" placeholder="Buscar no blog"></label></div><p id="empty">Nenhuma publicação encontrada.</p><div class="cards magazine">'.cards21($posts).'</div></div></main>'.script21('filterNews');
 }elseif($kind==='tools'){
 $title='Ferramentas gratuitas | Sales & Associados';$desc='Cálculos feitos no seu aparelho para entender prazos e critérios de benefícios previdenciários.';$body=toolsIndex30();
 }elseif($kind==='tool'){
 [$tk,$tt]=toolsFlat30()[basename($path)];$title=$tt['title'].' | Sales & Associados';$desc=short21(preg_split('/\n/',$tt['intro'])[0]??'',180)?:$tt['title'];$body=toolPage30(basename($path),$tk,$tt,$c);
 }elseif($kind==='office'){
 $ob=escritorioBlock21($c);$title='O escritório | Sales & Associados';$desc=short21(trim(strip_tags($ob['items'][0]['body']??'')),180)?:'Atendimento previdenciário em Praia Grande e on-line.';$type='LegalService';$schema=$office;$body=officePage21($c,$ob,$areas);
 }elseif($kind==='area'){
 $a=$areas[$key];$title=$a['title'].' em Praia Grande | Sales & Associados';$desc=$a['body'];$type='Service';$schema=['provider'=>$office,'name'=>$a['title']];$body=service21($a,$areas,$posts,$c);
 }elseif($kind==='page'||$kind==='post'){
 $article=$kind==='post';$p=$article?$posts[$key]:$pages[$key];$pic=$p['art'];
 $title=($p['seoTitle']??'')?:$p['title'].' | Sales & Associados';$desc=($p['seoDescription']??'')?:$p['summary'];
 if($article){$type='BlogPosting';$org=['@type'=>'Organization','name'=>$name,'url'=>$origin.'/'];$schema=['headline'=>$p['title'],'datePublished'=>$p['date'],'articleSection'=>$p['category'],'author'=>$org,'publisher'=>$org,'mainEntityOfPage'=>$origin.$path];}
 if($article&&trim($p['author26']??'')!=='')$schema['author']=['@type'=>'Person','name'=>$p['author26'],'identifier'=>'OAB/'.$p['authorOab26']];
 $body=reading21($p,$posts,$c,$article);
 }elseif($path==='/buscar'){$title='Buscar no site';$body=search21($areas,$posts,$pages,$blocks);}
 elseif($path==='/privacidade'){$title='Aviso de privacidade';$body='<main id="conteudo" class="servicePage"><div class="journal"><div class="wrap"><h1>Aviso de privacidade</h1></div></div><div class="wrap serviceBody"><div>'.rich21($c['privacy']).privacyNotice22().'</div><a href="tel:+55'.esc($c['fixed']).'">Falar com o escritório</a></div></main>';}
 else{$status=404;$title='Página não encontrada';$body='<main id="conteudo" class="lost"><div class="wrap"><h1>Página não encontrada</h1><a class="btn" href="/buscar">Buscar no site</a></div></main>';}
 if(!$landing)$body=$tpl.$body.'<div class="endbar"><div class="wrap">'.$extra.'</div><div class="wrap flex"><a class="brand" href="/">Sales &amp; Associados</a><a href="/#seguranca">Verificar contato</a><a href="/privacidade">Privacidade</a>'.($m['admin']?'<a href="/login">Administração</a>':'').'</div></div>'.script21('commonNav');
 $body.=$float.script21('nav17');
 if(!$preview&&$status===200){
 $body.=choice22();
 $body.=notices29Render($path,$c);
 if($kind)$body.='<script>window.salesStats23='.encode(measure23()).';</script>'.script21('contact23');
 }
 $fonts=$seed['typefaces'];$space=['large'=>1.25,'compact'=>.74][$t['space']]??1;$size=['large'=>108,'compact'=>96][$t['size']]??100;
 $theme=':root{--ink:'.$t['ink'].';--gold:'.$t['gold'].';--paper:'.$t['paper'].';--face17:'.$fonts[$t['head']].';--copy17:'.$fonts[$t['body']].';--spacing17:'.$space.';font-size:'.$size.'%}';
 $icon=$t['icon']==='logo'&&$c['logo']!=='default'?$c['logo']:'data:image/svg+xml,'.rawurlencode('<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48"><rect width="48" height="48" rx="6" fill="'.$t['ink'].'"/><text x="13" y="37" font-size="38" fill="'.$t['gold'].'">S</text></svg>');
 $desc=short21($desc,180);$url=$origin.$path;$image=$origin.'/media/'.$pic.'.webp';
 $head='<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'.esc($title).'</title><meta name="description" content="'.esc($desc).'"><link rel="icon" href="'.esc($icon).'"><link rel="stylesheet" href="/site.css?v='.filemtime(BASE.'site.css').'">'.($landing?'<link rel="stylesheet" href="/verify29.css?v='.filemtime(BASE.'verify29.css').'">':'').'<style>'.$theme.'</style>';
 if($kind){
 $head.='<link rel="canonical" href="'.esc($url).'"><meta name="twitter:card" content="summary_large_image">';
 foreach(['title'=>$title,'description'=>$desc,'url'=>$url,'image'=>$image,'locale'=>'pt_BR','type'=>$kind==='post'?'article':'website','site_name'=>$name] as $k=>$v)$head.='<meta property="og:'.$k.'" content="'.esc($v).'">';
 $head.='<script type="application/ld+json">'.encode($schema+['@context'=>'https://schema.org','@type'=>$type,'name'=>$title,'description'=>$desc,'image'=>$image,'url'=>$url,'inLanguage'=>'pt-BR']).'</script>';
 if($landing&&isset($active['duvidas'])){
 $faq=[];foreach($blocks as $b)if($b['id']==='duvidas')foreach($b['items'] as $q)if($q['on'])$faq[]=['@type'=>'Question','name'=>$q['title'],'acceptedAnswer'=>['@type'=>'Answer','text'=>$q['body']]];
 if($faq)$head.='<script type="application/ld+json">'.encode(['@context'=>'https://schema.org','@type'=>'FAQPage','@id'=>$origin.'/#duvidas','mainEntity'=>$faq]).'</script>';
 }
 if($live&&!$preview)header_remove('X-Robots-Tag');
 if(measureOn()&&!$preview){
 if(($_COOKIE['sales_choice24']??'')==='yes'&&!$user&&$method==='GET'&&!isset($_GET['teste'])&&!preg_match('/bot|spider|crawl|preview|headless/i',$_SERVER['HTTP_USER_AGENT']??'')&&!str_contains($_SERVER['HTTP_SEC_PURPOSE']??'','prefetch'))
 dbq('INSERT INTO sa_views VALUES(?,?,1) ON DUPLICATE KEY UPDATE total=total+1',date('Y-m-d'),$path);
 }
 }
 sendHtml($head.'</head><body'.($landing?'':' class="innerPage"').'>'.$body.'</body></html>',$status,!$preview);
}


function escritorioBlock21($c){
 foreach(json_decode($c['layout'],true) as $b)if($b['id']==='escritorio'&&$b['on']&&array_filter($b['items']??[],fn($x)=>$x['on']))return $b;
 return null;
}
function officePage21($c,$b,$areas){
 $fmt=fn($p)=>'('.substr($p,0,2).') '.substr($p,2,-4).'-'.substr($p,-4);
 $text='';foreach($b['items'] as $t)if($t['on'])$text.=($t['title']?'<h3>'.esc($t['title']).'</h3>':'').rich21($t['body']);
 $team=teamList29();
 $em=office29Cfg()['email'];
 $where='<h2>Onde e como atendemos</h2><p>Atendimento presencial em Praia Grande e também on-line.</p><ul class="office29">'
  .'<li><b>Endereço</b> '.esc($c['address']).', Boqueirão, Praia Grande – SP · <a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&amp;query='.rawurlencode($c['address'].' Boqueirão Praia Grande SP').'">Ver no mapa</a></li>'
  .'<li><b>Horário</b> '.esc($c['hours']).'</li>'
  .((office29Cfg()['directions']??'')!==''?'<li><b>Como chegar</b> '.nl2br(esc(office29Cfg()['directions'])).'</li>':'')
  .'<li><b>Telefone</b> <a href="tel:+55'.esc($c['fixed']).'">'.esc($fmt($c['fixed'])).'</a></li>'
  .'<li><b>WhatsApp</b> <a target="_blank" rel="noopener" href="https://wa.me/55'.esc($c['whats']).'">'.esc($fmt($c['whats'])).'</a></li>'
  .($em!==''?'<li><b>E-mail</b> <a href="mailto:'.esc($em).'">'.esc($em).'</a></li>':'').'</ul>';
 $links='';foreach($areas as $a)$links.='<a href="/atuacao/'.esc($a['slug']).'">'.esc($a['title']).' →</a>';
 return '<main id="conteudo" class="servicePage"><div class="journal"><div class="wrap"><div class="tag">'.esc($b['tag']).'</div><h1>O <em>escritório</em></h1><p>'.esc($b['heading'].' '.$b['accent']).'</p></div></div><div class="wrap serviceBody"><div>'.$text.$team.'<section>'.$where.'</section>'.($links?'<section><h2>Áreas de atuação</h2><div class="areaLinks29">'.$links.'</div></section>':'').'<p><a class="btn" target="_blank" rel="noopener" href="https://wa.me/55'.esc($c['whats']).'?text='.rawurlencode('Olá! Gostaria de orientação previdenciária.').'">Falar pelo WhatsApp</a></p></div></div></main>';
}

function toolsFlat30(){$o=[];foreach(tools30Public() as $k=>$t){
 if($k==='acidente')$t['intro']=str_replace('Responda de clicar. No fim, você vê se vale a pena analisar o seu caso.', 'Responda uma pergunta por vez e veja quais pontos merecem atenção.', $t['intro']);
 $o[TOOLS30[$k]]=[$k,$t];
 }return $o;}
function toolSources30($t){
 $src='';foreach(preg_split('/\R/u',trim($t['sources']??''),-1,PREG_SPLIT_NO_EMPTY) as $ln){$pp=explode('|',$ln,2);if(count($pp)===2&&preg_match('~^https://~',trim($pp[1])))$src.='<li><a target="_blank" rel="noopener noreferrer" href="'.esc(trim($pp[1])).'">'.esc(trim($pp[0])).'</a></li>';}
 return $src?'<div class="sources26"><h3>Fontes oficiais</h3><ul>'.$src.'</ul></div>':'';
}
// Inline artwork shared by the home page, directory and area pages.
function toolIcon31($kind){
 $path=match($kind){
  'tempo'=>'M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM8 6h8v3H8zM8 13h.3m3.5 0h.3m3.6 0h.3M8 17h.3m3.5 0h.3m3.6 0h.3',
  'prazo'=>'M7 2v4m10-4v4M3 9h18m-12 12H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4m1 7a5 5 0 1 1-10 0 5 5 0 1 1 10 0Zm-5-2.5V17l2 1',
  'acidente'=>'M12 2 3.5 5v6q0 7 8.5 11 8.5-4 8.5-11V5ZM8 12l3 3 5-6',
  default=>'M2 11 12 2l10 9M5 9v12h14V9M9 21v-7h6v7'
 };
 return '<svg class="icon31" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="'.$path.'"/></svg>';
}
function toolLink31($slug,$k,$t,$home){
 $summary=short21(preg_split('/\n/',$t['intro'])[0]??'',160);
 return '<a class="toolLink31 '.($home?'toolChip30':'story').'" href="/ferramentas/'.esc($slug).'"><span class="symbol31">'.toolIcon31($k).'</span><div><h3>'.esc($t['title']).'</h3><p>'.esc($summary).'</p><span class="open31">Abrir ferramenta <span aria-hidden="true">→</span></span></div></a>';
}
function toolsIndex30(){
 $items='';foreach(toolsFlat30() as $slug=>[$k,$t])$items.=toolLink31($slug,$k,$t,false);
 return '<main id="conteudo" class="directory31"><div class="journal"><div class="wrap"><div class="tag">Sales &amp; Associados</div><h1>Ferramentas <em>gratuitas</em></h1><p>Escolha uma ferramenta para começar. Os cálculos são feitos no seu aparelho.</p></div></div><div class="wrap directoryGrid31">'.$items.'</div></main>';
}
function toolPage30($slug,$k,$t,$c){
 $cfg=$t;unset($cfg['on']);
 $json=encode(['kind'=>$k,'cfg'=>$cfg,'whats'=>$c['whats']]);
 $chips='';foreach(toolsFlat30() as $s2=>[$k2,$t2])if($s2!==$slug)$chips.='<a href="/ferramentas/'.esc($s2).'">'.esc($t2['title']).'</a>';
 $rd=!empty($t['reviewDate'])?'<p class="reviewed26">Regra revisada pelo escritório em '.esc(date('d/m/Y',strtotime($t['reviewDate']))).'.</p>':'';
 $related=$chips?'<div role="navigation" class="tool30more" aria-label="Outras ferramentas"><h2>Outras ferramentas</h2><div>'.$chips.'</div></div>':'';
 $lead='';foreach(preg_split('/\n+/',trim($t['intro'])) as $p)if($p!=='')$lead.='<p>'.esc($p).'</p>';
 return '<main id="conteudo" class="servicePage toolPage30"><div class="journal"><div class="wrap"><a class="tag" href="/ferramentas">← Ferramentas</a><h1>'.esc($t['title']).'</h1><div class="lead30">'.$lead.'</div></div></div><div class="wrap tool30wrap"><div id="t30root" class="t30"><noscript>Esta ferramenta precisa de JavaScript para calcular no seu aparelho.</noscript></div><aside class="tool30foot"><div class="note26"><strong>Importante</strong><p>'.nl2br(esc($t['disclaimer'])).'</p></div>'.$rd.toolSources30($t).'<a class="areas31" href="/#areas">Áreas de atuação <span aria-hidden="true">→</span></a></aside>'.$related.'</div><script type="application/json" id="t30cfg">'.$json.'</script><script src="/tools30.js?v='.filemtime(BASE.'tools30.js').'"></script><script>(function(){var d=JSON.parse(document.getElementById("t30cfg").textContent);Tools30.mount({kind:d.kind,cfg:d.cfg,whats:d.whats,root:document.getElementById("t30root")})})();</script></main>';
}

function toolsHome30(){
 $f=toolsFlat30();if(!$f)return '';$chips='';
 foreach($f as $slug=>[$k,$t])$chips.=toolLink31($slug,$k,$t,true);
 $title=setting29('tools_home_title','')!==''?setting29('tools_home_title',''):'Ferramentas gratuitas';
 $text=setting29('tools_home_text','')!==''?setting29('tools_home_text',''):'Cálculos no seu aparelho: nada do que você digita é enviado.';
 return '<section id="ferramentas" class="toolsStrip30"><div class="wrap"><div class="toolsStrip30in"><div class="toolsStrip30txt"><div class="tag">Serviços digitais</div><h2>'.esc($title).'</h2><p>'.esc($text).'</p>'.(count($f)>1?'<a class="all31" href="/ferramentas">Ver todas as ferramentas <span aria-hidden="true">→</span></a>':'').'</div><div class="toolsStrip30chips">'.$chips.'</div></div></div></section>';
}
function toolForArea30($slug){
 $map=['aposentadorias'=>'tempo','auxilio-acidente'=>'acidente','bpc-loas'=>'bpc','beneficio-negado-ou-suspenso'=>'prazo'];
 $k=$map[$slug]??null;if(!$k)return '';
 foreach(toolsFlat30() as $s=>[$kk,$t])if($kk===$k)return '<aside class="toolCard30"><span class="symbol31">'.toolIcon31($k).'</span><div class="tag">Ferramenta gratuita</div><h2>'.esc($t['title']).'</h2><p>'.esc(short21(preg_split('/\n/',$t['intro'])[0]??'',170)).'</p><a class="btn" href="/ferramentas/'.esc($s).'">Abrir a ferramenta</a></aside>';
 return '';
}
function toolsLinks30(){
 $l='';foreach(toolsFlat30() as $slug=>[$k,$t])$l.='<a href="/ferramentas/'.esc($slug).'">'.esc($t['title']).'</a> ';
 return $l?'<p class="tools30links"><b>Ferramentas gratuitas:</b> '.trim($l).'</p>':'';
}
function routes29($s){
 $c=$s['home'];$out=[['path'=>'/','label'=>'Página inicial'],['path'=>'/noticias','label'=>'Blog (lista de matérias)']];if(escritorioBlock21($c))$out[]=['path'=>'/escritorio','label'=>'O escritório'];if(toolsFlat30()){$out[]=['path'=>'/ferramentas','label'=>'Ferramentas'];foreach(toolsFlat30() as $sl=>[$k,$t])$out[]=['path'=>'/ferramentas/'.$sl,'label'=>'Ferramenta: '.$t['title']];}
 foreach(areas21($c) as $k=>$a)$out[]=['path'=>'/atuacao/'.$k,'label'=>'Área: '.($a['title']??$k)];
 foreach(publicItems($s,'page-') as $k=>$p)$out[]=['path'=>'/paginas/'.$k,'label'=>'Página: '.($p['title']??$k)];
 foreach(publicItems($s,'post-') as $k=>$p)$out[]=['path'=>'/noticias/'.$k,'label'=>'Matéria: '.($p['title']??$k)];
 return $out;
}
