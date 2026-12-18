# Sales & Associados · Plano de continuidade (V28.2 a V31)

16 de dezembro de 2026 · Atualiza PLANO-SALES-CLAUDE.md com o estado real do repositório e da instalação na HostGator.

Regras desta rodada: **não reinstalar**; preservar banco, mídia, contas, `config.php`, os dois `.htaccess` e o caminho `BASE`; manter azul-marinho e dourado, sem fotos de equipe; uma entrega por vez, com teste, evidência, migração e reversão. Cada item usa quatro estados separados: **código** (escrito), **local** (testado em Apache/MariaDB), **HostGator** (validado no subdomínio de teste) e **escritório** (aprovado). Nenhum item é dado como concluído por ter só uma parte pronta.

## 1. Diagnóstico atualizado

### 1.1 Onde cada coisa está

| Local | Estado |
|---|---|
| `main` (`21e75a5`, merge do PR #1) | V28.1: `.htaccess`, instalador com desfazer, `secret_key`, sair por POST, limite de login por e-mail+IP, `Referrer-Policy: same-origin`, `sa_meta` |
| Branch `claude/intelligent-fermi-p14x9c` (3 commits à frente da `main`) | `mail_from` no alerta, `dbbackup`/`dbrestore` cifrados, notas de validação na HostGator. **Ainda não estão na `main`** |
| Subdomínio de teste (HostGator) | Instalado com o pacote gerado em `401c1b3`, mais `api.php` e `maintenance.php` copiados à mão da branch. **Diverge da `main`** até o PR dos 3 commits ser mesclado |

O PLANO-SALES-CLAUDE.md cita `21e75a5` como base. Ele não contém `mail_from`, `dbbackup` nem o resultado do teste real. Esses pontos já foram resolvidos ou mudaram de estado (seção 1.2).

### 1.2 O que o plano pedia e já mudou

| Pedido do plano | Estado atual |
|---|---|
| A1 versão instalada | V28.1 + 2 arquivos da branch. **Não há marcador de versão visível**: nada no painel diz o que está rodando |
| A2 PHP, banco, HTTPS, e-mail | HostGator: PHP 8.3, banco novo, HTTPS, alerta por e-mail recebido (caiu em spam; `mail_from` corrigiu, segundo o responsável). Cron, `memory_limit`, `post_max_size` não conferidos |
| A3 restaurar em outro ambiente | Local: `.sales` e banco restaurados com checksum. HostGator: **pendente** (backup do banco ainda sem pasta, chave e cron no servidor) |
| B alerta de pedido | Pedido grava antes do e-mail (nunca se perde). Falha só entra em Atividades. **Sem fila, sem reenvio, sem teste de falha** |
| Segurança de login e perfis | Local: validado. Perfis editor/atendimento/advogado e navegador (Chromium) testados. HostGator: perfis testados pelo responsável |

### 1.3 Lacunas confirmadas no código (o plano estava certo)

| Tema | Evidência | Efeito |
|---|---|---|
| Origem do pedido | `api.php:191` registra sempre `action23('/','Pedido enviado')` | Impossível comparar áreas que terminam no mesmo formulário |
| Eventos | `events.php:14` só aceita WhatsApp, Telefone, Mapa e Triagem | Não há início/conclusão de triagem, nem pedido por origem |
| Triagem | `contact23.js`: 3 seletores (objetivo, modalidade, período) | Sem situação da decisão, sem data de ciência, sem corrigir resumo |
| Formulário | `home.html`: botão desativa ao enviar; servidor sem idempotência (só limite de 5 por telefone/hora) | Recarregar ou repetir após erro pode duplicar pedido |
| PDF | `contact23.js:55` usa `window.print()` | Depende do diálogo de impressão do celular |
| Lixeira | Só arquivar/restaurar | Sem exclusão definitiva controlada |
| Revisão editorial | `api.php:96-97` exige data e confirmação do titular, mas o nome do revisor é texto livre | Não prova que a pessoa indicada aprovou |
| Painel | Sem aviso de "novo há mais de 24 h"; sem tela de saúde do sistema | Administrador não vê backup, alerta nem versão |
| Pedidos e e-mail | `mail()` sem retorno de entrega | Sem como saber se falhou além do log |

### 1.4 Riscos a tratar antes de crescer

1. **Divergência entre repositório e servidor.** Qualquer correção nova precisa de um caminho de atualização por arquivos, com versão visível e checagem.
2. **Chave `secret_key` e chave de backup** só existem no servidor. Cópia fora da hospedagem não confirmada.
3. **E-mail**: SPF/DKIM do domínio não revisados (Titan gerencia o e-mail do domínio). Mexer em DNS só com autorização.
4. **Aprovação do escritório** (textos, identificação profissional, retenção) não depende de código e trava a publicação.

## Auditoria do site de teste (16/12/2026) e como entra no plano

Relatório externo somente leitura, enviado pelo responsável. Conferido contra o código em 17/12/2026. Nada abaixo inventa nome, OAB, endereço, horário ou regra jurídica: o que depende do escritório está marcado.

| Achado | Situação | Destino |
|---|---|---|
| Endereço "Av. Presidente Kennedy, 1.234, sala 56" e horários diferentes do Facebook | **Respondido pelo escritório em 17/12/2026**: horário oficial segunda a sexta, 9h às 17h30, sábado fechado (o padrão do sistema agora traz esse texto; no site de teste o titular ajusta em Editar site). Endereço: Rua Emancipador Paulo Fefin, 241, sala 1, Boqueirão, Praia Grande (o da Av. Presidente Kennedy deve ser removido do conteúdo salvo). **Não está no código**: o conteúdo padrão traz Rua Emancipador Paulo Fefin, 241, sala 1 e seg–sex 9h–12h e 13h30–17h. O texto exibido no site de teste foi editado no painel (Editar site). **Escritório confirma endereço e horário reais** e o titular corrige no painel | V29.7 (dado do escritório) |
| Segurança só lista o fixo, não o WhatsApp | **Corrigido em código**: a seção lista fixo, WhatsApp principal e canais adicionais, com os números dos Canais de WhatsApp | V29.7 (entregue) |
| Resultado duplicado "Nossa história…" na busca | **Corrigido em código**: itens da mesma seção com o mesmo título viram um resultado | V29.7 (entregue) |
| "Continuelendo", "separarpara" | Provável artefato da extração de texto (links e rótulos sem espaço no HTML); conferir no celular e nos leitores de tela antes de alterar | V29.7 |
| Sem e-mail público | **Entregue em código**: e-mail público contato@saleseassociados.com.br (confirmado pelo escritório) em Dados do escritório, exibido em Contato e Canais oficiais; o e-mail de alerta interno não é exibido | V29.7 (entregue) |
| Retenção de pedidos e exclusão automática | Rotina `cleanup` existe e está documentada; falta decisão do prazo e agendamento no cron | V29.7 / V31.0 |
| Texto "site oficial" no endereço de teste | Conferir a redação da Privacidade para o ambiente de teste | V29.7 |
| Termos de uso e identificação completa no rodapé | Depende de razão social, inscrição e redação aprovadas | V29.7 / V31.0 |
| Home: carrossel com sobreposição, texto abaixo da dobra no celular, prova de credibilidade | **Entregue em código**: opção "Destaque fixo (só o primeiro, sem troca)" em Destaques; a prova de credibilidade vem da página O escritório e dos advogados com OAB. Conferir o celular físico | V29.8 (entregue) |
| Credibilidade: equipe, OAB, fotos | Escritório autorizou os nomes Antônio Messias Sales Júnior e Bianca Alves Ferreira; **a OAB será preenchida depois**. Dados do escritório guarda os nomes e só publica quem tem OAB. Sem fotos. Página própria `/escritorio` entregue na V29.8 | V29.8 (entregue) |
| Conteúdo raso nas 6 áreas, checklist de 2 itens, 2 perguntas | **Estrutura entregue**: cada área ganha Conteúdo completo, Fontes oficiais (gov.br, jus.br, leg.br), data de revisão e chave "publicar"; a lista marcável e as perguntas (até 12) já aceitam o tamanho necessário. **O texto jurídico não foi escrito por mim**: depende do advogado, com roteiro em ROTEIRO-CONTEUDO-AREAS.md | V29.9 (estrutura entregue; conteúdo pendente) |
| Notícias curtas | Calendário editorial com autor, revisão e fonte (editor e controle editorial prontos) | V30.1 |
| Ferramentas previdenciárias (9 propostas) | **Prioridade 1 entregue como mecanismo em V30.0** (menu Ferramentas, páginas `/ferramentas/…`; prazos, perguntas, valores e textos preenchidos pelo advogado); prioridades 2 e 3 em V32.0. Cálculo local, sem CPF, senha ou documentos; linguagem condicional; fonte oficial e data da regra | V30.0 / V32.0 |

Ordem adotada: V29.7 → V29.8 → V29.9 → V30.0 → V30.1 → V31.0 (publicar). A publicação só ocorre com as aprovações do escritório.

## Relatório completo de 17/12/2026: o que já foi feito e o que resta

O relatório do escritório (63 itens testados em PC e celular: 17 conferidos, 30 com problema, 16 dúvidas) e o protótipo da calculadora foram conferidos contra o código. O relatório observou o sistema na versão 29.6; as entregas V29.7 a V30.0 chegaram depois. Esta seção **elimina o que já está feito** e organiza o que resta.

### Já resolvido em código (retestar no ambiente de teste e fechar os relatos)

| Achado do relatório | Entrega | O que falta |
|---|---|---|
| Resultado duplicado na busca | V29.7 | Nada |
| Seção Segurança sem WhatsApp oficial; lista de canais | V29.7 | Nada (lista usa os Canais de WhatsApp) |
| Versões menores das imagens (item 13) | V29.6, migração 29.6 | Retestar após a migração; usar o botão para imagens antigas |
| Cache público e cabeçalhos (item 14) | V29.6 | Retestar; a falha "Failed to fetch" de Saúde no celular segue em V30.1 |
| Links quebrados, redirecionamentos e mapa de URLs (itens 17, 54) | V29.6 | Conferência real depende da lista de endereços antigos |
| Revisão de SEO por matéria (item 15, parte) | V29.6 | Alerta de título longo dentro do editor (V30.1) |
| Destaque fixo no lugar do carrossel (item 6) | V29.8 | Ligar em Destaques e conferir o celular |
| Página O escritório, e-mail público, advogados identificados (itens 4, 11, 49, parte) | V29.7 e V29.8 | OAB e e-mail entram no painel; fotos seguem excluídas |
| Revisor ligado a conta ativa e aprovação da versão exata (item 11, parte) | V29.5 | Preencher autoria e revisão nos artigos |
| Conteúdo das áreas: campo completo, fontes oficiais e data de revisão (itens 18, 19, 30, parte) | V29.9 | O texto jurídico, que é do advogado |
| Ferramentas de prazo, auxílio-acidente e renda do BPC (itens 62 e 63, parte) | V30.0, mecanismo | Regras e textos do advogado |
| WhatsApp comercial e de atendimento por página (item 25 de canais) | V29.6 e V29.7 | Cadastrar o canal e a regra no painel |
| Qualificação do contato e indicadores com "Sem dados" (itens 21 a 23, parte) | V29.6 | Critério do escritório; seção de audiência segue pendente |
| Acesso ao endereço de teste com página própria (não estava no relatório) | V29.6 | Desligar a Privacidade de diretório do cPanel |
| Verificador reativo e editável, relatos do checklist, relatório do checklist | V29.4 e V29.9.1 | Nada |
| Endereço e horário do Contato (corrigidos em 16/12) | Dado no painel | **Atenção:** o relatório registra "9h às 12h e das 13h30 às 17h", mas o escritório confirmou **segunda a sexta, 9h às 17h30, sábado fechado**; ajustar em Editar site |

### Dados que só o escritório tem (nenhum código resolve)

Autoria, OAB, revisor, fonte e data de revisão dos artigos; e-mail de contato a publicar (o do Facebook não está confirmado, o confirmado é contato@saleseassociados.com.br); redes sociais e frase institucional do rodapé; frase de prazo de retorno; transporte e estacionamento; OAB dos advogados; razão social e inscrição para o rodapé; texto jurídico das áreas e das ferramentas; salário mínimo vigente e regras para o BPC; critério de contato qualificado; prazo de retenção; canal de privacidade.

### V30.1 · Correções de comportamento *(entregue em código e testado localmente)*

- [x] Descartar rascunho local: a remoção agora atinge os dois armazenamentos do navegador e confirma o resultado (não reproduzido no teste anterior; endurecido).
- [x] Editor com alterações: o menu abre um diálogo próprio (Continuar editando, Sair e manter a cópia ou Sair sem salvar), em vez do `confirm` do navegador, que automações e algumas extensões descartam sozinhas.
- [x] Aba Lixeira com mensagem própria.
- [~] Saúde "Failed to fetch" no celular: o painel agora tenta uma segunda vez e mostra mensagem clara de conexão; a causa provável é o envio por FTP em andamento ou queda de rede. **Medir na HostGator.**
- [x] Alerta de SEO no editor para título longo (mais de 65), curto, descrição longa e curta.
- [x] Prévia do aviso do blog mostra o fim de uma matéria publicada (botão "Ver no fim de uma matéria").
- [x] "Continuelendo" e "separarpara": **são artefatos da extração de texto**; o HTML tem o espaço ("Continue <i>lendo</i>"). Sem alteração.
- [x] Carrossel: a troca não deixa mais dois textos visíveis ao mesmo tempo (saída rápida, entrada com atraso, sem animação com movimento reduzido); no celular o texto fica acima da dobra.
- [x] Prévia em três telas empilha em janelas de até 1100 px.
- [x] Menu Notícias: o padrão de novas instalações aponta para `/noticias`; no site de teste o titular troca o destino em Menus e rodapé.
- [x] "Segurança" do menu passou a se chamar **Canais oficiais**; "Central de segurança" continua.
- [~] Indicadores da Visão geral inconsistentes: não reproduzidos localmente; observar com a medição ligada.
- [x] Barra de formatação do editor quebra em linhas no celular.
- [ ] Seção de audiência (origem, páginas de entrada, dispositivos): exige novas colunas de medição e revisão de consentimento; passa para depois da migração e da decisão sobre medição.
- [x] "Como chegar" em Dados do escritório, exibido em Contato e O escritório.
- [x] Canal de privacidade usa o e-mail de Dados do escritório quando `privacy_email` não está no config.php; texto "site oficial" trocado por "este site".

### V30.2 · Operação e privacidade *(código, testes e roteiro entregues; execução na HostGator pendente)*

- [x] Backup automático: rotina `dbbackup` (cifrada, verificada, com rodízio) e `backup` já existiam; agora há o **roteiro de cron e de chave** em `OPERACAO-BACKUP.md` e a linha de Saúde mostra a última execução e alerta depois de 36 horas.
- [x] **Teste de restauração** novo (`maintenance.php dbtest`): restaura o backup mais recente em banco vazio reservado (`restore_test_db`), confere as contagens, esvazia o banco de teste, registra em Atividades e aparece em Saúde (alerta depois de 35 dias). Recusa banco igual ao do site, banco com tabelas de outro sistema, chave errada, arquivo truncado ou adulterado.
- [x] Retenção: o titular define o prazo em Atendimento (30 a 3650 dias); Privacidade e Saúde mostram o prazo e quantos pedidos já passaram dele; a exclusão continua exigindo `purge_enabled` e o cron.
- [x] Segundo administrador e códigos de reserva: fluxo de recuperação (perdi a senha; perdi o autenticador) testado de ponta a ponta com conta fictícia, inclusive a invalidação dos códigos usados e dos demais após a recuperação.
- [x] **Na HostGator (feito em 17/12/2026 pelo titular, no ambiente de teste):** pastas `backups-sales` e `chave-sales`, chave e banco de teste criados; `config.php` configurado; `dbbackup` gerou arquivos cifrados com permissão 0600 (conferido no Gerenciador de Arquivos) e `dbtest` foi aprovado.
- [ ] **Na HostGator, falta:** agendar os quatro crons e apagar as tarefas de teste de cada minuto; conferir Saúde em verde; baixar uma cópia para fora da hospedagem; convidar o segundo administrador e gerar os códigos; decidir o prazo de retenção e só então ligar `purge_enabled`.
- [ ] Recuperação assistida e alerta de nova solicitação com **e-mail real** (item 34): depende de `notify` e `mail_from` configurados e de um envio controlado autorizado.
- [ ] Termos de uso e identificação completa no rodapé: dependem de razão social, inscrição e redação aprovadas.

### V30.3 · Calculadora de tempo de contribuição com leitura local de CNIS *(mecanismo entregue em código e testado localmente; regras e CNIS real pendentes)*

**Revisão de 17/12/2026 (pedido do titular):** a tela Ferramentas deixou de usar blocos que se abrem ao clicar e passou a seguir o padrão de cartões do sistema (como Comunicados), com tela própria de ajuste e botão de voltar. A configuração passou a ser **automática**: o sistema traz um **pacote versionado** de regras e textos das quatro ferramentas (`TOOLS30_PACK_VERSION`), o titular só clica em **Aprovar e colocar no ar** (confirmando a revisão do advogado; a data de hoje é registrada) e, quando o pacote subir de versão, o cartão mostra **Atualização disponível** com as novidades e dois botões (atualizar e aprovar, ou atualizar sem ligar). **Atenção:** o pacote é proposta; os números da calculadora vieram do protótipo do escritório, os do prazo, do BPC (inclusive o salário mínimo de R$ 1.621,00 desde 01/01/2026) e as perguntas do teste de auxílio-acidente foram propostos pelo desenvolvimento a partir da análise do escritório e **precisam ser conferidos pelo advogado antes da aprovação**.


Entregue: quarta ferramenta do menu **Ferramentas** (`/ferramentas/calculadora-tempo-contribuicao`), com a mesma trava das outras: desligada, sem regra, só liga com título, aviso, data de revisão do advogado e **todos** os parâmetros preenchidos. Todos os números das regras (anos de contribuição, idades, pontos, idade progressiva, pedágios, data de referência, limites e indicadores do CNIS) são digitados e revisados pelo advogado; o código só tem as fórmulas. O botão **Carregar proposta de regras do protótipo (para revisão)** preenche os campos com os números do protótipo do escritório, sem ligar nada.

- [x] **Leitor de PDF hospedado no próprio site** (pdf.js 3.11.174, Apache-2.0, em `sales-private/vendor/pdfjs/`, com licença), carregado só quando o visitante usa o CNIS, sem `eval` e sem chamar domínio externo; o instalador passou a criar subpastas privadas (testado com instalação nova).
- [x] Leitura **100% no aparelho**: nada é enviado, nada fica guardado, aviso explícito na tela, sem pedir CPF, senha ou documentos; mostra o que foi lido (vínculos, sobreposições fundidas, vínculo sem data de fim, carência aproximada, indicadores traduzidos, indicadores desconhecidos) e o que **não** foi lido (salários, especial, rural, fora do CNIS).
- [x] Falhas tratadas com mensagem clara: não é PDF, PDF danificado ou com senha, PDF sem vínculos reconhecíveis (não finge precisão).
- [x] Calculadora das cinco regras com a data estimada de cada uma, regra mais próxima destacada, direito adquirido sinalizado; WhatsApp leva só o tempo e a regra (sem nascimento nem datas do CNIS).
- [x] Melhorias sobre o protótipo: agrupamento do texto do PDF por linha com tolerância, indicadores por palavra inteira (o protótipo marcava "PEND" dentro de "IREM-INDPEND"), datas inválidas recusadas.
- [ ] **Advogado revisa as regras e os textos** (o protótipo traz citações legais e números que não foram validados aqui).
- [ ] **Validar a leitura com um PDF real de CNIS**, feita pelo escritório localmente; o parser foi testado só com PDFs fictícios. Se o formato real diferir, ajustar o leitor.
- [ ] Ligar a ferramenta à página Aposentadorias e a um artigo de apoio (V30.4 e V30.5).

### V30.4 · Home e áreas com ferramentas e acabamento

- [x] Bloco "Ferramentas gratuitas" na Home logo depois das áreas, link "Ferramentas" no menu principal e barra lateral com as outras ferramentas nas páginas de ferramenta (entregue; o titular não encontrava as ferramentas aprovadas, que só tinham link no rodapé).
- [x] Cada área aponta para a sua ferramenta (Aposentadorias: tempo de contribuição; Benefício negado: prazo; BPC: renda; Auxílio-acidente: teste), em cartão no alto da página.
- [x] "Prepare seu contato" refeito no padrão do site: o cartão perdia o respiro lateral (regra de seção genérica zerava o preenchimento), agora tem etiqueta dourada, título, perguntas em duas colunas no computador, campos de mesma altura, mensagem em destaque e botões lado a lado.
- [ ] Nos cartões de área, uma linha "para quem é" e uma "sinal de que vale analisar" (texto aprovado).
- [ ] Atendimento em 3 etapas explica o que acontece depois do primeiro WhatsApp e o tempo de retorno (texto do escritório).
- [ ] Segurança: o que o escritório nunca pede, o que fazer se já pagou ou passou dados e relato com print (textos aprovados pelo advogado; hoje só o padrão do verificador).
- [ ] WhatsApp flutuante: decidir ligar para o tráfego de celular.
- [ ] Padronizar os campos do formulário (com ou sem e-mail) em Home e áreas.

### V30.5 · Notícias semanais

Calendário editorial (um artigo útil por semana, 600 a 1.000 palavras) com autor, revisão, fonte e chamada para a área ou ferramenta; escrita do escritório, apoio técnico do editor e do controle editorial já prontos.

**Entregue em 18/12/2026 (código e testes locais, tests/noticias30.test.js):** bloco "Próximo passo" no fim de cada artigo, ligado sem configuração à área da mesma categoria e à ferramenta dessa área quando estiver no ar; faixa "Ritmo semanal" no Calendário com as próximas 8 semanas (artigo publicado ou agendado, só rascunho, pauta sugerida ou sem artigo); pautas semanais de janeiro a março de 2027, quatro delas ligadas às ferramentas; rascunho criado pelo calendário já vem com roteiro (para quem é, o que diz a regra, o que fazer agora, quando procurar o escritório), e o painel recusa publicar ou agendar enquanto houver trechos [Escreva aqui…] ou [Pauta…]. **Pendente:** os textos, com autoria, revisão e fonte oficial, são do escritório.

### Decisões do escritório que continuam abertas

Medição e privacidade (somente estatística própria ou Google Analytics e Search Console; Meta Pixel e API de Conversões); ferramentas opcionais de comportamento; Perfil da Empresa no Google; anúncios; chat de pré-atendimento (avaliar se o WhatsApp já resolve); fotos e vídeos (confirmar a exclusão); segundo administrador; autorização, janela e reversão da publicação.

### Rodada autorizada (itens que só fecham com permissão)

Já testados localmente com contas e dados fictícios: duplicar, arquivar, restaurar e excluir artigo; redirecionamento; perfis de advogado e atendimento; destaque fixo. **Seguem para o servidor real, com autorização e reversão:** submenu e omissão de destino fora do ar; envio de agendamento e alerta; recuperação de acesso; Google Agenda e conexão entre canais; leitura de CNIS real; cron e restauração do banco na HostGator.

## 2. Sequência de versões

Ordem de execução. Os blocos A a F do plano original ficam mapeados na seção 4.

| Versão | Tema | Depende de |
|---|---|---|
| **V28.2** | Consolidação e saúde do sistema | PR dos 3 commits mesclado; acesso ao cPanel |
| **V29.0** | Atendimento confiável (triagem, origem, alerta) | V28.2 |
| **V29.1** | Triagem ampliada e eventos (parte 2 do atendimento) | V29.0 |
| **V29.2** | Painel autônomo, parte 1: prazo de retorno, lixeira, ajuda e selo de teste *(entregue em código)* | V29.1 |
| **V29.3** | Comunicados programados (pop-up, faixa e cartão) *(entregue em código e testado localmente)*; destaque fixo do carrossel segue pendente | V29.2 |
| **V29.4** | Central de segurança reativa e configurável (verde/vermelho, máscara, tudo editável no painel) *(entregue em código e testado localmente)* | V29.3 |
| **V29.5** | Controle editorial (revisor vinculado, nova revisão após aprovação) | V29.2 |
| **V29.6** | Conteúdo, SEO, velocidade e medição | V29.0 |
| **V29.7** | Correções de publicação da auditoria de 16/12/2026 (endereço, horários, canais oficiais, e-mail, retenção, busca) | Dados confirmados pelo escritório |
| **V29.8** | Credibilidade: página O escritório com equipe e OAB e destaque fixo no lugar do carrossel *(entregue em código e testado localmente)*; fotos só com autorização | Nomes, OAB e fotos autorizados pelo escritório |
| **V29.9** | Conteúdo das 6 áreas: campo de conteúdo completo com fontes oficiais e trava de revisão do advogado *(estrutura entregue em código e testada localmente)*; o texto jurídico depende do advogado (roteiro em ROTEIRO-CONTEUDO-AREAS.md) | Revisão jurídica do advogado responsável |
| **V30.0** | Ferramentas prioridade 1: prazo do benefício negado, teste de auxílio-acidente, renda per capita do BPC *(mecanismo entregue em código e testado localmente; nenhuma regra jurídica embutida, ferramentas desligadas até o advogado preencher e revisar)* | V29.9 e decisão jurídica sobre os textos |
| **V30.1** | Correções de comportamento do painel e do site apontadas no relatório de 17/12/2026 *(entregue em código e testado localmente)* | V30.0 |
| **V30.2** | Operação e privacidade: backup automático com restauração testada, retenção, canal de privacidade, segundo administrador *(código, testes e roteiro entregues; execução na HostGator pendente)* | Decisões e dados do escritório |
| **V30.3** | Calculadora de tempo de contribuição com leitura local de CNIS (protótipo do escritório) *(mecanismo entregue em código e testado localmente; regras e CNIS real pendentes)* | Regras revisadas pelo advogado; PDF real de CNIS para validar a leitura |
| **V30.4** | Home e áreas com ferramentas *(ferramentas na Home, no menu e nas áreas e novo visual do "Prepare seu contato" entregues em 17/12/2026; faixa simples e editável na Home e nova página da calculadora em largura total, com cartão de CNIS ao lado; em 17/12/2026 a calculadora passou a ser em 3 etapas: de onde vem o tempo, confirmar dados, resultado simples)*, "para quem é", etapa depois do WhatsApp e Segurança ampliada | V30.0 e V30.3; textos aprovados |
| **V30.8** | Acesso ao painel: login em 2 passos (senha, depois código), ativação e troca de celular por QR code, sessão de 12 h ou 30 dias ("manter conectado") que não cai ao sair da página, Minha conta dentro do painel e na foto do perfil *(entregue em 18/12/2026 e testado localmente; migração 30.8 a aplicar em Saúde)* | — |
| **V30.5** | Notícias semanais úteis ligadas às áreas e ferramentas (antes numerada V30.1) *(18/12/2026: "Próximo passo" automático no fim do artigo (área e ferramenta da mesma categoria), ritmo semanal de 8 semanas no Calendário, 4 pautas novas ligadas às ferramentas, roteiro de escrita nos rascunhos do calendário e trava que impede publicar com trechos do roteiro; testado localmente. Os textos dos artigos seguem com o escritório)* | V29.9 |
| **V31.0** | Pronto para publicar *(18/12/2026: tela Prontidão para publicar no painel, que confere sozinha conteúdo, dados do escritório, operação e segurança e registra as decisões do escritório; ROTEIRO-PUBLICACAO.md com troca e volta; testado localmente. A troca em si depende das decisões e da autorização expressa do titular)* | V29.x, V30.x e aprovações do escritório |
| **V32.0** | Ferramentas prioridade 2 e 3 (sem a calculadora de tempo, que passou para V30.3) e integrações | Site estável após a troca |
| **V33+** | Chat e simuladores | Decisão jurídica e piloto sem IA |

### V28.2 · Consolidação e saúde do sistema (sem funcionalidade nova para o visitante)

**Objetivo:** saber o que roda, recuperar o que for preciso e tornar o painel capaz de dizer isso ao administrador.

Checklist
- [ ] Mesclar os 3 commits da branch na `main` (decisão sua) e gerar `V28.2` com `APP_VERSION` em `core.php`.
- [x] Mostrar versão no painel (Minha conta e tela de saúde), com commit e hora do último envio lidos de `VERSAO.txt`. *(código + local + mobile; HostGator pendente)*
- [x] Tela **Saúde do sistema** (somente titular) *(código + local; HostGator pendente)*: versão, PHP, extensões, `memory_limit`, `post_max_size`, e-mail de alerta (com botão **Enviar e-mail de teste**), último backup de conteúdo e do banco, retenção, sessão HTTPS. Somente leitura, sem segredos na tela.
- [ ] Backup do banco na HostGator: pastas e chave fora da raiz pública, execução manual, cron diário, cópia baixada para fora da conta.
- [ ] Ensaio de restauração na HostGator em **banco novo**, com `dbrestore` e login, mídia, revisão de artigo e pedido fictício.
- [ ] Cópia da `secret_key` e da chave de backup fora da hospedagem (confirmação do responsável).
- [ ] Atualização automática da homologação por FTPS (DEPLOY-HOMOLOGACAO.md): conta FTP limitada à pasta privada, segredos no ambiente `homologacao` com aprovação obrigatória, primeiro envio validado na HostGator e uma volta de versão ensaiada.
- [ ] Migração de banco assistida: a tela de saúde acusa migração pendente e só aplica com confirmação do titular, depois de um `dbbackup` (o FTP não cobre banco).

Aceite
- O painel informa a versão correta e a saúde sem alterar dados.
- O e-mail de teste informa sucesso ou falha e não cria pedido.
- A restauração em banco novo reproduz tabelas e login.
- Nenhum segredo, e-mail de cliente ou caminho de chave aparece na tela ou nos logs.

Testes
- Local: unitários da tela (titular vs demais perfis), falha simulada do `mail()`, backup com disco cheio.
- HostGator: cron real, e-mail de teste, restauração.
- Mobile: tela de saúde legível em 320 a 430 px.

Migração e reversão: `atualizar-V28.2.sql` só acrescenta chave em `sa_meta` (idempotente). Reversão: restaurar arquivos da V28.1; a chave extra é inerte.

### V28.3 · Editor de artigos *(entregue fora da ordem a pedido do responsável)*

Barra de formatação com ícones próprios e marcação estendida compatível. Implementado em código, testado localmente e em 390 px; HostGator e aprovação do escritório pendentes. Evidências em EVIDENCIAS-V28.1.md. Itens para uma próxima rodada: tabelas, imagem escolhida direto na barra do Texto, verificação com leitor de tela.

### V28.4 · Editor formatado e ajustes do painel *(a pedido do responsável)*

Aba Escrever com texto formatado em tempo real (marcação preservada como formato de gravação), ícone do perfil fixo, aviso de estatísticas esclarecido. Implementado em código, testado localmente; HostGator e aprovação pendentes. Evidências em EVIDENCIAS-V28.1.md.

### V29.0 · Atendimento confiável *(em duas partes)*

**Parte 1, entregue em código e testada localmente:** migração assistida e versionada (`sa_meta`, modo compatível), pedido sem duplicidade (token), origem validada e preservada, alerta com estado e reenvio, marca "novo há mais de 24 h". A parte 2 virou a V29.1 (abaixo).

**Objetivo:** o visitante chega à orientação certa, pede retorno uma vez e a equipe recebe e acompanha.

Checklist
- [ ] **Triagem ampliada**: manter objetivo, modalidade e período; acrescentar situação (primeiro pedido, negativa, suspensão, outra, não sei) e, em negativa/suspensão, data de ciência opcional com "Não sei". Rejeitar data futura. Máximo de cinco perguntas, progresso, Voltar, Corrigir.
- [ ] **Resumo editável antes de sair**, copiar resumo, WhatsApp só por ação do visitante, mensagem curta e genérica. Nada de data, relato ou identificação em URL, campanha ou ferramenta de análise.
- [ ] **Origem preservada**: coluna `origin` no pedido com a rota validada (`/`, área, matéria). Esquema versionado.
- [ ] **Eventos separados**: triagem iniciada, concluída, clique (WhatsApp, telefone, mapa) e pedido gravado, cada um uma vez por fluxo.
- [ ] **Idempotência**: token gerado no navegador por pedido; servidor ignora repetição do mesmo token.
- [ ] **Alerta com fila e reenvio**: pedido grava primeiro; resultado do envio vira estado (`enviado`, `falhou`, `sem e-mail`); botão **Reenviar alerta** por pedido; nunca duplica pedido.
- [ ] **Prazo de retorno** editável no painel e exibido ao visitante só quando aprovado; sem prometer dia útil automático.
- [ ] **Painel mobile**: marcação de "novo há mais de 24 h", contador de filtros ativos, botão Limpar, lista priorizada em telas pequenas.
- [ ] Confirmar o WhatsApp (13) 99705-2730 em todos os botões, rodapé, dados estruturados e verificador.

Aceite (do plano, resumido)
- Primeiro pedido, negativa sem data, suspensão com data, data futura (recusada), retorno sem WhatsApp, clique duplo, recarga após erro e alerta indisponível: **um** pedido, com origem correta, sem perder o contato.
- Perfil de edição não vê a caixa de atendimento.
- Em celular de 320 px, a triagem funciona sem rolagem horizontal e com teclado numérico no telefone.

Testes
- Local: Playwright em 320, 360, 390, 430, 768 e 1280 px; dados fictícios; HTTP direto para duplicidade e data futura; falha simulada de e-mail.
- HostGator: pedido fictício, alerta, reenvio, painel no celular real.
- Segurança: nenhum dado do formulário em URL ou nos eventos.

Migração e reversão: `atualizar-V29.0.sql` com `ALTER TABLE ... ADD` e tabela de tokens, idempotente, sem `DELIMITER`. Reversão: restaurar arquivos e deixar as colunas novas inertes; descartar só com backup.

### V29.1 · Triagem ampliada e eventos *(entregue em código e testada localmente)*

Guia com quarta pergunta opcional (situação com o INSS) e data da decisão só para negativa ou suspensão, com "não sei a data" e recusa de data futura; resumo com botão Copiar; a data **nunca** vai para a URL do WhatsApp nem para a medição e só segue se o visitante pedir retorno pelo formulário. Formulário com situação e data opcionais; pedido grava situação e data (migração 29.1, `atualizar-V29.1.sql`). Eventos separados: Triagem iniciada (primeira resposta) e Triagem concluída (clique em Revisar no WhatsApp ou Solicitar retorno depois do guia), uma vez por visita. Painel: situação e data no pedido, no CSV, contador de filtros ativos com Limpar. Aviso de privacidade atualizado. **Adiado para a V29.2:** prazo de retorno editável (precisa de tela de configurações) e comparação das ferramentas por origem.

### V29.2 · Painel autônomo, parte 1 *(entregue em código e testada localmente)*

Entregue: **Atendimento** (titular define a frase de prazo de retorno exibida na confirmação do pedido; vazio usa a mensagem padrão; texto escapado, até 160 caracteres), **Lixeira** de artigos (mover, restaurar como rascunho e excluir definitivamente só pelo titular, com confirmação e registro; a exclusão apaga o histórico do artigo, as imagens da biblioteca não são afetadas), **Ajuda** no painel por perfil, **selo "Ambiente de teste"** quando `live` está desligado, correção do menu Páginas (V29.1.1). Migração 29.2 cria `sa_settings`. Páginas continuam só com arquivo (a lixeira vale para artigos). Pendente de teste na HostGator e de aprovação do texto da Ajuda.

### V29.3 · Comunicados programados *(pedido do responsável; entregue em código e testado localmente)*

Entregue: tela Comunicados, três formatos, quatro tipos, período, atraso (carregar, segundos, rolagem), duração, frequência, páginas, aparelho, dias e horários, prioridade, prévia ao vivo, Testar agora, migração 29.3. A faixa antifraude pode ser feita com um comunicado urgente em faixa. **Pendente:** destaque fixo opcional no lugar do carrossel (V17-04) e a aprovação jurídica dos textos. Os itens abaixo são o escopo original, mantido como referência de aceite.

**Objetivo:** o administrador cria, programa e retira avisos (alerta, advertência, comunicado) que aparecem no site do jeito, na hora e pelo tempo que ele definir, sem desenvolvedor.

Checklist
- [ ] **Tela Comunicados** (titular, e perfil que o titular autorizar): lista com situação (rascunho, agendado, no ar, encerrado, pausado), criar, editar, duplicar, pausar, encerrar e excluir, com histórico e registro de quem alterou (mesmo mecanismo de revisões dos artigos).
- [ ] **Conteúdo:** título curto, texto (negrito, itálico e links seguros, sem HTML livre), tipo (**Informação**, **Atenção**, **Advertência**, **Urgente / antifraude**) que define ícone e cor dentro da identidade azul-marinho e dourado, botão de ação opcional (texto e destino validado: página do site, WhatsApp oficial, telefone ou link https).
- [ ] **Formato de exibição:** pop-up central, faixa no topo ou cartão no canto; no celular o pop-up vira painel inferior que não cobre o conteúdo todo.
- [ ] **Quando:** início e fim em data e hora de Brasília (ou sem fim); **atraso** para aparecer (ao carregar, após N segundos ou após rolar X% da página); **por quanto tempo** fica na tela (até o visitante fechar ou fecha sozinho após N segundos); dias da semana e faixa de horário opcionais.
- [ ] **Frequência:** a cada visita, uma vez por sessão, uma vez a cada N dias ou sempre que houver nova versão do comunicado. A escolha do visitante de fechar fica **somente no navegador** (armazenamento local com código e versão), sem envio ao servidor.
- [ ] **Onde:** todas as páginas, só o início, só as áreas de atuação, só o blog ou páginas escolhidas; **dispositivo:** todos, celular ou computador.
- [ ] **Prioridade e limite:** mostrar no máximo um pop-up por vez; urgente tem prioridade e pode ser configurado para não poder ser fechado antes de N segundos (nunca impede a navegação).
- [ ] **Prévia** no painel em computador e celular, com os mesmos tempos simulados, e **teste agora** sem publicar.
- [ ] **Acessibilidade:** diálogo com foco gerenciado, fecha com Esc e com botão de 44 px, texto legível, respeita movimento reduzido, não trava a leitura nem a rolagem, anúncio para leitor de tela por `role`.
- [ ] **Faixa antifraude independente** do carrossel (reaproveita este mecanismo) e **destaque fixo** opcional no lugar do carrossel.
- [ ] **Segurança e privacidade:** texto sempre escapado, destinos validados no servidor, nada de rastreador; contagem de exibições só se o visitante aceitou estatísticas.

Aceite
- Um comunicado agendado não aparece antes do início nem depois do fim (testado nas bordas, horário de Brasília).
- Frequência, atraso, duração, página e dispositivo se comportam como configurados; fechar respeita a frequência.
- Em 320 a 430 px o comunicado é legível, fecha com um toque e não cobre o botão de WhatsApp de forma permanente.
- Navegação por teclado e leitor de tela funcionam; movimento reduzido remove animações.
- Comunicado encerrado ou pausado some sem recarregar o painel.
- Conteúdo jurídico (advertências, prazos) só vai ao ar depois da aprovação do escritório.

Testes: relógio simulado nas bordas do período, frequência com armazenamento limpo e preenchido, 6 larguras, teclado, `prefers-reduced-motion`, CSP com nonce, conteúdo malicioso nos campos (deve sair escapado), perfis sem permissão (403).

Migração e reversão: nova tabela `sa_notices` (ou itens `notice-*` nas revisões, a decidir no projeto), idempotente na rotina de migração. Reversão: restaurar os arquivos da V29.2; a tabela fica inerte.

### V29.4 · Central de segurança reativa e configurável *(pedido do responsável; entregue em código e testado localmente)*

Entregue: o bloco "É mesmo o escritório? / Verifique o número" reage ao resultado. **Oficial** (verde): escudo verde com confirmação, borda verde, selo "Contato oficial verificado", número grande, rótulo "Atendimento oficial • tipo do canal", caixa de destaque, botão "Ligar para confirmar", "Verificar outro número" e nota. **Número parecido** e **desconhecido** (vermelho): escudo de alerta, borda vermelha, selo de alerta, título, texto (o parecido cita o número oficial), até 5 passos com ícone, botão principal e botão secundário ("Denunciar", que leva ao formulário já como "Contato suspeito"). **Máscara ao digitar** `(13) 3878-2730` / `(13) 99705-2730` no verificador e nos campos de telefone dos formulários (aceita +55 e colagem, apagar funciona sobre a pontuação). Detecção sem apertar o botão. Menu **Central de segurança** (titular): todos os textos, ícones (16), cores, passos (adicionar, mover, remover), botões (ação: ligar, WhatsApp, denunciar, verificar outro, link, sem botão), sensibilidade de "parecido" (0 a 3) e prévia ao vivo com os mesmos componentes do site; salvar com controle de revisão, restaurar o padrão. Os números oficiais continuam vindo de Editar site.

Migração: tabela `sa_config` (esquema 29.4), idempotente, aplicada em Saúde. Sem migração o site usa os textos padrão e salvar é recusado (409). Reversão: `DROP TABLE sa_config; REPLACE INTO sa_meta VALUES('schema','29.3');` (o código anterior ignora a tabela).

Pendente: aprovação do escritório para os textos padrão (frases como "nunca pedimos PIX urgente" vieram da imagem de referência e são afirmação do escritório); validar em celular físico.

### V29.5 · Controle editorial *(entregue em código e testada localmente)*

Entregue: **conta do revisor** escolhida em lista de contas ativas (titular, administrador de emergência ou advogado); publicar ou agendar com revisor sem conta ativa é recusado (403); o servidor grava a **aprovação da versão exata** (hash de título, resumo, texto, revisor, inscrição e data); a página pública só mostra o crédito de revisão enquanto o conteúdo for o aprovado (matérias antigas sem aprovação gravada ficam como estavam). Sem mudança de esquema (campos dentro do conteúdo da matéria); reversão: restaurar os arquivos da V29.4. Também entregue: troca de números oficiais só é aceita com a confirmação conferida no servidor (números novos repetidos), com registro em Atividades; auditoria do painel em 320, 390 e 430 px nos 22 menus (sem rolagem horizontal, alvos de toque de 40 px ou mais, campos com rótulo, sem animação infinita com movimento reduzido, foco visível por Tab), com dois ajustes (ordenação de artigos e passos da Central de segurança). Pendente: teste com login real de advogado e de editor, leitor de tela e aparelho físico.

Revisor vinculado a uma conta ativa com perfil adequado; revisão aprovada refere-se à versão exata e alteração relevante exige nova revisão; troca de números oficiais com confirmação conferida em todos os pontos; acessibilidade do painel (movimento reduzido, teclado, contraste de 320 a 430 px). Aceite: revisor sem conta ativa não aprova; editor não publica.

### V29.6 · Conteúdo, SEO, velocidade e medição *(entregue em código e testada localmente)*

Entregue na parte 1: **Canais de WhatsApp por página** (pedido do responsável): número principal em Editar site (a troca vale em todo o site e em todos os links de WhatsApp), até 5 canais adicionais nomeados (por exemplo Vendas e Atendimento ao cliente) e regras que dizem em qual página ou grupo cada número aparece (a regra mais específica vence), tabela do resultado por página, números dos canais reconhecidos como oficiais no verificador, confirmação dos números no servidor e registro em Atividades. **Links e redirecionamentos:** relatório de links internos quebrados (inclusive com âncora), redirecionamentos editáveis no painel com prevenção de cadeias, ciclos e origens que ainda existem, e revisão de SEO por matéria e página (título, descrição, fonte, data de revisão). Usa a tabela `sa_config` da migração 29.4; sem a migração o painel mostra o aviso e salvar é recusado. Reversão: restaurar os arquivos da V29.5 (as linhas `channels` e `redirects` da tabela são ignoradas).

Parte 2 (migração **29.6**: tabela `sa_variants` e coluna `sa_inbox.qualification`; reversão: `DROP TABLE sa_variants; ALTER TABLE sa_inbox DROP COLUMN qualification; REPLACE INTO sa_meta VALUES('schema','29.4');`): **variantes de imagem** de 480 e 840 px com proporção 2:1 preservada (geradas no envio e em lote para as antigas, com `srcset` no site; sem GD na hospedagem o site segue com a imagem original); **revalidação do HTML público** com ETag e 304 (decisão: não há cache de HTML em arquivo, porque a contagem de visitas, o consentimento, a janela de comunicados e o nonce da CSP mudam por requisição; público anônimo usa `no-cache` + ETag, logado, painel, API e login seguem `no-store`); **PDF direto** do roteiro de cada área (`/atuacao/<área>.pdf`, A4, texto, sem dados pessoais, data da última alteração do conteúdo; a impressão continua); **qualificação do contato** com critério escrito pelo titular (campo vazio até o escritório definir) e **indicadores** de 30 dias contra os 30 anteriores com "Sem dados" quando o denominador é zero (não contam contatos marcados como teste ou equipe); **mapa de URLs** em lote (colar antigo;novo, com domínio completo) e CSV das páginas novas. Também entregue por pedido do responsável: **página de entrada do ambiente de teste** no lugar da janela do navegador.

Pendente: Lighthouse móvel, teste em aparelho físico e na HostGator, confirmação do escritório para o texto do PDF e para o critério de qualificação, e o mapa real de URLs do site atual (depende da lista de endereços antigos).

Checklist
- [ ] Relatório de **links quebrados** e painel de **redirecionamentos** com prevenção de ciclos.
- [ ] **Variantes menores** para imagens enviadas, com proporção preservada.
- [ ] **Cache do HTML público** testado com sessão, consentimento e CSP; painel e respostas privadas sempre sem cache; invalidação ao editar.
- [ ] **PDF direto** das listas por benefício (legível no celular, com data de revisão, sem dados pessoais), mantendo a impressão.
- [ ] **Qualificação do pedido** pela equipe (critério simples definido pelo escritório) e indicadores da tabela do plano, com "Sem dados" quando o denominador é zero.
- [ ] Revisão por página: título, descrição, canônica, compartilhamento, descrição de imagens, autor, fonte, data, dados estruturados.
- [ ] Mapa de URLs do site atual para as novas.

Aceite: após editar, a página pública reflete a mudança em tempo previsto; nenhum cabeçalho de cache vaza conteúdo privado; PDF abre e imprime em celular; indicadores não contam equipe, testes ou recusa de métricas.

Testes: Lighthouse móvel, `curl` de cabeçalhos por rota, Chromium com sessão, consentimento recusado e aceito.

### V31.0 · Pronto para publicar (antes numerado V30.0)

Checklist
- [ ] Todos os itens do bloco D do plano (acessos, restauração integral, formulário, antifraude, alertas, móvel, acessibilidade, desempenho) com evidência e responsável.
- [ ] Textos profissionais, contatos, privacidade e retenção aprovados. Conteúdo de teste separado.
- [ ] Inventário de páginas, mídia, usuários e pedidos; conferência de totais; 302 na homologação e 301 na produção.
- [ ] Domínio canônico escolhido, `www` decidido, e-mail preservado, plano de volta com pedidos recebidos durante a troca.
- [ ] Autorização expressa do titular. Só então: `live`, `origin`, Search Console.

Aceite: um roteiro de troca e volta ensaiado em cópia, assinado pelo titular e pelo responsável técnico.

**Entregue em 18/12/2026 (tests/prontidao31.test.js):** tela **Prontidão para publicar** (Administrador) com três grupos: conteúdo e dados do escritório (WhatsApp (13) 99705-2730, endereço e horário confirmados, texto antigo do endereço, e-mail público, advogados com OAB, áreas, ferramentas, artigos de teste no ar, privacidade), operação e segurança (backups, restauração, retenção, alerta, migração, segundo administrador, códigos de reserva, HTTPS) e decisões do escritório (domínio e www, e-mail do domínio, textos aprovados, identificação e termos, ensaio, autorização), cada uma registrada com data, autor e anotação. Botão Abrir leva à tela de correção; relatório imprimível. O roteiro de troca e volta está em ROTEIRO-PUBLICACAO.md. Nada nessa tela muda o site no ar, o DNS ou o config.php.

### V31.0 e seguintes

- **V31.0**: Central de ferramentas (glossário, documentos por benefício, perícias, guia de auxílio-acidente), integração piloto Guimoo, CSV/ICS mantidos, Search Console em leitura. Cada ferramenta tem página própria, revisor e processamento local no navegador.
- **V32+**: chat de pré-atendimento e simuladores **só** com decisão jurídica, piloto sem IA e validação formal. Meta Pixel, Clarity e API de Conversões continuam desligados.

## 3. Matriz de testes padrão (toda versão)

| Camada | O que rodar |
|---|---|
| Sintaxe | `php -l` em todos os arquivos |
| Pacote | `build.py` e `verificar.py` |
| Instalação nova | instalador no Apache local com banco vazio |
| Atualização | migração duas vezes, arquivos novos, login, dados preservados |
| Falha | usuário sem privilégio, banco ocupado, arquivo adulterado |
| Perfis | titular, reserva, editor, atendimento, advogado, anônimo |
| Navegador | Chromium em 320, 360, 390, 430, 768 e 1280 px, sem erros JS, sem rolagem horizontal |
| HostGator | repetir fluxos novos no subdomínio, sem ligar `live` |
| Dispositivo real | iPhone e Android, pelo responsável, com roteiro curto |

Cada entrega registra: ID, commit, ambiente, passos, esperado e observado, limitações, migração, reversão. Nada de dado pessoal ou segredo nas evidências.

## 4. Mapa dos itens do anexo do plano

| Versão | Itens |
|---|---|
| V28.2 | V23-01, V22-11, V24-01 (parte HostGator), V23-04 (e-mail) |
| V29.0 | V21-09, V22-12, V20-02 (reaberto: origem por página), V21-04 |
| V29.1 | V21-02 (ampliado), V21-03, V21-05 |
| V29.2 | V18-04 (lixeira de artigos), V21-06 (prazo de retorno editável) |
| V29.3 | V17-04 (destaque fixo e faixa antifraude), comunicados programados (novo) |
| V29.4 | Central de segurança configurável (novo) |
| V29.5 | V18-06, V22-09, V22-10, V22-13, V22-15 |
| V29.6 | V19-01 a V19-06, V20-03, Paralelo-01 |
| V30.0 | V23-03, V24-02, V24-01 (completo) |
| V31.0 | V20-05, V20-06, V21-10, Pós-V24-02 |
| V32+ | V21-11, Paralelo-03, Pós-V24-01, Pós-V24-03 |

V22-14 (fotos de equipe) segue fora do escopo.

## 5. O que depende do escritório

Textos jurídicos e prazos de retorno; identificação profissional, nomes e inscrições autorizados; critério de contato qualificado; política de retenção; e-mail de privacidade; endereço de estacionamento e acesso; decisão sobre domínio canônico; autorização para DNS e para a troca.
