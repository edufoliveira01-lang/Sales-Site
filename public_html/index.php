<?php
declare(strict_types=1);
ini_set('display_errors','0');
header('Cache-Control: private, no-store');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin');
header('X-Frame-Options: SAMEORIGIN');
header('X-Robots-Tag: noindex, nofollow, noarchive');
set_exception_handler(function(Throwable $e){
 error_log('Sales: '.get_class($e).' '.basename($e->getFile()).':'.$e->getLine().' '.$e->getCode());
 http_response_code(500);header('Content-Type: application/json');echo '{"error":"Falha interna. Confira o registro do servidor."}';
});
define('BASE',dirname(__DIR__).'/sales-private/');
if(!is_file(BASE.'config.php')){http_response_code(503);exit('Configuração pendente.');}
require BASE.'app.php';
