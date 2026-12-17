<?php
// Cria (ou recria) uma conta FICTÍCIA de teste numa instância de teste, para os testes de contas (V30.2).
// Uso: php tests/preparar-conta-teste.php /pasta-privada-da-instancia email papel senha segredo-base32
// Recusa instâncias com live=true ou que não sejam de teste. Não use dados reais.
if(PHP_SAPI!=='cli')exit(1);
[$_,$dir,$email,$role,$pass,$secret]=array_pad($argv,6,'');
if(!is_dir($dir)||!preg_match('/^[a-z0-9._-]+@exemplo\.test$/D',$email)||!in_array($role,['owner','reserve','lawyer','service','editor'],true)||strlen($pass)<10||!preg_match('/^[A-Z2-7]{32}$/D',$secret)){fwrite(STDERR,"Argumentos inválidos (o e-mail deve terminar em @exemplo.test).\n");exit(2);}
define('BASE',rtrim($dir,'/').'/');
require BASE.'core.php';
if(($cfg['live']??false)===true||!str_contains((string)($cfg['origin']??''),'exemplo.test')){fwrite(STDERR,"Recusado: use apenas instância de teste (origin com exemplo.test e live=false).\n");exit(3);}
dbq('DELETE FROM sa_users WHERE email=?',$email);
$code=bin2hex(random_bytes(16));
dbq('INSERT INTO sa_users(code,email,role,stamp,pass,secret,last_step,generation) VALUES(?,?,?,?,?,?,0,0)',$code,$email,$role,stamp(),password_hash($pass,PASSWORD_DEFAULT),secretSeal($secret));
echo "Conta de teste criada: $email ($role)\n";
