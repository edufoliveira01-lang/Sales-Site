# Sales & Associados • V27

Pacote de homologação em PHP e MySQL • 16 de dezembro de 2026

**Não extraia o ZIP sobre o site atual.** A primeira instalação deve usar um subdomínio separado, com HTTPS, acesso restrito e um banco novo. Este pacote contém o conteúdo inicial do projeto V20 e as quatro imagens originais. Ele não contém senhas, solicitações de clientes, dados de produção ou edições salvas apenas no navegador.

## Atualização da V26 para V27

Faça uma cópia de segurança antes de atualizar a homologação. Substitua admin.html, site.css e filterNews.js dentro de sales-private. Preserve config.php e os demais dados. A V27 não exige alterações no banco da V26.

## Testar a V27

- Em Publicações, procure um título e escolha categoria, situação e ordem. Abra o artigo e use o botão Publicações para voltar à lista filtrada.
- Em Calendário, escolha um dia para ver a agenda e iniciar um rascunho. Confira também a navegação entre meses e o botão Hoje.
- Em Arquivados, confira os artigos retirados do blog. Em /noticias, combine busca e categoria e clique em Limpar filtros.
- A prévia privada simula as edições no navegador. Valide as permissões e a gravação no servidor separadamente na homologação.

## Atualização da V25 para V26

Em uma cópia de homologação, faça backup e atualize os arquivos privados preservando config.php. Nenhuma alteração de esquema é necessária a partir da V25. As contas e o conteúdo existente permanecem no banco. A prévia hospedada é uma simulação com dados locais.

## Testar a V26

- Em Publicações, abra Calendário. Selecione um dia ou navegue até janeiro e fevereiro de 2027 para ver as pautas propostas. Rascunhos começam às 10h de Brasília e a hora é editável. Somente a ação de salvar com a situação Agendado ou Publicado autoriza a exibição.
- Em uma matéria, preencha nome e OAB juntos para cada crédito que quiser divulgar. Confira a autorização e a inscrição antes da publicação. O sistema confere o formato e não consulta o cadastro da OAB. Informe a data quando identificar o revisor. A conta que autoriza a publicação fica no histórico privado e na atividade do painel. Essa confirmação não representa assinatura eletrônica do revisor.
- Em SEO, revise o texto do aviso ao fim das matérias. O aviso começa desativado. Quando ativado, vale para todo o blog. Para manter a assinatura institucional, deixe os créditos pessoais em branco.
- Em Seções da página inicial, abra Áreas de atuação. Cada área aceita um aviso de prazo de até 600 caracteres. Mantenha vazio até o escritório revisar o conteúdo. Não há cálculo de prazo.
- Foram testados os fluxos locais do calendário, pauta, créditos, validação de campos, histórico privado e avisos. O arquivo PLANO-EDITORIAL-V26.md reúne as seis sugestões.

## Atualização da V24 ou V24.1

Faça uma cópia antes de atualizar. Substitua os arquivos da pasta sales-private em homologação preservando config.php e dados existentes. Não há migração de banco para quem já usa V24 ou V24.1.

O relógio dos destaques continua durante a rolagem. Pausar ou ocultar a aba conserva o tempo restante. A troca manual continua pausando a reprodução. A opção de movimento reduzido desativa a reprodução inicial.

Em Seções da página inicial, edite Áreas de atuação. Cada linha da lista corresponde a um item marcável. É possível adicionar ou remover até 12 perguntas por área. As respostas ficam visíveis. As perguntas iniciais vêm no conteúdo padrão. Instalações que já salvaram o layout preservam suas edições e podem cadastrar as perguntas manualmente.

O visitante pode marcar os itens e usar Imprimir ou salvar em PDF. A seleção fica na tela, sem envio ao escritório. A disponibilidade do PDF depende da função de impressão do aparelho. Confira os textos antes da publicação.

## Ajuste visual V24.1

As preferências de estatísticas aparecem no fim da página, sem cobrir o conteúdo. A coleta continua desativada até o visitante permitir. Para atualizar a V24 basta substituir sales-private/site.css mantendo a nova data de modificação. O banco permanece igual.

## Como atualizar em ambiente de testes

Faça uma cópia do banco e dos arquivos e trabalhe num clone isolado. Suspenda o acesso durante a atualização. Preserve config.php e a mídia. Execute uma única vez no banco de teste os arquivos da pasta sales-private indicados abaixo, da esquerda para a direita.

| Origem | Scripts |
|---|---|
| Banco vazio | schema.sql |
| V23 | atualizar-V23.sql |
| V22 | atualizar-V22.sql → atualizar-V23.sql |
| V21 | atualizar-V21.sql → atualizar-V22.sql → atualizar-V23.sql |

Atualize os arquivos privados e públicos, incluindo as oito imagens menores. Acrescente as opções novas do config.example.php sem substituir credenciais. Em falha, restaure banco e arquivos juntos. Use dados fictícios até concluir a homologação.

## Novidades da V24

- Em Artigos, abra uma publicação e selecione Editor visual. Edite os blocos e use + Imagem para escolher na biblioteca. Descreva a imagem e confira a ordem em Ler formatado. A aba Texto mantém a sintaxe de formatação. O limite é de 12 imagens internas. Use até seis etiquetas separadas por vírgula.
- Duplicar cria uma cópia editável. Salve o rascunho antes de sair. Em Arquivados, abra a matéria e restaure como rascunho para revisão. O arquivamento é reversível.
- Em Pedidos, a administração pode exportar todos os resultados filtrados para CSV, inclusive os de outras páginas. O arquivo contém dados pessoais. Restrinja o acesso e exclua quando a finalidade terminar. As notas ficam fora da exportação. Para um retorno em aberto, baixe o ICS de 15 minutos e importe no calendário. O horário segue Brasília e o arquivo omite nome, telefone e assunto. Mudanças posteriores exigem ajuste manual no calendário.
- Em config.php, campaigns começa vazio. Um exemplo de configuração é `'campaigns'=>['meta/cpc/c01'],` com o link `/?utm_source=meta&utm_medium=cpc&utm_campaign=c01`. Use códigos neutros sem nomes, diagnósticos ou identificadores de pessoas. Aceitam-se letras minúsculas sem acento, números, hífen e sublinhado. Limites de 25, 25 e 40 caracteres. A medição depende do domínio oficial, live ativo, visitante externo e consentimento renovado.
- O último conjunto UTM autorizado vale por 30 minutos. Nova visita com o mesmo código renova o prazo sem duplicar a entrada. Uma combinação desconhecida ou incompleta limpa a associação. Uma visita sem parâmetros mantém o código até expirar. Recusar interrompe a coleta. Os totais diários usam a data de cada evento, inclusive quando o pedido cai no dia seguinte à entrada. Em Estatísticas compare períodos de 7 ou 30 dias. Os dados da prévia privada são fictícios.
- A agenda e o CSV são arquivos para importação manual. Não há sincronização de serviços externos. O pacote não altera a hospedagem em uso.

## Novidades da V23

- Em Artigos, abra uma matéria, confira os avisos de SEO e preencha a referência editorial quando houver fonte verificada. O link aceita HTTPS em subdomínios gov.br, jus.br e leg.br. A data é opcional. A edição não altera automaticamente a data de revisão. Na página inicial, apenas as perguntas ativas entram nos dados estruturados.
- Para migrar links antigos, preencha redirects no config.php privado. Exemplo fictício de entrada em PHP, `'redirects'=>['/blog-antigo'=>'/noticias'],` . Use caminhos internos, sem parâmetros. O destino deve existir entre as rotas publicadas. Teste a resposta 302 antes de habilitar o 301 definitivo em produção. O mapa de URLs do site atual ainda precisa ser levantado.
- Em uma área de atuação, faça as três escolhas. O WhatsApp abre uma mensagem editável. Pelo site, apenas modalidade e período seguem para o formulário. Esse caminho evita registrar o benefício junto do telefone. O pedido é uma solicitação, sujeita a confirmação pela equipe. Atendimentos presenciais em Praia Grande.
- Em Solicitações, use Editar acompanhamento. O horário é de Brasília. Filtre seus pedidos e retornos atrasados. O alerta é interno, atualizado ao carregar a lista. Não há envio de lembretes ou sincronização com agenda externa. Se outra pessoa alterar o mesmo registro, a gravação será recusada. Atualize e confira os dados antes de repetir.
- Em Estatísticas, os totais de ações são agrupados por dia, página e tipo. O envio aparece na página inicial e o clique de triagem na área de origem. A V23 solicita uma nova escolha de estatísticas. O ambiente de testes e a equipe autenticada ficam fora da contagem. A V24 acrescenta campanhas autorizadas.
- Confira novamente os itens alterados da lista. A migração conserva as marcações anteriores e permite reabri-las. O arquivo CHECKLIST-V27.md segue as etapas do relatório original. A numeração do pacote indica a entrega, sem declarar concluída a etapa de hospedagem do relatório.

## Acesso, privacidade e manutenção

- Prontidão para publicar (V31.0): no painel do Administrador, a tela confere o que está pronto para a troca pelo endereço oficial e registra as decisões do escritório. A troca segue ROTEIRO-PUBLICACAO.md, só com autorização expressa do titular.
- Acesso ao painel (V30.8): entrada em 2 passos, primeiro e-mail e senha, depois o código de 6 números do aplicativo autenticador de cada pessoa. A ativação e a troca de celular mostram um QR code (biblioteca qrcode-generator, MIT, servida pelo próprio site) e a chave em texto. O acesso dura até 12 horas (2 horas sem uso); marcando "manter conectado neste aparelho" dura até 30 dias (7 dias sem uso). As sessões ficam em sales-private/sessoes (criada sozinha, permissão 0700). Em **Minha conta** (menu ou toque na foto do perfil) a pessoa troca a senha, troca o celular, gera oito códigos de reserva e desconecta aparelhos. /conta leva para essa tela. Guarde os códigos fora do servidor, separados da senha. Para recuperar pelo endereço /recuperar, use um código de reserva e a senha ou um código atual do autenticador. Cadastre nova senha e novo autenticador. A recuperação invalida as sessões e os códigos de reserva anteriores. Gere novos códigos. Sem os fatores necessários, o fluxo automático fica indisponível.
- O titular pode convidar um administrador de reserva em Equipe. É uma conta privilegiada. Teste a ativação e o acesso individual antes de depender dela.
- Abra Checklist do projeto como administrador. Filtre por etapa ou situação. Registrar ou reabrir uma conferência altera o registro no banco. A avaliação técnica é a da entrega e está também em CHECKLIST-V27.md.
- Configure privacy_email e revise /privacidade, as preferências de estatísticas e o texto de retenção com o escritório. Valide identificação profissional, publicidade, conteúdo e canais oficiais antes da publicação.
- Para cópias, defina public_dir com o caminho absoluto da pasta pública do subdomínio se diferente da pasta public_html irmã. Use backup_dir para uma pasta gravável privada e backup_key_file para um arquivo privado em outra pasta com chave aleatória exclusiva de pelo menos 32 caracteres. Proteja a chave e guarde uma segunda via segura fora da hospedagem.
- No terminal ou agendador, execute `php /home/CONTA/sales-private/maintenance.php backup` ajustando os caminhos da conta e do PHP. Confira o resultado antes de agendar diariamente e monitore as falhas. São mantidos 14 arquivos por padrão. A cópia .sales de até 64 MB cobre conteúdo, histórico e mídia. Contas, pedidos, conferências e estatísticas dependem da cópia separada do banco. Teste a restauração e mantenha outra cópia fora do servidor.
- A exclusão de pedidos vem desligada. Após definir retention_days em dias, execute `php /home/CONTA/sales-private/maintenance.php review` para contar os pedidos elegíveis. Somente concluídos com data de encerramento registrada entram na contagem. Reabrir reinicia o ciclo. Registros antigos sem data precisam de revisão manual. O comando `php /home/CONTA/sales-private/maintenance.php cleanup` limpa sessões e limites vencidos e só exclui pedidos elegíveis com purge_enabled em true e prazo positivo. Avalie retenções obrigatórias e cópias anteriores antes de ativar e agendar essa rotina.

## Pedido confiável e migração assistida (V29.0, parte 1)

- **Sem duplicidade.** O formulário envia um código único por pedido; repetir o envio (toque duplo, recarga, nova tentativa após erro) cria um único registro.
- **Origem preservada.** O pedido guarda a página onde o visitante começou (por exemplo uma área de atuação), validada contra as rotas publicadas. A origem fica só na aba do navegador (sessionStorage) até o envio; não há cookie nem dado pessoal.
- **Alerta com estado e reenvio.** Cada pedido registra se o alerta foi enviado, falhou ou se não há e-mail configurado. No painel, um pedido com alerta falho mostra o aviso e o botão **Reenviar alerta**. Pedidos novos há mais de 24 h ganham a marca "Novo há mais de 24 h".
- **Migração de banco assistida.** O código da V29.0 funciona também antes da migração (modo compatível), então o envio automático por FTP não derruba o site. Depois do envio, abra **Saúde**: se houver migração pendente, informe o código do autenticador e confirme que tem uma cópia recente (o painel dispensa a confirmação se houver `dbbackup` verificado nas últimas 48 h). A migração só acrescenta colunas, confere cada passo antes de aplicar e pode ser repetida. Alternativa manual: `atualizar-V29.0.sql`, uma única vez, depois de um backup. Instalações novas já nascem no esquema 29.0.
- **Reversão.** Restaurar os arquivos da V28.4: o código antigo ignora as colunas novas. Para remover as colunas, só depois de um backup, use `DROP INDEX sa_token` e `ALTER TABLE sa_inbox DROP COLUMN origin, DROP COLUMN token, DROP COLUMN alert`, e `REPLACE INTO sa_meta VALUES('schema','28.1')`.

## Comunicados programados (V29.3)

Menu **Comunicados** (titular): cria avisos que aparecem no site como **pop-up central**, **faixa no topo** ou **cartão no canto**, com quatro tipos (informação, atenção, advertência, urgente/antifraude) que usam ícone e cor dentro da identidade azul-marinho e dourado. Cada comunicado define: título e texto (negrito, itálico e links seguros; sem HTML livre; até 600 caracteres e 6 linhas), botão opcional (WhatsApp oficial, telefone, página do site ou link https), **início e fim** (horário de Brasília), **quando aparece** (ao carregar, após N segundos ou após rolar N%), **por quanto tempo** fica (até fechar ou fecha sozinho após N segundos, pausando com o mouse ou o teclado sobre ele), **frequência** (a cada página, uma vez por visita, uma vez a cada N dias ou uma única vez; a escolha de fechar fica só no navegador do visitante), **onde** (todas as páginas, início, áreas, blog, páginas criadas ou endereços escolhidos), **aparelho** (todos, celular ou computador), dias da semana, faixa de horário e prioridade (um pop-up, uma faixa e um cartão por vez; vence a maior prioridade). Ações: editar, pausar, duplicar, **Testar agora** (abre o site mostrando o comunicado na hora, só para quem está logado), excluir. O servidor decide o que está no ar (datas, dias, horários e páginas) e entrega o conteúdo já escapado; o navegador cuida de atraso, frequência, aparelho e fechamento. Acessibilidade: diálogo modal com foco gerenciado, fecha com Esc e com botão de 44 px, texto legível, sem animação quando o aparelho pede movimento reduzido. Sem rastreador. Migração 29.3 (tabela `sa_notices`): aplicar em Saúde; antes dela a tela avisa e o site funciona sem comunicados. Reversão: `DROP TABLE sa_notices` e `REPLACE INTO sa_meta VALUES('schema','29.2')`, depois de um backup. Testes: `tests/comunicados.test.js` e `tests/painel-navegacao.test.js`. **Revisão jurídica:** advertências, prazos e qualquer texto de comunicado precisam da aprovação do escritório antes de ir ao ar.

## Central de segurança configurável (V29.4)

No site, o verificador de número aplica máscara enquanto o visitante digita e reage ao resultado: **verde** para canal oficial (selo, número, botão "Ligar para confirmar") e **vermelho** para número parecido ou desconhecido (alerta, passos e botões "Ligar para o escritório" e "Denunciar"). Menu **Central de segurança** (titular): edita todos os textos, ícones, cores, passos e botões, com prévia ao vivo e "Restaurar o padrão". Os números oficiais vêm de Editar site. Exige a migração 29.4 em **Saúde** (tabela `sa_config`); sem ela o site usa os textos padrão. Os textos padrão afirmam coisas em nome do escritório: o advogado responsável deve aprová-los. Testes: `tests/verify29.test.js` (núcleo, sem navegador) e `tests/verificador29.test.js` (painel e site, ambiente de teste).

## Revisor vinculado a conta (V29.5)

Ao publicar ou agendar uma matéria com revisão, escolha em **Conta do revisor** uma conta ativa de titular, administrador de emergência ou advogado; sem isso a publicação é recusada. O servidor guarda a aprovação da versão exata: se o conteúdo mudar depois, o crédito de revisão deixa de aparecer no site até nova confirmação ao publicar. Troca de WhatsApp, fixo ou outros canais exige confirmação com os números novos e fica registrada em Atividades. Testes: `tests/editorial29.test.js`, `tests/canais29.test.js` e `tests/acessibilidade29.test.js` (painel em 320, 390 e 430 px).

## Canais de WhatsApp por página, links e redirecionamentos (V29.6)

Menu **Canais de WhatsApp** (titular): o número principal continua em Editar site e vale em todo o site, inclusive nos links `wa.me`. Cadastre até 5 canais adicionais (ex.: Vendas, Atendimento ao cliente) e regras de página ou grupo; sem regra a página usa o principal. A tabela mostra o número de cada página antes de salvar. Também há regra por palavra no endereço (ex.: `contato`): vale para qualquer página cujo endereço contenha a palavra, nunca para a página inicial; é a menos específica (página escolhida e grupo vencem). Os números dos canais também são reconhecidos como oficiais no verificador. Menu **Links e redirecionamentos**: links internos quebrados, redirecionamentos de endereços antigos (destino precisa existir; cadeias e ciclos são recusados) e revisão de SEO por página. Ambos usam a migração 29.4. Testes: `tests/canais-whatsapp29.test.js` e `tests/links29.test.js`.

## Página de entrada do ambiente de teste

Em **Atendimento › Acesso ao endereço de teste** o titular define um código de acesso. O visitante passa a ver uma página de entrada com a identidade do escritório (em vez da janela cinza do navegador) e digita o código; o cookie vale 30 dias. Para usar, desative a **Privacidade de diretório** do cPanel para o endereço. Nunca vale no domínio oficial. Se perder o código: coloque `'gate_off'=>true` no config.php (desliga a página) e defina outro código no painel. Teste: `tests/acesso-teste29.test.js`.

## Imagens, revalidação, PDF, indicadores e mapa de URLs (V29.6, migração 29.6)

- **Imagens:** envios novos geram versões de 480 e 840 px; em **Links e redirecionamentos › Imagens otimizadas** gere as versões das imagens antigas (depois de restaurar um backup, repita). Sem a biblioteca GD o site usa só a imagem original.
- **Revalidação:** páginas públicas anônimas respondem com ETag e 304; páginas de quem está logado, painel, API e login nunca ficam em cache. Mudanças aparecem na hora.
- **PDF:** cada área tem o botão "Baixar o roteiro em PDF" (`/atuacao/<área>.pdf`). O texto final ("não substitui a orientação do advogado") precisa de aprovação do escritório.
- **Indicadores:** em **Atendimento**, escreva o critério de contato qualificado; em cada pedido, marque Qualificado, Não qualificado ou Teste/equipe. O painel compara 30 dias com os 30 anteriores e mostra "Sem dados" quando não há base.
- **Mapa de URLs:** em **Links e redirecionamentos**, cole `antigo;novo` por linha. Testes: `tests/variantes29`, `cache29`, `indicadores29`, `links29`.

## Dados do escritório (V29.7)

Menu **Dados do escritório** (titular): e-mail público (Contato e Canais oficiais) e advogados identificados. Cada pessoa **só aparece no site quando a OAB estiver preenchida** (UF e número); sem ela o nome fica guardado e não é publicado. Não há fotos. Horário e endereço continuam em Editar site (padrão novo: segunda a sexta, das 9h às 17h30; sábado fechado). Teste: `tests/escritorio29.test.js`.

## Página O escritório e destaque fixo (V29.8)

`/escritorio` reúne o texto da seção "Nossa história" (editável em Seções), os advogados com OAB preenchida (Dados do escritório), endereço, horário, telefone, WhatsApp, e-mail, mapa e as áreas de atuação; só existe enquanto a seção do escritório estiver ligada. Entra no sitemap, na busca e nos Canais de WhatsApp; o menu pode apontar para ela. Em **Destaques**, "Destaque fixo" mostra só o primeiro destaque, sem troca automática nem controles. Sem fotos: a regra do projeto só permite imagens autorizadas pelo escritório. Observação: o rodapé já tinha um campo de e-mail em Menus e rodapé; use um só e-mail para não divergir.

## Conteúdo completo das áreas (V29.9)

Em Seções › Áreas de atuação › Editar, cada área tem **Conteúdo completo** (use `##` e `-`), **Fontes oficiais** (`Nome | https://…` de gov.br, jus.br ou leg.br; até 8), **Publicar?** e **Data da revisão**. Sem texto, data e fontes válidas, a publicação é recusada; com "Não (rascunho)" nada aparece. No site o texto surge em "Entenda o tema", com "Conteúdo revisado em" e a lista de fontes. O roteiro para o advogado está em `ROTEIRO-CONTEUDO-AREAS.md`. Teste: `tests/areas29.test.js`.

## Relatos e relatório completo no Checklist do projeto (V29.9.1)

Em cada item do **Checklist do projeto** há **Relatar**: resultado (funcionou, com problema, dúvida ou sugestão), onde testou (computador, celular, ambos) e uma descrição (obrigatória para problema e dúvida; até 1.000 caracteres; não inclua senhas, CPF ou dados de clientes). Cada relato guarda autor, data e versão do sistema, aparece no item (**Ver relatos**) e pode ser removido. O filtro "Apenas com problema ou dúvida relatados" mostra só o que precisa de atenção. Ao final da página, **Gerar relatório completo** abre uma página para imprimir ou salvar em PDF (resumo, problemas, dúvidas e todos os itens); há também **Baixar em texto (.md)** e **Copiar resumo**. Os relatos usam a tabela `sa_config` da migração 29.4. Teste: `tests/checklist29.test.js`.

## Ferramentas previdenciárias (V30.0 e V30.3)

Menu **Ferramentas** (titular): quatro cartões (prazo do benefício negado, teste de auxílio-acidente, renda por pessoa do BPC e calculadora de tempo de contribuição com leitura local de CNIS). O sistema traz as regras e os textos prontos como **proposta versionada**; o titular clica em **Aprovar e colocar no ar** depois que o advogado revisar (a data de hoje é registrada) e usa **Ajustar textos e números** só se for preciso. Quando uma versão nova do pacote chega com a atualização do sistema, o cartão mostra **Atualização disponível**: **Atualizar e aprovar** ou **Atualizar sem ligar**. No ar, ficam em `/ferramentas` e `/ferramentas/<nome>`, no sitemap, na busca e no rodapé de Contato. O cálculo é feito no aparelho do visitante: nada é enviado; o botão de WhatsApp leva só o nome da ferramenta e a categoria do resultado. Testes: `tests/tools30.test.js`, `tests/ferramentas30.test.js` e `tests/calculadora30.test.js`.

## Operação: backup, restauração, retenção e emergência (V30.2)

Roteiro completo em `OPERACAO-BACKUP.md`: pastas e chave fora da área pública, `config.php` (`backup_dir`, `backup_key_file`, `restore_test_db`), quatro tarefas de cron (backup do banco, backup do conteúdo, manutenção e **teste de restauração mensal** com `maintenance.php dbtest`), cópia externa cifrada, restauração real, retenção definida em **Atendimento** e acesso de emergência com códigos de reserva. Saúde mostra o último backup, o último teste de restauração, o prazo de retenção e quantos pedidos já passaram dele.

## Calculadora de tempo de contribuição e leitura de CNIS (V30.3)

Em **Ferramentas**, a calculadora tem os parâmetros de cada grupo (mulher e homem), a data de referência da regra de transição, os indicadores do CNIS e a chave "Permitir a leitura do CNIS". O botão **Carregar proposta de regras do protótipo** preenche tudo para revisão; o advogado confere cada número, informa a data da revisão e só então liga. O leitor de PDF (pdf.js) vem no pacote e funciona no aparelho do visitante: o arquivo não é enviado. **Pendente:** validar com um CNIS real. Testes: `tests/tools30.test.js` (núcleo, 61) e `tests/calculadora30.test.js` (painel, site e PDFs fictícios, 34).

## Medição no ambiente de teste (V29.2.1)

Para validar as ferramentas de verdade antes da troca de domínio, a **medição** (visitas, cliques em WhatsApp, telefone e mapa, triagem, campanhas UTM e pedidos por origem) pode ficar ligada em um endereço de teste. Ela é independente da **indexação**, que continua bloqueada fora do domínio oficial (`noindex`, sem sitemap). Liga-se em **Atendimento > Medição de visitas neste endereço de teste** ou com `'measure'=>true` no `config.php`. Regras que continuam valendo: só conta visitante que aceitou as estatísticas, não conta quem está logado no painel (teste em outra janela, sem login), nem robôs, nem endereços com `?teste`. Para testar campanhas, cadastre o código em `campaigns` no `config.php` (exemplo `'campaigns'=>['meta/cpc/c01']`) e abra o site com `?utm_source=meta&utm_medium=cpc&utm_campaign=c01`. O selo do cabeçalho mostra "Homologação · medição ativa" (para esconder só o selo, `'staging_badge'=>false` no `config.php`; não é recomendado, pois o selo lembra que o endereço não é o oficial). Antes da publicação, confira se os números de teste devem ser descartados.

## Painel autônomo, parte 1 (V29.2)

- **Atendimento** (titular): define a frase de prazo de retorno mostrada ao visitante na confirmação do pedido. Escreva só o que a equipe cumpre. Até 160 caracteres, sem quebra de linha nem `<` `>`; vazio usa a mensagem padrão. A frase é gravada na tabela `sa_settings` e sempre escapada no site.
- **Lixeira de artigos**: em um artigo, **Mover para a lixeira** (titular). Na aba **Lixeira** de Publicações, **Restaurar como rascunho** ou **Excluir definitivamente** (só titular, com confirmação e registro em Atividades). A exclusão definitiva apaga o texto e todo o histórico do artigo; as imagens da biblioteca não são afetadas. Artigos na lixeira saem do site, do mapa e da busca. Páginas continuam só com arquivo.
- **Ajuda** no menu, com o guia rápido de cada perfil, e o selo **Ambiente de teste** no cabeçalho enquanto `live` estiver desligado.
- **Migração 29.2** (tabela `sa_settings`): aplicar em Saúde. Antes dela tudo funciona; só a tela Atendimento avisa que precisa da migração. Alternativa manual: `atualizar-V29.2.sql`. Reversão: `DROP TABLE sa_settings` e `REPLACE INTO sa_meta VALUES('schema','29.1')`, depois de um backup.

## Correção do menu Páginas (V29.1.1)

Ao abrir **Páginas** a partir de telas sem o elemento `.row` (Saúde, Estatísticas, Equipe, Atividades, Backups, Editar site e outras), o painel mostrava `Cannot read properties of null (reading 'insertAdjacentHTML')`. A lista de rascunhos recuperáveis era inserida na tela anterior, antes de a nova ser desenhada. Agora é inserida depois, com verificação. Teste de regressão: `tests/painel-navegacao.test.js` percorre todas as transições entre menus (306 no teste local, 0 erros).

## Triagem ampliada (V29.1)

O guia de contato das páginas de área ganhou a quarta pergunta, opcional: situação com o INSS (prefiro não informar, ainda não fiz o pedido, fiz e aguardo, pedido negado, benefício suspenso ou cortado, não sei). Em negativa ou suspensão aparece a data da decisão, opcional, com "Não sei a data"; data futura é recusada. A mensagem do WhatsApp inclui só a situação, **nunca a data**; a data fica na aba do navegador (sessionStorage) e só é enviada se o visitante solicitar retorno pelo formulário, que também traz os dois campos opcionais. O pedido guarda situação e data da decisão (regras do servidor: lista fixa, data válida, não futura, até 15 anos; a data só vale para negativa ou suspensão; contato suspeito ignora os dois campos). Eventos medidos: **Triagem iniciada** (primeira resposta no guia) e **Triagem concluída** (clique em Revisar no WhatsApp ou Solicitar retorno depois do guia), uma vez por visita e somente com consentimento. O painel mostra situação e data em cada pedido, inclui as colunas no CSV e conta os filtros ativos com o botão Limpar filtros. O aviso de privacidade foi atualizado. **Migração 29.1:** depois do envio, aplique em Saúde (ou `atualizar-V29.1.sql`); antes dela o formulário continua funcionando sem os dois campos. Reversão: `ALTER TABLE sa_inbox DROP COLUMN situation, DROP COLUMN decision_date` e `REPLACE INTO sa_meta VALUES('schema','29.0')`, depois de um backup. **Revisão jurídica:** os textos das opções e o aviso de privacidade precisam da aprovação do escritório.

## Editor de artigos (V28.3 e V28.4)

A partir da V28.4 a aba **Escrever** é um editor formatado: títulos, listas, negrito, destaque, links, avisos e imagens aparecem já formatados enquanto você escreve, sem símbolos de marcação. Por baixo, o texto continua gravado na marcação simples (compatível com os artigos antigos). O botão **Mostrar marcação (avançado)**, abaixo do editor, abre o texto bruto e volta. Colar sempre entra como texto simples (a formatação de outros programas não é trazida). O desfazer e refazer têm histórico próprio (Ctrl+Z, Ctrl+Y). A caixa de aviso termina com Enter no fim da linha. Imagens entram pelo botão de imagem, com escolha da biblioteca e descrição obrigatória. O interpretador de formatação aceita sobreposição (negrito com parte em itálico). Limite: o editor reescreve a marcação ao editar; linhas em branco extras e quebras de linha dentro de um parágrafo não são preservadas.

Em Publicações, o campo Texto tem uma barra com ícones próprios: estilo do parágrafo (Parágrafo, Título 2, Título 3, Citação, Aviso), negrito, itálico, sublinhado, riscado, destaque, link, lista com marcadores e numerada, caixa de aviso, alinhamento (esquerda, centro, direita, justificado), linha divisória, imagem, limpar formatação, desfazer e refazer. Atalhos: Ctrl+B, Ctrl+I, Ctrl+U, Ctrl+K, Ctrl+Z, Ctrl+Y. O Editor visual (blocos) tem a mesma barra para os destaques e seletores de tipo e alinhamento por bloco. Cores e fontes seguem a identidade definida em Aparência, por escolha de projeto.

O texto continua sendo salvo como marcação simples, compatível com os artigos antigos (conferido: a saída dos 8 conteúdos existentes ficou idêntica). Novos marcadores: `__sublinhado__`, `~~riscado~~`, `==destaque==`, `[texto](endereço)`, `### Título 3`, `1. lista numerada`, `!! aviso`, `---` divisor e `{c}`, `{r}`, `{j}` no início da linha para centralizar, alinhar à direita e justificar. Links aceitam apenas https, e-mail, telefone e caminhos do próprio site; qualquer outra coisa (por exemplo `javascript:`) aparece como texto. Testes: `node tests/editor28.test.js`, `node tests/inline28.test.js` (paridade PHP e JavaScript) e `php tests/render28.test.php`.

## Saúde do sistema (V28.2)

No painel, menu **Saúde** (somente titular e administrador de emergência): versão e commit instalados, versão do esquema do banco (avisa se há migração pendente), PHP e extensões, limites do servidor, HTTPS, modo (homologação ou oficial), alerta de e-mail, último backup de conteúdo e do banco (alerta após 36 h sem execução), retenção e presença da `secret_key`. O botão **Enviar e-mail de teste** usa `notify` e `mail_from` e não cria pedido; limite de 5 testes por hora. A tela não mostra senhas, chaves nem o endereço completo de e-mail. O arquivo `VERSAO.txt`, gravado pelo envio automático, informa o commit; em instalação manual a tela indica "sem VERSAO.txt".

## Backup do banco (V28.1)

Complementa a cópia `.sales`, que não cobre contas, pedidos, estatísticas nem conferências. Requer `backup_dir` e `backup_key_file` no config.php, ambos fora da pasta pública e em pastas diferentes. O arquivo gerado (`sales-db-AAAAMMDD-HHMMSS-xxxxxxxx.dbenc`) é compactado e cifrado com AES-256-GCM, usando a chave do arquivo indicado. Contém hashes de senha, segredos do autenticador e dados pessoais dos pedidos: trate como sensível e guarde uma cópia **fora da hospedagem**.

- Gerar: `php /home/CONTA/sales-XXXX/maintenance.php dbbackup`. Ele verifica o arquivo ao final. Mantém `keep_backups` cópias (14 por padrão).
- Restaurar: `php maintenance.php dbrestore ARQUIVO [banco]`. Só aceita banco **sem tabelas sa_** e valida o arquivo inteiro antes de gravar qualquer coisa. Arquivo adulterado, truncado ou chave errada são recusados sem alterar o banco. Para restaurar sobre um banco em uso, primeiro crie um banco novo (cPanel), restaure nele e aponte o dsn do config.php. O usuário do banco precisa ter privilégios nele.
- Cron (cPanel > Trabalhos Cron), por exemplo diariamente: `/opt/cpanel/ea-php83/root/usr/bin/php /home/CONTA/sales-XXXX/maintenance.php dbbackup`. Confirme o caminho do PHP na conta e teste uma execução manual antes de agendar. Combine com `backup` (conteúdo e mídia).
- Limite: a leitura usa streaming, mas a verificação final decifra o arquivo inteiro. Em bancos muito grandes (imagens), confira o tempo de execução do CLI.

## 1. Preparar o teste em uma instalação nova

1. Faça e confira uma cópia recuperável do site atual, do banco, dos redirecionamentos e dos registros DNS, incluindo os de e-mail. Anote qual pasta atende o domínio oficial.
2. No cPanel, confira a disponibilidade de PHP 8.2 ou superior com PDO MySQL, mbstring, OpenSSL, sessões e funções de imagem, banco MySQL com InnoDB e utf8mb4 e reescrita de URLs pelo Apache. Confira o limite de requisição acima de 1,25 MB, o tamanho máximo de pacote do banco acima de 2 MB e os limites de memória e duração de requisição, especialmente para importar cópias grandes. Não há processo Node.js no servidor.
3. Crie um endereço de homologação com pasta própria. Exemplo de pasta pública em uma conta com diretórios independentes é /home/CONTA/teste. Proteja o diretório com senha no painel da hospedagem e confira o certificado. O bloqueio de indexação sozinho não impede visitas.
4. Crie um banco vazio e um usuário dedicado com privilégios apenas nesse banco. Selecione o banco novo no phpMyAdmin e importe sales-private/schema.sql uma única vez. Confira as doze tabelas sa_. Guarde os nomes completos com os prefixos da conta.
5. Descompacte localmente. Envie a pasta sales-private para fora de todas as raízes públicas, por exemplo /home/CONTA/sales-private. Envie somente o conteúdo de public_html, inclusive .htaccess e media, para a pasta do subdomínio. Ative a exibição de arquivos ocultos. Os dois diretórios devem ser irmãos. Se a conta exigir outra estrutura, ajuste a constante BASE em index.php para o caminho absoluto privado, com barra final. Não coloque a pasta privada dentro de public_html. Não envie o ZIP nem este guia à pasta pública.
6. Na pasta privada, copie config.example.php para config.php. Preencha origin com a URL HTTPS exata do subdomínio, sem caminho, dsn com o servidor e o banco, user e password com as credenciais do banco e admin com o e-mail do responsável em minúsculas. Em setup use uma chave aleatória de uso único gerada em um gerenciador de senhas, com pelo menos 40 caracteres alfanuméricos. Mantenha live e import em false e notify vazio. Restrinja a leitura do arquivo à conta que executa PHP. Mantenha o relógio do aparelho sincronizado.
7. Acesse /ativar pelo subdomínio. Informe o e-mail e a chave da configuração. Cadastre a chave TOTP exibida no aplicativo autenticador, usando código de seis dígitos por tempo. Defina uma senha exclusiva e confirme com o código. Guarde uma cópia segura da chave TOTP separada da senha. Esvazie setup no arquivo privado logo após a ativação. Saia e entre por /login com um código novo. Acesse /admin.
8. Em Equipe, use contas individuais. O painel mostra o convite uma vez. Entregue-o por canal privado e confirme com a pessoa. O convite expira em 24 horas. A pessoa acessa /ativar com o próprio e-mail e o convite. Para substituir um convite, revogue o cadastro e crie outro. Em Minha conta, gere e guarde os códigos de reserva antes de sair.

## 2. Importação opcional

Para uma instalação nova, pule esta seção. Para migrar, faça esta etapa antes de editar ou enviar imagens e antes de simular contatos.

1. Na origem autenticada, use Backups para gerar e conferir uma cópia .sales v1 do projeto V20, V21 ou V22, sem solicitações pessoais. A cópia local do modo de teste sem login não alimenta essa exportação. O site antigo em outro sistema também não está nessa cópia.
2. Trabalhe em um banco recém-instalado, apenas com a conta administrativa ativada. Coloque o arquivo como sales-private/migracao.sales. Ative import apenas durante esta etapa, com live em false. Acesse /importar com a sessão de administrador. Informe a senha da cópia. A operação recusa banco com revisões, imagens enviadas ou pedidos. O limite do formato é 64 MB e o limite efetivo depende da memória disponível.
3. Confira os totais devolvidos e abra o painel novamente. Desative import, retire migracao.sales do servidor e guarde a cópia protegida fora da hospedagem. A importação inclui os textos, menus, capas enviadas, histórico e situações editoriais. As quatro imagens básicas vêm no pacote. Dados iniciais sem revisão passam a ter uma revisão de base. Contas, pedidos de atendimento, estatísticas e atividades antigas ficam de fora. Não carregue cópias de origem desconhecida.
4. Se houver erro, registre a mensagem e verifique a configuração antes de tentar novamente. Não apague o banco existente. Para repetir o ensaio com segurança, use outro banco vazio.

## 3. Conferência na hospedagem

- Teste /, /noticias, uma matéria, uma área de atuação, /buscar, /privacidade, /robots.txt e /sitemap.xml. Verifique se o subdomínio envia X-Robots-Tag com noindex. A área restrita deve pedir login mesmo com o parâmetro teste=1.
- No celular e computador, confira o menu, o carrossel, as etapas do atendimento, a faixa de segurança, o verificador e o número oficial (13) 99705-2730. Confira endereço, fixo, horários, responsáveis e textos jurídicos com o escritório.
- Crie uma página e uma matéria de teste. Teste prévia, publicação, agendamento no horário de Brasília, arquivamento e restauração. Confira uma imagem enviada, corte, logo, paleta e links das redes sociais. Valide as permissões com contas diferentes.
- Faça um pedido fictício e confirme a entrada no painel. Se desejar alertas, configure notify com um endereço autorizado e confira a entrega real. O envio usa mail() do servidor. As mensagens de aviso não levam os dados do cliente. A homologação não registra visitas públicas nas estatísticas.
- Confirme que o conteúdo privado fica inacessível por URL. Proteja também os backups do banco, que incluem credenciais derivadas, chaves dos autenticadores e eventuais dados dos pedidos. Mantenha uma rotina separada de backup e teste de recuperação do banco e dos arquivos privados. A cópia .sales cobre apenas parte desses dados.
- Se / abrir e as páginas internas retornarem 404, confira .htaccess e a reescrita de URLs. Se ocorrer erro 500, verifique o registro PHP, permissões, extensões e as diretivas permitidas pelo servidor. Erro 421 indica divergência entre o endereço configurado e o acessado. O aplicativo espera HTTPS reconhecido pelo servidor. Não desative a verificação para contornar erros.

## 4. Publicação posterior

Após validação e autorização, prepare a instalação definitiva sem os testes. Não aponte a pasta pública para a pasta privada. Escolha um único domínio canônico, configure o outro endereço e HTTP para redirecionar via HTTPS no servidor e mapeie os links antigos para os novos. Atualize origin, mantenha setup vazio e import desativado. Só habilite live no endereço definitivo do escritório. O aplicativo aceita indexação nas rotas públicas de saleseassociados.com.br ou www.saleseassociados.com.br quando live estiver ativo. Confira novamente a página inicial, a autenticação, as chamadas de contato, os cabeçalhos de indexação e o sitemap. Preserve os registros de e-mail. Se houver falha grave, retorne à pasta e ao banco anteriores, preservando os pedidos recebidos durante o intervalo.

## O que foi testado

Ensaio local com PHP 8.4 e MariaDB 11.8, PDO MySQL, banco descartável, usuários e registros fictícios. A simulação HTTP usou os indicadores de HTTPS do servidor em ambiente local. Foram testadas a instalação em banco vazio e a atualização do esquema da V23. A verificação local usou Chromium com requisições direcionadas ao servidor PHP isolado. Foram exercitados login, redirecionamento, FAQ, fonte e revisão, guia, consentimento, pedidos, conflito de edição, alertas, estatísticas e edição de matéria. Conferimos a largura do conteúdo em 320, 360, 390 e 1280 pixels. Também foram testados mídia no artigo, duplicação, restauração, atribuição simulada, CSV e ICS. Faltam testes em aparelhos reais e na HostGator, inclusive Apache, certificado, e-mail, tarefas agendadas, restauração completa e endereços antigos. Não houve publicação nem envio de mensagens reais.
