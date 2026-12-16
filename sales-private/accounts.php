<?php
function device22(){
 $agent=$_SERVER['HTTP_USER_AGENT']??'';
 $os='Outro sistema';$browser='Navegador';
 foreach(['Android','iPhone','iPad','Windows','Macintosh','Linux'] as $s)if(str_contains($agent,$s)){$os=$s;break;}
 foreach(['Edg/'=>'Edge','Firefox/'=>'Firefox','CriOS/'=>'Chrome','Chrome/'=>'Chrome','Safari/'=>'Safari'] as $k=>$s)if(str_contains($agent,$k)){$browser=$s;break;}
 return $browser.' · '.$os;
}
function session22($code){
 global $db;
 if(isset($_SESSION['ref']))dbq('DELETE FROM sa_sessions WHERE id=?',$_SESSION['ref']);
 session_regenerate_id(true);
 $ref=uid();
 dbq('INSERT INTO sa_sessions VALUES(?,?,?,?,?)',$ref,$code,device22(),time(),time());
 dbq('UPDATE sa_users SET last_login=? WHERE code=?',stamp(),$code);
 $_SESSION=['uid'=>$code,'start'=>time(),'until'=>time()+1800,'ref'=>$ref];
}
function otp22($r,$provided){
 if(!is_string($provided)||!preg_match('/^\d{6}$/D',$provided))return 0;
 $step=intdiv(time(),30);
 foreach([$step-1,$step,$step+1] as $n)if($n>($r['last_step']??0)&&hash_equals(totp(secretOpen($r['secret']),$n),$provided))return $n;
 return 0;
}
function accountView22($title,$content){
 sendHtml('<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'.esc($title).' | Sales &amp; Associados</title><style>*{box-sizing:border-box}body{margin:auto;background:#eff3fa;color:#0b2349;font:16px/1.55 system-ui}header{background:linear-gradient(110deg,#05132f,#173972);color:white;padding:36px max(5vw,(100vw - 760px)/2)}header small{letter-spacing:.12em;color:#efca93}main{width:min(90%,760px);margin:24px auto 60px}h1,h2{font:normal clamp(29px,5vw,42px)/1.15 Georgia;margin:12px 0}h2{font-size:26px}section{padding:clamp(16px,4vw,30px);border:1px solid #d9e3ef;background:white;border-radius:18px;margin:18px 0}label,code{display:block;font-weight:600}input,button,select{display:block;width:100%;padding:12px;font:inherit;border:1px solid #c9d5e6;border-radius:10px;margin:6px 0 16px}button{background:#11336b;color:white;font-weight:600;cursor:pointer;margin-bottom:0}a{color:#17447b;font-weight:600}article{padding:14px 0;border-top:1px solid #dee6f3}code{padding:10px;background:#eff3fa;overflow-wrap:anywhere;margin:8px 0}p,small{overflow-wrap:anywhere}.current{color:#275c48}</style></head><body><header><small>SALES &amp; ASSOCIADOS</small><h1>'.esc($title).'</h1></header><main>'.$content.'</main></body></html>');
}
function recover22(){
 global $post,$db,$user;
 $error='';
 if($post){
 limitHits('recover'.$_SERVER['REMOTE_ADDR'],10,900);
 $email=strtolower(trim($_POST['email']??''));
 limitHits('recover-account'.$email,8,900);
 $digest=hash('sha256',strtolower(str_replace([' ','-'],'',trim($_POST['backup']??''))));
 $db->beginTransaction();
 $r=one('SELECT * FROM sa_users WHERE email=? AND pass IS NOT NULL FOR UPDATE',$email);
 $key=$r&&one('SELECT digest FROM sa_recovery WHERE account=? AND digest=? FOR UPDATE',$r['code'],$digest);
 $mode=$_POST['mode']??'';
 $valid=$key&&($mode==='password'?otp22($r,$_POST['factor']??''):($mode==='device'&&password_verify($_POST['factor']??'',$r['pass'])));
 if($valid){
 dbq('DELETE FROM sa_recovery WHERE account=? AND digest=?',$r['code'],$digest);
 $secret='';for($i=0;$i<32;$i++)$secret.='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'[random_int(0,31)];
 session_regenerate_id(true);
 $_SESSION=['enroll'=>['code'=>$r['code'],'email'=>$email,'secret'=>$secret,'exp'=>time()+600,'initial'=>false,'generation'=>$r['generation']]];
 $user=$r;eventLog('Recuperação iniciada');$db->commit();loginView('new');
 }
 $db->rollBack();$error='<p role="alert">Confira os dados, use um código de reserva válido e, se necessário, aguarde o próximo código do aplicativo.</p>';
 }
 accountView22('Recuperar acesso','<a href="/login">Voltar ao login</a><section><h2>Confirme sua identidade</h2><p>Use um dos códigos que guardou em Minha conta. Ao continuar, ele será consumido. Você vai cadastrar uma nova senha e uma nova chave no aplicativo autenticador.</p>'.$error.'<form method="post"><label>E-mail<input type="email" name="email" autocomplete="username" required></label><label>O que você perdeu?<select name="mode"><option value="password">Senha · ainda tenho o autenticador</option><option value="device">Autenticador · ainda sei a senha</option></select></label><label>Código de reserva<input type="password" name="backup" required autocomplete="off"></label><label>Código atual do aplicativo ou, se perdeu o aparelho, senha atual<input type="password" name="factor" required autocomplete="off"></label><button>Continuar</button></form></section><p>Sem os códigos ou sem os dois fatores, procure o responsável pela administração da hospedagem.</p>');
}
function myAccount22(){
 global $user,$post,$db;
 check($user,'Entre novamente no painel.',403);
 $me=$user['code'];$here=$_SESSION['ref'];$msg='';
 if($post){
 $op=$_POST['action']??'';
 if($op==='codes'){
 limitHits('codes'.$me,6,900);
 $db->beginTransaction();
 $r=one('SELECT * FROM sa_users WHERE code=? FOR UPDATE',$me);
 if(!$r||!password_verify($_POST['password']??'',$r['pass'])||!one('SELECT id FROM sa_sessions WHERE id=? AND account=?',$here,$me)){
 $db->rollBack();$msg='<p role="alert">Confira a senha e sua sessão.</p>';
 }else{
 dbq('UPDATE sa_users SET generation=generation+1 WHERE code=?',$me);
 dbq('DELETE FROM sa_recovery WHERE account=?',$me);
 $codes='';
 for($i=0;$i<8;$i++){
 $token=bin2hex(random_bytes(12));dbq('INSERT INTO sa_recovery VALUES(?,?)',$me,hash('sha256',$token));
 $codes.='<code>'.implode('-',str_split($token,6)).'</code>';
 }
 eventLog('Códigos de reserva renovados');$db->commit();
 accountView22('Guarde seus códigos','<section><p>Cada código funciona uma única vez. Guarde-os em local privado, separado da senha e do celular. A lista anterior perdeu a validade. Esta é a única exibição.</p>'.$codes.'</section><a href="/conta">Já guardei os códigos</a>');
 }
 }elseif($op==='end'){
 $id=$_POST['id']??'';
 if($id==='others')dbq('DELETE FROM sa_sessions WHERE account=? AND id<>?',$me,$here);
 else dbq('DELETE FROM sa_sessions WHERE account=? AND id=? AND id<>?',$me,$id,$here);
 eventLog('Sessões encerradas');header('Location: /conta',true,303);exit;
 }
 }
 $count=one('SELECT COUNT(*) AS n FROM sa_recovery WHERE account=?',$me)['n'];
 $list='';
 foreach(dbq('SELECT * FROM sa_sessions WHERE account=? AND seen>? AND started>? ORDER BY seen DESC',$me,time()-1800,time()-28800) as $r){
 $list.='<article><b>'.esc($r['device']).'</b><br>Última atividade em '.date('d/m/Y H:i',$r['seen']).($here===$r['id']?' <strong class="current"> · Este dispositivo</strong>':'<form method="post"><input type="hidden" name="action" value="end"><button name="id" value="'.esc($r['id']).'">Encerrar sessão</button></form>').'</article>';
 }
 accountView22('Minha conta','<a href="/admin">Voltar ao painel</a><section><h2>Códigos de reserva</h2><p>'.esc($user['email']).'</p><p>'.($count?$count.' códigos disponíveis. Uma nova lista invalida a anterior.':'Gere seus códigos para recuperar a senha ou substituir o autenticador se perder o celular.').'</p>'.$msg.'<form method="post"><label>Confirme sua senha<input type="password" name="password" required autocomplete="current-password"></label><button name="action" value="codes">Gerar nova lista de códigos</button></form></section><section><h2>Sessões ativas</h2><p>Horário de Brasília. Navegador e sistema são aproximados.</p>'.$list.'<form method="post"><input type="hidden" name="action" value="end"><button name="id" value="others">Encerrar todas as outras sessões</button></form></section><p><small>Sistema V'.APP_VERSION.'</small></p>');
}
