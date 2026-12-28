# Pré-cadastro pela agenda

Branch `feature/pre-cadastro-agenda`, sem merge/publicação sem autorização.

## Fluxo
- Agenda > **Novo agendamento**: Nome da criança, Data de nascimento, Nome do responsável e Data da consulta (obrigatórios), com **Salvar agendamento**/**Cancelar**; idade calculada automaticamente.
- Reaproveita `patients` (`status: pre_cadastro`) e `appointments` (`status: pre_cadastrado`, `origin: pre_cadastro`), com `ownerId`/`createdBy` e `createdAt` do serviço; nenhuma coleção nova, agenda recriada ou paciente apagado.
- Aparece na agenda existente e em **Pré-cadastros do profissional**; sem anamnese/ficha completa e sem dados clínicos na etapa inicial.
- Duplicidade: mesma criança (nome normalizado + nascimento ou responsável) apenas na conta do profissional; oferece **Vincular ao existente**, sem duplicar e sem fusão automática.
- **Converter em paciente**: mantém nome/nascimento/responsável, muda para `active` e registra `convertedAt`; depois completar dados adicionais/contato/documentação/anamnese/histórico/clínica na ficha.
- Status: Pré-cadastrado, Agendado, Confirmado, Em atendimento, Concluído, Cancelado, Não compareceu.
- Privacidade (seção 14): listagens do serviço filtram por `ownerId` (admin global auditável), regras do Firestore validam campos/status e mantêm isolamento; coordenar com o PR da seção 14 antes do merge.

## Evidências de teste (dados fictícios)
`tests/pre-cadastro.test.mjs` cobre criação, idade, validação, duplicidade, conversão sem redigitar, status e isolamento. Executar `npm test`, `npm run lint` e `npm run build`.
Teste manual pendente em ambiente autenticado: criar pré-cadastro fictício, conferir agenda/lista, duplicidade, conversão e isolamento com dois profissionais.
