import {
  assinaturaValida,
  boasVindas,
  dataISO,
  dentroJanela24h,
  elegivelRecuperacao,
  extrairMensagensWebhook,
  formatarSlot,
  horariosLivres,
  mensagemLembrete,
  mensagemRecuperacao,
  mensagemVagaLiberada,
  normalizarTelefone,
  ordenarListaEspera,
  payloadBotoes,
  payloadTemplate,
  payloadTexto,
  responderFluxo,
  WA_CONFIG_PADRAO,
} from "./lib/whatsappAssistente";
import { createServiceAccountToken } from "./billing-api";
export interface WhatsAppEnv {
  FIREBASE_SERVICE_ACCOUNT_JSON?: string;
  WHATSAPP_VERIFY_TOKEN?: string;
  WHATSAPP_APP_SECRET?: string;
  WHATSAPP_ACCESS_TOKEN?: string;
  WHATSAPP_PHONE_NUMBER_ID?: string;
  WHATSAPP_OWNER_ID?: string;
  WHATSAPP_ENDERECO?: string;
  WHATSAPP_TEMPLATE_LEMBRETE?: string;
  WHATSAPP_TEMPLATE_RECUPERACAO?: string;
  WHATSAPP_TEMPLATE_VAGA?: string;
  WHATSAPP_SIMULACAO?: string;
}
const PROJECT = "quadratic-infinity-zskhn";
const DATABASE = "ai-studio-9d4e6d5b-2f4e-49b9-9b74-a2ef6b3c26f9";
const BASE =
  "https://firestore.googleapis.com/v1/projects/" +
  PROJECT +
  "/databases/" +
  DATABASE +
  "/documents";
const json = (b: any, s = 200) =>
  new Response(JSON.stringify(b), {
    status: s,
    headers: { "content-type": "application/json" },
  });
function enc(v: any): any {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === "string") return { stringValue: v };
  if (typeof v === "boolean") return { booleanValue: v };
  if (typeof v === "number")
    return Number.isInteger(v)
      ? { integerValue: String(v) }
      : { doubleValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(enc) } };
  return {
    mapValue: {
      fields: Object.fromEntries(
        Object.entries(v).map(([k, x]) => [k, enc(x)]),
      ),
    },
  };
}
function dec(v: any): any {
  if (v == null) return null;
  if ("stringValue" in v) return v.stringValue;
  if ("booleanValue" in v) return v.booleanValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue;
  if ("nullValue" in v) return null;
  if ("arrayValue" in v) return (v.arrayValue.values || []).map(dec);
  if ("mapValue" in v)
    return Object.fromEntries(
      Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, dec(x)]),
    );
  if ("timestampValue" in v) return v.timestampValue;
  return null;
}
function docParaObj(d: any) {
  if (d == null || d.fields == null) return null;
  const o: any = Object.fromEntries(
    Object.entries(d.fields).map(([k, v]) => [k, dec(v)]),
  );
  o.id = String(d.name || "")
    .split("/")
    .pop();
  return o;
}
async function tokenFirestore(env: WhatsAppEnv) {
  if (
    env.FIREBASE_SERVICE_ACCOUNT_JSON == null ||
    env.FIREBASE_SERVICE_ACCOUNT_JSON === ""
  )
    return null;
  try {
    const sa = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT_JSON);
    return await createServiceAccountToken(sa);
  } catch (e) {
    console.error("whatsapp firestore token", String(e));
    return null;
  }
}
async function fs(env: WhatsAppEnv, path: string, init: any = {}) {
  const t = await tokenFirestore(env);
  if (t == null) return null;
  const r = await fetch(BASE + path, {
    ...init,
    headers: {
      authorization: "Bearer " + t,
      "content-type": "application/json",
      ...(init.headers || {}),
    },
  });
  if (r.ok === false) {
    console.error(
      "whatsapp firestore",
      r.status,
      await r.text().catch(() => ""),
    );
    return null;
  }
  return r.json().catch(() => null);
}
async function fsGet(env: WhatsAppEnv, col: string, id: string) {
  return docParaObj(await fs(env, "/" + col + "/" + encodeURIComponent(id)));
}
async function fsSet(env: WhatsAppEnv, col: string, id: string, dados: any) {
  const fields = Object.fromEntries(
    Object.entries(dados).map(([k, v]) => [k, enc(v)]),
  );
  const mask = Object.keys(dados)
    .map((k) => "updateMask.fieldPaths=" + encodeURIComponent(k))
    .join("&");
  return fs(env, "/" + col + "/" + encodeURIComponent(id) + "?" + mask, {
    method: "PATCH",
    body: JSON.stringify({ fields }),
  });
}
async function fsAdd(env: WhatsAppEnv, col: string, dados: any) {
  const fields = Object.fromEntries(
    Object.entries(dados).map(([k, v]) => [k, enc(v)]),
  );
  const d = await fs(env, "/" + col, {
    method: "POST",
    body: JSON.stringify({ fields }),
  });
  return docParaObj(d);
}
async function fsQuery(
  env: WhatsAppEnv,
  col: string,
  campo: string,
  valor: any,
  limite = 200,
) {
  const body = {
    structuredQuery: {
      from: [{ collectionId: col }],
      where: {
        fieldFilter: {
          field: { fieldPath: campo },
          op: "EQUAL",
          value: enc(valor),
        },
      },
      limit: limite,
    },
  };
  const rows = await fs(env, ":runQuery", {
    method: "POST",
    body: JSON.stringify(body),
  });
  if (Array.isArray(rows) === false) return [];
  return rows.map((r: any) => docParaObj(r.document)).filter(Boolean);
}
async function enviar(env: WhatsAppEnv, payload: any) {
  if (
    env.WHATSAPP_SIMULACAO === "1" ||
    env.WHATSAPP_ACCESS_TOKEN == null ||
    env.WHATSAPP_PHONE_NUMBER_ID == null
  ) {
    console.log("whatsapp simulacao", JSON.stringify(payload));
    return { simulado: true };
  }
  const r = await fetch(
    "https://graph.facebook.com/v21.0/" +
      env.WHATSAPP_PHONE_NUMBER_ID +
      "/messages",
    {
      method: "POST",
      headers: {
        authorization: "Bearer " + env.WHATSAPP_ACCESS_TOKEN,
        "content-type": "application/json",
      },
      body: JSON.stringify(payload),
    },
  );
  const b: any = await r.json().catch(() => ({}));
  if (r.ok === false)
    console.error("whatsapp graph", r.status, JSON.stringify(b));
  return { simulado: false, ok: r.ok, id: b.messages?.[0]?.id };
}
async function registrarEvento(
  env: WhatsAppEnv,
  ownerId: string,
  conversaId: string,
  tipo: string,
) {
  await fsAdd(env, "whatsappEventos", {
    ownerId,
    conversaId,
    tipo,
    criadoEm: new Date().toISOString(),
  });
}
async function agendaDoOwner(env: WhatsAppEnv, ownerId: string) {
  return fsQuery(env, "appointments", "ownerId", ownerId, 500);
}
async function processarMensagem(env: WhatsAppEnv, m: any) {
  const ownerId = env.WHATSAPP_OWNER_ID || "";
  const telefone = normalizarTelefone(m.telefone);
  const conversaId = (ownerId || "sem-owner") + "_" + telefone;
  const agora = new Date();
  const agoraISO = agora.toISOString();
  let conv: any = await fsGet(env, "whatsappConversas", conversaId);
  const nova = conv == null;
  if (nova)
    conv = {
      ownerId,
      telefone,
      nome: m.nome || "",
      estado: "inicio",
      optIn: true,
      optOut: false,
      botPausado: false,
      assumidoPor: null,
      horariosOfertados: [],
      horarioEscolhido: null,
      appointmentId: null,
      interesseEm: agoraISO,
      tentativasRecuperacao: 0,
      criadoEm: agoraISO,
      etapaFunil: "boas_vindas",
    };
  if (m.id && conv.ultimoWaMessageId === m.id) return { duplicada: true };
  conv.ultimoWaMessageId = m.id;
  conv.atualizadoEm = agoraISO;
  if (m.nome && conv.nome === "") conv.nome = m.nome;
  await fsAdd(env, "whatsappMensagens", {
    ownerId,
    conversaId,
    telefone,
    direcao: m.echo ? "humano_app" : "cliente",
    texto: String(m.texto || "").slice(0, 1000),
    tipo: m.tipo || "text",
    waMessageId: m.id || "",
    criadoEm: agoraISO,
  });
  if (m.echo) {
    conv.botPausado = true;
    conv.assumidoPor = conv.assumidoPor || "whatsapp_business_app";
    conv.estado = "humano";
    conv.etapaFunil = "coexistencia_humano";
    await fsSet(env, "whatsappConversas", conversaId, conv);
    await registrarEvento(env, ownerId, conversaId, "coexistencia_humano");
    return { echo: true, botPausado: true };
  }
  conv.ultimaMensagemClienteEm = agoraISO;
  const appointments = ownerId ? await agendaDoOwner(env, ownerId) : [];
  const livres = horariosLivres(appointments, agora);
  const convFluxo = {
    ...conv,
    horariosOfertados: conv.horariosOfertados || [],
    horarioEscolhido: conv.horarioEscolhido || null,
  };
  let resposta =
    nova && conv.estado === "inicio"
      ? boasVindas(conv.nome || undefined)
      : responderFluxo(convFluxo, String(m.texto || ""), {
          livres,
          endereco: env.WHATSAPP_ENDERECO,
          agora,
        });
  if (conv.estado === "aguardando_nome" && resposta.acao === "agendar")
    conv.nome = String(m.texto || "")
      .trim()
      .slice(0, 120);
  conv.estado = resposta.estado;
  conv.etapaFunil = resposta.etapaFunil;
  if (resposta.horarios) conv.horariosOfertados = resposta.horarios;
  if (resposta.horarioEscolhido !== undefined)
    conv.horarioEscolhido = resposta.horarioEscolhido;
  if (resposta.acao === "opt_out") {
    conv.optOut = true;
    conv.optIn = false;
  }
  if (resposta.acao === "opt_in") {
    conv.optOut = false;
    conv.optIn = true;
  }
  if (resposta.acao === "transferir_humano") {
    conv.botPausado = true;
    conv.assumidoPor = null;
  }
  if (resposta.acao === "entrar_lista_espera") {
    await fsAdd(env, "whatsappListaEspera", {
      ownerId,
      conversaId,
      telefone,
      nome: conv.nome || "",
      status: "aguardando",
      criadoEm: agoraISO,
    });
  }
  let textoFinal = resposta.texto;
  if (resposta.acao === "agendar" && resposta.horarioEscolhido) {
    const slot = resposta.horarioEscolhido;
    const aindaLivre = horariosLivres(
      await agendaDoOwner(env, ownerId),
      new Date(),
    ).some((s) => s.date === slot.date && s.time === slot.time);
    if (ownerId === "" || aindaLivre === false) {
      textoFinal =
        "Esse horario acabou de ser ocupado. Responda AGENDAR para ver outros horarios reais.";
      conv.estado = "menu";
      conv.etapaFunil = "horario_ocupado";
    } else {
      const appt = await fsAdd(env, "appointments", {
        ownerId,
        patientId: "whatsapp_" + telefone,
        patientName: conv.nome || m.nome || "Contato WhatsApp",
        date: slot.date,
        time: slot.time,
        durationMin: WA_CONFIG_PADRAO.duracaoMin,
        status: "agendado",
        origin: "whatsapp",
        notes: "Agendamento administrativo via WhatsApp. Telefone: " + telefone,
        createdAt: agoraISO,
        updatedAt: agoraISO,
      });
      conv.appointmentId = appt?.id || null;
      conv.agendadoEm = agoraISO;
      conv.estado = "menu";
      conv.etapaFunil = "agendamento_confirmado";
      textoFinal =
        "Pronto, " +
        String(conv.nome || "").split(" ")[0] +
        "! Horario reservado: " +
        formatarSlot(slot) +
        ". Enviaremos lembrete administrativo. Responda LOCALIZACAO, REAGENDAR ou CANCELAR se precisar.";
      await registrarEvento(env, ownerId, conversaId, "agendamento_confirmado");
      if (conv.tentativasRecuperacao > 0)
        await registrarEvento(env, ownerId, conversaId, "recuperado");
    }
  }
  if (
    (resposta.acao === "confirmar_presenca" || resposta.acao === "cancelar") &&
    conv.appointmentId
  ) {
    await fsSet(env, "appointments", conv.appointmentId, {
      status:
        resposta.acao === "confirmar_presenca" ? "confirmado" : "cancelado",
      updatedAt: agoraISO,
    });
    if (resposta.acao === "cancelar") {
      conv.appointmentId = null;
      conv.agendadoEm = null;
    }
  }
  await fsSet(env, "whatsappConversas", conversaId, conv);
  await registrarEvento(env, ownerId, conversaId, resposta.etapaFunil);
  if (textoFinal) {
    const payload =
      resposta.botoes && resposta.botoes.length
        ? payloadBotoes(telefone, textoFinal, resposta.botoes)
        : payloadTexto(telefone, textoFinal);
    const envio = await enviar(env, payload);
    await fsAdd(env, "whatsappMensagens", {
      ownerId,
      conversaId,
      telefone,
      direcao: "assistente",
      texto: textoFinal.slice(0, 1000),
      tipo: "text",
      waMessageId: envio.id || "",
      simulado: envio.simulado === true,
      criadoEm: new Date().toISOString(),
    });
  }
  return { ok: true, estado: conv.estado, etapaFunil: conv.etapaFunil };
}
export async function handleWhatsApp(
  request: Request,
  env: WhatsAppEnv,
  uid?: string | null,
) {
  const url = new URL(request.url);
  if (url.pathname === "/api/whatsapp/webhook" && request.method === "GET") {
    const mode = url.searchParams.get("hub.mode");
    const token = url.searchParams.get("hub.verify_token");
    const challenge = url.searchParams.get("hub.challenge") || "";
    if (
      mode === "subscribe" &&
      env.WHATSAPP_VERIFY_TOKEN &&
      token === env.WHATSAPP_VERIFY_TOKEN
    )
      return new Response(challenge, { status: 200 });
    return json({ error: "verificacao invalida" }, 403);
  }
  if (url.pathname === "/api/whatsapp/webhook" && request.method === "POST") {
    const raw = await request.text();
    if (env.WHATSAPP_APP_SECRET) {
      const ok = await assinaturaValida(
        raw,
        request.headers.get("x-hub-signature-256"),
        env.WHATSAPP_APP_SECRET,
      );
      if (ok === false) return json({ error: "assinatura invalida" }, 401);
    }
    let payload: any = {};
    try {
      payload = JSON.parse(raw);
    } catch (e) {
      return json({ error: "json invalido" }, 400);
    }
    const mensagens = extrairMensagensWebhook(payload);
    const resultados = [];
    for (const m of mensagens) resultados.push(await processarMensagem(env, m));
    return json({ ok: true, processadas: resultados.length });
  }
  if (url.pathname === "/api/whatsapp/responder" && request.method === "POST") {
    if (uid == null || uid === "")
      return json({ error: "nao autenticado" }, 401);
    const body: any = await request.json().catch(() => ({}));
    const telefone = normalizarTelefone(String(body.telefone || ""));
    const texto = String(body.texto || "").trim();
    if (telefone === "" || texto === "")
      return json({ error: "telefone e texto obrigatorios" }, 400);
    const conversaId = uid + "_" + telefone;
    const conv: any = await fsGet(env, "whatsappConversas", conversaId);
    const dentro = dentroJanela24h(conv?.ultimaMensagemClienteEm);
    if (dentro === false && body.template == null)
      return json(
        {
          error: "fora da janela de 24h: use template aprovado",
          precisaTemplate: true,
        },
        409,
      );
    const payload = dentro
      ? payloadTexto(telefone, texto)
      : payloadTemplate(
          telefone,
          String(body.template),
          Array.isArray(body.parametros) ? body.parametros.map(String) : [],
        );
    const envio = await enviar(env, payload);
    await fsAdd(env, "whatsappMensagens", {
      ownerId: uid,
      conversaId,
      telefone,
      direcao: "humano_painel",
      texto: texto.slice(0, 1000),
      tipo: dentro ? "text" : "template",
      waMessageId: envio.id || "",
      simulado: envio.simulado === true,
      criadoEm: new Date().toISOString(),
    });
    return json({
      ok: true,
      simulado: envio.simulado === true,
      dentroJanela24h: dentro,
    });
  }
  if (url.pathname === "/api/whatsapp/status")
    return json({
      ok: true,
      configurado: Boolean(
        env.WHATSAPP_ACCESS_TOKEN &&
        env.WHATSAPP_PHONE_NUMBER_ID &&
        env.WHATSAPP_OWNER_ID,
      ),
      simulacao:
        env.WHATSAPP_SIMULACAO === "1" || env.WHATSAPP_ACCESS_TOKEN == null,
      coexistencia: true,
    });
  return json({ error: "rota nao encontrada" }, 404);
}
export async function whatsappScheduled(env: WhatsAppEnv) {
  const ownerId = env.WHATSAPP_OWNER_ID || "";
  if (ownerId === "") return { ignorado: true };
  const agora = new Date();
  const amanha = new Date(
    agora.getFullYear(),
    agora.getMonth(),
    agora.getDate() + 1,
  );
  const dataAmanha = dataISO(amanha);
  const appointments = await agendaDoOwner(env, ownerId);
  const conversas = await fsQuery(
    env,
    "whatsappConversas",
    "ownerId",
    ownerId,
    500,
  );
  let lembretes = 0,
    recuperacoes = 0,
    vagas = 0;
  for (const appt of appointments) {
    if (
      appt.date !== dataAmanha ||
      appt.status === "cancelado" ||
      appt.lembreteWhatsappEm
    )
      continue;
    const conv = conversas.find((c: any) => c.appointmentId === appt.id);
    if (conv == null || conv.optOut) continue;
    const slot = { date: appt.date, time: appt.time };
    const payload = dentroJanela24h(conv.ultimaMensagemClienteEm, agora)
      ? payloadTexto(
          conv.telefone,
          mensagemLembrete(conv.nome || appt.patientName || "", slot),
        )
      : payloadTemplate(
          conv.telefone,
          env.WHATSAPP_TEMPLATE_LEMBRETE || "saluve_lembrete",
          [String(conv.nome || "").split(" ")[0], formatarSlot(slot)],
        );
    await enviar(env, payload);
    await fsSet(env, "appointments", appt.id, {
      lembreteWhatsappEm: agora.toISOString(),
    });
    await registrarEvento(env, ownerId, conv.id, "lembrete_enviado");
    lembretes = lembretes + 1;
  }
  for (const conv of conversas) {
    if (elegivelRecuperacao(conv, agora) === false) continue;
    const payload = dentroJanela24h(conv.ultimaMensagemClienteEm, agora)
      ? payloadTexto(conv.telefone, mensagemRecuperacao(conv.nome))
      : payloadTemplate(
          conv.telefone,
          env.WHATSAPP_TEMPLATE_RECUPERACAO || "saluve_recuperacao",
          [String(conv.nome || "").split(" ")[0]],
        );
    await enviar(env, payload);
    await fsSet(env, "whatsappConversas", conv.id, {
      tentativasRecuperacao: (conv.tentativasRecuperacao || 0) + 1,
      ultimaRecuperacaoEm: agora.toISOString(),
    });
    await registrarEvento(env, ownerId, conv.id, "recuperacao_enviada");
    recuperacoes = recuperacoes + 1;
  }
  const livres = horariosLivres(appointments, agora);
  if (livres.length) {
    const espera = ordenarListaEspera(
      await fsQuery(env, "whatsappListaEspera", "ownerId", ownerId, 200),
    ).filter((e: any) => e.status === "aguardando");
    for (const item of espera.slice(0, 1)) {
      const conv = conversas.find((c: any) => c.id === item.conversaId);
      if (conv == null || conv.optOut) continue;
      const slot = livres[0];
      const payload = dentroJanela24h(conv.ultimaMensagemClienteEm, agora)
        ? payloadTexto(conv.telefone, mensagemVagaLiberada(slot))
        : payloadTemplate(
            conv.telefone,
            env.WHATSAPP_TEMPLATE_VAGA || "saluve_vaga_liberada",
            [formatarSlot(slot)],
          );
      await enviar(env, payload);
      await fsSet(env, "whatsappListaEspera", item.id, {
        status: "avisado",
        avisadoEm: agora.toISOString(),
        slot,
      });
      await registrarEvento(env, ownerId, conv.id, "vaga_liberada_avisada");
      vagas = vagas + 1;
    }
  }
  return { lembretes, recuperacoes, vagas };
}
