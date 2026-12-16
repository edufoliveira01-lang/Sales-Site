# Como instalar o Sales V28 na HostGator

**Primeira instalação em um subdomínio de teste.** Use o pacote Instalador-Sales-V28.zip. Não use na pasta do site atual nem em uma instalação anterior. O instalador cria o site com o conteúdo inicial. Alterações da prévia privada ficam no navegador.

## 1. Prepare o cPanel

1. Em Domínios, crie um subdomínio como `teste.saleseassociados.com.br` com uma pasta vazia e exclusiva. Desmarque o compartilhamento da raiz do domínio principal. Anote a pasta indicada. Confira o HTTPS e restrinja o acesso pela privacidade de diretório do cPanel. O endereço ficará fora do índice de busca por padrão, mas isso sozinho não restringe visitas.
2. Selecione PHP 8.2 ou superior, com PDO MySQL, mbstring, OpenSSL, sessões, zlib e leitura de imagens. O assistente espera a estrutura /home/CONTA ou /homeN/CONTA, MySQL local e Apache com reescrita. Caso a conta use outra estrutura, consulte o guia manual do pacote de código.
3. No [assistente de banco do cPanel](https://suporte.hostgator.com.br/hc/pt-br/articles/30813397059987-Como-criar-um-banco-de-dados-no-cPanel), crie um banco vazio e um usuário exclusivo. Vincule o usuário com todos os privilégios somente nesse banco. Guarde os dois nomes completos, com prefixo, e a senha.

## 2. Envie só um arquivo

Extraia o ZIP no computador. No Gerenciador de Arquivos, abra a pasta exata do subdomínio e carregue apenas **instalar.php** sem editar. Não envie CHAVE.txt, este guia, o ZIP ou o repositório.

Abra `https://teste.saleseassociados.com.br/instalar.php`, ajustando o endereço. Se aparecer código PHP ou download em vez do assistente, remova o arquivo e confira o PHP do domínio. Nunca digite senhas em HTTP.

## 3. Conclua pelo navegador

1. Cole a sequência de CHAVE.txt. O assistente verifica o ambiente e mostra o diretório privado. Confira que ele fica fora de todos os sites.
2. Informe o banco, o usuário e a senha do banco. Cadastre o e-mail e uma senha diferente para o painel.
3. No aplicativo autenticador, adicione uma chave manual por tempo, informe a sequência mostrada na tela e digite o código atual. A sessão de configuração dura 20 minutos.
4. Clique em **Instalar site de teste**. Aguarde a conclusão. Anote o nome da pasta privada e confirme que instalar.php foi removido. Se necessário, apague esse arquivo no cPanel.
5. Entre em /login com o próximo código de seis dígitos. Em Minha conta, gere e guarde códigos de recuperação. Confira /admin, /noticias e uma matéria. Envie somente um pedido fictício. Verifique se chega à caixa do painel. O envio de alertas por e-mail ainda requer configuração.

## Se algo parar

- Banco ocupado ou acesso negado antes da instalação — confira o prefixo e os privilégios. Escolha um banco novo. Não apague tabelas existentes.
- Pasta ocupada — confira os arquivos ocultos. Regras de outro site bloqueiam a instalação. Não remova a proteção de diretório. Prefira outra raiz vazia.
- Falha após começar a gravar — o assistente remove os arquivos que ele mesmo criou (pasta privada, mídia, index.php) e restaura o .htaccess original, mas não altera o banco. Se a falha ocorreu depois da criação de tabelas, use um banco novo. Se a falha ocorreu antes, repita na mesma pasta. Guarde a referência interna exibida.
- Erros 404 nas rotas ou 500 — confira o .htaccess, as permissões de Options e a reescrita com o suporte. A versão anterior de um .htaccess permitido fica em htaccess.original na pasta privada.
- Guarde também, fora do servidor, a secret_key do config.php: sem ela os autenticadores não abrem. Nunca compartilhe CHAVE.txt, config.php, senha do banco, chave do autenticador ou códigos de recuperação. O par chave e instalador pode ser reutilizado em outra pasta vazia. Gere um pacote novo para outro ambiente.

A publicação definitiva é uma operação separada. Leia RELATORIO-V28.md e a seção 4 de LEIA-ME.md no pacote de código antes da troca.
