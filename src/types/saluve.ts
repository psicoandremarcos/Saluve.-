import type { Timestamp } from 'firebase/firestore';

export type AccountRole = 'admin' | 'professional';
export type AccountStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  specialty?: string;
  role: AccountRole;
  status: AccountStatus;
  requestedAt: Timestamp | null;
  approvedAt?: Timestamp | null;
  lastAccessAt: Timestamp | null;
  updatedAt: Timestamp | null;
  notes?: string;
}

export interface AuditLog {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  details?: string;
  patientId?: string;
  reason?: string;
  createdAt: Timestamp | null;
}

export type NavModule =
  | 'dashboard'
  | 'patients'
  | 'anamnesis'
  | 'evaluations'
  | 'interventions'
  | 'aba'
  | 'saluve_play'
  | 'screenings'
  | 'evolutions'
  | 'reports_generator' | 'documents'
  | 'schedule' | 'whatsapp'
  | 'finance'
  | 'library'
  | 'settings'
  | 'billing'
  | 'admin';

export interface OwnershipMetadata {
  createdBy?: string;
  assignedProfessionalIds?: string[];
  clinicId?: string;
  institutionId?: string;
}

export interface Patient extends OwnershipMetadata {
  id: string;
  ownerId: string;
  patientId?: string;
  name: string;
  birthDate: string;
  guardianName?: string;
  guardianPhone?: string;
  guardianEmail?: string;
  secondaryContact?: string;
  address?: string;
  school?: string;
  schoolStage?: string;
  teacherName?: string;
  shift?: string;
  medicalTeam?: string;
  allergiesCare?: string;
  status: 'active' | 'paused' | 'discharged' | 'pre_cadastro';
  createdBy?: string;
  convertedAt?: string;
  notes?: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface AnamnesisStageData {
  source?: 'familia' | 'documento' | 'observacao_profissional';
  answers: Record<string, string | string[]>;
  notes: string;
}

export interface Anamnesis extends OwnershipMetadata {
  id: string;
  ownerId: string;
  patientId: string;
  version: 'structured-v2' | 'legacy';
  status: 'draft' | 'completed';
  currentStage: number;
  completedStagesCount: number;
  stages: Record<string, AnamnesisStageData>;
  informantType?: string;
  summary?: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface Evaluation extends OwnershipMetadata {
  id: string;
  ownerId: string;
  patientId: string;
  title: string;
  area: string;
  instrument?: string;
  performanceLevel?: string;
  hypotheses?: string;
  status: 'in_progress' | 'completed';
  date: string;
  summary?: string;
  observations?: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface Intervention extends OwnershipMetadata {
  id: string;
  ownerId: string;
  patientId: string;
  title: string;
  domain: string;
  objective: string;
  strategies?: string;
  targetDate?: string;
  weeklyFrequency?: string;
  reviewCriteria?: string;
  progress: number;
  status: 'active' | 'paused' | 'achieved';
  linkedMissionIds: string[];
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface AbaProgram extends OwnershipMetadata {
  id: string;
  ownerId: string;
  patientId: string;
  programName: string;
  domain: string;
  targetBehavior?: string;
  promptLevel: string;
  criterionPercent: number;
  trialsCount: number;
  independentCount: number;
  status: 'active' | 'mastered' | 'maintenance';
  notes?: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface AbaSession extends OwnershipMetadata {
  id: string;
  ownerId: string;
  patientId: string;
  programId: string;
  programName: string;
  date: string;
  durationSec: number;
  frequencyCount: number;
  trialsTotal: number;
  independentCount: number;
  promptedCount: number;
  errorCount: number;
  noResponseCount: number;
  dominantPromptLevel: string;
  abcAntecedent?: string;
  abcBehavior?: string;
  abcConsequence?: string;
  notes?: string;
  createdAt: Timestamp | null;
}

export type PetSpecies = 'fox' | 'turtle' | 'bird' | 'capybara' | 'hedgehog' | 'rabbit';
export type FoodKey = 'apple' | 'banana' | 'strawberry' | 'carrot' | 'melon' | 'seed';

export interface SaluvePetWorldPayload {
  careStats: { feeding: number; hygiene: number; rest: number; fun: number };
  worldVersion: 2;
  needs: {
    hunger: number;
    hygiene: number;
    health: number;
    energy: number;
    fun: number;
    wellbeing: number;
    bladder: number;
  };
  mood:
    | 'happy'
    | 'curious'
    | 'affectionate'
    | 'surprised'
    | 'calm'
    | 'sleepy'
    | 'sad'
    | 'frustrated'
    | 'excited'
    | 'scared'
    | 'hungry'
    | 'dirty'
    | 'sick'
    | 'playful';
  currentRoom:
    | 'living'
    | 'kitchen'
    | 'bathroom'
    | 'bedroom'
    | 'health'
    | 'closet'
    | 'forest'
    | 'gameroom'
    | 'shop';
  coins: number;
  xpBonus: number;
  poopPresent: boolean;
  poopSpot: { x: number; y: number };
  condition: 'cold' | 'sneeze' | 'tired' | 'tummy' | null;
  conditionRecovery: number;
  lightOn: boolean;
  pillowPlaced: boolean;
  blanketOn: boolean;
  isSleeping: boolean;
  soapCoverage: number;
  rinseCoverage: number;
  outfit: {
    hat: string;
    glasses: string;
    neck: string;
    outfit: string;
    shoes: string;
    wallpaper: string;
    roomDecor: string;
  };
  roomTheme: string;
  discoveredForest: string[];
  voiceReplyEnabled: boolean;
  soundVolume: number;
  soundMuted: boolean;
  reducedMotion: boolean;
  ownedShopIds: string[];
  unlockedAchievements: string[];
  coinLedger: { id: string; at: number; delta: number; reason: string }[];
  careCount: number;
  bathCount: number;
  feedCount: number;
  playCount: number;
  shopPurchases: number;
  minigameStats: Record<string, { wins: number; attempts: number; accuracyAvg: number }>;
  adaptiveDifficulty: 'facil' | 'medio' | 'desafiador';
  therapistSettings: {
    reduceSounds: boolean;
    reduceAnimations: boolean;
    lowStimulus: boolean;
    shortInstructions: boolean;
    difficultyMode: 'auto' | 'facil' | 'medio' | 'desafiador';
    manualDifficulty: 'facil' | 'medio' | 'desafiador';
  };
  shortHistory: { id: string; at: number; room: string; text: string }[];
  minigameProgress: {
    starsBest: number;
    starsWins: number;
    memoryWins: number;
    languagesWins: number;
    totalPlayed: number;
  };
  lastTickAt: number;
  lastInteractionAt: number;
  lastMealAt: number;
  mealsSinceToilet: number;
  accessory?: string;
  decoration?: string;
}

export interface SaluvePet extends Partial<SaluvePetWorldPayload> {
  patientId: string;
  ownerId: string;
  name: string;
  species: PetSpecies;
  accessory: string;
  decoration: string;
  stage: number;
  xp: number;
  feedsCount: number;
  missionsCompleted: number;
  inventory: Record<FoodKey, number>;
  careStats?: { feeding: number; hygiene: number; rest: number; fun: number };
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface PetFeedLog {
  id: string;
  ownerId: string;
  patientId: string;
  foodKey: FoodKey;
  foodLabel: string;
  xpGained: number;
  createdAt: Timestamp | null;
}

export interface MissionLog {
  id: string;
  ownerId: string;
  patientId: string;
  missionId: string;
  missionTitle: string;
  domain: string;
  difficulty: 'leve' | 'moderado' | 'desafio';
  attempts: number;
  correctCount: number;
  errorCount: number;
  durationSec: number;
  promptLevel: string;
  rewardFood: FoodKey;
  rewardQty: number;
  status: 'completed' | 'partial';
  createdAt: Timestamp | null;
}

export interface Screening extends OwnershipMetadata {
  id: string;
  ownerId: string;
  patientId: string;
  domain: string;
  instrumentName: string;
  instrumentVersion?: string;
  ageRange?: string;
  referencePopulation?: string;
  purpose?: string;
  technicalReference?: string;
  licensingNotes?: string;
  respondentType: 'professional' | 'guardian' | 'teacher';
  classificationLevel:
    | 'rastreamento'
    | 'avaliacao_psicopedagogica'
    | 'avaliacao_clinica'
    | 'diagnostico';
  appliedDate: string;
  attentionPoints?: string;
  observations?: string;
  structuredPayload?: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface Evolution extends OwnershipMetadata {
  id: string;
  ownerId: string;
  patientId: string;
  type: 'evolution' | 'report';
  title: string;
  date: string;
  content: string;
  status: 'draft' | 'pending_review' | 'finalized';
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface Appointment extends OwnershipMetadata {
  id: string;
  ownerId: string;
  patientId: string;
  patientName: string;
  date: string;
  time: string;
  durationMin: number;
  sessionType: string;
  status: 'pre_cadastrado' | 'scheduled' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled' | 'no_show';
  origin?: 'pre_cadastro' | 'agenda' | 'whatsapp';
  createdBy?: string;
  guardianName?: string;
  notes?: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface FinancialEntry extends OwnershipMetadata {
  id: string;
  ownerId: string;
  patientId?: string;
  patientName?: string;
  type: 'income' | 'expense';
  category: string;
  description: string;
  amount: number;
  date: string;
  status: 'paid' | 'pending' | 'overdue';
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface LibraryItem {
  id: string;
  ownerId: string;
  title: string;
  category: string;
  author?: string;
  referenceUrl?: string;
  notes?: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

/* ============================================================================
 * ETAPA 3 — Catálogo expansível de atividades, atribuições e resultados
 * ============================================================================ */

export type ActivityCategoryId =
  | 'linguagem_alfabetizacao'
  | 'matematica'
  | 'raciocinio_logico'
  | 'atencao_memoria'
  | 'percepcao_visual'
  | 'jogos_palavras'
  | 'socioemocional_funcional';

export type ActivityDifficulty = 'facil' | 'medio' | 'desafiador';

export interface ActivitySensoryProfile {
  lowStimulus: boolean;
  reduceSounds: boolean;
  visualSupport: boolean;
  shortInstructions: boolean;
}

export type ActivityMechanic = 'tap_select'|'drag_drop'|'match_pairs'|'sequence_order'|'pattern_complete'|'word_build'|'memory'|'classify'|'count_build'|'guided_story';
export interface ActivityRound { prompt: string; options: string[]; answer: string; sequence?: string[]; pairs?: Array<{left:string;right:string}>; }
export interface ActivityContent {
  format: 'choice' | 'pair' | 'sequence' | 'build' | 'guided';
  prompt: string;
  items: string[];
  answer?: string;
  rewardCoins?: number;
  rewardFood?: FoodKey;
  mechanic?: ActivityMechanic;
  rounds?: ActivityRound[];
  feedback?: string;
  completionCriteria?: string;
  skillTags?: string[];
}

export interface ActivityItem {
  id: string;
  ownerId: string;
  title: string;
  category: ActivityCategoryId;
  skillArea: string;
  difficulty: ActivityDifficulty;
  ageRange: string;
  theme: string;
  objective: string;
  instructions: string;
  content: ActivityContent;
  sensoryProfile: ActivitySensoryProfile;
  targetConditions: string[];
  active: boolean;
  sourceTemplateId?: string;
  notes?: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export type MissionAssignmentStatus = 'assigned' | 'in_progress' | 'completed' | 'paused';

export interface MissionAssignment extends OwnershipMetadata {
  id: string;
  ownerId: string;
  patientId: string;
  activityId: string;
  activityTitle: string;
  category: ActivityCategoryId;
  skillArea: string;
  difficulty: ActivityDifficulty;
  status: MissionAssignmentStatus;
  dueDate?: string;
  notes?: string;
  targetTrials?: number;
  completedCount?: number;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export type ActivityExecutionMode = 'guided' | 'independent' | 'play';

export interface ActivityResult extends OwnershipMetadata {
  id: string;
  ownerId: string;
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
  stars: number; // 0..3
  status: 'completed' | 'partial';
  metadata?: Record<string, string | number | boolean>;
  createdAt: Timestamp | null;
}

