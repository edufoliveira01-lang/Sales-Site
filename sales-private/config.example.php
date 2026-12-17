<?php
return [
 'origin'=>'https://teste.seudominio.com.br',
 'live'=>false,
 'redirects'=>[],
 'campaigns'=>[],
 // Em homologação, liga estatísticas e campanhas sem liberar a indexação (também pode ser ligado em Atendimento).
 'measure'=>false,
 'import'=>false,
 'dsn'=>'mysql:host=localhost;dbname=CONTA_sales;charset=utf8mb4',
 'user'=>'CONTA_usuario',
 'password'=>'',
 'admin'=>'',
 // Defina uma chave aleatória única com pelo menos 40 caracteres. Esvazie após ativar.
 'setup'=>'',
 // Chave aleatória (32+ caracteres) que cifra os segredos do autenticador no banco. Não perca: sem ela ninguém entra. Guarde cópia fora da hospedagem.
 'secret_key'=>'',
 // Mostra o selo "Ambiente de teste" no painel quando o site não está no domínio oficial. Use false só para esconder o selo (não muda a indexação nem a medição).
 'staging_badge'=>true,
 'notify'=>'',
 // Remetente dos alertas: use um endereço do próprio domínio (caixa existente no cPanel/Titan), ex.: alertas@seudominio.com.br. Melhora a entrega; exige SPF e DKIM corretos.
 'mail_from'=>'',
 'privacy_email'=>'',
 'retention_days'=>0,
 'purge_enabled'=>false,
 'public_dir'=>'',
 'backup_dir'=>'',
 'backup_key_file'=>'',
 'keep_backups'=>14,
 'restore_test_db'=>''
];
