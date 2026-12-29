import { useEffect, useMemo, useState } from "react";
import {
  collection,
  doc,
  onSnapshot,
  query,
  updateDoc,
  where,
} from "firebase/firestore";
import { auth, db } from "../lib/firebase";
import {
  dentroJanela24h,
  mascararTelefone,
  metricasConversao,
} from "../lib/whatsappAssistente";
type Conv = any;
export default function WhatsAppPanel() {
  const [conversas, setConversas] = useState<Conv[]>([]);
  const [eventos, setEventos] = useState<any[]>([]);
  const [espera, setEspera] = useState<any[]>([]);
  const [sel, setSel] = useState<Conv | null>(null);
  const [mensagens, setMensagens] = useState<any[]>([]);
  const [texto, setTexto] = useState("");
  const [erro, setErro] = useState("");
  const uid = auth.currentUser?.uid || "";
  useEffect(() => {
    if (uid === "") return;
    const q1 = query(
      collection(db, "whatsappConversas"),
      where("ownerId", "==", uid),
    );
    const u1 = onSnapshot(
      q1,
      (s) => setConversas(s.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (e) => setErro(String(e.message || e)),
    );
    const q2 = query(
      collection(db, "whatsappEventos"),
      where("ownerId", "==", uid),
    );
    const u2 = onSnapshot(q2, (s) =>
      setEventos(s.docs.map((d) => ({ id: d.id, ...d.data() }))),
    );
    const q3 = query(
      collection(db, "whatsappListaEspera"),
      where("ownerId", "==", uid),
    );
    const u3 = onSnapshot(q3, (s) =>
      setEspera(s.docs.map((d) => ({ id: d.id, ...d.data() }))),
    );
    return () => {
      u1();
      u2();
      u3();
    };
  }, [uid]);
  useEffect(() => {
    if (sel == null) return;
    const q = query(
      collection(db, "whatsappMensagens"),
      where("conversaId", "==", sel.id),
    );
    return onSnapshot(q, (s) =>
      setMensagens(
        s.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a: any, b: any) =>
            String(a.criadoEm).localeCompare(String(b.criadoEm)),
          ),
      ),
    );
  }, [sel?.id]);
  const m = useMemo(() => metricasConversao(eventos), [eventos]);
  async function atualizar(conv: Conv, dados: any) {
    await updateDoc(doc(db, "whatsappConversas", conv.id), {
      ...dados,
      atualizadoEm: new Date().toISOString(),
    });
    setSel({ ...conv, ...dados });
  }
  async function responder() {
    if (sel == null || texto.trim() === "") return;
    const token = await auth.currentUser?.getIdToken();
    const r = await fetch("/api/whatsapp/responder", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: "Bearer " + token,
      },
      body: JSON.stringify({ telefone: sel.telefone, texto }),
    });
    const b = await r.json().catch(() => ({}));
    if (r.ok === false) {
      setErro(b.error || "Falha ao enviar");
      return;
    }
    setTexto("");
    setErro(
      b.simulado
        ? "Enviado em modo simulacao (sem segredos Meta configurados)."
        : "Mensagem enviada.",
    );
  }
  const ordenadas = conversas
    .slice()
    .sort((a, b) =>
      String(b.atualizadoEm || "").localeCompare(String(a.atualizadoEm || "")),
    );
  return (
    <div className="p-4 space-y-4">
      <h2 className="text-xl font-bold">
        WhatsApp Business - Assistente Saluve
      </h2>
      <p className="text-sm">
        Recepcao administrativa, coexistencia com o app (sem migrar o numero).
        Fora da janela de 24h, use template aprovado. Nao registrar conteudo
        clinico.
      </p>
      {erro ? <p className="text-sm">{erro}</p> : null}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
        {[
          ["Leads", m.leads],
          ["Ofertas 2 horarios", m.ofertas],
          ["Agendamentos", m.agendamentos],
          ["Conversao %", m.taxaConversao],
          ["Confirmacoes", m.confirmacoes],
          ["Reagendamentos", m.reagendamentos],
          [
            "Lista de espera",
            espera.filter((e: any) => e.status === "aguardando").length,
          ],
          ["Recuperados", m.recuperados],
          ["Vagas avisadas", m.vagasLiberadas],
          ["Opt-outs", m.optOuts],
        ].map(([k, v]: any) => (
          <div key={k} className="border rounded p-2">
            <div className="font-bold">{v}</div>
            <div>{k}</div>
          </div>
        ))}
      </div>
      <div className="grid md:grid-cols-2 gap-4">
        <div className="space-y-2">
          {ordenadas.length === 0 ? (
            <p>
              Nenhuma conversa ainda. Configure o webhook e os segredos Meta
              para comecar, ou use simulacao.
            </p>
          ) : (
            ordenadas.map((c: any) => (
              <button
                key={c.id}
                onClick={() => setSel(c)}
                className="block w-full text-left border rounded p-2"
              >
                <b>{c.nome || "Sem nome"}</b>{" "}
                {mascararTelefone(c.telefone || "")}
                <br />
                <span className="text-sm">
                  {c.etapaFunil || c.estado} {c.optOut ? "- opt-out" : ""}{" "}
                  {c.botPausado ? "- bot pausado" : ""}{" "}
                  {dentroJanela24h(c.ultimaMensagemClienteEm)
                    ? "- janela 24h aberta"
                    : "- fora da janela 24h"}
                </span>
              </button>
            ))
          )}
        </div>
        <div>
          {sel == null ? (
            <p>Selecione uma conversa.</p>
          ) : (
            <div className="space-y-2">
              <h3 className="font-bold">
                {sel.nome} {sel.telefone}
              </h3>
              <div className="flex gap-2 flex-wrap">
                <button
                  className="border rounded px-2 py-1"
                  onClick={() =>
                    atualizar(sel, {
                      botPausado: true,
                      assumidoPor: uid,
                      estado: "humano",
                    })
                  }
                >
                  Assumir
                </button>
                <button
                  className="border rounded px-2 py-1"
                  onClick={() =>
                    atualizar(sel, {
                      botPausado: false,
                      assumidoPor: null,
                      estado: "menu",
                    })
                  }
                >
                  Devolver ao assistente
                </button>
                <button
                  className="border rounded px-2 py-1"
                  onClick={() =>
                    atualizar(sel, { botPausado: true, estado: "pausado" })
                  }
                >
                  Pausar bot
                </button>
              </div>
              <div className="border rounded p-2 max-h-80 overflow-auto space-y-1">
                {mensagens.map((msg: any) => (
                  <p key={msg.id} className="text-sm">
                    <b>{msg.direcao}:</b> {msg.texto}
                  </p>
                ))}
              </div>
              <textarea
                className="border rounded w-full p-2"
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                placeholder="Responder como recepcao (administrativo)"
              />
              <button className="border rounded px-3 py-1" onClick={responder}>
                Enviar
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
