# Planos, trial e integração Mercado Pago — proposta de integração

## Estado e limites de segurança

Esta branch contém a base de catálogo/contratação no Worker e uma migração D1 aditiva. Ela **não está pronta para cobrança ou liberação de acesso**, não altera o Worker publicado e não aplica migração. A integração fica desligada até configuração e homologação autorizadas.

O aplicativo atual usa Firebase Authentication com Google e Firestore no projeto `quadratic-infinity-zskhn`, banco `ai-studio-00310001-4a99-4660-ba34-a302c66dfd24`. O perfil está em `users/{uid}`; `status` (`pending`, `approved`, `rejected`, `suspended`) é a aprovação manual. O administrador principal é identificado pelo e-mail já configurado no app; existem ainda `admins/{uid}` e `audit_logs/{id}`. Nenhuma nova autenticação é introduzida.

O Worker `saluve` já tem o binding D1 `DB`, banco `saluve-assinaturas`, e o código já consulta a tabela `plans`. Não há migrações SQL versionadas neste repositório; o estado/esquema remoto D1 não foi lido nesta tarefa. A migração `migrations/0001_billing.sql` usa `CREATE TABLE IF NOT EXISTS` e `INSERT OR IGNORE`, não apaga nem atualiza registros existentes. **Não aplique a migração até exportar e validar backup e reconciliar o esquema real**, incluindo eventual incompatibilidade do campo de preço Municipal com uma tabela `plans` já existente.

As regras Firestore atuais permitem módulos clínicos a contas aprovadas. Elas não consultam D1 nem verificam assinatura, trial, limites de uso ou vencimento. Portanto, a implementação nesta branch ainda **não pode suspender com segurança os módulos, impor limites no backend, bloquear operações após vencimento ou liberar acesso somente após pagamento**. Isso exige desenho e validação complementar do enforcement servidor/rules com os dados reais; não se deve ativar cobrança nem anunciar liberação paga até concluir essa etapa. Também não foram implementados UI completo de cadastro/assinante/admin, propostas Municipais, alteração administrativa de preços/limites ou ciclo de avisos/renovação.

## Inventário de dados encontrado

- Firestore, coleção `users`: perfil e aprovação; regras restringem atualização de status/role aos administradores.
- Firestore, coleções de auditoria: `audit_logs`, `admins`.
- Dados clínicos e operacionais existentes: `patients`, `anamneses`, `evaluations`, `interventions`, `aba_programs`, `aba_sessions`, `pets`, `pet_feeds`, `mission_logs`, `screenings`, `evolutions`, `appointments`, `financial_entries`, `library_items`, `activities`, `mission_assignments`, `activity_results`.
- O código principal consome as coleções clínicas, agenda, financeiro, biblioteca e Saluve Play separadamente; esta integração não lê nem escreve prontuários/pacientes.
- D1: binding `DB` já declarado em `wrangler.jsonc`; rota legada `GET /api/plans` referencia `plans`. Conteúdo e backup atual do D1 não foram consultados.
- Não foi feita conexão, exportação, consulta ou alteração a Firestore/D1 de produção.

## Planos oficiais

| Plano | Preço e ciclo | Profissionais | Usuários | Pacientes |
| --- | --- | ---: | ---: | ---: |
| Individual | R$ 297,00 / 3 meses | 1 | 1 | 50 |
| Profissional | R$ 597,00 / 3 meses | 5 | 10 | 150 |
| Clínica | R$ 997,00 / 3 meses ou R$ 1.697,00 / 6 meses | até 15 | 25 | 500 |
| Municipal | proposta individual, sem preço padrão | negociável | negociável | negociável |

Os preços são valores totais por ciclo, não mensalidades. Municipal não recebe preço de catálogo nem checkout sem proposta individual aprovada.

## Migração e backup — somente após autorização

1. Em janela aprovada, exportar o banco D1 remoto `saluve-assinaturas` com a versão de Wrangler validada (`wrangler d1 export saluve-assinaturas --remote --output <arquivo-de-backup>`); guardar o artefato em armazenamento de backup aprovado, não no Git.
2. Verificar tamanho/hash, cabeçalho SQL e executar `PRAGMA integrity_check` numa cópia SQLite isolada. Registrar data, executor e hash sem incluir dados pessoais no PR.
3. Reconciliar esquema e dados da tabela `plans` com o SQL da migração. Ajustar o plano de migração sem `DROP`, `DELETE`, reset ou substituição; manter nomes/códigos comerciais.
4. Ensaiar importação/restauração do backup em instância D1 isolada, verificar contagens e integridade, e confirmar preservação do backup original.
5. Só então submeter um plano separado para aplicar a migração em produção, com aprovação expressa do André e janela de reversão. Esta branch não executa nenhum desses passos.

## Secrets e variáveis Cloudflare

Verificação do painel informada por André: secrets existentes `FIREBASE_API_KEY`, `GEMINI_API_KEY` e `MERCADOPAGO_ACCESS_TOKEN`; nenhum valor foi lido ou incluído.

- `MERCADOPAGO_ACCESS_TOKEN`: já existe no Worker; não reutilizar credencial real em sandbox e não substituir o secret atual sem autorização. Configurar token de teste isolado para homologação antes de habilitar checkout sandbox.
- `MERCADOPAGO_WEBHOOK_SECRET`: **pendente**. Criar no painel do Mercado Pago ao cadastrar notificações/webhooks e salvar como secret do Worker; nunca enviar ao frontend.
- `MERCADOPAGO_PUBLIC_KEY`: **pendente** se/quando for adotado checkout transparente via SDK de cartão. O fluxo aqui planejado é checkout hospedado/preapproval; não precisa expor cartão nem usar public key.
- `MERCADOPAGO_MODE` e `BILLING_ENABLED`: variáveis do Worker requeridas pelo código. Manter contratação desligada por padrão; habilitar apenas em ambiente de homologação com credenciais sandbox e, futuramente, em produção após aprovação expressa.
- Não cadastrar número completo de cartão/CVV no Saluve, Firestore, D1, logs ou testes.

## Configuração Mercado Pago e endpoints candidatos

1. André deve criar/selecionar a aplicação no painel de desenvolvedores Mercado Pago, habilitar assinaturas/preapproval, gerar usuários e credenciais exclusivos de teste e verificar os meios de pagamento disponíveis para a conta brasileira.
2. Cadastrar webhook para eventos de pagamento e assinatura/preapproval, copiar o segredo de assinatura para `MERCADOPAGO_WEBHOOK_SECRET`, e configurar a URL de retorno da aplicação.
3. Endpoint esperado: `POST /api/mercadopago/webhook`. Candidato de homologação local: `http://localhost:8787/api/mercadopago/webhook` (usar túnel temporário aprovado se o provedor não alcançar localhost). Candidatos publicados a confirmar no painel/DNS: `https://saluve.ai.studio/api/mercadopago/webhook` e `https://saluve.andremarcos-am11.workers.dev/api/mercadopago/webhook`. Não cadastrar nem publicar sem autorização.
4. URL base candidata da aplicação: `https://saluve.ai.studio`; confirmar URL e retorno antes da configuração. A URL de homologação precisa ser ambiente isolado de produção, com dados sem pacientes e credenciais sandbox.
5. Validar assinatura de webhook segundo o mecanismo `x-signature`/`x-request-id` da documentação vigente Mercado Pago, consultar o recurso no servidor, comparar plano/referência/valor/moeda, testar duplicidade e estados de pagamento; não usar redirecionamento de sucesso como prova de pagamento.

## Homologação, publicação e reversão

Testar apenas com usuários fictícios isolados e credenciais sandbox. Cobrir cadastro/login Firebase existente, aprovação, planos/ciclos, trial único de 5 dias sem autorização de cobrança, checkout pendente/aprovado/recusado, webhook válido/inválido/duplicado, cancelamento/renovação/vencimento, isolamento e limites/admin. Não usar pacientes reais ou cobrança real.

Após implementação dos pontos bloqueadores, obter evidência dos comandos `npm run lint`, `npm run build` e `npm test`, resultados dos testes sandbox e backup/restauração ensaiados. Publicação exige aprovação expressa posterior do André; esta entrega não faz merge, deploy, alteração de secrets ou migração em produção.

Reversão antes de qualquer migração: não publicar Worker; manter branch/PR. Após migração autorizada, interromper checkout por configuração, manter registros financeiros e dados clínicos, e restaurar apenas a partir do backup verificado sob procedimento aprovado. Não apagar tabelas, pacientes, histórico ou contas como rollback.
