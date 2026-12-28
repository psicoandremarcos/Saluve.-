import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  getDoc,
  limit,
  query,
  serverTimestamp, writeBatch,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { auth, db, generateSafeId, handleFirestoreError, isMainAdminEmail, OperationType } from './firebase';
import { adminFirestoreRequest, listAdminCollection } from './adminApi';
import type {
  ActivityCategoryId,
  ActivityContent,
  ActivityDifficulty,
  ActivityExecutionMode,
  ActivityItem,
  ActivityResult,
  ActivitySensoryProfile,
  FoodKey,
  MissionAssignment,
  MissionAssignmentStatus,
} from '../types/saluve';

const VALID_CATEGORIES = new Set<ActivityCategoryId>([
  'linguagem_alfabetizacao',
  'matematica',
  'raciocinio_logico',
  'atencao_memoria',
  'percepcao_visual',
  'jogos_palavras',
  'socioemocional_funcional',
]);

const VALID_DIFFICULTIES = new Set<ActivityDifficulty>(['facil', 'medio', 'desafiador']);
const VALID_ASSIGNMENT_STATUS = new Set<MissionAssignmentStatus>([
  'assigned',
  'in_progress',
  'completed',
  'paused',
]);
const VALID_EXECUTION_MODES = new Set<ActivityExecutionMode>(['guided', 'independent', 'play']);
const VALID_FORMATS = new Set<ActivityContent['format']>([
  'choice',
  'pair',
  'sequence',
  'build',
  'guided',
]);
const VALID_FOODS = new Set<FoodKey>(['apple', 'banana', 'carrot', 'melon', 'strawberry', 'seed']);

function isMainAdmin(): boolean {
  return isMainAdminEmail(auth.currentUser?.email);
}

function clampInt(value: number | undefined, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.round(value)));
}

function cleanStr(value: string | undefined, maxLen: number, fallback = ''): string {
  const s = (value ?? fallback).trim();
  return s.slice(0, maxLen);
}

function safeId(value: string | undefined, prefix: string): string {
  const raw = (value || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  return raw || generateSafeId(prefix);
}

function sanitizeCategory(cat: ActivityCategoryId): ActivityCategoryId {
  return VALID_CATEGORIES.has(cat) ? cat : 'linguagem_alfabetizacao';
}

function sanitizeDifficulty(d: ActivityDifficulty): ActivityDifficulty {
  return VALID_DIFFICULTIES.has(d) ? d : 'facil';
}

function sanitizeContent(content: ActivityContent): Record<string, unknown> {
  const out: Record<string, unknown> = {
    format: VALID_FORMATS.has(content.format) ? content.format : 'choice',
    prompt: cleanStr(content.prompt, 400, 'Complete a atividade'),
    items: (Array.isArray(content.items) ? content.items : [])
      .map((i) => cleanStr(String(i), 80))
      .filter(Boolean)
      .slice(0, 16),
  };
  const answer = cleanStr(content.answer, 120);
  if (answer) out.answer = answer;
  if (typeof content.rewardCoins === 'number' && Number.isFinite(content.rewardCoins)) {
    out.rewardCoins = clampInt(content.rewardCoins, 0, 500, 5);
  }
  if (content.rewardFood && VALID_FOODS.has(content.rewardFood)) {
    out.rewardFood = content.rewardFood;
  }
  if (content.mechanic) out.mechanic = content.mechanic;
  if (Array.isArray(content.rounds)) out.rounds = content.rounds.slice(0,12).map((r)=>({prompt:cleanStr(r?.prompt,240,'Escolha a resposta certa.'),options:Array.isArray(r?.options)?r.options.map((o)=>cleanStr(o,80)).filter(Boolean).slice(0,12):[],answer:cleanStr(r?.answer,80),...(Array.isArray(r?.sequence)?{sequence:r.sequence.map((o)=>cleanStr(o,80)).filter(Boolean).slice(0,12)}:{}),...(Array.isArray(r?.pairs)?{pairs:r.pairs.slice(0,8).map((pr)=>({left:cleanStr(pr?.left,80),right:cleanStr(pr?.right,80)}))}:{})}));
  if (content.feedback) out.feedback = cleanStr(content.feedback,400);
  if (content.completionCriteria) out.completionCriteria = cleanStr(content.completionCriteria,400);
  if (Array.isArray(content.skillTags)) out.skillTags = content.skillTags.map((t)=>cleanStr(t,60)).filter(Boolean).slice(0,10);
  return out;
}

function sanitizeSensory(profile?: Partial<ActivitySensoryProfile>): ActivitySensoryProfile {
  return {
    lowStimulus: Boolean(profile?.lowStimulus),
    reduceSounds: Boolean(profile?.reduceSounds),
    visualSupport: profile?.visualSupport !== false,
    shortInstructions: profile?.shortInstructions !== false,
  };
}

function sanitizeConditions(list?: string[]): string[] {
  if (!Array.isArray(list)) return [];
  return list
    .map((s) => cleanStr(String(s), 48))
    .filter(Boolean)
    .slice(0, 16);
}

function tsMillis(t?: Timestamp | null): number {
  if (!t || typeof t.toMillis !== 'function') return 0;
  try {
    return t.toMillis();
  } catch {
    return 0;
  }
}

async function patientOwnership(ownerUid: string, patientId: string) {
  const snapshot = await getDoc(doc(db, 'patients', patientId));
  if (!snapshot.exists()) throw new Error('O paciente vinculado não existe ou não está acessível.');
  const patient = snapshot.data();
  return {
    ownerId: patient.ownerId,
    createdBy: ownerUid,
    assignedProfessionalIds: Array.isArray(patient.assignedProfessionalIds)
      ? patient.assignedProfessionalIds
      : [],
    ...(typeof patient.clinicId === 'string' ? { clinicId: patient.clinicId } : {}),
    ...(typeof patient.institutionId === 'string' ? { institutionId: patient.institutionId } : {}),
  };
}

export interface ActivityInput {
  title: string;
  category: ActivityCategoryId;
  skillArea: string;
  difficulty: ActivityDifficulty;
  ageRange: string;
  theme: string;
  objective: string;
  instructions: string;
  content: ActivityContent;
  sensoryProfile?: Partial<ActivitySensoryProfile>;
  targetConditions?: string[];
  active?: boolean;
  sourceTemplateId?: string;
  notes?: string;
}

export async function listActivities(ownerUid: string): Promise<ActivityItem[]> {
  try {
    const q = query(
      collection(db, 'activities'),
      where('ownerId', '==', ownerUid),
      limit(1000)
    );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ActivityItem, 'id'>) }));
    return items.sort((a, b) => tsMillis(b.updatedAt) - tsMillis(a.updatedAt));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'activities');
  }
}

export async function createActivity(ownerUid: string, input: ActivityInput): Promise<string> {
  const id = generateSafeId('act');
  const payload: Record<string, unknown> = {
    ownerId: ownerUid,
    title: cleanStr(input.title, 120, 'Nova atividade'),
    category: sanitizeCategory(input.category),
    skillArea: cleanStr(input.skillArea, 80, 'Geral'),
    difficulty: sanitizeDifficulty(input.difficulty),
    ageRange: cleanStr(input.ageRange, 40, 'Livre'),
    theme: cleanStr(input.theme, 60, 'Sala'),
    objective: cleanStr(input.objective, 600, 'Desenvolver habilidade alvo com apoio positivo.'),
    instructions: cleanStr(input.instructions, 800, 'Siga o comando com calma.'),
    content: sanitizeContent(input.content),
    sensoryProfile: sanitizeSensory(input.sensoryProfile),
    targetConditions: sanitizeConditions(input.targetConditions),
    active: input.active !== false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  const srcTpl = cleanStr(input.sourceTemplateId, 80);
  if (srcTpl) payload.sourceTemplateId = srcTpl;
  const notes = cleanStr(input.notes, 600);
  if (notes) payload.notes = notes;

  try {
    await setDoc(doc(db, 'activities', id), payload);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `activities/${id}`);
  }
}

export async function updateActivity(
  id: string,
  input: Partial<ActivityInput>
): Promise<void> {
  const patch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (input.title !== undefined) patch.title = cleanStr(input.title, 120, 'Atividade');
  if (input.category !== undefined) patch.category = sanitizeCategory(input.category);
  if (input.skillArea !== undefined) patch.skillArea = cleanStr(input.skillArea, 80, 'Geral');
  if (input.difficulty !== undefined) patch.difficulty = sanitizeDifficulty(input.difficulty);
  if (input.ageRange !== undefined) patch.ageRange = cleanStr(input.ageRange, 40, 'Livre');
  if (input.theme !== undefined) patch.theme = cleanStr(input.theme, 60, 'Sala');
  if (input.objective !== undefined) patch.objective = cleanStr(input.objective, 600, 'Objetivo');
  if (input.instructions !== undefined) {
    patch.instructions = cleanStr(input.instructions, 800, 'Instruções');
  }
  if (input.content !== undefined) patch.content = sanitizeContent(input.content);
  if (input.sensoryProfile !== undefined) {
    patch.sensoryProfile = sanitizeSensory(input.sensoryProfile);
  }
  if (input.targetConditions !== undefined) {
    patch.targetConditions = sanitizeConditions(input.targetConditions);
  }
  if (input.active !== undefined) patch.active = Boolean(input.active);
  if (input.notes !== undefined) patch.notes = cleanStr(input.notes, 600);

  try {
    await updateDoc(doc(db, 'activities', id), patch);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `activities/${id}`);
  }
}

export async function setActivityActive(id: string, active: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'activities', id), {
      active: Boolean(active),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `activities/${id}`);
  }
}

export async function listMissionAssignments(
  ownerUid: string,
  patientId?: string
): Promise<MissionAssignment[]> {
  try {
    if (isMainAdmin()) {
      const records = await listAdminCollection<MissionAssignment>(
        'mission_assignments',
        'Consulta administrativa das missões vinculadas a pacientes'
      );
      return records
        .filter((record) => !patientId || record.patientId === patientId)
        .sort((a, b) => tsMillis(b.updatedAt) - tsMillis(a.updatedAt));
    }
    const constraints = patientId
      ? [where('patientId', '==', patientId)]
      : [where('ownerId', '==', ownerUid)];
    const q = query(collection(db, 'mission_assignments'), ...constraints, limit(150));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<MissionAssignment, 'id'>),
    }));
    return items.sort((a, b) => tsMillis(b.updatedAt) - tsMillis(a.updatedAt));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'mission_assignments');
  }
}

export interface AssignActivityInput {
  patientId: string;
  activityId: string;
  activityTitle: string;
  category: ActivityCategoryId;
  skillArea: string;
  difficulty: ActivityDifficulty;
  dueDate?: string;
  notes?: string;
  targetTrials?: number;
}

export async function assignActivityToPatient(
  ownerUid: string,
  input: AssignActivityInput
): Promise<string> {
  const id = generateSafeId('asg');
  const mainAdmin = isMainAdmin();
  const payload: Record<string, unknown> = {
    ...(mainAdmin ? {} : await patientOwnership(ownerUid, safeId(input.patientId, 'patient'))),
    patientId: safeId(input.patientId, 'patient'),
    activityId: safeId(input.activityId, 'act'),
    activityTitle: cleanStr(input.activityTitle, 120, 'Atividade'),
    category: sanitizeCategory(input.category),
    skillArea: cleanStr(input.skillArea, 80, 'Geral'),
    difficulty: sanitizeDifficulty(input.difficulty),
    status: 'assigned' as MissionAssignmentStatus,
    completedCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  const dueDate = cleanStr(input.dueDate, 20);
  if (dueDate) payload.dueDate = dueDate;
  const notes = cleanStr(input.notes, 500);
  if (notes) payload.notes = notes;
  if (typeof input.targetTrials === 'number' && Number.isFinite(input.targetTrials)) {
    payload.targetTrials = clampInt(input.targetTrials, 0, 1000, 1);
  }

  try {
    if (mainAdmin) {
      await adminFirestoreRequest({
        operation: 'create',
        collection: 'mission_assignments',
        id,
        patientId: payload.patientId as string,
        data: { ...payload, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        reason: 'Atribuição administrativa de atividade ao paciente',
      });
      return id;
    }
    await setDoc(doc(db, 'mission_assignments', id), payload);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `mission_assignments/${id}`);
  }
}

export async function updateMissionAssignmentStatus(
  id: string,
  status: MissionAssignmentStatus,
  notes?: string
): Promise<void> {
  const patch: Record<string, unknown> = {
    status: VALID_ASSIGNMENT_STATUS.has(status) ? status : 'assigned',
    updatedAt: serverTimestamp(),
  };
  if (notes !== undefined) patch.notes = cleanStr(notes, 500);
  if (isMainAdmin()) {
    await adminFirestoreRequest({
      operation: 'update',
      collection: 'mission_assignments',
      id,
      data: { ...patch, updatedAt: new Date().toISOString() },
      reason: 'Atualização administrativa do status da missão',
    });
    return;
  }
  try {
    await updateDoc(doc(db, 'mission_assignments', id), patch);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `mission_assignments/${id}`);
  }
}

export async function updateMissionAssignment(
  id: string,
  patchInput: {
    activityTitle?: string;
    difficulty?: ActivityDifficulty;
    status?: MissionAssignmentStatus;
    dueDate?: string;
    notes?: string;
    targetTrials?: number;
  }
): Promise<void> {
  const patch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (patchInput.activityTitle !== undefined) {
    patch.activityTitle = cleanStr(patchInput.activityTitle, 120, 'Missão');
  }
  if (patchInput.difficulty !== undefined) {
    patch.difficulty = sanitizeDifficulty(patchInput.difficulty);
  }
  if (patchInput.status !== undefined) {
    patch.status = VALID_ASSIGNMENT_STATUS.has(patchInput.status) ? patchInput.status : 'assigned';
  }
  if (patchInput.dueDate !== undefined) patch.dueDate = cleanStr(patchInput.dueDate, 20);
  if (patchInput.notes !== undefined) patch.notes = cleanStr(patchInput.notes, 500);
  if (typeof patchInput.targetTrials === 'number' && Number.isFinite(patchInput.targetTrials)) {
    patch.targetTrials = clampInt(patchInput.targetTrials, 1, 1000, 1);
  }
  if (isMainAdmin()) {
    await adminFirestoreRequest({
      operation: 'update',
      collection: 'mission_assignments',
      id,
      data: { ...patch, updatedAt: new Date().toISOString() },
      reason: 'Atualização administrativa dos detalhes da missão',
    });
    return;
  }
  try {
    await updateDoc(doc(db, 'mission_assignments', id), patch);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `mission_assignments/${id}`);
  }
}

export async function recordAssignmentRun(
  id: string,
  currentCompletedCount: number | undefined,
  targetTrials: number | undefined,
  isPartial: boolean
): Promise<void> {
  const nextCount = clampInt((currentCompletedCount ?? 0) + (isPartial ? 0 : 1), 0, 10000, 0);
  const goal = typeof targetTrials === 'number' && targetTrials > 0 ? targetTrials : 1;
  const nextStatus: MissionAssignmentStatus =
    !isPartial && nextCount >= goal ? 'completed' : 'in_progress';
  if (isMainAdmin()) {
    await adminFirestoreRequest({
      operation: 'update',
      collection: 'mission_assignments',
      id,
      data: {
        completedCount: nextCount,
        status: nextStatus,
        updatedAt: new Date().toISOString(),
      },
      reason: 'Registro administrativo de execução da missão',
    });
    return;
  }
  try {
    await updateDoc(doc(db, 'mission_assignments', id), {
      completedCount: nextCount,
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `mission_assignments/${id}`);
  }
}

export async function deleteMissionAssignment(id: string): Promise<void> {
  if (isMainAdmin()) {
    await adminFirestoreRequest({
      operation: 'delete',
      collection: 'mission_assignments',
      id,
      reason: 'Exclusão administrativa de missão atribuída',
    });
    return;
  }
  try {
    await deleteDoc(doc(db, 'mission_assignments', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `mission_assignments/${id}`);
  }
}

export async function listActivityResults(
  ownerUid: string,
  patientId?: string
): Promise<ActivityResult[]> {
  try {
    if (isMainAdmin()) {
      const records = await listAdminCollection<ActivityResult>(
        'activity_results',
        'Consulta administrativa de resultados do paciente'
      );
      return records
        .filter((record) => !patientId || record.patientId === patientId)
        .sort((a, b) => tsMillis(b.createdAt) - tsMillis(a.createdAt));
    }
    const constraints = patientId
      ? [where('patientId', '==', patientId)]
      : [where('ownerId', '==', ownerUid)];
    const q = query(collection(db, 'activity_results'), ...constraints, limit(200));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<ActivityResult, 'id'>),
    }));
    return items.sort((a, b) => tsMillis(b.createdAt) - tsMillis(a.createdAt));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'activity_results');
  }
}

export interface RecordActivityResultInput {
  patientId: string;
  activityId: string;
  activityTitle: string;
  category: ActivityCategoryId;
  assignmentId?: string;
  executionMode: ActivityExecutionMode;
  score: number;
  attempts: number;
  promptLevel: string;
  durationSec: number;
  points: number;
  stars: number;
  status: 'completed' | 'partial';
  metadata?: Record<string, string | number | boolean>;
}

export async function recordActivityResult(
  ownerUid: string,
  input: RecordActivityResultInput
): Promise<string> {
  const id = generateSafeId('res');
  const mainAdmin = isMainAdmin();
  const payload: Record<string, unknown> = {
    ...(mainAdmin ? {} : await patientOwnership(ownerUid, safeId(input.patientId, 'patient'))),
    patientId: safeId(input.patientId, 'patient'),
    activityId: safeId(input.activityId, 'act'),
    activityTitle: cleanStr(input.activityTitle, 120, 'Atividade'),
    category: sanitizeCategory(input.category),
    executionMode: VALID_EXECUTION_MODES.has(input.executionMode) ? input.executionMode : 'guided',
    score: clampInt(input.score, 0, 1000, 0),
    attempts: clampInt(input.attempts, 0, 500, 1),
    promptLevel: cleanStr(input.promptLevel, 60, 'Independente'),
    durationSec: clampInt(input.durationSec, 0, 7200, 0),
    points: clampInt(input.points, 0, 10000, 0),
    stars: clampInt(input.stars, 0, 3, 0),
    status: input.status === 'partial' ? 'partial' : 'completed',
    createdAt: serverTimestamp(),
  };
  const assignmentId = cleanStr(input.assignmentId, 128).replace(/[^a-zA-Z0-9_-]/g, '');
  if (assignmentId) payload.assignmentId = assignmentId;
  if (input.metadata && typeof input.metadata === 'object') {
    const cleanMeta: Record<string, string | number | boolean> = {};
    for (const [k, v] of Object.entries(input.metadata).slice(0, 12)) {
      const ck = cleanStr(k, 40);
      if (!ck) continue;
      if (typeof v === 'string') cleanMeta[ck] = v.slice(0, 120);
      else if (typeof v === 'number' && Number.isFinite(v)) cleanMeta[ck] = v;
      else if (typeof v === 'boolean') cleanMeta[ck] = v;
    }
    if (Object.keys(cleanMeta).length > 0) payload.metadata = cleanMeta;
  }

  if (mainAdmin) {
    await adminFirestoreRequest({
      operation: 'create',
      collection: 'activity_results',
      id,
      patientId: payload.patientId as string,
      data: { ...payload, createdAt: new Date().toISOString() },
      reason: 'Registro administrativo de resultado do paciente',
    });
    return id;
  }
  try {
    await setDoc(doc(db, 'activity_results', id), payload);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `activity_results/${id}`);
  }
}


/** Seed idempotente do catálogo: cria apenas modelos ainda não cadastrados
 *  para este profissional (por sourceTemplateId), em lotes, com IDs
 *  determinísticos. Retorna quantas atividades foram persistidas agora.
 *  Modelos-semente nunca são contados como cadastrados. */
export async function ensureSeedCatalog(
  ownerUid: string,
  templates: Array<ActivityInput & { templateId: string }>,
  existing: ActivityItem[],
): Promise<number> {
  const have = new Set(existing.map((a) => a.sourceTemplateId).filter(Boolean));
  const missing = templates.filter((t) => !have.has(t.templateId));
  let created = 0;
  for (let i = 0; i < missing.length; i += 400) {
    const batch = writeBatch(db);
    for (const t of missing.slice(i, i + 400)) {
      const id = `seed_${ownerUid}_${t.templateId}`.replace(/[^A-Za-z0-9_]/g, '_');
      batch.set(doc(db, 'activities', id), {
        ownerId: ownerUid,
        title: cleanStr(t.title, 120, 'Nova atividade'),
        category: sanitizeCategory(t.category),
        skillArea: cleanStr(t.skillArea, 80, 'Geral'),
        difficulty: sanitizeDifficulty(t.difficulty),
        ageRange: cleanStr(t.ageRange, 40, 'Livre'),
        theme: cleanStr(t.theme, 60, 'Sala'),
        objective: cleanStr(t.objective, 600, 'Desenvolver habilidade alvo com apoio positivo.'),
        instructions: cleanStr(t.instructions, 800, 'Siga o comando com calma.'),
        content: sanitizeContent(t.content),
        sensoryProfile: sanitizeSensory(t.sensoryProfile),
        targetConditions: sanitizeConditions(t.targetConditions),
        active: true,
        sourceTemplateId: cleanStr(t.templateId, 80),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      created += 1;
    }
    await batch.commit();
  }
  return created;
}

/** Repõe missões automáticas persistidas em mission_assignments até o lote
 *  ativo alvo. Chamado ao abrir as missões e após concluir uma missão;
 *  quando o catálogo é esgotado, um novo ciclo recomeça (sem fim definitivo). */
export async function ensureContinuousMissions(input: {
  ownerUid: string; patientId: string; patientAge?: number;
  activities: ActivityItem[]; assignments: MissionAssignment[]; results: ActivityResult[];
}): Promise<number> {
  const { selectContinuousMissions } = await import('./continuousMissions');
  const picks = selectContinuousMissions(input);
  const cycle = Math.floor(input.assignments.filter((m) => m.status === 'completed').length / Math.max(1, input.activities.length)) + 1;
  for (const activity of picks) {
    await assignActivityToPatient(input.ownerUid, { patientId: input.patientId, activityId: activity.id, activityTitle: activity.title, category: activity.category, skillArea: activity.skillArea, difficulty: activity.difficulty, notes: `auto:missao-continua:ciclo-${cycle}`, targetTrials: 3 });
  }
  return picks.length;
}
