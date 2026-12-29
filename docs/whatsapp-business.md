# Assistente WhatsApp Business Saluve

Recepcionista administrativo na Cloud API oficial, com coexistencia: o numero continua no app WhatsApp Business, sem migracao. Mensagens enviadas pelo app chegam como smb_message_echoes e pausam o bot (humano assumiu).

## Fluxos
Boas-vindas/menu, localizacao, oferta de 2 horarios reais da agenda Firestore (appointments, ownerId=WHATSAPP_OWNER_ID), alternativa, lista de espera FIFO, vaga liberada, confirmacao, lembrete (cron horario, vespera), ausencia/cancelamento, reagendamento, avaliacao 1-5, transferencia humana, opt-out SAIR / opt-in VOLTAR, recuperacao de interessados (max 2, apos 4h, sem opt-out). Painel WhatsApp: conversas, assumir/devolver/pausar, responder, metricas de conversao.

## LGPD
Somente administrativo (nome, telefone, horario). Nao pedir/registrar conteudo clinico. Aviso na boas-vindas, opt-out imediato, retencao sugerida 180 dias para mensagens/eventos (expurgo operacional), acesso por ownerId nas regras Firestore.

## Janela 24h e templates
Dentro de 24h da ultima mensagem do cliente: texto/botoes. Fora: somente template aprovado pt_BR: saluve_lembrete (nome, horario), saluve_recuperacao (nome), saluve_vaga_liberada (horario). Criar/aprovar na Meta antes de ativar.

## Segredos Cloudflare (wrangler secret put)
WHATSAPP_VERIFY_TOKEN, WHATSAPP_APP_SECRET, WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_OWNER_ID (uid Firebase da agenda), WHATSAPP_ENDERECO. FIREBASE_SERVICE_ACCOUNT_JSON ja usado pelo Worker. Sem segredos ou WHATSAPP_SIMULACAO=1: envios simulados/logados, nada e enviado a Meta. Para ativar: configurar segredos, templates aprovados, trocar WHATSAPP_SIMULACAO para 0 e redeploy.

## Webhook Meta
GET/POST /api/whatsapp/webhook (verificacao hub.challenge, assinatura X-Hub-Signature-256). Assinar messages e smb_message_echoes (coexistencia via Embedded Signup, sem migrar numero). Status: GET /api/whatsapp/status.

## Agenda
Horarios padrao seg-sex 08-11 e 13-17, 50min, antecedencia 2h, busca 14 dias (WA_CONFIG_PADRAO). Agendamento cria appointments origin=whatsapp status=agendado apos revalidar conflito. Ajustar grade real antes de ativar se diferir.
