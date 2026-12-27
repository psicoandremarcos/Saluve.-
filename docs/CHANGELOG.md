# Changelog

## v1.0.0 — 2026-12-27

### Recursos integrados

- Saluve Play com **273 atividades** (39 em cada uma das 7 categorias), 10 mecânicas, catálogo idempotente, resultados e missões contínuas.
- Tutor de idiomas Lumi (inglês/espanhol), com conteúdo adaptado por idade, áudio, consentimento para reconhecimento de fala e avaliação limitada à transcrição.
- Catálogo de planos Individual, Profissional, Clínica e Municipal; trial único de 5 dias; backend Mercado Pago, webhook assinado, auditoria e controle de acesso versionados, porém dormentes com `BILLING_ENABLED` e `BILLING_ENFORCEMENT` desligados.
- Segurança de regras Firestore, workflow de backup D1, página de privacidade/termos e atualização manual sem reload automático.
- Fluxo de atendimento clínico por sessão: iniciar, retomar e encerrar atendimento, anotações com autosave e rascunho local, auditoria sem conteúdo clínico e bloqueio de abertura de ficha antes da sessão.
- Preservadas as seis mascotes, habitats e funcionalidades existentes.

### Correções e segurança

- Mantido o fluxo de arraste com captura de `pointerup` na implementação atual de `UniversalPetWorld`. A branch antiga de PR #22 altera uma implementação anterior do componente e causa conflito amplo; o comportamento equivalente já existe na implementação atual e a branch não foi aplicada por cima.
- Billing desligado não consulta tabelas D1 nem chama Mercado Pago; portal/checkout ficam indisponíveis com estado “Em breve”, e falhas D1 retornam resposta controlada.
- Aviso “Nova versão disponível” não força atualização; a pessoa escolhe quando recarregar.
- Regras Firestore para `atendimento_sessoes` e `anotacoes` adicionadas junto às proteções existentes de #27. Nenhum workflow publica regras automaticamente; a prévia atual compartilha o Firestore de produção, então as regras não foram publicadas.

### Dados e banco de dados

- Nenhuma alteração em Firestore/D1 foi aplicada nesta versão; nenhum dado clínico foi migrado.
- As novas regras de atendimento estão apenas no repositório; nenhuma regra do Firestore foi publicada nesta release.
- `migrations/0001_billing.sql` está apenas versionada como migração aditiva e **não aplicada**.
- Evidência de um backup D1 existente, restaurado localmente e comparado byte a byte no R2: [workflow 52160573647](https://github.com/psicoandremarcos/Saluve.-/actions/runs/52160573647).

### PRs avaliados

- PR #23 é superado por #28: catálogo Individual (R$ 297,00/3 meses, 1 profissional, 1 usuário, 50 pacientes) e esquema aditivo ampliado estão no código/migração de #28; a migração antiga de #23 não é aplicada para evitar duplicidade.
- PR #25 é superado por #26: a documentação/branch de integração #26 registra a incorporação de #25 e valida as 273 atividades, missões e mecânicas.
- PRs rascunho #1, #2, #3 e #12 ficam fora: sincronização de estado de mascotes depende de revisão de regras/dados; modelo GLB não foi entregue; endpoint privado depende de bucket/segredos/asset ainda não configurados; redesenho do dashboard requer revisão visual e o preview compartilha dados de produção.

### Pendências para a próxima versão

1. Executar teste logado do atendimento na prévia com paciente de teste, após configurar Firebase/Firestore isolado de produção e publicar nele as regras de `firestore.rules`. Nenhum workflow publica regras automaticamente. Até lá, a gravação inicial é negada e a ficha não abre; não publicar em produção sem autorização expressa do André.
2. Antes de ativar billing: novo backup verificado → reconciliar/aplicar a migração D1 com autorização → configurar webhook no painel → homologar em sandbox isolado → habilitar `BILLING_ENABLED`; só depois validar e deliberar sobre `BILLING_ENFORCEMENT`. Nenhuma cobrança real nesta versão.
3. André: decidir proteção obrigatória da `main`, configuração/código de e-mail, autorização do Blaze para backup Firestore e ativação futura do billing (migração D1 e webhook); publicar regras de produção somente após revisão e aprovação.
4. Separar Firebase e D1 de Preview antes de testes com escrita; testar restauração Firestore e plano de backup contínuo.
5. Validar manualmente com sessão logada e dados fictícios: login/cadastro/aprovação; pacientes; anamnese; ABA; pareceres/evoluções; agenda; financeiro; biblioteca; Play, mascotes, missões e tutor; billing apenas em sandbox após liberação.
6. Validar instalação e navegação do APK em dispositivo/emulador. Não há declaração de publicação em loja.
