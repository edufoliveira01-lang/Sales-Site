<?php
function library21(){
 $rows=dbq('SELECT id AS `key`,title,collection,stamp,archived,size FROM sa_files ORDER BY stamp DESC')->fetchAll();
 foreach($rows as &$r)$r['archived']=(bool)$r['archived'];return $rows;
}
function publicFile($key){
 $s=state();$c=$s['home'];
 if($c['noticeImage']===$key&&in_array('notice',explode(',',$c['slides']),true))return true;
 foreach($s as $id=>$p)if($id!=='home'&&online($p)){
 if($p['art']===$key||str_contains($p['body']??'','[[imagem:'.$key.'|'))return true;
 foreach($p['blocks']??[] as $b)if($b['on']&&($b['image']??'')===$key)return true;
 }
 return false;
}
function text21($s,$max=500){return is_string($s)&&trim($s)!==''&&mb_strlen($s)<=$max;}
function cover21($k){
 return in_array($k,['justica','arcos','folhas','escudo'],true)||(is_string($k)&&preg_match('/^foto-[0-9a-f]{32}$/D',$k)&&one('SELECT id FROM sa_files WHERE id=?',$k));
}
function phone21($s){$n=preg_replace('/\D/','',$s);if(strlen($n)>11&&str_starts_with($n,'55'))$n=substr($n,2);return preg_match('/^[1-9]\d{9,10}$/D',$n)?$n:'';}
function safe21($id,$d,$s,$v){
 global $seed,$owner,$path;
 check(validItem($id)&&is_array($d));
 foreach(['seoTitle'=>110,'seoDescription'=>240] as $k=>$max)check(is_string($d[$k]??'')&&mb_strlen($d[$k]??'')<=$max);
 if($id==='home'){
 check($owner,'Acesso restrito.',403);
 $original=$s['home'];$out=[];
 foreach(['seoNotice26','seoNoticeOn26'] as $setting)$d[$setting]??=$original[$setting]??$seed['state']['home'][$setting];
 check(in_array($d['seoNoticeOn26'],['yes','no'],true)&&text21($d['seoNotice26'],800),'Confira o aviso do blog.');
 
 foreach($seed['state']['home'] as $k=>$x)if($k!=='rev'){
 check(text21($d[$k]??null,['layout'=>180000,'menu17'=>60000,'logo'=>290000][$k]??1800),'Confira o campo '.$k);
 $out[$k]=trim($d[$k]);
 }
 check(preg_match('/^\d{2}9\d{8}$/D',$out['whats'])&&preg_match('/^\d{10}$/D',$out['fixed'])&&preg_match('/^(?:Nenhum|\d{10,11}(?:,\d{10,11})*)$/D',$out['extra']),'Confira os telefones.');
 foreach(['whats','fixed','extra'] as $k)if($path==='/api/admin/save'&&$original[$k]!==$out[$k])check(($v['confirmChannels']??'')===$out['whats'].'|'.$out['fixed'].'|'.$out['extra'],'Confirme os canais oficiais.',403);
 if($path==='/api/admin/save'&&($original['whats']!==$out['whats']||$original['fixed']!==$out['fixed']||$original['extra']!==$out['extra']))eventLog('Canais oficiais alterados','home');
 check(preg_match('/^#[a-f0-9]{6}$/iD',$out['stripColor'])&&cover21($out['noticeImage']));
 check($out['logo']==='default'||preg_match('~^data:image/png;base64,iVBORw0KGgo[A-Za-z0-9+/]+=*$~D',$out['logo']));
 $brand=json_decode($out['brand17'],true);$menu=json_decode($out['menu17'],true);$layout=json_decode($out['layout'],true);
 check(is_array($brand)&&is_array($menu)&&is_array($layout)&&count($layout)<=60);
 foreach(['ink','gold','paper'] as $k)check(preg_match('/^#[a-f0-9]{6}$/iD',$brand[$k]??''));
 check(isset($seed['typefaces'][$brand['head']],$seed['typefaces'][$brand['body']]));
 $lum=function($hex){$v=0;foreach([.2126,.7152,.0722] as $i=>$weight){$c=hexdec(substr($hex,1+2*$i,2))/255;$v+=$weight*($c<=.04045?$c/12.92:(($c+.055)/1.055)**2.4);}return $v;};
 $ink=$lum($brand['ink']);$gold=$lum($brand['gold']);
 check($ink<=.105&&$lum($brand['paper'])>=.75&&$gold>=.3&&($gold+.05)/($ink+.05)>=4.5,'Contraste insuficiente.');
 foreach(json_decode($seed['state']['home']['menu17'],true) as $k=>$val)check(isset($menu[$k])&&gettype($val)===gettype($menu[$k]));
 $validLink=fn($k)=>is_string($k)&&preg_match('~^(?:#[a-z0-9-]+|/|/(?:buscar|noticias|privacidade|escritorio)|/(?:paginas|noticias|atuacao)/[a-z0-9-]{1,95}|telefone|whatsapp)$~D',$k);
 check($validLink($menu['destination'])&&count($menu['links'])<=12&&count($menu['bottom'])<=24);
 foreach(array_merge($menu['links'],$menu['bottom']) as $link){
 check(is_array($link)&&is_array($link['children']??[])&&count($link['children']??[])<=20);
 foreach(array_merge([$link],$link['children']??[]) as $l)check(text21($l['label']??null,45)&&is_bool($l['on']??null)&&$validLink($l['url']??null),'Confira os links do menu.');
 }
 $ids=[];foreach($layout as $b){
 $key=$b['id']??'';check(!isset($ids[$key])&&(isset($seed['blockNames'][$key])||preg_match('/^bloco-[a-f0-9]{16}$/D',$key))&&is_bool($b['on']??null));$ids[$key]=true;
 if(in_array($key,['noticias','paginas']))check(is_array($b['keys']??null)&&is_bool($b['auto']??null)&&is_int($b['limit']??null)&&$b['limit']>=1&&$b['limit']<=12);
 if(in_array($key,['areas','duvidas','atendimento','escritorio','seguranca']))check(is_array($b['items']??null)&&count($b['items'])<=100);
 $seen=[];foreach($b['items']??[] as $t){
 check(text21($t['body']??'',6000));
 if($key==='areas'){
 check(is_string($t['alert26']??'')&&mb_strlen($t['alert26']??'')<=600,'Use até 600 caracteres no aviso da área.');
 foreach(['content26'=>12000,'sources26'=>900] as $f=>$mx)check(is_string($t[$f]??'')&&mb_strlen($t[$f]??'')<=$mx,'Confira o conteúdo completo da área (limite de caracteres).');
 $on=$t['contentOn26']??'no';check(in_array($on,['yes','no'],true),'Escolha se o conteúdo completo será publicado.');
 $cd=$t['contentDate26']??'';check(is_string($cd)&&($cd===''||(preg_match('/^\d{4}-\d{2}-\d{2}$/D',$cd)&&date('Y-m-d',strtotime($cd)?:0)===$cd&&$cd<=date('Y-m-d'))),'Confira a data de revisão do conteúdo.');
 if($on==='yes')check(trim($t['content26']??'')!==''&&$cd!=='','Para publicar o conteúdo completo, preencha o texto e a data da revisão feita pelo advogado.');
 foreach(preg_split('/\R/u',trim($t['sources26']??''),-1,PREG_SPLIT_NO_EMPTY) as $ln){$pp=explode('|',$ln,2);check(count($pp)===2&&mb_strlen(trim($pp[0]))>=2&&mb_strlen(trim($pp[0]))<=90&&preg_match('~^https://(?:[a-z0-9-]+\.)+(?:gov|jus|leg)\.br(?:/[^\s]*)?$~i',trim($pp[1]))&&strlen(trim($pp[1]))<=300,'Fontes: uma por linha no formato Nome | https://… (gov.br, jus.br ou leg.br).');}
 check(count(preg_split('/\R/u',trim($t['sources26']??''),-1,PREG_SPLIT_NO_EMPTY))<=8,'Use até 8 fontes por área.');
 $pairs=$t['faqs25']??[];
 check(is_array($pairs)&&array_is_list($pairs)&&count($pairs)<=12);
 foreach($pairs as $pair)check(text21($pair['q']??null,180)&&text21($pair['a']??null,1000),'Confira as perguntas e respostas da área.');
 check(text21($t['title']??'')&&text21($t['guide']??'',4000)&&preg_match('/^[a-z0-9-]{1,95}$/D',$t['slug']??'')&&!isset($seen[$t['slug']]));$seen[$t['slug']]=true;}
 }
 }
 check(!array_diff_key($seed['blockNames'],$ids)&&in_array($out['interval'],['0','7','10','15','20','fixed'],true));
 return $out;
 }
 $page=str_starts_with($id,'page-');
 check($owner||in_array($d['status']??'',['Rascunho','Em revisão'],true)&&(!isset($s[$id])||in_array($s[$id]['status'],['Rascunho','Em revisão'],true)),'Acesso restrito.',403);
 check(($d['slug']??'')===substr($id,5)&&text21($d['title']??'')&&text21($d['summary']??'')&&cover21($d['art']??null),'Confira título, resumo, endereço e capa.');
 check(in_array($d['status']??'',['Rascunho','Em revisão','Agendado','Publicado','Arquivado','Lixeira'],true)&&is_string($d['date']??null)&&preg_match('/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z$/D',$d['date'])&&strtotime($d['date'])!==false,'Confira a data e a situação.');
 $out=array_intersect_key($d,array_flip(['title','summary','category','slug','date','body','status','art','seoTitle','seoDescription']));
 if(!$page){
 $tags=$d['tags24']??'';
 check(is_string($tags)&&mb_strlen($tags)<=180,'Use até 180 caracteres nas etiquetas.');
 $names=array_values(array_unique(array_filter(array_map('trim',explode(',',$tags)),'strlen')));
 check(count($names)<=6,'Use até seis etiquetas.');
 foreach($names as $tag)check(mb_strlen($tag)<=35,'Use até 35 caracteres por etiqueta.');
 $out['tags24']=implode(', ',$names);
 $count=0;
 foreach(lines21($d['body']??'') as $line)if(str_starts_with($line,'[[imagem:')){
 check(++$count<=12&&preg_match('~^\[\[imagem:([a-z0-9-]+)\|([^|\[\]]{1,180})\]\]$~uD',$line,$img)&&cover21($img[1])&&trim($img[2])!=='','Confira as imagens e descrições. Use até 12 imagens.');
 }
 if(in_array($d['status']??'',['Publicado','Agendado'],true))check(!preg_match('/\[(?:Escreva aqui|Pauta):/u',(string)($d['body']??'')),'Substitua os trechos entre colchetes do roteiro ([Escreva aqui…] e [Pauta…]) antes de publicar ou agendar.');
 $source=$d['source23']??'';$review=$d['review23']??'';
 check(is_string($source)&&($source===''||(strlen($source)<=500&&filter_var($source,FILTER_VALIDATE_URL)&&preg_match('~^https://(?:[a-z0-9-]+\.)+(?:gov|jus|leg)\.br(?:/|$)~i',$source))),'Use um link HTTPS oficial gov.br, jus.br ou leg.br.');
 check(is_string($review)&&($review===''||(preg_match('/^\d{4}-\d{2}-\d{2}$/D',$review)&&date('Y-m-d',strtotime($review)?:0)===$review&&$review<=date('Y-m-d'))),'Confira a data da revisão.');
 $out['source23']=$source;$out['review23']=$review;
 foreach(['author','reviewer'] as $credit){
 $name=$d[$credit.'26']??'';$reg=$d[$credit.'Oab26']??'';
 check(is_string($name)&&mb_strlen($name)<=110&&is_string($reg)&&strlen($reg)<=30,'Confira os créditos da matéria.');
 $name=trim($name);$reg=strtoupper(trim($reg));
 check(($name===''&&$reg==='')||($name!==''&&preg_match('~^(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO) [0-9][0-9.]{0,12}(-?[A-Z])?$~D',$reg)),'Informe nome e inscrição juntos. Exemplo de formato SP 123456.');
 $out[$credit.'26']=$name;$out[$credit.'Oab26']=$reg;
 }
 if($out['reviewer26']!==''&&in_array($d['status'],['Publicado','Agendado'],true))check($review!=='','Informe a data da revisão antes de publicar.');
 $acc=trim((string)($d['reviewerAccount29']??''));$out['reviewerAccount29']='';
 if($out['reviewer26']!==''){
  check(preg_match('/^[a-f0-9]{32}$/D',$acc)||$acc==='','Escolha o revisor entre as contas do escritório.');
  if(in_array($d['status'],['Publicado','Agendado'],true))check(reviewer29Ok($acc),'O revisor precisa ser uma conta ativa de advogado ou administrador. Escolha o revisor na lista.',403);
  $out['reviewerAccount29']=$acc;
 }
 $out['approval29']=($out['reviewer26']!==''&&in_array($d['status'],['Publicado','Agendado'],true)&&$owner&&($v['creditsConfirmed']??false)===true)?approval29Hash($out):(string)($d['approval29']??'');
 if($path==='/api/admin/save'&&in_array($d['status'],['Publicado','Agendado'],true)&&($out['author26']!==''||$out['reviewer26']!==''))check($owner&&($v['creditsConfirmed']??false)===true,'Confirme os créditos antes de publicar.',403);
 }
 if($page){
 check(in_array($d['footer']??'',['yes','no'],true));$out['footer']=$d['footer'];$out['category']='Página';
 if(isset($d['blocks'])){
 check(is_array($d['blocks'])&&count($d['blocks'])<=60);$parts=[];$devices=[];
 foreach($d['blocks'] as $b){
 check(isset($seed['componentTypes'][$b['type']])&&is_bool($b['on'])&&in_array($b['device'],['all','desktop','mobile'],true)&&in_array($b['motion'],['still','rise','fade'],true));
 $fields=array_slice($seed['componentTypes'][$b['type']],1);
 check(!array_diff(array_keys($b),array_merge($fields,['type','on','device','motion'])));
 foreach($fields as $k)check(text21($b[$k]??null,in_array($k,['body','second'])?24000:500),'Confira o bloco da página.');
 if(isset($b['image']))check(cover21($b['image']));
 if(isset($b['target']))check(isset($seed['destinations'][$b['target']])||preg_match('~^/(?:paginas|noticias|atuacao)/[a-z0-9-]{1,95}$~D',$b['target']));
 if($b['on']&&$b['type']!=='divider'){$devices[$b['device']]=1;foreach(['title','body','second','alt'] as $k)if(isset($b[$k]))$parts[]=$b[$k];}
 }
 check(isset($devices['all'])||isset($devices['mobile'],$devices['desktop']),'Adicione conteúdo para celular e computador.');
 $out['body']=implode("\n",$parts);$out['blocks']=$d['blocks'];
 }
 }else{
 check(in_array($d['category']??'',$seed['categories'],true),'Selecione a categoria.');
 if(in_array($d['status'],['Publicado','Agendado']))check(trim(preg_replace('/^\h*(?:\{[crj]\})?(?:#{2,3} |---\h*$|\[\[imagem:).*$/m','',$d['body']??''))!=='','Inclua o texto da matéria.');
 }
 check(text21($out['body']??'',24000),'Confira o conteúdo.');return $out;
}
function channels29View($v){
 $preview=$v!==null;
 $st0=state();$main=$st0['home']['whats'];$routes=routes29($st0);
 $cfg=channels29Cfg();$rev=0;
 if($preview){$cfg=['channels'=>[],'rules'=>[]];$in=$v['config']??null;if(is_array($in)){
   foreach(($in['channels']??[]) as $x)if(is_array($x)&&isset($x['id']))$cfg['channels'][]=['id'=>(string)$x['id'],'name'=>(string)($x['name']??''),'number'=>preg_replace('/\D/','',(string)($x['number']??''))];
   foreach(($in['rules']??[]) as $x)if(is_array($x))$cfg['rules'][]=['match'=>(string)($x['match']??''),'channel'=>(string)($x['channel']??'')];}}
 else{$row=has294()?one("SELECT revision FROM sa_config WHERE k='channels'"):null;$rev=$row?(int)$row['revision']:0;}
 $table=array_map(fn($r)=>['path'=>$r['path'],'label'=>$r['label'],'channel'=>channels29Name($r['path'],$cfg),'number'=>channels29Number($r['path'],$cfg,$main)],$routes);
 return ['ready'=>has294(),'main'=>$main,'config'=>$cfg,'revision'=>$rev,'routes'=>$routes,'table'=>$table];
}
function notice29Clean($d){
 check(is_array($d),'Confira os dados do comunicado.');
 $o=[];$s=fn($k,$min,$max,$msg)=>(function()use($d,$k,$min,$max,$msg){$v=trim((string)($d[$k]??''));check(mb_strlen($v)>=$min&&mb_strlen($v)<=$max&&!preg_match('/[\x00-\x08\x0b-\x1f\x7f]/u',$v),$msg);return $v;})();
 $o['title']=$s('title',1,80,'Informe o nome interno (até 80 caracteres).');
 check(in_array($d['kind']??'',['info','attention','warning','urgent'],true),'Escolha o tipo.');$o['kind']=$d['kind'];
 check(in_array($d['format']??'',['popup','banner','card'],true),'Escolha o formato.');$o['format']=$d['format'];
 $o['heading']=$s('heading',1,80,'Informe o título (até 80 caracteres).');
 $o['body']=$s('body',1,600,'Informe o texto (até 600 caracteres).');
 check(count(array_filter(explode("\n",$o['body']),'strlen'))<=6,'Use até 6 linhas no texto.');
 $label=trim((string)($d['buttonLabel']??''));check(mb_strlen($label)<=30&&!preg_match('/[\x00-\x1f\x7f]/u',$label),'O texto do botão pode ter até 30 caracteres.');
 $t=$d['buttonTarget']??'none';check(in_array($t,['none','whatsapp','phone','page','url'],true),'Escolha o destino do botão.');
 $val=trim((string)($d['buttonValue']??''));
 if($t==='page')check(preg_match('~^(?:/|/(?:buscar|noticias|privacidade)|/(?:paginas|noticias|atuacao)/[a-z0-9-]{1,95}|/#[a-z0-9-]{1,40})$~D',$val),'Escolha uma página do site para o botão.');
 elseif($t==='url')check(strlen($val)<=300&&preg_match('~^https://[^\s"\'<>()]{4,290}$~D',$val)&&filter_var($val,FILTER_VALIDATE_URL),'Use um link https válido, sem espaços.');
 else $val='';
 check($label===''||$t!=='none','Escolha o destino do botão ou deixe o texto vazio.');
 check($label!==''||$t==='none','Informe o texto do botão ou escolha "Sem botão".');
 $o['buttonLabel']=$label;$o['buttonTarget']=$t;$o['buttonValue']=$val;
 foreach(['start','end'] as $k){
  $v=$d[$k]??null;
  if($v===null||$v==='')$o[$k]=null;
  else{check(is_string($v)&&preg_match('/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z$/D',$v)&&strtotime($v)!==false,'Confira as datas de início e fim.');$o[$k]=gmdate('Y-m-d\TH:i:s\Z',strtotime($v));}
 }
 check(!$o['start']||!$o['end']||strtotime($o['end'])>strtotime($o['start']),'O fim precisa ser depois do início.');
 check(in_array($d['delayMode']??'',['load','seconds','scroll'],true),'Escolha quando o comunicado aparece.');$o['delayMode']=$d['delayMode'];
 $dv=(int)($d['delayValue']??0);
 if($o['delayMode']==='seconds')check($dv>=1&&$dv<=120,'Use de 1 a 120 segundos de espera.');
 elseif($o['delayMode']==='scroll')check($dv>=10&&$dv<=90,'Use de 10% a 90% de rolagem.');else $dv=0;
 $o['delayValue']=$dv;
 $du=(int)($d['duration']??0);check($du===0||($du>=5&&$du<=300),'A duração é 0 (até fechar) ou de 5 a 300 segundos.');$o['duration']=$du;
 check(in_array($d['freq']??'',['always','session','days','once'],true),'Escolha a frequência.');$o['freq']=$d['freq'];
 $days=(int)($d['days']??1);if($o['freq']==='days')check($days>=1&&$days<=90,'Use de 1 a 90 dias.');else $days=1;$o['days']=$days;
 check(in_array($d['pages']??'',['all','home','areas','blog','pages','custom'],true),'Escolha onde o comunicado aparece.');$o['pages']=$d['pages'];
 $paths=$d['paths']??[];check(is_array($paths)&&count($paths)<=10,'Use até 10 endereços.');
 $o['paths']=[];foreach($paths as $p){$p=trim((string)$p);if($p==='')continue;check(preg_match('~^/[A-Za-z0-9/_\-]{0,120}$~D',$p),'Endereço inválido: use apenas letras, números, hífen e barras, como /noticias/meu-artigo.');$o['paths'][]=$p;}
 check($o['pages']!=='custom'||$o['paths'],'Informe ao menos um endereço.');
 check(in_array($d['device']??'',['all','mobile','desktop'],true),'Escolha o dispositivo.');$o['device']=$d['device'];
 $wd=$d['weekdays']??[];check(is_array($wd),'Confira os dias da semana.');$o['weekdays']=[];foreach($wd as $w){check(is_int($w)&&$w>=0&&$w<=6,'Dia da semana inválido.');$o['weekdays'][]=$w;}
 $o['weekdays']=array_values(array_unique($o['weekdays']));sort($o['weekdays']);
 $hf=trim((string)($d['hourFrom']??''));$ht=trim((string)($d['hourTo']??''));
 check(($hf===''&&$ht==='')||(preg_match('/^([01]\d|2[0-3]):[0-5]\d$/D',$hf)&&preg_match('/^([01]\d|2[0-3]):[0-5]\d$/D',$ht)&&$hf!==$ht),'Informe os dois horários, diferentes entre si, ou deixe ambos vazios.');
 $o['hourFrom']=$hf;$o['hourTo']=$ht;
 $pr=(int)($d['priority']??3);check($pr>=1&&$pr<=5,'A prioridade vai de 1 a 5.');$o['priority']=$pr;
 return $o;
}
if($path==='/importar'){require BASE.'import.php';exit;}
if(preg_match('~^/media/(foto-[a-f0-9]{32})-(480|840)\.webp$~D',$path,$m)){
 $key=$m[1];check($owner||$role==='editor'||publicFile($key),'Imagem indisponível.',404);
 $f=has296()?one('SELECT mime,content FROM sa_variants WHERE id=? AND w=?',$key,(int)$m[2]):null;check($f,'Imagem indisponível.',404);header('Content-Type: '.$f['mime']);exit($f['content']);
}
if(preg_match('~^/media/(foto-[a-f0-9]{32})\.webp$~D',$path,$m)){
 $key=$m[1];check($owner||$role==='editor'||publicFile($key),'Imagem indisponível.',404);
 $f=one('SELECT mime,content FROM sa_files WHERE id=?',$key);check($f,'Imagem indisponível.',404);header('Content-Type: '.$f['mime']);exit($f['content']);
}
$op=substr($path,10);
if($path!=='/api/contact'){
 if(str_starts_with($path,'/api/admin')&&!$user)respond(['error'=>'Sua sessão terminou. Entre de novo para continuar.','session'=>false],401);
 check(str_starts_with($path,'/api/admin')&&$user,'Acesso restrito.',403);
 $mine30=in_array($op,['/ping','/account','/account-end','/account-codes','/account-password','/account-totp-start','/account-totp-confirm'],true);
 check($owner||$mine30||in_array($op,$role==='editor'?['','/save','/preview','/media','/history']:['','/inbox'],true),'Acesso restrito.',403);
}else check($post,'Método inválido.',405);
// V31.0: prontidão para publicar. Só lê e resume: nada muda o site, o DNS ou o config.php.
const READY31_MANUAL=[
 'dominio'=>['Domínio principal e www decididos','Escolher entre saleseassociados.com.br e www (o outro redireciona) e confirmar com quem cuida do DNS.'],
 'mx'=>['E-mail do domínio preservado','Conferir com a hospedagem que a troca não mexe nas caixas de e-mail (registros MX) antes de mudar o DNS.'],
 'textos'=>['Textos profissionais aprovados','O advogado responsável leu áreas, perguntas, ferramentas e artigos publicados.'],
 'rodape'=>['Identificação completa e termos de uso','Razão social, inscrição da sociedade e termos de uso aprovados para o rodapé.'],
 'ensaio'=>['Troca e volta ensaiadas numa cópia','Seguir o ROTEIRO-PUBLICACAO.md numa cópia, cronometrar e anotar o resultado.'],
 'autorizacao'=>['Autorização expressa do titular','Data e janela da troca combinadas. Só depois disso o responsável técnico muda live, origin e DNS.'],
];
function ready31Manual(){if(!has294())return [];$r=one("SELECT data FROM sa_config WHERE k='ready31'");$j=$r?json_decode($r['data'],true):[];return is_array($j)?$j:[];}
function ready31(){
 global $cfg,$live;
 $s=state();$h=$s['home'];$out=[];
 $add=function($group,$id,$label,$status,$detail,$go='')use(&$out){$out[]=['group'=>$group,'id'=>$id,'label'=>$label,'status'=>$status,'detail'=>$detail,'go'=>$go];};
 $G1='Conteúdo e dados do escritório';$G2='Operação e segurança';$G3='Decisões do escritório';
 $add($G1,'whats','WhatsApp principal',$h['whats']==='13997052730'?'ok':'warn',$h['whats']==='13997052730'?'(13) 99705-2730 em todo o site.':'O principal está diferente de (13) 99705-2730. Confira em Canais oficiais.','security');
 $txt=json_encode($s,JSON_UNESCAPED_UNICODE);$stray=array_values(array_filter(['Presidente Kennedy','1.234, sala 56'],fn($x)=>str_contains($txt,$x)));
 $hoursOk=str_contains($h['hours'],'17h30')&&stripos($h['hours'],'sábado fechado')!==false;
 $add($G1,'endereco','Endereço e horário',$stray||!$hoursOk||trim($h['address'])===''?'warn':'ok',$stray?'Ainda há texto antigo no site: "'.implode('", "',$stray).'". Procure em Editar site e nas páginas.':($hoursOk?$h['address'].' · '.$h['hours']:'O horário no site ("'.$h['hours'].'") difere do confirmado pelo escritório: segunda a sexta, das 9h às 17h30; sábado fechado. Ajuste em Editar site › Local e horário.'),'home');
 $of=office29Cfg();$team=$of['team']??[];$withOab=array_values(array_filter($team,fn($m)=>trim($m['oab']??'')!==''));$without=array_values(array_filter($team,fn($m)=>trim($m['oab']??'')===''));
 $add($G1,'email','E-mail público',($of['email']??'')!==''?'ok':'warn',($of['email']??'')!==''?$of['email']:'Sem e-mail público em Dados do escritório.','office29');
 $add($G1,'equipe','Advogados com OAB',$withOab?($without?'warn':'ok'):'office',$withOab?count($withOab).' publicado(s)'.($without?'; sem OAB (não aparecem): '.implode(', ',array_map(fn($m)=>$m['name'],$without)):'.'):'Nenhum advogado com OAB: a página O escritório fica sem equipe. Falta a inscrição'.($without?' de '.implode(', ',array_map(fn($m)=>$m['name'],$without)):'').'.','office29');
 $areas=areas21($h);$full=array_filter($areas,fn($t)=>($t['contentOn26']??'no')==='yes'&&trim($t['content26']??'')!=='');
 $add($G1,'areas','Conteúdo completo das áreas',count($full)===count($areas)&&$areas?'ok':'office',count($full).' de '.count($areas).' áreas com conteúdo revisado publicado. O texto jurídico vem do advogado (ROTEIRO-CONTEUDO-AREAS.md).','layout');
 $tl=tools30Cfg();$on=array_filter($tl,fn($t)=>!empty($t['on'])&&!empty($t['reviewDate']));
 $add($G1,'ferramentas','Ferramentas revisadas',count($on)===count($tl)?'ok':'office',count($on).' de '.count($tl).' no ar com revisão do escritório. As regras do sistema são proposta até o advogado aprovar.','tools30');
 $posts=array_filter($s,fn($p,$k)=>str_starts_with($k,'post-')&&online($p),ARRAY_FILTER_USE_BOTH);
 $test=array_filter($posts,fn($p)=>preg_match('/\b(teste|test|lorem)\b/iu',$p['title'].' '.$p['slug']));
 $add($G1,'artigos','Artigos publicados',$test?'warn':(count($posts)>=4?'ok':'office'),count($posts).' no ar'.($test?'. Parecem de teste: '.implode('; ',array_map(fn($p)=>$p['title'],array_slice($test,0,4))).'. Arquive ou mande para a lixeira.':'. Meta: um artigo útil por semana (Publicações › Calendário).'),'posts');
 $add($G1,'privacidade','Aviso de privacidade',mb_strlen(trim($h['privacy']??''))>=300?'ok':'warn',mb_strlen(trim($h['privacy']??''))>=300?'Texto presente; confira se está aprovado.':'Texto curto ou ausente em Editar site › Privacidade.','home');
 $hl=health28();$by=[];foreach($hl['checks'] as $c)$by[$c['id']]=$c;
 foreach(['dbbackup'=>'Backup do banco','backup'=>'Backup de conteúdo','restore'=>'Teste de restauração','retention'=>'Retenção de pedidos','mail'=>'Alerta de novos pedidos'] as $id=>$label)if(isset($by[$id]))$add($G2,$id,$label,$by[$id]['status']==='ok'?'ok':'warn',$by[$id]['detail'],'health');
 $add($G2,'schema','Banco atualizado',$hl['migration']?'warn':'ok',$hl['migration']?'Migração pendente: aplique em Saúde.':'Sem migração pendente.','health');
 $admins=dbq("SELECT role FROM sa_users WHERE role IN ('owner','reserve') AND pass IS NOT NULL")->fetchAll();
 $add($G2,'admins','Segundo administrador',count($admins)>=2?'ok':'warn',count($admins)>=2?'Titular e administrador de emergência ativos.':'Só há um administrador. Convide o administrador de emergência em Equipe.','team');
 $own=one("SELECT code FROM sa_users WHERE role='owner' AND pass IS NOT NULL ORDER BY stamp LIMIT 1");$codes=$own?(int)one('SELECT COUNT(*) AS n FROM sa_recovery WHERE account=?',$own['code'])['n']:0;
 $add($G2,'codigos','Códigos de reserva do titular',$codes?'ok':'warn',$codes?$codes.' códigos guardados.':'O titular ainda não gerou códigos de reserva (Minha conta).','account30');
 $add($G2,'https','Endereço seguro',str_starts_with($cfg['origin'],'https://')?'ok':'warn','Origem atual: '.$cfg['origin'].($live?' (produção).':' (homologação; a produção só é ligada na troca autorizada).'),'');
 $m=ready31Manual();
 foreach(READY31_MANUAL as $id=>[$label,$hint]){$d=$m[$id]??null;$add($G3,$id,$label,$d?'ok':'office',$d?'Decidido em '.date('d/m/Y',strtotime($d['when'])).' por '.$d['by'].($d['note']!==''?': '.$d['note']:'.'):$hint,'');}
 $n=['ok'=>0,'warn'=>0,'office'=>0];foreach($out as $i)$n[$i['status']]++;
 return ['items'=>$out,'counts'=>$n,'ready'=>$n['warn']===0&&$n['office']===0,'generated'=>stamp(),'manualKeys'=>array_keys(READY31_MANUAL),'canSave'=>has294()];
}
if($op==='/prontidao'){
 check($owner,'Acesso restrito.',403);
 if($post){
  check(has294(),'Aplique as migrações em Saúde antes.',409);
  $in=json_decode(file_get_contents('php://input',false,null,0,4000),true);check(is_array($in));
  $id=(string)($in['id']??'');check(isset(READY31_MANUAL[$id]),'Item inválido.');
  $note=trim((string)($in['note']??''));check(mb_strlen($note)<=300&&!preg_match('/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f<>]/u',$note),'Anotação: até 300 caracteres, sem os sinais < e >.');
  limitHits('ready31'.$user['code'],40,900);
  $m=ready31Manual();
  if(!empty($in['undo']))unset($m[$id]);else $m[$id]=['when'=>stamp(),'by'=>$user['email'],'note'=>$note];
  dbq("INSERT INTO sa_config(k,data,revision,updated,actor) VALUES('ready31',?,1,?,?) ON DUPLICATE KEY UPDATE data=VALUES(data),revision=revision+1,updated=VALUES(updated),actor=VALUES(actor)",encode($m),stamp(),$user['email']);
  eventLog(!empty($in['undo'])?'Decisão de publicação reaberta':'Decisão de publicação registrada',READY31_MANUAL[$id][0]);
 }
 respond(ready31());
}
// V30.8: Minha conta dentro do painel (vale para todos os perfis).
function acctKey30(){global $cfg;return hash('sha256','acct30|'.($cfg['secret_key']??'').'|'.($cfg['password']??''),true);}
if($op==='/ping')respond(['ok'=>true]);
if($mine30){
 $me=$user['code'];$here=$_SESSION['ref']??'';
 $in=[];
 if($post){check(str_starts_with($_SERVER['CONTENT_TYPE']??'','application/json'));$in=json_decode(file_get_contents('php://input',false,null,0,4000),true);check(is_array($in));}
 $acct=fn()=>one('SELECT * FROM sa_users WHERE code=?',$me);
 if($op==='/account'){
  $r=$acct();
  respond(['email'=>$r['email'],'role'=>$r['role'],'lastLogin'=>$r['last_login'],'codes'=>(int)one('SELECT COUNT(*) AS n FROM sa_recovery WHERE account=?',$me)['n'],'keepAvailable'=>has308(),
   'sessions'=>array_map(fn($x)=>['id'=>$x['id'],'device'=>$x['device'],'started'=>(int)$x['started'],'seen'=>(int)$x['seen'],'keep'=>(int)$x['keep']===1,'current'=>$x['id']===$here,'ends'=>min((int)$x['seen']+sessionLimits30((int)$x['keep']===1)[0],(int)$x['started']+sessionLimits30((int)$x['keep']===1)[1])],activeSessions30($me))]);
 }
 check($post,'Método inválido.',405);
 if($op==='/account-end'){
  $id=(string)($in['id']??'');
  if($id==='others')dbq('DELETE FROM sa_sessions WHERE account=? AND id<>?',$me,$here);
  else{check(preg_match('/^[0-9a-f]{32}$/D',$id)&&$id!==$here,'Escolha outro aparelho.');dbq('DELETE FROM sa_sessions WHERE account=? AND id=?',$me,$id);}
  eventLog('Sessões encerradas');respond(['ok'=>true]);
 }
 limitHits('account'.$me,12,900);
 $r=$acct();
 if($op==='/account-totp-confirm'){
  $sec=(string)($in['secret']??'');$exp=(int)($in['exp']??0);
  check(preg_match('/^[A-Z2-7]{32}$/D',$sec)&&$exp>time()&&hash_equals(hash_hmac('sha256',$me.'|'.$sec.'|'.$exp,acctKey30()),(string)($in['ticket']??'')),'O tempo para configurar acabou. Recomece a troca.',403);
  $code=(string)($in['otp']??'');$step=intdiv(time(),30);$ok=0;
  if(preg_match('/^\d{6}$/D',$code))foreach([$step-1,$step,$step+1] as $n)if(hash_equals(totp($sec,$n),$code))$ok=$n;
  check($ok,'Código incorreto. Confira se leu o QR code novo e se a hora do celular está automática.');
  dbq('UPDATE sa_users SET secret=?,last_step=GREATEST(last_step,?) WHERE code=?',secretSeal($sec),$ok,$me);
  eventLog('Autenticador trocado');respond(['ok'=>true]);
 }
 check(is_string($in['password']??null)&&password_verify($in['password'],$r['pass']),'A senha atual não confere.',403);
 if($op==='/account-codes'){
  $db->beginTransaction();
  dbq('UPDATE sa_users SET generation=generation+1 WHERE code=?',$me);
  dbq('DELETE FROM sa_recovery WHERE account=?',$me);
  $codes=[];
  for($i=0;$i<8;$i++){$t=bin2hex(random_bytes(12));dbq('INSERT INTO sa_recovery VALUES(?,?)',$me,hash('sha256',$t));$codes[]=implode('-',str_split($t,6));}
  eventLog('Códigos de reserva renovados');$db->commit();respond(['codes'=>$codes]);
 }
 $valid=otp22($r,$in['otp']??'');
 check($valid,'O código do aplicativo não confere. Aguarde o próximo e tente de novo.',403);
 dbq('UPDATE sa_users SET last_step=? WHERE code=? AND last_step<?',$valid,$me,$valid);
 if($op==='/account-password'){
  $np=$in['newPassword']??'';
  check(is_string($np)&&strlen($np)>=12&&strlen($np)<=72,'Use de 12 a 72 caracteres na nova senha.');
  check(!password_verify($np,$r['pass']),'A nova senha deve ser diferente da atual.');
  $db->beginTransaction();
  dbq('UPDATE sa_users SET pass=? WHERE code=?',password_hash($np,PASSWORD_DEFAULT),$me);
  $n=dbq('DELETE FROM sa_sessions WHERE account=? AND id<>?',$me,$here)->rowCount();
  eventLog('Senha trocada');$db->commit();respond(['ok'=>true,'ended'=>$n]);
 }
 if($op==='/account-totp-start'){
  $sec='';for($i=0;$i<32;$i++)$sec.='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'[random_int(0,31)];
  $exp=time()+900;
  respond(['secret'=>$sec,'exp'=>$exp,'ticket'=>hash_hmac('sha256',$me.'|'.$sec.'|'.$exp,acctKey30()),
   'uri'=>'otpauth://totp/'.rawurlencode('Sales & Associados:'.$r['email']).'?secret='.$sec.'&issuer='.rawurlencode('Sales & Associados').'&digits=6&period=30']);
 }
}
if($op==='/checklist'){
 check($owner,'Acesso restrito.',403);
 $items=json_decode(file_get_contents(BASE.'checklist.json'),true,64,JSON_THROW_ON_ERROR);
 if($post){
 check(str_starts_with($_SERVER['CONTENT_TYPE']??'','application/json'));
 $data=json_decode(file_get_contents('php://input',false,null,0,6000),true);
 $id=$data['item']??'';
 if(is_array($data)&&(isset($data['report'])||isset($data['removeReport']))){
  check(is_string($id)&&isset($items[$id]),'Item inexistente.');check(has294(),'Aplique a migração em Saúde antes de relatar.',409);
  limitHits('chkrep'.$user['code'],120,3600);
  $db->beginTransaction();
  $row=one("SELECT data,revision FROM sa_config WHERE k='checklist-reports' FOR UPDATE");$all=$row?(json_decode($row['data'],true)?:[]):[];
  $list=$all[$id]??[];
  if(isset($data['removeReport'])){
   $rid=(string)$data['removeReport'];$n0=count($list);$list=array_values(array_filter($list,fn($r)=>$r['id']!==$rid));check(count($list)<$n0,'Relato não encontrado.',404);
   eventLog('Relato do checklist removido',$id);
  }else{
   $r=$data['report'];check(is_array($r),'Confira o relato.');
   $res=(string)($r['result']??'');$dev=(string)($r['device']??'');$note=trim((string)($r['note']??''));
   check(in_array($res,['ok','problem','doubt'],true),'Escolha o resultado: funcionou, com problema ou dúvida.');
   check(in_array($dev,['computer','phone','both','na'],true),'Escolha onde você testou.');
   check(mb_strlen($note)<=1000&&!preg_match('/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/u',$note),'Use até 1.000 caracteres no relato.');
   check($res==='ok'||mb_strlen($note)>=5,'Descreva o problema ou a dúvida (pelo menos 5 caracteres).');
   check(count($list)<30,'Este item já tem 30 relatos. Remova algum antes de adicionar outro.');
   array_unshift($list,['id'=>uid(),'result'=>$res,'device'=>$dev,'note'=>$note,'by'=>$user['email'],'at'=>stamp(),'app'=>APP_VERSION]);
   eventLog('Relato do checklist ('.['ok'=>'funcionou','problem'=>'problema','doubt'=>'dúvida'][$res].')',$id);
  }
  if($list)$all[$id]=$list;else unset($all[$id]);
  dbq("REPLACE INTO sa_config(k,data,revision,updated,actor) VALUES('checklist-reports',?,?,?,?)",encode($all),(int)($row['revision']??0)+1,stamp(),$user['email']);
  $db->commit();
  respond(['ok'=>true,'reports'=>(object)$all]);
 }
 check(is_string($id)&&isset($items[$id])&&is_bool($data['checked']??null));
 $db->beginTransaction();
 if($data['checked'])dbq('INSERT IGNORE INTO sa_checks VALUES(?,?,?)',$id,stamp(),$user['email']);
 else dbq('DELETE FROM sa_checks WHERE item=?',$id);
 eventLog($data['checked']?'Requisito conferido':'Conferência reaberta',$id);$db->commit();
 }
 $checked=[];foreach(dbq('SELECT * FROM sa_checks') as $row)if(isset($items[$row['item']]))$checked[$row['item']]=$row;
 $rep=[];if(has294()){try{$rr=one("SELECT data FROM sa_config WHERE k='checklist-reports'");if($rr)$rep=json_decode($rr['data'],true)?:[];}catch(Throwable $e){}}
 respond(['items'=>$items,'checked'=>(object)$checked,'reports'=>(object)$rep,'ready'=>has294(),'app'=>['version'=>APP_VERSION,'schema'=>schema28()]]);
}
if(!$post){
 if($op==='/overview'){
 $since=date('Y-m-d',strtotime('-29 days'));$days=[];$paths=[];
 foreach(dbq('SELECT * FROM sa_views WHERE day>=? ORDER BY day',$since) as $r){
 $days[$r['day']]=($days[$r['day']]??0)+$r['total'];$paths[$r['path']]=($paths[$r['path']]??0)+$r['total'];
 }
 arsort($paths);$pairs=[];foreach(array_slice($paths,0,10,true) as $k=>$n)$pairs[]=[$k,$n];
 respond(['campaigns'=>dbq('SELECT * FROM sa_campaigns WHERE day>=? ORDER BY day DESC',date('Y-m-d',strtotime('-59 days')))->fetchAll(),'actions'=>dbq('SELECT day,path,kind,total FROM sa_actions WHERE day>=? ORDER BY day DESC',$since)->fetchAll(),'days'=>(object)$days,'paths'=>$pairs,'today'=>date('Y-m-d'),'since'=>$since,'mail'=>!!$cfg['notify'],'staging'=>!measureOn(),'team'=>dbq("SELECT code,email,role,stamp,last_login FROM sa_users WHERE role<>'owner' ORDER BY email")->fetchAll(),'events'=>dbq('SELECT stamp,actor,action,target FROM sa_activity ORDER BY id DESC LIMIT 100')->fetchAll()]);
 }
 if($op==='/saude'){check($owner,'Acesso restrito.',403);respond(health28());}
 if($op==='/atendimento'){check($owner,'Acesso restrito.',403);respond(['ready'=>has292(),'retention_days'=>setting29('retention_days',''),'retention_cfg'=>(int)($cfg['retention_days']??0),'purge_on'=>($cfg['purge_enabled']??false)===true,'qualify_rule'=>setting29('qualify_rule',''),'gate'=>gate29Hash()!==''&&!$live,'gateByConfig'=>($cfg['gate_off']??false)===true,'return_note'=>setting29('return_note',''),'live'=>$live,'measure'=>measureOn(),'measureByConfig'=>($cfg['measure']??false)===true]);}
 if($op==='/reviewers'){
  $rows=dbq("SELECT code,email,role FROM sa_users WHERE role IN ('owner','reserve','lawyer') AND pass IS NOT NULL AND pass<>'' ORDER BY email")->fetchAll();
  respond(['items'=>$rows]);
 }
 if($op==='/links29'){
  check($owner,'Acesso restrito.',403);
  $st0=state();$routes=routes29($st0);$rep=links29Scan($st0,$routes);
  $row=has294()?one("SELECT revision FROM sa_config WHERE k='redirects'"):null;
  $tot=(int)one('SELECT COUNT(*) c FROM sa_files')['c'];$done=has296()?(int)one('SELECT COUNT(DISTINCT id) c FROM sa_variants')['c']:0;
  respond($rep+['variants'=>['ready'=>has296(),'gd'=>function_exists('imagescale'),'total'=>$tot,'done'=>$done],'ready'=>has294(),'redirects'=>redirects29List(),'revision'=>$row?(int)$row['revision']:0,'routes'=>$routes,'fromConfig'=>array_map(fn($f,$t)=>['from'=>$f,'to'=>$t],array_keys($cfg['redirects']??[]),array_values($cfg['redirects']??[]))]);
 }
 if($op==='/indicators'){
 check($owner,'Acesso restrito.',403);
 $q=has296();$since=gmdate('Y-m-d\TH:i:s\Z',time()-30*86400);$prev=gmdate('Y-m-d\TH:i:s\Z',time()-60*86400);
 $rows=dbq('SELECT stamp,status,closed_at,origin,'.($q?'qualification':'NULL AS qualification').' FROM sa_inbox WHERE stamp>=?',$prev)->fetchAll();
 $calc=function($set){
  $set=array_values(array_filter($set,fn($r)=>($r['qualification']??'')!=='test'));$n=count($set);
  $att=count(array_filter($set,fn($r)=>$r['status']!=='Novo'));
  $qy=count(array_filter($set,fn($r)=>($r['qualification']??'')==='qualified'));$qn=count(array_filter($set,fn($r)=>($r['qualification']??'')==='not'));
  $late=count(array_filter($set,fn($r)=>$r['status']==='Novo'&&strtotime($r['stamp'])<time()-86400));
  $d=[];foreach($set as $r)if($r['status']==='Concluído'&&$r['closed_at'])$d[]=(int)$r['closed_at']-strtotime($r['stamp']);sort($d);
  $med=$d?$d[intdiv(count($d),2)]:null;$org=[];foreach($set as $r){$o=trim((string)$r['origin'])?:'Sem origem';$org[$o]=($org[$o]??0)+1;}arsort($org);
  return ['requests'=>$n,'attended'=>$att,'attendedPct'=>$n?round(100*$att/$n):null,'qualified'=>$qy,'notQualified'=>$qn,'evaluated'=>$qy+$qn,'qualifiedPct'=>($qy+$qn)?round(100*$qy/($qy+$qn)):null,'newOver24h'=>$late,'medianCloseHours'=>$med!==null?round($med/3600,1):null,'origins'=>array_slice($org,0,6,true)];
 };
 $cur=array_filter($rows,fn($r)=>$r['stamp']>=$since);$old=array_filter($rows,fn($r)=>$r['stamp']<$since);
 $tests=count(array_filter($rows,fn($r)=>($r['qualification']??'')==='test'));
 respond(['ready'=>$q,'current'=>$calc($cur),'previous'=>$calc($old),'excludedTests'=>$tests,'rule'=>setting29('qualify_rule','')]);
}
if($op==='/office'){
  check($owner,'Acesso restrito.',403);
  $row=has294()?one("SELECT revision FROM sa_config WHERE k='office'"):null;
  respond(['ready'=>has294(),'office'=>office29Cfg(),'revision'=>$row?(int)$row['revision']:0,'saved'=>!!$row]);
 }
 if($op==='/tools'){
  check($owner,'Acesso restrito.',403);
  $row=has294()?one("SELECT revision FROM sa_config WHERE k='tools'"):null;
  respond(['ready'=>has294(),'tools'=>tools30Cfg(),'defaults'=>tools30Defaults(),'updates'=>tools30Updates(tools30Cfg()),'home'=>['title'=>setting29('tools_home_title',''),'text'=>setting29('tools_home_text','')],'pack'=>['version'=>TOOLS30_PACK_VERSION,'date'=>TOOLS30_PACK_DATE,'changes'=>TOOLS30_PACK_CHANGES[TOOLS30_PACK_VERSION]??[]],'revision'=>$row?(int)$row['revision']:0,'slugs'=>TOOLS30]);
 }
 if($op==='/channels'){check($owner,'Acesso restrito.',403);respond(channels29View(null));}
  if($op==='/verifier'){
  check($owner,'Acesso restrito.',403);
  $row=has294()?one("SELECT revision,updated,actor FROM sa_config WHERE k='verifier'"):null;
  $o=$s0=null;$st=state()['home'];
  respond(['ready'=>has294(),'config'=>verifier29Cfg(),'defaults'=>verifier29Defaults(),'saved'=>!!$row,'revision'=>$row?(int)$row['revision']:0,'official'=>['fixed'=>$st['fixed'],'whats'=>$st['whats'],'extra'=>array_values(array_filter(array_map('trim',explode(',',channels29Apply($st,'/')['extra']==='Nenhum'?'':channels29Apply($st,'/')['extra']))))]]);
 }
 if($op==='/notices'){
  check($owner,'Acesso restrito.',403);
  $rows=has293()?dbq('SELECT id,data,enabled,updated,actor,revision FROM sa_notices ORDER BY updated DESC')->fetchAll():[];
  foreach($rows as &$r){$r['data']=json_decode($r['data'],true);$r['enabled']=(bool)$r['enabled'];$r['revision']=(int)$r['revision'];}
  respond(['ready'=>has293(),'items'=>$rows,'now'=>stamp()]);
 }
 if($op==='/edits')respond(dbq('SELECT seq,item,stamp FROM sa_revisions ORDER BY seq DESC LIMIT 30')->fetchAll());
 $s=state();
 if($op==='/history'){
 $k=$_GET['item']??'home';check($owner||in_array($s[$k]['status']??'',['Rascunho','Em revisão'],true),'Acesso restrito.',403);
 if($owner)respond(dbq('SELECT r.seq,r.stamp,r.data,u.email AS savedBy FROM sa_revisions r LEFT JOIN sa_users u ON u.code=r.actor WHERE r.item=? ORDER BY r.seq DESC LIMIT 30',$k)->fetchAll());
 respond(dbq('SELECT seq,stamp,data FROM sa_revisions WHERE item=? ORDER BY seq DESC LIMIT 30',$k)->fetchAll());
 }
 check($op==='','Rota indisponível.',404);
 $out=$owner?$s:['home'=>['logo'=>$s['home']['logo']]];
 if($role==='editor')foreach($s as $id=>$p)if(in_array($p['status']??'',['Rascunho','Em revisão'],true))$out[$id]=$p;
 respond(['agents'=>$role==='editor'?[]:dbq("SELECT code,email FROM sa_users WHERE pass IS NOT NULL AND role IN ('owner','reserve','lawyer','service') ORDER BY email")->fetchAll(),'role'=>$owner?'owner':$role,'realRole'=>$role,'staging'=>!$live&&($cfg['staging_badge']??true)!==false,'measure'=>measureOn(),'primary'=>$role==='owner','qualifyRule'=>setting29('qualify_rule',''),'code'=>$user['code'],'email'=>$user['email'],'state'=>$out,'categories'=>$seed['categories'],'library'=>in_array($role,['service','lawyer'])?[]:library21(),'inbox'=>$role==='editor'?[]:dbq('SELECT * FROM sa_inbox ORDER BY stamp DESC')->fetchAll()]+($owner?['info22'=>($live?'Domínio oficial':'Homologação · indexação bloqueada').' · '.(empty($cfg['privacy_email'])?'Canal de privacidade por telefone':'E-mail de privacidade configurado').' · '.(empty($cfg['retention_days'])?'Prazo de retenção pendente':((int)$cfg['retention_days']).' dias após a conclusão').' · '.(empty($cfg['purge_enabled'])?'Exclusão automática desativada':'Exclusão habilitada via tarefa agendada').' · '.(empty($cfg['backup_dir'])?'Backup automático sem configuração':'Última cópia automática registrada em '.(one("SELECT stamp FROM sa_activity WHERE action='Backup automático verificado' ORDER BY id DESC LIMIT 1")['stamp']??'nenhuma execução')),'services'=>array_keys(areas21($s['home'])),'blockNames'=>$seed['blockNames'],'defaults'=>$seed['state']['home']]:[]));
}
if($op==='/media'){
 $name=trim($_GET['nome']??'');$raw=file_get_contents('php://input',false,null,0,1250001);
 check(text21($name,90)&&strlen($raw)<=1250000);$info=@getimagesizefromstring($raw);
 check($info&&in_array($info['mime'],['image/jpeg','image/webp'],true)&&$info[0]===1440&&$info[1]===720,'Confira a imagem de 1440 × 720.');
 $key='foto-'.uid();$stamp=stamp();$size=strlen($raw);
 dbq('INSERT INTO sa_files VALUES(?,?,?,?,0,?,?,?)',$key,$name,'',$stamp,$info['mime'],$size,$raw);
 $vars=variants29Store($key,$raw);
 eventLog('Imagem adicionada',$key);respond(['key'=>$key,'title'=>$name,'stamp'=>$stamp,'size'=>$size,'variants'=>$vars]);
}
check(str_starts_with($_SERVER['CONTENT_TYPE']??'','application/json'),'Use JSON.',415);
$raw=file_get_contents('php://input',false,null,0,900001);
check(strlen($raw)<=900000&&is_array($v=json_decode($raw,true,128)));
$now=stamp();
if($path==='/api/contact'){
 check(empty($v['website'])&&text21($v['name']??'',60)&&in_array($v['kind']??'',['Orientação previdenciária','Consulta online','Consulta presencial','Contato suspeito'],true));
 $phone=phone21($v['phone']??'');$subject=$v['kind']==='Contato suspeito'?phone21($v['suspect']??''):($v['subject']??'');
 check($phone&&($v['kind']==='Contato suspeito'?$subject:in_array($subject,['Manhã','Tarde','Sem preferência'],true)),'Confira o telefone e o assunto.');
 limitHits('form'.$_SERVER['REMOTE_ADDR'],30,3600);limitHits('phone'.$phone,5,3600);
 $channel=$v['channel']??'Formulário';$reply=$v['reply']??'Sem preferência';
 check(in_array($channel,['Formulário','Guia de atendimento'],true)&&in_array($reply,['Sem preferência','WhatsApp','Ligação'],true));
 $campaign=empty($v['test'])?campaign24($_COOKIE['sa_origin24']??null):null;
 $new=has29();$id=uid();$token=$v['token']??null;
 check(!$new||$token===null||(is_string($token)&&preg_match('/^[a-f0-9]{32}$/D',$token)),'Confira os dados enviados.');
 $origin=$new&&validRoute28($v['page']??null)?$v['page']:null;
 $sit=null;$dec=null;
 if(has291()&&$v['kind']!=='Contato suspeito'){
  $sits=['Ainda não fiz o pedido','Fiz o pedido e aguardo','Pedido negado','Benefício suspenso ou cortado','Não sei'];
  $s0=$v['situation']??'';check(is_string($s0)&&($s0===''||in_array($s0,$sits,true)),'Confira a situação informada.');
  $sit=$s0===''?null:$s0;$d0=$v['decision']??'';
  if($d0!==''){
   check(is_string($d0)&&preg_match('/^\d{4}-\d{2}-\d{2}$/D',$d0)&&date('Y-m-d',strtotime($d0)?:0)===$d0&&$d0<=date('Y-m-d')&&$d0>=date('Y-m-d',strtotime('-15 years')),'Confira a data da decisão: use uma data válida, que não seja futura, dos últimos 15 anos.');
   $dec=in_array($sit,['Pedido negado','Benefício suspenso ou cortado'],true)?$d0:null;
  }
 }
 $cols=['id'=>$id,'kind'=>$v['kind'],'name'=>trim($v['name']),'phone'=>$phone,'subject'=>$subject,'stamp'=>$now,'status'=>'Novo','channel'=>$channel,'reply'=>$reply,'campaign'=>$campaign];
 if($new)$cols+=['origin'=>$origin,'token'=>$token];
 if(has291())$cols+=['situation'=>$sit,'decision_date'=>$dec];
 $db->beginTransaction();
 try{dbq('INSERT INTO sa_inbox('.implode(',',array_keys($cols)).') VALUES('.implode(',',array_fill(0,count($cols),'?')).')',...array_values($cols));}
 catch(PDOException $e){
  if($e->getCode()==='23000'&&$new&&$token!==null){$db->rollBack();respond(['ok'=>true,'duplicate'=>true]);}
  throw $e;
 }
 if($campaign)dbq('INSERT INTO sa_campaigns(day,campaign,requests) VALUES(?,?,1) ON DUPLICATE KEY UPDATE requests=requests+1',date('Y-m-d'),$campaign);
 $db->commit();
 if(measure23()&&empty($v['test']))try{action23($origin??'/','Pedido enviado');}catch(Throwable $err){error_log('Sales: estatística indisponível');}
 $alert='sem-email';
 if(filter_var($cfg['notify'],FILTER_VALIDATE_EMAIL)){
 $ok=alertMail28('Novo contato no site','Entre no painel para conferir o novo pedido.');
 $alert=$ok?'enviado':'falhou';
 eventLog($ok?'Alerta enviado ao servidor de e-mail':'Falha ao enviar alerta');
 }
 if($new)try{dbq('UPDATE sa_inbox SET alert=? WHERE id=?',$alert,$id);}catch(Throwable $err){error_log('Sales: estado do alerta indisponível');}
 respond(['ok'=>true]);
}
if($op==='/gate'){
 check($owner,'Acesso restrito.',403);check(has292(),'Aplique a migração em Saúde antes de salvar esta configuração.',409);check(!$live,'O acesso por código vale apenas para o endereço de teste.',409);
 limitHits('gate-admin'.$user['code'],20,3600);
 if(($v['off']??false)===true){dbq("DELETE FROM sa_settings WHERE k='gate_hash'");eventLog('Acesso por código ao ambiente de teste desativado');respond(['ok'=>true,'active'=>false]);}
 $code=(string)($v['code']??'');check(mb_strlen($code)>=10&&mb_strlen($code)<=100&&!preg_match('/[\x00-\x1f\x7f]/u',$code),'Use um código de 10 a 100 caracteres.');
 dbq("REPLACE INTO sa_settings VALUES('gate_hash',?,?)",password_hash($code,PASSWORD_DEFAULT),stamp());
 eventLog('Código de acesso ao ambiente de teste definido');
 setcookie('sa_gate29',gate29Token((string)one("SELECT v FROM sa_settings WHERE k='gate_hash'")['v']),['expires'=>time()+30*86400,'path'=>'/','secure'=>true,'httponly'=>true,'samesite'=>'Lax']);
 respond(['ok'=>true,'active'=>true]);
}
if($op==='/atendimento'){
 check($owner,'Acesso restrito.',403);
 check(has292(),'Aplique a migração em Saúde antes de salvar esta configuração.',409);
 limitHits('atendimento'.$user['code'],30,3600);
 $note=$v['return_note']??'';
 check(is_string($note)&&mb_strlen(trim($note))<=160&&!preg_match('/[\x00-\x1f\x7f<>]/u',$note),'Use até 160 caracteres, sem quebras de linha nem sinais < >.');
 $note=trim($note);
 if(array_key_exists('retention_days',$v)){$rd=$v['retention_days'];check($rd===''||$rd===null||(is_int($rd)&&($rd===0||($rd>=30&&$rd<=3650))),'O prazo de retenção vai de 30 a 3650 dias (ou vazio para usar o config.php).');
  if($rd===''||$rd===null)dbq("DELETE FROM sa_settings WHERE k='retention_days'");else dbq("REPLACE INTO sa_settings VALUES('retention_days',?,?)",(string)$rd,stamp());eventLog('Prazo de retenção definido',$rd===''||$rd===null?'config.php':(string)$rd.' dias');}
 if(array_key_exists('qualify_rule',$v)){$qr=trim((string)$v['qualify_rule']);check(mb_strlen($qr)<=300&&!preg_match('/[\x00-\x1f\x7f<>]/u',$qr),'O critério pode ter até 300 caracteres, sem quebras de linha nem sinais < >.');if($qr==='')dbq("DELETE FROM sa_settings WHERE k='qualify_rule'");else dbq("REPLACE INTO sa_settings VALUES('qualify_rule',?,?)",$qr,stamp());eventLog('Critério de contato qualificado atualizado');}
 if($note==='')dbq("DELETE FROM sa_settings WHERE k='return_note'");
 else dbq("REPLACE INTO sa_settings VALUES('return_note',?,?)",$note,stamp());
 if(array_key_exists('measure',$v)){
  check(is_bool($v['measure']),'Confira a opção de medição.');
  dbq("REPLACE INTO sa_settings VALUES('measure',?,?)",$v['measure']?'on':'off',stamp());
  eventLog($v['measure']?'Medição ligada em homologação':'Medição desligada em homologação');
 }
 eventLog('Configuração de atendimento atualizada','prazo de retorno');
 respond(['ok'=>true,'return_note'=>$note]);
}
if($op==='/variants-build'){
 check($owner,'Acesso restrito.',403);check(has296(),'Aplique a migração em Saúde antes de gerar as variantes.',409);check(function_exists('imagescale'),'A hospedagem não tem a biblioteca de imagens (GD).',409);
 limitHits('variants'.$user['code'],60,3600);
 $made=0;$rows=dbq('SELECT id FROM sa_files WHERE id NOT IN (SELECT id FROM sa_variants) ORDER BY stamp DESC LIMIT 8')->fetchAll();
 foreach($rows as $r){$f=one('SELECT content FROM sa_files WHERE id=?',$r['id']);if($f&&variants29Store($r['id'],$f['content'])===0)dbq('REPLACE INTO sa_variants VALUES(?,?,?,?)',$r['id'],1,'image/none','');$made++;}
 $left=(int)one('SELECT COUNT(*) c FROM sa_files WHERE id NOT IN (SELECT id FROM sa_variants)')['c'];
 if($made)eventLog('Variantes de imagem geradas',$made.' imagem(ns)');
 respond(['ok'=>true,'made'=>$made,'left'=>$left]);
}
if($op==='/redirects-save'){
 check($owner,'Acesso restrito.',403);check(has294(),'Aplique a migração em Saúde antes de salvar.',409);
 limitHits('redirects'.$user['code'],60,3600);
 $routes=array_column(routes29(state()),'path');
 $db->beginTransaction();
 $row=one("SELECT revision FROM sa_config WHERE k='redirects' FOR UPDATE");
 $clean=redirects29Clean($v['redirects']??null,$routes);
 check((int)($row['revision']??0)===(int)($v['revision']??-1),'Outra pessoa alterou os redirecionamentos. Atualize a tela.',409);
 dbq("REPLACE INTO sa_config(k,data,revision,updated,actor) VALUES('redirects',?,?,?,?)",encode($clean),(int)($row['revision']??0)+1,stamp(),$user['email']);
 eventLog('Redirecionamentos atualizados',count($clean).' regra(s)');$db->commit();
 respond(['ok'=>true,'revision'=>(int)($row['revision']??0)+1]);
}
if($op==='/office-save'){
 check($owner,'Acesso restrito.',403);check(has294(),'Aplique a migração em Saúde antes de salvar.',409);
 limitHits('office'.$user['code'],60,3600);
 $db->beginTransaction();
 $row=one("SELECT revision FROM sa_config WHERE k='office' FOR UPDATE");
 $clean=office29Clean($v['office']??null);
 check((int)($row['revision']??0)===(int)($v['revision']??-1),'Outra pessoa alterou estes dados. Atualize a tela.',409);
 dbq("REPLACE INTO sa_config(k,data,revision,updated,actor) VALUES('office',?,?,?,?)",encode($clean),(int)($row['revision']??0)+1,stamp(),$user['email']);
 eventLog('Dados públicos do escritório atualizados',count($clean['team']).' pessoa(s)');$db->commit();
 respond(['ok'=>true,'revision'=>(int)($row['revision']??0)+1]);
}
if($op==='/tools-home'){
 check($owner,'Acesso restrito.',403);check(has292(),'Aplique a migração em Saúde antes de salvar.',409);
 limitHits('toolshome'.$user['code'],60,3600);
 foreach(['title'=>60,'text'=>160] as $k=>$mx){$val=trim((string)($v[$k]??''));check(mb_strlen($val)<=$mx&&!preg_match('/[\x00-\x1f\x7f<>]/u',$val),'O '.($k==='title'?'título':'texto').' pode ter até '.$mx.' caracteres, sem os sinais < e >.');
  if($val==='')dbq("DELETE FROM sa_settings WHERE k=?",'tools_home_'.$k);else dbq("REPLACE INTO sa_settings VALUES(?,?,?)",'tools_home_'.$k,$val,stamp());}
 eventLog('Bloco de ferramentas da Home atualizado');respond(['ok'=>true]);
}
if($op==='/tools-save'){
 check($owner,'Acesso restrito.',403);check(has294(),'Aplique a migração em Saúde antes de salvar.',409);
 limitHits('tools'.$user['code'],60,3600);
 $db->beginTransaction();
 $row=one("SELECT revision FROM sa_config WHERE k='tools' FOR UPDATE");
 $clean=tools30Clean($v['tools']??null);
 check((int)($row['revision']??0)===(int)($v['revision']??-1),'Outra pessoa alterou as ferramentas. Atualize a tela.',409);
 dbq("REPLACE INTO sa_config(k,data,revision,updated,actor) VALUES('tools',?,?,?,?)",encode($clean),(int)($row['revision']??0)+1,stamp(),$user['email']);
 eventLog('Ferramentas atualizadas',implode(', ',array_keys(array_filter(array_map(fn($t)=>$t['on'],$clean)))) ?: 'todas desligadas');$db->commit();
 respond(['ok'=>true,'revision'=>(int)($row['revision']??0)+1]);
}
if($op==='/channels-preview'){check($owner,'Acesso restrito.',403);respond(channels29View($v));}
if($op==='/channels-save'){
 check($owner,'Acesso restrito.',403);check(has294(),'Aplique a migração em Saúde antes de salvar.',409);
 limitHits('channels'.$user['code'],60,3600);
 $main=state()['home']['whats'];
 $db->beginTransaction();
 $row=one("SELECT revision,data FROM sa_config WHERE k='channels' FOR UPDATE");
 $clean=channels29Clean($v['config']??null,$main);
 check((int)($row['revision']??0)===(int)($v['revision']??-1),'Outra pessoa alterou os canais. Atualize a tela.',409);
 $old=$row?json_decode($row['data'],true):['channels'=>[]];
 $oldNums=array_column($old['channels']??[],'number');$newNums=array_column($clean['channels'],'number');
 if($oldNums!==$newNums)check(($v['confirm']??'')===channels29Confirm($clean,$main),'Confirme os números dos canais.',403);
 dbq("REPLACE INTO sa_config(k,data,revision,updated,actor) VALUES('channels',?,?,?,?)",encode($clean),(int)($row['revision']??0)+1,stamp(),$user['email']);
 eventLog('Canais de WhatsApp por página atualizados',count($clean['channels']).' canal(is), '.count($clean['rules']).' regra(s)');$db->commit();
 respond(['ok'=>true,'revision'=>(int)($row['revision']??0)+1]);
}
if($op==='/verifier-save'){
 check($owner,'Acesso restrito.',403);check(has294(),'Aplique a migração em Saúde antes de salvar.',409);
 limitHits('verifier'.$user['code'],60,3600);
 $db->beginTransaction();
 $row=one("SELECT revision FROM sa_config WHERE k='verifier' FOR UPDATE");
 if(($v['reset']??false)===true){
  dbq("DELETE FROM sa_config WHERE k='verifier'");eventLog('Mensagens da central de segurança restauradas ao padrão');$db->commit();respond(['ok'=>true,'reset'=>true]);
 }
 $clean=verifier29Clean($v['config']??null);
 check((int)($row['revision']??0)===(int)($v['revision']??-1),'Outra pessoa alterou estas mensagens. Atualize a tela.',409);
 dbq("REPLACE INTO sa_config(k,data,revision,updated,actor) VALUES('verifier',?,?,?,?)",encode($clean),(int)($row['revision']??0)+1,stamp(),$user['email']);
 eventLog('Mensagens da central de segurança atualizadas');$db->commit();
 respond(['ok'=>true,'revision'=>(int)($row['revision']??0)+1]);
}
if($op==='/notice-save'){
 check($owner,'Acesso restrito.',403);check(has293(),'Aplique a migração em Saúde antes de criar comunicados.',409);
 limitHits('notice'.$user['code'],60,3600);
 $clean=notice29Clean($v['data']??null);$en=($v['enabled']??true)===true?1:0;$id=$v['id']??'';
 $db->beginTransaction();
 if($id===''||$id===null){
  check(one('SELECT COUNT(*) AS n FROM sa_notices')['n']<50,'Limite de 50 comunicados. Exclua os encerrados.',409);
  $id=uid();dbq('INSERT INTO sa_notices(id,data,enabled,updated,actor,revision) VALUES(?,?,?,?,?,0)',$id,encode($clean),$en,stamp(),$user['email']);
  eventLog('Comunicado criado',$id);
 }else{
  check(is_string($id)&&preg_match('/^[a-f0-9]{32}$/D',$id),'Comunicado inválido.');
  $row=one('SELECT revision FROM sa_notices WHERE id=? FOR UPDATE',$id);check($row,'Comunicado não encontrado.',404);
  check((int)$row['revision']===(int)($v['revision']??-1),'Outra pessoa alterou este comunicado. Atualize a lista.',409);
  dbq('UPDATE sa_notices SET data=?,enabled=?,updated=?,actor=?,revision=revision+1 WHERE id=?',encode($clean),$en,stamp(),$user['email'],$id);
  eventLog('Comunicado atualizado',$id);
 }
 $db->commit();respond(['ok'=>true,'id'=>$id]);
}
if($op==='/notice-delete'){
 check($owner,'Acesso restrito.',403);check(has293(),'Aplique a migração em Saúde.',409);
 $id=$v['id']??'';check(is_string($id)&&preg_match('/^[a-f0-9]{32}$/D',$id),'Comunicado inválido.');
 $n=dbq('DELETE FROM sa_notices WHERE id=?',$id)->rowCount();check($n,'Comunicado não encontrado.',404);
 eventLog('Comunicado excluído',$id);respond(['ok'=>true]);
}
if($op==='/purge'){
 check($owner,'Acesso restrito.',403);
 limitHits('purge'.$user['code'],30,3600);
 $it=$v['item']??'';$st=state();
 check(is_string($it)&&str_starts_with($it,'post-')&&validItem($it)&&isset($st[$it])&&($st[$it]['status']??'')==='Lixeira','Só artigos que estão na lixeira podem ser excluídos definitivamente.',409);
 $db->beginTransaction();
 $n=dbq('DELETE FROM sa_revisions WHERE item=?',$it)->rowCount();
 eventLog('Artigo excluído definitivamente',$it.' · '.$n.' versões');$db->commit();
 respond(['ok'=>true,'removed'=>$n]);
}
if($op==='/migrar'){
 check($owner,'Acesso restrito.',403);
 limitHits('migrar'.$user['code'],5,3600);
 check(migrationsPending28(),'Nenhuma migração pendente.',409);
 $bkRecent=one("SELECT stamp FROM sa_activity WHERE action='Backup do banco verificado' ORDER BY id DESC LIMIT 1");
 check(($bkRecent&&(time()-strtotime($bkRecent['stamp']))<172800)||($v['ack']??false)===true,'Faça um backup do banco (dbbackup) ou confirme que tem uma cópia recente.',409);
 $principal=one('SELECT * FROM sa_users WHERE code=?',$user['code']);
 $step=otp22($principal,$v['otp']??'');check($step,'Confirme com um código novo do autenticador.',403);
 dbq('UPDATE sa_users SET last_step=? WHERE code=?',$step,$user['code']);
 $r=migrate28();eventLog('Migração do banco aplicada',$r['from'].' para '.$r['to']);
 respond(['ok'=>true]+$r);
}
if($op==='/saude-email'){
 check($owner,'Acesso restrito.',403);
 limitHits('saude-email'.$user['code'],5,3600);
 check(filter_var($cfg['notify']??'',FILTER_VALIDATE_EMAIL),'Defina notify em config.php antes de testar.');
 $ok=alertMail28('Teste de alerta do painel','Este é um teste do painel Sales & Associados. Nenhum pedido foi criado. Se você recebeu, o servidor aceitou e entregou a mensagem.');
 eventLog($ok?'Teste de e-mail aceito pelo servidor':'Teste de e-mail falhou');
 respond(['ok'=>$ok,'message'=>$ok?'O servidor aceitou o envio. Confira a caixa de entrada e o spam em alguns minutos.':'O servidor recusou o envio. Confira notify, mail_from e o suporte da hospedagem.']);
}
$db->beginTransaction();
function done21($msg,$target='',$extra=[]){global $db;eventLog($msg,$target);$db->commit();respond(['ok'=>true]+$extra);}
if($op==='/staff'){
 $email=strtolower(trim($v['email']??''));$r=$v['role']??'';
 check(filter_var($email,FILTER_VALIDATE_EMAIL)&&strlen($email)<=190&&$email!==strtolower($cfg['admin'])&&in_array($r,['editor','service','lawyer','reserve','remove'],true));
 $row=one('SELECT * FROM sa_users WHERE email=? FOR UPDATE',$email);
 if($r==='reserve'||($row['role']??'')==='reserve'){
 check($role==='owner'&&$email!==$user['email'],'Somente o titular gerencia o acesso de emergência.',403);
 $principal=one('SELECT * FROM sa_users WHERE code=? FOR UPDATE',$user['code']);
 $step=otp22($principal,$v['otp']??'');check($step,'Confirme com um código novo do autenticador.',403);
 dbq('UPDATE sa_users SET last_step=? WHERE code=?',$step,$user['code']);
 if($r==='reserve')check(!one("SELECT code FROM sa_users WHERE role='reserve' FOR UPDATE"),'Já existe um administrador de emergência.',409);
 }
 if(!$row){
 check(empty($v['previous'])&&$r!=='remove','Atualize a equipe.',409);
 $token=bin2hex(random_bytes(24));dbq('INSERT INTO sa_users(code,email,role,stamp,invite,expires) VALUES(?,?,?,?,?,?)',uid(),$email,$r,$now,hash('sha256',$token),time()+86400);
 done21('Convite gerado',$email,['invite'=>$token]);
 }
 check($row['role']!=='owner'&&$row['code']===($v['code']??'')&&$row['role']===($v['previous']??''),'Atualize a equipe.',409);
 dbq('DELETE FROM sa_sessions WHERE account=?',$row['code']);
 if($r==='remove')dbq('DELETE FROM sa_users WHERE email=?',$email);
 else dbq('UPDATE sa_users SET role=?,stamp=?,generation=generation+1 WHERE email=?',$r,$now,$email);
 done21($r==='remove'?'Acesso revogado':'Perfil atualizado',$email);
}
if($op==='/inbox'){
 $row=one('SELECT * FROM sa_inbox WHERE id=? FOR UPDATE',$v['id']);
 check($row&&(int)$row['revision']===($v['revision']??null),'Pedido alterado. Atualize a lista antes de salvar.',409);
 if(($v['resend']??false)===true){
 check(has29(),'Aplique a migração em Saúde antes de reenviar.',409);
 limitHits('resend'.$user['code'],20,3600);
 check(filter_var($cfg['notify']??'',FILTER_VALIDATE_EMAIL),'Defina notify em config.php.');
 $ok=alertMail28('Alerta reenviado: pedido pendente no painel','Há um pedido que precisa de atenção. Entre no painel para conferir.');
 dbq('UPDATE sa_inbox SET alert=?,revision=revision+1 WHERE id=?',$ok?'enviado':'falhou',$v['id']);
 done21($ok?'Alerta reenviado':'Falha ao reenviar alerta',$v['id'],['sent'=>$ok]);
 }
 if(isset($v['memo'])){
 $memo=$v['memo'];$who=$v['assigned']??'';$when=$v['followup']??'';
 check(is_string($memo)&&mb_strlen($memo)<=900&&is_string($who)&&is_string($when));
 check(!$who||one("SELECT code FROM sa_users WHERE code=? AND pass IS NOT NULL AND role IN ('owner','reserve','service','lawyer')",$who),'Escolha um responsável ativo.');
 check($when===''||(preg_match('/^20[0-9]{2}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}$/D',$when)&&date('Y-m-d\TH:i',strtotime($when)?:0)===$when),'Confira a data e o horário.');
 dbq('UPDATE sa_inbox SET assigned=?,memo=?,followup=?,revision=revision+1 WHERE id=?',$who?:null,trim($memo),$when?str_replace('T',' ',$when).':00':null,$v['id']);
 if(array_key_exists('qualification',$v)){
  $q0=(string)$v['qualification'];check(in_array($q0,['','qualified','not','test'],true),'Escolha a qualificação do contato.');
  if(has296())dbq('UPDATE sa_inbox SET qualification=? WHERE id=?',$q0?:null,$v['id']);
  else check($q0==='','Aplique a migração em Saúde antes de qualificar contatos.',409);
 }
 done21('Acompanhamento atualizado',$v['id']);
 }
 if(($v['remove']??false)===true){check($owner,'Acesso restrito.',403);$q=dbq('DELETE FROM sa_inbox WHERE id=?',$v['id']);}
 else{check(in_array($v['status']??'',['Novo','Em atendimento','Concluído'],true));$q=dbq('UPDATE sa_inbox SET status=?,closed_at=?,revision=revision+1 WHERE id=? AND status=?',$v['status'],$v['status']==='Concluído'?time():null,$v['id'],$v['previous']??'');}
 check($q->rowCount(),'Atualize o pedido.',409);done21('Pedido atualizado');
}
if($op==='/media-info'){
 check(text21($v['title']??'',90)&&is_string($v['collection'])&&mb_strlen($v['collection'])<=45&&is_bool($v['archived'])&&one('SELECT id FROM sa_files WHERE id=?',$v['key']));
 dbq('UPDATE sa_files SET title=?,collection=?,archived=? WHERE id=?',trim($v['title']),trim($v['collection']),(int)$v['archived'],$v['key']);done21('Biblioteca atualizada',$v['key']);
}
$s=state();
if($op==='/backup'){
 $rows=dbq('SELECT seq,item,data,stamp,previous FROM sa_revisions ORDER BY seq')->fetchAll();
 foreach($rows as &$r)$r['data']=json_decode($r['data'],true);
 $copy=['version'=>1,'stamp'=>$now,'state'=>$s,'library'=>library21(),'revisions'=>$rows];
 if(($v['personal']??false)===true)$copy['inbox']=dbq('SELECT * FROM sa_inbox ORDER BY stamp DESC')->fetchAll();
 eventLog('Cópia de segurança');$db->commit();respond($copy);
}
check(in_array($op,['/save','/preview'],true),'Rota indisponível.',404);
$id=$v['item']??'';$data=$v['data']??null;$clean=safe21($id,$data,$s,$v);
if($op==='/preview'){$db->rollBack();$s[$id]=$clean;$pp=$id==='home'&&is_string($v['showPost']??null)&&preg_match('~^[a-z0-9-]{1,95}$~D',$v['showPost'])?'/noticias/'.$v['showPost']:'/';renderSite($s,$pp,$id);}
$rev=$data['rev']??null;
check(($s[$id]['rev']??0)===$rev,'Outra versão foi salva. Atualize o painel.',409);
try{dbq('INSERT INTO sa_revisions(item,data,stamp,actor,previous) VALUES(?,?,?,?,?)',$id,encode($clean),$now,$user['code'],$rev);}
catch(PDOException $e){if($e->getCode()==='23000')respond(['error'=>'Versão desatualizada.'],409);throw $e;}
if(str_starts_with($id,'post-')&&in_array($clean['status'],['Publicado','Agendado'],true))eventLog('Publicação aprovada',$id.' · versão '.$db->lastInsertId());
done21('Conteúdo salvo',$id);
