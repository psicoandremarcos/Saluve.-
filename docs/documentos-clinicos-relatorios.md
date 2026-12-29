# Documentos clínicos e relatórios Saluve

## O que foi implementado
- **Documentos recebidos**: upload de PDF, DOC, DOCX, JPG e PNG (até 20 MB) para o Firebase Storage em `clinical-documents/{ownerId}/{patientId}/{documentoId}.{ext}` — nunca localStorage/IndexedDB como armazenamento principal e nunca arquivo grande/base64 no Firestore.
- **Metadados** em `clinical_documents` (ownerId, patientId, origem, categoria, descrição, nome original, MIME, tamanho, extensão, storagePath, data do documento, versão, relatorioId, seções, status, criadoEm/atualizadoEm, criadoPor).
- **Auditoria** em `clinical_document_audit` (criação, download, edição de metadados, exclusão, geração de relatório), sem conteúdo clínico no log e sem permissão de alteração/exclusão.
- **Relatórios Saluve**: gerador do Parecer Técnico-Psicopedagógico na estrutura do modelo clínico original do proprietário (título, subtítulo, 8 seções numeradas e fecho com Município – UF, data por extenso, assinatura e "Psicopedagogo"). Preenchimento só com dados registrados; seção sem registro fica vazia e sinalizada na prévia editável. BNCC e Referências só entram se o profissional completar. Natureza não diagnóstica explícita.
- **PDF A4** gerado sem biblioteca externa, salvo no Storage como nova versão (v1, v2, …), preservando versões anteriores, listadas em Documentos clínicos > Relatórios Saluve.
- **Exclusão** definitiva do arquivo e dos metadados, mantendo a auditoria.
- Download autenticado via SDK, sem URL pública permanente.

## Segurança
- `storage.rules`: só o dono (`request.auth.uid == ownerId`) lê/exclui; escrita valida contentType e tamanho (≤ 20 MB); todo o resto negado.
- `firestore.rules`: `clinical_documents` e `clinical_document_audit` isolados por ownerId, com validador de campos/tipos; campos de identidade imutáveis na atualização.
- O PDF do modelo original com dados de paciente **não** foi commitado (repositório público); apenas a estrutura anonimizada foi implementada.

## Pré-requisitos antes de homologar (ação do proprietário)
1. Confirmar no console do Firebase se o bucket do Storage está ativo no projeto (o `storageBucket` já está na configuração). Dependendo do plano/bucket, pode ser necessário ativar o Storage ou o plano Blaze.
2. Publicar as regras em ambiente de homologação: `firebase deploy --only storage,firestore:rules` apontando para o projeto de homologação — **não** publicar em produção sem autorização expressa.
3. Alternativa local: emuladores com `firebase emulators:start --only auth,firestore,storage`.

## Roteiro de homologação (dados fictícios)
1. Entrar com conta de teste A, criar paciente fictício.
2. Documentos clínicos > Documentos recebidos: anexar PDF, DOCX, JPG e PNG válidos; tentar `.exe`, `.html`, `.svg`, PDF com MIME trocado e arquivo > 20 MB (todos devem ser recusados).
3. Baixar cada anexo e conferir o conteúdo; excluir um e confirmar que some da lista e do Storage.
4. Pareceres: selecionar o paciente, montar a prévia, conferir identificação/idade calculada, seções pendentes sinalizadas (BNCC/Referências vazias), editar uma seção e gerar o PDF salvando a v1.
5. Gerar novamente e confirmar v2 em Documentos clínicos > Relatórios Saluve, com a v1 ainda baixável.
6. Entrar com conta de teste B e confirmar que nenhum documento/relatório da conta A aparece nem é acessível.
7. Conferir `clinical_document_audit` com os eventos, sem conteúdo clínico.

## Validação automatizada
`npm test` (inclui `tests/documentos-clinicos.test.mjs`), `npm run lint` e `npm run build`.
