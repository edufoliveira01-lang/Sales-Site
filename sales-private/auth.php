<?php
require BASE.'accounts.php';
function totp($secret,$step){
 $bits='';foreach(str_split($secret) as $s)$bits.=sprintf('%05b',strpos('ABCDEFGHIJKLMNOPQRSTUVWXYZ234567',$s));
 $key='';foreach(str_split($bits,8) as $byte)$key.=chr(bindec($byte));
 $hash=hash_hmac('sha1',pack('N2',0,$step),$key,true);
 $val=unpack('N',substr($hash,ord($hash[19])&15,4))[1]&0x7fffffff;
 return sprintf('%06d',$val%1000000);
}
function loginView($mode,$error=''){
 global $path;
 $new=$mode==='new';$login=$mode==='login';
 $fields=$new?'<p>No aplicativo autenticador, adicione uma chave por tempo (TOTP). Guarde esta chave em local privado.</p><code>'.esc($_SESSION['enroll']['secret']).'</code>':'<label>E-mail<input name="email" type="email" required autocomplete="username"></label>';
 $fields.=$mode==='invite'?'<label>Chave de ativação ou convite<input type="password" required name="token"></label>':'<label>'.($new?'Nova senha (12 a 72 bytes)':'Senha').'<input required type="password" name="password" autocomplete="'.($new?'new':'current').'-password"></label><label>Código do autenticador<input name="otp" inputmode="numeric" pattern="[0-9]{6}" autocomplete="one-time-code" required></label>';
 sendHtml('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Acesso ao painel | Sales &amp; Associados</title><style>*{box-sizing:border-box}body{margin:0;min-height:100dvh;display:grid;place-items:center;background:linear-gradient(110deg,#061630 30%,#0b2557d9),url(/media/justica.webp) center/cover;color:white;font:16px/1.55 Arial;padding:22px}form{width:min(100%,420px);min-width:0}b,a,code{color:#ebcb96;overflow-wrap:anywhere}h1{font:38px Georgia}input,button{display:block;border:none;border-radius:10px;width:100%;font:inherit;padding:13px;margin:6px 0 18px}button{background:#e8c38b;color:#061630;font-weight:bold;cursor:pointer}</style><form method="post" action="'.($login?'/login':'/ativar').'"><b>SALES &amp; ASSOCIADOS</b><h1>'.($login?'Acesso ao painel':(isset($_SESSION['enroll']['generation'])?'Renovar acesso':'Ativar conta')).'</h1><p role="alert">'.esc($error).'</p>'.$fields.'<input type="hidden" name="mode" value="'.$mode.'"><button>'.($login?'Entrar':($new?'Concluir ativação':'Continuar')).'</button><a href="'.($login?'/ativar':'/login').'">'.($login?'Primeiro acesso ou convite':'Voltar ao login').'</a>'.($login?'<p><a href="/recuperar">Esqueci a senha ou perdi o autenticador</a></p>':'').'</form></html>');
}
$user=false;$role='';$owner=false;
session_name('sales22');
if(isset($_COOKIE['sales22'])||in_array($path,['/login','/ativar','/signout','/recuperar','/conta'])){
 ini_set('session.use_strict_mode','1');
 session_set_cookie_params(['path'=>'/','secure'=>true,'httponly'=>true,'samesite'=>'Lax']);
 session_start();
 if($path==='/signout'){
 if(!$post){header('Location: /admin',true,303);exit;}
 if(isset($_SESSION['ref']))dbq('DELETE FROM sa_sessions WHERE id=?',$_SESSION['ref']);
 $_SESSION=[];session_destroy();setcookie('sales22','',['expires'=>1,'path'=>'/','secure'=>true,'httponly'=>true]);header('Location: /login');exit;
 }
 if(isset($_SESSION['uid'],$_SESSION['ref'])&&$_SESSION['until']>time()&&$_SESSION['start']>time()-28800){
 $user=one('SELECT u.code,u.email,u.role FROM sa_users u JOIN sa_sessions s ON s.account=u.code WHERE u.code=? AND s.id=? AND s.seen>? AND s.started>? AND u.pass IS NOT NULL',$_SESSION['uid'],$_SESSION['ref'],time()-1800,time()-28800);
 if($user){$role=$user['role'];$owner=in_array($role,['owner','reserve'],true);dbq('UPDATE sa_sessions SET seen=? WHERE id=?',time(),$_SESSION['ref']);$_SESSION['until']=time()+1800;}
 }
 if($path==='/recuperar')recover22();
 if($path==='/conta')myAccount22();
 if($path==='/login'||$path==='/ativar'){
 $mode=$path==='/login'?'login':'invite';
 if(!$post)loginView($mode);
 limitHits('login'.$_SERVER['REMOTE_ADDR'],20,900);
 $email=strtolower(trim($_POST['email']??''));
 $pass=$_POST['password']??'';
 if($email){limitHits('identity'.$email.'|'.$_SERVER['REMOTE_ADDR'],15,900);limitHits('identity-all'.$email,120,900);}
 if($mode==='invite'&&($_POST['mode']??'')==='new'){
 $r=$_SESSION['enroll']??[];check(($r['exp']??0)>time(),'Ativação expirada. Recomece.',403);
 if(strlen($pass)<12||strlen($pass)>72)loginView('new','Use de 12 a 72 bytes na senha.');
 }else{
 $r=one('SELECT * FROM sa_users WHERE email=?',$email);
 if($mode==='invite'){
 $token=$_POST['token']??'';
 $initial=!$r&&$email===strtolower($cfg['admin'])&&filter_var($email,FILTER_VALIDATE_EMAIL)&&strlen($cfg['setup'])>=40&&hash_equals($cfg['setup'],$token)&&!one("SELECT code FROM sa_users WHERE role='owner'");
 if(!$initial&&(!$r||!$r['invite']||$r['expires']<time()||!hash_equals($r['invite'],hash('sha256',$token))))loginView('invite','Confira o e-mail e a chave de ativação.');
 $secret='';for($i=0;$i<32;$i++)$secret.='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'[random_int(0,31)];
 $_SESSION['enroll']=['email'=>$email,'code'=>$initial?uid():$r['code'],'secret'=>$secret,'exp'=>time()+600,'initial'=>$initial,'invite'=>hash('sha256',$token)];
 loginView('new');
 }
 if(!$r||!$r['pass']||!password_verify($pass,$r['pass']))loginView('login','Confira os dados de acesso.');
 }
 $step=intdiv(time(),30);$valid=0;
 foreach([$step-1,$step,$step+1] as $n)if(hash_equals(totp(secretOpen($r['secret']),$n),$_POST['otp']??''))$valid=$n;
 if(!$valid)loginView($mode==='login'?'login':'new','Confira o código de seis dígitos.');
 $db->beginTransaction();
 if($mode==='login'){
 if(!dbq('UPDATE sa_users SET last_step=? WHERE code=? AND last_step<? AND generation=?',$valid,$r['code'],$valid,$r['generation'])->rowCount())loginView('login','Aguarde o próximo código ou reinicie o acesso.');
 }else{
 $hash=password_hash($pass,PASSWORD_DEFAULT);
 if(isset($r['generation'])){
 check(dbq('UPDATE sa_users SET pass=?,secret=?,last_step=?,generation=generation+1 WHERE code=? AND generation=?',$hash,secretSeal($r['secret']),$valid,$r['code'],$r['generation'])->rowCount(),'Recuperação expirada. Reinicie.',403);
 dbq('DELETE FROM sa_sessions WHERE account=?',$r['code']);
 dbq('DELETE FROM sa_recovery WHERE account=?',$r['code']);
 $user=$r;eventLog('Senha e autenticador renovados');
 }elseif($r['initial']){
 check(hash_equals($r['invite'],hash('sha256',$cfg['setup']))&&$r['email']===strtolower($cfg['admin']),'Chave expirada.',403);
 dbq("INSERT INTO sa_users(code,email,role,stamp,pass,secret,last_step) VALUES(?,?,'owner',?,?,?,?)",$r['code'],$r['email'],stamp(),$hash,secretSeal($r['secret']),$valid);
 }else check(dbq('UPDATE sa_users SET pass=?,secret=?,last_step=?,invite=NULL,expires=NULL WHERE code=? AND invite=? AND expires>?',$hash,secretSeal($r['secret']),$valid,$r['code'],$r['invite'],time())->rowCount(),'Convite expirado.',403);
 }
 session22($r['code']);
 $user=$r;eventLog('Acesso ao painel');$db->commit();header('Location: '.($mode==='login'?'/admin':'/conta'),true,303);exit;
 }
 session_write_close();
}
