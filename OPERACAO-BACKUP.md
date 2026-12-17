# Operação: backup, teste de restauração, retenção e acesso de emergência

Roteiro para o titular na HostGator. Nenhum comando abaixo envia dados para fora da hospedagem. Os caminhos de exemplo seguem o ambiente de teste (`/home1/hgsal041/sales-eada39e91f24`); confirme os seus no cPanel.

## 1. Preparar (uma vez)

1. No Gerenciador de Arquivos, crie **duas pastas fora de `public_html`**, separadas entre si: `backups-sales` (cópias) e `chave-sales` (chave). Permissão 700.
2. Crie a chave: um arquivo `chave-sales/chave.txt` com 48 caracteres aleatórios ou mais (um gerador de senhas serve). Permissão 600. **Guarde uma cópia da chave fora da hospedagem** (cofre de senhas): sem ela, as cópias não abrem.
3. No cPanel › Bancos de dados MySQL, crie **um banco vazio só para o teste de restauração** (por exemplo `hgsal041_restore`) e dê todos os privilégios ao mesmo usuário do site.
4. No `config.php` (não é enviado nem sobrescrito pelas atualizações), preencha:
   - `'backup_dir'=>'/home1/hgsal041/backups-sales'`
   - `'backup_key_file'=>'/home1/hgsal041/chave-sales/chave.txt'`
   - `'restore_test_db'=>'hgsal041_restore'`
   - `'keep_backups'=>14` (cópias mantidas; mínimo 2)
5. Rode uma vez à mão (Terminal do cPanel ou cron de teste):
   `/opt/cpanel/ea-php83/root/usr/bin/php /home1/hgsal041/sales-eada39e91f24/maintenance.php dbbackup`
   Deve responder "Backup do banco gravado e verificado". Depois:
   `... maintenance.php dbtest`
   Deve responder "Teste de restauração aprovado". Saúde, no painel, passa a mostrar as duas linhas em verde.

## 2. Agendar (cPanel › Tarefas Cron)

| Tarefa | Quando | Comando |
|---|---|---|
| Backup do banco | todo dia, 03:17 | `/opt/cpanel/ea-php83/root/usr/bin/php /home1/hgsal041/sales-eada39e91f24/maintenance.php dbbackup` |
| Backup do conteúdo | todo dia, 03:37 | `... maintenance.php backup` |
| Manutenção (sessões, limites, retenção) | todo dia, 04:07 | `... maintenance.php cleanup` |
| Teste de restauração | dia 1 de cada mês, 05:07 | `... maintenance.php dbtest` |

O cPanel envia a saída por e-mail; guarde a mensagem de cada erro. Saúde avisa quando o último backup tem mais de 36 horas e quando o último teste de restauração tem mais de 35 dias.

## 3. Cópia fora da hospedagem

As cópias são cifradas (AES-256-GCM). Uma vez por semana, baixe os arquivos mais novos de `backups-sales` (Gerenciador de Arquivos ou SFTP) para um computador do escritório e para um segundo local. A chave **não** vai junto.

## 4. Restaurar de verdade

1. Em manutenção, peça ao suporte ou crie um banco **vazio** (o restore recusa banco com tabelas `sa_`).
2. `... maintenance.php dbrestore /caminho/sales-db-AAAAMMDD-HHMMSS-xxxxxxxx.dbenc nome_do_banco_vazio`
3. Aponte o `dsn` do `config.php` para esse banco e confira o painel. Reversão: devolver o `dsn` anterior.

## 5. Retenção dos pedidos

Em **Atendimento › Retenção dos pedidos** o titular define quantos dias um pedido **concluído** fica guardado (30 a 3650). A página de Privacidade mostra o prazo. A exclusão só ocorre quando o cron `cleanup` roda **e** `'purge_enabled'=>true` está no `config.php`. Antes de ligar: rode `maintenance.php review` para ver quantos pedidos seriam excluídos, faça um backup e ligue. Saúde mostra o prazo e quantos pedidos já passaram dele.

## 6. Acesso de emergência (segundo administrador)

1. Em **Equipe**, convide uma pessoa de confiança com o papel **Administrador de emergência**. O convite chega por e-mail e exige senha e autenticador próprios.
2. Cada administrador abre **Minha conta**, confirma a senha e gera os **8 códigos de reserva** (uso único, mostrados uma só vez). Guarde-os fora do celular e longe da senha.
3. Se perder a senha ou o celular: `/recuperar` com e-mail, um código de reserva e o autenticador (perdi a senha) ou a senha (perdi o autenticador). Cada recuperação consome o código, cria nova chave do autenticador e invalida os demais códigos: gere uma nova lista em seguida.
4. A cada trimestre, revise Equipe e Atividades e encerre contas que não são mais necessárias.

## 7. Como foi testado

`tests/operacao30.sh` (instância de teste, falhas provocadas: chave errada, arquivo truncado ou adulterado, banco de teste igual ao do site ou com tabelas estranhas, restore em banco não vazio, chave na pasta pública, retenção com exclusão real), `tests/operacao30.test.js` (retenção pelo painel e Saúde) e `tests/contas30.test.js` com `tests/preparar-conta-teste.php` (códigos de reserva e as duas recuperações, com conta fictícia). Resultado em `EVIDENCIAS-V28.1.md`.
