<?php
// Uso: php tests/render28.test.php
function esc($s){return htmlspecialchars((string)$s,ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8');}
function encode($v){return json_encode($v);}
require __DIR__.'/../sales-private/render.php';
$ok=0;$bad=0;
function t($name,$in,$must=[],$mustNot=[],$article=false){global $ok,$bad;$o=rich21($in,$article);$f=[];
 foreach($must as $m)if(!str_contains($o,$m))$f[]="falta: $m";foreach($mustNot as $m)if(str_contains($o,$m))$f[]="não devia ter: $m";
 if($f){$bad++;echo "FALHOU $name\n  ".implode("\n  ",$f)."\n  => $o\n";}else $ok++;}
t('legado','## Título'."\n".'Texto **forte** e *itálico*'."\n- a\n- b\n> citação",['<h2 id="part0">Título</h2>','<strong>forte</strong>','<em>itálico</em>','<ul><li>a</li><li>b</li></ul>','<blockquote>citação</blockquote>']);
t('novos marcadores','__sub__ ~~ris~~ ==dest==',['<u>sub</u>','<s>ris</s>','<mark>dest</mark>']);
t('h3 e lista numerada',"### Sub\n1. um\n2. dois\ntexto",['<h3>Sub</h3>','<ol><li>um</li><li>dois</li></ol>','<p>texto</p>']);
t('listas alternadas',"- a\n1. b\n- c",['<ul><li>a</li></ul><ol><li>b</li></ol><ul><li>c</li></ul>']);
t('aviso e divisor',"!! Atenção ao prazo\n---\nfim",['<div class="call28" role="note">Atenção ao prazo</div>','<hr>','<p>fim</p>']);
t('alinhamento','{c}Centro'."\n".'{r}## Título à direita'."\n".'{j}Justificado',['<p class="ta28-center">Centro</p>','<h2 class="ta28-right" id="part1">Título à direita</h2>','<p class="ta28-justify">Justificado</p>']);
t('link https','Veja [o INSS](https://www.gov.br/inss/pt-br?a=1&b=2) hoje',['<a href="https://www.gov.br/inss/pt-br?a=1&amp;b=2" target="_blank" rel="noopener noreferrer">o INSS</a>']);
t('link interno','[contato](/#contato) e [fone](tel:+5513997052730) e [mail](mailto:a@b.com)',['<a href="/#contato">contato</a>','href="tel:+5513997052730"','href="mailto:a@b.com"']);
t('link com negrito no texto','[**forte** link](https://a.com/x)',['<a href="https://a.com/x" target="_blank" rel="noopener noreferrer"><strong>forte</strong> link</a>']);
t('url com sublinhado interno intacta','[x](https://a.com/p__q__r)',['href="https://a.com/p__q__r"'],['<u>']);
t('javascript bloqueado','[x](javascript:alert(1))',[ '[x](javascript:alert(1))'],['<a ','href="javascript']);
t('data url bloqueado','[x](data:text/html;base64,AAAA)',[],['<a ']);
t('http simples bloqueado','[x](http://a.com)',[],['<a ']);
t('aspas na url','[x](https://a.com/"onmouseover="alert(1))',[],['onmouseover="','<a ']);
t('tag no texto','<script>alert(1)</script> [<img src=x onerror=alert(1)>](https://a.com)',['&lt;script&gt;'],['<script>','<img']);
t('controle \x01 \x02','a'."\x01"."0"."\x02".'b',['<p>a0b</p>']);
t('apostrofo na url','[x](https://a.com/o\'brien)',['<a href="https://a.com/o&#039;brien"']);
t('imagem em artigo','[[imagem:arcos|Colunas]]'."\n".'{c}texto',['<figure class="photo24">','<p class="ta28-center">texto</p>'],[],true);
t('lista com alinhamento ignora alinhamento','{c}- item',['<ul><li>item</li></ul>'],['ta28']);
t('aninhamento negrito+itálico','**a *b* c** e ***d***',['<strong>a <em>b</em> c</strong>','<strong><em>d</em></strong>']);
t('asterisco solto','2 * 3 e 5 ** 2',['2 * 3','5 ** 2'],['<em>','<strong>']);
t('aviso exibido na página pública','!! Aviso com **negrito**',['<div class="call28" role="note">Aviso com <strong>negrito</strong></div>']);
echo "ok=$ok falhas=$bad\n";
