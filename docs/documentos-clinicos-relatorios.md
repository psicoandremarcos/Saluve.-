# Documentos clínicos e relatórios Saluve

## O que foi implementado
- **Documentos recebidos**: upload de PDF, DOC, DOCX, JPG e PNG (até 20 MB) para o Cloudflare R2 privado (bucket `saluve-documentos-privados`, acesso público desabilitado) via Worker autenticado, em `clinical-documents/{ownerId}/{patientId}/{documentoId}.{ext}` — nunca localStorage/IndexedDB como armazenamento principal e nunca arquivo grande/base64 no Firestore.
- **Metadados** em `clinical_documents` (ownerId, patientId, origem, categoria, descrição, nome original, MIME, tamanho, extensão, storagePath, data do documento, versão, relatorioId, seções, status, criadoEm/atualizadoEm, criadoPor).
- **Auditoria** em `clinical_document_audit` (criação, download, edição de metadados, exclusão, geração de relatório), sem conteúdo clínico no log e sem permissão de alteração/exclusão.
- **Relatórios Saluve**: gerador do Parecer Técnico-Psicopedagógico na estrutura do modelo clínico original do proprietário (título, subtítulo, 8 seções numeradas e fecho com Município – UF, data por extenso, assinatura e "Psicopedagogo"). Preenchimento só com dados registrados; seção sem registro fica vazia e sinalizada na prévia editável. BNCC e Referências só entram se o profissional completar. Natureza não diagnóstica explícita.
- **PDF A4** gerado sem biblioteca externa, salvo no R2 como nova versão (v1, v2, …), preservando versões anteriores, listadas em Documentos clínicos > Relatórios Saluve.
- **Exclusão** definitiva do arquivo e dos metadados, mantendo a auditoria.
- Download autenticado via SDK, sem URL pública permanente.

## Segurança
- Worker `/api/documentos/{patientId}/{documentoId}.{ext}`: exige ID token Firebase válido, a chave no R2 inclui o uid verificado (isolamento entre contas), valida tipo/tamanho (≤ 20 MB), respostas `private, no-store` e download como anexo. Bucket sem acesso público; preview usa bucket separado `saluve-documentos-preview`.
- `firestore.rules`: `clinical_documents` e `clinical_document_audit` isolados por ownerId, com validador de campos/tipos; campos de identidade imutáveis na atualização.
- O PDF do modelo original com dados de paciente **não** foi commitado (repositório público); apenas a estrutura anonimizada foi implementada.

## Publicação
Sem Blaze/pagamento novo: o R2 já estava ativo na conta Cloudflare (nível gratuito) e os buckets privado/preview foram criados sem acesso público. As regras do Firestore (`clinical_documents`/`clinical_document_audit`) precisam estar publicadas no projeto Firebase; o deploy do Worker/app ocorre pelo workflow na `main`.

## Roteiro de homologação (dados fictícios)
1. Entrar com conta de teste A, criar paciente fictício.
2. Documentos clínicos > Documentos recebidos: anexar PDF, DOCX, JPG e PNG válidos; tentar `.exe`, `.html`, `.svg`, PDF com MIME trocado e arquivo > 20 MB (todos devem ser recusados).
3. Baixar cada anexo e conferir o conteúdo; excluir um e confirmar que some da lista e do R2.
4. Pareceres: selecionar o paciente, montar a prévia, conferir identificação/idade calculada, seções pendentes sinalizadas (BNCC/Referências vazias), editar uma seção e gerar o PDF salvando a v1.
5. Gerar novamente e confirmar v2 em Documentos clínicos > Relatórios Saluve, com a v1 ainda baixável.
6. Entrar com conta de teste B e confirmar que nenhum documento/relatório da conta A aparece nem é acessível.
7. Conferir `clinical_document_audit` com os eventos, sem conteúdo clínico.

## Validação automatizada
`npm test` (inclui `tests/documentos-clinicos.test.mjs`), `npm run lint` e `npm run build`.
