# Saluve — Produção, segurança, backups e preservação de dados

Atualizado em 27/12/2026 (branch `feature/producao-seguranca-backups`).

## Regra absoluta

Preservação dos dados dos pacientes acima de tudo. Proibido sem aprovação expressa e plano de restauração testado: excluir/recriar/limpar/sobrescrever coleções ou bancos, trocar o banco de produção por banco de testes, alterar IDs existentes, rodar comandos de limpeza/migração destrutiva. Publicação de código nunca substitui nem recria banco.

## 1. Arquitetura observada (somente leitura)

- Frontend React/Vite + Capacitor; Worker Cloudflare `saluve` serve `dist/` e rotas `/api/*`, `/__/auth/*`, `/__/firebase/*` (proxy para o Firebase Auth).
- Firebase: projeto `quadratic-infinity-zskhn`; Firestore em banco NOMEADO `ai-studio-00310001-4a99-4660-ba34-a302c66dfd24` (não é o `(default)`). Qualquer exportação/restauração precisa nomear esse banco explicitamente.
- Coleções Firestore (por `firestore.rules` e código; sem conteúdo clínico): `users` (profissionais, papel e aprovação), `patients`, `anamneses`, `evolutions`, `evaluations`, `interventions`, `appointments` (agenda), `financial_entries`, `activities`, `activity_results`, `mission_assignments`, `mission_logs`, `pets`, `pet_feeds`, `aba_programs`, `aba_sessions`, `aba_trials`, `screenings`, `library_items`, `audit_logs`. Coleções sem regra correspondente são negadas por padrão.
- D1 Cloudflare `saluve-assinaturas` EXISTE e É usado pela aplicação, mas só para planos/assinaturas: o Worker lê `plans` em `GET /api/plans`. Não guarda dados clínicos. Tamanho observado: ~53 kB.
- R2: `saluve-fox-assets` (assets) e, criado nesta preparação, `saluve-backups-privados` (privado, sem acesso público, destino de backups).
- Segredos do Worker (presença, sem valores): `GEMINI_API_KEY`, `MERCADOPAGO_ACCESS_TOKEN`, `FIREBASE_API_KEY`. No GitHub Actions: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`.
- Domínios de produção: `saluve.com.br`, `www.saluve.com.br` e o subdomínio workers.dev do Worker `saluve`.

## 2. Backups

### D1 (implementado nesta branch)

- Workflow `.github/workflows/backup-d1.yml`: exportação somente-leitura (`wrangler d1 export --remote`), SHA-256, teste de restauração em SQLite local efêmero do runner (import + `PRAGMA integrity_check` + contagens agregadas por tabela), upload para `saluve-backups-privados/d1/` e conferência byte a byte do objeto baixado.
- Agendamento diário 06:17 UTC só entra em vigor após o merge na `main` (regra do GitHub Actions). Antes disso, o gatilho temporário de push restrito a esta branch serve para o backup inicial e deve ser removido antes do merge.
- Retenção proposta: manter diários por 90 dias e um mensal por 12 meses. A expiração automática (lifecycle do R2) só deve ser ativada por decisão do André, pois apaga cópias antigas.
- BLOQUEIO em 27/12/2026: a primeira execução falhou porque o token atual do GitHub Actions não tem permissão D1/R2 (erro de autenticação 10000). É necessário token Cloudflare dedicado de backup (D1 leitura + R2 escrita apenas no bucket de backups) criado e guardado como segredo pelo André; não ampliar o token de deploy sem decisão dele. Além disso, o D1 tem Time Travel nativo (restauração pontual dos últimos 7 dias no plano atual), que não substitui a cópia externa no R2.

### Firestore (dados clínicos — depende de aprovação de custo)

Exportação gerenciada, backups agendados e PITR do Firestore exigem plano Blaze (cobrança ativada), ainda que o volume atual tenda a custar pouco. Nada foi ativado. Opções para o André aprovar:

1. **Blaze + backup agendado nativo do Firestore** (recomendado): backup diário gerenciado com retenção configurável (ex.: 30–90 dias) e/ou PITR (janela de 7 dias). Custo: armazenamento de backup + operações, proporcional ao tamanho do banco.
2. **Blaze + exportação agendada para Cloud Storage** via Cloud Scheduler/Functions: controle total do destino e da retenção; mais peças para manter.
3. **Sem Blaze**: exportação lógica periódica via conta de serviço somente-leitura executada no GitHub Actions, criptografada antes de ir para o R2 privado. Exige criar segredo de conta de serviço (decisão de segurança do André) e não é restauração nativa de um clique.

Enquanto não houver backup automático do Firestore, a exportação por paciente existente no app é cópia parcial, não backup do banco.

### Restauração (procedimento)

1. Nunca restaurar por cima da produção como primeiro passo. Restaurar primeiro em banco/balde separado e temporário (novo banco Firestore nomeado de teste ou D1 temporário), conferir contagens agregadas e integridade.
2. D1: baixar o `.sql` e o `.sha256` do R2, conferir o hash, importar no D1 temporário (`wrangler d1 execute <temp> --remote --file=...`), validar, e só então planejar a troca com o André. Para voltar no tempo dentro de 7 dias, Time Travel do próprio D1.
3. Firestore: importar a exportação/backup para um banco nomeado NOVO, validar coleções/contagens, apontar um preview para ele, e só com aprovação trocar a configuração. IDs são preservados pela importação nativa.
4. Registrar data, origem, destino e resultado de cada teste de restauração (trimestral, no mínimo).

## 3. Atualizações sem perda de dados

- Fluxo: branch própria → PR → `validate.yml` (typecheck + build) verde → revisão do André → merge na `main` → deploy automático do Worker. Nunca commitar direto na `main` (hoje ela não tem proteção de branch — ativar proteção exigindo PR e checks é decisão recomendada).
- Migrações de dados: apenas aditivas e idempotentes (novos campos opcionais, leitura compatível com o formato antigo), com registro neste documento, backup prévio confirmado e script de reversão. Nunca renomear coleção/campo em produção sem período de dupla leitura.
- Rollback de código: reverter o commit/PR e redeployar, ou republicar a versão anterior do Worker no painel Cloudflare (Deployments). Rollback de código não mexe nos bancos.
- Rollback de regras do Firestore: republicar a versão anterior de `firestore.rules` (histórico no Firebase Console). Regras novas devem ser testadas no emulador antes.
- Registro de alterações de estrutura: acrescentar entrada datada na seção 7 deste arquivo a cada mudança de coleção/campo/índice.

## 4. Segurança — revisão e correções

Pontos fortes já existentes: `firestore.rules` com negação padrão, e-mail verificado, profissional aprovado, isolamento por `ownerId`, campos imutáveis (`ownerId`, `patientId`, `createdAt`), validação de tipos/tamanhos, `audit_logs` imutáveis; Worker valida ID token do Firebase e aprovação para a rota de IA, CORS restrito aos domínios de produção, segredos fora do frontend.

Riscos e correções propostas nesta branch/PR:

- **Preview compartilha o D1 de produção**: em `wrangler.jsonc`, `env.preview` usa o mesmo `database_id` de produção. Testes/preview podem alterar assinaturas reais. Correção: criar D1 separado de preview e trocar o `preview_database_id`/binding do ambiente preview (requer decisão/ação na Cloudflare; não feito automaticamente para não quebrar o preview atual).
- **Preview lê o Firestore de produção**: `saluve-preview` usa a mesma configuração Firebase. Até existir projeto/banco de testes separado, preview deve ser tratado como produção (somente leitura, dados de teste identificados).
- **`audit_logs` só admin criava**: profissionais não conseguiam registrar operações (lacuna de LGPD). Correção nas regras: profissional aprovado pode criar log imutável apenas em seu próprio nome (`actorId == uid`), sem ler/editar/apagar logs.
- **Financeiro sem vínculo verificado**: `financial_records` aceitava `patientId` arbitrário. Correção: exigir paciente do próprio profissional quando `patientId` estiver presente.
- **Exclusões clínicas permitidas ao dono** (paciente, anamnese, relatório etc. via `deleteDoc`): risco de perda irreversível sem backup. Recomendação faseada: exclusão lógica (`deletedAt`/`archivedAt`) + retenção, e só depois restringir `delete` nas regras. Não restringido de imediato para não quebrar a interface atual.
- **Repositório público**: a `apiKey` web do Firebase em `firebase-applet-config.json` é identificador público (não é segredo), mas deve ter restrições de referenciador HTTP e de APIs no Google Cloud. Varredura por chaves privadas/tokens no código: nenhum segredo encontrado (apenas nomes de variáveis). Não rotacionar nada sem aprovação.
- **Worker**: sem rate-limit na rota de IA (custo por usuário aprovado) e sem cabeçalhos de segurança explícitos nos assets. Recomendado: rate limiting da Cloudflare e `Content-Security-Policy`/`X-Content-Type-Options`/`Referrer-Policy` testados em preview.
- **Logs do Worker desligados** na Cloudflare: ativar logs (sem dados clínicos) ajuda auditoria e diagnóstico.
- E-mail do admin inicial fixo nas regras: manter sob controle; qualquer troca exige revisão das regras publicadas.

## 5. LGPD e privacidade

- Acesso mínimo: isolamento por profissional já nas regras; admin lê tudo (necessário para suporte/aprovação — registrar acessos administrativos).
- Registro de operações: `audit_logs` imutáveis (criação liberada ao profissional nesta branch); o app deve gravar eventos relevantes (criação/edição/exportação/exclusão lógica) sem conteúdo clínico no log.
- Exportação do titular: manter exportação por paciente e documentar prazo de atendimento; exclusão definitiva só após retenção legal/clínica definida pelo André (prontuários têm prazos próprios — decisão jurídica/clínica dele).
- Crianças/adolescentes: dados sensíveis; minimizar coleta, evitar dados identificáveis em logs/IA, revisar o que é enviado ao Gemini (não enviar nome/documentos; preferir texto anonimizado).
- Retenção: definir prazos por tipo de dado (clínico, financeiro, logs, backups) e só então automatizar expirações.
- Incidentes: em caso de suspeita, preservar evidências, revogar sessões/tokens, e avaliar comunicação à ANPD/titulares com apoio jurídico.

## 6. Ambientes

| Ambiente | Código | Firestore | D1 | Uso |
|---|---|---|---|---|
| Produção | `main` → Worker `saluve` | banco nomeado de produção | `saluve-assinaturas` | dados reais |
| Preview | branch → `saluve-preview` | **hoje o mesmo de produção** | **hoje o mesmo de produção** | somente leitura até separar |
| Testes | emulador local/CI | emulador | SQLite local | dados fictícios |

Separação completa (projeto Firebase de testes + D1 de preview) é gratuita nos planos atuais e recomendada antes de testes com escrita.

## 7. Registro de alterações de estrutura

- 27/12/2026: criado bucket R2 privado `saluve-backups-privados`; workflow de backup do D1; regras: criação de `audit_logs` pelo profissional aprovado em seu nome e vínculo de paciente no financeiro. Nenhuma coleção, documento ou ID alterado.

## 8. Validação pré-produção (checklist)

- [ ] `validate.yml` verde no PR (typecheck + build).
- [ ] Regras testadas no emulador: isolamento entre profissionais, não aprovado sem acesso, admin, `audit_logs`, financeiro vinculado.
- [ ] Backup do D1 executado, objeto no R2 conferido e restauração local íntegra.
- [ ] Backup do Firestore definido/aprovado (custo) e restauração testada em banco separado.
- [ ] Login e leitura (somente leitura) de pacientes, anamnese, relatórios, agenda, financeiro e Play em preview.
- [ ] Aprovação do André para merge/publicação.
