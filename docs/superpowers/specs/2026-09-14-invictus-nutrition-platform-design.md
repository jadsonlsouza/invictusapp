# Plataforma Invictus de Acompanhamento Nutricional — Design

## Objetivo

Construir uma aplicação web responsiva e instalável (PWA) para um único nutricionista acompanhar pacientes. A aplicação deve centralizar anamnese, feedbacks semanais, fotos, gráficos, gestão de planos e alertas, com um painel simples para cada paciente.

O código será versionado no GitHub. A aplicação será publicada na Vercel e utilizará Supabase para autenticação, banco de dados, armazenamento privado de arquivos e políticas de acesso.

## Escopo da primeira versão

### Landing page e entrada pública

A rota inicial será uma landing page pública da Invictus, alinhada à direção visual azul-marinho, performance e lifestyle. Ela será a porta de entrada para o sistema e terá um botão de **Login** visível que direciona ao acesso autenticado de nutricionista e paciente.

A landing page não exibirá dados clínicos nem exigirá login. Sua estrutura deve permitir adicionar posteriormente logo, marca, proposta de valor, serviços, depoimentos, imagens e dados de contato que serão fornecidos pelo nutricionista. Até o recebimento desse material, o conteúdo de marketing definitivo não será inventado nem tratado como requisito de aceite.

### Perfis

Há dois perfis:

- **Nutricionista:** proprietário único da operação e de todos os pacientes cadastrados.
- **Paciente:** acessa somente os próprios dados, anamnese, feedbacks, fotos, evolução e configuração de conta.

Não há, nesta versão, suporte a clínica multiusuário, equipe ou compartilhamento de pacientes entre nutricionistas.

### Cadastro e autenticação

1. O nutricionista cadastra nome, e-mail, número de WhatsApp, data de início do plano e duração em meses.
2. O sistema cria a conta do paciente com a senha inicial `teaminvictus`. A senha é armazenada exclusivamente pelo provedor de autenticação, nunca em tabelas de aplicação ou logs.
3. O paciente pode entrar por e-mail e senha ou Google. O login Google só vincula uma conta se o e-mail for o mesmo de um paciente já cadastrado.
4. A senha inicial não exige troca; o paciente pode alterá-la posteriormente nas configurações.
5. Enquanto a anamnese não estiver concluída, ela é a única etapa disponível ao paciente após o login.

### Anamnese

A anamnese é um assistente mobile-first em dez etapas:

1. Boas-vindas e início.
2. Identificação: nome, e-mail, nascimento e profissão.
3. Medidas e objetivo: peso atual, peso habitual, altura e objetivo.
4. Histórico clínico: doenças, cirurgias e histórico familiar, com campos condicionais.
5. Medicação e exames recentes, com etiquetas de medicamentos e PDF opcional.
6. Álcool, tabagismo, sono e horários de descanso.
7. Atividade física atual e preferida, frequência e duração.
8. Alergias, preferências e restrições alimentares.
9. Fome, doces e rotina alimentar atual.
10. Suplementação e fotos de avaliação de frente, lado e costas.

Campos condicionais só são exigidos quando o respectivo controle de ativação for marcado. Entradas numéricas, de e-mail, data, hora, tags, carregamento de arquivo e fotos devem usar controles adequados para celular.

### Feedback semanal

O formulário de feedback estará sempre disponível para envio antecipado, com terça-feira como dia de referência de cada ciclo. Cada envio é datado pelo momento real de envio e pertence a uma única semana. Em caso de tentativa de novo envio para a mesma semana, a aplicação solicita confirmação explícita para substituir ou manter o registro existente.

O formulário inclui:

- peso em jejum;
- adesão ao plano e motivo quando menor que 100%;
- sono;
- apetite e refeições de maior/menor fome;
- ingestão de água e frequência intestinal;
- rendimento no treino, cardio semanal e minutos por sessão;
- medicação nova, necessidade de ajuste e relato livre;
- fotos corporais e imagem do diário.

O fluxo de trabalho da semana tem estados `pendente`, `recebido` e `concluído`. O envio do paciente altera o estado para `recebido`. O checklist do nutricionista altera-o para `concluído`.

### Planos e alertas

O plano possui início, duração em meses, término calculado, estado e histórico de renovação. Os estados são `ativo`, `próximo do vencimento` e `vencido`.

Quando faltarem sete dias ou menos, um aviso aparece nos painéis do nutricionista e do paciente. Após o vencimento, o paciente pode acessar todo o histórico, mas não pode enviar novos feedbacks até que o plano seja renovado. O nutricionista pode renovar ou ajustar um plano sem apagar o histórico anterior.

### Painel do nutricionista

O painel contém:

- resumo de pacientes ativos, planos próximos do fim, vencidos e feedbacks da semana;
- busca por nome, e-mail ou WhatsApp;
- filtros por plano ativo, próximo do vencimento, vencido/inativo e estado do feedback;
- priorização de pacientes com atraso, baixa adesão, pedido de ajuste ou nova medicação;
- aba **Feedbacks da semana**, com paciente, status, checklist de conclusão e link direto ao WhatsApp;
- cadastro e gestão de planos;
- acesso ao prontuário individual.

### Prontuário e evolução

O prontuário apresenta dados pessoais, objetivo, situação do plano, dias restantes, alertas clínicos, anamnese e última atualização. Gráficos permitem selecionar períodos e mostram somente dados existentes, sem inferir medições não coletadas.

Indicadores disponíveis a partir das respostas:

- peso atual, variação semanal, variação desde a anamnese, percentual e tendência;
- adesão atual, média e tendência, com motivos declarados;
- sono, apetite, hidratação, função intestinal, rendimento no treino e cardio — atual, média e evolução;
- refeições de maior e menor fome no tempo;
- frequência/pontualidade de feedbacks, sequência de semanas, atrasos e semanas ausentes;
- pedidos de ajuste alimentar e novas medicações;
- alertas de doenças, cirurgias, medicamentos, alergias e restrições declaradas;
- comparação de fotos e linha do tempo.

O calendário de feedbacks marca em verde os dias com registros. Ao selecionar um dia, abre as respostas e mídias daquele feedback. A comparação de fotos inicia com a primeira foto da anamnese ao lado da foto do feedback mais recente, e permite selecionar outras datas e imagens.

### Painel do paciente

O paciente vê situação do plano e alerta de vencimento, próxima terça-feira, botão de feedback quando permitido, histórico, evolução disponível, fotos e configurações de conta.

### Preparação para futuro faturamento e gamificação

Faturamento não será entregue nesta versão. A estrutura de planos manterá campos de status, início, término, duração, renovação e uma referência opcional para uma cobrança futura.

Gamificação não será visível nesta versão. Eventos de engajamento — anamnese concluída, feedback enviado, envio pontual e sequência de semanas — serão gravados de forma simples, sem pontuação ou recompensas. Isso permitirá introduzir níveis, selos e pontos no futuro sem reprocessar o histórico.

## Arquitetura

### Serviços

- **GitHub:** repositório e integração contínua.
- **Vercel:** aplicação Next.js, páginas, endpoints de servidor, PWA e tarefa diária de verificação de planos.
- **Supabase:** Auth, PostgreSQL, Storage privado e políticas de acesso por linha.

Não é necessário outro serviço para a primeira versão. Um domínio próprio é opcional e pode ser conectado à Vercel. O botão de WhatsApp usa um link direto e não requer API ou provedor de mensagens.

### Componentes

- Frontend Next.js responsivo, com interface mobile-first para paciente e desktop-first para o nutricionista.
- Autenticação Supabase com e-mail/senha e OAuth Google.
- Banco PostgreSQL para perfis, anamneses, feedbacks, planos, alertas, tarefas semanais e eventos de engajamento.
- Buckets privados de Storage para fotos e exames.
- Rotina diária na Vercel que calcula/atualiza alertas de plano sem gerar duplicidades.

### Modelo de dados conceitual

`profiles` identifica autenticação e papel. `patients` armazena o perfil assistencial e pertence ao nutricionista. `plans` registra períodos contratados e renovações. `anamneses` contém a resposta estruturada inicial. `feedbacks` contém respostas semanais e sua data/ciclo. `feedback_media` e `anamnese_media` referenciam arquivos privados. `weekly_review_tasks` conserva o status de revisão do nutricionista. `notifications` registra alertas no painel. `engagement_events` preserva eventos preparados para gamificação. Uma futura tabela `invoices` poderá se relacionar a `plans` sem mudar as tabelas existentes.

## Direção visual

A identidade deve transmitir performance, disciplina e lifestyle de bodybuilding, e não uma estética clínica ou de nutrição genérica. A interface terá base escura, bastante espaço em branco negativo, tipografia forte e dados como elemento central da composição.

### Paleta inicial

- **Azul-marinho profundo (`#081A33`)**: fundo principal e identidade da marca.
- **Azul meia-noite (`#0D2A4A`)**: superfícies elevadas, cards e navegação.
- **Azul aço (`#1E4B73`)**: bordas, estados inativos e gráficos secundários.
- **Azul elétrico (`#2F8CFF`)**: ações primárias, seleção, progresso e dados em destaque.
- **Azul-gelo (`#B9DCFF`)**: textos de suporte, ícones e contraste suave.
- **Branco frio (`#F5F8FC`)**: texto principal sobre fundos escuros.

Estados semânticos não devem dominar a marca: verde é reservado exclusivamente a sucesso e aos dias de feedback no calendário; âmbar sinaliza plano próximo do vencimento; vermelho é reservado a bloqueios, falhas e plano vencido. Gráficos devem priorizar a família de azuis, usando essas cores de estado apenas quando a leitura exigir atenção.

O painel do nutricionista pode adotar um visual mais denso e analítico; o fluxo do paciente deve manter os mesmos fundamentos, porém com foco, poucos elementos por etapa e controles grandes para celular. Fotos corporais devem aparecer em molduras discretas, sem filtros que alterem a avaliação visual.

## Segurança, validação e falhas

- Políticas de acesso por linha no Supabase impedem que pacientes consultem ou alterem dados de terceiros. Arquivos privados exigem autorização equivalente.
- O nutricionista visualiza somente pacientes vinculados à sua conta, preservando a possibilidade de multiusuário futura sem expor dados.
- Arquivos validam tipo e tamanho antes do upload, mostram pré-visualização e permitem nova tentativa após falha.
- Mensagens de erro devem explicar o problema sem expor detalhes internos.
- Processos de alerta são idempotentes: uma execução repetida não cria notificações duplicadas para o mesmo plano e janela.
- Datas, calendário semanal e prazo de terça-feira usam o fuso configurado para o nutricionista.

## Critérios de aceite e testes

- Criar paciente, autenticar por senha e Google com vínculo seguro de e-mail.
- Bloquear o painel até a conclusão da anamnese e persistir todos os campos condicionais.
- Enviar feedback antecipado ou na terça, registrar o ciclo correto e exibir respostas/fotos no prontuário e calendário.
- Exibir gráficos corretos para os indicadores suportados pelos dados coletados.
- Mostrar a comparação padrão entre foto inicial e última foto de feedback.
- Buscar e filtrar pacientes por dados e situação do plano.
- Atualizar a fila semanal e concluir revisão com checklist e link funcional do WhatsApp.
- Alertar os dois painéis sete dias antes do vencimento e bloquear somente novos feedbacks quando o plano vencer.
- Confirmar, por testes de permissões, que um paciente não acessa informações ou arquivos de outro paciente.
- Validar instalação PWA, comportamento responsivo e principais fluxos em dispositivos móveis e desktop.

## Fora de escopo

- Cobranças, assinaturas, emissão fiscal e conciliação financeira.
- Integração de envio de mensagens por WhatsApp ou e-mail.
- Gamificação visível, pontos, resgates, descontos e conteúdo desbloqueável.
- Suporte a vários nutricionistas/uma clínica.
