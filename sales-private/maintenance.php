<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli'){http_response_code(404);exit;}
define('BASE',__DIR__.'/');
umask(0077);
require BASE.'core.php';
function ensure22($ok,$msg){if(!$ok)throw new RuntimeException($msg);}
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
ensure22(in_array($op,['backup','review','cleanup','seal','unseal'],true),'Use review, backup, cleanup, seal ou unseal.');
if($op==='seal'||$op==='unseal'){
 ensure22($op==='unseal'||secretKey28()!=='','Defina secret_key (32+ caracteres) em config.php.');
 $n=0;foreach(dbq('SELECT code,secret FROM sa_users WHERE secret IS NOT NULL')->fetchAll() as $u){
 $plain=secretOpen($u['secret']);$new=$op==='seal'?secretSeal($plain):$plain;
 if($new!==$u['secret']){dbq('UPDATE sa_users SET secret=? WHERE code=?',$new,$u['code']);$n++;}
 }
 eventLog($op==='seal'?'Segredos cifrados':'Segredos decifrados',(string)$n);echo "Segredos alterados: $n\n";exit;
}
if($op==='backup'){backup22();exit;}
$days=(int)($cfg['retention_days']??0);
$where="status='Concluído' AND closed_at IS NOT NULL AND closed_at<=?";
$cutoff=time()-86400*$days;
$number=$days>0?one("SELECT COUNT(*) AS n FROM sa_inbox WHERE $where",$cutoff)['n']:0;
echo "Pedidos elegíveis para exclusão: $number\n";
if($op==='review')exit;
dbq('DELETE FROM sa_sessions WHERE seen<=? OR started<=?',time()-1800,time()-28800);
dbq('DELETE FROM sa_limits WHERE until_at<=?',time());
if(($cfg['purge_enabled']??false)===true&&$days>0){
 $db->beginTransaction();
 $n=dbq("DELETE FROM sa_inbox WHERE $where",$cutoff)->rowCount();
 eventLog('Aplicação da retenção',(string)$n);$db->commit();echo "Pedidos excluídos: $n\n";
}
