# Fluxo obrigatório de abertura/encerramento de atendimento

## Comportamento
- Tela inicial (`dashboard`): painel/agenda/resumo/módulos/indicadores agregados. Nenhuma ficha é restaurada: `focusedPatientId` e a sessão nascem `null` a cada carregamento e não há persistência da última ficha.
- Abertura: em Pacientes ou em módulo clínico, selecionar paciente e clicar **INICIAR ATENDIMENTO**. Só então a ficha/módulos clínicos (anamnese, avaliações, intervenções, ABA, triagens, evoluções, pareceres/relatórios) são renderizados, sempre com o paciente da sessão.
- Sessão persistida em `atendimento_sessoes/{id}`: paciente, profissional (`ownerId`/`professionalId`), início, fim, `lastSeenAt`, status `em_atendimento`/`concluido`. Auditoria em `audit_logs` (`atendimento_iniciado`, `atendimento_retomado`, `atendimento_encerrado`), sem conteúdo clínico.
- Anotações da sessão em `atendimento_sessoes/{id}/anotacoes/{noteId}` (append por anotação; autosave atualiza só a anotação corrente, sem sobrescrever anteriores), vinculadas a paciente/profissional/sessão/data-hora, com indicador visual (salvando/salvo/pendente/erro), rascunho local imediato e reenvio ao voltar a conexão.
- Encerramento: **ENCERRAR ATENDIMENTO** confirma pendências, grava `concluido` + horário, relê o documento para confirmar persistência, limpa estado clínico da interface e volta ao painel. Nada clínico é apagado; regras negam `delete`.
- Interrupção ≠ encerramento: fechar/atualizar sem encerrar mantém sessão e anotações. Ao reentrar, apenas aviso discreto (sem ficha/nome em destaque) com **Retomar** ou **Encerrar**; rascunho não sincronizado é recuperado para o mesmo profissional/paciente/sessão.
- Segurança: troca de paciente bloqueada durante a sessão; logout limpa a interface clínica; bloqueio de tela após 15 min de inatividade (sem encerrar); regras Firestore exigem aprovação, `ownerId == uid`, paciente do próprio profissional (`ownsPatient`), vínculo imutável e conclusão irreversível.
- Integração: agenda/pacientes que navegam com paciente apenas pré-selecionam (não abrem ficha); financeiro e demais módulos administrativos não foram alterados nem expõem clínica.

## Antes de testar na prévia (obrigatório)
As regras novas de `firestore.rules` precisam estar publicadas no ambiente de teste/prévia. Sem isso, iniciar atendimento falha de forma segura (nenhuma ficha abre) porque `atendimento_sessoes` ainda não é permitida. Não publicar em produção sem autorização.

## Roteiro de teste manual (dados de teste identificados)
1. Entrar: painel limpo, sem ficha, mesmo após atualizar a página.
2. Pacientes → selecionar paciente de teste → INICIAR ATENDIMENTO → ficha abre.
3. Escrever anotação, aguardar "Salvo às …"; registrar e iniciar nova anotação; repetir.
4. Atualizar/fechar sem encerrar → reentrar: painel limpo + aviso de interrompido → Retomar (anotações/rascunho presentes) ou Encerrar.
5. ENCERRAR ATENDIMENTO → volta ao painel, sem ficha/abas clínicas; atualizar continua limpo.
6. Nova consulta exige selecionar paciente e iniciar de novo; anotações anteriores permanecem na sessão encerrada.
7. Tentar trocar de paciente durante a sessão: bloqueado. Logout durante sessão: interface limpa; ao reentrar, aviso de interrompido.

## Pendências honestas
- Teste logado na prévia com paciente de teste ainda não executado: depende de publicar as regras em ambiente de teste e de acesso logado com dados de teste (não usar pacientes reais). Build/tsc executados localmente (ver PR).
- Autosave garantido para as anotações da sessão; formulários internos dos módulos existentes mantêm seus salvamentos atuais (não foram recriados).
- Rascunho local fica no aparelho até sincronizar/encerrar confirmado; avaliar política de retenção em aparelho compartilhado.
