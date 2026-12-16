# Evidências da V28.1

16 de dezembro de 2026. Ambiente: Ubuntu 24.04, Apache 2.4.58 com mod_php 8.3, MariaDB 10.11, HTTPS com certificado autoafirmado, hostnames fictícios. **Não é a HostGator.** Nenhuma mensagem real foi enviada, nenhum DNS ou domínio oficial foi tocado e não houve dados de clientes.

| Teste | Resultado |
|---|---|
| `build.py` e `verificar.py` com os dois `.htaccess` | OK, 39 arquivos |
| Instalação nova pelo assistente (banco vazio, TOTP) | OK; 3 instalações independentes |
| HTTP redireciona 301 para HTTPS | OK |
| `/`, `/noticias`, artigo, área, `/buscar`, `/privacidade`, `/robots.txt`, `/sitemap.xml`, `/login` | 200 |
| `/admin` anônimo | 302 para `/login`; `/api/admin*` e `/importar` anônimos 403 |
| `/.htaccess`, `/config.php`, `/index.php/x`, `/instalar.php` após instalar | 403/404; `/media/` sem listagem (403) |
| Cabeçalhos: CSP com nonce, HSTS, Permissions-Policy, noindex em teste, cache 30 dias na mídia estática | OK |
| Formulário: pedido válido, honeypot, telefone inválido, POST sem Origin | 200 / 400 / 400 / 403 |
| Artigo agendado no futuro | 404 e fora do sitemap; passado publicado 200 |
| Perfis editor, atendimento, advogado | Sem backup, equipe, checklist, estatísticas, publicação ou edição do site; editor sem acesso aos pedidos |
| Backup `maintenance.php backup` e restauração por `/importar` em banco novo | OK; segunda importação recusada (409); senha errada recusada |
| Falha parcial (usuário sem CREATE) | Arquivos criados removidos; nova tentativa na mesma pasta instalou |
| Atualização V28 para V28.1 (SQL duas vezes, `seal`, login, `unseal`, `seal`) | OK |
| **Login, painel e Sair em Chromium (Playwright)** | Antes da correção o login por formulário falhava com "Origem inválida": `Referrer-Policy: no-referrer` faz o navegador enviar `Origin: null` em formulários HTML. Corrigido para `same-origin` no site e no instalador. Depois: login, painel, Sair e redirecionamento OK, sem erros de JavaScript |
| Sair por GET não encerra a sessão; POST encerra | OK |
| 17 falhas de login seguidas | 429 pelo limite por IP |

## Backup do banco (comando `dbbackup` / `dbrestore`)
Ambiente local. Backup verificado e restauração em banco novo: 12 de 13 tabelas com CHECKSUM idêntico (a 13ª, `sa_activity`, difere por uma linha que o próprio backup registra depois do snapshot). Imagem binária de 1,2 MB restaurada com MD5 idêntico. Arquivo adulterado, truncado e chave errada: recusados sem criar tabelas. Segunda restauração no mesmo banco: recusada. Não testado na HostGator nem no cron.

## HostGator (relatado pelo responsável, 16/12/2026)
Subdomínio de teste `dev` com pasta própria, PHP 8.3 (ea-php83), banco MySQL novo e usuário dedicado. Instalador concluído na primeira tentativa, pasta privada fora das raízes públicas e instalador removido. Páginas públicas, painel, pedido fictício, perfis, publicação agendada, backup `.sales` e alerta por e-mail funcionaram. O alerta chegou **na caixa de spam**; foi acrescentado `mail_from` e, segundo o responsável, o ajuste funcionou. Observações: não há captura de tela de cada item, os resultados são declarações do responsável, e a entrega por e-mail pode variar com o provedor de destino (SPF/DKIM do domínio não foram alterados nesta etapa).

## V28.2 · Saúde do sistema (local)
Titular acessa a leitura (13 verificações); editor, atendimento e anônimo recebem 403 na leitura e no teste de e-mail. Teste de e-mail: servidor aceita (sendmail simulado `/bin/true`) e recusa (`/bin/false`), o limite de 5 por hora responde 429 e nada vai para a caixa de pedidos. Chromium a 390 e 320 px: 13 linhas, sem rolagem horizontal e sem erro de JavaScript. Não testado: a tela na HostGator e o e-mail real.

## V28.3 · Editor de artigos (local)
`node tests/editor28.test.js`: 47 verificações do núcleo de edição (alternar marcas, estilos, listas, alinhamento, links, limpar). `php tests/render28.test.php`: 19 verificações de renderização e segurança (`javascript:`, `data:`, `http:`, aspas, tags e controle em links bloqueados). Renderização dos 8 conteúdos existentes idêntica à da V28.2 (hash igual). Chromium: atalhos, botões, desfazer/refazer, link, estilo de bloco com cursor correto, prévia, editor visual a 390 px com toque; artigo publicado com todos os recursos exibido sem rolagem horizontal. Não testado: HostGator, Safari e Firefox, leitores de tela.

## V28.4 · Editor formatado e ajustes do painel (local)
Chromium com a instalação local: ícone do perfil permanece após o carregamento; aviso de estatísticas reescrito. Editor formatado: negrito, itálico, sublinhado, riscado, destaque, link, título 2 e 3, listas, aviso, citação, alinhamento, divisor, imagem pelo diálogo, colar como texto simples, desfazer e refazer (histórico próprio), alternância com a marcação, sem erros de JavaScript, sem rolagem horizontal a 390 px e toque no celular. Ida e volta marcação, editor e marcação: idêntica em 6 casos sintéticos e nos 6 artigos do banco de teste. Interpretadores PHP e JavaScript com saída idêntica em 33 verificações (inclui aninhamento). Defeitos encontrados e corrigidos nos testes: lista nativa aninhada em parágrafo e cursor deslocado, inserção de imagem bloqueada pelo diálogo modal, links `tel:` perdidos na ida e volta. Não testado: HostGator, Firefox, Safari e leitores de tela.

## V29.0, parte 1 · Pedido confiável e migração assistida (local)
Atualização de uma instalação em esquema 28.1 com o código novo: formulário funciona em modo compatível antes da migração; Saúde acusa migração pendente; migração recusa código de autenticador antigo, aplica 4 passos e uma segunda tentativa é recusada (409). Depois da migração: mesmo token enviado duas vezes gera 1 registro (resposta de duplicidade); origem inválida vira vazia; token fora do formato é recusado; cliente sem token continua aceito. Navegador a 390 px: duas submissões simultâneas, 2 requisições e 1 registro; a origem do pedido é a área de atuação de onde o visitante saiu. Painel: marcas de alerta falho e origem; reenvio troca o estado (4 para 3 falhos). Instalação nova com o pacote gerado: 13 tabelas, esquema 29.0 e colunas presentes. Não testado: HostGator, entrega real do e-mail e o botão de migração no navegador (a rota foi testada por HTTP).

## V29.1 · Triagem ampliada (local)
Atualização 29.0 para 29.1 pelo botão de migração (rota): antes dela o formulário aceita o pedido e ignora os campos novos; depois, situação válida sem data, negada com data, data descartada quando a situação não a aceita, data futura, inválida e antiga recusadas (400), situação fora da lista recusada, contato suspeito sem os campos. Navegador a 390 px: 4º passo e data condicional, alerta de data futura, mensagem do WhatsApp com situação e **sem a data**, formulário pré-preenchido a partir do guia, pedido gravado com situação, data, origem e canal "Guia de atendimento", eventos "Triagem iniciada" e "Triagem concluída" emitidos uma vez cada, sessionStorage limpo após o envio, sem erros de JavaScript e sem rolagem horizontal. Painel: situação exibida em 4 pedidos, contador "2 filtros ativos" com Limpar. Instalação nova com o pacote: esquema 29.1 e as 5 colunas novas. Não testado: HostGator, medição real (exige o domínio oficial e consentimento) e revisão jurídica dos textos.

## V29.2 · Painel autônomo, parte 1 (local)
Ambiente local refeito com instalação limpa. Atualização 29.1 para 29.2 pela rota de migração (cria `sa_settings`). Antes da migração: Atendimento informa que precisa da migração e salvar é recusado (409). Depois: salvar a frase, recusas de `<script>`, 161 caracteres e quebra de linha, aspas e `&` escapados no HTML, vazio volta ao padrão. Navegador: frase aparece na confirmação do pedido enviado pelo formulário. Lixeira: artigo publicado vai à lixeira e some do site (404) e do mapa; exclusão definitiva recusada para artigo publicado e para item inexistente, aceita na lixeira (apaga as 2 versões); pela interface: aba com contador, botões Restaurar e Excluir definitivamente, restaurar volta a Rascunho. Perfis editor e atendimento: 403 em Atendimento (leitura e escrita) e na exclusão definitiva. Ajuda por perfil e selo de ambiente de teste visíveis. Matriz de navegação entre os 20 menus: 380 transições, 0 erros. Não testado: HostGator e a exclusão definitiva pela interface (a rota foi testada por HTTP).

## V29.2.1 · Medição em homologação (local)
Com a medição desligada: visita anônima com consentimento não conta, `/acao` recusa. Ligada pelo interruptor em Atendimento: 2 visitas anônimas contam 2 visualizações; robô, visita sem consentimento, `?teste` e visita do titular logado contam 0; `/acao` registra WhatsApp e Triagem iniciada, recusa página inexistente (400); campanha cadastrada registra entrada e a não cadastrada é recusada; pedido enviado com o cookie de campanha grava a campanha no pedido e conta o pedido. A indexação continua bloqueada (`X-Robots-Tag: noindex`) e o robots.txt segue sem sitemap. A tela Estatísticas deixa de mostrar o aviso de pausa e a Saúde descreve o modo. Não testado: HostGator e navegação real com o banner de consentimento.

## Não testado
Cron e `dbbackup` na HostGator, restauração do banco em outra conta, aparelhos físicos, desempenho, acessibilidade assistiva, TLS real, redirecionamento www, restauração do banco em outra conta, o formulário do instalador em navegador real (recebeu a mesma correção de cabeçalho, mas só foi exercitado por script HTTP), layout em celular, Firefox e Safari.
