# Sales & Associados · V28.1

Projeto PHP e MySQL para hospedagem compartilhada. Comece por RELATORIO-V28.md e CLAUDE.md. Consulte INSTALACAO.md para instalar em homologação. LEIA-ME.md contém o histórico técnico até V27, a instalação manual alternativa, a manutenção e o roteiro de publicação. Não combine a instalação manual com o assistente.

## Continuar com Claude Code

Extraia o pacote de código em uma pasta exclusiva. Abra o terminal nessa pasta e execute `claude`. O GitHub é opcional. Para compartilhar o histórico entre máquinas, use um repositório privado separado de outros projetos. Se Git e GitHub CLI estiverem disponíveis, confira a conta, a lista de arquivos e o conteúdo antes de publicar.

```sh
git init -b main
git add .
git status --short
git diff --cached --stat
git commit -m "Base V28 do site Sales e instalador de homologação"
gh auth status
gh repo create sales-site --private --source=. --remote=origin --push
```

Se necessário use `gh auth login` antes do último comando. Em outra máquina, clone o repositório privado. Use uma branch por alteração e preserve a versão de referência. Não configure implantação automática em produção.

## Atualizar uma V28 já instalada para a V28.1

Faça backup do banco e dos arquivos. Substitua em sales-private: accounts.php, auth.php, core.php, maintenance.php, admin.html, schema.sql e config.example.php. Substitua public_html/.htaccess preservando regras próprias (a V28 original não tinha esse arquivo no repositório). Execute atualizar-V28.1.sql uma vez (é idempotente). Em config.php acrescente `'secret_key'` com 32+ caracteres aleatórios, guarde uma cópia fora da hospedagem e rode `php maintenance.php seal`. Reversão: `php maintenance.php unseal`, depois o procedimento descrito no cabeçalho do SQL. Perder a secret_key impede o login com autenticador.

## Atualizar a homologação automaticamente

Veja DEPLOY-HOMOLOGACAO.md: envio por FTPS a partir da branch `homologacao`, com aprovação sua no GitHub, só para o subdomínio de teste.

## Recriar o instalador

No computador de desenvolvimento rode `python installer/build.py` com Python 3.10+ (no Windows também pode usar `py installer/build.py`). O resultado fica em dist/Instalador-Sales-V28.zip. Cada compilação gera um novo par de instalador e chave. Não misture versões. Python não é necessário no servidor. O gerador usa uma lista explícita dos arquivos permitidos, revise-a ao adicionar arquivos. O conteúdo do assistente está em installer/assistente.php.in. O arquivo PHP gerado contém um bloco binário depois de __halt_compiler() e deve ser enviado sem edição.

## Referências

- [GitHub — importar código local](https://docs.github.com/en/migrations/importing-source-code/using-the-command-line-to-import-source-code/adding-locally-hosted-code-to-github)
- [Claude Code — contexto do projeto](https://code.claude.com/docs/en/how-claude-code-works)
- [HostGator — banco MySQL](https://suporte.hostgator.com.br/hc/pt-br/articles/30813397059987-Como-criar-um-banco-de-dados-no-cPanel)

Após gerar o ZIP, execute `python installer/verificar.py` para comparar a chave e os arquivos do pacote com o código local. O teste não acessa banco ou servidor.
