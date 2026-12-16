<?php
// Auxiliar de tests/inline28.test.js: imprime inline21 de cada caso em JSON.
function esc($s){return htmlspecialchars((string)$s,ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8');}
function encode($v){return json_encode($v);}
require __DIR__.'/../sales-private/render.php';
$cases=json_decode(file_get_contents($argv[1]),true);$o=[];foreach($cases as $c)$o[]=inline21($c);
echo json_encode($o,JSON_UNESCAPED_UNICODE);
