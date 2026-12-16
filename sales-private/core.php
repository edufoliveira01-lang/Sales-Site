<?php
declare(strict_types=1);
date_default_timezone_set('America/Sao_Paulo');
function esc($s){return htmlspecialchars((string)$s,ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8');}
function encode($v){return json_encode($v,JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE|JSON_HEX_TAG|JSON_UNESCAPED_SLASHES);}
function respond($v,$status=200){header('Content-Type: application/json; charset=utf-8');http_response_code($status);exit(encode($v));}
function check($ok,$text='Confira os dados enviados.',$status=400){if(!$ok)respond(['error'=>$text],$status);}
function dbq($sql,...$args){global $db;$s=$db->prepare($sql);$s->execute($args);return $s;}
function one($sql,...$args){return dbq($sql,...$args)->fetch();}
function secretKey28(){global $cfg;$k=(string)($cfg['secret_key']??'');return strlen($k)>=32?hash('sha256','sales-totp|'.$k,true):'';}
function secretSeal($plain){
 $key=secretKey28();if($key===''||str_starts_with($plain,'enc1:'))return $plain;
 $iv=random_bytes(12);$ct=openssl_encrypt($plain,'aes-256-gcm',$key,OPENSSL_RAW_DATA,$iv,$tag,'sa_users.secret');
 if($ct===false)throw new RuntimeException('Falha ao cifrar o segredo.');
 return 'enc1:'.base64_encode($iv.$tag.$ct);
}
function secretOpen($stored){
 $stored=(string)$stored;if(!str_starts_with($stored,'enc1:'))return $stored;
 $raw=base64_decode(substr($stored,5),true);$key=secretKey28();
 $plain=$raw!==false&&$key!==''&&strlen($raw)>28?openssl_decrypt(substr($raw,28),'aes-256-gcm',$key,OPENSSL_RAW_DATA,substr($raw,0,12),substr($raw,12,16),'sa_users.secret'):false;
 if($plain===false)throw new RuntimeException('Segredo do autenticador ilegível. Confira secret_key.');
 return $plain;
}
function stamp(){return gmdate('Y-m-d\TH:i:s\Z');}
function uid(){return bin2hex(random_bytes(16));}
function eventLog($action,$target=''){global $user;dbq('INSERT INTO sa_activity(stamp,actor,action,target) VALUES(?,?,?,?)',stamp(),$user['email']??'Sistema',$action,$target);}
function limitHits($name,$max,$seconds){
 $end=(intdiv(time(),$seconds)+1)*$seconds;
 $id=hash('sha256',$name.'|'.$end);
 dbq('INSERT INTO sa_limits VALUES(?,1,?) ON DUPLICATE KEY UPDATE hits=hits+1',$id,$end);
 check(one('SELECT hits FROM sa_limits WHERE id=?',$id)['hits']<=$max,'Aguarde antes de tentar novamente.',429);
 if(random_int(1,40)===1)dbq('DELETE FROM sa_limits WHERE until_at<?',time());
}
function validItem($k){return is_string($k)&&preg_match('/^(?:home|(?:page|post)-[a-z0-9-]{1,95})$/D',$k);}
function state(){
 global $seed;
 $out=$seed['state'];
 foreach(dbq('SELECT seq,item,data FROM sa_revisions WHERE seq IN (SELECT MAX(seq) FROM sa_revisions GROUP BY item)') as $r){
 $k=$r['item'];$out[$k]=json_decode($r['data'],true,128,JSON_THROW_ON_ERROR)+($k==='home'?$seed['state']['home']:[]);
 $out[$k]['rev']=(int)$r['seq'];
 }
 return $out;
}
function online($p){return in_array($p['status'],['Publicado','Agendado'],true)&&strtotime($p['date'])<=time();}
function publicItems($state,$prefix){
 $items=[];foreach($state as $k=>$p)if(str_starts_with($k,$prefix)&&online($p))$items[$p['slug']]=$p;
 uasort($items,fn($a,$b)=>strtotime($b['date'])<=>strtotime($a['date']));return $items;
}
function sendHtml($html,$status=200){
 global $nonce;
 header('Content-Type: text/html; charset=utf-8');http_response_code($status);
 exit(str_replace(['<script>','<script type="application/ld+json">'],['<script nonce="'.$nonce.'">','<script nonce="'.$nonce.'" type="application/ld+json">'],$html));
}
$cfg=require BASE.'config.php';
$db=new PDO($cfg['dsn'],$cfg['user'],$cfg['password'],[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC,PDO::ATTR_EMULATE_PREPARES=>false]);
$seed=json_decode(file_get_contents(BASE.'seed.json'),true,128,JSON_THROW_ON_ERROR);
