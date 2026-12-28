# Changelog

## 1.0.1 - 2026-12-27

- Seção 14: isolamento de pacientes por proprietário e profissionais explicitamente vinculados nas regras do Firestore e no backend.
- Acesso administrativo global somente pelo Worker, com motivo obrigatório para dados clínicos, sessão administrativa curta e auditoria imutável em audit_logs.
- Contorno sem Blaze: sem chave de conta de serviço (projeto sem permissão para gerá-la), o Worker usa o token do administrador principal e abre sessão auditada atomicamente; ver docs/SECAO14_ISOLAMENTO_ADMIN.md.
- Testes de regras no emulador do Firestore e testes do endpoint administrativo no CI.
