# Planos, trial e integração Mercado Pago — Saluve v1.0.0

Arquitetura, módulos, ambientes, backups e publicação estão no [guia técnico consolidado](PRODUCAO_SEGURANCA_BACKUPS.md). Esta página mantém os detalhes específicos de planos e billing.

## Estado e limites de segurança

Esta branch contém a base de catálogo/contratação no Worker e uma migração D1 aditiva. Ela **não está pronta para cobrança ou liberação de acesso**, não altera o Worker publicado e não aplica migração. A integração fica desligada até configuração e homologação autorizadas.

O aplicativo atual usa Firebase Authentication com Google e Firestore no projeto `quadratic-infinity-zskhn`, banco `ai-studio-00310001-4a99-4660-ba34-a302c66dfd24`. O perfil está em `users/{uid}`; `status` (`pending`, `approved`, `rejected`, `suspended`) é a aprovação manual. O administrador principal é identificado pelo e-mail já configurado no app; existem ainda `admins/{uid}` e `audit_logs/{id}`. Nenhuma nova autenticação é introduzida.

O Worker `saluve` já tem o binding D1 `DB`, banco `saluve-assinaturas`, e o código legado consulta a tabela `plans`. A migração aditiva `migrations/0001_billing.sql` está versionada, mas **não foi aplicada**. O esquema remoto D1 não foi consultado nesta release. O SQL usa `CREATE TABLE IF NOT EXISTS` e `INSERT OR IGNORE`; não apaga nem atualiza registros existentes. **Não aplique a migração até exportar e validar backup e reconciliar o esquema real**, inclusive eventual incompatibilidade da tabela `plans`.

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

Verificação de presença informada por André; nenhum valor foi lido ou incluído.

- `MERCADOPAGO_ACCESS_TOKEN`: já existe no Worker; não reutilizar credencial real em sandbox e não substituir o secret atual sem autorização. Configurar token de teste isolado para homologação antes de habilitar checkout sandbox.
- `MERCADOPAGO_WEBHOOK_SECRET` e `MERCADOPAGO_PUBLIC_KEY`: André confirmou que já estão cadastrados em Produção e Prévias. Nenhum valor foi lido. A presença dessas chaves **não** significa que o webhook foi configurado ou homologado no painel.
- `MERCADOPAGO_MODE`, `BILLING_ENABLED` e `BILLING_ENFORCEMENT`: nomes de variáveis do Worker. Nesta release os dois flags estão explicitamente `false`; portal/checkout mostram “Em breve” e webhook/operações D1 ficam desabilitados.
- Não cadastrar número completo de cartão/CVV no Saluve, Firestore, D1, logs ou testes.

## Configuração Mercado Pago e endpoints candidatos

1. André deve criar/selecionar a aplicação no painel de desenvolvedores Mercado Pago, habilitar assinaturas/preapproval, gerar usuários e credenciais exclusivos de teste e verificar os meios de pagamento disponíveis para a conta brasileira.
2. Após backup verificado e migração autorizada/aplicada, configurar no painel o webhook para eventos de pagamento e assinatura/preapproval, selecionar o secret já cadastrado `MERCADOPAGO_WEBHOOK_SECRET` e configurar a URL de retorno.
3. Endpoint esperado: `POST /api/mercadopago/webhook`. Candidato de homologação local: `http://localhost:8787/api/mercadopago/webhook` (usar túnel temporário aprovado se o provedor não alcançar localhost). Candidatos publicados a confirmar no painel/DNS: `https://saluve.ai.studio/api/mercadopago/webhook` e `https://saluve.andremarcos-am11.workers.dev/api/mercadopago/webhook`. Não cadastrar nem publicar sem autorização.
4. URL base candidata da aplicação: `https://saluve.ai.studio`; confirmar URL e retorno antes da configuração. A URL de homologação precisa ser ambiente isolado de produção, com dados sem pacientes e credenciais sandbox.
5. Validar assinatura de webhook segundo o mecanismo `x-signature`/`x-request-id` da documentação vigente Mercado Pago, consultar o recurso no servidor, comparar plano/referência/valor/moeda, testar duplicidade e estados de pagamento; não usar redirecionamento de sucesso como prova de pagamento.

## Homologação, publicação e reversão

Testar apenas com usuários fictícios isolados e credenciais sandbox. Cobrir cadastro/login Firebase existente, aprovação, planos/ciclos, trial único de 5 dias sem autorização de cobrança, checkout pendente/aprovado/recusado, webhook válido/inválido/duplicado, cancelamento/renovação/vencimento, isolamento e limites/admin. Não usar pacientes reais ou cobrança real.

Ordem de ativação futura: **backup verificado → reconciliar/aplicar a migração D1 com autorização → configurar webhook → homologar em sandbox isolado → habilitar `BILLING_ENABLED` → validar e deliberar sobre `BILLING_ENFORCEMENT`**. Obter evidências de `npm test`, `npm run lint`, `npm run build`, testes sandbox e backup/restauração ensaiados. Nesta release não houve migração, configuração/homologação de webhook, ativação de flags, deploy de produção ou cobrança.

Reversão antes de qualquer migração: não publicar Worker; manter branch/PR. Após migração autorizada, interromper checkout por configuração, manter registros financeiros e dados clínicos, e restaurar apenas a partir do backup verificado sob procedimento aprovado. Não apagar tabelas, pacientes, histórico ou contas como rollback.
> Atualizacao 2026-12-28: notificacoes do painel podem chegar a origem com billing desligado (503). A assinatura e reconciliada server-side na leitura e em POST /api/billing/reconcile, sempre confirmando preapproval/pagamentos na API oficial; webhook assinado com billing desligado e apenas confirmado, sem gravar nem liberar acesso. Pix avulso: pendente (fora do escopo da assinatura por cartao), sem bloquear a homologacao do cartao.

## Pix avulso, enforcement e atendimento (2026-12-28)

- `POST /api/billing/pix` cria pagamento Pix avulso no Mercado Pago com preço do catálogo D1, assinatura `pending`, `external_reference` própria e `notification_url` para o webhook existente; o webhook `payment` aprovado ativa a assinatura pelo mesmo fluxo de reconciliação. A UI exibe QR Code e copia-e-cola.
- Homologação: em `sandbox` o Pix é permitido; em produção fica bloqueado enquanto `BILLING_PIX_ENABLED=false`, portanto nenhuma cobrança real é criada por este deploy.
- Enforcement ligado em produção com `BILLING_GRANDFATHER_CUTOFF=2026-12-28T16:51:56.000Z`: admin e contas existentes/legadas (registro até o corte ou sem registro de billing) não são bloqueados; registros novos após o corte seguem trial/assinatura.
- Atendimento ligado no build de produção (`VITE_ATENDIMENTO_ENABLED=true`), mantendo rascunho local, retomada após interrupção e retorno à home ao encerrar.
- Lumi: retry com backoff exponencial + jitter e fallback de modelo Gemini em respostas transitórias (408/425/429/5xx), com testes EN/ES.
