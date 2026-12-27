# Saluve v1.0.0 — Guia técnico consolidado

Atualizado em 27/12/2026. Este é o guia central de arquitetura e operação; detalhes comerciais estão em [Planos e Mercado Pago](PLANOS_ASSINATURAS_MERCADOPAGO.md).

## Regra absoluta

Preservação dos dados dos pacientes acima de tudo. Proibido sem aprovação expressa e plano de restauração testado: excluir/recriar/limpar/sobrescrever coleções ou bancos, trocar o banco de produção por banco de testes, alterar IDs existentes, rodar comandos de limpeza/migração destrutiva. Publicação de código nunca substitui nem recria banco.

## 1. Arquitetura observada (somente leitura)

- Frontend React/Vite + Capacitor; Worker Cloudflare `saluve` serve `dist/` e rotas `/api/*`, `/__/auth/*`, `/__/firebase/*` (proxy para o Firebase Auth). O frontend integra os módulos abaixo; as rotas clínicas continuam protegidas pelo Firebase/Firestore, não pelo billing D1.
- Firebase: projeto `quadratic-infinity-zskhn`; Firestore em banco NOMEADO `ai-studio-00310001-4a99-4660-ba34-a302c66dfd24` (não é o `(default)`). Qualquer exportação/restauração precisa nomear esse banco explicitamente.
- Coleções Firestore (por `firestore.rules` e código; sem conteúdo clínico): `users` (profissionais, papel e aprovação), `patients`, `anamneses`, `evolutions`, `evaluations`, `interventions`, `appointments` (agenda), `financial_entries`, `activities`, `activity_results`, `mission_assignments`, `mission_logs`, `pets`, `pet_feeds`, `aba_programs`, `aba_sessions`, `aba_trials`, `screenings`, `library_items`, `audit_logs`, `atendimento_sessoes` e subcoleção `atendimento_sessoes/{sessionId}/anotacoes`. Coleções sem regra correspondente são negadas por padrão.
- D1 Cloudflare `saluve-assinaturas` existe e é usado pela rota legada `GET /api/plans`. Não guarda dados clínicos. A migração `migrations/0001_billing.sql` está versionada, mas não foi aplicada nesta versão.
- R2: `saluve-fox-assets` (assets) e, criado nesta preparação, `saluve-backups-privados` (privado, sem acesso público, destino de backups).
- Segredos/variáveis do Worker (somente nomes, nenhum valor lido): `GEMINI_API_KEY`, `FIREBASE_API_KEY`, `MERCADOPAGO_ACCESS_TOKEN`, `MERCADOPAGO_PUBLIC_KEY`, `MERCADOPAGO_WEBHOOK_SECRET`, `BILLING_ENABLED`, `BILLING_ENFORCEMENT`. André informou que `MERCADOPAGO_PUBLIC_KEY` e `MERCADOPAGO_WEBHOOK_SECRET` já estão cadastrados em Produção e Prévias; o webhook ainda não está configurado/homologado no painel.
- GitHub Actions/Cloudflare: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_BACKUP_API_TOKEN`, `R2_BACKUP_ACCESS_KEY_ID`, `R2_BACKUP_SECRET_ACCESS_KEY`.
- Domínios de produção: `saluve.com.br`, `www.saluve.com.br` e o subdomínio workers.dev do Worker `saluve`.

## 2. Backups

### D1 (workflow versionado nesta release)

- Workflow `.github/workflows/backup-d1.yml`: exportação somente-leitura (`wrangler d1 export --remote`), SHA-256, teste de restauração em SQLite local efêmero do runner (import + `PRAGMA integrity_check` + contagens agregadas por tabela), upload para `saluve-backups-privados/d1/` e conferência byte a byte do objeto baixado.
- Agendamento diário 06:17 UTC só entra em vigor após o merge na `main` (regra do GitHub Actions). O workflow contém apenas agendamento e acionamento manual; não aplica migrações.
- Retenção proposta: manter diários por 90 dias e um mensal por 12 meses. A expiração automática (lifecycle do R2) só deve ser ativada por decisão do André, pois apaga cópias antigas.
- Evidência de backup verificado em 27/12/2026: [workflow run 52160573647](https://github.com/psicoandremarcos/Saluve.-/actions/runs/52160573647) concluiu exportação, teste SQLite local com `PRAGMA integrity_check`, upload ao R2 privado, download e comparação byte a byte/SHA-256. A execução anterior [52158210720](https://github.com/psicoandremarcos/Saluve.-/actions/runs/52158210720) falhou na exportação por permissão; ela foi seguida pela execução bem-sucedida. Isso comprova uma cópia verificada, não uma política contínua de retenção.
- O D1 tem Time Travel nativo (restauração pontual dos últimos 7 dias no plano atual), que não substitui a cópia externa no R2.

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

- Fluxo: branch própria → PR → `validate.yml` (segurança das regras + testes/smoke + auditoria de dependências com nível crítico + typecheck + build) verde → revisão do André → merge na `main` → deploy automático do Worker. Nunca commitar direto na `main` (hoje ela não tem proteção de branch — ativar proteção exigindo PR e checks é decisão recomendada).
- Migrações de dados: apenas aditivas e idempotentes (novos campos opcionais, leitura compatível com o formato antigo), com registro neste documento, backup prévio confirmado e script de reversão. Nunca renomear coleção/campo em produção sem período de dupla leitura.
- Rollback de código: reverter o commit/PR e redeployar, ou republicar a versão anterior do Worker no painel Cloudflare (Deployments). Rollback de código não mexe nos bancos.
- Rollback de regras do Firestore: republicar a versão anterior de `firestore.rules` (histórico no Firebase Console). Regras novas devem ser testadas no emulador antes.
- Registro de alterações de estrutura: acrescentar entrada datada na seção 7 deste arquivo a cada mudança de coleção/campo/índice.

## 4. Segurança — revisão e correções

Pontos fortes já existentes: `firestore.rules` com negação padrão, e-mail verificado, profissional aprovado, isolamento por `ownerId`, campos imutáveis (`ownerId`, `patientId`, `createdAt`), validação de tipos/tamanhos, `audit_logs` imutáveis; Worker valida ID token do Firebase e aprovação para a rota de IA, CORS restrito aos domínios de produção, segredos fora do frontend.

Riscos e correções propostas nesta branch/PR:

- **Preview compartilha o D1 de produção**: em `wrangler.jsonc`, `env.preview` usa o mesmo `database_id` de produção. Testes/preview podem alterar assinaturas reais. Correção: criar D1 separado de preview e trocar o `preview_database_id`/binding do ambiente preview (requer decisão/ação na Cloudflare; não feito automaticamente para não quebrar o preview atual).
- **Preview lê o Firestore de produção**: `saluve-preview` usa a mesma configuração Firebase. Até existir projeto/banco de testes separado, preview deve ser tratado como produção (somente leitura); não testar atendimento nem gravar dados nele.
- **Login na prévia não validado**: o teste do PR #30 falhou porque o domínio da prévia não está autorizado no Firebase Authentication. Autorizar esse domínio é pré-requisito manual; nenhuma configuração foi alterada nesta release.
- **`audit_logs` só admin criava**: profissionais não conseguiam registrar operações (lacuna de LGPD). Correção nas regras: profissional aprovado pode criar log imutável apenas em seu próprio nome (`actorId == uid`), sem ler/editar/apagar logs.
- **Financeiro sem vínculo verificado**: `financial_records` aceitava `patientId` arbitrário. Correção: exigir paciente do próprio profissional quando `patientId` estiver presente.
- **Regras do atendimento ainda não publicadas**: `firestore.rules` da release contém regras para sessões e anotações, preservando as proteções de #27. Não há workflow que publique `firestore.rules` no merge da `main`; validação e deploy Cloudflare não publicam regras Firebase. As regras foram adicionadas ao código, mas não aplicadas a nenhum projeto. `VITE_ATENDIMENTO_ENABLED` mantém o fluxo dormente por padrão.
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
| Preview | branch → `saluve-preview` | **hoje o mesmo de produção**; domínio não autorizado no Firebase Auth | **hoje o mesmo de produção** | atendimento desligado; somente leitura até separar |
| Testes | emulador local/CI | emulador | SQLite local | dados fictícios |

Separação completa (projeto Firebase de testes + D1 de preview) é gratuita nos planos atuais e recomendada antes de testes com escrita. `VITE_ATENDIMENTO_ENABLED` é uma flag de build definida no `.env`/ambiente de build; ausente ou diferente de `true`, preserva o fluxo legado e não monta o componente de atendimento.

O preview atualmente usa o Firestore de produção e seu domínio ainda não está autorizado no Firebase Authentication. Para validar o atendimento, primeiro autorizar o domínio no Firebase Auth do ambiente isolado, provisionar/selecionar projeto Firebase e banco Firestore de teste, apontar o build para eles e usar somente conta aprovada e paciente fictício. No Firebase Console, selecionar **o projeto de teste** → **Firestore Database** → **Rules** → revisar/publicar o conteúdo de `firestore.rules` desta branch release no banco selecionado. Depois configurar `VITE_ATENDIMENTO_ENABLED=true` somente nesse build e executar o roteiro em [Fluxo de atendimento](fluxo-atendimento.md). Não publicar regras de teste no projeto de produção para habilitar o preview compartilhado. A publicação de regras de produção requer revisão e autorização expressa do André.

## 7. Registro de alterações de estrutura

- 27/12/2026: criado bucket R2 privado `saluve-backups-privados`; workflow de backup do D1; regras: criação de `audit_logs` pelo profissional aprovado em seu nome, vínculo de paciente no financeiro e novas regras de atendimento para `atendimento_sessoes`/`anotacoes`. Regras de atendimento versionadas, ainda não publicadas. Nenhuma coleção, documento ou ID foi migrado ou alterado nesta release.

## 8. Validação pré-produção (checklist)

- [ ] `validate.yml` verde no PR (regras de segurança, testes/smoke, audit de dependências, typecheck e build).
- [ ] Regras testadas no emulador: isolamento entre profissionais, não aprovado sem acesso, admin, `audit_logs`, financeiro vinculado.
- [ ] Manter `VITE_ATENDIMENTO_ENABLED=false` até aprovação/publicação das regras, autorização do domínio no Firebase Auth e teste logado isolado com paciente fictício.
- [ ] Projeto/banco Firestore de teste isolado configurado; publicar nele manualmente as regras da release e executar o teste logado do atendimento com paciente fictício. Nenhum workflow publica regras automaticamente.
- [ ] Backup do D1 executado, objeto no R2 conferido e restauração local íntegra.
- [ ] Backup do Firestore definido/aprovado (custo) e restauração testada em banco separado.
- [ ] Login e leitura (somente leitura) de pacientes, anamnese, relatórios, agenda, financeiro e Play em preview; testar atendimento apenas em Firebase isolado, após publicar as regras da release nesse ambiente.
- [ ] Aprovação do André para merge/publicação.

## 9. Módulos do produto

- **Acesso:** login/cadastro Firebase; primeiro perfil profissional fica pendente, aprovação/reprovação/suspensão é administrativa.
- **Conta e planos:** catálogo Individual, Profissional, Clínica e Municipal, trial, checkout e controle de acesso no Worker; por padrão, billing e enforcement ficam desligados e a interface apresenta “Em breve”.
- **Administração:** aprovação de contas, configurações e auditoria.
- **Clínica:** pacientes, anamnese, avaliação/pareceres, intervenções, ABA (programas e sessões), rastreamentos e evoluções/relatórios.
- **Operação:** agenda, financeiro e biblioteca.
- **Saluve Play:** atividades/catálogo, jogos/missões, resultados, seis mascotes, habitats e tutor de idiomas Lumi.
- **Sessões/atendimento:** fluxo do PR #29 integrado, mas dormente na v1.0.0 (`VITE_ATENDIMENTO_ENABLED=false` por padrão). Desligado, mantém a clínica como na `main`, sem controles de sessão e sem consultas a `atendimento_sessoes`. Ligado, exige regras publicadas e aplica o fluxo de iniciar/retomar/encerrar; as regras exigem profissional aprovado, paciente próprio, vínculo imutável e proíbem apagar sessão/anotações. Login e teste com paciente fictício pendentes: o domínio da prévia não está autorizado no Firebase Auth e as regras estão versionadas, não publicadas.

## 10. Worker — rotas integradas

- `GET /api/status`, `GET /api/plans` (catálogo legado), `POST /api/language/chat`.
- Billing: `GET /api/billing/status`, `/plans`, `/access`, `/limits/check`, `/registration`, `/trial`, `/subscription`, `/payments`; operações autenticadas `POST /registration`, `/trial`, `/checkout`, `/renew`, `/change-plan`, `/cancel`, `/proposals`, `/proposals/:id/accept`.
- Administração financeira: `GET /api/billing/admin/overview`, `/settings`, `/proposals`; `PUT /api/billing/admin/plans`, `/settings`; `POST /api/billing/admin/users/:uid/status`, `/proposals`.
- `POST /api/mercadopago/webhook`: continua desabilitado até configurar e homologar o endpoint no painel e autorizar a ativação.
- Com `BILLING_ENABLED` ausente/`false`, portal, trial, checkout, webhook e operações D1 não executam consultas nem chamadas ao provedor; endpoints retornam estado ou indisponibilidade controlada. `BILLING_ENFORCEMENT` também fica ausente/`false`; o acesso legado aprovado não consulta tabelas D1.

## 11. Ambientes, publicação e atualização contínua

| Ambiente | Aplicação | Dados | Uso seguro |
|---|---|---|---|
| Desenvolvimento | Vite/Worker local | Firebase e D1 locais ou mocks | dados fictícios; não apontar Wrangler para D1 de produção em testes de escrita |
| Homologação/Preview | Workers/preview | atualmente compartilha Firebase e D1 de produção; domínio não autorizado no Firebase Auth | somente leitura até separar projeto Firebase e D1; testes de cobrança só com sandbox isolado |
| Produção | `main` → Worker `saluve` | Firebase/Firestore e D1 reais | deploy somente após revisão e aprovação do André |

Fluxo rastreável: branch → PR com `npm test`, `npm run lint`, `npm run build`, auditoria de dependências e validação de regras → revisão/aprovação → merge na `main` → workflow de publicação Cloudflare → verificação do bundle por commit. Os workflows existentes de deploy Cloudflare, Android e backup são mantidos. O deploy é automatizado na `main`; não foi executado por esta PR.

Rollback de código: reverter o merge/commit ou republicar a versão anterior do Worker pelo histórico de deployments, sem alterar bancos. Se uma migração for autorizada no futuro, interromper billing primeiro e restaurar apenas conforme o procedimento de backup verificado; não reverter banco com `DROP`, limpeza ou sobrescrita.

**Publicação/ativação do atendimento:** nenhum workflow publica regras Firestore. A ativação depende, nesta ordem, de aprovação expressa do André e publicação das regras em ambiente autorizado; autorização do domínio de preview no Firebase Authentication; teste logado com paciente fictício em projeto/banco isolados; e só então definir `VITE_ATENDIMENTO_ENABLED=true` no build de teste. A v1.0.0 mantém a flag `false`: ficha clínica funciona como na `main`, sem controles de sessão ou chamadas a `atendimento_sessoes`. O preview atual compartilha dados Firestore de produção e não é seguro para teste com escrita. Nenhuma regra foi publicada ou flag ativada nesta release.

## 12. Android e PWA/web

- Android: workflow `.github/workflows/android.yml` instala dependências, compila a web, sincroniza Capacitor, gera APK `debug` e publica artefato do workflow. Validar instalação, login, navegação e módulos em aparelho/emulador. Nenhuma publicação em loja é declarada.
- Web/PWA: a aplicação é servida como SPA com assets fingerprintados e HTML revalidado; não há service worker nem cache offline registrado neste repositório. O cliente consulta `version.json` e mostra discretamente “Nova versão disponível”; só recarrega se a pessoa escolher “Atualizar”. Não força reload nem descarta a sessão em segundo plano. Enquanto isso, evitar atualizar com formulários/anotações não salvos.
- A publicação da web não equivale a publicação de um app na Play Store/App Store.
