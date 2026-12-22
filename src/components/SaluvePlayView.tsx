import { useEffect, useRef, useState } from 'react';
import {
  Apple,
  Award,
  Carrot,
  Check,
  Cherry,
  Citrus,
  Compass,
  Crown,
  Gift,
  Heart,
  Leaf,
  MapPin,
  Moon,
  Ribbon,
  Smile,
  Sprout,
  Star,
  Sun,
  Wind,
} from 'lucide-react';
import {
  computePetStage,
  FOOD_CATALOG,
  getStageLabel,
  ISLAND_MISSIONS,
  PET_ACCESSORIES,
  PET_DECORATIONS,
  PET_SPECIES_LIST,
  resolveLegacyPetDisplay,
  type AccessoryIconName,
  type FoodIconName,
  type IslandMission,
} from '../lib/missionsCatalog';
import {
  createOrUpdatePet,
  logMissionCompletion,
  logPetFeed,
  updatePetState,
} from '../lib/firestoreService';
import { MissionRunner, type MissionResult } from './MissionRunner';
import { ModuleHeader } from './ModuleHeader';
import { AnimatedMascot, MASCOT_RIGS, type MascotMood } from './AnimatedMascot';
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

interface SaluvePlayViewProps {
  ownerUid: string;
  patients: Patient[];
  interventions: Intervention[];
  pets: SaluvePet[];
  missionLogs: MissionLog[];
  petFeeds: PetFeedLog[];
  initialPatientId: string | null;
  onRefresh: () => Promise<void>;
}

export function SaluvePlayView({
  ownerUid,
  patients,
  interventions,
  pets,
  missionLogs,
  petFeeds,
  initialPatientId,
  onRefresh,
}: SaluvePlayViewProps) {
  const [selectedPatientId, setSelectedPatientId] = useState<string>(
    initialPatientId || patients[0]?.id || ''
  );
  const [activeMission, setActiveMission] = useState<IslandMission | null>(null);
  const [petMood, setPetMood] = useState<MascotMood>('idle');
  const [restingMood, setRestingMood] = useState<'idle' | 'happy' | 'rest' | 'sleep'>('idle');
  const [eatingFoodKey, setEatingFoodKey] = useState<FoodKey | null>(null);
  const [tapSpeech, setTapSpeech] = useState<string | null>(null);
  const [tapCounter, setTapCounter] = useState(0);
  const [petMessage, setPetMessage] = useState<string | null>(null);
  const [subTab, setSubTab] = useState<'island' | 'sanctuary' | 'history'>('island');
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
    const msgs = MASCOT_RIGS[mascotId].tapMessages;
    const msg = msgs[tapCounter % msgs.length];
    setTapCounter((n) => n + 1);
    setTapSpeech(msg);
    setPetMood('happy');
    scheduleMoodReturn(1450);
    if (speechTimerRef.current) window.clearTimeout(speechTimerRef.current);
    speechTimerRef.current = window.setTimeout(() => setTapSpeech(null), 3200);
  };

  useEffect(() => {
    if (initialPatientId) setSelectedPatientId(initialPatientId);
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
        <div className="saluve-card rounded-3xl p-12 text-center">
          <div className="w-16 h-16 rounded-2xl bg-[#FFF3E8] text-[#DC6819] flex items-center justify-center mx-auto mb-3">
            <Compass className="w-8 h-8" />
          </div>
          <h2 className="font-display text-lg font-bold text-[#152836]">
            Cadastre uma criança para explorar a Ilha Saluve
          </h2>
          <p className="text-sm text-[#506575] mt-1">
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

    await updatePetState(pet.patientId, {
      inventory: nextInventory,
      xp: nextXp,
      stage: nextStage,
      feedsCount: (pet.feedsCount || 0) + 1,
    });
    await logPetFeed(ownerUid, pet.patientId, foodKey, food.label, food.xpBonus);
    await onRefresh();
  };

  const handleCustomize = async (accessory: string, decoration: string, nextSpecies?: PetSpecies) => {
    if (!pet) return;
    const legacy = resolveLegacyPetDisplay(pet.species, pet.accessory);
    const targetSpecies = nextSpecies || legacy.species;
    const updates: Partial<Pick<SaluvePet, 'species' | 'accessory' | 'decoration'>> = {
      decoration,
    };
    // Só envia species/accessory explicitamente quando alterados ou para limpar ação do usuário;
    // nunca regrava registros antigos automaticamente no carregamento.
    if (nextSpecies) {
      updates.species = targetSpecies;
    }
    if (!legacy.isLegacyEncoded || accessory !== legacy.accessory || nextSpecies) {
      updates.accessory = accessory;
      if (legacy.isLegacyEncoded) {
        updates.species = targetSpecies;
      }
    }
    await updatePetState(pet.patientId, updates);
    setPetMessage(`Visual e cantinho de ${pet.name} atualizados!`);
    await onRefresh();
  };

  // FIRST-TIME ONBOARDING: Create Persistent Virtual Companion
  if (!pet) {
    const selectedDef = PET_SPECIES_LIST.find((s) => s.id === draftSpecies) || PET_SPECIES_LIST[0];
    return (
      <div className="space-y-6 animate-soft-pop">
        <ModuleHeader
          theme="orange"
          icon={Compass}
          eyebrow="Boas-vindas à ilha"
          title="Saluve Play"
          description="Escolha e batize o companheiro virtual que vai acompanhar cada missão e descoberta."
        />

        <div className="saluve-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-3">
          <span className="text-xs font-semibold text-[#C4550E] shrink-0">Explorador(a):</span>
          <select
            value={selectedPatientId}
            onChange={(e) => setSelectedPatientId(e.target.value)}
            className="saluve-input flex-1 px-3.5 py-2.5 text-sm"
          >
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <div className="saluve-card rounded-[2rem] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-5 bg-gradient-to-br from-[#FFF5EA] via-[#FFF9EB] to-[#EFFAF4] p-8 flex flex-col items-center justify-center text-center border-b lg:border-b-0 lg:border-r border-[#DCE8F2]">
            <AnimatedMascot
              mascotId={selectedDef.id}
              image={selectedDef.image}
              name={draftName.trim() || selectedDef.label}
              mood={petMood}
              sizeClass="w-56 h-56"
              onTap={() => triggerMascotTap(selectedDef.id)}
            />
            {tapSpeech && (
              <div className="mt-2 px-3.5 py-1.5 rounded-2xl bg-white/95 border border-[#DCE8F2] shadow-sm text-xs font-semibold text-[#152836] max-w-xs animate-soft-pop">
                {tapSpeech}
              </div>
            )}
            <h2 className="font-display text-2xl font-bold text-[#152836] mt-4">
              {draftName.trim() || selectedDef.label}
            </h2>
            <p className="text-xs text-[#506575] mt-1 max-w-xs leading-relaxed">
              {selectedDef.description}
            </p>
            <p className="text-[11px] font-medium text-[#1F8A5B] mt-4 inline-flex items-center gap-1.5">
              <Heart className="w-3.5 h-3.5" />
              Toque no companheiro para vê-lo reagir!
            </p>
          </div>

          <form onSubmit={handleCreatePet} className="lg:col-span-7 p-7 sm:p-10 space-y-6">
            <div>
              <p className="text-xs font-bold text-[#DC6819]">Primeiro encontro</p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#152836] mt-1">
                Crie o companheiro da ilha
              </h1>
              <p className="text-sm text-[#506575] mt-2">
                Ele vai acompanhar {activePatient?.name} nas 10 missões da ilha e adorar ganhar
                frutas e sementes a cada conquista.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {PET_SPECIES_LIST.map((sp) => (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => setDraftSpecies(sp.id)}
                  className={`p-3 rounded-2xl border-2 text-center transition-all ${
                    draftSpecies === sp.id
                      ? 'border-[#DC6819] bg-[#FFF4E8] shadow-sm'
                      : 'border-[#DCE8F2] bg-white hover:border-[#DC6819]/40'
                  }`}
                >
                  <img
                    src={sp.image}
                    alt={sp.label}
                    referrerPolicy="no-referrer"
                    className={`w-16 h-16 mx-auto object-contain ${
                      sp.transparent ? 'drop-shadow-[0_4px_8px_rgba(21,40,54,0.14)]' : 'rounded-xl'
                    }`}
                  />
                  <p className="font-display font-bold text-xs text-[#152836] mt-2 leading-tight">
                    {sp.label}
                  </p>
                </button>
              ))}
            </div>

            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-[#152836]">Nome do companheiro *</span>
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
              <span className="text-xs font-bold text-[#152836]">Acessório inicial</span>
              <div className="flex flex-wrap gap-2">
                {PET_ACCESSORIES.slice(0, 4).map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => setDraftAccessory(acc.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-all ${
                      draftAccessory === acc.id
                        ? 'bg-gradient-to-r from-[#1F8A5B] to-[#36AF73] border-[#1F8A5B] text-white'
                        : 'border-[#DCE8F2] text-[#152836] bg-[#F8FBFE]'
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
              className="saluve-btn-tactile w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#DC6819] to-[#F48B3B] text-white font-bold text-sm disabled:opacity-50"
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
    return (
      <MissionRunner
        mission={activeMission}
        petName={pet.name}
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

  return (
    <div className="space-y-6 animate-soft-pop">
      {/* Compact Joyful Companion Bar */}
      <div className="relative overflow-hidden rounded-[1.75rem] bg-gradient-to-r from-[#C4550E] via-[#DC6819] to-[#F48B3B] p-4 sm:p-5 text-white shadow-[0_6px_0_rgba(21,40,54,0.08)]">
        <div
          className="pointer-events-none absolute inset-0 saluve-dots opacity-30"
          aria-hidden="true"
        />
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white p-0.5 shrink-0 shadow-sm flex items-center justify-center overflow-hidden">
              <AnimatedMascot
                mascotId={petDef.id}
                image={petDef.image}
                name={pet.name}
                mood={petMood === 'celebrate' ? 'celebrate' : 'idle'}
                sizeClass="w-12 h-12"
                interactive={false}
                showShadow={false}
                showAccents={false}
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
            <select
              value={selectedPatientId}
              onChange={(e) => setSelectedPatientId(e.target.value)}
              className="px-3.5 py-2 rounded-xl bg-white text-[#152836] text-xs font-semibold border border-white/60 focus:outline-none"
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <div className="inline-flex p-1 bg-black/15 rounded-2xl backdrop-blur-sm">
              {[
                { id: 'island' as const, label: 'Mapa da ilha' },
                { id: 'sanctuary' as const, label: 'Cuidar e alimentar' },
                { id: 'history' as const, label: 'Histórico clínico' },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setSubTab(t.id)}
                  className={`px-3.5 py-1.5 text-xs font-bold rounded-xl whitespace-nowrap transition-all ${
                    subTab === t.id
                      ? 'bg-white text-[#C4550E] shadow-sm'
                      : 'text-white/90 hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {petMessage && (
        <div className="px-5 py-3.5 rounded-2xl bg-[#EFFAF4] border border-[#CBEAD9] text-sm font-semibold text-[#16794E] flex items-center justify-between gap-3">
          <span>{petMessage}</span>
          <button
            onClick={() => setPetMessage(null)}
            className="text-xs font-medium text-[#506575] hover:text-[#152836]"
          >
            Fechar
          </button>
        </div>
      )}

      {/* EXPLORABLE ISLAND MAP (PRESERVED INTACT) */}
      {subTab === 'island' && (
        <div className="space-y-6">
          <div className="relative rounded-[2rem] overflow-hidden border-2 border-white shadow-[0_8px_0_rgba(11,116,184,0.12),0_20px_40px_-20px_rgba(11,116,184,0.35)] bg-[#2D8BC9]">
            <img
              src="/src/assets/images/saluve_island_map_1797863941336.jpg"
              alt="Mapa explorável da Ilha Saluve"
              referrerPolicy="no-referrer"
              className="w-full h-[380px] sm:h-[480px] object-cover select-none"
            />
            {ISLAND_MISSIONS.map((m) => {
              const doneCount = patientLogs.filter((l) => l.missionId === m.id).length;
              const isSuggested = recommendedDomains.has(m.domain.toLowerCase());
              return (
                <button
                  key={m.id}
                  onClick={() => setActiveMission(m)}
                  style={{ left: `${m.mapX}%`, top: `${m.mapY}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 group flex flex-col items-center focus:outline-none"
                >
                  <span
                    className="w-11 h-11 rounded-2xl text-white shadow-lg flex items-center justify-center border-2 border-white transition-transform group-hover:scale-110"
                    style={{ backgroundColor: m.accentColor }}
                  >
                    {doneCount > 0 ? <Check className="w-5 h-5" /> : <MapPin className="w-5 h-5" />}
                  </span>
                  <span className="mt-1 px-2.5 py-0.5 rounded-lg bg-[#152836]/88 text-white text-[11px] font-semibold whitespace-nowrap shadow inline-flex items-center gap-1">
                    {m.title}
                    {isSuggested && <Star className="w-3 h-3 text-[#FFC938] fill-[#FFC938]" />}
                  </span>
                </button>
              );
            })}
            {/* Active Mascot Guide Badge on the Island */}
            <button
              type="button"
              onClick={() => triggerMascotTap(petDef.id)}
              onDoubleClick={() => setSubTab('sanctuary')}
              title={`Toque para interagir com ${pet.name}`}
              className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4 flex items-center gap-2.5 pl-1.5 pr-3.5 py-1.5 rounded-2xl bg-white/94 backdrop-blur-md border-2 border-white shadow-lg transition-transform hover:scale-105"
            >
              <AnimatedMascot
                mascotId={petDef.id}
                image={petDef.image}
                name={pet.name}
                mood={petMood}
                sizeClass="w-12 h-12 sm:w-14 sm:h-14"
                interactive={false}
                showShadow={false}
              />
              <div className="text-left min-w-0 max-w-[190px]">
                <p className="font-display text-xs sm:text-sm font-bold text-[#152836] leading-tight truncate">
                  {pet.name}
                </p>
                <p className="text-[10px] font-semibold text-[#C4550E] leading-tight truncate">
                  {tapSpeech || petDef.label}
                </p>
              </div>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {ISLAND_MISSIONS.map((m) => {
              const doneCount = patientLogs.filter((l) => l.missionId === m.id).length;
              const food = FOOD_CATALOG[m.rewardFood];
              const isSuggested = recommendedDomains.has(m.domain.toLowerCase());
              return (
                <div
                  key={m.id}
                  className="saluve-card saluve-card-interactive rounded-3xl p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold" style={{ color: m.accentColor }}>
                        {m.domain}
                      </span>
                      <span className="text-[#506575] tabular-nums">
                        {doneCount > 0
                          ? `${doneCount}x feita`
                          : isSuggested
                            ? 'Sugerida pelo plano'
                            : m.zoneLabel}
                      </span>
                    </div>
                    <h3 className="font-display font-bold text-base text-[#152836] mt-1">
                      {m.title}
                    </h3>
                    <p className="text-xs text-[#506575] mt-1 leading-relaxed">{m.objective}</p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-[#E9F1F7] gap-2">
                    <span className="inline-flex items-center gap-2 text-xs font-medium text-[#506575] min-w-0">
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
                      onClick={() => setActiveMission(m)}
                      className="saluve-btn-tactile px-4 py-2 rounded-xl text-white text-xs font-bold shrink-0"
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

      {/* SANCTUARY: Feeding, Inventory & Customization */}
      {subTab === 'sanctuary' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div
            className={`lg:col-span-5 saluve-card bg-gradient-to-br ${decDef.bgClass} rounded-[2rem] p-8 flex flex-col items-center text-center justify-center relative overflow-hidden`}
          >
            <span className="text-xs font-bold text-[#506575] mb-3">{decDef.label}</span>
            <div className="relative">
              <AnimatedMascot
                mascotId={petDef.id}
                image={petDef.image}
                name={pet.name}
                mood={petMood}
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
              {accDef.iconName !== 'none' && (
                <span
                  className="pointer-events-none absolute -top-2 -right-2 w-12 h-12 rounded-2xl bg-white border border-[#DCE8F2] shadow-md flex items-center justify-center"
                  style={{ color: accDef.color }}
                  title={accDef.label}
                >
                  <AccessoryIcon name={accDef.iconName} className="w-6 h-6" />
                </span>
              )}
            </div>
            {tapSpeech && (
              <div className="mt-2 px-4 py-1.5 rounded-2xl bg-white/95 border border-[#DCE8F2] shadow-sm text-xs font-semibold text-[#152836] max-w-xs animate-soft-pop">
                {tapSpeech}
              </div>
            )}
            <h2 className="font-display text-2xl font-bold text-[#152836] mt-3">{pet.name}</h2>
            <p className="text-xs text-[#506575] mt-1">
              {getStageLabel(pet.stage)} · {pet.feedsCount} lanches recebidos
              {accDef.id !== 'none' ? ` · ${accDef.label}` : ''}
            </p>
            <div className="w-full max-w-xs h-3 rounded-full bg-white/85 overflow-hidden mt-4 border border-[#DCE8F2]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#DC6819] to-[#FFC938] transition-all"
                style={{
                  width: `${Math.min(100, (pet.xp || 0) % 100 || (pet.xp >= 260 ? 100 : 12))}%`,
                }}
              />
            </div>

            {/* Interactive Companion Mood Controls (Non-punitive) */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-1.5">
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
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition-all ${
                      active
                        ? 'bg-[#152836] text-white border-[#152836] shadow-sm'
                        : 'bg-white/85 text-[#506575] border-[#DCE8F2] hover:border-[#0B74B8]/40'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            <p className="text-[11px] font-medium text-[#1F8A5B] mt-4 inline-flex items-center gap-1.5">
              <Heart className="w-3.5 h-3.5" />
              Toque em {pet.name} para carinho. Sem penalidades por dias sem jogar.
            </p>
          </div>

          <div className="lg:col-span-7 space-y-6">
            {/* Food Inventory (Lucide Icon Medallions — Zero Emojis) */}
            <div className="saluve-card rounded-3xl p-6 sm:p-7">
              <h3 className="font-display text-xl font-bold text-[#152836] flex items-center gap-2">
                <Gift className="w-5 h-5 text-[#DC6819]" />
                Mochila de alimentos
              </h3>
              <p className="text-xs text-[#506575] mt-1 mb-5">
                Toque em um alimento conquistado nas missões para alimentar {pet.name}.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                {(Object.keys(FOOD_CATALOG) as FoodKey[]).map((key) => {
                  const food = FOOD_CATALOG[key];
                  const qty = pet.inventory?.[key] || 0;
                  return (
                    <button
                      key={key}
                      disabled={qty <= 0}
                      onClick={() => handleFeedPet(key)}
                      className="saluve-btn-tactile p-4 rounded-2xl border-2 text-left transition-all disabled:opacity-45 disabled:shadow-none"
                      style={{
                        backgroundColor: qty > 0 ? food.bg : '#F3F7FA',
                        borderColor: qty > 0 ? `${food.color}40` : '#DCE8F2',
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className="w-11 h-11 rounded-2xl bg-white flex items-center justify-center shadow-sm"
                          style={{ color: food.color }}
                        >
                          <FoodIcon name={food.iconName} className="w-6 h-6" />
                        </span>
                        <span className="font-display font-bold text-2xl tabular-nums text-[#152836]">
                          {qty}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-[#152836] mt-3">{food.label}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Accessories & Island Decoration */}
            <div className="saluve-card rounded-3xl p-6 sm:p-7 space-y-5">
              <h3 className="font-display text-xl font-bold text-[#152836] flex items-center gap-2">
                <Award className="w-5 h-5 text-[#E5A500]" />
                Personalizar {pet.name}
              </h3>
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#506575]">Companheiro da ilha</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {PET_SPECIES_LIST.map((sp) => (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => handleCustomize(cleanAccessoryId, pet.decoration, sp.id)}
                      className={`p-2.5 rounded-2xl border-2 text-center transition-all ${
                        currentSpeciesId === sp.id
                          ? 'border-[#DC6819] bg-[#FFF4E8] shadow-sm'
                          : 'border-[#DCE8F2] bg-[#F8FBFE] hover:border-[#DC6819]/40'
                      }`}
                    >
                      <img
                        src={sp.image}
                        alt={sp.label}
                        referrerPolicy="no-referrer"
                        className={`w-12 h-12 mx-auto object-contain ${
                          sp.transparent ? 'drop-shadow-[0_3px_6px_rgba(21,40,54,0.14)]' : 'rounded-xl'
                        }`}
                      />
                      <p className="font-display text-[11px] font-bold text-[#152836] mt-1.5 leading-tight">
                        {sp.label}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#506575]">Acessório</p>
                <div className="flex flex-wrap gap-2">
                  {PET_ACCESSORIES.map((acc) => (
                    <button
                      key={acc.id}
                      onClick={() => handleCustomize(acc.id, pet.decoration)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-all ${
                        cleanAccessoryId === acc.id
                          ? 'bg-gradient-to-r from-[#0B74B8] to-[#259BE0] border-[#0B74B8] text-white'
                          : 'border-[#DCE8F2] text-[#152836] bg-[#F8FBFE]'
                      }`}
                    >
                      <AccessoryIcon name={acc.iconName} className="w-3.5 h-3.5" />
                      <span>{acc.label}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#506575]">Cenário favorito</p>
                <div className="flex flex-wrap gap-2">
                  {PET_DECORATIONS.map((dec) => (
                    <button
                      key={dec.id}
                      onClick={() => handleCustomize(cleanAccessoryId, dec.id)}
                      className={`px-3.5 py-2 rounded-xl border text-xs font-semibold transition-all ${
                        pet.decoration === dec.id
                          ? 'bg-gradient-to-r from-[#1F8A5B] to-[#36AF73] border-[#1F8A5B] text-white'
                          : 'border-[#DCE8F2] text-[#152836] bg-[#F8FBFE]'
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
      {subTab === 'history' && (
        <div className="space-y-6">
          <div className="saluve-card rounded-3xl p-6 sm:p-8 space-y-4">
            <div>
              <h3 className="font-display text-lg font-bold text-[#152836]">
                Registros das missões — {activePatient?.name}
              </h3>
              <p className="text-xs text-[#506575] mt-1">
                Os dados apoiam o acompanhamento das intervenções e não representam diagnóstico ou
                avaliação clínica isolada.
              </p>
            </div>
            {patientLogs.length === 0 ? (
              <p className="text-sm text-[#506575] py-8 text-center">
                Nenhuma missão registrada ainda para este paciente.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[680px]">
                  <thead>
                    <tr className="border-b border-[#DCE8F2] text-xs font-bold text-[#506575]">
                      <th className="py-3 pr-4">Missão</th>
                      <th className="py-3 px-3">Habilidade</th>
                      <th className="py-3 px-3">Nível</th>
                      <th className="py-3 px-3">Ajuda</th>
                      <th className="py-3 px-3 text-right">Tentativas</th>
                      <th className="py-3 px-3 text-right">Acertos</th>
                      <th className="py-3 pl-3 text-right">Tempo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E9F1F7] text-sm tabular-nums">
                    {patientLogs.map((l) => (
                      <tr key={l.id} className="hover:bg-[#F7FBFF]">
                        <td className="py-3 pr-4 font-semibold text-[#152836]">{l.missionTitle}</td>
                        <td className="py-3 px-3 text-xs text-[#506575]">{l.domain}</td>
                        <td className="py-3 px-3 text-xs capitalize text-[#506575]">
                          {l.difficulty}
                        </td>
                        <td className="py-3 px-3 text-xs text-[#506575]">{l.promptLevel}</td>
                        <td className="py-3 px-3 text-right">{l.attempts}</td>
                        <td className="py-3 px-3 text-right text-[#1F8A5B] font-bold">
                          {l.correctCount}
                        </td>
                        <td className="py-3 pl-3 text-right text-[#506575] font-mono">
                          {l.durationSec}s
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="saluve-card rounded-3xl p-6 sm:p-8 space-y-4">
            <h3 className="font-display text-lg font-bold text-[#152836]">
              Histórico de cuidados e alimentação ({patientFeeds.length})
            </h3>
            {patientFeeds.length === 0 ? (
              <p className="text-sm text-[#506575] py-4 text-center">
                Os lanches oferecidos a {pet.name} aparecerão aqui automaticamente.
              </p>
            ) : (
              <div className="divide-y divide-[#E9F1F7] text-sm">
                {patientFeeds.slice(0, 15).map((f) => {
                  const food = FOOD_CATALOG[f.foodKey];
                  return (
                    <div key={f.id} className="py-2.5 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2.5 text-[#152836] font-medium">
                        <span
                          className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: food?.bg || '#EFFAF4',
                            color: food?.color || '#1F8A5B',
                          }}
                        >
                          <FoodIcon name={food?.iconName || 'sprout'} className="w-4 h-4" />
                        </span>
                        {f.foodLabel}
                      </span>
                      <span className="text-xs text-[#506575] tabular-nums">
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
