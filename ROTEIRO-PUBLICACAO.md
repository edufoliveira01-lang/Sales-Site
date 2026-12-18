# Roteiro de troca e volta (V31.0)

Este roteiro leva o site de homologação para o endereço oficial e diz como voltar atrás. **Nada aqui é executado sem a autorização expressa do titular**, registrada no painel em Prontidão para publicar › "Autorização expressa do titular". Ensaie primeiro numa cópia: siga os passos 1 a 6 num subdomínio de teste e anote os tempos.

Quem faz: o titular decide e autoriza; o responsável técnico executa no cPanel, com o titular acompanhando.

## 0. Antes do dia

1. No painel, **Prontidão para publicar** sem itens "Ajustar" nem "Com o escritório". Imprima o relatório e guarde com a data.
2. Decidido o endereço principal: `saleseassociados.com.br` **ou** `www.saleseassociados.com.br`. O outro só redireciona.
3. Confirmado com a hospedagem que a mudança não mexe nas caixas de e-mail (registros MX). Anote os registros MX e DNS atuais (print do cPanel › Zone Editor), para a volta.
4. Janela combinada: um horário de pouco movimento, com 2 horas livres. Avise a equipe de atendimento.
5. Em **Links e redirecionamentos**, os endereços do site antigo apontam para as páginas novas. Na homologação eles respondem 302 (temporário); com `live` ligado, passam a 301 (permanente) sozinhos.

## 1. Cópias de segurança (obrigatório)

1. No terminal do cPanel: `php /home1/CONTA/PASTA-PRIVADA/maintenance.php dbbackup` e `... backup`. Confira em Saúde que as duas cópias aparecem com a hora de agora.
2. Baixe pelo Gerenciador de Arquivos uma cópia do `config.php` atual da pasta privada e do `.htaccess` da pasta pública. Guarde fora do servidor e nunca envie por mensagem ou print.
3. Anote os totais em Prontidão (artigos no ar, pedidos) para conferir no fim.

## 2. Apontar o domínio para a pasta do site

1. No cPanel › Domínios, faça o domínio principal apontar para a **mesma pasta pública** da homologação (a que tem `index.php`, `.htaccess` e `media/`). A pasta privada (`sales-…`) continua fora das pastas públicas.
2. Se o domínio já tem outro site, não apague nada: renomeie a pasta antiga (ex.: `public_html_antigo`) para poder voltar.
3. Confirme que o certificado HTTPS do domínio oficial está ativo (cPanel › SSL/TLS Status). Sem HTTPS o sistema recusa o acesso.

## 3. Ligar a produção (config.php da pasta privada)

Edite só estas duas linhas, com o editor do cPanel:

```
'origin'=>'https://saleseassociados.com.br',
'live'=>true,
```

Use exatamente o endereço principal escolhido no passo 0. O `live` só tem efeito nos endereços `saleseassociados.com.br` e `www.saleseassociados.com.br`: fora deles o site continua fora dos buscadores. **Não mexa** em `secret_key`, `password` nem nas demais linhas.

## 4. Endereço canônico (.htaccess da pasta pública)

No bloco "2. Domínio canônico", descomente **um** dos dois pares de linhas, o que redireciona o endereço que não foi escolhido para o principal. Salve e teste os dois endereços no navegador.

## 5. Conferência (15 minutos)

- Página inicial, uma área, uma ferramenta, um artigo e `/escritorio` abrem pelo endereço oficial, com cadeado.
- WhatsApp do site leva a (13) 99705-2730.
- Envie **um** pedido de teste pelo formulário com dados fictícios (nome "Teste da troca") e confirme que chegou em Solicitações; depois marque como concluído.
- Entre no painel (login em 2 passos) e veja em Saúde: "Modo do site: Domínio oficial (live ativo)".
- `/robots.txt` mostra a linha `Sitemap:`; `/sitemap.xml` abre.
- Um endereço antigo de Links e redirecionamentos responde 301 para a página nova.
- O endereço de homologação continua acessível só com a página de acesso de teste, ou é desligado depois da troca.

## 6. Depois da troca

1. Google Search Console: adicionar a propriedade do domínio, verificar e enviar `https://saleseassociados.com.br/sitemap.xml`.
2. Atualizar o link do site no Perfil da Empresa no Google, Instagram e Facebook.
3. Na manhã seguinte, conferir em Saúde os backups automáticos da noite.
4. Registrar no painel, em Prontidão, o resultado do ensaio ou da troca na anotação da decisão.

## Volta (se algo der errado)

Faça na ordem inversa; leva cerca de 10 minutos.

1. `config.php`: volte `'live'=>false` e o `origin` da homologação (ou restaure a cópia baixada no passo 1).
2. `.htaccess`: comente de novo o bloco do domínio canônico (ou restaure a cópia).
3. cPanel › Domínios: aponte o domínio de volta para a pasta antiga (`public_html_antigo`), se existia.
4. Pedidos recebidos durante a troca **ficam no banco**: não restaure o banco a não ser que ele tenha sido danificado. Se precisar, use `maintenance.php dbrestore` com o backup do passo 1 e anote quantos pedidos entraram depois dele, para recuperá-los em Solicitações ou pelo e-mail de alerta.
5. Avise a equipe e registre o motivo da volta em Prontidão.

## Aceite

Ensaio numa cópia feito em ____/____/______, duração ______ minutos.
Assinatura do titular: __________________________  Responsável técnico: __________________________
