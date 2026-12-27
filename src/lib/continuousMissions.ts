import type { ActivityItem, ActivityResult, MissionAssignment } from '../types/saluve';

// Missões contínuas automáticas: a criança nunca chega ao fim definitivo.
// Sem limite total (o lote ativo é reposto), sem duplicar missão ativa,
// sem repetir consecutivamente a última concluída, com dificuldade gradual
// conforme desempenho recente, idade e equilíbrio entre categorias/habilidades.
export const CONTINUOUS_ACTIVE_TARGET = 6;
const DIFF_RANK: Record<string, number> = { facil: 0, medio: 1, desafiador: 2 };
const ageOf = (a: ActivityItem) => { const m = String(a.ageRange || '').match(/(\d+)\D+(\d+)/); return m ? [Number(m[1]), Number(m[2])] : [0, 99]; };

export function selectContinuousMissions(input: {
  activities: ActivityItem[]; assignments: MissionAssignment[]; results: ActivityResult[];
  patientAge?: number; targetActive?: number;
}): ActivityItem[] {
  const target = input.targetActive ?? CONTINUOUS_ACTIVE_TARGET;
  const active = input.assignments.filter((m) => m.status === 'assigned' || m.status === 'in_progress');
  const needed = target - active.length;
  if (needed <= 0) return [];
  const activeIds = new Set(active.map((m) => m.activityId));
  const completed = input.assignments.filter((m) => m.status === 'completed');
  const lastCompletedId = completed[completed.length - 1]?.activityId;
  const doneCount = new Map<string, number>();
  completed.forEach((m) => doneCount.set(m.activityId, (doneCount.get(m.activityId) || 0) + 1));
  const recent = input.results.slice(-12);
  const acc = recent.length ? recent.reduce((s, r) => s + ((r.score > 1 ? r.score / 100 : r.score)), 0) / recent.length : 0.6;
  const desiredRank = acc >= 0.85 ? 2 : acc >= 0.55 ? 1 : 0; // dificuldade gradual
  const catDone = new Map<string, number>();
  const byId = new Map(input.activities.map((a) => [a.id, a]));
  completed.forEach((m) => { const c = byId.get(m.activityId)?.category; if (c) catDone.set(c, (catDone.get(c) || 0) + 1); });
  const weakCats = new Set<string>();
  const catAcc = new Map<string, number[]>();
  input.results.forEach((r) => { const c = byId.get(r.activityId)?.category; if (c) catAcc.set(c, [...(catAcc.get(c) || []), (r.score > 1 ? r.score / 100 : r.score)]); });
  catAcc.forEach((v, c) => { if (v.reduce((a, b) => a + b, 0) / v.length < 0.6) weakCats.add(c); });
  const pool = input.activities.filter((a) => a.active !== false && !activeIds.has(a.id) && a.id !== lastCompletedId)
    .filter((a) => { if (!input.patientAge) return true; const [lo, hi] = ageOf(a); return input.patientAge >= lo - 1 && input.patientAge <= hi + 2; });
  const scored = pool.map((a) => ({ a, score:
    (doneCount.get(a.id) || 0) * 100
    + Math.abs((DIFF_RANK[a.difficulty] ?? 1) - desiredRank) * 10
    + (catDone.get(a.category) || 0)
    - (weakCats.has(a.category) ? 5 : 0) }))
    .sort((x, y) => x.score - y.score || x.a.title.localeCompare(y.a.title));
  const picked: ActivityItem[] = []; const usedCats = new Set<string>();
  for (const { a } of scored) { if (picked.length >= needed) break; if (!usedCats.has(a.category)) { picked.push(a); usedCats.add(a.category); } }
  for (const { a } of scored) { if (picked.length >= needed) break; if (!picked.includes(a)) picked.push(a); }
  return picked;
}
