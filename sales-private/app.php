<?php
declare(strict_types=1);
$flag=BASE.'MANUTENCAO';
if(is_file($flag)&&filemtime($flag)>time()-600){
 http_response_code(503);header('Retry-After: 120');header('Content-Type: text/html; charset=utf-8');
 exit('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Atualização em andamento</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#061630;color:#fff;font:18px/1.5 Georgia,serif;text-align:center;padding:24px"><div><p style="color:#ebcb96;letter-spacing:.14em;font:600 13px Arial">SALES &amp; ASSOCIADOS</p><h1 style="font-weight:400">Atualização em andamento</h1><p>Volte em instantes.</p></div>');
}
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
if(!$live)gate29Handle($path,$post);
if(in_array($path,['/vendor/pdfjs/pdf.min.js','/vendor/pdfjs/pdf.worker.min.js','/vendor/qrcode/qrcode.js'],true)){header('Content-Type: application/javascript; charset=utf-8');header('Cache-Control: private, max-age=604800');readfile(BASE.substr($path,1));exit;}
if($path==='/tools30.js'){header('Content-Type: application/javascript; charset=utf-8');header('Cache-Control: private, max-age=86400');readfile(BASE.'tools30.js');exit;}
if($path==='/verify29.js'||$path==='/verify29.css'){header('Content-Type: '.($path==='/verify29.js'?'application/javascript':'text/css').'; charset=utf-8');header('Cache-Control: private, max-age=86400');readfile(BASE.substr($path,1));exit;}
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
