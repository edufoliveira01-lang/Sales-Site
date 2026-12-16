<?php
function measure23(){
 global $user;
 return measureOn()&&!$user&&($_COOKIE['sales_choice24']??'')==='yes'&&!isset($_GET['teste'])&&!preg_match('/bot|spider|crawl|preview|headless/i',$_SERVER['HTTP_USER_AGENT']??'');
}
function action23($page,$kind){
 dbq('INSERT INTO sa_actions VALUES(?,?,?,1) ON DUPLICATE KEY UPDATE total=total+1',date('Y-m-d'),$page,$kind);
}
function validRoute28($page){
 if(!is_string($page)||strlen($page)>145)return false;
 if(in_array($page,['/','/noticias'],true))return true;
 $s=state();
 foreach(['atuacao'=>areas21($s['home']),'noticias'=>publicItems($s,'post-'),'paginas'=>publicItems($s,'page-')] as $prefix=>$list)
  if(str_starts_with($page,'/'.$prefix.'/')&&isset($list[substr($page,strlen($prefix)+2)]))return true;
 return false;
}
if($path==='/acao'){
 check($post&&str_starts_with($_SERVER['CONTENT_TYPE']??'','application/json'));
 if(!measure23())respond(['ok'=>false]);
 $v=json_decode(file_get_contents('php://input',false,null,0,360),true);
 $page=$v['page']??null;$kind=$v['kind']??'';
 check(is_string($page)&&strlen($page)<=145&&in_array($kind,['WhatsApp','Telefone','Mapa','Triagem','Triagem iniciada','Triagem concluída'],true));
 limitHits('acoes'.$_SERVER['REMOTE_ADDR'],180,600);
 check(validRoute28($page)); action23($page,$kind);respond(['ok'=>true]);
}

function campaign24($value){
 global $cfg;
 return measure23()&&is_string($value)&&preg_match('~^[a-z0-9_-]{1,25}/[a-z0-9_-]{1,25}/[a-z0-9_-]{1,40}$~D',$value)&&in_array($value,$cfg['campaigns']??[],true)?$value:null;
}
if($path==='/campanha'){
 check($post&&str_starts_with($_SERVER['CONTENT_TYPE']??'','application/json'));
 $value=campaign24(json_decode(file_get_contents('php://input',false,null,0,256),true)['code']??null);
 if($value){
 limitHits('campanha'.$_SERVER['REMOTE_ADDR'],120,3600);
 if(($_COOKIE['sa_origin24']??'')!==$value)
 dbq('INSERT INTO sa_campaigns(day,campaign,entries) VALUES(?,?,1) ON DUPLICATE KEY UPDATE entries=entries+1',date('Y-m-d'),$value);
 }
 setcookie('sa_origin24',$value??'',['expires'=>$value?time()+1800:1,'path'=>'/','secure'=>true,'httponly'=>true,'samesite'=>'Lax']);
 respond(['ok'=>!!$value]);
}
