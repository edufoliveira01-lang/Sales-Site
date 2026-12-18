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
 // V30.8: entrada em dois passos (senha, depois código) e ativação com QR code.
 header('Cache-Control: no-store');
 $has=function_exists('has308')&&has308();
 $title=['login'=>'Entrar no painel','code'=>'Digite o código','invite'=>'Ativar acesso','new'=>isset($_SESSION['enroll']['generation'])?'Configure o novo acesso':'Configure o seu acesso'][$mode];
 $step=['login'=>'Passo 1 de 2','code'=>'Passo 2 de 2','invite'=>'Primeiro acesso','new'=>'Verificação em duas etapas'][$mode];
 $err=$error!==''?'<p class="err" role="alert">'.esc($error).'</p>':'';
 $action=in_array($mode,['login','code'],true)?'/login':'/ativar';
 $body='';$after='';
 if($mode==='login'){
  $body='<label>E-mail<input name="email" type="email" required autocomplete="username" autofocus></label>'
  .'<label>Senha<span class="pw"><input required type="password" name="password" autocomplete="current-password"><button type="button" class="show" aria-label="Mostrar a senha">Mostrar</button></span></label>'
  .($has?'<label class="keep"><input type="checkbox" name="keep" value="1"><span><b>Manter conectado neste aparelho por 30 dias</b><small>Use só no seu celular ou computador pessoal. Sem marcar, o acesso dura até 12 horas.</small></span></label>':'')
  .'<input type="hidden" name="step" value="pass"><button class="go">Continuar</button>';
  $after='<nav><a href="/recuperar">Esqueci a senha ou perdi o celular</a><a href="/ativar">Primeiro acesso ou convite</a></nav>';
 }elseif($mode==='code'){
  $mail=(string)($_SESSION['pending']['mail']??'');
  $body='<p class="lead">Abra o aplicativo autenticador no seu celular e digite os 6 números que aparecem em <b>Sales &amp; Associados</b>'.($mail!==''?' ('.esc($mail).')':'').'.</p>'
  .'<label>Código de 6 números<input class="otp" name="otp" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code" required autofocus></label>'
  .'<input type="hidden" name="step" value="code"><button class="go">Entrar</button>';
  $after='<nav><a href="/login?recomecar=1">← Voltar e trocar de conta</a><a href="/recuperar">Perdi o celular</a></nav>';
 }elseif($mode==='invite'){
  $body='<p class="lead">Use o e-mail e a chave de convite que você recebeu do administrador.</p><label>E-mail<input name="email" type="email" required autocomplete="username" autofocus></label><label>Chave de convite<input type="password" required name="token" autocomplete="off"></label><input type="hidden" name="mode" value="invite"><button class="go">Continuar</button>';
  $after='<nav><a href="/login">← Voltar ao login</a></nav>';
 }else{
  $sec=(string)($_SESSION['enroll']['secret']??'');$mail=(string)($_SESSION['enroll']['email']??'');
  $uri='otpauth://totp/'.rawurlencode('Sales & Associados:'.$mail).'?secret='.$sec.'&issuer='.rawurlencode('Sales & Associados').'&digits=6&period=30';
  $body='<ol class="how"><li><b>Instale um aplicativo autenticador</b><span>Google Authenticator, Microsoft Authenticator ou outro de sua preferência.</span></li>'
  .'<li><b>No aplicativo, toque em “+” e leia o QR code</b><div class="qr" data-uri="'.esc($uri).'" role="img" aria-label="QR code para o aplicativo autenticador"></div><span>Não consegue ler? Escolha “inserir chave” e digite:</span><code class="key">'.esc(implode(' ',str_split($sec,4))).'</code><button type="button" class="copy" data-key="'.esc($sec).'">Copiar a chave</button></li>'
  .'<li><b>Crie a sua senha e confirme com o código do aplicativo</b>'
  .'<label>Nova senha (mínimo de 12 caracteres)<span class="pw"><input required type="password" name="password" minlength="12" maxlength="72" autocomplete="new-password"><button type="button" class="show" aria-label="Mostrar a senha">Mostrar</button></span></label>'
  .'<label>Código de 6 números<input class="otp" name="otp" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code" required></label></li></ol>'
  .'<input type="hidden" name="mode" value="new"><button class="go">Concluir</button>';
  $after='<nav><a href="/login">Cancelar</a></nav>';
 }
 sendHtml('<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>'.esc($title).' | Sales &amp; Associados</title><style>'
 .'*{box-sizing:border-box}body{margin:0;min-height:100dvh;display:grid;place-items:center;background:linear-gradient(110deg,#061630f2 30%,#0b2557d9),url(/media/justica.webp) center/cover;color:#0b2349;font:16px/1.55 Arial,sans-serif;padding:20px}'
 .'.card{width:min(100%,'.($mode==='new'?'520':'430').'px);background:#fff;border-radius:22px;padding:clamp(22px,5vw,36px);box-shadow:0 30px 80px #0006}'
 .'.brand{display:flex;align-items:center;gap:10px;font:700 .78rem/1 Arial;letter-spacing:.2em;color:#9a7236;margin:0 0 18px}.brand i{width:28px;height:2px;background:#d7ad6c}'
 .'.step{display:inline-block;font:700 .75rem Arial;letter-spacing:.08em;text-transform:uppercase;color:#4c6286;background:#eef3fb;border-radius:999px;padding:5px 10px}'
 .'h1{font:normal clamp(1.7rem,6vw,2.1rem)/1.15 Georgia,serif;margin:10px 0 16px;color:#061630}.lead{margin:0 0 16px;color:#41557a}'
 .'label{display:grid;gap:6px;font-weight:700;margin:0 0 16px}input[type=email],input[type=password],input[type=text],.otp{width:100%;min-height:52px;border:2px solid #c3cfe3;border-radius:12px;padding:10px 14px;font:17px Arial;background:#f8faff;color:#061630}'
 .'input:focus{outline:3px solid #d7ad6c;outline-offset:1px;border-color:#d7ad6c}.otp{font:700 28px/1 ui-monospace,Menlo,monospace;letter-spacing:.35em;text-align:center}'
 .'.pw{position:relative;display:block}.pw input{padding-right:92px}.show{position:absolute;right:6px;top:50%;transform:translateY(-50%);border:0;background:#eef3fb;color:#17335f;border-radius:9px;padding:8px 10px;font:700 13px Arial;cursor:pointer}'
 .'.keep{display:flex;gap:12px;align-items:flex-start;font-weight:400;background:#f8faff;border:1px solid #dbe3f1;border-radius:12px;padding:12px 14px;cursor:pointer}.keep input{width:22px;height:22px;margin:2px 0 0;accent-color:#0b2a5c;flex:none}.keep b{display:block;font-size:.95rem}.keep small{display:block;color:#526381;line-height:1.4;margin-top:2px}'
 .'.go{width:100%;min-height:54px;border:0;border-radius:999px;background:#e8c38b;color:#061630;font:700 17px Arial;cursor:pointer;margin-top:4px}.go:hover{background:#ddb276}'
 .'.err{background:#fdeced;border-left:4px solid #b5121b;color:#7a0d14;border-radius:10px;padding:10px 12px;margin:0 0 16px}'
 .'nav{display:grid;gap:10px;margin-top:20px;text-align:center}nav a{color:#17335f;font-weight:700;font-size:.95rem}'
 .'.how{list-style:none;counter-reset:s;margin:0 0 8px;padding:0;display:grid;gap:18px}.how>li{counter-increment:s;display:grid;gap:8px;padding-left:44px;position:relative}.how>li:before{content:counter(s);position:absolute;left:0;top:0;width:30px;height:30px;border-radius:50%;background:#061630;color:#f3d29b;display:grid;place-items:center;font-weight:700}'
 .'.how span{color:#41557a;font-size:.95rem}.how label{margin:6px 0 0}.qr{width:200px;height:200px;background:#fff;border:1px solid #dbe3f1;border-radius:14px;padding:10px}.qr svg{width:100%;height:100%;display:block}.qr:empty{display:none}'
 .'.key{display:block;font:700 1.05rem/1.5 ui-monospace,Menlo,monospace;letter-spacing:.06em;background:#f3f6fc;border-radius:10px;padding:10px 12px;word-break:break-word;color:#061630}'
 .'.copy{justify-self:start;border:2px solid #17335f;background:#fff;color:#17335f;border-radius:999px;padding:8px 14px;font:700 14px Arial;cursor:pointer}'
 .'</style></head><body><main class="card"><p class="brand"><i></i>SALES &amp; ASSOCIADOS</p><span class="step">'.$step.'</span><h1>'.esc($title).'</h1>'.$err
 .'<form method="post" action="'.$action.'">'.$body.'</form>'.$after.'</main>'
 .($mode==='new'?'<script src="/vendor/qrcode/qrcode.js"></script>':'')
 .'<script>(function(){'
 .'document.querySelectorAll(".show").forEach(function(b){b.addEventListener("click",function(){var i=b.parentNode.querySelector("input");var t=i.type==="password";i.type=t?"text":"password";b.textContent=t?"Ocultar":"Mostrar";b.setAttribute("aria-label",t?"Ocultar a senha":"Mostrar a senha")})});'
 .'var o=document.querySelector(".otp");if(o){o.addEventListener("input",function(){o.value=o.value.replace(/\\D/g,"").slice(0,6);if(o.value.length===6&&o.form.querySelector("[name=step][value=code]"))o.form.requestSubmit()})}'
 .'var c=document.querySelector(".copy");if(c)c.addEventListener("click",function(){navigator.clipboard&&navigator.clipboard.writeText(c.dataset.key).then(function(){c.textContent="Chave copiada"})});'
 .'var q=document.querySelector(".qr");if(q&&window.qrcode){var g=qrcode(0,"M");g.addData(q.dataset.uri);g.make();var n=g.getModuleCount(),d="";for(var r=0;r<n;r++)for(var k=0;k<n;k++)if(g.isDark(r,k))d+="M"+k+" "+r+"h1v1h-1z";q.innerHTML="<svg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 "+n+" "+n+"\' shape-rendering=\'crispEdges\'><path fill=\'#061630\' d=\'"+d+"\'/></svg>"}'
 .'})();</script></body></html>');
}
function sessionLimits30($keep){return $keep?[7*86400,30*86400]:[7200,43200];}
$user=false;$role='';$owner=false;
session_name('sales22');
if(isset($_COOKIE['sales22'])||in_array($path,['/login','/ativar','/signout','/recuperar','/conta'])){
 // V30.8: sessões numa pasta privada do site, para a limpeza automática do servidor não derrubar o acesso.
 $sdir=BASE.'sessoes';
 if(!is_dir($sdir))@mkdir($sdir,0700);
 if(is_dir($sdir)&&is_writable($sdir))session_save_path($sdir);
 ini_set('session.gc_maxlifetime',(string)(31*86400));ini_set('session.gc_probability','1');ini_set('session.gc_divisor','500');
 ini_set('session.use_strict_mode','1');
 session_set_cookie_params(['path'=>'/','secure'=>true,'httponly'=>true,'samesite'=>'Lax']);
 session_start();
 if($path==='/signout'){
 if(!$post){header('Location: /admin',true,303);exit;}
 if(isset($_SESSION['ref']))dbq('DELETE FROM sa_sessions WHERE id=?',$_SESSION['ref']);
 $_SESSION=[];session_destroy();setcookie('sales22','',['expires'=>1,'path'=>'/','secure'=>true,'httponly'=>true]);header('Location: /login');exit;
 }
 if(isset($_SESSION['uid'],$_SESSION['ref'])){
 $s=one('SELECT u.code,u.email,u.role,s.started,s.seen'.(has308()?',s.keep':',0 AS keep').' FROM sa_users u JOIN sa_sessions s ON s.account=u.code WHERE u.code=? AND s.id=? AND u.pass IS NOT NULL',$_SESSION['uid'],$_SESSION['ref']);
 if($s){[$idle,$max]=sessionLimits30((int)$s['keep']===1);if($s['seen']<=time()-$idle||$s['started']<=time()-$max){dbq('DELETE FROM sa_sessions WHERE id=?',$_SESSION['ref']);$s=false;}}
 if($s){
  $user=['code'=>$s['code'],'email'=>$s['email'],'role'=>$s['role']];$role=$user['role'];$owner=in_array($role,['owner','reserve'],true);
  if($s['seen']<time()-60)dbq('UPDATE sa_sessions SET seen=? WHERE id=?',time(),$_SESSION['ref']);
 }else $_SESSION=[];
 }
 if($path==='/recuperar')recover22();
 if($path==='/conta'){header('Location: '.($user?'/admin#conta':'/login'),true,303);exit;}
 if($path==='/login'&&!$post){
 if($user){header('Location: /admin',true,303);exit;}
 if(isset($_GET['recomecar']))unset($_SESSION['pending']);
 $p=$_SESSION['pending']??null;
 loginView($p&&$p['exp']>time()?'code':'login');
 }
 if($path==='/login'){
 limitHits('login'.$_SERVER['REMOTE_ADDR'],30,900);
 if(($_POST['step']??'')==='code'){
  $p=$_SESSION['pending']??null;
  if(!$p||$p['exp']<=time()){unset($_SESSION['pending']);loginView('login','O tempo para digitar o código acabou. Entre de novo.');}
  limitHits('otp'.$p['code'],12,900);
  $r=one('SELECT * FROM sa_users WHERE code=? AND pass IS NOT NULL',$p['code']);
  if(!$r){unset($_SESSION['pending']);loginView('login','Confira os dados de acesso.');}
  $valid=otp22($r,$_POST['otp']??'');
  if(!$valid){
   $_SESSION['pending']['tries']=($p['tries']??0)+1;
   if($_SESSION['pending']['tries']>=5){unset($_SESSION['pending']);loginView('login','Muitas tentativas com código errado. Entre de novo.');}
   loginView('code','Código incorreto. Confira o aplicativo (a hora do celular deve estar automática) e tente de novo.');
  }
  $db->beginTransaction();
  if(!dbq('UPDATE sa_users SET last_step=? WHERE code=? AND last_step<? AND generation=?',$valid,$r['code'],$valid,$p['gen'])->rowCount()){$db->rollBack();loginView('code','Este código já foi usado. Aguarde o próximo no aplicativo.');}
  session22($r['code'],!empty($p['keep']));
  $user=$r;eventLog('Acesso ao painel');$db->commit();header('Location: /admin',true,303);exit;
 }
 $email=strtolower(trim((string)($_POST['email']??'')));$pass=(string)($_POST['password']??'');
 if($email){limitHits('identity'.$email.'|'.$_SERVER['REMOTE_ADDR'],15,900);limitHits('identity-all'.$email,120,900);}
 $r=$email!==''?one('SELECT * FROM sa_users WHERE email=?',$email):false;
 if(!$r||!$r['pass']){password_verify($pass,'$2y$10$mclss7qJJZcXx.cHfOQP2Opj4r54bUb9Z0dzxFqWpXo7Q3kOWnU2G');loginView('login','E-mail ou senha não conferem.');}
 if(!password_verify($pass,$r['pass']))loginView('login','E-mail ou senha não conferem.');
 session_regenerate_id(true);
 [$a,$b]=array_pad(explode('@',$r['email'],2),2,'');
 $_SESSION=['pending'=>['code'=>$r['code'],'gen'=>(int)$r['generation'],'exp'=>time()+300,'keep'=>has308()&&!empty($_POST['keep']),'tries'=>0,'mail'=>mb_substr($a,0,2).'•••@'.$b]];
 loginView('code');
 }
 if($path==='/ativar'){
 if(!$post)loginView('invite');
 limitHits('login'.$_SERVER['REMOTE_ADDR'],20,900);
 $email=strtolower(trim($_POST['email']??''));
 $pass=$_POST['password']??'';
 if($email){limitHits('identity'.$email.'|'.$_SERVER['REMOTE_ADDR'],15,900);limitHits('identity-all'.$email,120,900);}
 if(($_POST['mode']??'')==='new'){
 $r=$_SESSION['enroll']??[];check(($r['exp']??0)>time(),'Ativação expirada. Recomece.',403);
 if(strlen($pass)<12||strlen($pass)>72)loginView('new','Use de 12 a 72 caracteres na senha.');
 }else{
 $r=one('SELECT * FROM sa_users WHERE email=?',$email);
 $token=$_POST['token']??'';
 $initial=!$r&&$email===strtolower($cfg['admin'])&&filter_var($email,FILTER_VALIDATE_EMAIL)&&strlen($cfg['setup'])>=40&&hash_equals($cfg['setup'],$token)&&!one("SELECT code FROM sa_users WHERE role='owner'");
 if(!$initial&&(!$r||!$r['invite']||$r['expires']<time()||!hash_equals($r['invite'],hash('sha256',$token))))loginView('invite','Confira o e-mail e a chave de convite.');
 $secret='';for($i=0;$i<32;$i++)$secret.='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'[random_int(0,31)];
 $_SESSION['enroll']=['email'=>$email,'code'=>$initial?uid():$r['code'],'secret'=>$secret,'exp'=>time()+900,'initial'=>$initial,'invite'=>hash('sha256',$token)];
 loginView('new');
 }
 $step=intdiv(time(),30);$valid=0;
 foreach([$step-1,$step,$step+1] as $n)if(hash_equals(totp(secretOpen($r['secret']),$n),(string)($_POST['otp']??'')))$valid=$n;
 if(!$valid)loginView('new','Código incorreto. Confira se leu o QR code certo e se a hora do celular está automática.');
 $db->beginTransaction();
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
 session22($r['code'],false);
 $user=$r;eventLog('Acesso ao painel');$db->commit();header('Location: /admin#conta',true,303);exit;
 }
 session_write_close();
}
