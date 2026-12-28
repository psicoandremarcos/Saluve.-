# Seção 14 — isolamento de pacientes e acesso do administrador principal

## Estado desta entrega

Branch `feature/secao-14-isolamento-admin`, PR draft #31. **Não mergear nem publicar em produção sem autorização explícita do André após validação em prévia.** Nenhum dado real foi usado ou alterado; não houve migração em massa nem etapa destrutiva.

| Requisito | Estado | Evidência |
| --- | --- | --- |
| 1. Propriedade | Implementado, aditivo | Tipos/serviços incluem `patientId`, `ownerId`, `createdBy`, `assignedProfessionalIds`, `clinicId` e `institutionId` quando aplicável. Documentos legados sem os novos campos continuam acessíveis ao dono (teste de emulador). Sem backfill em massa. |
| 2. Isolamento backend + Firestore | Implementado e testado em emulador | `firestore.rules` autoriza dono ou profissional explicitamente atribuído no paciente; `clinicId`/`institutionId` nunca concedem acesso. Cobre pacientes, anamneses, evoluções, avaliações, pareceres, ABA (programas/sessões/trials), screenings, atendimentos, agenda e financeiro. |
| 3. Admin global só pelo backend | Implementado, aguarda secrets/prévia | `POST /api/admin/firestore` no Worker valida Firebase ID token, exige e-mail igual a `ADMIN_EMAIL` do Worker e `FIREBASE_SERVICE_ACCOUNT_JSON`; sem secret retorna 503 (fail-closed). Admin não lê dados clínicos direto pelo SDK. Usuário comum não cria `admins/{uid}`, não altera `role`/status/plano nem se autoatribui (testado). |
| 4. Auditoria administrativa | Implementado | Acesso/alteração clínica administrativa exige `reason` e grava `audit_logs` (admin uid/e-mail, ação, coleção, documento, `patientId`, motivo, data/hora do servidor) antes de responder/aplicar; se a auditoria falhar, a operação falha. Cliente comum/admin direto não lê nem escreve `audit_logs`. |
| 5. Clínicas/municípios | Implementado | Compartilhamento não é automático: mesmo `clinicId`/`institutionId` sem vínculo explícito é negado (teste de emulador). Vínculo é `assignedProfessionalIds` no paciente, alterável somente pelo backend administrativo auditado; cliente comum não edita esse campo. |
| 6. Testes A/B/admin | Emulador verde; prévia pendente | `tests/firestore-rules.emulator.mjs` (6 testes, contas/pacientes fictícios): A acessa o próprio paciente; B não lista, não abre por ID, não cria filho, não atualiza nem exclui em nenhuma coleção clínica; vinculado acessa só o paciente compartilhado; legado preservado; admin sem leitura clínica direta; autopromoção e forja de auditoria negadas. |
| 7. Entrega | PR draft | Este documento + descrição do PR com evidências. Merge/publicação dependem de autorização do André. |

## Validação registrada

- CI da branch (GitHub Actions, execução #230, commit `2cee1b3`): **sucesso** — verificação estática das regras (`scripts/check-security-rules.mjs`), instalação, `npm audit --audit-level=critical`, testes unitários, testes de isolamento no Firestore Emulator (`npm run test:rules:emulator`), lint e build.
- Os testes de emulador encontraram e corrigiram falhas reais de listagem de pacientes (regra `list` não pode depender do wildcard do documento; consultas de dono e de vinculado precisam de regras `list` separadas e prováveis a partir da query).
- `package-lock.json` não foi regenerado para as novas devDependencies de teste; o CI usa `npm install`. Regenerar o lockfile de forma controlada antes do merge, se o André preferir.

## Rollout seguro (não executado)

1. Configurar `ADMIN_EMAIL` e o secret `FIREBASE_SERVICE_ACCOUNT_JSON` no Worker (nunca no repositório/frontend/logs).
2. Publicar o Worker com o endpoint administrativo e validar em prévia, com contas e pacientes fictícios, o checklist abaixo.
3. **Somente depois** publicar as novas regras Firestore (elas removem o acesso clínico direto do admin; publicar antes do backend quebraria o painel administrativo).
4. Obter autorização explícita do André antes de merge/publicação em produção.

## Checklist manual em prévia (pendente, só dados fictícios)

- [ ] Contas fictícias A e B; A cadastra paciente fictício e registros de anamnese, evolução, ABA, documento, atendimento, agenda e financeiro.
- [ ] B não localiza em listagem/busca, não abre por URL/ID, não cria filho para o paciente de A, não atualiza nem exclui.
- [ ] Mesmo `clinicId`/`institutionId` sem vínculo não concede acesso a B.
- [ ] Profissional vinculado explicitamente (via backend admin) acessa somente o paciente vinculado.
- [ ] Admin principal consulta globalmente pelo backend, com motivo; sem secret ou como profissional comum, recebe negação/indisponibilidade.
- [ ] Cada consulta/alteração clínica do admin gera `audit_logs`; profissional comum não lê/altera/apaga auditoria; falha de auditoria bloqueia a operação.
- [ ] Tentativas de autopromoção (`admins/{uid}`, `role`, status/plano, autoatribuição) são negadas.
