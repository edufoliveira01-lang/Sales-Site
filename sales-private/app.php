<?php
declare(strict_types=1);
require BASE.'core.php';
$origin=rtrim($cfg['origin'],'/');
$host=$_SERVER['HTTP_HOST']??'';
check(str_starts_with($origin,'https://')&&$origin==='https://'.$host,'Endereço não configurado.',421);
check(in_array(strtolower($_SERVER['HTTPS']??''),['on','1'],true),'Use HTTPS.',403);
$live=$cfg['live']===true&&in_array($host,['saleseassociados.com.br','www.saleseassociados.com.br'],true);
$nonce=bin2hex(random_bytes(16));
header("Content-Security-Policy: default-src 'self'; script-src 'self' 'nonce-$nonce'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'self'");
$path=explode('?',$_SERVER['REQUEST_URI'])[0];$method=$_SERVER['REQUEST_METHOD'];
check(in_array($method,['GET','POST','HEAD'],true),'Método inválido.',405);
$post=$method==='POST';
if($post)check(($_SERVER['HTTP_ORIGIN']??'')===$origin,'Origem inválida.',403);
if($path==='/site.css'){header('Content-Type: text/css');header('Cache-Control: private, max-age=86400');readfile(BASE.'site.css');exit;}
if(str_starts_with($path,'/api/test'))respond(['error'=>'Indisponível'],404);
if($path==='/preferencias'){
 check($post&&str_starts_with($_SERVER['CONTENT_TYPE']??'','application/json'),'Requisição inválida.',400);
 $choice=json_decode(file_get_contents('php://input',false,null,0,100),true)['choice']??null;
 check(in_array($choice,['yes','no'],true));
 if($choice==='no')setcookie('sa_origin24','',['expires'=>1,'path'=>'/','secure'=>true,'httponly'=>true,'samesite'=>'Lax']);
 setcookie('sales_choice24',$choice,['expires'=>time()+180*86400,'path'=>'/','secure'=>true,'httponly'=>true,'samesite'=>'Lax']);
 respond(['ok'=>true]);
}
require BASE.'privacy.php';
require BASE.'auth.php';
require BASE.'render.php';
require BASE.'events.php';
if($path==='/admin'){if(!$user){header('Location: /login');exit;}sendHtml(file_get_contents(BASE.'admin.html'));}
if($path==='/importar'||str_starts_with($path,'/api/')||str_starts_with($path,'/media/')){require BASE.'api.php';exit;}
check(!$post,'Método inválido.',405);
renderSite(state(),$path);
