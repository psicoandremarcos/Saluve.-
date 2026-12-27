// Smoke test of activity catalog, tutor evaluation, missions, and mascots.
import { build } from 'esbuild';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const dir = mkdtempSync(join(tmpdir(), 'saluve-play-'));
await build({
  entryPoints: [
    'src/lib/activitiesCatalog.ts',
    'src/lib/continuousMissions.ts',
    'src/lib/languageLesson.ts',
    'src/lib/missionsCatalog.ts',
    'src/lib/petWorldEngine.ts',
  ],
  bundle: true,
  format: 'esm',
  outdir: dir,
  logLevel: 'silent',
});
const catalog = await import(join(dir, 'activitiesCatalog.js'));
const missions = await import(join(dir, 'continuousMissions.js'));
const tutor = await import(join(dir, 'languageLesson.js'));
const mascots = await import(join(dir, 'missionsCatalog.js'));
const petWorld = await import(join(dir, 'petWorldEngine.js'));
const templates = catalog.ACTIVITY_SEED_TEMPLATES;
const byCat = {}; const byMech = {}; const ids = new Set(); const titles = new Set();
for (const t of templates) {
  byCat[t.category] = (byCat[t.category] || 0) + 1;
  const mech = t.content?.mechanic || '(legado)'; byMech[mech] = (byMech[mech] || 0) + 1;
  if (ids.has(t.templateId)) throw new Error('templateId duplicado: ' + t.templateId);
  ids.add(t.templateId); titles.add(t.title);
  if (!t.title || t.title.length > 120) throw new Error('título inválido: ' + t.templateId);
  if (!t.objective || !t.instructions || !t.ageRange || !t.difficulty) throw new Error('campos pedagógicos ausentes: ' + t.templateId);
  const c = t.content;
  if (!c?.prompt || !c.format) throw new Error('conteúdo não jogável: ' + t.templateId);
  if (t.templateId.startsWith('play230-')) {
    if (!Array.isArray(c.items) || c.items.length < 3 || !c.items.includes(c.answer)) throw new Error('resposta fora dos itens: '+t.templateId);
    if (!c.mechanic || !Array.isArray(c.rounds) || c.rounds.length !== 3) throw new Error('rodadas/mecânica ausentes: ' + t.templateId);
    for (const r of c.rounds) if (!r.options.includes(r.answer)) throw new Error('rodada sem resposta nas opções: ' + t.templateId);
    if (!c.feedback || !c.completionCriteria) throw new Error('feedback/critério ausentes: ' + t.templateId);
  }
}
console.log('total modelos (seed):', templates.length);
console.log('por categoria:', byCat);
console.log('por mecânica:', byMech);
console.log('títulos únicos:', titles.size);
if (templates.length !== 273) throw new Error(`esperadas 273 atividades, recebidas ${templates.length}`);
if (Object.keys(byCat).length !== 7 || Object.values(byCat).some((n) => n !== 39)) throw new Error('esperadas 39 atividades por categoria');
if (titles.size !== 273) throw new Error('títulos duplicados no catálogo');
if (Object.keys(byMech).length < 8) throw new Error('mecânicas insuficientes');
// Missões contínuas: sem duplicar ativa, sem repetir última, repõe lote, novo ciclo
const acts = templates.map((t, i) => ({ id: 'a' + i, title: t.title, category: t.category, difficulty: t.difficulty, ageRange: t.ageRange, active: true }));
let assignments = acts.slice(0, 6).map((a) => ({ activityId: a.id, status: 'completed' }));
const picks = missions.selectContinuousMissions({ activities: acts, assignments, results: [], patientAge: 6 });
console.log('missões geradas após concluir lote:', picks.length, picks.map((p) => p.category));
if (picks.length !== 6) throw new Error('não repôs lote de missões');
if (picks.some((p) => p.id === assignments[assignments.length - 1].activityId)) throw new Error('repetiu última concluída');
assignments = [...assignments, ...picks.map((p) => ({ activityId: p.id, status: 'assigned' }))];
if (missions.selectContinuousMissions({ activities: acts, assignments, results: [] }).length !== 0) throw new Error('duplicou missão ativa');
assignments = acts.map((a) => ({ activityId: a.id, status: 'completed' }));
const cycle2 = missions.selectContinuousMissions({ activities: acts, assignments, results: [{ activityId: 'a0', score: 90, attempts: 3 }] });
console.log('novo ciclo após esgotar catálogo:', cycle2.length);
if (cycle2.length !== 6) throw new Error('não gerou novo ciclo');
const tutorResult = tutor.evaluateAttempt('Hello there', 'Hello there');
if (tutorResult.verdict !== 'correct' || !tutorResult.methodNotePt.includes('transcrição')) {
  throw new Error('tutor não valida a tentativa com a observação de avaliação textual');
}
if (mascots.PET_SPECIES_LIST.length !== 6 || Object.keys(petWorld.SPECIES_PROFILES).length !== 6) {
  throw new Error('catálogo precisa preservar os seis mascotes');
}
console.log('VERIFY_PLAY_OK');
