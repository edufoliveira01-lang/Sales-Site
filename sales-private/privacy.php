<?php
function privacyNotice22(){
 global $cfg;
 $days=(int)($cfg['retention_days']??0);
 $contact=$cfg['privacy_email']??'';
 $channel=filter_var($contact,FILTER_VALIDATE_EMAIL)?' Para solicitar acesso, correção ou exclusão dos seus dados, escreva para <a href="mailto:'.esc($contact).'">'.esc($contact).'</a>.':' Para exercer seus direitos, use o telefone do escritório abaixo.';
 $retention=$days>0?'O prazo configurado para os pedidos concluídos é de '.$days.' dias após a conclusão. A exclusão depende da execução da rotina de manutenção.':'O escritório ainda precisa definir o prazo de retenção dos pedidos concluídos. A exclusão automática está desativada.';
 return '<h2>Acesso e conservação</h2><p>A administração, o atendimento e os advogados autorizados acessam as solicitações. O perfil de edição não acessa esses pedidos. '.$retention.esc('').$channel.'</p><h2>Cookies e preferências</h2><p>O painel usa um cookie de sessão para autenticação. Guardamos sua escolha de estatísticas por 180 dias. Se você permitir, o site oficial contabiliza por dia e página as visitas, os cliques em WhatsApp, telefone, mapa e triagem e os pedidos enviados. Esses totais não incluem nomes ou telefones. Com autorização, um cookie de 30 minutos registra o último código de campanha cadastrado. Se enviar um pedido nesse período, o código fica associado ao pedido durante sua retenção. Recusar interrompe novas associações. A equipe pode registrar o canal, responsável, notas de atendimento e o horário de retorno no pedido. Recusar não altera o atendimento. A mudança vale para as próximas visitas.</p><p>Para limitar envios repetidos, o servidor usa identificadores derivados do endereço de rede e, conforme a ação, do telefone ou e-mail, com validade limitada. Não inclua dados de saúde, senhas ou documentos.</p><button class="btn" id="adjust22" type="button">Alterar preferências</button>';
}
function choice22(){
 $decided=in_array($_COOKIE['sales_choice24']??'',['yes','no'],true);
 return '<aside aria-labelledby="title22" id="choice22"'.($decided?' hidden':'').'><div><strong id="title22">Estatísticas opcionais</strong><p>Podemos medir visitas e cliques e associar pedidos à campanha de origem por até 30 minutos? Você pode mudar sua escolha em <a href="/privacidade">Privacidade</a>.</p></div><div><button type="button" value="no">Recusar</button><button type="button" value="yes">Permitir</button></div><span role="status"></span></aside>'.script21('preferences');
}
