import { useMemo, useState } from 'react';
import type { InstrumentoRastreamento } from '../lib/rastreamentoInstrumentos';
import type { RespostasRastreamento } from '../lib/rastreamento';
import { MASCOTES_PLAY, adaptarPorDesempenhoReal, aplicarDecisaoProfissional, perfilFuncionalDeRastreamento, planoPlayInicial, visaoCrianca, type ParametrosPlay } from '../lib/perfilFuncionalPlay';

export default function PerfilFuncionalPlayPanel({ inst, answers }: { inst: InstrumentoRastreamento; answers: RespostasRastreamento }) {
  const perfil = useMemo(() => perfilFuncionalDeRastreamento(inst, answers), [inst, answers]);
  const [decisao, setDecisao] = useState<Partial<ParametrosPlay>>({});
  const [acertos, setAcertos] = useState(70);
  if (!perfil) return <p className="text-sm text-slate-500">O perfil funcional e o plano do Saluve Play são gerados apenas após concluir 100% do rastreamento.</p>;
  const sugerido = adaptarPorDesempenhoReal(planoPlayInicial(perfil), { acertosPercentual: acertos, tempoMedioSegundos: 45, pistasUsadas: 2, abandonos: 0, sessoesConcluidas: 1 });
  const plano = aplicarDecisaoProfissional(sugerido, decisao);
  const crianca = visaoCrianca(plano);
  return (<div className="space-y-4 rounded-2xl border border-violet-200 bg-violet-50 p-4">
    <h3 className="font-bold text-slate-800">Perfil funcional individual → Saluve Play</h3>
    <p className="text-sm text-slate-600">O Play trabalha com o que a criança precisa desenvolver, não com rótulo do rastreamento. Duas crianças com indicadores semelhantes podem ter atividades completamente diferentes.</p>
    <div className="grid gap-3 md:grid-cols-2"><div className="rounded-xl bg-white p-3 text-sm"><strong>Necessidades funcionais (só profissional)</strong>{perfil.necessidades.length ? perfil.necessidades.map((n) => <div key={n.dominio}>{n.dominio}: apoio {n.nivelApoio}</div>) : <div>Nenhuma necessidade destacada; manter desafios graduais.</div>}<strong className="mt-2 block">Pontos fortes</strong>{perfil.pontosFortes.join(', ') || '—'}</div>
    <div className="rounded-xl bg-white p-3 text-sm"><strong>Plano adaptativo sugerido</strong><div>Dificuldade {plano.dificuldade}/5 · {plano.tempoMinutos} min · {plano.estimulosSimultaneos} estímulo(s) simultâneo(s)</div><div>Pistas: {plano.pistas} · pausa a cada {plano.pausaACadaMinutos} min</div><ul className="list-disc pl-5">{plano.atividadesSugeridas.map((a) => <li key={a}>{a}</li>)}</ul></div></div>
    <div className="grid gap-3 md:grid-cols-4 text-sm">
      <label>Acertos reais no Play (%)<input type="number" min={0} max={100} className="mt-1 w-full rounded-xl border p-2" value={acertos} onChange={(e) => setAcertos(Number(e.target.value))} /></label>
      <label>Decisão profissional: dificuldade<select className="mt-1 w-full rounded-xl border p-2" value={decisao.dificuldade || plano.dificuldade} onChange={(e) => setDecisao({ ...decisao, dificuldade: Number(e.target.value) as ParametrosPlay['dificuldade'] })}>{[1,2,3,4,5].map((d) => <option key={d} value={d}>{d}</option>)}</select></label>
      <label>Decisão profissional: tempo (min)<input type="number" min={5} max={30} className="mt-1 w-full rounded-xl border p-2" value={decisao.tempoMinutos || plano.tempoMinutos} onChange={(e) => setDecisao({ ...decisao, tempoMinutos: Number(e.target.value) })} /></label>
      <label>Mascote (6 opções)<select className="mt-1 w-full rounded-xl border p-2" value={plano.mascoteId} onChange={(e) => setDecisao({ ...decisao, mascoteId: e.target.value })}>{MASCOTES_PLAY.map((m) => <option key={m.id} value={m.id}>{m.nome} — {m.papel}</option>)}</select></label>
    </div>
    <p className="text-xs font-semibold text-violet-800">Painel profissional tem a palavra final: qualquer ajuste acima substitui a sugestão automática.</p>
    <div className="rounded-xl bg-white p-3 text-sm"><strong>Prévia do que a criança vê (sem hipóteses nem rótulos):</strong><div>{crianca.titulo} com {crianca.mascote} · {crianca.tempoMinutos} min</div><div>{crianca.mensagem}</div><ul className="list-disc pl-5">{crianca.atividades.map((a) => <li key={a}>{a}</li>)}</ul></div>
  </div>);
}
