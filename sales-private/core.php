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
const APP_VERSION='30.8';
const EXPECTED_SCHEMA='30.8';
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
 '29.4'=>[
  ['table','sa_config','sa_config',"CREATE TABLE sa_config(k VARCHAR(40) PRIMARY KEY,data MEDIUMTEXT NOT NULL,revision INT UNSIGNED NOT NULL DEFAULT 0,updated VARCHAR(30) NOT NULL,actor VARCHAR(190) NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4"],
 ],
 '29.6'=>[
  ['table','sa_variants','sa_variants',"CREATE TABLE sa_variants(id CHAR(37) NOT NULL,w SMALLINT UNSIGNED NOT NULL,mime VARCHAR(20) NOT NULL,content MEDIUMBLOB NOT NULL,PRIMARY KEY(id,w)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4"],
  ['col','sa_inbox','qualification',"ALTER TABLE sa_inbox ADD COLUMN qualification VARCHAR(12) NULL"],
 ],
 '30.8'=>[
  ['col','sa_sessions','keep',"ALTER TABLE sa_sessions ADD COLUMN keep TINYINT NOT NULL DEFAULT 0"],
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
function has296(){return version_compare(schema28(),'29.6','>=');}
function has308(){return version_compare(schema28(),'30.8','>=');}
function has294(){return version_compare(schema28(),'29.4','>=');}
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
 $rt=one("SELECT stamp,target FROM sa_activity WHERE action='Restauração testada' ORDER BY id DESC LIMIT 1");
 $rage=$rt?(time()-strtotime($rt['stamp']))/86400:null;
 $add('restore','Teste de restauração',$rt?($rage<=35&&strpos((string)$rt['target'],'contagens iguais')!==false?'ok':'warn'):'warn',$rt?'Último teste '.ago28($rt['stamp']).' ('.br28($rt['stamp']).'): '.$rt['target'].($rage>35?' Repita ao menos uma vez por mês.':''):(!empty($cfg['restore_test_db'])?'Banco de teste configurado, mas nenhum teste registrado. Rode dbtest.':'Nenhum teste registrado. Crie um banco vazio, informe restore_test_db em config.php e rode dbtest.'));
 $days=retention29();
 $due=$days>0?(int)one("SELECT COUNT(*) AS n FROM sa_inbox WHERE status='Concluído' AND closed_at IS NOT NULL AND closed_at<=?",time()-86400*$days)['n']:0;
 $add('retention','Retenção de pedidos',$days>0?'ok':'warn',$days>0?$days.' dias após a conclusão; '.$due.' pedido(s) concluído(s) já passou(aram) do prazo; exclusão '.(($cfg['purge_enabled']??false)===true?'habilitada pela rotina agendada (cleanup).':'desativada (purge_enabled em config.php).'):'Prazo ainda não definido pelo escritório (nada é excluído).');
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
const V29_ICONS=['shield-check','shield-alert','shield-question','shield-x','check','alert','info','phone','whatsapp','flag','block','camera','lock','clock','eye','x'];
const V29_ACTIONS=['none','call','whatsapp','report','again','link'];
const V29_TONES=['neutral','ok','alert'];
function verifier29Defaults(){
 $steps=[['icon'=>'block','text'=>'Não faça PIX nem envie documentos'],['icon'=>'camera','text'=>'Tire um print e bloqueie o contato'],['icon'=>'shield-check','text'=>'Confirme apenas pelo nosso canal oficial']];
 $bad=fn($body)=>['tone'=>'alert','shield'=>'shield-alert','pill'=>['icon'=>'alert','text'=>'Alerta · número não reconhecido'],'title'=>'Este número não pertence ao escritório','body'=>$body,'label'=>'','tip'=>['icon'=>'info','title'=>'','text'=>''],'steps'=>$steps,'primary'=>['label'=>'Ligar para o escritório: {fixo}','action'=>'call','icon'=>'phone','value'=>''],'secondary'=>['label'=>'Denunciar {numero}','action'=>'report','icon'=>'flag','value'=>''],'again'=>'Verificar outro número','note'=>''];
 return [
  'similarity'=>2,'inputLabel'=>'Número com DDD','placeholder'=>'(00) 00000-0000','clear'=>'Limpar','verifyButton'=>'Verificar contato',
  'idleHint'=>'Digite o número que entrou em contato com você. A consulta acontece neste aparelho.',
  'incompleteHint'=>'Continue digitando: informe o DDD e o número completo.',
  'types'=>['fixed'=>'Telefone fixo','whats'=>'WhatsApp oficial','extra'=>'Canal oficial'],
  'footnote'=>'A consulta acontece neste dispositivo. Um número cadastrado não confirma a identidade do remetente. Em caso de dúvida, ligue para {fixo}.',
  'reportLink'=>'Relatar contato suspeito',
  'idle'=>['tone'=>'neutral','shield'=>'shield-check'],
  'states'=>[
   'official'=>['tone'=>'ok','shield'=>'shield-check','pill'=>['icon'=>'check','text'=>'Contato oficial verificado'],'title'=>'','body'=>'','label'=>'Atendimento oficial','tip'=>['icon'=>'info','title'=>'Regra de ouro:','text'=>'mesmo com número oficial, nunca pedimos PIX urgente para liberar valores. Confirme qualquer cobrança por ligação.'],'steps'=>[],'primary'=>['label'=>'Ligar para confirmar','action'=>'call','icon'=>'phone','value'=>''],'secondary'=>['label'=>'','action'=>'none','icon'=>'','value'=>''],'again'=>'Verificar outro número','note'=>'Consulta local neste dispositivo.'],
   'lookalike'=>$bad('Pare a conversa e não transfira nenhum valor. Atenção: este número é muito parecido com nosso oficial {oficial}. Essa é uma tática comum de golpe.'),
   'unknown'=>$bad('Pare a conversa e não transfira nenhum valor. Não reconhecemos este número como um canal do escritório.'),
  ],
 ];
}
function verifier29Merge($d,$s){
 foreach($d as $k=>$v){
  if(!array_key_exists($k,$s))continue;
  if(is_array($v)&&array_is_list($v)||!is_array($v))$d[$k]=$s[$k];
  elseif(is_array($s[$k]))$d[$k]=verifier29Merge($v,$s[$k]);
 }
 return $d;
}
function verifier29Cfg(){
 static $c=null;if($c!==null)return $c;
 $d=verifier29Defaults();
 if(has294()){
  try{$row=one("SELECT data FROM sa_config WHERE k='verifier'");if($row){$st=json_decode($row['data'],true);if(is_array($st))$d=verifier29Merge($d,$st);}}catch(Throwable $e){}
 }
 return $c=$d;
}
function verifier29Clean($in){
 check(is_array($in),'Confira os dados do verificador.');
 $d=verifier29Defaults();$t=function($v,$max,$msg,$req=false){
  $v=trim((string)$v);check(mb_strlen($v)<=$max&&!preg_match('/[\x00-\x1f\x7f]/u',$v),$msg);check(!$req||$v!=='',$msg);
  check(!preg_match('/\{(?!(?:numero|oficial|tipo|fixo)\})/u',$v),'Use apenas os campos {numero}, {oficial}, {tipo} e {fixo} entre chaves.');return $v;};
 $out=[];
 $sim=$in['similarity']??2;check(is_int($sim)&&$sim>=0&&$sim<=3,'A sensibilidade vai de 0 a 3.');$out['similarity']=$sim;
 foreach(['inputLabel'=>[60,true],'placeholder'=>[30,false],'clear'=>[20,true],'verifyButton'=>[40,true],'idleHint'=>[200,true],'incompleteHint'=>[200,true],'footnote'=>[400,false],'reportLink'=>[60,true]] as $k=>[$max,$req])$out[$k]=$t($in[$k]??'',$max,'Confira o campo "'.$k.'" (até '.$max.' caracteres'.($req?', obrigatório':'').').',$req);
 $ty=$in['types']??[];check(is_array($ty),'Confira os tipos de canal.');$out['types']=[];foreach(['fixed','whats','extra'] as $k)$out['types'][$k]=$t($ty[$k]??'',40,'Confira o nome do tipo de canal (até 40 caracteres).');
 $idle=$in['idle']??[];check(is_array($idle)&&in_array($idle['tone']??'',V29_TONES,true)&&in_array($idle['shield']??'',V29_ICONS,true),'Confira o estado inicial.');$out['idle']=['tone'=>$idle['tone'],'shield'=>$idle['shield']];
 $out['states']=[];
 foreach(['official','lookalike','unknown'] as $name){
  $st=$in['states'][$name]??null;check(is_array($st),'Falta o estado "'.$name.'".');
  check(in_array($st['tone']??'',V29_TONES,true),'Escolha o tom do estado "'.$name.'".');check(in_array($st['shield']??'',V29_ICONS,true),'Escolha o escudo do estado "'.$name.'".');
  $icon=function($v,$msg)use(&$st){check($v===''||in_array($v,V29_ICONS,true),$msg);return $v;};
  $btn=function($b,$label)use($t,$icon){
   check(is_array($b)&&in_array($b['action']??'',V29_ACTIONS,true),'Escolha a ação do botão.');
   $val=trim((string)($b['value']??''));
   if($b['action']==='link')check(preg_match('~^(?:/[A-Za-z0-9/_\-#?=&.%]{0,200}|https://[^\s"\'<>()]{4,290})$~D',$val),'Informe uma página (como /noticias) ou um link https para o botão.');else $val='';
   $l=$t($b['label']??'',70,'Confira o texto do botão (até 70 caracteres).');
   check($b['action']==='none'||$l!=='','Informe o texto do botão ou escolha "Sem botão".');
   return ['label'=>$l,'action'=>$b['action'],'icon'=>$icon((string)($b['icon']??''),'Ícone inválido.'),'value'=>$val];
  };
  $pill=$st['pill']??[];$tip=$st['tip']??[];$steps=$st['steps']??[];check(is_array($pill)&&is_array($tip)&&is_array($steps)&&array_is_list($steps)&&count($steps)<=5,'Use até 5 passos.');
  $ns=[];foreach($steps as $s){check(is_array($s),'Passo inválido.');$tx=$t($s['text']??'',120,'Cada passo pode ter até 120 caracteres.',true);$ns[]=['icon'=>$icon((string)($s['icon']??''),'Ícone do passo inválido.'),'text'=>$tx];}
  $out['states'][$name]=['tone'=>$st['tone'],'shield'=>$st['shield'],
   'pill'=>['icon'=>$icon((string)($pill['icon']??''),'Ícone inválido.'),'text'=>$t($pill['text']??'',60,'O selo pode ter até 60 caracteres.')],
   'title'=>$t($st['title']??'',100,'O título pode ter até 100 caracteres.'),'body'=>$t($st['body']??'',400,'O texto pode ter até 400 caracteres.'),
   'label'=>$t($st['label']??'',40,'O rótulo pode ter até 40 caracteres.'),
   'tip'=>['icon'=>$icon((string)($tip['icon']??''),'Ícone inválido.'),'title'=>$t($tip['title']??'',40,'O título do destaque pode ter até 40 caracteres.'),'text'=>$t($tip['text']??'',300,'O destaque pode ter até 300 caracteres.')],
   'steps'=>$ns,'primary'=>$btn($st['primary']??null,'primary'),'secondary'=>$btn($st['secondary']??null,'secondary'),
   'again'=>$t($st['again']??'',60,'O texto de "verificar outro" pode ter até 60 caracteres.'),'note'=>$t($st['note']??'',200,'A nota pode ter até 200 caracteres.')];
 }
 return $out;
}
function reviewer29Ok($code){
 if(!is_string($code)||!preg_match('/^[a-f0-9]{32}$/D',$code))return false;
 $r=one("SELECT 1 FROM sa_users WHERE code=? AND role IN ('owner','reserve','lawyer') AND pass IS NOT NULL AND pass<>''",$code);
 return (bool)$r;
}
function approval29Hash($p){
 return hash('sha256',implode("\x1f",[$p['title']??'',$p['summary']??'',$p['body']??'',$p['reviewer26']??'',$p['reviewerOab26']??'',$p['reviewerAccount29']??'',$p['review23']??'']));
}

// ---- V29.6: canais de WhatsApp por página (reaproveita sa_config; sem nova migração)
const CH29_FIXED_RULES=['/','/escritorio','/noticias','/atuacao/*','/noticias/*','/paginas/*'];
function channels29Cfg(){
 static $c=null;if($c!==null)return $c;
 $d=['channels'=>[],'rules'=>[]];
 if(has294()){try{$row=one("SELECT data FROM sa_config WHERE k='channels'");if($row){$j=json_decode($row['data'],true);if(is_array($j)&&is_array($j['channels']??null)&&is_array($j['rules']??null))$d=['channels'=>array_values($j['channels']),'rules'=>array_values($j['rules'])];}}catch(Throwable $e){}}
 return $c=$d;
}
function channels29Pick($path,$cfg){
 $best='main';$score=-1;
 foreach($cfg['rules'] as $r){
  $m=$r['match'];
  if($m===$path)$sc=100000;elseif(str_ends_with($m,'/*')&&str_starts_with($path,substr($m,0,-1)))$sc=strlen($m);elseif(str_starts_with($m,'contem:')&&$path!=='/'&&str_contains($path,substr($m,7)))$sc=5;else continue;
  if($sc>$score){$score=$sc;$best=$r['channel'];}
 }
 return $best;
}
function channels29Number($path,$cfg,$main){
 $id=channels29Pick($path,$cfg);
 foreach($cfg['channels'] as $ch)if($ch['id']===$id)return $ch['number'];
 return $main;
}
function channels29Name($path,$cfg){
 $id=channels29Pick($path,$cfg);
 foreach($cfg['channels'] as $ch)if($ch['id']===$id)return $ch['name'];
 return 'Principal';
}
function channels29Apply($c,$path){
 $cfg=channels29Cfg();$main=$c['whats'];
 $c['whats']=channels29Number($path,$cfg,$main);
 $nums=[];foreach(array_merge([$main],array_column($cfg['channels'],'number')) as $n)if($n!==$c['whats'])$nums[$n]=1;
 $ex=$c['extra']==='Nenhum'?[]:array_filter(explode(',',$c['extra']));
 foreach($ex as $n)$nums[$n]=1;unset($nums[$c['whats']]);
 $c['extra']=$nums?implode(',',array_keys($nums)):'Nenhum';
 return $c;
}
function channels29Clean($in,$main){
 check(is_array($in),'Confira os canais.');
 $ch=$in['channels']??[];$ru=$in['rules']??[];
 check(is_array($ch)&&array_is_list($ch)&&count($ch)<=5,'Use até 5 canais adicionais.');
 check(is_array($ru)&&array_is_list($ru)&&count($ru)<=40,'Use até 40 regras.');
 $out=['channels'=>[],'rules'=>[]];$ids=['main'=>1];$names=['principal'=>1];$nums=[$main=>1];
 foreach($ch as $x){
  check(is_array($x),'Confira os canais.');
  $id=(string)($x['id']??'');check(preg_match('/^[a-z0-9]{3,12}$/D',$id)&&!isset($ids[$id]),'Identificador de canal inválido.');
  $name=trim((string)($x['name']??''));check(mb_strlen($name)>=1&&mb_strlen($name)<=40&&!preg_match('/[\x00-\x1f\x7f]/u',$name),'Dê um nome ao canal (até 40 caracteres).');
  check(!isset($names[mb_strtolower($name)]),'Dois canais não podem ter o mesmo nome.');
  $n=preg_replace('/\D/','',(string)($x['number']??''));if(strlen($n)>11&&str_starts_with($n,'55'))$n=substr($n,2);
  check(preg_match('/^\d{2}9\d{8}$/D',$n),'Informe o WhatsApp com DDD e 9 dígitos (celular). Canal: '.$name);
  check(!isset($nums[$n]),'Este número já está em uso (principal ou outro canal): '.$name);
  $ids[$id]=1;$names[mb_strtolower($name)]=1;$nums[$n]=1;$out['channels'][]=['id'=>$id,'name'=>$name,'number'=>$n];
 }
 $seen=[];
 foreach($ru as $r){
  check(is_array($r),'Confira as regras.');
  $m=(string)($r['match']??'');$cid=(string)($r['channel']??'');
  check(in_array($m,CH29_FIXED_RULES,true)||preg_match('~^/(?:atuacao|noticias|paginas|ferramentas)/[a-z0-9-]{1,95}$~D',$m)||preg_match('/^contem:[a-z0-9-]{3,30}$/D',$m),'Página inválida em uma regra.');
  check(isset($ids[$cid]),'Escolha um canal existente em cada regra.');
  check(!isset($seen[$m]),'Cada página só pode ter uma regra: '.$m);$seen[$m]=1;
  $out['rules'][]=['match'=>$m,'channel'=>$cid];
 }
 return $out;
}
function channels29Confirm($cfg,$main){return implode('|',array_merge([$main],array_map(fn($c)=>$c['number'],$cfg['channels'])));}

// ---- V29.6: redirecionamentos pelo painel e relatório de links
const R29_STATIC=['/','/escritorio','/ferramentas','/noticias','/buscar','/privacidade','/preferencias','/login','/admin','/sitemap.xml','/robots.txt','/recuperar','/conta','/ativar','/signout'];
function redirects29List(){
 static $l=null;if($l!==null)return $l;
 $l=[];
 if(has294()){try{$row=one("SELECT data FROM sa_config WHERE k='redirects'");if($row){$j=json_decode($row['data'],true);if(is_array($j))foreach($j as $r)if(is_array($r)&&isset($r['from'],$r['to']))$l[]=['from'=>(string)$r['from'],'to'=>(string)$r['to']];}}catch(Throwable $e){}}
 return $l;
}
function redirect29Dest($path){
 global $cfg;
 foreach(redirects29List() as $r)if($r['from']===$path)return $r['to'];
 $d=$cfg['redirects'][$path]??null;return is_string($d)?$d:null;
}
function redirects29Clean($in,$routes){
 check(is_array($in)&&array_is_list($in)&&count($in)<=100,'Use até 100 redirecionamentos.');
 $valid=array_flip($routes);$out=[];$from=[];
 foreach($in as $r){
  check(is_array($r),'Confira os redirecionamentos.');
  $f=trim((string)($r['from']??''));$t=trim((string)($r['to']??''));
  if(!str_starts_with($f,'/')&&$f!=='')$f='/'.$f;
  check(preg_match('~^/[A-Za-z0-9._/%-]{1,150}$~D',$f)&&!str_contains($f,'//')&&!str_contains($f,'..'),'Endereço antigo inválido (use algo como /noticias/artigo-antigo).');
  $f=rtrim($f,'/')?:'/';
  check(!in_array($f,R29_STATIC,true)&&!preg_match('~^/(?:api|media|admin|login)(?:/|$)~',$f),'Este endereço é do sistema e não pode ser redirecionado: '.$f);
  check(!isset($valid[$f]),'Este endereço ainda existe no site; um redirecionamento aqui nunca seria usado: '.$f);
  check(!isset($from[$f]),'Endereço repetido: '.$f);
  check(isset($valid[$t]),'O destino precisa ser uma página que existe no site: '.$t);
  check($t!==$f,'Origem e destino não podem ser iguais.');
  $from[$f]=1;$out[]=['from'=>$f,'to'=>$t];
 }
 // prevenção de ciclos e cadeias: o destino nunca pode ser uma origem
 foreach($out as $r)check(!isset($from[$r['to']]),'Cadeia ou ciclo de redirecionamentos: '.$r['from'].' → '.$r['to']);
 return $out;
}
function links29Scan($s,$routes){
 $paths=array_flip(array_column($routes,'path'));$red=[];foreach(redirects29List() as $r)$red[$r['from']]=$r['to'];
 $broken=[];$via=[];$ext=0;$seo=[];$checked=0;
 $norm=function($u){$u=preg_replace('/[?#].*$/','',$u);return strlen($u)>1?rtrim($u,'/'):$u;};
 $titles=[];foreach($routes as $r)$titles[$r['path']]=$r['label'];
 foreach($s as $id=>$p){
  if(!is_array($p))continue;
  $raw=json_encode($p,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES);
  preg_match_all('~\]\((/[^)\s]*)\)|"(?:target|url|href|value|link)":"(/[^"]*)"|href=\\\\?"(/[^"\\\\]*)~',$raw,$m,PREG_SET_ORDER);
  $label=$id==='home'?'Página inicial e áreas':($p['title']??$id);
  foreach($m as $x){
   $u=($x[1]??'')!==''?$x[1]:((($x[2]??'')!=='')?$x[2]:($x[3]??''));if($u===''||$u[0]!=='/'||str_starts_with($u,'//'))continue;
   $path=$norm($u);$checked++;
   if(in_array($path,R29_STATIC,true)||str_starts_with($path,'/media/'))continue;
   if(!preg_match('~^/(?:atuacao|noticias|paginas|ferramentas)/~',$path)&&!isset($red[$path])){$broken[]=['item'=>$id,'where'=>$label,'link'=>$u];continue;}
   if(isset($paths[$path]))continue;
   if(isset($red[$path]))$via[]=['item'=>$id,'where'=>$label,'link'=>$u,'to'=>$red[$path]];
   else $broken[]=['item'=>$id,'where'=>$label,'link'=>$u];
  }
  preg_match_all('~\]\((https?://[^)\s]+)\)~',$raw,$e);$ext+=count($e[0]);
 }
 foreach($routes as $r){
  $pid=null;$p=null;
  if(str_starts_with($r['path'],'/noticias/')){$pid='post-'.substr($r['path'],10);}elseif(str_starts_with($r['path'],'/paginas/'))$pid='page-'.substr($r['path'],9);
  if($pid&&isset($s[$pid])){
   $p=$s[$pid];$t=trim($p['seoTitle']??'')?:($p['title']??'');$d=trim($p['seoDescription']??'')?:trim($p['summary']??'');
   $notes=[];
   if(mb_strlen($t)>65)$notes[]='Título longo (mais de 65 caracteres)';
   if(mb_strlen($t)<20)$notes[]='Título curto (menos de 20)';
   if(trim($p['seoDescription']??'')==='')$notes[]='Sem descrição própria (usa o resumo)';
   if(mb_strlen($d)>160)$notes[]='Descrição longa (mais de 160)';
   if(mb_strlen($d)<50)$notes[]='Descrição curta (menos de 50)';
   if($pid[0]==='p'&&$pid[1]==='o'){ if(trim($p['source23']??'')==='')$notes[]='Sem fonte oficial'; if(trim($p['review23']??'')==='')$notes[]='Sem data de revisão'; }
   $seo[]=['path'=>$r['path'],'label'=>$r['label'],'title'=>mb_strlen($t),'description'=>mb_strlen($d),'notes'=>$notes];
  }
 }
 return ['broken'=>$broken,'via'=>$via,'external'=>$ext,'checked'=>$checked,'seo'=>$seo];
}

// ---- Acesso ao ambiente de teste (substitui a janela padrão do navegador)
function gate29Hash(){global $cfg;if(($cfg['gate_off']??false)===true)return '';return (string)setting29('gate_hash','');}
function gate29Token($hash){return hash_hmac('sha256','sa-gate-29',$hash);}
function gate29Ok(){$h=gate29Hash();return $h===''||hash_equals(gate29Token($h),(string)($_COOKIE['sa_gate29']??''));}
function gate29Page($error='',$next='/'){
 header('Cache-Control: private, no-store');header('X-Robots-Tag: noindex, nofollow');http_response_code($error?401:200);
 header('Content-Type: text/html; charset=utf-8');
 $e=$error?'<p class="err" role="alert">'.htmlspecialchars($error,ENT_QUOTES,'UTF-8').'</p>':'';
 $n=htmlspecialchars($next,ENT_QUOTES,'UTF-8');
 exit('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Acesso restrito · Sales &amp; Associados</title><style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:radial-gradient(ellipse at 20% 0%,#183b7d,#050e21 70%);color:#0b2349;font:17px/1.55 Arial,sans-serif}main{width:100%;max-width:430px;background:#fff;border-radius:22px;padding:34px 30px;box-shadow:0 24px 70px #0007}.mark{display:flex;align-items:center;gap:12px;margin-bottom:18px}.mark svg{width:46px;height:50px;fill:none;stroke:#bd8d45;stroke-width:2.4;stroke-linejoin:round}.mark b{font:normal 1.35rem Georgia,serif;color:#0b2349}.mark small{display:block;font:700 .7rem Arial;letter-spacing:.2em;color:#8a6a33}h1{font:normal 1.7rem Georgia,serif;margin:6px 0 8px}p{margin:0 0 16px;color:#41557a}label{display:block;font-weight:700;margin-bottom:6px}input{width:100%;min-height:52px;font:18px Arial;padding:10px 14px;border:2px solid #b9c6dd;border-radius:12px;background:#f9fbff}input:focus{outline:3px solid #bd8d45;outline-offset:1px;border-color:#bd8d45}button{margin-top:16px;width:100%;min-height:52px;border:0;border-radius:999px;background:#0b2d6b;color:#fff;font:700 1.05rem Arial;cursor:pointer}button:hover{background:#12419a}.err{background:#fdeced;border-left:4px solid #b5121b;color:#7a0d14;padding:10px 12px;border-radius:8px}.note{font-size:.88rem;margin:18px 0 0}</style><body><main><div class="mark"><svg viewBox="0 0 48 54" aria-hidden="true"><path d="M24 2 45 13v21L24 52 3 34V13Z M34 17 24 11 12 18v6l22 10-10 8-11-7M13 20l22 10"/></svg><div><b>Sales &amp; Associados</b><small>ADVOCACIA</small></div></div><h1>Ambiente de testes</h1><p>Este endereço é restrito à equipe e a quem recebeu o código de acesso.</p>'.$e.'<form method="post" action="/acesso-teste" autocomplete="off"><input type="hidden" name="next" value="'.$n.'"><label for="c">Código de acesso</label><input id="c" name="code" type="password" required autofocus autocomplete="current-password"><button type="submit">Entrar</button></form><p class="note">O site oficial é outro endereço. Esta página não aparece em buscadores.</p></main></body></html>');
}
function gate29Handle($path,$post){
 if($path==='/acesso-teste'&&$post){
  limitHits('gate'.($_SERVER['REMOTE_ADDR']??''),12,900);
  $next=(string)($_POST['next']??'/');if(!preg_match('~^/[A-Za-z0-9._/%-]{0,150}$~D',$next)||str_starts_with($next,'//'))$next='/';
  $h=gate29Hash();
  if($h!==''&&password_verify((string)($_POST['code']??''),$h)){
   setcookie('sa_gate29',gate29Token($h),['expires'=>time()+30*86400,'path'=>'/','secure'=>true,'httponly'=>true,'samesite'=>'Lax']);
   header('Location: '.$next);exit;
  }
  gate29Page('Código incorreto. Confira e tente novamente.',$next);
 }
 if(gate29Ok())return;
 $next=$_SERVER['REQUEST_METHOD']==='GET'&&preg_match('~^/[A-Za-z0-9._/%-]{0,150}$~D',$path)?$path:'/';
 gate29Page('',$next);
}

// ---- V29.6: variantes menores das imagens enviadas (proporção preservada)
const VAR29_WIDTHS=[480,840];
function variants29Make($raw){
 if(!function_exists('imagecreatefromstring')||!function_exists('imagescale'))return [];
 $img=@imagecreatefromstring($raw);if(!$img)return [];
 $w0=imagesx($img);$h0=imagesy($img);$out=[];
 foreach(VAR29_WIDTHS as $w){
  if($w>=$w0)continue;
  $dst=imagescale($img,$w,(int)round($h0*$w/$w0),IMG_BICUBIC);if(!$dst)continue;
  $b='';$m='image/webp';
  if(function_exists('imagewebp')){ob_start();imagewebp($dst,null,80);$b=(string)ob_get_clean();}
  if($b===''){ob_start();imagejpeg($dst,null,82);$b=(string)ob_get_clean();$m='image/jpeg';}
  imagedestroy($dst);if($b!=='')$out[$w]=[$m,$b];
 }
 imagedestroy($img);return $out;
}
function variants29Store($id,$raw){
 if(!has296())return 0;$n=0;
 foreach(variants29Make($raw) as $w=>$mb){dbq('REPLACE INTO sa_variants VALUES(?,?,?,?)',$id,$w,$mb[0],$mb[1]);$n++;}
 return $n;
}
function variants29Index(){
 static $x=null;if($x!==null)return $x;$x=[];
 if(has296()){try{foreach(dbq('SELECT id,w FROM sa_variants WHERE w>1') as $r)$x[$r['id']][]=(int)$r['w'];}catch(Throwable $e){}}
 return $x;
}

// ---- V29.6: PDF simples (texto, A4, fonte Helvetica padrão) sem biblioteca externa
function pdf29Wrap($text,$size,$maxW){
 static $W=null;
 if($W===null){$W=[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];}
 $w=function($s)use($W,$size){$t=0;$n=strlen($s);for($i=0;$i<$n;$i++){$o=ord($s[$i]);$t+=($o>=32&&$o<=126)?$W[$o-32]:600;}return $t*$size/1000;};
 $lines=[];$cur='';
 foreach(preg_split('/\s+/',trim($text)) as $word){
  $try=$cur===''?$word:$cur.' '.$word;
  if($w($try)<=$maxW||$cur===''){$cur=$try;}else{$lines[]=$cur;$cur=$word;}
 }
 if($cur!=='')$lines[]=$cur;
 return $lines;
}
function pdf29Esc($s){return str_replace(['\\','(',')',"\r"],['\\\\','\\(','\\)',''],$s);}
function pdf29Enc($s){$t=@mb_convert_encoding($s,'Windows-1252','UTF-8');return $t===false?$s:$t;}
// $blocks: [['h1',texto],['p',texto],['check',texto],['h2',texto],['note',texto],['small',texto]]
function pdf29($title,$blocks){
 $pw=595;$ph=842;$mx=56;$top=$ph-64;$bottom=64;$maxW=$pw-2*$mx;
 $pages=[];$ops='';$y=$top;
 $newPage=function()use(&$pages,&$ops,&$y,$top){if($ops!=='')$pages[]=$ops;$ops='';$y=$top;};
 $style=['h1'=>['F2',22,28,0,0.043,0.137,0.286],'h2'=>['F2',15,20,10,0.043,0.137,0.286],'p'=>['F1',13,18,4,0.15,0.2,0.3],'check'=>['F1',13,18,6,0.1,0.15,0.25],'note'=>['F1',12.5,17,8,0.45,0.1,0.1],'small'=>['F1',10,14,10,0.35,0.4,0.5]];
 foreach($blocks as [$kind,$text]){
  [$f,$sz,$lh,$gap,$r,$g,$b]=$style[$kind];$indent=$kind==='check'?24:0;
  $lines=pdf29Wrap(pdf29Enc($text),$sz,$maxW-$indent);
  $need=count($lines)*$lh+$gap;
  if($y-$need<$bottom&&$ops!=='')$newPage();
  $y-=$gap;
  foreach($lines as $i=>$ln){
   $y-=$lh;
   if($kind==='check'&&$i===0)$ops.=sprintf("0.74 0.55 0.27 RG 1.2 w %d %.1f 12 12 re S\n",$mx,$y-2);
   $ops.=sprintf("BT /%s %.1f Tf %.3f %.3f %.3f rg %d %.1f Td (%s) Tj ET\n",$f,$sz,$r,$g,$b,$mx+$indent,$y,pdf29Esc($ln));
  }
 }
 if($ops!=='')$pages[]=$ops;
 $n=count($pages);$objs=[];
 $objs[1]="<< /Type /Catalog /Pages 2 0 R >>";
 $kids=[];for($i=0;$i<$n;$i++)$kids[]=(5+2*$i).' 0 R';
 $objs[2]="<< /Type /Pages /Kids [".implode(' ',$kids)."] /Count $n >>";
 $objs[3]="<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>";
 $objs[4]="<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>";
 foreach($pages as $i=>$content){
  $objs[5+2*$i]="<< /Type /Page /Parent 2 0 R /MediaBox [0 0 $pw $ph] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ".(6+2*$i)." 0 R >>";
  $objs[6+2*$i]="<< /Length ".strlen($content)." >>\nstream\n".$content."endstream";
 }
 $infoId=5+2*$n;$objs[$infoId]="<< /Title (".pdf29Esc(pdf29Enc($title)).") /Producer (Sales & Associados) >>";
 $out="%PDF-1.4\n";$off=[];
 foreach($objs as $id=>$body){$off[$id]=strlen($out);$out.="$id 0 obj\n$body\nendobj\n";}
 $x=strlen($out);$out.="xref\n0 ".(count($objs)+1)."\n0000000000 65535 f \n";
 foreach($off as $o)$out.=sprintf("%010d 00000 n \n",$o);
 $out.="trailer\n<< /Size ".(count($objs)+1)." /Root 1 0 R /Info $infoId 0 R >>\nstartxref\n$x\n%%EOF";
 return $out;
}

// ---- V29.7: dados públicos do escritório (e-mail e advogados identificados) em sa_config
function office29Defaults(){return ['email'=>'','directions'=>'','team'=>[['id'=>'adv1','name'=>'Antônio Messias Sales Júnior','oab'=>'','role'=>''],['id'=>'adv2','name'=>'Bianca Alves Ferreira','oab'=>'','role'=>'']]];}
function office29Cfg(){
 static $c=null;if($c!==null)return $c;
 $d=office29Defaults();
 if(has294()){try{$row=one("SELECT data FROM sa_config WHERE k='office'");if($row){$j=json_decode($row['data'],true);if(is_array($j)&&isset($j['team'])&&is_array($j['team']))$d=['email'=>(string)($j['email']??''),'directions'=>(string)($j['directions']??''),'team'=>array_values($j['team'])];}}catch(Throwable $e){}}
 return $c=$d;
}
function office29Clean($in){
 check(is_array($in),'Confira os dados do escritório.');
 $email=trim((string)($in['email']??''));
 check($email===''||(mb_strlen($email)<=120&&filter_var($email,FILTER_VALIDATE_EMAIL)),'Informe um e-mail válido (ou deixe em branco).');
 $team=$in['team']??[];check(is_array($team)&&array_is_list($team)&&count($team)<=8,'Use até 8 pessoas.');
 $dir=trim((string)($in['directions']??''));check(mb_strlen($dir)<=500&&!preg_match('/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f<>]/u',$dir),'Como chegar: até 500 caracteres, sem os sinais < e >.');
 $out=['email'=>strtolower($email),'directions'=>$dir,'team'=>[]];$ids=[];
 foreach($team as $m){
  check(is_array($m),'Confira a equipe.');
  $id=(string)($m['id']??'');check(preg_match('/^[a-z0-9]{3,12}$/D',$id)&&!isset($ids[$id]),'Identificador inválido.');$ids[$id]=1;
  $name=trim((string)($m['name']??''));check(mb_strlen($name)>=3&&mb_strlen($name)<=80&&!preg_match('/[\x00-\x1f\x7f<>]/u',$name),'Informe o nome completo (3 a 80 caracteres).');
  $oab=strtoupper(trim((string)($m['oab']??'')));
  check($oab===''||preg_match('~^(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO) [0-9][0-9.]{0,12}(-?[A-Z])?$~D',$oab),'Inscrição no formato UF e número, por exemplo SP 123456: '.$name);
  $role=trim((string)($m['role']??''));check(mb_strlen($role)<=60&&!preg_match('/[\x00-\x1f\x7f<>]/u',$role),'A função pode ter até 60 caracteres.');
  $out['team'][]=['id'=>$id,'name'=>$name,'oab'=>$oab,'role'=>$role];
 }
 return $out;
}

// ---- V30.0: ferramentas previdenciárias configuráveis (sem regra jurídica no código)
const TOOLS30=['prazo'=>'prazo-beneficio-negado','acidente'=>'teste-auxilio-acidente','bpc'=>'renda-per-capita-bpc','tempo'=>'calculadora-tempo-contribuicao'];
const TEMPO30_FIELDS=['fullYears','ageYears','ageContribPre','ageContribPost','pointsBase','pointsCap','progBaseYears','progCapYears','pedagio100Age'];
const TOOLS30_EFFECTS=['ok','blocker','missing'];
const TOOLS30_PACK_VERSION=1;
const TOOLS30_PACK_DATE='2026-12-17';
const TOOLS30_PACK_CHANGES=[1=>['Primeira versão do pacote de regras e textos do sistema: prazo do benefício negado, teste de auxílio-acidente, renda per capita do BPC e calculadora de tempo de contribuição (números da calculadora vindos do protótipo do escritório).']];
// Pacote de regras e textos do SISTEMA, versionado. Tudo aqui é PROPOSTA: nenhuma ferramenta vai ao ar sem a aprovação do titular
// (confirmando a revisão pelo advogado). Ao subir a versão do pacote, o painel avisa e oferece atualizar.
function tools30Pack(){
 $src='Meu INSS | https://meu.inss.gov.br/';
 $res=fn($t,$x)=>['title'=>$t,'text'=>$x];
 return [
  'prazo'=>['title'=>'Prazo do benefício negado','intro'=>"Informe a data da decisão ou da carta do INSS e veja, em linguagem simples, até quando alguns passos costumam poder ser dados.\nO cálculo é feito no seu aparelho: a data não é enviada a ninguém.",
   'disclaimer'=>'Estimativa informativa, sem garantia de direito. Os prazos podem variar conforme o tipo de decisão e a data em que você foi comunicado. Confirme com a equipe antes de decidir.',
   'sources'=>$src."\nLei 8.213/1991 | https://www.planalto.gov.br/ccivil_03/leis/l8213cons.htm",
   'milestones'=>[
    ['label'=>'Recurso administrativo contra a decisão','amount'=>30,'unit'=>'days','note'=>'Prazo em dias corridos contado da ciência da decisão, para recorrer ao próprio INSS.'],
    ['label'=>'Cobrança de parcelas atrasadas na Justiça','amount'=>5,'unit'=>'years','note'=>'As parcelas mais antigas que esse prazo podem não ser cobradas. O direito ao benefício em si deve ser analisado caso a caso.']],
   'resultNote'=>'Se algum prazo estiver perto de acabar ou já tiver passado, converse com a equipe o quanto antes.'],
  'acidente'=>['title'=>'Teste rápido de auxílio-acidente','intro'=>"Responda de clicar. No fim, você vê se vale a pena analisar o seu caso.\nO resultado é só uma orientação: não promete benefício.",
   'disclaimer'=>'Orientação informativa. Não substitui a análise do INSS, a perícia nem a orientação de um advogado, e não garante direito a benefício.','sources'=>$src."\nLei 8.213/1991 | https://www.planalto.gov.br/ccivil_03/leis/l8213cons.htm",
   'questions'=>[
    ['text'=>'Você sofreu um acidente (de trabalho ou não)?','help'=>'','options'=>[['label'=>'Sim','effect'=>'ok'],['label'=>'Não','effect'=>'blocker']]],
    ['text'=>'O acidente deixou sequela permanente?','help'=>'Uma limitação que continua depois do tratamento.','options'=>[['label'=>'Sim','effect'=>'ok'],['label'=>'Não','effect'=>'blocker'],['label'=>'Não sei','effect'=>'missing']]],
    ['text'=>'A sequela reduziu a sua capacidade para o trabalho que você fazia?','help'=>'','options'=>[['label'=>'Sim','effect'=>'ok'],['label'=>'Não','effect'=>'blocker'],['label'=>'Não sei','effect'=>'missing']]],
    ['text'=>'Qual era a sua situação de trabalho na época do acidente?','help'=>'','options'=>[['label'=>'Empregado(a) com carteira assinada','effect'=>'ok'],['label'=>'Empregado(a) doméstico(a)','effect'=>'ok'],['label'=>'Trabalhador(a) avulso(a)','effect'=>'ok'],['label'=>'Segurado(a) especial (trabalho rural em regime de economia familiar)','effect'=>'ok'],['label'=>'MEI, contribuinte individual ou facultativo','effect'=>'blocker'],['label'=>'Outra situação ou não sei','effect'=>'missing']]],
    ['text'=>'Você voltou a trabalhar depois do acidente?','help'=>'','options'=>[['label'=>'Sim','effect'=>'ok'],['label'=>'Não','effect'=>'ok']]],
    ['text'=>'Você tem um laudo ou relatório médico que descreve as limitações após o acidente?','help'=>'Pense em um documento que explique quais movimentos ou tarefas ficaram mais difíceis. Você não precisa enviar nada aqui.','options'=>[['label'=>'Sim','effect'=>'ok'],['label'=>'Não','effect'=>'ok'],['label'=>'Não sei','effect'=>'ok']]]],
   'results'=>['good'=>$res('Vale analisar o seu caso','Pelas suas respostas, o seu caso pode ser analisado. A conclusão depende de documentos e, em geral, de perícia. Converse com a equipe para entender os próximos passos.'),
    'bad'=>$res('Provavelmente não se enquadra','Pelas suas respostas, algum ponto costuma não estar presente. Cada caso tem detalhes, então, se ainda houver dúvida, converse com a equipe.'),
    'missing'=>$res('Faltam informações','Algumas respostas ficaram em aberto. Reúna documentos do acidente e do trabalho e converse com a equipe para completar a análise.')]],
  'bpc'=>['title'=>'Renda por pessoa da casa (BPC)','intro'=>"Informe quantas pessoas moram na casa e a renda de cada uma.\nA ferramenta divide a renda total pelo número de pessoas e compara com a referência.",
   'disclaimer'=>'Resultado apenas como referência. A análise do benefício é mais ampla do que um número e depende de avaliação social e médica. Não garante direito a benefício.','sources'=>$src."\nLei 8.742/1993 (LOAS) | https://www.planalto.gov.br/ccivil_03/leis/l8742.htm",
   'minWage'=>['value'=>'1621.00','since'=>'2026-01-01'],'fractionNum'=>1,'fractionDen'=>4,
   'includeNote'=>'Conte as pessoas que moram na mesma casa. Nem toda renda entra na conta e existem regras específicas; por isso, trate o resultado como uma referência e confirme com a equipe.',
   'results'=>['under'=>$res('Renda por pessoa até a referência','A renda por pessoa informada está até a referência usada nesta ferramenta. Isso é só um dos pontos analisados: converse com a equipe para avaliar o seu caso.'),
    'over'=>$res('Renda por pessoa acima da referência','A renda por pessoa informada está acima da referência usada nesta ferramenta. Mesmo assim, a análise considera outros pontos; converse com a equipe se tiver dúvidas.')]],
  'tempo'=>['title'=>'Calculadora de tempo de contribuição','intro'=>"Descubra quanto falta para se aposentar em cada regra, sem login e em cerca de um minuto.\nVocê pode ler o seu CNIS em PDF: a leitura acontece no seu aparelho.",
   'disclaimer'=>'Estimativa informativa, feita com as informações fornecidas e supondo contribuição contínua. Não substitui a análise do INSS nem de um advogado, e não garante direito a benefício. Períodos fora do CNIS, vínculos sem data de saída e pendências podem mudar o resultado.',
   'sources'=>$src."\nEmenda Constitucional 103/2019 | https://www.planalto.gov.br/ccivil_03/constituicao/emendas/emc/emc103.htm",
   'cnis'=>true,'reformDate'=>'2019-11-13','baseYear'=>2019,'pointsStep'=>1,'progStepMonths'=>6,'pedagio50Max'=>24,
   'params'=>['F'=>['fullYears'=>30,'ageYears'=>62,'ageContribPre'=>15,'ageContribPost'=>15,'pointsBase'=>86,'pointsCap'=>100,'progBaseYears'=>56,'progCapYears'=>62,'pedagio100Age'=>57],
              'M'=>['fullYears'=>35,'ageYears'=>65,'ageContribPre'=>15,'ageContribPost'=>20,'pointsBase'=>96,'pointsCap'=>105,'progBaseYears'=>61,'progCapYears'=>65,'pedagio100Age'=>60]],
   'indicators'=>implode("\n",['PEXT | Vínculo lançado fora do prazo (extemporâneo). Pode não contar até ser comprovado com documentos da época.','PREM-EXT | Remuneração lançada fora do prazo. Pode ficar fora do cálculo do benefício até ser validada.','IREM-INDPEND | Remuneração com informação pendente de confirmação. Vale conferir se o salário daquele período está correto.','AEXT-VT | Acerto de vínculo extemporâneo já validado. Em geral, é sinal de que a pendência foi resolvida.','PEND | Pendência registrada pelo INSS naquele vínculo ou contribuição. Precisa ser identificada e regularizada.','PSC-MEN-SM-EC103 | Contribuição abaixo do salário mínimo após a Reforma. Sem ajuste, esse mês pode não contar para tempo nem carência.','PREC-MENOR-MIN | Recolhimento menor que o salário mínimo. Pode exigir complementação para contar.','IREC-LC123 | Recolhimento pelo plano simplificado (LC 123). Pode exigir complementação para algumas regras.','IREC-FBR | Recolhimento como facultativo de baixa renda. Depende de validação do CadÚnico para contar.','IREC-MEI | Recolhimento como MEI. Pode exigir complementação para algumas regras.','AVRC-DEF | Averbação de tempo de outro regime registrada. Confira se o período averbado está completo.','PADM-EMPR | Vínculo admitido com base em informações do empregador, ainda sujeito a conferência.','PRPPS | Período ligado a regime próprio de servidor público. Tem regras próprias de contagem.'])],
 ];
}
function tools30Defaults(){
 $base=['on'=>false,'reviewDate'=>'','packVersion'=>TOOLS30_PACK_VERSION];
 $o=[];foreach(tools30Pack() as $k=>$p)$o[$k]=$base+$p;
 return $o;
}
function tools30Cfg(){
 static $c=null;if($c!==null)return $c;
 $d=tools30Defaults();
 if(has294()){try{$row=one("SELECT data FROM sa_config WHERE k='tools'");if($row){$j=json_decode($row['data'],true);
  if(is_array($j))foreach($d as $k=>$v)if(isset($j[$k])&&is_array($j[$k])){
   $s=$j[$k];
   if(trim((string)($s['title']??''))==='')continue; // rascunho vazio de versões anteriores: usa o pacote do sistema
   $m=array_replace($v,$s);
   // Inclui a pergunta informativa em configurações antigas. Após salvar, respeita inclusive a remoção.
   if($k==='acidente'&&empty($s['medicalQuestionReviewed'])&&is_array($m['questions'])&&count($m['questions'])<12){
    $texts=implode(' ',array_column($m['questions'],'text'));
    if(!preg_match('/laudos?|relat[oó]rios? m[eé]dicos?/iu',$texts))$m['questions'][]=$v['questions'][5];
   }
   foreach(['params','minWage','results'] as $deep)if(isset($v[$deep])&&isset($s[$deep])&&is_array($s[$deep]))$m[$deep]=array_replace_recursive($v[$deep],$s[$deep]);
   if(!isset($s['packVersion']))$m['packVersion']=0;
   $d[$k]=$m;}
 }}catch(Throwable $e){}}
 return $c=$d;
}
function tools30Updates($cfg){
 $out=[];foreach($cfg as $k=>$t)if((int)($t['packVersion']??0)<TOOLS30_PACK_VERSION){
  $ch=[];for($v=(int)($t['packVersion']??0)+1;$v<=TOOLS30_PACK_VERSION;$v++)if(isset(TOOLS30_PACK_CHANGES[$v]))$ch=array_merge($ch,TOOLS30_PACK_CHANGES[$v]);
  $out[$k]=['from'=>(int)($t['packVersion']??0),'to'=>TOOLS30_PACK_VERSION,'changes'=>$ch];}
 return $out;
}
function tools30Public(){
 $out=[];foreach(tools30Cfg() as $k=>$t)if(!empty($t['on']))$out[$k]=$t;
 return $out;
}
function tools30Clean($in){
 check(is_array($in),'Confira os dados das ferramentas.');
 $d=tools30Defaults();$out=[];
 $t=function($v,$max,$msg,$req=false,$multi=false){
  $v=trim((string)$v);
  check(mb_strlen($v)<=$max&&!preg_match($multi?'/[\x00-\x09\x0b\x0c\x0e-\x1f\x7f<>]/u':'/[\x00-\x1f\x7f<>]/u',$v),$msg);
  check(!$req||$v!=='',$msg);return $v;};
 foreach($d as $k=>$base){
  $x=$in[$k]??null;check(is_array($x),'Falta a ferramenta: '.$k);
  $o=['on'=>($x['on']??false)===true];$pv=$x['packVersion']??0;check(is_int($pv)&&$pv>=0&&$pv<=999,'Versão do pacote inválida.');$o['packVersion']=$pv;
  $o['title']=$t($x['title']??'',80,'Título da ferramenta: até 80 caracteres.');
  $o['intro']=$t($x['intro']??'',1500,'Introdução: até 1.500 caracteres.',false,true);
  $o['disclaimer']=$t($x['disclaimer']??'',600,'Aviso: até 600 caracteres.',false,true);
  $rd=(string)($x['reviewDate']??'');check($rd===''||(preg_match('/^\d{4}-\d{2}-\d{2}$/D',$rd)&&date('Y-m-d',strtotime($rd)?:0)===$rd&&$rd<=date('Y-m-d')),'Confira a data da revisão (não pode ser futura).');
  $o['reviewDate']=$rd;
  $src=trim((string)($x['sources']??''));$lines=preg_split('/\R/u',$src,-1,PREG_SPLIT_NO_EMPTY);
  check(count($lines)<=8,'Use até 8 fontes.');
  foreach($lines as $ln){$pp=explode('|',$ln,2);check(count($pp)===2&&mb_strlen(trim($pp[0]))>=2&&mb_strlen(trim($pp[0]))<=90&&preg_match('~^https://(?:[a-z0-9-]+\.)+(?:gov|jus|leg)\.br(?:/[^\s]*)?$~i',trim($pp[1]))&&strlen(trim($pp[1]))<=300,'Fontes: uma por linha no formato Nome | https://… (gov.br, jus.br ou leg.br).');}
  $o['sources']=implode("\n",array_map(fn($l)=>implode(' | ',array_map('trim',explode('|',$l,2))),$lines));
  if($k==='prazo'){
   $ms=$x['milestones']??[];check(is_array($ms)&&array_is_list($ms)&&count($ms)<=10,'Use até 10 marcos de prazo.');$o['milestones']=[];
   foreach($ms as $m){check(is_array($m),'Confira os marcos.');
    $n=$m['amount']??null;check(is_int($n)&&$n>=1&&$n<=1200,'O prazo de cada marco é um número inteiro de 1 a 1200.');
    $u=(string)($m['unit']??'');check(in_array($u,['days','months','years'],true),'Escolha a unidade do prazo (dias, meses ou anos).');
    $o['milestones'][]=['label'=>$t($m['label']??'',90,'Dê um nome ao marco (até 90 caracteres).',true),'amount'=>$n,'unit'=>$u,'note'=>$t($m['note']??'',400,'A explicação do marco pode ter até 400 caracteres.',false,true)];}
   $o['resultNote']=$t($x['resultNote']??'',400,'Observação do resultado: até 400 caracteres.',false,true);
   if($o['on'])check($o['milestones']&&$o['reviewDate']!==''&&$o['title']!==''&&$o['disclaimer']!=='','Para ligar a ferramenta preencha título, aviso, ao menos um marco e a data da revisão do advogado.');
  }
  if($k==='acidente'){
   $o['medicalQuestionReviewed']=true;
   $qs=$x['questions']??[];check(is_array($qs)&&array_is_list($qs)&&count($qs)<=12,'Use até 12 perguntas.');$o['questions']=[];
   foreach($qs as $q){check(is_array($q),'Confira as perguntas.');$opts=$q['options']??[];check(is_array($opts)&&array_is_list($opts)&&count($opts)>=2&&count($opts)<=6,'Cada pergunta tem de 2 a 6 respostas.');
    $no=[];foreach($opts as $op){check(is_array($op)&&in_array($op['effect']??'',TOOLS30_EFFECTS,true),'Escolha o efeito de cada resposta.');$no[]=['label'=>$t($op['label']??'',90,'Texto da resposta: até 90 caracteres.',true),'effect'=>$op['effect']];}
    $o['questions'][]=['text'=>$t($q['text']??'',200,'Texto da pergunta: até 200 caracteres.',true),'help'=>$t($q['help']??'',300,'Ajuda da pergunta: até 300 caracteres.',false,true),'options'=>$no];}
   $o['results']=[];foreach(['good','bad','missing'] as $r){$rr=$x['results'][$r]??[];check(is_array($rr),'Confira os resultados.');$o['results'][$r]=['title'=>$t($rr['title']??'',90,'Título do resultado: até 90 caracteres.'),'text'=>$t($rr['text']??'',600,'Texto do resultado: até 600 caracteres.',false,true)];}
   if($o['on']){check(count($o['questions'])>=2&&$o['reviewDate']!==''&&$o['title']!==''&&$o['disclaimer']!=='','Para ligar a ferramenta preencha título, aviso, ao menos duas perguntas e a data da revisão do advogado.');foreach($o['results'] as $r)check($r['title']!==''&&$r['text']!=='','Preencha título e texto dos três resultados.');}
  }
  if($k==='bpc'){
   $mw=$x['minWage']??[];check(is_array($mw),'Confira o salário mínimo.');
   $val=str_replace(',','.',trim((string)($mw['value']??'')));check($val===''||(preg_match('/^\d{1,5}(?:\.\d{1,2})?$/D',$val)&&(float)$val>0),'Informe o valor do salário mínimo vigente em reais (ex.: 1621,00).');
   $since=(string)($mw['since']??'');check($since===''||(preg_match('/^\d{4}-\d{2}-\d{2}$/D',$since)&&date('Y-m-d',strtotime($since)?:0)===$since),'Confira a data de vigência do salário mínimo.');
   $o['minWage']=['value'=>$val===''?'':number_format((float)$val,2,'.',''),'since'=>$since];
   $fn=$x['fractionNum']??null;$fd=$x['fractionDen']??null;check(is_int($fn)&&is_int($fd)&&$fn>=1&&$fn<=10&&$fd>=1&&$fd<=100&&$fn<=$fd,'Confira a fração do salário mínimo (numerador e denominador).');
   $o['fractionNum']=$fn;$o['fractionDen']=$fd;
   $o['includeNote']=$t($x['includeNote']??'',900,'Explicação do que entra na conta: até 900 caracteres.',false,true);
   $o['results']=[];foreach(['under','over'] as $r){$rr=$x['results'][$r]??[];check(is_array($rr),'Confira os resultados.');$o['results'][$r]=['title'=>$t($rr['title']??'',90,'Título do resultado: até 90 caracteres.'),'text'=>$t($rr['text']??'',600,'Texto do resultado: até 600 caracteres.',false,true)];}
   if($o['on']){check($o['minWage']['value']!==''&&$o['minWage']['since']!==''&&$o['reviewDate']!==''&&$o['title']!==''&&$o['disclaimer']!=='','Para ligar a ferramenta preencha título, aviso, salário mínimo com data de vigência e a data da revisão do advogado.');foreach($o['results'] as $r)check($r['title']!==''&&$r['text']!=='','Preencha título e texto dos dois resultados.');}
  }
  if($k==='tempo'){
   $o['cnis']=($x['cnis']??true)===true;
   $rd2=(string)($x['reformDate']??'');check($rd2===''||(preg_match('/^\d{4}-\d{2}-\d{2}$/D',$rd2)&&date('Y-m-d',strtotime($rd2)?:0)===$rd2),'Confira a data de referência da regra de transição.');$o['reformDate']=$rd2;
   $ni=function($v,$min,$max,$msg){check($v===''||(is_int($v)&&$v>=$min&&$v<=$max),$msg);return $v;};
   $o['baseYear']=$ni($x['baseYear']??'',1990,2100,'Ano-base: número inteiro de 1990 a 2100.');
   $o['pointsStep']=$ni($x['pointsStep']??'',0,12,'Pontos por ano: inteiro de 0 a 12.');
   $o['progStepMonths']=$ni($x['progStepMonths']??'',0,36,'Meses por ano da idade progressiva: inteiro de 0 a 36.');
   $o['pedagio50Max']=$ni($x['pedagio50Max']??'',1,120,'Limite do pedágio de 50% em meses: inteiro de 1 a 120.');
   $ranges=['fullYears'=>[1,60],'ageYears'=>[30,90],'ageContribPre'=>[0,60],'ageContribPost'=>[0,60],'pointsBase'=>[1,300],'pointsCap'=>[1,300],'progBaseYears'=>[30,90],'progCapYears'=>[30,90],'pedagio100Age'=>[30,90]];
   $o['params']=[];$complete=$o['reformDate']!==''&&$o['baseYear']!==''&&$o['pointsStep']!==''&&$o['progStepMonths']!==''&&$o['pedagio50Max']!=='';
   foreach(['F','M'] as $g){$pp=$x['params'][$g]??null;check(is_array($pp),'Faltam os parâmetros do grupo '.$g.'.');$o['params'][$g]=[];
    foreach($ranges as $f=>[$a,$b]){$o['params'][$g][$f]=$ni($pp[$f]??'',$a,$b,'Parâmetro '.$f.' ('.$g.'): inteiro de '.$a.' a '.$b.'.');if($o['params'][$g][$f]==='')$complete=false;}
    check($o['params'][$g]['pointsCap']===''||$o['params'][$g]['pointsBase']===''||$o['params'][$g]['pointsCap']>=$o['params'][$g]['pointsBase'],'O teto de pontos não pode ser menor que o ponto inicial ('.$g.').');
    check($o['params'][$g]['progCapYears']===''||$o['params'][$g]['progBaseYears']===''||$o['params'][$g]['progCapYears']>=$o['params'][$g]['progBaseYears'],'O teto da idade progressiva não pode ser menor que a inicial ('.$g.').');}
   $ind=trim((string)($x['indicators']??''));$il=preg_split('/\R/u',$ind,-1,PREG_SPLIT_NO_EMPTY);check(count($il)<=40,'Use até 40 indicadores.');
   foreach($il as $ln){$pp=explode('|',$ln,2);check(count($pp)===2&&preg_match('/^[A-Z0-9-]{2,22}$/D',trim($pp[0]))&&mb_strlen(trim($pp[1]))>=3&&mb_strlen(trim($pp[1]))<=300&&!preg_match('/[<>\x00-\x1f]/u',$ln),'Indicadores: uma linha por indicador no formato CODIGO | explicação (código em maiúsculas, até 22 caracteres).');}
   $o['indicators']=implode("\n",array_map(fn($l)=>implode(' | ',array_map('trim',explode('|',$l,2))),$il));
   if($o['on'])check($complete&&$o['reviewDate']!==''&&$o['title']!==''&&$o['disclaimer']!=='','Para ligar a ferramenta preencha título, aviso, data da revisão do advogado e TODOS os parâmetros das regras (os dois grupos).');
  }
  $out[$k]=$o;
 }
 return $out;
}
function retention29(){
 global $cfg;
 $s=setting29('retention_days','');
 return $s!==''?max(0,(int)$s):max(0,(int)($cfg['retention_days']??0));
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
function sendHtml($html,$status=200,$revalidate=false){
 global $nonce,$user;
 header('Content-Type: text/html; charset=utf-8');
 // V29.6: página pública anônima é sempre revalidada (sem cache velho); 304 quando o conteúdo é idêntico.
 if($revalidate&&$status===200&&!$user&&in_array($_SERVER['REQUEST_METHOD']??'',['GET','HEAD'],true)&&!isset($_GET['aviso'],$_GET['teste'])){
  $etag='"'.substr(hash('sha256',$html),0,32).'"';
  header('Cache-Control: no-cache');header('ETag: '.$etag);header('Vary: Cookie');
  if(trim(preg_replace('/-(?:gzip|br|deflate)(?=")/','',(string)($_SERVER['HTTP_IF_NONE_MATCH']??'')),'W/ ')===$etag){http_response_code(304);exit;}
 }
 http_response_code($status);
 exit(str_replace(['<script>','<script type="application/ld+json">'],['<script nonce="'.$nonce.'">','<script nonce="'.$nonce.'" type="application/ld+json">'],$html));
}
$cfg=require BASE.'config.php';
$db=new PDO($cfg['dsn'],$cfg['user'],$cfg['password'],[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC,PDO::ATTR_EMULATE_PREPARES=>false]);
$seed=json_decode(file_get_contents(BASE.'seed.json'),true,128,JSON_THROW_ON_ERROR);
