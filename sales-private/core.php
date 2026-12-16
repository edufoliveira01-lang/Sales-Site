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
const APP_VERSION='29.3';
const EXPECTED_SCHEMA='29.3';
// ---- Migrações versionadas e idempotentes (cada passo confere se já existe).
const MIGRATIONS28=[
 '29.0'=>[
  ['col','sa_inbox','origin',"ALTER TABLE sa_inbox ADD COLUMN origin VARCHAR(145) NULL"],
  ['col','sa_inbox','token',"ALTER TABLE sa_inbox ADD COLUMN token CHAR(32) NULL"],
  ['col','sa_inbox','alert',"ALTER TABLE sa_inbox ADD COLUMN alert VARCHAR(12) NULL"],
  ['idx','sa_inbox','sa_token',"ALTER TABLE sa_inbox ADD UNIQUE INDEX sa_token (token)"],
 ],
 '29.1'=>[
  ['col','sa_inbox','situation',"ALTER TABLE sa_inbox ADD COLUMN situation VARCHAR(40) NULL"],
  ['col','sa_inbox','decision_date',"ALTER TABLE sa_inbox ADD COLUMN decision_date DATE NULL"],
 ],
 '29.2'=>[
  ['table','sa_settings','sa_settings',"CREATE TABLE sa_settings(k VARCHAR(40) PRIMARY KEY,v VARCHAR(400) NOT NULL,updated VARCHAR(30) NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4"],
 ],
 '29.3'=>[
  ['table','sa_notices','sa_notices',"CREATE TABLE sa_notices(id CHAR(32) PRIMARY KEY,data MEDIUMTEXT NOT NULL,enabled TINYINT NOT NULL DEFAULT 1,updated VARCHAR(30) NOT NULL,actor VARCHAR(190) NOT NULL,revision INT UNSIGNED NOT NULL DEFAULT 0) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4"],
 ],
];
function schema28(){
 static $v=false;if($v!==false)return $v;
 try{$v=one("SELECT v FROM sa_meta WHERE k='schema'")['v']??'0';}catch(Throwable $e){$v='0';}
 return $v;
}
function has29(){return version_compare(schema28(),'29.0','>=');}
function has291(){return version_compare(schema28(),'29.1','>=');}
function has292(){return version_compare(schema28(),'29.2','>=');}
function has293(){return version_compare(schema28(),'29.3','>=');}
function setting29($k,$default=''){
 static $cache=null;
 if(!has292())return $default;
 if($cache===null){$cache=[];try{foreach(dbq('SELECT k,v FROM sa_settings') as $r)$cache[$r['k']]=$r['v'];}catch(Throwable $e){}}
 return $cache[$k]??$default;
}
function migrationsPending28(){
 $cur=schema28();$out=[];
 foreach(MIGRATIONS28 as $ver=>$steps)if(version_compare($ver,$cur,'>'))$out[$ver]=count($steps);
 return $out;
}
function migrate28(){
 $applied=[];$from=schema28();$to=$from;
 dbq("CREATE TABLE IF NOT EXISTS sa_meta(k VARCHAR(30) PRIMARY KEY,v VARCHAR(60) NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
 foreach(MIGRATIONS28 as $ver=>$steps){
  if(!version_compare($ver,$from,'>'))continue;
  foreach($steps as [$kind,$table,$name,$sql]){
   $exists=match($kind){
    'col'=>one('SELECT 1 AS x FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name=? AND column_name=?',$table,$name),
    'table'=>one('SELECT 1 AS x FROM information_schema.tables WHERE table_schema=DATABASE() AND table_name=?',$table),
    default=>one('SELECT 1 AS x FROM information_schema.statistics WHERE table_schema=DATABASE() AND table_name=? AND index_name=?',$table,$name)
   };
   if(!$exists){$GLOBALS['db']->exec($sql);$applied[]=$table.'.'.$name;}
  }
  dbq("REPLACE INTO sa_meta VALUES('schema',?)",$ver);$to=$ver;
 }
 return ['from'=>$from,'to'=>$to,'applied'=>$applied];
}
function alertMail28($subject,$text){
 global $cfg;
 if(!filter_var($cfg['notify']??'',FILTER_VALIDATE_EMAIL))return false;
 $from=filter_var($cfg['mail_from']??'',FILTER_VALIDATE_EMAIL)?$cfg['mail_from']:'';
 $headers="MIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: 8bit\r\nX-Auto-Response-Suppress: All";
 if($from)$headers.="\r\nFrom: =?UTF-8?B?".base64_encode('Sales & Associados')."?= <$from>";
 try{return @mail($cfg['notify'],'=?UTF-8?B?'.base64_encode($subject).'?=',$text,$headers,$from?'-f'.$from:'');}catch(Throwable $e){return false;}
}
function bytes28($v){$v=trim((string)$v);if($v===''||$v==='-1')return PHP_INT_MAX;$n=(float)$v;return (int)match(strtolower(substr($v,-1))){'g'=>$n*1073741824,'m'=>$n*1048576,'k'=>$n*1024,default=>$n};}
function br28($stamp){$t=strtotime((string)$stamp);return $t?date('d/m/Y H:i',$t):'';}
function ago28($stamp){
 if(!$stamp)return null;$t=strtotime($stamp);if(!$t)return null;$h=(time()-$t)/3600;
 return $h<1?'há menos de 1 hora':($h<48?'há '.floor($h).' h':'há '.floor($h/24).' dias');
}
function health28(){
 global $cfg,$live;
 $c=[];$add=function($id,$label,$status,$detail)use(&$c){$c[]=['id'=>$id,'label'=>$label,'status'=>$status,'detail'=>$detail];};
 $ver=['app'=>APP_VERSION,'commit'=>null,'sent'=>null];
 $vf=BASE.'VERSAO.txt';
 if(is_file($vf)){foreach(file($vf,FILE_IGNORE_NEW_LINES) as $l){if(str_starts_with($l,'commit='))$ver['commit']=substr(preg_replace('/[^0-9a-f]/','',substr($l,7)),0,7);if(str_starts_with($l,'enviado='))$ver['sent']=substr($l,8,20);}}
 $add('version','Versão do sistema','info','V'.APP_VERSION.($ver['commit']?' · commit '.$ver['commit']:' · instalada manualmente (sem VERSAO.txt)').($ver['sent']?' · enviada em '.br28($ver['sent']):''));
 try{$schema=one("SELECT v FROM sa_meta WHERE k='schema'")['v']??null;}catch(Throwable $e){$schema=null;}
 $pend=migrationsPending28();
 $add('schema','Banco de dados',$schema===null?'warn':(version_compare($schema,EXPECTED_SCHEMA,'<')?'warn':'ok'),$schema===null?'Versão do esquema não registrada. Aplique a migração indicada em INSTALACAO/LEIA-ME.':(version_compare($schema,EXPECTED_SCHEMA,'<')?'Esquema '.$schema.', o código espera '.EXPECTED_SCHEMA.'. Há migração pendente: faça um dbbackup e execute o SQL de atualização.':'Esquema '.$schema.' em dia.'));
 $add('php','PHP',version_compare(PHP_VERSION,'8.2.0','>=')?'ok':'warn','Versão '.PHP_VERSION.(version_compare(PHP_VERSION,'8.2.0','>=')?'':' (o mínimo é 8.2)'));
 $missing=array_values(array_filter(['pdo_mysql','mbstring','openssl','zlib','session','fileinfo'],fn($x)=>!extension_loaded($x)));
 $add('ext','Extensões do PHP',$missing?'warn':'ok',$missing?'Faltam: '.implode(', ',$missing):'pdo_mysql, mbstring, openssl, zlib e session ativas.');
 $mem=bytes28(ini_get('memory_limit'));$post=bytes28(ini_get('post_max_size'));$up=bytes28(ini_get('upload_max_filesize'));
 $lim=$mem>=128*1048576&&$post>=2*1048576&&$up>=2*1048576;
 $add('limits','Limites do servidor',$lim?'ok':'warn','memory_limit '.ini_get('memory_limit').' · post_max_size '.ini_get('post_max_size').' · upload_max_filesize '.ini_get('upload_max_filesize').' · max_execution_time '.ini_get('max_execution_time').'s'.($lim?'':' (recomendado: 128M, 2M e 2M ou mais)'));
 $https=in_array(strtolower($_SERVER['HTTPS']??''),['on','1'],true);
 $add('https','HTTPS',$https?'ok':'warn',$https?'Conexão segura.':'Esta requisição não chegou por HTTPS.');
 $add('mode','Modo do site',$live?'info':'ok',$live?'Domínio oficial (live ativo).':(measureOn()?'Homologação com medição ativa: indexação bloqueada; estatísticas e campanhas funcionam para quem aceitar.':'Homologação: indexação bloqueada e estatísticas desligadas. Ligue a medição em Atendimento.'));
 $notify=filter_var($cfg['notify']??'',FILTER_VALIDATE_EMAIL);$from=filter_var($cfg['mail_from']??'',FILTER_VALIDATE_EMAIL);
 $add('mail','Alerta de novos pedidos por e-mail',$notify?($from?'ok':'warn'):'warn',!$notify?'Desativado: defina notify em config.php.':($from?'Ativo para '.preg_replace('/^[^@]{1,2}\K[^@]*/','***',(string)$notify).', remetente '.$from.'. Use o botão de teste para conferir a entrega.':'Ativo, mas sem mail_from: tende a cair no spam.'));
 $bk=['Backup automático verificado'=>'Backup de conteúdo','Backup do banco verificado'=>'Backup do banco'];
 $dirOk=!empty($cfg['backup_dir'])&&is_dir($cfg['backup_dir'])&&!empty($cfg['backup_key_file'])&&is_file($cfg['backup_key_file']);
 foreach($bk as $action=>$label){
  $st=one('SELECT stamp FROM sa_activity WHERE action=? ORDER BY id DESC LIMIT 1',$action)['stamp']??null;
  $age=$st?(time()-strtotime($st))/3600:null;
  $add($action==='Backup do banco verificado'?'dbbackup':'backup',$label,$st?($age<=36?'ok':'warn'):'warn',$st?'Última execução verificada '.ago28($st).' ('.br28($st).').'.($age>36?' Confira o cron.':''):($dirOk?'Pasta e chave configuradas, mas nenhuma execução registrada.':'Sem execução registrada. Configure backup_dir e backup_key_file e agende o cron.'));
 }
 $days=(int)($cfg['retention_days']??0);
 $add('retention','Retenção de pedidos',$days>0?'ok':'warn',$days>0?$days.' dias após a conclusão; exclusão '.(($cfg['purge_enabled']??false)===true?'habilitada pela rotina agendada.':'desativada.'):'Prazo ainda não definido pelo escritório (nada é excluído).');
 $add('secrets','Chaves do servidor',(strlen((string)($cfg['secret_key']??''))>=32)?'ok':'warn',(strlen((string)($cfg['secret_key']??''))>=32?'secret_key presente. Mantenha uma cópia fora da hospedagem.':'secret_key ausente: os autenticadores ficam sem cifra no banco.'));
 $flag=BASE.'MANUTENCAO';
 $add('maint','Atualização em andamento',is_file($flag)&&filemtime($flag)>time()-600?'warn':'ok',is_file($flag)&&filemtime($flag)>time()-600?'Há uma atualização em curso; o site mostra aviso de manutenção.':'Nenhuma.');
 $bk=one("SELECT stamp FROM sa_activity WHERE action='Backup do banco verificado' ORDER BY id DESC LIMIT 1")['stamp']??null;
 return ['version'=>$ver,'checks'=>$c,'generated'=>stamp(),'migration'=>$pend?['from'=>$schema,'to'=>array_key_last($pend),'recentBackup'=>$bk&&(time()-strtotime($bk))<172800]:null];
}
// Medição (visitas, ações, campanhas): ligada no domínio oficial (live) ou, em homologação, por 'measure'=>true
// no config.php ou pelo interruptor em Atendimento. Não libera a indexação, que continua restrita ao domínio oficial.
function measureOn(){
 global $cfg,$live;static $v=null;if($v!==null)return $v;
 return $v=!empty($live)||($cfg['measure']??false)===true||setting29('measure','')==='on';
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
