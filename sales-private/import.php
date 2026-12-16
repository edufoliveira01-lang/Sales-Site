<?php
// Optional one-time migration. Only for a fresh, isolated staging database.
check($owner&&!$live&&($cfg['import']??false)===true,'Importação indisponível.',403);
$file=BASE.'migracao.sales';
check(is_file($file),'Coloque a cópia na pasta privada.',404);
if(!$post)sendHtml('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Importação</title><style>body{background:#091b42;color:#fff;font:18px/1.5 Arial;margin:8% auto;padding:24px;max-width:620px}input,button{padding:14px;display:block;max-width:90%;margin:12px 0}button{background:#ebc88d;border:none;border-radius:10px;font-size:16px}</style><h1>Importar conteúdo</h1><p>Somente para uma instalação de teste vazia. Serão importados textos, histórico e imagens. Contas e pedidos de contato ficam de fora.</p><form method="post"><label>Senha da cópia<input name="password" type="password" required autocomplete="off"></label><button>Importar cópia privada</button></form></html>');
limitHits('import'.$user['code'],5,900);
check(filesize($file)>52&&filesize($file)<=64*1024*1024,'Confira o tamanho do arquivo.');
$raw=file_get_contents($file);
check(substr($raw,0,8)==="SALES01\n",'Formato inválido.');
$key=hash_pbkdf2('sha256',$_POST['password']??'',substr($raw,8,16),600000,32,true);
$plain=openssl_decrypt(substr($raw,36,-16),'aes-256-gcm',$key,OPENSSL_RAW_DATA,substr($raw,24,12),substr($raw,-16),substr($raw,0,8));
unset($raw,$key);
check($plain!==false,'Senha incorreta ou cópia inválida.');
$copy=json_decode($plain,true,128);unset($plain);
check(($copy['version']??0)===1&&isset($copy['state']['home'])&&is_array($copy['revisions'])&&is_array($copy['images']),'Cópia incompatível.');
$db->beginTransaction();
check(!one('SELECT seq FROM sa_revisions LIMIT 1 FOR UPDATE')&&!one('SELECT id FROM sa_files LIMIT 1 FOR UPDATE')&&!one('SELECT id FROM sa_inbox LIMIT 1 FOR UPDATE'),'Use um banco de homologação vazio.',409);
$photos=0;
foreach($copy['images'] as $img){
 $id=$img['key'];
 if(in_array($id,['arcos','folhas','escudo','justica'],true))continue;
 check(preg_match('/^foto-[a-f0-9]{32}$/D',$id)&&text21($img['title'],90)&&$img['size']<=1250000);
 $bin=base64_decode($img['content'],true);$info=$bin?@getimagesizefromstring($bin):false;
 check($info&&strlen($bin)===$img['size']&&in_array($info['mime'],['image/webp','image/jpeg'],true),'Imagem inválida.');
 dbq('INSERT INTO sa_files VALUES(?,?,?,?,?,?,?,?)',$id,$img['title'],$img['collection']??'',$img['stamp']??$copy['stamp'],(int)($img['archived']??false),$info['mime'],strlen($bin),$bin);$photos++;
}
$latest=[];$source=$copy['state'];
foreach($copy['revisions'] as $row){
 $k=$row['item'];check(validItem($k)&&isset($source[$k])&&is_array($row['data'])&&is_int($row['seq'])&&$row['seq']>0&&$row['previous']===($latest[$k]??0),'Histórico incompatível.');
 $latest[$k]=$row['seq'];
 dbq("INSERT INTO sa_revisions(seq,item,data,stamp,actor,previous) VALUES(?,?,?,?,'import',?)",$row['seq'],$k,encode($row['data']),$row['stamp'],$row['previous']);
}
foreach($source as $id=>$value){
 check(($value['rev']??0)===($latest[$id]??0),'Revisão divergente.');
 $clean=safe21($id,$value,$source,[]);
 if(isset($latest[$id]))dbq('UPDATE sa_revisions SET data=? WHERE seq=?',encode($clean),$latest[$id]);
 else dbq("INSERT INTO sa_revisions(item,data,stamp,actor,previous) VALUES(?,?,?,'import',0)",$id,encode($clean),$copy['stamp']);
}
foreach($seed['state'] as $id=>$unused)check(isset($source[$id]),'A cópia não contém o conjunto inicial de artigos esperado.');
done21('Importação concluída','',['conteudos'=>count($source),'imagensEnviadas'=>$photos,'historicoOriginal'=>count($copy['revisions'])]);
