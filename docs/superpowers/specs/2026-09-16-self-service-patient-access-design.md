# Cadastro próprio com aprovação clínica

## Objetivo

Permitir que qualquer pessoa crie uma conta para usar metas, hábitos, diário e jornada. O vínculo com a Consultoria Invictus só é criado quando Igor aprova a solicitação. Até isso acontecer, a pessoa não aparece como paciente nem expõe seus registros a um nutricionista.

## Fluxo do paciente

1. A landing e o login oferecem o link `Criar acesso`.
2. O cadastro pede nome, e-mail, WhatsApp e senha; cria uma conta Supabase com papel `patient` e marca a origem como cadastro próprio.
3. O trigger de criação de usuário gera uma solicitação pendente, sem criar `patients`, plano, anamnese ou vínculo nutricionista-paciente.
4. Após entrar, a pessoa usa as telas pessoais de metas, hábitos, diário, análise, histórico e jornada. A tela de perfil mostra que o acompanhamento clínico aguarda aprovação.
5. Feedback semanal, Anamnese clínica e páginas de dados clínicos continuam indisponíveis enquanto não existir um paciente vinculado com plano ativo.

## Fluxo do nutricionista

1. O painel recebe uma seção `Solicitações de acesso` com nome, e-mail, WhatsApp, objetivo informado e data de cadastro.
2. Apenas o nutricionista autenticado pode aprovar ou recusar uma solicitação pendente.
3. A aprovação cria o paciente, uma Anamnese opcional em rascunho e o vínculo exclusivo com o nutricionista que aprovou. A solicitação passa para `approved`.
4. A criação de plano permanece uma ação deliberada e posterior do nutricionista. Sem plano ativo, o feedback semanal permanece bloqueado.
5. A recusa passa a solicitação para `rejected` e preserva a conta pessoal e seus dados de hábitos; a pessoa não é removida nem ganha acesso clínico.

## Dados e segurança

- Criar `access_requests` com `profile_id` único, contato, objetivo, status (`pending`, `approved`, `rejected`), datas e identificador do revisor.
- A tabela usa RLS: a própria pessoa só lê a sua solicitação; nutricionistas só leem e revisam solicitações pendentes do funil Invictus; ações de aprovação e recusa passam por Server Actions autenticadas.
- O trigger de `auth.users` só cria uma solicitação para contas cuja origem de cadastro próprio seja indicada nos metadados. Esses metadados nunca serão usados para conceder papel de nutricionista ou permissão clínica.
- A aprovação acontece numa função transacional, autenticada por uma Server Action do nutricionista, que impede duplicar paciente, atribuir outro nutricionista ou criar plano automaticamente.
- A nova tabela recebe RLS e grants explícitos para não depender da exposição automática da Data API.
- Chaves de serviço permanecem somente no servidor. Mensagens de falha não revelam se um e-mail já possui conta.

## Componentes e rotas

- `app/cadastro/page.tsx`: formulário de criação de acesso e estado de confirmação.
- `app/login/page.tsx` e `app/page.tsx`: links para cadastro próprio.
- `app/(app)/paciente/...`: aviso de aprovação pendente e guardas que diferenciam recursos pessoais dos clínicos.
- `app/(app)/nutricionista/solicitacoes/page.tsx`: fila e ações de aprovar/recusar.
- `supabase/migrations`: tabela, RLS, trigger e função transacional.

## Tratamento de erros

- E-mail já usado, senha fraca, falha no envio de confirmação e solicitação já revisada recebem mensagens claras, sem vazar detalhes internos.
- Aprovação concorrente só cria um vínculo: a função bloqueia a solicitação e valida que não existe paciente para aquele perfil.
- Páginas pessoais seguem disponíveis caso a solicitação esteja pendente ou recusada; páginas clínicas mostram uma orientação curta em vez de falhar.

## Testes e validação

- Testes de formulário para validar campos, rota de cadastro e links de entrada.
- Testes de Server Action para garantir que apenas nutricionista aprova, que aprovação não cria plano e que uma solicitação não pode ser revisada duas vezes.
- Testes de RLS no banco para leitura própria, isolamento entre solicitações e ausência de acesso antes do vínculo.
- Migração aplicada no Supabase, consulta de validação e build de produção concluída antes da publicação.
