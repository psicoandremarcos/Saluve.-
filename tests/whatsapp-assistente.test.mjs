import test from "node:test";
import assert from "node:assert/strict";
import {
  assinaturaValida,
  dentroJanela24h,
  elegivelRecuperacao,
  escolherDoisHorarios,
  extrairMensagensWebhook,
  horariosLivres,
  metricasConversao,
  ordenarListaEspera,
  payloadTemplate,
  responderFluxo,
} from "../src/lib/whatsappAssistente.ts";
const agora = new Date("2026-12-28T07:00:00");
test("oferta 2 horarios reais sem conflito", () => {
  const livres = horariosLivres(
    [
      {
        date: "2026-12-28",
        time: "08:00",
        durationMin: 50,
        status: "agendado",
      },
    ],
    agora,
  );
  assert.equal(
    livres.some((s) => s.date === "2026-12-28" && s.time === "08:00"),
    false,
  );
  const dois = escolherDoisHorarios(livres);
  assert.equal(dois.length, 2);
  assert.notEqual(dois[0].date, dois[1].date);
});
test("fluxo agendar escolha nome", () => {
  const livres = horariosLivres([], agora);
  const oferta = responderFluxo(
    { estado: "menu", telefone: "5585999999999" },
    "agendar",
    { livres },
  );
  assert.equal(oferta.horarios.length, 2);
  const escolha = responderFluxo(
    {
      estado: "aguardando_escolha_horario",
      telefone: "5585999999999",
      horariosOfertados: oferta.horarios,
    },
    "1",
    { livres },
  );
  assert.equal(escolha.estado, "aguardando_nome");
  const fim = responderFluxo(
    {
      estado: "aguardando_nome",
      telefone: "5585999999999",
      horarioEscolhido: escolha.horarioEscolhido,
    },
    "Maria Silva",
    { livres },
  );
  assert.equal(fim.acao, "agendar");
});
test("alternativa e lista de espera", () => {
  const livres = horariosLivres([], agora);
  const oferta = responderFluxo({ estado: "menu", telefone: "1" }, "agendar", {
    livres,
  });
  const alt = responderFluxo(
    {
      estado: "aguardando_escolha_horario",
      telefone: "1",
      horariosOfertados: oferta.horarios,
    },
    "outro",
    { livres },
  );
  assert.equal(alt.etapaFunil, "alternativa_oferecida");
  const sem = responderFluxo({ estado: "menu", telefone: "1" }, "agendar", {
    livres: [],
  });
  assert.match(sem.texto, /lista de espera/i);
  const lista = responderFluxo(
    { estado: "menu", telefone: "1" },
    "lista de espera",
    { livres: [] },
  );
  assert.equal(lista.acao, "entrar_lista_espera");
});
test("opt-out janela e template", () => {
  const r = responderFluxo({ estado: "menu", telefone: "1" }, "SAIR", {});
  assert.equal(r.acao, "opt_out");
  assert.equal(
    dentroJanela24h(
      new Date(agora.getTime() - 23 * 3600e3).toISOString(),
      agora,
    ),
    true,
  );
  assert.equal(
    dentroJanela24h(
      new Date(agora.getTime() - 25 * 3600e3).toISOString(),
      agora,
    ),
    false,
  );
  assert.equal(
    payloadTemplate("85999999999", "saluve_lembrete", ["Maria"]).template.name,
    "saluve_lembrete",
  );
});
test("confirmacao ausencia reagendamento avaliacao localizacao", () => {
  const c = { estado: "menu", telefone: "1" };
  assert.equal(responderFluxo(c, "confirmo", {}).acao, "confirmar_presenca");
  assert.equal(responderFluxo(c, "cancelar", {}).acao, "cancelar");
  assert.equal(
    responderFluxo(c, "localizacao", { endereco: "Rua X" }).acao,
    "localizacao",
  );
  assert.equal(
    responderFluxo({ estado: "aguardando_avaliacao", telefone: "1" }, "5", {})
      .acao,
    "registrar_avaliacao",
  );
});
test("recuperacao espera conversao", () => {
  assert.equal(
    elegivelRecuperacao(
      {
        estado: "menu",
        telefone: "1",
        interesseEm: new Date(agora.getTime() - 5 * 3600e3).toISOString(),
      },
      agora,
    ),
    true,
  );
  assert.equal(
    elegivelRecuperacao(
      {
        estado: "menu",
        telefone: "1",
        optOut: true,
        interesseEm: agora.toISOString(),
      },
      agora,
    ),
    false,
  );
  assert.deepEqual(
    ordenarListaEspera([
      { criadoEm: "2026-01-02" },
      { criadoEm: "2026-01-01" },
    ]).map((x) => x.criadoEm),
    ["2026-01-01", "2026-01-02"],
  );
  const m = metricasConversao([
    { tipo: "boas_vindas" },
    { tipo: "oferta_2_horarios" },
    { tipo: "agendamento_confirmado" },
    { tipo: "recuperado" },
  ]);
  assert.equal(m.taxaConversao, 100);
  assert.equal(m.recuperados, 1);
});
test("webhook coexistencia echo", () => {
  const msgs = extrairMensagensWebhook({
    entry: [
      {
        changes: [
          {
            field: "smb_message_echoes",
            value: {
              messages: [
                {
                  id: "w1",
                  from: "5585000000000",
                  to: "5585999999999",
                  type: "text",
                  text: { body: "oi" },
                },
              ],
            },
          },
        ],
      },
    ],
  });
  assert.equal(msgs[0].echo, true);
  assert.equal(msgs[0].telefone, "5585999999999");
});
test("assinatura webhook", async () => {
  const raw = JSON.stringify({ ok: true });
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode("segredo"),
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
  assert.equal(await assinaturaValida(raw, "sha256=" + hex, "segredo"), true);
  assert.equal(await assinaturaValida(raw, "sha256=00", "segredo"), false);
});
