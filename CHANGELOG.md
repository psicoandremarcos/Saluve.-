- Pix avulso Mercado Pago (endpoint/UI/webhook) em homologação sandbox, enforcement de plano com grandfather/admin, atendimento em produção e retry/fallback Gemini da Lumi (EN/ES). Sem cobrança real e sem tocar pacientes reais.
# Changelog

## 1.1.1 — 2026-12-28

- Homologação sandbox concluída em 28/12/2026: pagamento aprovado reconciliado e assinatura ativa na prévia isolada, webhook inválido recusado (401) e duplicado idempotente. `BILLING_ENABLED` ligado em produção com `MERCADOPAGO_MODE=production`; `BILLING_ENFORCEMENT` permanece desligado até deliberação, para não bloquear contas reais existentes.

- Webhook Mercado Pago: diagnostico do 503 (painel apontando para producao com billing desligado), reconciliacao server-side segura na leitura da assinatura e em POST /api/billing/reconcile (confirmacao oficial de preapproval/pagamentos, sem liberar sem validacao), webhook assinado com billing desligado confirmado sem gravar/liberar. Pix avulso permanece pendente e nao bloqueia o cartao.
- Homologação: ADMIN_EMAIL versionado nas prévias (sincronização Wrangler/painel), erro de configuração do billing com mensagem amigável e prévia isolada em sandbox com atendimento habilitado.

## 1.1.0 - 2026-12-28

- Secao 14 publicada em producao: isolamento de pacientes e acesso administrativo auditado (PR #31).
- Pre-cadastro na agenda com conversao em paciente (PR #32), com regras do Firestore unificadas ao isolamento da secao 14.
- Preview isolado: D1 e billing sandbox proprios nas previas, sem apontar para producao (PR #33).
- Correcoes de CI: bun.lock regenerado e testes admin-api atualizados para o fluxo runQuery.
- Flags BILLING_ENABLED, BILLING_ENFORCEMENT e VITE_ATENDIMENTO_ENABLED permanecem desligadas; sem cobranca real.

## 1.0.1 - 2026-12-27

- Seção 14: isolamento de pacientes por proprietário e profissionais explicitamente vinculados nas regras do Firestore e no backend.
- Acesso administrativo global somente pelo Worker, com motivo obrigatório para dados clínicos, sessão administrativa curta e auditoria imutável em audit_logs.
- Contorno sem Blaze: sem chave de conta de serviço (projeto sem permissão para gerá-la), o Worker usa o token do administrador principal e abre sessão auditada atomicamente; ver docs/SECAO14_ISOLAMENTO_ADMIN.md.
- Testes de regras no emulador do Firestore e testes do endpoint administrativo no CI.
