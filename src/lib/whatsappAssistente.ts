/* Assistente Virtual Saluve - WhatsApp Cloud API. LGPD: so administrativo, nunca clinico. */ export type WaSlot =
  { date: string; time: string };
export type WaAppointment = {
  id?: string;
  date: string;
  time: string;
  durationMin?: number;
  status?: string;
  ownerId?: string;
  patientId?: string;
  patientName?: string;
};
export type WaEstado =
  | "inicio"
  | "menu"
  | "aguardando_escolha_horario"
  | "aguardando_nome"
  | "confirmando_agendamento"
  | "aguardando_avaliacao"
  | "lista_espera"
  | "humano"
  | "pausado"
  | "opt_out";
export type WaAcao =
  | "nenhuma"
  | "ofertar_horarios"
  | "agendar"
  | "confirmar_presenca"
  | "reagendar"
  | "cancelar"
  | "entrar_lista_espera"
  | "transferir_humano"
  | "opt_out"
  | "opt_in"
  | "registrar_avaliacao"
  | "localizacao";
export interface WaConversa {
  estado: WaEstado;
  nome?: string;
  telefone: string;
  optIn?: boolean;
  optOut?: boolean;
  botPausado?: boolean;
  assumidoPor?: string | null;
  horariosOfertados?: WaSlot[];
  horarioEscolhido?: WaSlot | null;
  appointmentId?: string | null;
  ultimaMensagemClienteEm?: string | null;
  tentativasRecuperacao?: number;
  ultimaRecuperacaoEm?: string | null;
  interesseEm?: string | null;
  agendadoEm?: string | null;
  etapaFunil?: string;
}
export interface WaResposta {
  texto: string;
  estado: WaEstado;
  acao: WaAcao;
  horarios?: WaSlot[];
  horarioEscolhido?: WaSlot | null;
  botoes?: { id: string; title: string }[];
  etapaFunil: string;
}
export const WA_CONFIG_PADRAO = {
  duracaoMin: 50,
  antecedenciaHoras: 2,
  diasBusca: 14,
  horarios: [
    "08:00",
    "09:00",
    "10:00",
    "11:00",
    "13:00",
    "14:00",
    "15:00",
    "16:00",
    "17:00",
  ],
  diasSemana: [1, 2, 3, 4, 5],
  retencaoDias: 180,
  recuperacaoAposHoras: 4,
  recuperacaoMaxTentativas: 2,
  timezone: "America/Fortaleza",
};
export const AVISO_LGPD =
  "Usamos seu nome e telefone apenas para atendimento administrativo e agendamento, conforme a LGPD. Nao envie informacoes clinicas por aqui. Responda SAIR para nao receber mensagens.";
const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
export function normalizarTelefone(t: string) {
  const d = (t || "").replace(/\D/g, "");
  if (d.startsWith("55") && (d.length === 12 || d.length === 13)) return d;
  if (d.length === 10 || d.length === 11) return "55" + d;
  return d;
}
export function telefoneValido(t: string) {
  return /^55\d{10,11}$/.test(normalizarTelefone(t));
}
export function mascararTelefone(t: string) {
  const d = normalizarTelefone(t);
  return d.length >= 4 ? "***" + d.slice(-4) : "***";
}
export const ehOptOut = (t: string) =>
  /^(sair|parar|cancelar mensagens|nao quero|descadastrar|remover|stop)$/.test(
    norm(t),
  ) || norm(t).includes("nao quero receber");
export const ehOptIn = (t: string) =>
  /^(voltar|quero receber|aceito|autorizo)$/.test(norm(t));
export function dentroJanela24h(
  ultima: string | null | undefined,
  agora = new Date(),
) {
  if (ultima == null || ultima === "") return false;
  const t = new Date(ultima).getTime();
  return (
    Number.isFinite(t) &&
    agora.getTime() - t < 24 * 3600e3 &&
    agora.getTime() >= t
  );
}
export function precisaTemplate(
  ultima: string | null | undefined,
  agora = new Date(),
) {
  return dentroJanela24h(ultima, agora) === false;
}
const pad = (n: number) => String(n).padStart(2, "0");
export function dataISO(d: Date) {
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}
function minutos(h: string) {
  const p = h.split(":").map(Number);
  return p[0] * 60 + (p[1] || 0);
}
const STATUS_LIVRES = [
  "cancelado",
  "cancelada",
  "ausente",
  "falta",
  "remarcado",
];
export function horariosLivres(
  appointments: WaAppointment[],
  agora = new Date(),
  cfg = WA_CONFIG_PADRAO,
): WaSlot[] {
  const ocupados = appointments.filter(
    (a) => STATUS_LIVRES.includes(norm(a.status || "")) === false,
  );
  const limite = agora.getTime() + cfg.antecedenciaHoras * 3600e3;
  const out: WaSlot[] = [];
  for (let i = 0; i < cfg.diasBusca; i = i + 1) {
    const dia = new Date(
      agora.getFullYear(),
      agora.getMonth(),
      agora.getDate() + i,
    );
    if (cfg.diasSemana.includes(dia.getDay()) === false) continue;
    const date = dataISO(dia);
    for (const time of cfg.horarios) {
      const inicio = new Date(date + "T" + time + ":00");
      if (inicio.getTime() < limite) continue;
      const ini = minutos(time),
        fim = ini + cfg.duracaoMin;
      const conflito = ocupados.some(
        (a) =>
          a.date === date &&
          ini < minutos(a.time) + (a.durationMin || cfg.duracaoMin) &&
          minutos(a.time) < fim,
      );
      if (conflito === false) out.push({ date, time });
    }
  }
  return out;
}
export function escolherDoisHorarios(livres: WaSlot[]): WaSlot[] {
  if (livres.length <= 2) return livres.slice();
  const primeiro = livres[0];
  const outroDia = livres.find((s) => s.date !== primeiro.date);
  const outroPeriodo = livres.find(
    (s) =>
      s.date === primeiro.date &&
      minutos(s.time) >= 12 !== minutos(primeiro.time) >= 12,
  );
  return [primeiro, outroDia || outroPeriodo || livres[1]];
}
export function alternativa(livres: WaSlot[], ja: WaSlot[] = []) {
  return (
    livres.find(
      (s) => ja.some((o) => o.date === s.date && o.time === s.time) === false,
    ) || null
  );
}
export function formatarSlot(s: WaSlot) {
  const p = s.date.split("-");
  const dia = new Date(s.date + "T12:00:00").toLocaleDateString("pt-BR", {
    weekday: "long",
  });
  return dia + ", " + p[2] + "/" + p[1] + "/" + p[0] + " as " + s.time;
}
export function interpretarIntencao(texto: string): string {
  const t = norm(texto);
  if (ehOptOut(texto)) return "opt_out";
  if (ehOptIn(texto)) return "opt_in";
  if (/humano|atendente|pessoa|falar com/.test(t)) return "humano";
  if (/onde|localizacao|endereco|como chegar|maps/.test(t))
    return "localizacao";
  if (/reagendar|remarcar|mudar.*horario|trocar.*horario/.test(t))
    return "reagendar";
  if (/cancelar|nao vou|nao poderei|ausencia|falta/.test(t)) return "cancelar";
  if (/confirmo|confirmar|confirmado|estarei|vou sim/.test(t))
    return "confirmar";
  if (/avaliar|avaliacao|nota|feedback/.test(t)) return "avaliacao";
  if (/lista de espera|espera|avise.*vaga|vaga liberada/.test(t))
    return "lista_espera";
  if (/agendar|marcar|horario|consulta|atendimento|vaga|quero/.test(t))
    return "agendar";
  if (/^(oi|ola|bom dia|boa tarde|boa noite|menu|inicio|comecar)/.test(t))
    return "menu";
  return "desconhecido";
}
const MENU =
  "Posso ajudar com: 1) Agendar 2) Confirmar presenca 3) Reagendar 4) Avisar ausencia/cancelar 5) Localizacao 6) Falar com uma pessoa. Responda com a palavra da opcao.";
export function boasVindas(nome?: string): WaResposta {
  return {
    texto:
      "Ola" +
      (nome ? ", " + nome.split(" ")[0] : "") +
      "! Sou o Assistente Virtual da Saluve, recepcao administrativa. " +
      MENU +
      " " +
      AVISO_LGPD,
    estado: "menu",
    acao: "nenhuma",
    etapaFunil: "boas_vindas",
    botoes: [
      { id: "agendar", title: "Agendar horario" },
      { id: "localizacao", title: "Localizacao" },
      { id: "humano", title: "Falar com pessoa" },
    ],
  };
}
function oferta(livres: WaSlot[], ja: WaSlot[] = []): WaResposta {
  const dois = escolherDoisHorarios(
    livres.filter(
      (s) => ja.some((o) => o.date === s.date && o.time === s.time) === false,
    ),
  );
  if (dois.length === 0)
    return {
      texto:
        "No momento nao ha horarios livres nos proximos dias. Quer entrar na lista de espera? Avisamos se uma vaga for liberada, sem compromisso. Responda LISTA DE ESPERA ou HUMANO.",
      estado: "menu",
      acao: "nenhuma",
      etapaFunil: "sem_horario",
      botoes: [
        { id: "lista_espera", title: "Lista de espera" },
        { id: "humano", title: "Falar com pessoa" },
      ],
    };
  const lista = dois.map((s, i) => i + 1 + ") " + formatarSlot(s)).join(" | ");
  return {
    texto:
      "Tenho estes horarios reais disponiveis: " +
      lista +
      ". Responda 1 ou 2 para reservar, ou OUTRO para uma alternativa.",
    estado: "aguardando_escolha_horario",
    acao: "ofertar_horarios",
    horarios: dois,
    etapaFunil: "oferta_2_horarios",
    botoes: dois.map((s, i) => ({
      id: "slot_" + i,
      title: i + 1 + " - " + s.time,
    })),
  };
}
export function responderFluxo(
  conv: WaConversa,
  texto: string,
  ctx: { livres?: WaSlot[]; endereco?: string; agora?: Date } = {},
): WaResposta {
  const t = norm(texto);
  const livres = ctx.livres || [];
  if (conv.botPausado || conv.assumidoPor)
    return {
      texto: "",
      estado: "humano",
      acao: "nenhuma",
      etapaFunil: conv.etapaFunil || "humano",
    };
  if (ehOptOut(texto))
    return {
      texto:
        "Tudo bem. Voce nao recebera mais mensagens automaticas da Saluve. Se mudar de ideia, responda VOLTAR.",
      estado: "opt_out",
      acao: "opt_out",
      etapaFunil: "opt_out",
    };
  if (conv.optOut && ehOptIn(texto) === false)
    return {
      texto: "",
      estado: "opt_out",
      acao: "nenhuma",
      etapaFunil: "opt_out",
    };
  if (ehOptIn(texto))
    return {
      texto: "Obrigado! Mensagens administrativas reativadas. " + MENU,
      estado: "menu",
      acao: "opt_in",
      etapaFunil: "opt_in",
    };
  if (conv.estado === "aguardando_avaliacao" && /^[1-5]$/.test(t))
    return {
      texto:
        "Obrigado pela avaliacao (" +
        t +
        "/5). Ela ajuda a melhorar nossa recepcao.",
      estado: "menu",
      acao: "registrar_avaliacao",
      etapaFunil: "avaliacao",
    };
  if (conv.estado === "aguardando_escolha_horario") {
    if (t === "outro" || t === "outra" || t.includes("alternativa")) {
      const alt = alternativa(livres, conv.horariosOfertados || []);
      if (alt == null)
        return {
          texto:
            "Nao encontrei outra alternativa agora. Quer entrar na lista de espera? Responda LISTA DE ESPERA.",
          estado: "menu",
          acao: "nenhuma",
          etapaFunil: "sem_alternativa",
        };
      return {
        texto:
          "Alternativa disponivel: " +
          formatarSlot(alt) +
          ". Responda 1 para reservar este horario ou LISTA DE ESPERA.",
        estado: "aguardando_escolha_horario",
        acao: "ofertar_horarios",
        horarios: [alt],
        etapaFunil: "alternativa_oferecida",
      };
    }
    const idx =
      t === "1" || t.startsWith("slot_0")
        ? 0
        : t === "2" || t.startsWith("slot_1")
          ? 1
          : -1;
    const escolhido = idx >= 0 ? (conv.horariosOfertados || [])[idx] : null;
    if (escolhido) {
      if (conv.nome == null || conv.nome === "")
        return {
          texto:
            "Otimo: " +
            formatarSlot(escolhido) +
            ". Para reservar, qual e o seu nome completo? Uso apenas administrativo.",
          estado: "aguardando_nome",
          acao: "nenhuma",
          horarioEscolhido: escolhido,
          etapaFunil: "horario_escolhido",
        };
      return {
        texto:
          "Reservando " + formatarSlot(escolhido) + " para " + conv.nome + ".",
        estado: "confirmando_agendamento",
        acao: "agendar",
        horarioEscolhido: escolhido,
        etapaFunil: "agendamento_solicitado",
      };
    }
  }
  if (conv.estado === "aguardando_nome" && texto.trim().length >= 3)
    return {
      texto:
        "Obrigado, " +
        texto.trim().split(" ")[0] +
        ". Reservando " +
        (conv.horarioEscolhido
          ? formatarSlot(conv.horarioEscolhido)
          : "o horario escolhido") +
        ".",
      estado: "confirmando_agendamento",
      acao: "agendar",
      horarioEscolhido: conv.horarioEscolhido || null,
      etapaFunil: "agendamento_solicitado",
    };
  const intencao = interpretarIntencao(texto);
  if (intencao === "agendar") return oferta(livres);
  if (intencao === "reagendar") {
    const r = oferta(livres);
    return {
      ...r,
      texto: "Vamos reagendar. " + r.texto,
      etapaFunil: "reagendamento",
    };
  }
  if (intencao === "lista_espera")
    return {
      texto:
        "Voce entrou na lista de espera. Se uma vaga for liberada, avisaremos por aqui, por ordem de entrada. Responda SAIR para sair das mensagens.",
      estado: "lista_espera",
      acao: "entrar_lista_espera",
      etapaFunil: "lista_espera",
    };
  if (intencao === "confirmar")
    return {
      texto:
        "Presenca confirmada. Obrigado! Se precisar, responda REAGENDAR ou LOCALIZACAO.",
      estado: "menu",
      acao: "confirmar_presenca",
      etapaFunil: "confirmacao",
    };
  if (intencao === "cancelar")
    return {
      texto:
        "Registrei o aviso de ausencia/cancelamento e liberei o horario para a lista de espera. Quer reagendar? Responda AGENDAR.",
      estado: "menu",
      acao: "cancelar",
      etapaFunil: "ausencia_cancelamento",
    };
  if (intencao === "localizacao")
    return ctx.endereco
      ? {
          texto: "Estamos em: " + ctx.endereco,
          estado: "menu",
          acao: "localizacao",
          etapaFunil: "localizacao",
        }
      : {
          texto: "Vou chamar a recepcao para enviar a localizacao exata.",
          estado: "humano",
          acao: "transferir_humano",
          etapaFunil: "localizacao",
        };
  if (intencao === "avaliacao")
    return {
      texto:
        "Como voce avalia nosso atendimento administrativo? Responda de 1 (ruim) a 5 (excelente).",
      estado: "aguardando_avaliacao",
      acao: "nenhuma",
      etapaFunil: "avaliacao_solicitada",
    };
  if (intencao === "humano")
    return {
      texto:
        "Certo, vou transferir para uma pessoa da recepcao. O assistente automatico fica pausado nesta conversa.",
      estado: "humano",
      acao: "transferir_humano",
      etapaFunil: "transferido_humano",
    };
  if (intencao === "menu") return boasVindas(conv.nome);
  return {
    texto: "Nao entendi. " + MENU,
    estado: "menu",
    acao: "nenhuma",
    etapaFunil: "nao_entendido",
  };
}
export function mensagemLembrete(nome: string, slot: WaSlot) {
  return (
    "Ola, " +
    nome.split(" ")[0] +
    "! Lembrete Saluve: seu atendimento e " +
    formatarSlot(slot) +
    ". Responda CONFIRMO, REAGENDAR ou CANCELAR. Mensagem administrativa."
  );
}
export function mensagemVagaLiberada(slot: WaSlot) {
  return (
    "Uma vaga foi liberada na Saluve: " +
    formatarSlot(slot) +
    ". Quer reservar? Responda AGENDAR. Se nao quiser mais avisos, responda SAIR."
  );
}
export function mensagemRecuperacao(nome?: string) {
  return (
    "Ola" +
    (nome ? ", " + nome.split(" ")[0] : "") +
    "! Voce demonstrou interesse em agendar na Saluve. Quer ver os horarios reais disponiveis? Responda AGENDAR. Se preferir nao receber, responda SAIR."
  );
}
export function elegivelRecuperacao(
  c: WaConversa,
  agora = new Date(),
  cfg = WA_CONFIG_PADRAO,
) {
  if (
    c.optOut ||
    c.botPausado ||
    c.assumidoPor ||
    c.agendadoEm ||
    c.interesseEm == null
  )
    return false;
  if ((c.tentativasRecuperacao || 0) >= cfg.recuperacaoMaxTentativas)
    return false;
  const base = new Date(c.ultimaRecuperacaoEm || c.interesseEm).getTime();
  return agora.getTime() - base >= cfg.recuperacaoAposHoras * 3600e3;
}
export function ordenarListaEspera<
  T extends { criadoEm?: string; createdAt?: string },
>(lista: T[]) {
  return lista
    .slice()
    .sort((a, b) =>
      String(a.criadoEm || a.createdAt || "").localeCompare(
        String(b.criadoEm || b.createdAt || ""),
      ),
    );
}
export interface WaEvento {
  tipo: string;
  criadoEm?: string;
  createdAt?: string;
  conversaId?: string;
}
export function metricasConversao(eventos: WaEvento[]) {
  const conta = (...tipos: string[]) =>
    eventos.filter((e) => tipos.includes(e.tipo)).length;
  const leads = conta("boas_vindas", "interesse");
  const ofertas = conta("oferta_2_horarios", "alternativa_oferecida");
  const agendamentos = conta("agendamento_confirmado");
  return {
    leads,
    ofertas,
    agendamentos,
    confirmacoes: conta("confirmacao"),
    reagendamentos: conta("reagendamento"),
    cancelamentos: conta("ausencia_cancelamento"),
    listaEspera: conta("lista_espera"),
    vagasLiberadas: conta("vaga_liberada_avisada"),
    recuperacaoEnviadas: conta("recuperacao_enviada"),
    recuperados: conta("recuperado"),
    optOuts: conta("opt_out"),
    avaliacoes: conta("avaliacao"),
    taxaConversao: leads ? Math.round((agendamentos / leads) * 1000) / 10 : 0,
    taxaOfertaParaAgendamento: ofertas
      ? Math.round((agendamentos / ofertas) * 1000) / 10
      : 0,
  };
}
export function payloadTexto(telefone: string, texto: string) {
  return {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: normalizarTelefone(telefone),
    type: "text",
    text: { preview_url: false, body: texto },
  };
}
export function payloadBotoes(
  telefone: string,
  texto: string,
  botoes: { id: string; title: string }[],
) {
  const b = botoes.slice(0, 3);
  if (b.length === 0) return payloadTexto(telefone, texto);
  return {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: normalizarTelefone(telefone),
    type: "interactive",
    interactive: {
      type: "button",
      body: { text: texto.slice(0, 1024) },
      action: {
        buttons: b.map((x) => ({
          type: "reply",
          reply: { id: x.id, title: x.title.slice(0, 20) },
        })),
      },
    },
  };
}
export function payloadTemplate(
  telefone: string,
  nome: string,
  parametros: string[] = [],
  idioma = "pt_BR",
) {
  return {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: normalizarTelefone(telefone),
    type: "template",
    template: {
      name: nome,
      language: { code: idioma },
      components: parametros.length
        ? [
            {
              type: "body",
              parameters: parametros.map((p) => ({ type: "text", text: p })),
            },
          ]
        : [],
    },
  };
}
export interface WaMensagemRecebida {
  id: string;
  telefone: string;
  nome?: string;
  texto: string;
  tipo: string;
  timestamp?: string;
  echo?: boolean;
}
export function extrairMensagensWebhook(payload: any): WaMensagemRecebida[] {
  const out: WaMensagemRecebida[] = [];
  for (const entry of payload?.entry || [])
    for (const change of entry?.changes || []) {
      const v = change?.value || {};
      const nomes: Record<string, string> = {};
      for (const c of v.contacts || []) nomes[c.wa_id] = c.profile?.name || "";
      const push = (m: any, echo = false) => {
        const texto =
          m.text?.body ||
          m.button?.text ||
          m.interactive?.button_reply?.id ||
          m.interactive?.list_reply?.id ||
          "";
        out.push({
          id: m.id || "",
          telefone: normalizarTelefone(echo ? m.to || "" : m.from || ""),
          nome: nomes[m.from] || undefined,
          texto,
          tipo: m.type || "text",
          timestamp: m.timestamp,
          echo,
        });
      };
      for (const m of v.messages || [])
        push(m, change?.field === "smb_message_echoes");
      for (const m of v.message_echoes || v.smb_message_echoes || [])
        push(m, true);
    }
  return out.filter((m) => m.telefone && m.id);
}
export async function assinaturaValida(
  raw: string,
  header: string | null,
  appSecret: string,
) {
  if (header == null || appSecret === "") return false;
  const esperado = header.replace(/^sha256=/, "");
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(appSecret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(raw),
  );
  const hex = [...new Uint8Array(sig)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  if (hex.length !== esperado.length) return false;
  let diff = 0;
  for (let i = 0; i < hex.length; i = i + 1)
    diff = diff | (hex.charCodeAt(i) ^ esperado.charCodeAt(i));
  return diff === 0;
}
export function deveExpurgar(
  criadoEm: string,
  agora = new Date(),
  retencaoDias = WA_CONFIG_PADRAO.retencaoDias,
) {
  return (
    agora.getTime() - new Date(criadoEm).getTime() > retencaoDias * 86400e3
  );
}
