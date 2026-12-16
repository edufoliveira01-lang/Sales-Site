# Sales & Associados · Checklist da V27

16 de dezembro de 2026 · Homologação PHP/MySQL

O relatório de melhorias foi organizado em 63 itens de acompanhamento. As etapas seguem o planejamento do PDF. Os identificadores facilitam a conferência no painel.

**27 implementados · 24 parciais · 11 pendentes · 1 fora do escopo**

Implementado indica recurso presente no pacote. Parcial indica trabalho restante ou validação externa. A conferência pelo escritório fica registrada separadamente no painel. Este arquivo retrata a entrega e não se sincroniza com o banco.

## V16

| Item | Pág. | Requisito | Situação | Próxima conferência ou ação |
|---|---|---|---|---|
| V16-01 | 9 | Editor de páginas com 12 componentes | Implementado | Teste arrastar, reordenar e reutilizar um bloco. |
| V16-02 | 9 | Rascunhos e histórico | Implementado | Confira salvamento local, desfazer, refazer e restauração. |

## V17

| Item | Pág. | Requisito | Situação | Próxima conferência ou ação |
|---|---|---|---|---|
| V17-01 | 9 | Identidade do site | Implementado | Teste logotipo, favicon, cores, tipografia e espaçamento. |
| V17-02 | 9 | Navegação e rodapé | Implementado | Confira submenus, redes sociais e links ao arquivar páginas. |
| V17-03 | 9 | Prévia em três telas | Implementado | Abra computador, tablet e celular simultaneamente. |
| V17-04 | 2 | Destaque fixo e faixa antifraude | Parcial | O painel permite editar os dois. A configuração inicial ainda alterna os slides. V29.3: comunicados programados permitem uma faixa urgente de aviso antifraude independente do carrossel; o destaque fixo no lugar dos slides ainda não foi feito. |

## V18

| Item | Pág. | Requisito | Situação | Próxima conferência ou ação |
|---|---|---|---|---|
| V18-01 | 9 | Edição de matérias | Implementado | Abra Editor visual, insira texto e imagem com descrição, reordene e confira em Ler formatado. V28.3: barra de formatação completa (títulos, listas, alinhamento, links, aviso, divisor, desfazer), com testes locais. V28.4: aba Escrever passou a mostrar o texto formatado em tempo real. |
| V18-02 | 9 | Sumário e conteúdo relacionado | Implementado | Confira navegação entre subtítulos e recomendações. |
| V18-03 | 9 | Organização editorial | Implementado | As matérias aceitam até seis etiquetas. Pesquise por etiqueta no painel e nas notícias. |
| V18-04 | 9 | Duplicação e lixeira | Parcial | Há duplicação como rascunho e restauração de arquivados. Falta lixeira separada com descarte definitivo. V29.2: lixeira de artigos com restauração e exclusão definitiva pelo titular; páginas seguem só com arquivo. |
| V18-05 | 9 | Autoria e revisão | Implementado | Há autoria e revisão com inscrição profissional, confirmação dos créditos pelo administrador, registro da conta e histórico. O escritório deve conferir os dados. |
| V18-06 | 9 | Aviso jurídico ao fim de artigos | Parcial | Aviso padrão editável em SEO. O escritório ainda precisa aprovar o texto e ativar a exibição. |

## V19

| Item | Pág. | Requisito | Situação | Próxima conferência ou ação |
|---|---|---|---|---|
| V19-01 | 2, 6 | Imagens e desempenho | Parcial | Quatro imagens originais têm variantes responsivas e as imagens entre parágrafos exigem descrição. Faltam variantes para uploads e revisão das capas. |
| V19-02 | 2 | Cache público | Parcial | CSS reutilizável. Revisar cache do HTML público e manter o painel privado. V28.1: .htaccess define cache de 30 dias para a mídia estática (testado em Apache local). Páginas HTML seguem sem cache. Falta medir na HostGator. |
| V19-03 | 6 | SEO por conteúdo | Parcial | O editor alerta sobre título repetido, capa reutilizada e fonte ausente. Revisar o acervo. |
| V19-04 | 6 | Dados estruturados | Parcial | Há marcação de perguntas e autor da matéria quando preenchido. Falta conferir os dados institucionais e profissionais. |
| V19-05 | 6, 10 | Redirecionamentos e links quebrados | Parcial | Há redirecionamentos privados configuráveis com 302 em teste e 301 no domínio oficial. Falta mapear os endereços antigos e conferir links quebrados. |
| V19-06 | 6 | SEO local e benefícios | Parcial | Há seis áreas. Criar páginas específicas e avaliar apenas localidades realmente atendidas. |
| V19-07 | 6 | Fontes e atualização | Implementado | O editor permite informar fonte oficial e data de revisão. Preencher apenas após conferir cada matéria. |

## V20

| Item | Pág. | Requisito | Situação | Próxima conferência ou ação |
|---|---|---|---|---|
| V20-01 | 2, 8 | Visualizações e gráficos | Implementado | Há filtros de período e exclusão da equipe e dos testes. Revalidar o gráfico em aparelho físico. |
| V20-02 | 7 | Conversões por página | Implementado | Em Estatísticas, confira ações por página em 7 e 30 dias com consentimento. O pedido conta na página de envio. Cliques não comprovam conversa. |
| V20-03 | 7, 8 | Audiência | Pendente | Medir origem, entrada, visitantes únicos e dispositivos com avaliação de privacidade. |
| V20-04 | 7, 8 | Campanhas e comparações | Implementado | Cadastre combinações UTM aprovadas. Compare entradas, pedidos e taxas em 7 ou 30 dias com o período anterior. Valide com tráfego real após homologar. |
| V20-05 | 6, 7 | Google Analytics e Search Console | Pendente | Configurar propriedades e verificar eventos e mapa no domínio oficial. |
| V20-06 | 7, 8 | Ferramentas opcionais | Pendente | Avaliar Clarity com proteção de campos, PageSpeed e monitoramento de disponibilidade. |

## V21

| Item | Pág. | Requisito | Situação | Próxima conferência ou ação |
|---|---|---|---|---|
| V21-01 | 3, 13 | WhatsApp por área | Implementado | O guia e o botão flutuante incluem o título da área na mensagem. Verifique o número em cada dispositivo. |
| V21-02 | 3, 13 | Triagem guiada | Implementado | O visitante escolhe objetivo, modalidade e período e revisa a mensagem antes de abrir o WhatsApp. V29.1: o guia ganhou a pergunta de situação com o INSS e data da decisão opcional (sem ir ao WhatsApp), com resumo copiável. |
| V21-03 | 3 | Agendamento | Parcial | O formulário recebe a modalidade e o período do guia. A equipe confirma a disponibilidade manualmente. V29.1: pedido guarda situação, data da decisão e origem; falta a confirmação do escritório sobre o prazo de retorno (V29.2). |
| V21-04 | 3 | Localização | Parcial | Há link de mapa. Completar orientações de transporte e estacionamento. |
| V21-05 | 3 | Orientações por área | Parcial | Há perguntas, lista para PDF e aviso opcional por área. Faltam textos de prazo revisados pelo escritório. |
| V21-06 | 2, 3 | Confirmação de retorno | Parcial | O visitante escolhe WhatsApp, ligação ou sem preferência. O escritório ainda precisa definir o prazo de retorno. V29.2: frase de prazo de retorno editável pelo titular em Atendimento (a decisão do prazo continua com o escritório). |
| V21-07 | 8 | Caixa de entrada | Implementado | Acompanhe canal de entrada, responsável, notas, retorno e assunto no WhatsApp. O canal distingue guia e formulário, sem atribuição de campanha. |
| V21-08 | 8 | Organização dos pedidos | Implementado | Há filtros de responsável, atrasos e pedidos sem responsável, aviso no início e cartões para celular. Conferir em aparelho físico. |
| V21-09 | 8 | Alerta de novas solicitações | Parcial | O envio por e-mail está programado. Testar entrega no servidor. V28.1: alerta recebido na HostGator, inicialmente em spam; remetente configurável (mail_from). V29.0: estado do alerta por pedido e reenvio pelo painel (testado localmente; entrega real pendente). |
| V21-10 | 7, 8 | Integrações de atendimento | Parcial | Exportação CSV e arquivo de agenda ICS disponíveis. Faltam sincronização com Google Agenda e conexão direta com Guimoo e LexSync. |
| V21-11 | 7 | Meta Pixel e API de Conversões | Pendente | Avaliar privacidade e consentimento antes de decidir sobre a integração. |

## V22

| Item | Pág. | Requisito | Situação | Próxima conferência ou ação |
|---|---|---|---|---|
| V22-01 | 2, 10 | Login obrigatório e segundo fator | Implementado | Testar senha, autenticador, expiração e limites de tentativas. Sem rota de teste aberta. V28.1: segredo do autenticador cifrado no banco (secret_key), sair por POST e limite de login por e-mail+IP. |
| V22-02 | 10 | Recuperação de acesso | Implementado | Gerar códigos de reserva, trocar senha e autenticador e verificar invalidação. |
| V22-03 | 10 | Sessões e dispositivos | Implementado | Conferir horários, navegador, sistema e encerramento de outras sessões. |
| V22-04 | 8 | Administração de emergência | Implementado | O titular pode convidar um segundo administrador com confirmação TOTP. |
| V22-05 | 8 | Perfil Advogado | Implementado | Confirmar acesso aos pedidos sem edição de canais nem exclusão. |
| V22-06 | 8, 9 | Equipe e último acesso | Implementado | Testar convite, registro de último login, mudança de perfil e revogação. |
| V22-07 | 8 | Confirmação de contatos oficiais | Implementado | Antes de salvar confira números e teste a atualização do verificador. V29.4: máscara, resultado verde/vermelho e textos, ícones e botões editáveis em Central de segurança (migração 29.4); aprovar os textos padrão com o advogado. |
| V22-08 | 10 | Preferências de estatísticas | Implementado | Aceitar, recusar e reabrir em Privacidade. Só a opção afirmativa permite contagem futura. |
| V22-09 | 10 | Aviso e canal de privacidade | Parcial | Definir e-mail de atendimento, validar finalidade, acessos, prazos e redação. |
| V22-10 | 10 | Retenção de solicitações | Parcial | A rotina existe. Aprovar prazo, simular e programar a limpeza. Não há exclusão automática por padrão. |
| V22-11 | 10 | Cópia automática | Parcial | Agendar a rotina cifrada de conteúdo e a cópia de infraestrutura. Testar restauração fora da conta. V28.1: backup .sales gerado, verificado e restaurado via /importar em instalação limpa (ambiente local). Falta backup do banco, agendamento no cron e teste fora da conta. V28.1: também há dbbackup/dbrestore (banco inteiro, cifrado), testado localmente. |
| V22-12 | 10 | Antispam e segurança operacional | Parcial | Há campo-armadilha e limites por origem e telefone. Conferir eficácia e revisar contas trimestralmente. V29.0: pedido sem duplicidade por token (clique duplo e nova tentativa criam um único registro). |
| V22-13 | 1, 2, 9 | Identificação profissional | Parcial | Nomes e inscrições podem ser informados nos artigos. Faltam validação e conteúdo institucional para o rodapé. |
| V22-14 | 1, 2, 6 | Fotos e vídeos da equipe | Fora do escopo | Excluídos por decisão do escritório. Avaliar apenas imagens institucionais sem identificação pessoal. |
| V22-15 | 9, 10 | Revisão de publicidade e prevenção de fraudes | Parcial | Revisar conteúdo com advogado responsável, canais de denúncia e comunicação nas redes. |

## V23

| Item | Pág. | Requisito | Situação | Próxima conferência ou ação |
|---|---|---|---|---|
| V23-01 | 10 | Compatibilidade da hospedagem | Parcial | Plano compartilhado informado. Verificar extensões, reescrita, banco, memória, cron e chamadas externas. V28.1: reproduzido em Ubuntu 24.04, Apache 2.4 (mod_rewrite/headers), PHP 8.3 e MariaDB 10.11. Falta confirmar extensões, limites, cron e mail() no cPanel real. |
| V23-02 | 10 | Backend próprio | Implementado | PHP, autenticação, banco e biblioteca implementados. Testes locais com MariaDB. |
| V23-03 | 10 | Transferência de dados | Parcial | Importação de conteúdo e histórico disponível. Planejar separadamente usuários e pedidos necessários. |
| V23-04 | 10 | Domínio e infraestrutura | Pendente | Validar subdomínio, HTTPS, e-mail profissional, DNS e entrega de alertas na HostGator. V28.1: subdomínio, HTTPS e alerta por e-mail validados em teste na HostGator (alerta caiu em spam; mail_from ajudou). Faltam e-mail profissional, SPF/DKIM e o domínio oficial. |

## V24

| Item | Pág. | Requisito | Situação | Próxima conferência ou ação |
|---|---|---|---|---|
| V24-01 | 10, 12 | Homologação | Parcial | Repetir fluxos de acesso, acessibilidade, desempenho, restauração e formulários no servidor real. V28.1: instalação nova, atualização, falha parcial, perfis e restauração testados localmente (EVIDENCIAS-V28.1.md). Falta o servidor real e aparelhos físicos. Instalação e fluxos principais repetidos na HostGator (relato do responsável). Faltam cron, restauração fora da conta, acessibilidade, desempenho e aparelhos físicos. |
| V24-02 | 10, 12 | Publicação e reversão | Pendente | Preparar backup do site atual, ensaiar retorno, conferir DNS e obter autorização para a troca. |

## Paralelo

| Item | Pág. | Requisito | Situação | Próxima conferência ou ação |
|---|---|---|---|---|
| Paralelo-01 | 6, 13 | Perfil da Empresa no Google | Pendente | Confirmar a propriedade e revisar dados, fotos institucionais e presença local. |
| Paralelo-02 | 6, 13 | Calendário de conteúdo | Implementado | Calendário no painel com três sugestões em janeiro e três em fevereiro de 2027. Escolher uma pauta não agenda publicação. |
| Paralelo-03 | 7, 13 | Decisão sobre anúncios | Pendente | Revisar contatos qualificados e conversões antes de decidir sobre campanhas. |

## Pós-V24

| Item | Pág. | Requisito | Situação | Próxima conferência ou ação |
|---|---|---|---|---|
| Pós-V24-01 | 3–5 | Chat de pré-atendimento | Pendente | Base aprovada, consentimento, aviso, limites, encaminhamento humano, revisão e medição por 30 dias. |
| Pós-V24-02 | 5 | Central de ferramentas | Pendente | Glossário, documentos personalizados, perícias e questionário de auxílio-acidente. |
| Pós-V24-03 | 5 | Simuladores | Pendente | Validar juridicamente estimativas de aposentadoria e tempo de contribuição. Processar localmente. |
