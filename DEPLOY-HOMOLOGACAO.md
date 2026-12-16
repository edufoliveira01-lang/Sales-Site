# Atualização automática da homologação (GitHub → HostGator por FTPS)

Vale **somente para o subdomínio de teste**. O domínio oficial nunca recebe envio automático: a troca de produção continua manual, com autorização do titular (CLAUDE.md).

## Como funciona

1. Você (ou o Claude, com seu aval) envia uma alteração para a branch `homologacao`.
2. O GitHub roda as verificações: sintaxe de todos os PHP e integridade do pacote do instalador.
3. O envio fica **aguardando a sua aprovação** no GitHub (ambiente `homologacao`, com revisor obrigatório).
4. Aprovado, o script `deploy/enviar-ftp.sh` envia `sales-private/` por FTPS para a pasta privada do teste.
5. Você abre o site de teste e confere.

O script (testado localmente contra um servidor FTP de teste): confere que o destino é mesmo a pasta privada (precisa ter `config.php`, `app.php`, `core.php`; recusa se houver `index.php` ou `public_html`), liga uma página de manutenção que **expira sozinha em 10 minutos**, envia, compara tudo com o pacote, grava `VERSAO.txt` (commit e hora) e desliga a manutenção. Não apaga nada no servidor e **nunca envia** `config.php`, `.htaccess`, `*.sales` nem os dois arquivos de manutenção.

## O que NÃO é enviado (passo manual)

| Item | Por quê | O que fazer |
|---|---|---|
| `public_html/` (`index.php`, `.htaccess`, `media/`) | O `index.php` guarda o caminho privado da instalação | Gerenciador de Arquivos, preservando BASE e `.htaccess` |
| `schema.sql`, `atualizar-V*.sql` | Mudanças de banco exigem backup e conferência | `dbbackup`, depois phpMyAdmin. O resumo do GitHub avisa quando houver |
| `config.php` | Segredos e opções do servidor | Edição manual, nunca no GitHub |

## Configuração única

**No cPanel**
1. **Contas de FTP** > criar conta (ex.: `deploy`), senha longa **só com letras e números** (sem aspas nem barra invertida), e em **Diretório** informar **somente** a pasta privada (ex.: `sales-eada39e91f24`). Não use a raiz da conta nem a pasta pública.
2. Anotar o servidor FTP (em **Configurar cliente FTP**; costuma ser o nome do servidor, não o domínio) e confirmar que **FTP com TLS explícito (porta 21)** está disponível.

**No GitHub** (repositório > Settings)
1. **Environments > New environment** `homologacao`. Marque **Required reviewers** e inclua você. Em **Environment secrets** crie `FTP_HOST`, `FTP_USER`, `FTP_PASSWORD`. Digite você mesmo; não envie a senha por chat.
2. Se o certificado do servidor FTP não coincidir com o nome do host (comum em hospedagem compartilhada), tente primeiro usar como `FTP_HOST` o nome que o certificado cobre. Só em último caso crie a variável `FTP_VERIFY_CERT` com o valor `no`, ciente de que isso enfraquece a proteção.
3. Mesclar este workflow na `main` e criar a branch `homologacao` a partir dela.

**Primeiro envio:** Actions > "Homologação (FTP)" > Run workflow na branch `homologacao`, e aprovar quando o GitHub pedir. Confira `VERSAO.txt` na pasta privada.

## Voltar a uma versão anterior

Actions > Homologação (FTP) > **Run workflow** > campo **ref** com o commit ou a tag anterior > aprovar. O mesmo caminho serve para qualquer correção de emergência. Migrações de banco **não** voltam sozinhas: use a reversão documentada na migração.

## Segurança e limites

- A senha FTP fica só no ambiente `homologacao` do GitHub, com aprovação obrigatória. Qualquer pessoa com permissão de escrita no repositório pode propor envio, mas só os revisores aprovam. Revise quem tem acesso.
- A conta FTP alcança apenas a pasta privada de teste. Ao publicar o domínio oficial, **apague** a conta e os segredos ou crie outros, separados.
- O envio não é atômico. A página de manutenção cobre o intervalo, mas se o envio falhar no meio o site pode ficar misto: reenvie o commit anterior.
- O `lftp` roda no GitHub; não há ação de terceiros no fluxo. As ações `actions/checkout` usam a versão principal (v4).
- Custo: o GitHub Actions tem cota gratuita mensal, e um envio leva cerca de 1 minuto. Confirme os limites atuais da sua conta em Settings > Billing.
- Não testado ainda: FTPS real na HostGator, a aprovação no GitHub e o primeiro envio de verdade. O primeiro envio é o teste.
