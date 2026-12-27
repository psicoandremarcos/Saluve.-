# Fluxo obrigatório de abertura/encerramento de atendimento

## Estado nesta release
O fluxo do PR #29 está integrado, mas **desligado por padrão** via `VITE_ATENDIMENTO_ENABLED=false` (veja `.env.example`). Desligado, o app preserva o comportamento anterior da `main`: ficha clínica abre normalmente, não mostra controles de sessão e não monta o componente que consulta `atendimento_sessoes`. Ligado com valor exato `true`, aplica-se o fluxo abaixo.

## Comportamento
- Tela inicial (`dashboard`): painel/agenda/resumo/módulos/indicadores agregados. Nenhuma ficha é restaurada: `focusedPatientId` e a sessão nascem `null` a cada carregamento e não há persistência da última ficha.
- Abertura: em Pacientes ou em módulo clínico, selecionar paciente e clicar **INICIAR ATENDIMENTO**. Só então a ficha/módulos clínicos (anamnese, avaliações, intervenções, ABA, triagens, evoluções, pareceres/relatórios) são renderizados, sempre com o paciente da sessão.
- Sessão persistida em `atendimento_sessoes/{id}`: paciente, profissional (`ownerId`/`professionalId`), início, fim, `lastSeenAt`, status `em_atendimento`/`concluido`. Auditoria em `audit_logs` (`atendimento_iniciado`, `atendimento_retomado`, `atendimento_encerrado`), sem conteúdo clínico.
- Anotações da sessão em `atendimento_sessoes/{id}/anotacoes/{noteId}` (append por anotação; autosave atualiza só a anotação corrente, sem sobrescrever anteriores), vinculadas a paciente/profissional/sessão/data-hora, com indicador visual (salvando/salvo/pendente/erro), rascunho local imediato e reenvio ao voltar a conexão.
- Encerramento: **ENCERRAR ATENDIMENTO** confirma pendências, grava `concluido` + horário, relê o documento para confirmar persistência, limpa estado clínico da interface e volta ao painel. Nada clínico é apagado; regras negam `delete`.
- Interrupção ≠ encerramento: fechar/atualizar sem encerrar mantém sessão e anotações. Ao reentrar, apenas aviso discreto (sem ficha/nome em destaque) com **Retomar** ou **Encerrar**; rascunho não sincronizado é recuperado para o mesmo profissional/paciente/sessão.
- Segurança: troca de paciente bloqueada durante a sessão; logout limpa a interface clínica; bloqueio de tela após 15 min de inatividade (sem encerrar); regras Firestore exigem aprovação, `ownerId == uid`, paciente do próprio profissional (`ownsPatient`), vínculo imutável e conclusão irreversível.
- Integração: agenda/pacientes que navegam com paciente apenas pré-selecionam (não abrem ficha); financeiro e demais módulos administrativos não foram alterados nem expõem clínica.

## Antes de ativar/testar (obrigatório)
As regras novas de `firestore.rules` estão versionadas, mas não foram publicadas. Nenhum workflow do repositório publica regras Firebase automaticamente no merge para `main`; os workflows de validação e deploy Cloudflare não fazem esse deploy. O teste do PR #30 identificou que o domínio de preview não está autorizado no Firebase Authentication. O preview atual usa o Firestore de produção; não publicar regras nem autorizar domínio em produção apenas para habilitar o teste.

Ordem para a próxima versão:
1. Obter aprovação expressa do André e publicar manualmente as regras em ambiente autorizado: Firebase Console → selecionar projeto de teste → **Firestore Database** → **Rules** → revisar `firestore.rules` da release → **Publish**. Não publicar em produção sem autorização expressa do André.
2. Autorizar o domínio de preview no Firebase Authentication do projeto de teste (**Authentication → Settings → Authorized domains**), sem alterar a configuração de produção.
3. Apontar o ambiente de teste ao Firebase isolado, usar conta aprovada e paciente fictício, e executar o roteiro abaixo. O domínio não autorizado atualmente bloqueia login na prévia.
4. Somente depois dos passos anteriores, configurar `VITE_ATENDIMENTO_ENABLED=true` no build de teste e validar o fluxo. Manter a flag desligada na v1.0.0.

Com a flag desligada, não há chamadas a `atendimento_sessoes` e a clínica mantém o comportamento da `main`. Com a flag ligada, até regras compatíveis serem publicadas no ambiente isolado, a criação da sessão é negada e nenhuma ficha abre.

## Roteiro de teste manual (dados de teste identificados)
1. Entrar: painel limpo, sem ficha, mesmo após atualizar a página.
2. Pacientes → selecionar paciente de teste → INICIAR ATENDIMENTO → ficha abre.
3. Escrever anotação, aguardar "Salvo às …"; registrar e iniciar nova anotação; repetir.
4. Atualizar/fechar sem encerrar → reentrar: painel limpo + aviso de interrompido → Retomar (anotações/rascunho presentes) ou Encerrar.
5. ENCERRAR ATENDIMENTO → volta ao painel, sem ficha/abas clínicas; atualizar continua limpo.
6. Nova consulta exige selecionar paciente e iniciar de novo; anotações anteriores permanecem na sessão encerrada.
7. Tentar trocar de paciente durante a sessão: bloqueado. Logout durante sessão: interface limpa; ao reentrar, aviso de interrompido.

## Pendências honestas
- Teste logado ainda não executado: login na prévia falha porque o domínio não está autorizado no Firebase Authentication, e as regras de atendimento não foram publicadas. Depende das quatro etapas acima, em ambiente isolado e sem pacientes reais.
- Autosave garantido para as anotações da sessão; formulários internos dos módulos existentes mantêm seus salvamentos atuais (não foram recriados).
- Rascunho local fica no aparelho até sincronizar/encerrar confirmado; avaliar política de retenção em aparelho compartilhado.
