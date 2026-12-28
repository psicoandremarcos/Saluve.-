# Seção 14 — isolamento de pacientes e acesso do administrador principal

## Escopo e estado desta entrega

Esta branch contém a primeira etapa das regras de isolamento por paciente e da API administrativa autenticada pelo Worker. **A implementação ainda não está pronta para produção nem para merge**: os vínculos de profissionais não têm um fluxo seguro de atribuição, os testes do Firestore Emulator e o passo correspondente no CI não foram adicionados, e a validação completa de lint/build não foi executada. Não foi feito deploy, alteração de dados reais, merge ou migração em massa.

| Requisito | Estado | Evidência e pendência |
| --- | --- | --- |
| 1. Propriedade aditiva e compatibilidade com legados | Parcial | Tipos e serviços incluem `patientId`, `ownerId`, `createdBy`, `assignedProfessionalIds`, `clinicId` e `institutionId` quando disponíveis. Não há backfill em massa. Validar todos os fluxos de escrita e a compatibilidade dos documentos legados antes de publicar. |
| 2. Isolamento backend e Firestore | Parcial | As regras removem o bypass administrativo das coleções clínicas, autorizam o dono ou profissional explicitamente atribuído no documento do paciente e não usam `clinicId`/`institutionId` para conceder acesso. A atribuição de profissionais ainda não tem fluxo autorizado funcional; queries por profissionais atribuídos e testes para acesso por ID/URL ainda precisam de validação no emulador. |
| 3. Admin global somente pelo backend | Parcial | O endpoint `POST /api/admin/firestore` valida o ID token, compara o e-mail autenticado com `ADMIN_EMAIL` configurado no Worker e falha fechado com `503` se faltar `FIREBASE_SERVICE_ACCOUNT_JSON`. As principais leituras administrativas usam essa API. Cobrir e validar todos os fluxos de contas, aprovações, planos, suporte e auditoria antes do rollout. |
| 4. Auditoria administrativa | Parcial | A API grava eventos com uid/e-mail, ação, coleção, documento, horário do servidor e paciente/motivo quando aplicável antes de responder ou aplicar alterações; falha de auditoria interrompe a operação. Regras negam leitura/escrita direta de `audit_logs`. Faltam validação de ponta a ponta e confirmação de cobertura de todos os caminhos administrativos. |
| 5. Testes automatizados | Incompleto | Há testes unitários com mocks para autenticação, auditoria fail-closed e leitura administrativa. Não há testes do Firestore Emulator nem configuração deles no CI; os cenários exigidos com contas fictícias A, B e profissional atribuído continuam pendentes. |
| 6. Documentação e rollout | Parcial | Este documento descreve limitações, rollout e checklist manual. |
| 7. Revisão e autorização antes de publicação | Pendente | Abrir como PR draft para revisão. Não mergear nem publicar regras sem autorização explícita do André após os testes e validação manual. |

## Modelo de propriedade e vínculos

- `patients/{patientId}.ownerId` continua sendo a fonte da propriedade. O dono mantém acesso aos seus documentos existentes.
- Um profissional aprovado acessa um paciente quando seu uid está em `assignedProfessionalIds` **no documento do paciente**. Atribuição explícita não é implementada nesta etapa; alteração direta desse campo pelas regras é negada.
- `clinicId` e `institutionId` são apenas metadados e nunca concedem acesso.
- Documentos clínicos relacionados carregam os campos de propriedade/vínculo opcionais quando criados pelos serviços atualizados. Registros legados não são reescritos em massa; atualizações devem ser oportunistas e aditivas, sem substituir ou remover campos preexistentes.
- Os testes automatizados e a validação manual devem usar apenas contas e pacientes fictícios em emulador/prévia.

## Regras e API administrativa

As regras de `firestore.rules` aplicam dono/vínculo em leituras, listagens, criação, atualização e exclusão das coleções clínicas, incluindo registros vinculados ao paciente. O bypass direto do administrador principal foi removido dessas coleções. O acesso de administrador principal a dados globais deve passar pelo Worker, autenticado por Firebase ID token e e-mail principal configurado no servidor, usando `FIREBASE_SERVICE_ACCOUNT_JSON` apenas como secret do Worker.

Não incluir a chave de serviço em código, frontend, repositório ou logs. A API retorna indisponibilidade se o secret estiver ausente ou inválido. O endpoint exige motivo em operações clínicas e grava a auditoria antes de responder ou persistir a alteração.

## Rollout seguro

1. Completar o fluxo seguro de atribuição, os testes de emulador e a validação de todas as rotas administrativas.
2. Configurar `ADMIN_EMAIL` e `FIREBASE_SERVICE_ACCOUNT_JSON` como secrets/variáveis do Worker autorizado, sem colocar a chave no repositório.
3. Implantar o Worker com o endpoint administrativo e verificar, em prévia e com dados fictícios, que a autenticação, auditoria e operações falham fechadas.
4. **Somente depois** publicar as regras Firestore que removem o acesso clínico direto do administrador. Sem o Worker configurado primeiro, o admin fica intencionalmente sem acesso global.
5. Executar o checklist abaixo em prévia e obter autorização explícita do André antes de qualquer merge/publicação.

Nenhuma etapa de rollout ou publicação foi executada nesta branch.

## Checklist manual em prévia

- [ ] Criar contas fictícias A e B e um paciente fictício pertencente a A.
- [ ] Com A, criar/ler/atualizar os registros vinculados necessários para anamnese, evolução, ABA, documento, atendimento, agenda e financeiro.
- [ ] Com B, confirmar negação de listagem, get por ID, criação de filho para o paciente de A, atualização, exclusão e tentativa de autoatribuição.
- [ ] Confirmar que B não ganha acesso apenas por compartilhar `clinicId`/`institutionId`.
- [ ] Vincular explicitamente um profissional fictício ao paciente e confirmar que ele acessa somente os pacientes atribuídos, não outros registros de A.
- [ ] Confirmar que o admin principal não lê documentos clínicos diretamente pelo SDK Firestore, mas acessa via Worker com motivo e evento de auditoria.
- [ ] Confirmar que admin sem secret e profissional comum recebem negação/indisponibilidade e que nenhum deles consegue ler, criar, alterar ou excluir `audit_logs` diretamente.
- [ ] Verificar que falha ao gravar auditoria impede a consulta ou alteração administrativa.

## Validação registrada nesta branch

- Testes Node com mocks: `node --experimental-strip-types --test tests/*.test.mjs` — 29 aprovados.
- Verificador estático de regras: `node scripts/check-security-rules.mjs` — aprovado.
- `npm run lint -- --pretty false` não concluiu: `tsc` não está instalado no ambiente.
- `node scripts/verify-play-catalog.mjs` não concluiu porque `esbuild` não está instalado; portanto a suíte `npm test` completa não foi validada.
- `npm run build` não concluiu: `vite` não está instalado no ambiente.
- Testes do Firestore Emulator e passo CI do emulador permanecem pendentes.
- Nenhum paciente real ou dado real foi usado nos testes; não houve deploy, merge ou alteração de dados.
