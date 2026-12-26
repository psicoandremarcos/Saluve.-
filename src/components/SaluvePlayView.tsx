import { useEffect, useRef, useState } from 'react';
import {
  Apple,
  Award,
  BookOpen,
  Brain,
  Carrot,
  Check,
  Cherry,
  CircleDot,
  Citrus,
  Compass,
  Crown,
  Droplets,
  Eye,
  Gift,
  Heart,
  Leaf,
  Lock,
  MapPin,
  Moon,
  Puzzle,
  Ribbon,
  Scan,
  Smile,
  Sparkles,
  Sprout,
  Star,
  Sun,
  Type,
  Unlock,
  Volume2,
  Wind,
} from 'lucide-react';
import {
  computePetStage,
  EDUCATIONAL_CATEGORIES,
  FOOD_CATALOG,
  getStageLabel,
  ISLAND_MISSIONS,
  PET_ACCESSORIES,
  PET_DECORATIONS,
  PET_SPECIES_LIST,
  resolveLegacyPetDisplay,
  type AccessoryIconName,
  type EducationalCategoryIconName,
  type EducationalCategoryId,
  type FoodIconName,
  type IslandMission,
} from '../lib/missionsCatalog';
import {
  createOrUpdatePet,
  logMissionCompletion,
  logPetFeed,
  updatePetState,
} from '../lib/firestoreService';
import { foxAudio } from '../lib/foxAudio';
import { MissionRunner, type MissionResult } from './MissionRunner';
import { ModuleHeader } from './ModuleHeader';
import saluvePlayMeadow from '../assets/images/saluve_play_stage_meadow_1798154497007.jpg';
import saluveIslandMap from '../assets/images/saluve_island_map_1797863941336.jpg';
import saluvePlayLiteracy from '../assets/images/saluve_play_cat_literacy_1798154498688.jpg';
import saluvePlayAttention from '../assets/images/saluve_play_cat_attention_1798154497404.jpg';
import saluvePlayLogic from '../assets/images/saluve_play_cat_logic_1798154499758.jpg';
import {
  AnimatedMascot,
  MASCOT_RIGS,
  SPECIES_ACTIONS,
  SpeciesActionIcon,
  type MascotMood,
  type SpeciesActionDef,
} from './AnimatedMascot';
import { ArticulatedMascot } from './mascots/ArticulatedMascot';
import type { ArticulatedAction, FoxHitZone } from './mascots/rigManifests';
import { FoxCareOverlay, type BathStep } from './play/FoxCareOverlay';
import { FoxPetHome } from './play/FoxPetHome';
import { RabbitPetHome } from './play/RabbitPetHome';
import type {
  FoodKey,
  Intervention,
  MissionLog,
  Patient,
  PetFeedLog,
  PetSpecies,
  SaluvePet,
} from '../types/saluve';

function FoodIcon({ name, className = 'w-6 h-6' }: { name: FoodIconName; className?: string }) {
  switch (name) {
    case 'apple':
      return <Apple className={className} />;
    case 'cherry':
      return <Cherry className={className} />;
    case 'carrot':
      return <Carrot className={className} />;
    case 'citrus':
      return <Citrus className={className} />;
    case 'sprout':
      return <Sprout className={className} />;
    case 'sun':
    default:
      return <Sun className={className} />;
  }
}

function AccessoryIcon({
  name,
  className = 'w-6 h-6',
}: {
  name: AccessoryIconName;
  className?: string;
}) {
  switch (name) {
    case 'leaf':
      return <Leaf className={className} />;
    case 'crown':
      return <Crown className={className} />;
    case 'ribbon':
      return <Ribbon className={className} />;
    case 'star':
      return <Star className={className} />;
    default:
      return null;
  }
}

function CategoryIcon({
  name,
  className = 'w-4 h-4',
}: {
  name: EducationalCategoryIconName;
  className?: string;
}) {
  switch (name) {
    case 'book':
    case 'read':
    case 'spell':
      return <BookOpen className={className} />;
    case 'volume':
      return <Volume2 className={className} />;
    case 'type':
      return <Type className={className} />;
    case 'puzzle':
      return <Puzzle className={className} />;
    case 'brain':
      return <Brain className={className} />;
    case 'eye':
      return <Eye className={className} />;
    case 'scan':
      return <Scan className={className} />;
    case 'logic':
    default:
      return <Sparkles className={className} />;
  }
}

function toLegacyMascotMood(mood: MascotMood | ArticulatedAction): MascotMood {
  if (mood === 'bath' || mood === 'wet' || mood === 'splash' || mood === 'shake' || mood === 'drink') {
    return 'happy';
  }
  if (mood === 'run') return 'walk';
  if (mood === 'sit' || mood === 'lie' || mood === 'stretch' || mood === 'yawn') return 'rest';
  if (mood === 'curious' || mood === 'call' || mood === 'wake') return 'idle';
  if (mood === 'ear_twitch' || mood === 'surprise') return 'ear_play';
  if (mood === 'shy') return 'rest';
  if (mood === 'binky') return 'jump';
  return mood;
}

interface SaluvePlayViewProps {
  ownerUid: string;
  patients: Patient[];
  interventions: Intervention[];
  pets: SaluvePet[];
  missionLogs: MissionLog[];
  petFeeds: PetFeedLog[];
  initialPatientId: string | null;
  isChildLocked?: boolean;
  onToggleChildLock?: () => void;
  onRefresh: () => Promise<void>;
}

const LEARNING_WORLDS: {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  accent: string;
  categoryIds: EducationalCategoryId[];
}[] = [
  {
    id: 'literacy',
    title: 'Vale das Letras & Histórias',
    subtitle: 'Fonologia, sílabas, leitura e palavras',
    image: saluvePlayLiteracy,
    accent: '#FF6F61',
    categoryIds: ['linguagem', 'fonologica', 'letras_sons', 'silabas', 'palavras', 'leitura'],
  },
  {
    id: 'attention',
    title: 'Bosque da Atenção & Memória',
    subtitle: 'Foco visual, memória de trabalho e pares',
    image: saluvePlayAttention,
    accent: '#155B52',
    categoryIds: ['atencao', 'memoria', 'percepcao'],
  },
  {
    id: 'logic',
    title: 'Colina da Lógica & Descobertas',
    subtitle: 'Sequências, números, planejamento e emoções',
    image: saluvePlayLogic,
    accent: '#21B8A8',
    categoryIds: ['logica', 'percepcao'],
  },
];

export function SaluvePlayView({
  ownerUid,
  patients,
  interventions,
  pets,
  missionLogs,
  petFeeds,
  initialPatientId,
  isChildLocked = false,
  onToggleChildLock,
  onRefresh,
}: SaluvePlayViewProps) {
  const [selectedPatientId, setSelectedPatientId] = useState<string>(
    initialPatientId || patients[0]?.id || ''
  );
  const [activeMission, setActiveMission] = useState<IslandMission | null>(null);
  const [activeCategory, setActiveCategory] = useState<'all' | EducationalCategoryId>('all');
  const [petMood, setPetMood] = useState<MascotMood | ArticulatedAction>('idle');
  const [restingMood, setRestingMood] = useState<'idle' | 'happy' | 'rest' | 'sleep'>('idle');
  const [eatingFoodKey, setEatingFoodKey] = useState<FoodKey | null>(null);
  const [tapSpeech, setTapSpeech] = useState<string | null>(null);
  const [tapCounter, setTapCounter] = useState(0);
  const [petMessage, setPetMessage] = useState<string | null>(null);
  const [subTab, setSubTab] = useState<'island' | 'sanctuary' | 'history'>('island');
  const [careMode, setCareMode] = useState<'none' | 'bath' | 'play'>('none');
  const [bathStep, setBathStep] = useState<BathStep>('wet');
  const [calmMode, setCalmMode] = useState(false);
  const moodTimerRef = useRef<number | null>(null);
  const speechTimerRef = useRef<number | null>(null);

  // Onboarding wizard state
  const [draftSpecies, setDraftSpecies] = useState<PetSpecies>('fox');
  const [draftName, setDraftName] = useState('');
  const [draftAccessory, setDraftAccessory] = useState('scarf_leaf');
  const [creatingPet, setCreatingPet] = useState(false);

  const scheduleMoodReturn = (delayMs: number, fallback?: 'idle' | 'happy' | 'rest' | 'sleep') => {
    if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
    moodTimerRef.current = window.setTimeout(() => {
      setEatingFoodKey(null);
      setPetMood(fallback ?? restingMood);
    }, delayMs);
  };

  const triggerMascotTap = (mascotId: PetSpecies) => {
    foxAudio.play('click');
    const rig = MASCOT_RIGS[mascotId];
    const msg = rig.tapMessages[tapCounter % rig.tapMessages.length];
    setTapCounter((n) => n + 1);
    setTapSpeech(msg);
    setEatingFoodKey(null);
    setPetMood(rig.tapAction);
    scheduleMoodReturn(2200);
    if (speechTimerRef.current) window.clearTimeout(speechTimerRef.current);
    speechTimerRef.current = window.setTimeout(() => setTapSpeech(null), 3400);
  };

  const triggerFoxZoneTap = (
    _zone: FoxHitZone,
    suggestedAction: ArticulatedAction,
    message: string
  ) => {
    foxAudio.play('click');
    if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
    if (speechTimerRef.current) window.clearTimeout(speechTimerRef.current);
    setEatingFoodKey(null);
    setCareMode('none');
    setPetMood(suggestedAction);
    setTapSpeech(message);
    scheduleMoodReturn(2400, 'idle');
    speechTimerRef.current = window.setTimeout(() => setTapSpeech(null), 3400);
  };

  const triggerFoxStrokePet = () => {
    foxAudio.play('pet');
    if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
    if (speechTimerRef.current) window.clearTimeout(speechTimerRef.current);
    setEatingFoodKey(null);
    setPetMood('pet');
    setTapSpeech('Que carinho gostoso! Estou amando!');
    scheduleMoodReturn(1800, 'idle');
    speechTimerRef.current = window.setTimeout(() => setTapSpeech(null), 2600);
  };

  const triggerArticulatedAction = (
    action: ArticulatedAction,
    speech: string,
    durationMs = 2800
  ) => {
    foxAudio.play('click');
    if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
    if (speechTimerRef.current) window.clearTimeout(speechTimerRef.current);
    setEatingFoodKey(null);
    setCareMode('none');
    if (action === 'sleep' || action === 'rest' || action === 'sit') {
      setRestingMood(action === 'sit' ? 'idle' : action);
      setPetMood(action);
      setTapSpeech(speech);
      speechTimerRef.current = window.setTimeout(() => setTapSpeech(null), 3600);
      return;
    }
    setRestingMood('idle');
    setPetMood(action);
    setTapSpeech(speech);
    scheduleMoodReturn(durationMs, 'idle');
    speechTimerRef.current = window.setTimeout(() => setTapSpeech(null), durationMs + 700);
  };

  const startFoxBath = (species: PetSpecies = 'fox') => {
    foxAudio.play('water');
    if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
    if (speechTimerRef.current) window.clearTimeout(speechTimerRef.current);
    setEatingFoodKey(null);
    setCareMode('bath');
    setBathStep('wet');
    setPetMood('wet');
    setTapSpeech(
      species === 'rabbit'
        ? 'Hora do banho! Arraste o chuveirinho ou toque para molhar as orelhas e o pelo.'
        : 'Hora do banho! Arraste o chuveirinho ou toque para molhar o pelo.'
    );
  };

  const startFoxPlay = (species: PetSpecies = 'fox') => {
    foxAudio.play('play');
    if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
    if (speechTimerRef.current) window.clearTimeout(speechTimerRef.current);
    setEatingFoodKey(null);
    setCareMode('play');
    setPetMood('play');
    setTapSpeech(
      species === 'rabbit'
        ? 'Oba! Toque na cenourinha fofa para brincarmos juntos!'
        : 'Oba! Toque na bolinha para brincarmos juntos!'
    );
  };

  const triggerSpeciesAction = (def: SpeciesActionDef) => {
    foxAudio.play('click');
    if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
    if (speechTimerRef.current) window.clearTimeout(speechTimerRef.current);
    setEatingFoodKey(null);
    setCareMode('none');
    setRestingMood('idle');
    setPetMood(def.id);
    setTapSpeech(def.speech);
    scheduleMoodReturn(def.durationMs, 'idle');
    speechTimerRef.current = window.setTimeout(() => setTapSpeech(null), def.durationMs + 700);
  };

  useEffect(() => {
    if (initialPatientId) setSelectedPatientId(initialPatientId);
    setCareMode('none');
  }, [initialPatientId]);

  useEffect(() => {
    return () => {
      if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
      if (speechTimerRef.current) window.clearTimeout(speechTimerRef.current);
    };
  }, []);

  const activePatient = patients.find((p) => p.id === selectedPatientId) || null;
  const pet = pets.find((pt) => pt.patientId === selectedPatientId) || null;
  const patientLogs = missionLogs
    .filter((m) => m.patientId === selectedPatientId)
    .sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
  const patientFeeds = petFeeds
    .filter((f) => f.patientId === selectedPatientId)
    .sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));

  const patientGoals = interventions.filter(
    (i) => i.patientId === selectedPatientId && i.status === 'active'
  );
  const recommendedDomains = new Set(patientGoals.map((g) => g.domain.toLowerCase()));

  if (patients.length === 0) {
    return (
      <div className="space-y-6 animate-soft-pop">
        <ModuleHeader
          theme="orange"
          icon={Compass}
          eyebrow="Ilha de descobertas"
          title="Saluve Play"
          description="Cada paciente possui seu próprio companheiro virtual persistente, mochila de alimentos e missões ligadas ao prontuário."
        />
        <div className="saluve-play-tile rounded-3xl p-10 sm:p-12 text-center">
          <div className="w-16 h-16 rounded-2xl bg-[#FFF0EB] border border-[#FFCAB6] text-[#FF6F61] flex items-center justify-center mx-auto mb-3">
            <Compass className="w-8 h-8" />
          </div>
          <h2 className="font-display text-xl font-bold text-[#123F46]">
            Cadastre uma criança para explorar a Ilha Saluve
          </h2>
          <p className="text-sm text-[#385558] mt-1.5 max-w-md mx-auto">
            O bichinho virtual, as recompensas alimentares e o histórico ficam salvos com segurança
            no prontuário individual.
          </p>
        </div>
      </div>
    );
  }

  const handleCreatePet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatientId || !draftName.trim()) return;
    setCreatingPet(true);
    try {
      const selectedDef = PET_SPECIES_LIST.find((s) => s.id === draftSpecies) || PET_SPECIES_LIST[0];
      await createOrUpdatePet(
        ownerUid,
        selectedPatientId,
        selectedDef.id,
        draftName.trim(),
        draftAccessory,
        'meadow'
      );
      await onRefresh();
      foxAudio.play('celebrate');
      setPetMessage(
        `Que alegria! ${draftName.trim()} chegou à Ilha Saluve para explorar com você!`
      );
    } finally {
      setCreatingPet(false);
    }
  };

  const handleMissionComplete = async (result: MissionResult) => {
    if (!activeMission || !pet || !selectedPatientId) return;
    const foodKey = activeMission.rewardFood;
    const nextInventory = {
      ...pet.inventory,
      [foodKey]: (pet.inventory?.[foodKey] || 0) + activeMission.rewardQty,
    };
    const nextXp = (pet.xp || 0) + 25;
    const nextStage = computePetStage(nextXp);

    await logMissionCompletion(ownerUid, {
      patientId: selectedPatientId,
      missionId: activeMission.id,
      missionTitle: activeMission.title,
      domain: activeMission.domain,
      difficulty: result.difficulty,
      attempts: result.attempts,
      correctCount: result.correctCount,
      errorCount: result.errorCount,
      durationSec: result.durationSec,
      promptLevel: result.promptLevel,
      rewardFood: foodKey,
      rewardQty: activeMission.rewardQty,
      status: 'completed',
    });

    await updatePetState(selectedPatientId, {
      inventory: nextInventory,
      xp: nextXp,
      stage: nextStage,
      missionsCompleted: (pet.missionsCompleted || 0) + 1,
    });

    foxAudio.play('celebrate');
    setPetMessage(
      `${pet.name} adorou a aventura! +${activeMission.rewardQty} ${FOOD_CATALOG[foodKey].label} guardado(s) na mochila.`
    );
    setTapSpeech(`Conseguimos! Ganhei ${activeMission.rewardQty} ${FOOD_CATALOG[foodKey].label}!`);
    setPetMood('celebrate');
    scheduleMoodReturn(3600);
    if (speechTimerRef.current) window.clearTimeout(speechTimerRef.current);
    speechTimerRef.current = window.setTimeout(() => setTapSpeech(null), 4200);
    setActiveMission(null);
    await onRefresh();
  };

  const handleFeedPet = async (foodKey: FoodKey) => {
    if (!pet) return;
    const qty = pet.inventory?.[foodKey] || 0;
    if (qty <= 0) return;
    const food = FOOD_CATALOG[foodKey];
    const nextInventory = { ...pet.inventory, [foodKey]: qty - 1 };
    const nextXp = (pet.xp || 0) + food.xpBonus;
    const nextStage = computePetStage(nextXp);

    foxAudio.play('eat');
    setCareMode('none');
    setEatingFoodKey(foodKey);
    setPetMood('eating');
    setTapSpeech(`Nham nham! Adorei ${food.label}!`);
    setPetMessage(`Nham nham! ${pet.name} ficou muito feliz com ${food.label}!`);
    if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
    moodTimerRef.current = window.setTimeout(() => {
      setEatingFoodKey(null);
      setPetMood('celebrate');
      scheduleMoodReturn(1800, 'idle');
      setRestingMood('idle');
    }, 1250);
    if (speechTimerRef.current) window.clearTimeout(speechTimerRef.current);
    speechTimerRef.current = window.setTimeout(() => setTapSpeech(null), 3400);

    // A baixa do alimento é a operação principal: depois que ela confirma,
    // falhas secundárias no histórico ou na atualização visual não devem
    // informar incorretamente que a alimentação não aconteceu.
    await updatePetState(pet.patientId, {
      inventory: nextInventory,
      xp: nextXp,
      stage: nextStage,
      feedsCount: (pet.feedsCount || 0) + 1,
    });

    let historySaved = true;
    try {
      await logPetFeed(ownerUid, pet.patientId, foodKey, food.label, food.xpBonus);
    } catch {
      historySaved = false;
    }

    try {
      await onRefresh();
    } catch {
      // O estado principal já foi gravado; a próxima atualização da tela
      // poderá sincronizar a mochila sem repetir o consumo.
    }

    if (!historySaved) {
      setPetMessage(
        `${pet.name} consumiu ${food.label}, mas não foi possível registrar este lanche no histórico.`
      );
    }
  };

  const handleCustomize = async (accessory: string, decoration: string, nextSpecies?: PetSpecies) => {
    if (!pet) return;
    const legacy = resolveLegacyPetDisplay(pet.species, pet.accessory);
    const targetSpecies = nextSpecies || legacy.species;
    const updates: Partial<Pick<SaluvePet, 'species' | 'accessory' | 'decoration'>> = {
      decoration,
    };
    if (nextSpecies) {
      updates.species = targetSpecies;
    }
    if (!legacy.isLegacyEncoded || accessory !== legacy.accessory || nextSpecies) {
      updates.accessory = accessory;
      if (legacy.isLegacyEncoded) {
        updates.species = targetSpecies;
      }
    }
    if (nextSpecies) {
      if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
      if (speechTimerRef.current) window.clearTimeout(speechTimerRef.current);
      setCareMode('none');
      setEatingFoodKey(null);
      setRestingMood('idle');
      setPetMood('idle');
      setTapSpeech(null);
    }
    await updatePetState(pet.patientId, updates);
    setPetMessage(`Visual e cantinho de ${pet.name} atualizados!`);
    await onRefresh();
  };

  // FIRST-TIME ONBOARDING: Create Persistent Virtual Companion
  if (!pet) {
    const selectedDef = PET_SPECIES_LIST.find((s) => s.id === draftSpecies) || PET_SPECIES_LIST[0];
    return (
      <div className="space-y-6 pb-4 animate-soft-pop">
        <ModuleHeader
          theme="orange"
          icon={Compass}
          eyebrow="Boas-vindas à ilha"
          title="Saluve Play"
          description="Escolha e batize o companheiro virtual que vai acompanhar cada missão e descoberta."
          actions={
            onToggleChildLock && (
              <button
                type="button"
                onClick={onToggleChildLock}
                className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#123F46] text-[#FFD34E] text-xs font-bold hover:bg-[#0C2D33] cursor-pointer shadow-sm"
              >
                {isChildLocked ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                <span>{isChildLocked ? 'Desbloquear consultório' : 'Modo infantil protegido'}</span>
              </button>
            )
          }
        />

        {!isChildLocked && (
          <div className="saluve-play-tile rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-3">
            <span className="text-xs font-bold text-[#FF6F61] shrink-0">Explorador(a):</span>
            <select
              value={selectedPatientId}
              onChange={(e) => {
                setSelectedPatientId(e.target.value);
                setCareMode('none');
              }}
              className="saluve-input flex-1 px-3.5 py-2.5 text-sm"
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="saluve-play-tile rounded-[2rem] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-5 relative overflow-hidden p-7 sm:p-8 flex flex-col items-center justify-center text-center border-b lg:border-b-0 lg:border-r border-[#CFE0DC]">
            <img
              src={saluvePlayMeadow}
              alt="Clareira da Ilha Saluve Play"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-30"
            />
            <div className="relative z-10 flex flex-col items-center">
              {selectedDef.id === 'fox' || selectedDef.id === 'rabbit' ? (
                <ArticulatedMascot
                  mascotId={selectedDef.id}
                  image={selectedDef.image}
                  name={draftName.trim() || selectedDef.label}
                  mood={petMood}
                  accessory={draftAccessory}
                  sizeClass="w-56 h-56 sm:w-64 sm:h-64"
                  calmMode={calmMode}
                  onTap={() => triggerMascotTap(selectedDef.id)}
                  onZoneTap={triggerFoxZoneTap}
                  onStrokePet={triggerFoxStrokePet}
                  careOverlay={
                    careMode !== 'none' ? (
                      <FoxCareOverlay
                        mode={careMode}
                        bathStep={bathStep}
                        toy={selectedDef.id === 'rabbit' ? 'plush_carrot' : 'ball'}
                        cleanLabel={
                          selectedDef.id === 'rabbit'
                            ? 'Fofinho e cheiroso!'
                            : 'Limpinha e cheirosa!'
                        }
                        calmMode={calmMode}
                        onBathStepChange={(step) => {
                          setBathStep(step);
                          if (step === 'soap') {
                            setPetMood('bath');
                            setTapSpeech('Agora ensaboe com espuma bem fofinha!');
                          }
                          if (step === 'rinse') {
                            setPetMood('wet');
                            setTapSpeech('Agora vamos enxaguar toda a espuma!');
                          }
                          if (step === 'dry') {
                            setPetMood('bath');
                            setTapSpeech('Quase pronto! Passe a toalha para secar.');
                          }
                        }}
                        onBathComplete={() => {
                          setPetMood(selectedDef.id === 'rabbit' ? 'binky' : 'celebrate');
                          setTapSpeech(
                            selectedDef.id === 'rabbit'
                              ? 'Fofinho, sequinho e pronto para saltar!'
                              : 'Limpinha, sequinha e pronta para explorar!'
                          );
                          scheduleMoodReturn(2600, 'idle');
                          window.setTimeout(() => setCareMode('none'), 2200);
                        }}
                        onPlayBallHit={() => {
                          setPetMood(selectedDef.id === 'rabbit' ? 'binky' : 'celebrate');
                          setTapSpeech(
                            selectedDef.id === 'rabbit'
                              ? 'Boing! Peguei minha cenourinha!'
                              : 'Peguei! Que salto legal!'
                          );
                          scheduleMoodReturn(900, 'idle');
                        }}
                        onScrubPulse={(step) =>
                          setPetMood(step === 'wet' || step === 'rinse' ? 'wet' : 'bath')
                        }
                      />
                    ) : null
                  }
                />
              ) : (
                <AnimatedMascot
                  mascotId={selectedDef.id}
                  image={selectedDef.image}
                  name={draftName.trim() || selectedDef.label}
                  mood={toLegacyMascotMood(petMood)}
                  accessory={draftAccessory}
                  sizeClass="w-56 h-56"
                  onTap={() => triggerMascotTap(selectedDef.id)}
                />
              )}
              {tapSpeech && (
                <div className="mt-4 px-3.5 py-1.5 rounded-2xl bg-white/95 border border-[#C4D6D4] shadow-sm text-xs font-semibold text-[#123F46] max-w-xs animate-soft-pop">
                  {tapSpeech}
                </div>
              )}
              <h2 className="font-display text-2xl font-bold text-[#123F46] mt-4">
                {draftName.trim() || selectedDef.label}
              </h2>
              <p className="text-xs text-[#385558] mt-1 max-w-xs leading-relaxed">
                {selectedDef.description}
              </p>
              {selectedDef.id === 'fox' || selectedDef.id === 'rabbit' ? (
                <div className="mt-4 w-full max-w-xs space-y-2">
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    {(selectedDef.id === 'rabbit'
                      ? ([
                          { id: 'walk', label: 'Saltitar', speech: 'Saltitando devagarinho pelo jardim!' },
                          { id: 'run', label: 'Correr', speech: 'Corrida saltitante bem rápida!' },
                          { id: 'jump', label: 'Saltar', speech: 'Boing! Que salto grandão!' },
                          { id: 'binky', label: 'Binky', speech: 'Salto girando de pura alegria!' },
                          { id: 'ear_twitch', label: 'Orelhas', speech: 'Mexendo uma orelha de cada vez!' },
                          { id: 'sniff', label: 'Farejar', speech: 'Snif snif! Cheirinho de cenoura!' },
                          { id: 'surprise', label: 'Surpresa', speech: 'Opa! As duas orelhas bem em pé!' },
                          { id: 'shy', label: 'Tímido', speech: 'Huum… baixei as orelhas devagarinho.' },
                          { id: 'sit', label: 'Sentar', speech: 'Sentadinho observando tudo.' },
                          { id: 'sleep', label: 'Sono', speech: 'Sonequinha quentinha e calma…' },
                        ] as const)
                      : ([
                          { id: 'walk', label: 'Caminhar', speech: 'Caminhando com passos leves!' },
                          { id: 'run', label: 'Correr', speech: 'Correndo pela trilha da ilha!' },
                          { id: 'jump', label: 'Saltar', speech: 'Olha que salto grandão!' },
                          { id: 'sniff', label: 'Farejar', speech: 'Farejando pistas novas!' },
                          { id: 'tail_wag', label: 'Cauda', speech: 'Abanando a cauda bem fofa!' },
                          { id: 'sit', label: 'Sentar', speech: 'Sentadinha prestando atenção.' },
                          { id: 'sleep', label: 'Sono', speech: 'Cochilo gostoso e calmo…' },
                        ] as const)
                    ).map((act) => (
                      <button
                        key={act.id}
                        type="button"
                        onClick={() => triggerArticulatedAction(act.id, act.speech)}
                        className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition-all cursor-pointer ${
                          petMood === act.id && careMode === 'none'
                            ? 'bg-[#FF6F61] text-white border-[#FF6F61] shadow-sm'
                            : 'bg-white/95 text-[#123F46] border-[#CFE0DC] hover:border-[#FF6F61]/45'
                        }`}
                      >
                        {act.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    <button
                      type="button"
                      onClick={
                        careMode === 'bath'
                          ? () => setCareMode('none')
                          : () => startFoxBath(selectedDef.id)
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer ${
                        careMode === 'bath'
                          ? 'bg-[#21B8A8] text-white border-[#21B8A8]'
                          : 'bg-[#E4F8F5] text-[#21B8A8] border-[#9AE3D7]'
                      }`}
                    >
                      <Droplets className="w-3.5 h-3.5" />
                      Banho
                    </button>
                    <button
                      type="button"
                      onClick={
                        careMode === 'play'
                          ? () => setCareMode('none')
                          : () => startFoxPlay(selectedDef.id)
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer ${
                        careMode === 'play'
                          ? 'bg-[#155B52] text-white border-[#155B52]'
                          : 'bg-[#E4F8F5] text-[#155B52] border-[#88DDD2]'
                      }`}
                    >
                      <CircleDot className="w-3.5 h-3.5" />
                      Brincar
                    </button>
                    <button
                      type="button"
                      onClick={() => setCalmMode((c) => !c)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer ${
                        calmMode
                          ? 'bg-[#123F46] text-white border-[#123F46]'
                          : 'bg-white text-[#385558] border-[#CFE0DC]'
                      }`}
                    >
                      <Wind className="w-3.5 h-3.5" />
                      {calmMode ? 'Calmo ativo' : 'Modo calmo'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5 max-w-xs">
                  {SPECIES_ACTIONS[selectedDef.id].map((act) => {
                    const active = petMood === act.id;
                    return (
                      <button
                        key={act.id}
                        type="button"
                        onClick={() => triggerSpeciesAction(act)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition-all cursor-pointer ${
                          active
                            ? 'bg-[#FF6F61] text-white border-[#FF6F61] shadow-sm'
                            : 'bg-white/95 text-[#123F46] border-[#CFE0DC] hover:border-[#FF6F61]/45'
                        }`}
                      >
                        <SpeciesActionIcon name={act.iconName} className="w-3.5 h-3.5" />
                        <span>{act.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
              <p className="text-[11px] font-semibold text-[#155B52] mt-3 inline-flex items-center gap-1.5">
                <Heart className="w-3.5 h-3.5" />
                {selectedDef.id === 'fox'
                  ? 'Toque nas orelhas, cauda ou arraste o dedo para carinho!'
                  : selectedDef.id === 'rabbit'
                    ? 'Toque nas orelhas, focinho, patinha ou cauda — ou arraste para carinho!'
                    : 'Toque no companheiro para vê-lo reagir!'}
              </p>
            </div>
          </div>

          <form onSubmit={handleCreatePet} className="lg:col-span-7 p-7 sm:p-10 space-y-6 bg-white">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#FF6F61]">
                Primeiro encontro
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#123F46] mt-1">
                Crie o companheiro da ilha
              </h1>
              <p className="text-sm text-[#385558] mt-2">
                Ele vai acompanhar {activePatient?.name} nas missões da ilha e adorar ganhar frutas
                e sementes a cada conquista.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {PET_SPECIES_LIST.map((sp) => {
                const isSelected = draftSpecies === sp.id;
                return (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => {
                      if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
                      if (speechTimerRef.current) window.clearTimeout(speechTimerRef.current);
                      setEatingFoodKey(null);
                      setRestingMood('idle');
                      setPetMood('idle');
                      setCareMode('none');
                      setTapSpeech(null);
                      setDraftSpecies(sp.id);
                    }}
                    className={`p-3 rounded-2xl border-2 text-center transition-all cursor-pointer flex flex-col items-center ${
                      isSelected
                        ? 'border-[#FF6F61] bg-[#FFF0EB] shadow-sm'
                        : 'border-[#CFE0DC] bg-white hover:border-[#FF6F61]/40'
                    }`}
                  >
                    <div className="w-16 h-16 mx-auto flex items-center justify-center overflow-hidden rounded-xl">
                      <AnimatedMascot
                        mascotId={sp.id}
                        image={sp.image}
                        name={sp.label}
                        mood="idle"
                        accessory={isSelected ? draftAccessory : 'none'}
                        sizeClass="w-16 h-16"
                        interactive={false}
                        showShadow={false}
                        showAccents={false}
                        allowAutonomous={false}
                      />
                    </div>
                    <p className="font-display font-bold text-xs text-[#123F46] mt-2 leading-tight">
                      {sp.label}
                    </p>
                  </button>
                );
              })}
            </div>

            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-[#123F46]">Nome do companheiro *</span>
              <input
                required
                maxLength={40}
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder="Ex.: Bento, Pipoca, Luma, Sol…"
                className="saluve-input w-full px-4 py-3 text-sm"
              />
            </label>

            <div className="space-y-2">
              <span className="text-xs font-bold text-[#123F46]">Acessório inicial</span>
              <div className="flex flex-wrap gap-2">
                {PET_ACCESSORIES.slice(0, 4).map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => setDraftAccessory(acc.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                      draftAccessory === acc.id
                        ? 'bg-[#155B52] border-[#155B52] text-white'
                        : 'border-[#CFE0DC] text-[#123F46] bg-[#EEF4F2]'
                    }`}
                  >
                    <AccessoryIcon name={acc.iconName} className="w-3.5 h-3.5" />
                    <span>{acc.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={creatingPet || !draftName.trim()}
              className="saluve-play-btn min-h-[48px] w-full py-3.5 rounded-2xl bg-[#FF9848] hover:bg-[#E25446] text-white font-bold text-sm disabled:opacity-50 cursor-pointer"
            >
              {creatingPet ? 'Preparando a ilha…' : 'Confirmar companheiro e entrar na ilha'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ACTIVE PLAYABLE MISSION
  if (activeMission) {
    const missionPet = resolveLegacyPetDisplay(pet.species, pet.accessory);
    return (
      <MissionRunner
        mission={activeMission}
        petName={pet.name}
        species={missionPet.species}
        accessory={missionPet.accessory}
        calmMode={calmMode}
        onCancel={() => setActiveMission(null)}
        onFinish={handleMissionComplete}
      />
    );
  }

  const resolvedPet = resolveLegacyPetDisplay(pet.species, pet.accessory);
  const currentSpeciesId = resolvedPet.species;
  const cleanAccessoryId = resolvedPet.accessory;
  const petDef = PET_SPECIES_LIST.find((s) => s.id === currentSpeciesId) || PET_SPECIES_LIST[0];
  const accDef = PET_ACCESSORIES.find((a) => a.id === cleanAccessoryId) || PET_ACCESSORIES[0];
  const decDef = PET_DECORATIONS.find((d) => d.id === pet.decoration) || PET_DECORATIONS[0];
  const totalFoods = Object.values(pet.inventory || {}).reduce(
    (acc, n) => acc + (Number(n) || 0),
    0
  );

  const visibleMissions =
    activeCategory === 'all'
      ? ISLAND_MISSIONS
      : ISLAND_MISSIONS.filter((m) => m.categories?.includes(activeCategory));

  return (
    <div className="space-y-6 animate-soft-pop">
      {/* Compact Joyful Companion Studio Bar */}
      <div className="relative overflow-hidden rounded-[1.75rem] bg-gradient-to-r from-[#FF6F61] via-[#FF9848] to-[#FFD34E] p-4 sm:p-5 text-white shadow-[0_6px_0_rgba(18,63,70,0.12),0_18px_36px_-18px_rgba(255,111,97,0.45)]">
        <div
          className="pointer-events-none absolute inset-0 saluve-dots opacity-30"
          aria-hidden="true"
        />
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-14 h-14 rounded-2xl bg-white p-0.5 shrink-0 shadow-sm flex items-center justify-center overflow-hidden">
              <AnimatedMascot
                mascotId={petDef.id}
                image={petDef.image}
                name={pet.name}
                mood={petMood === 'celebrate' ? 'celebrate' : 'idle'}
                accessory={cleanAccessoryId}
                sizeClass="w-12 h-12"
                interactive={false}
                showShadow={false}
                showAccents={false}
                allowAutonomous={false}
              />
            </div>
            <div className="min-w-0">
              <h1 className="font-display font-bold text-lg sm:text-xl leading-tight truncate">
                {pet.name} · {getStageLabel(pet.stage)}
              </h1>
              <p className="text-xs text-white/90 tabular-nums mt-0.5">
                {pet.missionsCompleted} missões · {totalFoods} alimento(s) na mochila · Estágio{' '}
                {pet.stage}/5
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!isChildLocked && (
              <select
                value={selectedPatientId}
                onChange={(e) => {
                  setSelectedPatientId(e.target.value);
                  setCareMode('none');
                }}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white text-[#123F46] text-xs font-semibold border border-white/60 focus:outline-none"
              >
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            )}

            <div className="inline-flex p-1 bg-black/15 rounded-2xl backdrop-blur-sm">
              {[
                { id: 'island' as const, label: 'Ilha & Missões' },
                {
                  id: 'sanctuary' as const,
                  label:
                    petDef.id === 'fox'
                      ? 'Casa da Raposa'
                      : petDef.id === 'rabbit'
                        ? 'Casa do Coelho'
                        : 'Cuidar e alimentar',
                },
                ...(!isChildLocked ? [{ id: 'history' as const, label: 'Histórico clínico' }] : []),
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSubTab(t.id)}
                  className={`min-h-[36px] px-3.5 py-1.5 text-xs font-bold rounded-xl whitespace-nowrap transition-all cursor-pointer ${
                    subTab === t.id
                      ? 'bg-white text-[#FF6F61] shadow-sm'
                      : 'text-white/90 hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {onToggleChildLock && (
              <button
                type="button"
                onClick={onToggleChildLock}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/18 hover:bg-white/25 border border-white/30 text-white text-xs font-bold whitespace-nowrap cursor-pointer"
                title={isChildLocked ? 'Desbloquear consultório' : 'Bloquear navegação clínica para a criança'}
              >
                {isChildLocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                <span>{isChildLocked ? 'Sair modo infantil' : 'Modo infantil'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {petMessage && (
        <div className="px-5 py-3.5 rounded-2xl bg-[#E4F8F5] border border-[#88DDD2] text-sm font-semibold text-[#155B52] flex items-center justify-between gap-3">
          <span>{petMessage}</span>
          <button
            type="button"
            onClick={() => setPetMessage(null)}
            className="text-xs font-semibold text-[#385558] hover:text-[#123F46] cursor-pointer"
          >
            Fechar
          </button>
        </div>
      )}

      {/* ISLAND TAB: Living Meadow Stage + 3 Worlds + 10 Category Filter + Map + Mission Grid */}
      {subTab === 'island' && (
        <div className="space-y-6">
          {/* Living Meadow Companion Stage + Quick Care Deck */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 saluve-play-tile rounded-[2rem] relative overflow-hidden p-6 flex flex-col items-center justify-between text-center min-h-[300px]">
              <img
                src={saluvePlayMeadow}
                alt="Cenário vivo do mascote na Ilha Saluve"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover opacity-85"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-[#123F46]/80 via-[#123F46]/15 to-white/25"
                aria-hidden="true"
              />
              <div className="relative z-10 w-full flex items-center justify-between text-xs font-bold text-[#123F46]">
                <span className="px-3 py-1 rounded-xl bg-white/90 shadow-sm">
                  {petDef.label}
                </span>
                <span className="px-3 py-1 rounded-xl bg-white/90 shadow-sm tabular-nums">
                  {pet.xp || 0} XP
                </span>
              </div>

              <div className="relative z-10 my-3">
                <AnimatedMascot
                  mascotId={petDef.id}
                  image={petDef.image}
                  name={pet.name}
                  mood={toLegacyMascotMood(petMood)}
                  accessory={cleanAccessoryId}
                  sizeClass="w-40 h-40 sm:w-44 sm:h-44"
                  onTap={() => triggerMascotTap(petDef.id)}
                />
              </div>

              <div className="relative z-10 w-full flex flex-col items-center gap-2.5">
                {tapSpeech && (
                  <div className="px-3.5 py-1.5 rounded-2xl bg-white/95 shadow-md text-xs font-bold text-[#123F46] max-w-xs animate-soft-pop">
                    {tapSpeech}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setSubTab('sanctuary')}
                  className="saluve-play-btn min-h-[42px] px-5 py-2 rounded-xl bg-white text-[#FF6F61] text-xs font-bold hover:bg-[#FFF0EB] cursor-pointer"
                >
                  {petDef.id === 'fox'
                    ? 'Visitar Casa da Raposa'
                    : petDef.id === 'rabbit'
                      ? 'Visitar Casa do Coelho'
                      : `Cuidar de ${pet.name}`}
                </button>
              </div>
            </div>

            {/* Three Illustrated Learning Worlds */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
              {LEARNING_WORLDS.map((world) => {
                const isActiveWorld =
                  activeCategory !== 'all' && world.categoryIds.includes(activeCategory);
                return (
                  <button
                    key={world.id}
                    type="button"
                    onClick={() => {
                      foxAudio.play('click');
                      setActiveCategory(world.categoryIds[0]);
                    }}
                    className={`saluve-play-tile rounded-[1.75rem] overflow-hidden flex flex-col text-left cursor-pointer ${
                      isActiveWorld ? 'ring-2 ring-[#FF9848]' : ''
                    }`}
                  >
                    <div className="relative h-36 sm:h-40 w-full overflow-hidden bg-[#E4F8F5]">
                      <img
                        src={world.image}
                        alt={world.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                      />
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between gap-2 bg-white">
                      <div>
                        <h3 className="font-display font-bold text-sm text-[#123F46] leading-snug">
                          {world.title}
                        </h3>
                        <p className="text-[11px] text-[#385558] mt-1 leading-relaxed">
                          {world.subtitle}
                        </p>
                      </div>
                      <span
                        className="text-[11px] font-bold inline-flex items-center gap-1"
                        style={{ color: world.accent }}
                      >
                        Explorar mundo
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 10 Educational Categories Filter Rail */}
          <div className="saluve-play-tile rounded-2xl p-3.5 sm:p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#385558]">
                Trilhas por habilidade ({visibleMissions.length} missões)
              </p>
              {activeCategory !== 'all' && (
                <button
                  type="button"
                  onClick={() => setActiveCategory('all')}
                  className="text-xs font-bold text-[#21B8A8] hover:underline cursor-pointer"
                >
                  Mostrar todas
                </button>
              )}
            </div>
            <div className="flex items-center gap-2 overflow-x-auto saluve-scroll-x pb-1">
              <button
                type="button"
                onClick={() => setActiveCategory('all')}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl border text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  activeCategory === 'all'
                    ? 'bg-[#123F46] text-white border-[#123F46]'
                    : 'bg-[#EEF4F2] text-[#385558] border-[#CFE0DC] hover:border-[#769092]'
                }`}
              >
                Todas as trilhas
              </button>
              {EDUCATIONAL_CATEGORIES.map((cat) => {
                const selected = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategory(cat.id)}
                    className={`min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                      selected
                        ? 'text-white border-transparent shadow-sm'
                        : 'bg-[#EEF4F2] text-[#123F46] border-[#CFE0DC] hover:border-[#769092]'
                    }`}
                    style={selected ? { backgroundColor: cat.color } : undefined}
                  >
                    <CategoryIcon name={cat.iconName} className="w-3.5 h-3.5" />
                    <span>{cat.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Explorable Island Map */}
          <div className="relative rounded-[2rem] overflow-hidden border-2 border-white shadow-[0_8px_0_rgba(33,184,168,0.12),0_20px_40px_-20px_rgba(33,184,168,0.35)] bg-[#2D8BC9]">
            <img
              src={saluveIslandMap}
              alt="Mapa explorável da Ilha Saluve"
              referrerPolicy="no-referrer"
              className="w-full h-[360px] sm:h-[460px] object-cover select-none"
            />
            {visibleMissions.map((m) => {
              const doneCount = patientLogs.filter((l) => l.missionId === m.id).length;
              const isSuggested = recommendedDomains.has(m.domain.toLowerCase());
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setActiveMission(m)}
                  style={{ left: `${m.mapX}%`, top: `${m.mapY}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 group flex flex-col items-center focus:outline-none cursor-pointer"
                >
                  <span
                    className="w-11 h-11 rounded-2xl text-white shadow-lg flex items-center justify-center border-2 border-white transition-transform group-hover:scale-110"
                    style={{ backgroundColor: m.accentColor }}
                  >
                    {doneCount > 0 ? <Check className="w-5 h-5" /> : <MapPin className="w-5 h-5" />}
                  </span>
                  <span className="mt-1 px-2.5 py-0.5 rounded-lg bg-[#123F46]/88 text-white text-[11px] font-semibold whitespace-nowrap shadow inline-flex items-center gap-1">
                    {m.title}
                    {isSuggested && <Star className="w-3 h-3 text-[#FFD34E] fill-[#FFD34E]" />}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Filtered Missions Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleMissions.map((m) => {
              const doneCount = patientLogs.filter((l) => l.missionId === m.id).length;
              const food = FOOD_CATALOG[m.rewardFood];
              const isSuggested = recommendedDomains.has(m.domain.toLowerCase());
              return (
                <div
                  key={m.id}
                  className="saluve-play-tile rounded-3xl p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold" style={{ color: m.accentColor }}>
                        {m.domain}
                      </span>
                      <span className="text-[#385558] tabular-nums">
                        {doneCount > 0
                          ? `${doneCount}x feita`
                          : isSuggested
                            ? 'Sugerida pelo plano'
                            : m.zoneLabel}
                      </span>
                    </div>
                    <h3 className="font-display font-bold text-base text-[#123F46] mt-1">
                      {m.title}
                    </h3>
                    <p className="text-xs text-[#385558] mt-1 leading-relaxed">{m.objective}</p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-[#E3ECE9] gap-2">
                    <span className="inline-flex items-center gap-2 text-xs font-medium text-[#385558] min-w-0">
                      <span
                        className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                        style={{ backgroundColor: food.bg, color: food.color }}
                      >
                        <FoodIcon name={food.iconName} className="w-4 h-4" />
                      </span>
                      <span className="truncate">
                        +{m.rewardQty} {food.label}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveMission(m)}
                      className="saluve-play-btn min-h-[40px] px-4 py-2 rounded-xl text-white text-xs font-bold shrink-0 cursor-pointer"
                      style={{ backgroundColor: m.accentColor }}
                    >
                      Explorar
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SANCTUARY: Casa completa da Raposa e do Coelho (6 ambientes) ou cuidado clássico dos demais 4 mascotes */}
      {subTab === 'sanctuary' && petDef.id === 'fox' && (
        <FoxPetHome
          ownerUid={ownerUid}
          pet={pet}
          currentAccessory={cleanAccessoryId}
          onFeedPet={handleFeedPet}
          onCustomize={handleCustomize}
          onGoToIsland={() => setSubTab('island')}
          onStartMission={(mission) => setActiveMission(mission)}
          onCalmModeChange={setCalmMode}
        />
      )}

      {subTab === 'sanctuary' && petDef.id === 'rabbit' && (
        <RabbitPetHome
          ownerUid={ownerUid}
          pet={pet}
          currentAccessory={cleanAccessoryId}
          onFeedPet={handleFeedPet}
          onCustomize={handleCustomize}
          onGoToIsland={() => setSubTab('island')}
          onStartMission={(mission) => setActiveMission(mission)}
          onCalmModeChange={setCalmMode}
        />
      )}

      {subTab === 'sanctuary' && petDef.id !== 'fox' && petDef.id !== 'rabbit' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div
            className={`lg:col-span-5 saluve-play-tile bg-gradient-to-br ${decDef.bgClass} rounded-[2rem] p-8 flex flex-col items-center text-center justify-center relative overflow-hidden`}
          >
            <span className="text-xs font-bold text-[#385558] mb-3">{decDef.label}</span>
            <div className="relative">
              <AnimatedMascot
                mascotId={petDef.id}
                image={petDef.image}
                name={pet.name}
                mood={toLegacyMascotMood(petMood)}
                accessory={cleanAccessoryId}
                sizeClass="w-56 h-56 sm:w-64 sm:h-64"
                onTap={() => triggerMascotTap(petDef.id)}
                incomingFood={
                  eatingFoodKey ? (
                    <span
                      className="w-11 h-11 rounded-2xl shadow-lg border-2 border-white flex items-center justify-center"
                      style={{
                        backgroundColor: FOOD_CATALOG[eatingFoodKey].bg,
                        color: FOOD_CATALOG[eatingFoodKey].color,
                      }}
                    >
                      <FoodIcon name={FOOD_CATALOG[eatingFoodKey].iconName} className="w-6 h-6" />
                    </span>
                  ) : null
                }
              />
            </div>
            {tapSpeech && (
              <div className="mt-5 px-4 py-1.5 rounded-2xl bg-white/95 border border-[#CFE0DC] shadow-sm text-xs font-semibold text-[#123F46] max-w-xs animate-soft-pop">
                {tapSpeech}
              </div>
            )}
            <h2 className="font-display text-2xl font-bold text-[#123F46] mt-3">{pet.name}</h2>
            <p className="text-xs text-[#385558] mt-1">
              {getStageLabel(pet.stage)} · {pet.feedsCount} lanches recebidos
              {accDef.id !== 'none' ? ` · ${accDef.label}` : ''}
            </p>
            <div className="w-full max-w-xs h-3 rounded-full bg-white/85 overflow-hidden mt-4 border border-[#CFE0DC]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#FF6F61] to-[#FFD34E] transition-all"
                style={{
                  width: `${Math.min(100, (pet.xp || 0) % 100 || (pet.xp >= 260 ? 100 : 12))}%`,
                }}
              />
            </div>

            <div className="mt-5 w-full max-w-sm space-y-2.5">
              <p className="text-[11px] font-bold text-[#385558]">Ações de {petDef.label}</p>
              <div className="grid grid-cols-2 gap-2">
                {SPECIES_ACTIONS[petDef.id].map((act) => {
                  const active = petMood === act.id;
                  return (
                    <button
                      key={act.id}
                      type="button"
                      onClick={() => triggerSpeciesAction(act)}
                      className={`saluve-play-btn inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                        active
                          ? 'bg-[#FF6F61] text-white border-[#FF6F61] shadow-sm'
                          : 'bg-white/95 text-[#123F46] border-[#CFE0DC] hover:border-[#FF6F61]/45'
                      }`}
                    >
                      <SpeciesActionIcon name={act.iconName} className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{act.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
              {(
                [
                  { id: 'idle', label: 'Brincando', Icon: Sun },
                  { id: 'happy', label: 'Alegre', Icon: Smile },
                  { id: 'rest', label: 'Descanso', Icon: Wind },
                  { id: 'sleep', label: 'Sono', Icon: Moon },
                ] as const
              ).map(({ id, label, Icon }) => {
                const active = petMood === id || (petMood === 'celebrate' && id === 'happy');
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
                      setEatingFoodKey(null);
                      setCareMode('none');
                      setRestingMood(id);
                      setPetMood(id);
                      if (id === 'sleep') {
                        setTapSpeech(`${pet.name} tirou um cochilo tranquilo…`);
                      } else if (id === 'rest') {
                        setTapSpeech(`${pet.name} está descansando sereno na brisa da ilha.`);
                      } else if (id === 'happy') {
                        setTapSpeech(`${pet.name} está radiante de alegria!`);
                      } else {
                        setTapSpeech(null);
                      }
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition-all cursor-pointer ${
                      active
                        ? 'bg-[#123F46] text-white border-[#123F46] shadow-sm'
                        : 'bg-white/90 text-[#385558] border-[#CFE0DC] hover:border-[#21B8A8]/40'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            <p className="text-[11px] font-medium text-[#155B52] mt-4 inline-flex items-center gap-1.5">
              <Heart className="w-3.5 h-3.5" />
              {`Toque em ${pet.name} para carinho. Sem penalidades por dias sem jogar.`}
            </p>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <div className="saluve-play-tile rounded-3xl p-6 sm:p-7">
              <h3 className="font-display text-xl font-bold text-[#123F46] flex items-center gap-2">
                <Gift className="w-5 h-5 text-[#FF6F61]" />
                Mochila de alimentos
              </h3>
              <p className="text-xs text-[#385558] mt-1 mb-5">
                Toque em um alimento conquistado nas missões para alimentar {pet.name}.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                {(Object.keys(FOOD_CATALOG) as FoodKey[]).map((key) => {
                  const food = FOOD_CATALOG[key];
                  const qty = pet.inventory?.[key] || 0;
                  return (
                    <button
                      key={key}
                      type="button"
                      disabled={qty <= 0}
                      onClick={() => handleFeedPet(key)}
                      className="saluve-play-btn p-4 rounded-2xl border-2 text-left transition-all disabled:opacity-45 disabled:shadow-none cursor-pointer"
                      style={{
                        backgroundColor: qty > 0 ? food.bg : '#EEF4F2',
                        borderColor: qty > 0 ? `${food.color}40` : '#CFE0DC',
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className="w-11 h-11 rounded-2xl bg-white flex items-center justify-center shadow-sm"
                          style={{ color: food.color }}
                        >
                          <FoodIcon name={food.iconName} className="w-6 h-6" />
                        </span>
                        <span className="font-display font-bold text-2xl tabular-nums text-[#123F46]">
                          {qty}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-[#123F46] mt-3">{food.label}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="saluve-play-tile rounded-3xl p-6 sm:p-7 space-y-5">
              <h3 className="font-display text-xl font-bold text-[#123F46] flex items-center gap-2">
                <Award className="w-5 h-5 text-[#BA8808]" />
                Personalizar {pet.name}
              </h3>
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#385558]">Companheiro da ilha</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {PET_SPECIES_LIST.map((sp) => {
                    const isSelected = currentSpeciesId === sp.id;
                    return (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={() => handleCustomize(cleanAccessoryId, pet.decoration, sp.id)}
                        className={`p-2.5 rounded-2xl border-2 text-center transition-all cursor-pointer flex flex-col items-center ${
                          isSelected
                            ? 'border-[#FF6F61] bg-[#FFF0EB] shadow-sm'
                            : 'border-[#CFE0DC] bg-[#EEF4F2] hover:border-[#FF6F61]/40'
                        }`}
                      >
                        <div className="w-14 h-14 mx-auto flex items-center justify-center overflow-hidden rounded-xl">
                          <AnimatedMascot
                            mascotId={sp.id}
                            image={sp.image}
                            name={sp.label}
                            mood="idle"
                            accessory={isSelected ? cleanAccessoryId : 'none'}
                            sizeClass="w-14 h-14"
                            interactive={false}
                            showShadow={false}
                            showAccents={false}
                            allowAutonomous={false}
                          />
                        </div>
                        <p className="font-display text-[11px] font-bold text-[#123F46] mt-1.5 leading-tight">
                          {sp.label}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#385558]">Acessório</p>
                <div className="flex flex-wrap gap-2">
                  {PET_ACCESSORIES.map((acc) => (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => handleCustomize(acc.id, pet.decoration)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                        cleanAccessoryId === acc.id
                          ? 'bg-[#21B8A8] border-[#21B8A8] text-white'
                          : 'border-[#CFE0DC] text-[#123F46] bg-[#EEF4F2]'
                      }`}
                    >
                      <AccessoryIcon name={acc.iconName} className="w-3.5 h-3.5" />
                      <span>{acc.label}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#385558]">Cenário favorito</p>
                <div className="flex flex-wrap gap-2">
                  {PET_DECORATIONS.map((dec) => (
                    <button
                      key={dec.id}
                      type="button"
                      onClick={() => handleCustomize(cleanAccessoryId, dec.id)}
                      className={`px-3.5 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                        pet.decoration === dec.id
                          ? 'bg-[#155B52] border-[#155B52] text-white'
                          : 'border-[#CFE0DC] text-[#123F46] bg-[#EEF4F2]'
                      }`}
                    >
                      {dec.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* HISTORY FOR PROFESSIONAL */}
      {subTab === 'history' && !isChildLocked && (
        <div className="space-y-6">
          <div className="bg-white border border-[#CFE0DC] rounded-2xl p-6 sm:p-8 space-y-4 shadow-xs">
            <div>
              <h3 className="font-display text-lg font-bold text-[#123F46]">
                Registros das missões — {activePatient?.name}
              </h3>
              <p className="text-xs text-[#385558] mt-1">
                Os dados apoiam o acompanhamento das intervenções e não representam diagnóstico ou
                avaliação clínica isolada.
              </p>
            </div>
            {patientLogs.length === 0 ? (
              <p className="text-sm text-[#385558] py-8 text-center">
                Nenhuma missão registrada ainda para este paciente.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[680px]">
                  <thead>
                    <tr className="border-b border-[#CFE0DC] text-xs font-bold text-[#385558]">
                      <th className="py-3 pr-4">Missão</th>
                      <th className="py-3 px-3">Habilidade</th>
                      <th className="py-3 px-3">Nível</th>
                      <th className="py-3 px-3">Ajuda</th>
                      <th className="py-3 px-3 text-right">Tentativas</th>
                      <th className="py-3 px-3 text-right">Acertos</th>
                      <th className="py-3 pl-3 text-right">Tempo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E3ECE9] text-sm tabular-nums">
                    {patientLogs.map((l) => (
                      <tr key={l.id} className="hover:bg-[#EEF4F2]">
                        <td className="py-3 pr-4 font-semibold text-[#123F46]">{l.missionTitle}</td>
                        <td className="py-3 px-3 text-xs text-[#385558]">{l.domain}</td>
                        <td className="py-3 px-3 text-xs capitalize text-[#385558]">
                          {l.difficulty}
                        </td>
                        <td className="py-3 px-3 text-xs text-[#385558]">{l.promptLevel}</td>
                        <td className="py-3 px-3 text-right">{l.attempts}</td>
                        <td className="py-3 px-3 text-right text-[#155B52] font-bold">
                          {l.correctCount}
                        </td>
                        <td className="py-3 pl-3 text-right text-[#385558] font-mono">
                          {l.durationSec}s
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="bg-white border border-[#CFE0DC] rounded-2xl p-6 sm:p-8 space-y-4 shadow-xs">
            <h3 className="font-display text-lg font-bold text-[#123F46]">
              Histórico de cuidados e alimentação ({patientFeeds.length})
            </h3>
            {patientFeeds.length === 0 ? (
              <p className="text-sm text-[#385558] py-4 text-center">
                Os lanches oferecidos a {pet.name} aparecerão aqui automaticamente.
              </p>
            ) : (
              <div className="divide-y divide-[#E3ECE9] text-sm">
                {patientFeeds.slice(0, 15).map((f) => {
                  const food = FOOD_CATALOG[f.foodKey];
                  return (
                    <div key={f.id} className="py-2.5 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2.5 text-[#123F46] font-medium">
                        <span
                          className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: food?.bg || '#E4F8F5',
                            color: food?.color || '#155B52',
                          }}
                        >
                          <FoodIcon name={food?.iconName || 'sprout'} className="w-4 h-4" />
                        </span>
                        {f.foodLabel}
                      </span>
                      <span className="text-xs text-[#385558] tabular-nums">
                        +{f.xpGained} XP ·{' '}
                        {f.createdAt?.toDate().toLocaleDateString('pt-BR') || '—'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
