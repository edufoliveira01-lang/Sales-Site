<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli'){http_response_code(404);exit;}
define('BASE',__DIR__.'/');
umask(0077);
set_exception_handler(function(Throwable $e){fwrite(STDERR,'Erro: '.($e instanceof RuntimeException?$e->getMessage():'falha interna ('.get_class($e).'). Confira o registro do servidor.'))."\n";if(!($e instanceof RuntimeException))error_log('Sales: '.get_class($e).' '.$e->getLine());exit(1);});
require BASE.'core.php';
function ensure22($ok,$msg){if(!$ok)throw new RuntimeException($msg);}

function dbkey22(){
 global $cfg;
 $file=$cfg['backup_key_file']??'';$dir=realpath($cfg['backup_dir']??'');
 ensure22(!empty($cfg['backup_dir'])&&$dir&&is_dir($dir)&&is_writable($dir)&&is_file($file),'Confira backup_dir e backup_key_file.');
 $web=realpath(($cfg['public_dir']??'')?:BASE.'../public_html');
 ensure22($web&&!str_starts_with($dir.'/',$web.'/')&&!str_starts_with(realpath($file),$web.'/')&&dirname(realpath($file))!==$dir,'Mantenha chave e cópias fora da pasta pública e em pastas separadas.');
 $pwd=trim(file_get_contents($file));ensure22(strlen($pwd)>=32,'Use uma chave aleatória longa.');
 return [$dir,$pwd];
}
function dbchunk22($key,$idx,$plain,$final=false){
 $iv=random_bytes(12);$aad="SALESDB1\n".pack('J',$idx).($final?'F':'D');
 $ct=openssl_encrypt($plain,'aes-256-gcm',$key,OPENSSL_RAW_DATA,$iv,$tag,$aad);
 ensure22($ct!==false,'Falha na criptografia.');
 return pack('N',strlen($ct)).($final?'F':'D').$iv.$tag.$ct;
}
function dbdump22(){
 global $cfg,$db;
 [$dir,$pwd]=dbkey22();
 $salt=random_bytes(16);$key=hash_pbkdf2('sha256',$pwd,$salt,600000,32,true);
 $dest=$dir.'/sales-db-'.gmdate('Ymd-His').'-'.bin2hex(random_bytes(4)).'.dbenc';$tmp=$dest.'.part';
 $out=fopen($tmp,'xb');ensure22($out,'Não foi possível criar o arquivo.');
 fwrite($out,"SALESDB1\n".$salt);
 $idx=0;$buf='';$sha=hash_init('sha256');$zip=deflate_init(ZLIB_ENCODING_GZIP,['level'=>6]);
 $emit=function($data,$flush=false)use(&$buf,&$idx,$out,$key,$zip){
  $buf.=$data===''?'':deflate_add($zip,$data,ZLIB_NO_FLUSH);
  if($flush)$buf.=deflate_add($zip,'',ZLIB_FINISH);
  while(strlen($buf)>=1048576||($flush&&$buf!=='')){fwrite($out,dbchunk22($key,$idx++,substr($buf,0,1048576)));$buf=(string)substr($buf,1048576);}
 };
 $w=function($line)use($emit,$sha){$line.="\n";hash_update($sha,$line);$emit($line);};
 try{
  $db->exec('START TRANSACTION WITH CONSISTENT SNAPSHOT');
  $tables=$db->query("SHOW FULL TABLES WHERE Table_type='BASE TABLE'")->fetchAll(PDO::FETCH_COLUMN);
  $tables=array_values(array_filter($tables,fn($t)=>str_starts_with($t,'sa_')));
  ensure22(count($tables)>=12,'Tabelas sa_ ausentes. Confira o banco configurado.');
  $w('-- Sales & Associados dump v1 '.stamp());$w('SET FOREIGN_KEY_CHECKS=0;');
  $rows=0;
  foreach($tables as $t){
   $w('DROP TABLE IF EXISTS `'.$t.'`;');
   $w(str_replace(["\r","\n"],' ',$db->query('SHOW CREATE TABLE `'.$t.'`')->fetch(PDO::FETCH_NUM)[1]).';');
   $cols=[];foreach($db->query('SHOW COLUMNS FROM `'.$t.'`') as $c)$cols[$c['Field']]=stripos($c['Type'],'blob')!==false;
   $names='`'.implode('`,`',array_keys($cols)).'`';
   $db->setAttribute(PDO::MYSQL_ATTR_USE_BUFFERED_QUERY,false);
   $st=$db->query('SELECT * FROM `'.$t.'`');
   while($r=$st->fetch(PDO::FETCH_NUM)){
    $vals=[];$i=0;foreach($cols as $isBlob){$v=$r[$i++];$vals[]=$v===null?'NULL':($isBlob&&$v!==''?'0x'.bin2hex($v):$db->quote((string)$v));}
    $w('INSERT INTO `'.$t.'` ('.$names.') VALUES ('.implode(',',$vals).');');$rows++;
   }
   $st->closeCursor();$db->setAttribute(PDO::MYSQL_ATTR_USE_BUFFERED_QUERY,true);
  }
  $w('SET FOREIGN_KEY_CHECKS=1;');$w('-- fim '.$rows.' linhas '.count($tables).' tabelas');
  $db->exec('COMMIT');
  $emit('',true);
  fwrite($out,dbchunk22($key,$idx++,hash_final($sha,true),true));
  fclose($out);
  // verificação: decifra tudo e confere o resumo
  $n=dbread22($tmp,$pwd,function(){});ensure22($n>0,'Verificação falhou.');
  ensure22(rename($tmp,$dest),'Não foi possível finalizar o arquivo.');
 }finally{if(is_resource($out))fclose($out);if(is_file($tmp))unlink($tmp);}
 eventLog('Backup do banco verificado',basename($dest));
 $files=glob($dir.'/sales-db-*.dbenc');rsort($files);
 foreach(array_slice($files,max(2,(int)($cfg['keep_backups']??14))) as $old)if(preg_match('/^sales-db-\d{8}-\d{6}-[0-9a-f]{8}\.dbenc$/D',basename($old)))unlink($old);
 echo "Backup do banco gravado e verificado: ".basename($dest)." ($rows linhas, ".round(filesize($dest)/1024)." KB)\n";
}
// Lê o arquivo, valida cada bloco e o resumo final; chama $line para cada instrução. Retorna o nº de linhas.
function dbread22($file,$pwd,$line){
 $f=fopen($file,'rb');ensure22($f&&fread($f,9)==="SALESDB1\n",'Formato inválido.');
 $salt=fread($f,16);$key=hash_pbkdf2('sha256',$pwd,$salt,600000,32,true);
 $inflate=inflate_init(ZLIB_ENCODING_GZIP);$idx=0;$sha=hash_init('sha256');$pending='';$count=0;$done=false;
 while(!feof($f)&&($head=fread($f,5))!==''&&$head!==false){
  ensure22(strlen($head)===5,'Arquivo truncado.');
  $len=unpack('N',substr($head,0,4))[1];$kind=$head[4];ensure22(in_array($kind,['D','F'],true)&&$len<=1048576+64&&!$done,'Arquivo corrompido.');
  $iv=fread($f,12);$tag=fread($f,16);$ct=$len?fread($f,$len):'';ensure22(strlen($iv)===12&&strlen($tag)===16&&strlen($ct)===$len,'Arquivo truncado.');
  $plain=openssl_decrypt($ct,'aes-256-gcm',$key,OPENSSL_RAW_DATA,$iv,$tag,"SALESDB1\n".pack('J',$idx++).$kind);
  ensure22($plain!==false,'Chave incorreta ou arquivo adulterado.');
  if($kind==='F'){ensure22(hash_equals($plain,hash_final(hash_copy($sha),true)),'Resumo final divergente.');$done=true;continue;}
  $text=$pending.inflate_add($inflate,$plain);$parts=explode("\n",$text);$pending=array_pop($parts);
  foreach($parts as $p){hash_update($sha,$p."\n");$count++;$line($p);}
 }
 fclose($f);ensure22($done&&$pending==='','Arquivo incompleto.');return $count;
}
function dbrestore22($file,$target){
 global $cfg;
 ensure22(is_file($file),'Arquivo não encontrado.');
 [$dir,$pwd]=dbkey22();
 $dsn=$cfg['dsn'];if($target!==''){ensure22(preg_match('/^[A-Za-z0-9_-]{1,64}$/D',$target),'Nome de banco inválido.');$dsn=preg_replace('/dbname=[^;]*/','dbname='.$target,$dsn);}
 $pdo=new PDO($dsn,$cfg['user'],$cfg['password'],[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
 ensure22(!$pdo->query("SHOW TABLES LIKE 'sa\\_%'")->fetchColumn(),'O banco de destino precisa estar vazio (sem tabelas sa_). Nada foi alterado.');
 // 1ª passagem: valida o arquivo inteiro sem tocar no banco
 dbread22($file,$pwd,function(){});
 $n=dbread22($file,$pwd,function($sql)use($pdo){if($sql!==''&&!str_starts_with($sql,'--'))$pdo->exec($sql);});
 echo "Restauração concluída: $n instruções aplicadas no banco ".$pdo->query('SELECT DATABASE()')->fetchColumn().".\n";
}

// Teste de restauração: restaura o backup mais recente em um banco VAZIO reservado ao teste e confere as contagens.
function dbtest22($file){
 global $cfg,$db;
 $name=(string)($cfg['restore_test_db']??'');
 ensure22(preg_match('/^[A-Za-z0-9_-]{1,64}$/D',$name),'Defina restore_test_db em config.php: um banco vazio criado só para o teste de restauração.');
 $main=(string)$db->query('SELECT DATABASE()')->fetchColumn();
 ensure22($name!==$main,'restore_test_db não pode ser o banco do site.');
 [$dir,$pwd]=dbkey22();
 if($file===''){$files=glob($dir.'/sales-db-*.dbenc');rsort($files);ensure22($files,'Nenhum backup do banco encontrado. Rode dbbackup antes.');$file=$files[0];}
 $dsn=preg_replace('/dbname=[^;]*/','dbname='.$name,$cfg['dsn']);
 $pdo=new PDO($dsn,$cfg['user'],$cfg['password'],[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
 $clean=function()use($pdo){
  $tables=$pdo->query("SHOW FULL TABLES WHERE Table_type='BASE TABLE'")->fetchAll(PDO::FETCH_COLUMN);
  foreach($tables as $t)ensure22(str_starts_with($t,'sa_'),'O banco de teste tem tabelas que não são do Sales. Use um banco vazio, só para este teste.');
  $pdo->exec('SET FOREIGN_KEY_CHECKS=0');foreach($tables as $t)$pdo->exec('DROP TABLE `'.$t.'`');$pdo->exec('SET FOREIGN_KEY_CHECKS=1');
 };
 $clean();
 ob_start();dbrestore22($file,$name);$msg=trim((string)ob_get_clean());
 $diff=[];$tabs=0;
 foreach(['sa_revisions','sa_files','sa_inbox','sa_users','sa_notices','sa_settings','sa_config','sa_checks','sa_variants'] as $t){
  $has=$pdo->query("SHOW TABLES LIKE '$t'")->fetchColumn();$live=$db->query("SHOW TABLES LIKE '$t'")->fetchColumn();
  if(!$live)continue;$tabs++;
  $a=$has?(int)$pdo->query("SELECT COUNT(*) FROM `$t`")->fetchColumn():-1;$b=(int)$db->query("SELECT COUNT(*) FROM `$t`")->fetchColumn();
  if($a!==$b)$diff[]=$t.' (restaurado '.$a.', atual '.$b.')';
 }
 $clean();
 $ok=!$diff;
 eventLog('Restauração testada',mb_substr(basename($file).' · '.$tabs.' tabelas · '.($ok?'contagens iguais':'diferenças: '.implode(', ',$diff)),0,210));
 echo $msg."\n";
 echo $ok?"Teste de restauração aprovado: as contagens conferem com o banco atual ($tabs tabelas). O banco de teste foi esvaziado.\n":"ATENÇÃO: contagens diferentes (pode ser uso do site depois do backup): ".implode(', ',$diff)."\n";
 if(!$ok)exit(3);
}
function backup22(){
 global $cfg,$db;
 $dir=realpath($cfg['backup_dir']??'');$file=$cfg['backup_key_file']??'';
 ensure22(!empty($cfg['backup_dir'])&&$dir&&is_dir($dir)&&is_writable($dir)&&is_file($file),'Confira o diretório privado e a chave do backup.');
 $web=realpath(($cfg['public_dir']??'')?:BASE.'../public_html');
 ensure22($web&&is_dir($web.'/media')&&!str_starts_with($dir.'/',$web.'/')&&!str_starts_with(realpath($file),$web.'/')&&dirname(realpath($file))!==$dir,'Verifique a raiz pública e mantenha a chave e as cópias em locais privados separados.');
 $pwd=trim(file_get_contents($file));
 ensure22(strlen($pwd)>=32,'Use uma chave aleatória longa.');
 $db->exec('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ');
 $db->beginTransaction();
 $data=['version'=>1,'stamp'=>stamp(),'state'=>state(),'images'=>[],'revisions'=>[]];
 $bytes=0;
 foreach(dbq('SELECT seq,item,data,stamp,previous FROM sa_revisions ORDER BY seq') as $r){
 $bytes+=strlen($r['data']);ensure22($bytes<64000000,'Histórico muito grande.');
 $r['data']=json_decode($r['data'],true,128,JSON_THROW_ON_ERROR);$data['revisions'][]=$r;
 }
 foreach(['arcos','folhas','escudo','justica'] as $id){
 $bin=file_get_contents($web.'/media/'.$id.'.webp');
 ensure22($bin!==false,'Imagem básica indisponível.');
 $data['images'][]=['key'=>$id,'title'=>$id,'type'=>'image/webp','size'=>strlen($bin),'content'=>base64_encode($bin)];
 }
 foreach(dbq('SELECT id AS `key`,title,collection,stamp,archived,mime AS type,size FROM sa_files') as $f){
 $bytes+=$f['size'];ensure22($bytes<49000000,'Excedeu o limite da cópia. Verifique a biblioteca.');
 $f['archived']=(bool)$f['archived'];
 $f['content']=base64_encode(one('SELECT content FROM sa_files WHERE id=?',$f['key'])['content']);
 $data['images'][]=$f;
 }
 $db->commit();
 $plain=encode($data);unset($data);
 ensure22(strlen($plain)+52<=67108864,'Cópia acima do limite de 64 MB.');
 $salt=random_bytes(16);$iv=random_bytes(12);$header="SALES01\n";$key=hash_pbkdf2('sha256',$pwd,$salt,600000,32,true);
 $cipher=openssl_encrypt($plain,'aes-256-gcm',$key,OPENSSL_RAW_DATA,$iv,$tag,$header);
 ensure22($cipher!==false,'Falha na criptografia.');
 $digest=hash('sha256',$plain);unset($plain);
 $dest=$dir.'/sales-auto-'.gmdate('Ymd-His').'-'.bin2hex(random_bytes(4)).'.sales';
 $tmp=$dest.'.part';$length=52+strlen($cipher);
 try{
 ensure22(file_put_contents($tmp,$header.$salt.$iv.$cipher.$tag,LOCK_EX)===$length,'Escrita incompleta.');unset($cipher);
 $raw=file_get_contents($tmp);
 $readKey=hash_pbkdf2('sha256',$pwd,substr($raw,8,16),600000,32,true);
 $back=openssl_decrypt(substr($raw,36,-16),'aes-256-gcm',$readKey,OPENSSL_RAW_DATA,substr($raw,24,12),substr($raw,-16),substr($raw,0,8));
 ensure22($back!==false&&hash('sha256',$back)===$digest&&rename($tmp,$dest),'Não foi possível verificar o arquivo.');
 }finally{if(is_file($tmp))unlink($tmp);}
 eventLog('Backup automático verificado');
 $files=glob($dir.'/sales-auto-*.sales');rsort($files);
 foreach(array_slice($files,max(2,(int)($cfg['keep_backups']??14))) as $old)if(preg_match('/^sales-auto-\d{8}-\d{6}-[0-9a-f]{8}\.sales$/D',basename($old)))unlink($old);
 echo "Backup de conteúdo gravado e verificado.\n";
}
$op=$argv[1]??'review';
ensure22(in_array($op,['backup','review','cleanup','seal','unseal','dbbackup','dbrestore','dbtest'],true),'Use review, backup, dbbackup, dbtest, dbrestore, cleanup, seal ou unseal.');
if($op==='dbbackup'){dbdump22();exit;}
if($op==='dbtest'){dbtest22($argv[2]??'');exit;}
if($op==='dbrestore'){dbrestore22($argv[2]??'',$argv[3]??'');exit;}
if($op==='seal'||$op==='unseal'){
 ensure22($op==='unseal'||secretKey28()!=='','Defina secret_key (32+ caracteres) em config.php.');
 $n=0;foreach(dbq('SELECT code,secret FROM sa_users WHERE secret IS NOT NULL')->fetchAll() as $u){
 $plain=secretOpen($u['secret']);$new=$op==='seal'?secretSeal($plain):$plain;
 if($new!==$u['secret']){dbq('UPDATE sa_users SET secret=? WHERE code=?',$new,$u['code']);$n++;}
 }
 eventLog($op==='seal'?'Segredos cifrados':'Segredos decifrados',(string)$n);echo "Segredos alterados: $n\n";exit;
}
if($op==='backup'){backup22();exit;}
$days=retention29();
$where="status='Concluído' AND closed_at IS NOT NULL AND closed_at<=?";
$cutoff=time()-86400*$days;
$number=$days>0?one("SELECT COUNT(*) AS n FROM sa_inbox WHERE $where",$cutoff)['n']:0;
echo "Pedidos elegíveis para exclusão: $number\n";
if($op==='review')exit;
if(has308())dbq('DELETE FROM sa_sessions WHERE (keep=0 AND (seen<=? OR started<=?)) OR seen<=? OR started<=?',time()-7200,time()-43200,time()-7*86400,time()-30*86400);
else dbq('DELETE FROM sa_sessions WHERE seen<=? OR started<=?',time()-7200,time()-43200);
dbq('DELETE FROM sa_limits WHERE until_at<=?',time());
if(($cfg['purge_enabled']??false)===true&&$days>0){
 $db->beginTransaction();
 $n=dbq("DELETE FROM sa_inbox WHERE $where",$cutoff)->rowCount();
 eventLog('Aplicação da retenção',(string)$n);$db->commit();echo "Pedidos excluídos: $n\n";
}
