import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Apple,
  Award,
  Carrot,
  Check,
  Cherry,
  CircleDot,
  Citrus,
  Compass,
  Crown,
  Droplets,
  Flower2,
  Gift,
  Heart,
  Leaf,
  Lock,
  Minus,
  Moon,
  Palette,
  Ribbon,
  Smile,
  Sparkles,
  Sprout,
  Star,
  Sun,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import {
  FOOD_CATALOG,
  getStageLabel,
  PET_ACCESSORIES,
  PET_DECORATIONS,
  PET_SPECIES_LIST,
  type AccessoryIconName,
  type FoodIconName,
} from '../../lib/missionsCatalog';
import { foxAudio } from '../../lib/foxAudio';
import {
  FOX_WORLD_CONFIG,
  getUnlockRequirementLabel,
  isItemUnlocked,
} from '../../lib/foxHabitatCatalog';
import type {
  HabitatZoneId,
  PetBedId,
  PetGardenDecorId,
  PetLocalPrefs,
  PetToyId,
  PetWorldConfig,
} from '../../lib/petWorldTypes';
import { AnimatedMascot } from '../AnimatedMascot';
import { ArticulatedMascot } from '../mascots/ArticulatedMascot';
import type { ArticulatedAction, FoxHitZone } from '../mascots/rigManifests';
import { FoxCareOverlay, type BathStep } from './FoxCareOverlay';
import type { FoodKey, PetSpecies, SaluvePet } from '../../types/saluve';

function FoodIcon({ name, className = 'w-5 h-5' }: { name: FoodIconName; className?: string }) {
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

function AccessoryIcon({ name, className = 'w-4 h-4' }: { name: AccessoryIconName; className?: string }) {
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

function ToyIcon({ toy, className = 'w-4 h-4' }: { toy: PetToyId; className?: string }) {
  switch (toy) {
    case 'leaf':
      return <Leaf className={className} />;
    case 'stick':
      return <Minus className={className} />;
    case 'bubbles':
      return <Sparkles className={className} />;
    case 'plush_carrot':
      return <Carrot className={className} />;
    case 'clover_ring':
      return <Flower2 className={className} />;
    case 'meadow_ball':
    case 'ball':
    default:
      return <CircleDot className={className} />;
  }
}

type DockTab = 'care' | 'play' | 'moves' | 'customize' | 'achievements';

interface FoxHabitatViewProps {
  ownerUid: string;
  pet: SaluvePet;
  currentAccessory: string;
  config?: PetWorldConfig;
  onFeedPet: (foodKey: FoodKey) => Promise<void>;
  onCustomize: (accessory: string, decoration: string, nextSpecies?: PetSpecies) => Promise<void>;
  onGoToIsland: () => void;
  onCalmModeChange?: (calm: boolean) => void;
}

const DECOR_TINTS: Record<string, string> = {
  meadow: 'from-transparent via-transparent to-transparent',
  orchard: 'from-[#FDE68A]/18 via-transparent to-[#FDBA74]/18',
  cove: 'from-[#BAE6FD]/22 via-transparent to-[#7DD3FC]/16',
  lanterns: 'from-[#1E293B]/28 via-[#F59E0B]/12 to-[#1E293B]/22',
};

export function FoxHabitatView({
  ownerUid,
  pet,
  currentAccessory,
  config = FOX_WORLD_CONFIG,
  onFeedPet,
  onCustomize,
  onGoToIsland,
  onCalmModeChange,
}: FoxHabitatViewProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const moveTimerRef = useRef<number | null>(null);
  const moodTimerRef = useRef<number | null>(null);
  const speechTimerRef = useRef<number | null>(null);
  const discoveryIdxRef = useRef(0);
  const isRabbit = config.species === 'rabbit';
  const defaultZone =
    config.habitatZones.find((z) => z.id === config.trailZoneId) || config.habitatZones[0];

  const [prefs, setPrefs] = useState<PetLocalPrefs>(() => config.loadPrefs(ownerUid, pet.patientId));
  const [activeTab, setActiveTab] = useState<DockTab>('care');
  const [activeZone, setActiveZone] = useState<HabitatZoneId>(defaultZone.id);
  const [foxPos, setFoxPos] = useState<{ x: number; y: number; scale: number; facing: 'left' | 'right' }>({
    x: defaultZone.petX,
    y: defaultZone.petY,
    scale: defaultZone.petScale,
    facing: defaultZone.facing,
  });
  const [isMoving, setIsMoving] = useState(false);
  const [foxAction, setFoxAction] = useState<ArticulatedAction>('idle');
  const [careMode, setCareMode] = useState<'none' | 'bath' | 'play'>('none');
  const [bathStep, setBathStep] = useState<BathStep>('wet');
  const [isWet, setIsWet] = useState(false);
  const [eatingFoodKey, setEatingFoodKey] = useState<FoodKey | null>(null);
  const [speech, setSpeech] = useState<string | null>(
    `Bem-vindo ao ${config.habitatTitle} de ${pet.name}! Toque nos espaços para explorar.`
  );
  const [showAudioControls, setShowAudioControls] = useState(false);

  // Sync species audio cue profile
  useEffect(() => {
    foxAudio.setSpecies(isRabbit ? 'rabbit' : 'fox');
  }, [isRabbit]);

  // Sync prefs when patient or config changes
  useEffect(() => {
    const loaded = config.loadPrefs(ownerUid, pet.patientId);
    setPrefs(loaded);
    onCalmModeChange?.(loaded.calmMode);
  }, [config, ownerUid, pet.patientId, onCalmModeChange]);

  // Keep audio engine synchronized
  useEffect(() => {
    foxAudio.configure({
      enabled: prefs.soundEnabled,
      ambientEnabled: prefs.ambientEnabled,
      volume: prefs.volume,
      calmMode: prefs.calmMode,
    });
    return () => {
      foxAudio.stopAmbient();
    };
  }, [prefs.soundEnabled, prefs.ambientEnabled, prefs.volume, prefs.calmMode]);

  useEffect(() => {
    return () => {
      if (moveTimerRef.current) window.clearTimeout(moveTimerRef.current);
      if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
      if (speechTimerRef.current) window.clearTimeout(speechTimerRef.current);
    };
  }, []);

  const updatePrefs = useCallback(
    (updater: (prev: PetLocalPrefs) => PetLocalPrefs) => {
      setPrefs((prev) => {
        const next = updater(prev);
        config.savePrefs(ownerUid, pet.patientId, next);
        if (next.calmMode !== prev.calmMode) onCalmModeChange?.(next.calmMode);
        return next;
      });
    },
    [config, ownerUid, pet.patientId, onCalmModeChange]
  );

  const say = useCallback((msg: string, ms = 3600) => {
    if (speechTimerRef.current) window.clearTimeout(speechTimerRef.current);
    setSpeech(msg);
    speechTimerRef.current = window.setTimeout(() => setSpeech(null), ms);
  }, []);

  const scheduleIdle = useCallback((delayMs: number, fallback: ArticulatedAction = 'idle') => {
    if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
    moodTimerRef.current = window.setTimeout(() => {
      setEatingFoodKey(null);
      setFoxAction(fallback);
    }, delayMs);
  }, []);

  const moveFoxTo = useCallback(
    (
      targetX: number,
      targetY: number,
      targetScale: number,
      arrivalAction: ArticulatedAction,
      mode: 'walk' | 'run' = 'walk',
      onArrive?: () => void
    ) => {
      foxAudio.unlock();
      if (moveTimerRef.current) window.clearTimeout(moveTimerRef.current);
      if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);

      const dist = Math.hypot(targetX - foxPos.x, targetY - foxPos.y);
      const facing: 'left' | 'right' = targetX < foxPos.x - 1 ? 'left' : targetX > foxPos.x + 1 ? 'right' : foxPos.facing;

      if (dist < 2.5) {
        setFoxPos({ x: targetX, y: targetY, scale: targetScale, facing });
        setIsMoving(false);
        setFoxAction(arrivalAction);
        onArrive?.();
        return;
      }

      const travelMs = prefs.calmMode ? 1100 : mode === 'run' ? 620 : Math.min(1150, Math.max(520, Math.round(dist * 18)));
      setIsMoving(true);
      setCareMode('none');
      setEatingFoodKey(null);
      setFoxAction(prefs.calmMode ? 'walk' : mode);
      setFoxPos({ x: targetX, y: targetY, scale: targetScale, facing });
      foxAudio.play(mode === 'run' && !prefs.calmMode ? 'run' : 'step');

      moveTimerRef.current = window.setTimeout(() => {
        setIsMoving(false);
        setFoxAction(arrivalAction);
        onArrive?.();
      }, travelMs);
    },
    [foxPos, prefs.calmMode]
  );

  const discoverZone = useCallback(
    (zoneId: HabitatZoneId) => {
      updatePrefs((prev) =>
        prev.discoveredZones.includes(zoneId)
          ? prev
          : { ...prev, discoveredZones: [...prev.discoveredZones, zoneId] }
      );
    },
    [updatePrefs]
  );

  const goToZone = useCallback(
    (zoneId: HabitatZoneId) => {
      const zone = config.habitatZones.find((z) => z.id === zoneId);
      if (!zone) return;
      setActiveZone(zoneId);
      discoverZone(zoneId);

      const travelMode: 'walk' | 'run' =
        zoneId === config.playZoneId || zoneId === config.streamZoneId || zoneId === 'obstacles'
          ? 'run'
          : 'walk';

      moveFoxTo(zone.petX, zone.petY, zone.petScale, zone.defaultAction, travelMode, () => {
        if (zoneId === config.denZoneId) {
          setIsWet(false);
          foxAudio.play('sleep');
          say(zone.speech[0], 4200);
        } else if (zoneId === config.feedingZoneId) {
          setActiveTab('care');
          foxAudio.play('sniff');
          say(zone.speech[0], 3800);
        } else if (zoneId === config.bathZoneId) {
          setCareMode('bath');
          setBathStep('wet');
          setIsWet(false);
          setFoxAction('wet');
          foxAudio.play('water');
          say('Passo 1: arraste o dedo ou toque para molhar a pelagem!', 4400);
        } else if (zoneId === config.streamZoneId) {
          setIsWet(true);
          foxAudio.play('water');
          say(zone.speech[Math.floor(Math.random() * zone.speech.length)], 3800);
          scheduleIdle(3600, 'idle');
        } else if (zoneId === config.gardenZoneId) {
          const discovery =
            config.gardenDiscoveries[discoveryIdxRef.current % config.gardenDiscoveries.length];
          discoveryIdxRef.current += 1;
          foxAudio.play('discover');
          say(discovery, 4200);
          scheduleIdle(3200, 'idle');
        } else if (zoneId === 'obstacles') {
          foxAudio.play('jump');
          say(zone.speech[Math.floor(Math.random() * zone.speech.length)], 3400);
          scheduleIdle(2200, 'idle');
        } else if (zoneId === config.playZoneId) {
          setActiveTab('play');
          setCareMode('play');
          foxAudio.play('play');
          say(zone.speech[0], 3800);
        } else {
          foxAudio.play('step');
          say(zone.speech[1] || zone.speech[0], 3400);
          scheduleIdle(2200, 'idle');
        }
      });
    },
    [config, discoverZone, moveFoxTo, say, scheduleIdle]
  );

  // Tap directly on the dirt trail / meadow to walk there
  const handleStageBackgroundClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (careMode !== 'none') return;
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    const b = config.walkBounds;
    const clampedX = Math.max(b.minX, Math.min(b.maxX, xPct));
    const clampedY = Math.max(b.minY, Math.min(b.maxY, yPct));
    const depthScale = b.minScale + ((clampedY - b.minY) / Math.max(1, b.maxY - b.minY)) * (b.maxScale - b.minScale);
    setActiveZone(config.trailZoneId);
    discoverZone(config.trailZoneId);
    moveFoxTo(clampedX, clampedY, Number(depthScale.toFixed(2)), 'sniff', 'walk', () => {
      foxAudio.play('sniff');
      say('Cheguei! Que cantinho gostoso para explorar.');
      scheduleIdle(1800, 'idle');
    });
  };

  const handleCommand = (action: ArticulatedAction, msg: string, holdMs = 3000) => {
    foxAudio.unlock();
    if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
    setCareMode('none');
    setEatingFoodKey(null);
    setFoxAction(action);
    say(msg, holdMs + 700);

    if (action === 'walk') {
      foxAudio.play('step');
      const nextX = foxPos.x > 55 ? 36 : 66;
      moveFoxTo(nextX, defaultZone.petY, 1, 'idle', 'walk');
      return;
    }
    if (action === 'run') {
      foxAudio.play('run');
      const nextX = foxPos.x > 52 ? 32 : 70;
      moveFoxTo(nextX, Math.min(82, defaultZone.petY + 1), 1.02, 'celebrate', 'run', () => {
        scheduleIdle(1600, 'idle');
      });
      return;
    }
    if (action === 'sleep') {
      foxAudio.play('sleep');
      const den = config.habitatZones.find((z) => z.id === config.denZoneId) || defaultZone;
      moveFoxTo(den.petX, den.petY, den.petScale, 'sleep', 'walk');
      return;
    }
    if (action === 'splash') {
      foxAudio.play('water');
      const st = config.habitatZones.find((z) => z.id === config.streamZoneId) || defaultZone;
      setIsWet(true);
      moveFoxTo(st.petX, st.petY, st.petScale, 'splash', 'run', () => scheduleIdle(holdMs, 'idle'));
      return;
    }
    if (action === 'jump' || action === 'binky') foxAudio.play('jump');
    else if (action === 'sniff') foxAudio.play('sniff');
    else if (action === 'tail_wag') foxAudio.play('tail');
    else if (action === 'ear_twitch' || action === 'surprise') foxAudio.play('chirp');
    else if (action === 'pet' || action === 'shy') foxAudio.play('pet');
    else if (action === 'celebrate') foxAudio.play('celebrate');
    else if (action === 'yawn') foxAudio.play('sleep');
    else if (action === 'curious' || action === 'stretch') foxAudio.play('chirp');

    if (action !== 'sit' && action !== 'rest' && action !== 'lie') {
      scheduleIdle(holdMs, 'idle');
    }
  };

  const handleFeedInsideHabitat = async (foodKey: FoodKey) => {
    const qty = pet.inventory?.[foodKey] || 0;
    if (qty <= 0) return;
    foxAudio.unlock();
    const food = FOOD_CATALOG[foodKey];
    const nook = config.habitatZones.find((z) => z.id === config.feedingZoneId) || defaultZone;
    setActiveZone(config.feedingZoneId);
    setCareMode('none');
    moveFoxTo(nook.petX, nook.petY, nook.petScale, 'eating', 'walk', async () => {
      setEatingFoodKey(foodKey);
      foxAudio.play('eat');
      say(`Nham nham! Adorei ${food.label}!`);
      if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
      moodTimerRef.current = window.setTimeout(() => {
        setEatingFoodKey(null);
        setFoxAction(config.foodReactions[foodKey]?.action || 'celebrate');
        foxAudio.play('eat_happy');
        say(`Barriguinha cheia e feliz com ${food.label}!`);
        scheduleIdle(2200, 'idle');
      }, 1500);
      await onFeedPet(foodKey);
    });
  };

  const handleZoneTap = (_zone: FoxHitZone, suggestedAction: ArticulatedAction, message: string) => {
    foxAudio.unlock();
    if (careMode !== 'none') return;
    setFoxAction(suggestedAction);
    say(message);
    foxAudio.play(suggestedAction === 'tail_wag' ? 'tail' : suggestedAction === 'sniff' ? 'sniff' : suggestedAction === 'jump' ? 'jump' : 'pet');
    scheduleIdle(2400, 'idle');
  };

  const handleStrokePet = () => {
    foxAudio.unlock();
    setFoxAction('pet');
    foxAudio.play('pet');
    say('Hmm… adoro esse carinho na cabeça e nas orelhas!');
    updatePrefs((prev) => ({ ...prev, petsGiven: prev.petsGiven + 1 }));
    scheduleIdle(1900, 'idle');
  };

  const handleBathStepChange = useCallback(
    (step: BathStep) => {
      setBathStep(step);
      if (step === 'soap') {
        setIsWet(true);
        setFoxAction('bath');
        foxAudio.play('soap');
        say('Passo 2: arraste o dedo para fazer bastante espuma!');
      } else if (step === 'rinse') {
        setFoxAction('wet');
        foxAudio.play('rinse');
        say('Passo 3: enxágue toda a espuma com água morninha!');
      } else if (step === 'dry') {
        setFoxAction('bath');
        foxAudio.play('dry');
        say('Passo 4: passe a toalha para deixar a pelagem bem sequinha!');
      }
    },
    [say]
  );

  const handleBathComplete = useCallback(() => {
    setIsWet(false);
    setFoxAction('celebrate');
    foxAudio.play('celebrate');
    say(`${pet.name} — ${config.cleanLabel}`);
    updatePrefs((prev) => ({ ...prev, bathsCompleted: prev.bathsCompleted + 1 }));
    scheduleIdle(2600, 'idle');
    window.setTimeout(() => setCareMode('none'), 2200);
  }, [config.cleanLabel, pet.name, say, scheduleIdle, updatePrefs]);

  const handleToyHit = useCallback(
    (toy: PetToyId) => {
      foxAudio.unlock();
      foxAudio.play('play');
      setFoxAction(toy === 'stick' ? 'run' : 'binky');
      say(config.toyHitLines[toy] || 'Oba! Que brincadeira divertida!', 2200);
      updatePrefs((prev) => ({ ...prev, playSessions: prev.playSessions + 1 }));
      scheduleIdle(950, 'play');
    },
    [config.toyHitLines, say, scheduleIdle, updatePrefs]
  );

  const handleAutonomousAction = useCallback(
    (action: ArticulatedAction) => {
      if (isMoving || careMode !== 'none') return;
      const custom = config.autonomousMessages[action];
      if (custom) {
        say(custom, 2400);
      } else if (action === 'yawn') {
        say(`${pet.name} deu um bocejo gostoso…`, 2400);
      } else if (action === 'stretch') {
        say(`${pet.name} está se espreguiçando ao sol!`, 2400);
      } else if (action === 'curious') {
        say(`${pet.name} ficou observando a borboleta!`, 2600);
      }
    },
    [config.autonomousMessages, isMoving, careMode, pet.name, say]
  );

  const progress = {
    stage: pet.stage || 1,
    missionsCompleted: pet.missionsCompleted || 0,
    feedsCount: pet.feedsCount || 0,
  };
  const achievements = config.computeAchievements(progress, prefs);
  const unlockedAchievements = achievements.filter((a) => a.unlocked).length;
  const activeZoneDef = config.habitatZones.find((z) => z.id === activeZone) || defaultZone;
  const currentDecTint = DECOR_TINTS[pet.decoration] || DECOR_TINTS.meadow;
  const xpPercent = Math.min(100, (pet.xp || 0) % 100 || (pet.xp >= 260 ? 100 : 10));

  return (
    <div className={`space-y-4 ${prefs.calmMode ? 'mascot-calm-mode' : ''}`}>
      {/* Barra superior limpa: zona atual, progresso, som e modo calmo */}
      <div className="saluve-card rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-[#506575] tabular-nums">
              <span className="font-bold text-[#152836]">{activeZoneDef.label}</span>
              <span aria-hidden="true">·</span>
              <span>{getStageLabel(pet.stage)}</span>
              <span aria-hidden="true">·</span>
              <span>{prefs.discoveredZones.length}/{config.habitatZones.length} áreas</span>
            </div>
            <div className="flex items-center gap-2 mt-1">
              <div className="w-28 sm:w-40 h-2 rounded-full bg-[#E3EDF5] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#DC6819] to-[#FFC938] transition-all"
                  style={{ width: `${xpPercent}%` }}
                />
              </div>
              <span className="text-[11px] font-semibold text-[#506575] tabular-nums">{pet.xp || 0} XP</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => updatePrefs((p) => ({ ...p, calmMode: !p.calmMode }))}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold whitespace-nowrap cursor-pointer min-h-[40px] ${
              prefs.calmMode
                ? 'bg-[#1F8A5B] text-white border-[#1F8A5B]'
                : 'bg-white text-[#506575] border-[#DCE8F2] hover:border-[#1F8A5B]/45'
            }`}
          >
            <Wind className="w-3.5 h-3.5" />
            <span>{prefs.calmMode ? 'Calmo ativo' : 'Modo calmo'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAudioControls((s) => !s)}
            aria-label="Configurar sons do Cantinho"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#DCE8F2] bg-white text-[#152836] text-xs font-bold cursor-pointer min-h-[40px]"
          >
            {prefs.soundEnabled ? <Volume2 className="w-4 h-4 text-[#0B74B8]" /> : <VolumeX className="w-4 h-4 text-[#506575]" />}
            <span className="hidden sm:inline">Sons</span>
          </button>

          <button
            type="button"
            onClick={onGoToIsland}
            className="saluve-btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B74B8] text-white text-xs font-bold whitespace-nowrap cursor-pointer min-h-[40px]"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Missões</span>
          </button>
        </div>
      </div>

      {/* Painel retrátil de áudio (volume, SFX, brisa natural) */}
      {showAudioControls && (
        <div className="saluve-card rounded-2xl px-4 py-3 flex flex-wrap items-center gap-4 text-xs animate-soft-pop">
          <button
            type="button"
            onClick={() => updatePrefs((p) => ({ ...p, soundEnabled: !p.soundEnabled }))}
            className={`px-3 py-1.5 rounded-xl border font-bold cursor-pointer ${
              prefs.soundEnabled
                ? 'bg-[#0B74B8] text-white border-[#0B74B8]'
                : 'bg-white text-[#506575] border-[#DCE8F2]'
            }`}
          >
            {prefs.soundEnabled ? 'Efeitos ativos' : 'Efeitos mudos'}
          </button>
          <button
            type="button"
            onClick={() => {
              foxAudio.unlock();
              updatePrefs((p) => ({ ...p, ambientEnabled: !p.ambientEnabled }));
            }}
            className={`px-3 py-1.5 rounded-xl border font-bold cursor-pointer ${
              prefs.ambientEnabled
                ? 'bg-[#1F8A5B] text-white border-[#1F8A5B]'
                : 'bg-white text-[#506575] border-[#DCE8F2]'
            }`}
          >
            {prefs.ambientEnabled ? `${config.ambientSoundLabel} ativa` : `Ligar ${config.ambientSoundLabel.toLowerCase()}`}
          </button>
          <label className="flex items-center gap-2 text-[#506575] font-semibold">
            <span>Volume</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={prefs.volume}
              onChange={(e) => updatePrefs((p) => ({ ...p, volume: Number(e.target.value) }))}
              className="w-24 accent-[#DC6819]"
            />
            <span className="tabular-nums w-8">{Math.round(prefs.volume * 100)}%</span>
          </label>
        </div>
      )}

      {/* CENÁRIO PRINCIPAL INTERATIVO */}
      <div
        ref={stageRef}
        onClick={handleStageBackgroundClick}
        className={`relative w-full aspect-[16/9] rounded-[2rem] overflow-hidden border-2 border-white shadow-[0_8px_0_rgba(21,40,54,0.06),0_22px_40px_-20px_rgba(31,138,91,0.32)] ${config.habitatBgClass} select-none cursor-pointer`}
      >
        {/* Ilustração panorâmica aquarela do habitat */}
        <img
          src={config.habitatImage}
          alt={config.habitatAlt}
          referrerPolicy="no-referrer"
          draggable={false}
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        />

        {/* Tonalidade atmosférica do cenário favorito */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${currentDecTint} transition-all duration-700`}
        />

        {/* Camada ambiental animada (água, raios de sol, borboletas, folhas e decorações) */}
        <svg
          viewBox="0 0 1000 562"
          className="pointer-events-none absolute inset-0 w-full h-full"
          aria-hidden="true"
          preserveAspectRatio="xMidYMid slice"
        >
          {/* Raios suaves de sol entre as árvores */}
          <g className="habitat-sunbeam" opacity="0.22">
            <polygon points="560,0 650,0 510,380 410,380" fill="#FEF08A" />
            <polygon points="710,0 790,0 650,360 570,360" fill="#FEF9C3" />
          </g>

          {/* Água em movimento: riacho da Raposa ou ondinhas do laguinho do Coelho */}
          {isRabbit ? (
            <g fill="none" stroke="#E0F2FE" strokeLinecap="round" opacity="0.88">
              <ellipse cx="835" cy="410" rx="54" ry="15" strokeWidth="2.5" className="habitat-water-flow" />
              <ellipse cx="828" cy="412" rx="30" ry="8" strokeWidth="2" className="habitat-water-flow" style={{ animationDelay: '0.9s' }} />
            </g>
          ) : (
            <g fill="none" stroke="#E0F2FE" strokeLinecap="round">
              <path d="M 855 215 Q 785 245 810 278 Q 885 320 905 375 Q 920 430 855 510 Q 820 538 780 560" strokeWidth="4" className="habitat-water-flow" />
              <path d="M 878 228 Q 815 256 838 286 Q 915 330 935 390 Q 948 445 892 522 Q 860 546 830 560" strokeWidth="3" className="habitat-water-flow" style={{ animationDelay: '1.1s' }} />
            </g>
          )}

          {/* Decoração personalizável da TOCA */}
          {(prefs.bed === 'blue_cushion' || prefs.bed === 'chamomile_cushion') && (
            <ellipse
              cx={isRabbit ? 202 : 185}
              cy={isRabbit ? 392 : 368}
              rx="46"
              ry="14"
              fill={prefs.bed === 'chamomile_cushion' ? '#BAE6FD' : '#38BDF8'}
              stroke="#0B74B8"
              strokeWidth="2.5"
              opacity="0.94"
            />
          )}
          {(prefs.bed === 'sun_blanket' || prefs.bed === 'carrot_blanket') && (
            <path
              d={
                isRabbit
                  ? 'M 155 380 Q 202 368 250 384 Q 236 404 162 400 Z'
                  : 'M 138 358 Q 186 346 236 362 Q 222 382 146 378 Z'
              }
              fill={prefs.bed === 'carrot_blanket' ? '#FB923C' : '#FDE047'}
              stroke={prefs.bed === 'carrot_blanket' ? '#C2410C' : '#CA8A04'}
              strokeWidth="2.5"
              opacity="0.94"
            />
          )}
          {(prefs.bed === 'star_canopy' || prefs.bed === 'daisy_canopy') && (
            <g className="habitat-lantern-glow">
              <path
                d={isRabbit ? 'M 118 228 Q 178 198 238 232' : 'M 122 252 Q 185 220 248 258'}
                fill="none"
                stroke="#FEF08A"
                strokeWidth="2"
              />
              {prefs.bed === 'daisy_canopy' ? (
                <>
                  <circle cx="142" cy="220" r="6" fill="#FFFFFF" stroke="#F59E0B" strokeWidth="1.5" />
                  <circle cx="178" cy="212" r="7" fill="#FFFFFF" stroke="#F59E0B" strokeWidth="1.5" />
                  <circle cx="216" cy="222" r="6" fill="#FFFFFF" stroke="#F59E0B" strokeWidth="1.5" />
                </>
              ) : (
                <>
                  <circle cx="145" cy="242" r="5" fill="#FDE047" />
                  <circle cx="186" cy="233" r="6" fill="#FEF08A" />
                  <circle cx="228" cy="247" r="5" fill="#FDE047" />
                </>
              )}
            </g>
          )}

          {/* Decoração personalizável do JARDIM */}
          {prefs.gardenDecor === 'lavender_border' && (
            <g opacity="0.92">
              {[255, 272, 290, 745, 762].map((lx, i) => (
                <g key={lx} transform={`translate(${lx}, ${385 + (i % 2) * 14})`}>
                  <line x1="0" y1="18" x2="0" y2="-4" stroke="#15803D" strokeWidth="2" strokeLinecap="round" />
                  <ellipse cx="0" cy="-6" rx="4" ry="8" fill="#8B5CF6" />
                  <ellipse cx="-2" cy="-2" rx="3" ry="5" fill="#A78BFA" />
                </g>
              ))}
            </g>
          )}
          {prefs.gardenDecor === 'mushroom_ring' && (
            <g opacity="0.95">
              <g transform="translate(560, 325)">
                <rect x="-3" y="4" width="6" height="10" rx="2" fill="#FEF3C7" />
                <path d="M -11 6 Q 0 -10 11 6 Z" fill="#EF4444" stroke="#991B1B" strokeWidth="1.2" />
                <circle cx="-3" cy="1" r="1.8" fill="#FFFFFF" />
                <circle cx="4" cy="2" r="1.4" fill="#FFFFFF" />
              </g>
              <g transform="translate(625, 312) scale(0.8)">
                <rect x="-3" y="4" width="6" height="10" rx="2" fill="#FEF3C7" />
                <path d="M -11 6 Q 0 -10 11 6 Z" fill="#F59E0B" stroke="#92400E" strokeWidth="1.2" />
                <circle cx="0" cy="0" r="1.8" fill="#FFFFFF" />
              </g>
            </g>
          )}
          {prefs.gardenDecor === 'paper_lanterns' && (
            <g className="habitat-lantern-glow">
              <line x1="250" y1="88" x2="720" y2="96" stroke="#78350F" strokeWidth="1.5" opacity="0.55" />
              {[330, 465, 610].map((lx, i) => (
                <g key={lx} transform={`translate(${lx}, ${92 + i * 2})`}>
                  <line x1="0" y1="0" x2="0" y2="18" stroke="#78350F" strokeWidth="1.4" />
                  <circle cx="0" cy="28" r="18" fill="#FEF08A" opacity="0.28" />
                  <rect x="-9" y="18" width="18" height="20" rx="7" fill="#FB923C" stroke="#9A3412" strokeWidth="1.4" />
                  <rect x="-5" y="21" width="10" height="14" rx="4" fill="#FEF08A" opacity="0.82" />
                </g>
              ))}
            </g>
          )}
          {prefs.gardenDecor === 'bunting_flags' && (
            <g opacity="0.94">
              <path d="M 210 92 Q 500 132 790 88" fill="none" stroke="#78350F" strokeWidth="1.8" />
              {[
                { x: 290, y: 103, c: '#F97316' },
                { x: 350, y: 110, c: '#FACC15' },
                { x: 410, y: 114, c: '#34D399' },
                { x: 470, y: 117, c: '#38BDF8' },
                { x: 530, y: 116, c: '#F472B6' },
                { x: 590, y: 113, c: '#F97316' },
                { x: 650, y: 108, c: '#FACC15' },
                { x: 710, y: 101, c: '#34D399' },
              ].map((fl) => (
                <polygon
                  key={fl.x}
                  points={`${fl.x - 10},${fl.y} ${fl.x + 10},${fl.y} ${fl.x},${fl.y + 20}`}
                  fill={fl.c}
                  stroke="#FFFFFF"
                  strokeWidth="1"
                />
              ))}
            </g>
          )}
          {prefs.gardenDecor === 'wind_chimes' && (
            <g transform="translate(725, 118)" className="habitat-lantern-glow">
              <path d="M -16 0 Q 0 -8 16 0" fill="none" stroke="#0B74B8" strokeWidth="2.5" strokeLinecap="round" />
              <rect x="-11" y="2" width="4" height="28" rx="2" fill="#BAE6FD" stroke="#0284C7" strokeWidth="1" />
              <rect x="-2" y="2" width="4" height="36" rx="2" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1" />
              <rect x="7" y="2" width="4" height="24" rx="2" fill="#BAE6FD" stroke="#0284C7" strokeWidth="1" />
            </g>
          )}
          {prefs.gardenDecor === 'pinwheel' && (
            <g transform="translate(310, 318)">
              <line x1="0" y1="0" x2="0" y2="54" stroke="#78350F" strokeWidth="3" strokeLinecap="round" />
              <g className="habitat-wing">
                <polygon points="0,0 14,-10 4,-20" fill="#38BDF8" />
                <polygon points="0,0 10,14 20,4" fill="#FACC15" />
                <polygon points="0,0 -14,10 -4,20" fill="#34D399" />
                <polygon points="0,0 -10,-14 -20,-4" fill="#FB7185" />
                <circle cx="0" cy="0" r="3.5" fill="#FFFFFF" stroke="#0B74B8" strokeWidth="1" />
              </g>
            </g>
          )}

          {/* Borboletas animadas */}
          <g transform="translate(615, 225)" className="habitat-butterfly-a">
            <g className="habitat-wing">
              <ellipse cx="-6" cy="-3" rx="6" ry="4" fill="#38BDF8" opacity="0.92" />
              <ellipse cx="6" cy="-3" rx="6" ry="4" fill="#0EA5E9" opacity="0.92" />
              <ellipse cx="-4" cy="3" rx="4" ry="3" fill="#BAE6FD" opacity="0.9" />
              <ellipse cx="4" cy="3" rx="4" ry="3" fill="#7DD3FC" opacity="0.9" />
            </g>
            <line x1="0" y1="-5" x2="0" y2="5" stroke="#1E293B" strokeWidth="1.5" strokeLinecap="round" />
          </g>
          <g transform="translate(465, 195)" className="habitat-butterfly-b">
            <g className="habitat-wing">
              <ellipse cx="-5" cy="-2" rx="5.5" ry="3.6" fill="#FBBF24" opacity="0.92" />
              <ellipse cx="5" cy="-2" rx="5.5" ry="3.6" fill="#F59E0B" opacity="0.92" />
            </g>
            <line x1="0" y1="-4" x2="0" y2="4" stroke="#451A03" strokeWidth="1.4" strokeLinecap="round" />
          </g>

          {/* Folha flutuando suavemente na brisa */}
          <ellipse cx="320" cy="110" rx="6" ry="3" fill="#84CC16" opacity="0.78" className="habitat-leaf-drift" />

          {/* Pequena joaninha próxima às flores */}
          <g transform="translate(122, 468)">
            <circle cx="0" cy="0" r="6" fill="#EF4444" stroke="#7F1D1D" strokeWidth="1.2" />
            <circle cx="4.5" cy="-2" r="2.6" fill="#1E293B" />
            <circle cx="-2" cy="-2" r="1.2" fill="#1E293B" />
            <circle cx="-1" cy="2.5" r="1.1" fill="#1E293B" />
          </g>
        </svg>

        {/* Pontos interativos dos cantinhos do habitat */}
        {config.habitatZones.filter((z) => z.id !== config.trailZoneId).map((zone) => {
          const isCurrent = activeZone === zone.id;
          const discovered = prefs.discoveredZones.includes(zone.id);
          return (
            <button
              key={zone.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goToZone(zone.id);
              }}
              style={{
                left: `${zone.hotspotX}%`,
                top: `${zone.hotspotY}%`,
                ...(isCurrent ? { backgroundColor: config.primaryAccent } : {}),
              }}
              aria-label={`Ir para ${zone.label}`}
              className={`habitat-hotspot absolute z-10 min-h-[38px] px-2.5 py-1.5 rounded-full border-2 shadow-md text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer active:scale-95 ${
                isCurrent
                  ? 'text-white border-white scale-105'
                  : discovered
                    ? 'bg-white/92 text-[#152836] border-white hover:bg-[#FFF5EA]'
                    : 'bg-[#FFFBEB]/95 text-[#92400E] border-[#FDE68A]'
              }`}
            >
              {zone.icon === 'moon' && <Moon className="w-3.5 h-3.5 shrink-0" />}
              {zone.icon === 'apple' && <Apple className="w-3.5 h-3.5 shrink-0" />}
              {zone.icon === 'leaf' && <Leaf className="w-3.5 h-3.5 shrink-0" />}
              {zone.icon === 'droplets' && <Droplets className="w-3.5 h-3.5 shrink-0" />}
              {zone.icon === 'wind' && <Wind className="w-3.5 h-3.5 shrink-0" />}
              {zone.icon === 'obstacles' && <Star className="w-3.5 h-3.5 shrink-0" />}
              {zone.icon === 'trail' && <Compass className="w-3.5 h-3.5 shrink-0" />}
              {zone.icon === 'toy' && <ToyIcon toy={prefs.toy} className="w-3.5 h-3.5 shrink-0" />}
              <span className="whitespace-nowrap">{zone.shortLabel}</span>
            </button>
          );
        })}

        {/* MASCOTE ARTICULADO — ancorado pela base exata das patas */}
        {(() => {
          const anchorRight = config.floorAnchor.x;
          const anchorLeft = 100 - anchorRight;
          const ax = foxPos.facing === 'left' ? anchorLeft : anchorRight;
          const ay = config.floorAnchor.y;
          return (
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                left: `${foxPos.x}%`,
                top: `${foxPos.y}%`,
                height: `${config.habitatPetHeightPct}%`,
                aspectRatio: '1 / 1',
                transformOrigin: `${ax}% ${ay}%`,
                transform: `translate(-${ax}%, -${ay}%) scale(${foxPos.scale})`,
                transitionDuration: isMoving
                  ? prefs.calmMode
                    ? '1100ms'
                    : foxAction === 'run'
                      ? '620ms'
                      : '900ms'
                  : '260ms',
              }}
              className="absolute z-20 transition-[left,top,transform] ease-in-out"
            >
              <ArticulatedMascot
                mascotId={config.species}
                image={config.mascotImage}
                name={pet.name}
                mood={foxAction}
                accessory={currentAccessory}
                sizeClass="w-full h-full"
                calmMode={prefs.calmMode}
                facing={foxPos.facing}
                isWet={isWet}
                allowAutonomous={!isMoving && careMode === 'none'}
                onTap={() => {
                  foxAudio.unlock();
                  foxAudio.play('chirp');
                  setFoxAction(isRabbit ? 'ear_twitch' : 'tail_wag');
                  say(`Oi! Eu sou ${pet.name}. Toque em qualquer cantinho para explorarmos!`);
                  scheduleIdle(2200, 'idle');
                }}
                onZoneTap={handleZoneTap}
                onStrokePet={handleStrokePet}
                onAutonomousAction={handleAutonomousAction}
                incomingFood={
                  eatingFoodKey ? (
                    <span
                      className="w-10 h-10 rounded-2xl shadow-lg border-2 border-white flex items-center justify-center"
                      style={{
                        backgroundColor: FOOD_CATALOG[eatingFoodKey].bg,
                        color: FOOD_CATALOG[eatingFoodKey].color,
                      }}
                    >
                      <FoodIcon name={FOOD_CATALOG[eatingFoodKey].iconName} className="w-5 h-5" />
                    </span>
                  ) : null
                }
                careOverlay={
                  careMode !== 'none' ? (
                    <FoxCareOverlay
                      mode={careMode}
                      bathStep={bathStep}
                      toy={prefs.toy}
                      cleanLabel={config.cleanLabel}
                      calmMode={prefs.calmMode}
                      onBathStepChange={handleBathStepChange}
                      onBathComplete={handleBathComplete}
                      onPlayBallHit={handleToyHit}
                      onScrubPulse={(step) => {
                        foxAudio.play(step === 'soap' ? 'soap' : step === 'dry' ? 'dry' : 'water');
                        setFoxAction(step === 'wet' || step === 'rinse' ? 'wet' : 'bath');
                      }}
                    />
                  ) : null
                }
              />
            </div>
          );
        })()}

        {/* Balão de fala acolhedor na base do cenário */}
        {speech && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 max-w-[90%] sm:max-w-md px-4 py-2 rounded-2xl bg-white/95 backdrop-blur-sm border border-[#DCE8F2] shadow-md text-xs sm:text-[13px] font-semibold text-[#152836] text-center animate-soft-pop"
          >
            {speech}
          </div>
        )}
      </div>

      {/* BARRA DE ABAS ORGANIZADA (sem amontoar comandos sobre o habitat) */}
      <div className="saluve-card rounded-3xl overflow-hidden">
        <div className="flex overflow-x-auto border-b border-[#E5EEF5] bg-[#F8FBFE] p-1.5 gap-1">
          {(
            [
              { id: 'care' as const, label: 'Cuidar', Icon: Heart },
              { id: 'play' as const, label: 'Brincar', Icon: CircleDot },
              { id: 'moves' as const, label: 'Movimentos', Icon: Sparkles },
              { id: 'customize' as const, label: 'Personalizar', Icon: Palette },
              { id: 'achievements' as const, label: `Conquistas (${unlockedAchievements}/${achievements.length})`, Icon: Award },
            ]
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                foxAudio.unlock();
                foxAudio.play('click');
                setActiveTab(id);
              }}
              className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer min-h-[42px] ${
                activeTab === id
                  ? 'bg-white text-[#C4550E] shadow-sm border border-[#DCE8F2]'
                  : 'text-[#506575] hover:text-[#152836] border border-transparent'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="p-5 sm:p-6">
          {/* ABA 1: CUIDADOS (Alimentação, Banho 4 etapas, Carinho, Toca/Sono) */}
          {activeTab === 'care' && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <button
                  type="button"
                  onClick={() => goToZone('bath')}
                  className={`saluve-btn-tactile flex items-center justify-center gap-2 px-3 py-3 rounded-2xl border text-xs font-bold cursor-pointer min-h-[46px] ${
                    careMode === 'bath'
                      ? 'bg-[#0B74B8] text-white border-[#0B74B8]'
                      : 'bg-[#E0F2FE] text-[#0369A1] border-[#BAE6FD]'
                  }`}
                >
                  <Droplets className="w-4 h-4" />
                  <span>Banho (4 passos)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCommand('pet', 'Que carinho gostoso! Estou amando!', 2600)}
                  className={`saluve-btn-tactile flex items-center justify-center gap-2 px-3 py-3 rounded-2xl border text-xs font-bold cursor-pointer min-h-[46px] ${
                    foxAction === 'pet'
                      ? 'bg-[#E11D48] text-white border-[#E11D48]'
                      : 'bg-[#FFE4E6] text-[#9F1239] border-[#FECDD3]'
                  }`}
                >
                  <Heart className="w-4 h-4" />
                  <span>Fazer carinho</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (foxAction === 'sleep') {
                      foxAudio.play('wake');
                      setFoxAction('stretch');
                      say('Bom dia! Dormi muito bem na toca.');
                      scheduleIdle(2200, 'idle');
                    } else {
                      goToZone('den');
                    }
                  }}
                  className={`saluve-btn-tactile flex items-center justify-center gap-2 px-3 py-3 rounded-2xl border text-xs font-bold cursor-pointer min-h-[46px] ${
                    foxAction === 'sleep'
                      ? 'bg-[#152836] text-white border-[#152836]'
                      : 'bg-[#F1F5F9] text-[#334155] border-[#CBD5E1]'
                  }`}
                >
                  {foxAction === 'sleep' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                  <span>{foxAction === 'sleep' ? 'Acordar' : 'Ir dormir'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => goToZone(config.streamZoneId)}
                  className={`saluve-btn-tactile flex items-center justify-center gap-2 px-3 py-3 rounded-2xl border text-xs font-bold cursor-pointer min-h-[46px] ${
                    activeZone === config.streamZoneId && foxAction === 'splash'
                      ? 'bg-[#0284C7] text-white border-[#0284C7]'
                      : 'bg-[#F0F9FF] text-[#0369A1] border-[#BAE6FD]'
                  }`}
                >
                  <Wind className="w-4 h-4" />
                  <span>{isRabbit ? 'Ir ao laguinho' : 'Brincar no riacho'}</span>
                </button>
              </div>

              <div>
                <h3 className="font-display text-base font-bold text-[#152836] flex items-center gap-2 mb-3">
                  <Gift className="w-4 h-4 text-[#DC6819]" />
                  Oferecer alimento da mochila
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                  {(Object.keys(FOOD_CATALOG) as FoodKey[]).map((key) => {
                    const food = FOOD_CATALOG[key];
                    const qty = pet.inventory?.[key] || 0;
                    return (
                      <button
                        key={key}
                        type="button"
                        disabled={qty <= 0}
                        onClick={() => handleFeedInsideHabitat(key)}
                        className="saluve-btn-tactile p-3 rounded-2xl border-2 text-left transition-all disabled:opacity-45 disabled:shadow-none cursor-pointer"
                        style={{
                          backgroundColor: qty > 0 ? food.bg : '#F3F7FA',
                          borderColor: qty > 0 ? `${food.color}40` : '#DCE8F2',
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className="w-9 h-9 rounded-xl bg-white flex items-center justify-center shadow-sm"
                            style={{ color: food.color }}
                          >
                            <FoodIcon name={food.iconName} className="w-5 h-5" />
                          </span>
                          <span className="font-display font-bold text-lg tabular-nums text-[#152836]">
                            {qty}
                          </span>
                        </div>
                        <p className="text-[11px] font-bold text-[#152836] mt-2 leading-tight">{food.label}</p>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-[#506575] mt-3">
                  Sem penalidades por ausência: {pet.name} sempre recebe você com carinho e alegria.
                </p>
              </div>
            </div>
          )}

          {/* ABA 2: BRINCAR */}
          {activeTab === 'play' && (
            <div className="space-y-4">
              <p className="text-xs text-[#506575]">
                Escolha um brinquedo e toque diretamente no objeto ao lado de {pet.name} dentro do habitat!
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {config.toys.map((t) => {
                  const unlocked = isItemUnlocked(t, progress);
                  const active = prefs.toy === t.id && careMode === 'play';
                  return (
                    <button
                      key={t.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => {
                        updatePrefs((p) => ({ ...p, toy: t.id }));
                        const playZone =
                          config.habitatZones.find((z) => z.id === config.playZoneId) || defaultZone;
                        setActiveZone(config.playZoneId);
                        discoverZone(config.playZoneId);
                        moveFoxTo(playZone.petX, playZone.petY, playZone.petScale, 'play', 'run', () => {
                          setCareMode('play');
                          foxAudio.play('play');
                          say(`Vamos brincar com ${t.label}! Toque no objeto!`);
                        });
                      }}
                      className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer disabled:opacity-55 ${
                        active
                          ? 'border-[#1F8A5B] bg-[#EFFAF4] shadow-sm'
                          : 'border-[#DCE8F2] bg-white hover:border-[#1F8A5B]/45'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className="w-10 h-10 rounded-xl flex items-center justify-center text-white"
                          style={{ backgroundColor: unlocked ? t.accent : '#94A3B8' }}
                        >
                          {unlocked ? <ToyIcon toy={t.id} className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
                        </span>
                        {active && <Check className="w-4 h-4 text-[#1F8A5B]" />}
                      </div>
                      <p className="font-display font-bold text-sm text-[#152836] mt-2.5">{t.label}</p>
                      <p className="text-[11px] text-[#506575] mt-0.5 leading-snug">
                        {unlocked ? t.description : `Desbloqueia com ${getUnlockRequirementLabel(t)}`}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ABA 3: TODOS OS COMANDOS ARTICULADOS */}
          {activeTab === 'moves' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
              {config.habitatMoves.map((act) => (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => handleCommand(act.id, act.speech)}
                  className={`saluve-btn-tactile px-3 py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer min-h-[44px] ${
                    foxAction === act.id && careMode === 'none'
                      ? 'bg-[#DC6819] text-white border-[#DC6819]'
                      : 'bg-white text-[#152836] border-[#DCE8F2] hover:border-[#DC6819]/45'
                  }`}
                >
                  {act.label}
                </button>
              ))}
            </div>
          )}

          {/* ABA 4: PERSONALIZAÇÃO (Roupas/Lenços/Chapéus, Cama, Jardim, Cenário e Espécie) */}
          {activeTab === 'customize' && (
            <div className="space-y-6">
              <div>
                <p className="text-xs font-bold text-[#152836] mb-2">
                  {isRabbit
                    ? 'Lenços, chapéus e roupas do Coelho'
                    : 'Lenços, chapéus e roupas (o lenço folha verde original permanece preservado)'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {PET_ACCESSORIES.map((acc) => {
                    const rule = config.accessoryUnlocks.find((r) => r.id === acc.id) || {};
                    const unlocked = isItemUnlocked(rule, progress);
                    const selected = currentAccessory === acc.id;
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => onCustomize(acc.id, pet.decoration)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer disabled:opacity-50 min-h-[40px] ${
                          selected
                            ? 'bg-gradient-to-r from-[#0B74B8] to-[#259BE0] border-[#0B74B8] text-white'
                            : 'border-[#DCE8F2] text-[#152836] bg-[#F8FBFE]'
                        }`}
                      >
                        {unlocked ? (
                          <AccessoryIcon name={acc.iconName} className="w-3.5 h-3.5" />
                        ) : (
                          <Lock className="w-3.5 h-3.5" />
                        )}
                        <span>{acc.label}</span>
                        {!unlocked && (
                          <span className="text-[10px] opacity-80">({getUnlockRequirementLabel(rule)})</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <p className="text-xs font-bold text-[#152836] mb-2">Cama e decoração da toca</p>
                  <div className="grid grid-cols-2 gap-2">
                    {config.beds.map((b) => {
                      const unlocked = isItemUnlocked(b, progress);
                      const selected = prefs.bed === b.id;
                      return (
                        <button
                          key={b.id}
                          type="button"
                          disabled={!unlocked}
                          onClick={() => {
                            updatePrefs((p) => ({ ...p, bed: b.id as PetBedId }));
                            goToZone(config.denZoneId);
                          }}
                          className={`p-3 rounded-xl border text-left text-xs transition-all cursor-pointer disabled:opacity-50 ${
                            selected
                              ? 'bg-[#EFFAF4] border-[#1F8A5B] font-bold text-[#152836]'
                              : 'bg-white border-[#DCE8F2] text-[#506575]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-bold text-[#152836]">{b.label}</span>
                            {!unlocked && <Lock className="w-3 h-3 shrink-0" />}
                          </div>
                          <p className="text-[10px] mt-0.5">{unlocked ? b.description : getUnlockRequirementLabel(b)}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-bold text-[#152836] mb-2">Elementos do jardim</p>
                  <div className="grid grid-cols-2 gap-2">
                    {config.gardenDecors.map((g) => {
                      const unlocked = isItemUnlocked(g, progress);
                      const selected = prefs.gardenDecor === g.id;
                      return (
                        <button
                          key={g.id}
                          type="button"
                          disabled={!unlocked}
                          onClick={() => {
                            updatePrefs((p) => ({ ...p, gardenDecor: g.id as PetGardenDecorId }));
                            goToZone(config.gardenZoneId);
                          }}
                          className={`p-3 rounded-xl border text-left text-xs transition-all cursor-pointer disabled:opacity-50 ${
                            selected
                              ? 'bg-[#FFF5EA] border-[#DC6819] font-bold text-[#152836]'
                              : 'bg-white border-[#DCE8F2] text-[#506575]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-bold text-[#152836]">{g.label}</span>
                            {!unlocked && <Lock className="w-3 h-3 shrink-0" />}
                          </div>
                          <p className="text-[10px] mt-0.5">{unlocked ? g.description : getUnlockRequirementLabel(g)}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div>
                <p className="text-xs font-bold text-[#152836] mb-2">Luz e clima do habitat</p>
                <div className="flex flex-wrap gap-2">
                  {PET_DECORATIONS.map((dec) => (
                    <button
                      key={dec.id}
                      type="button"
                      onClick={() => onCustomize(currentAccessory, dec.id)}
                      className={`px-3.5 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer min-h-[40px] ${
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

              <div>
                <p className="text-xs font-bold text-[#152836] mb-2">Trocar companheiro da ilha</p>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {PET_SPECIES_LIST.map((sp) => {
                    const isSelected = sp.id === config.species;
                    return (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={() => onCustomize(currentAccessory, pet.decoration, sp.id)}
                        className={`p-2 rounded-2xl border-2 text-center cursor-pointer flex flex-col items-center ${
                          isSelected
                            ? 'border-[#DC6819] bg-[#FFF4E8]'
                            : 'border-[#DCE8F2] bg-[#F8FBFE] hover:border-[#DC6819]/40'
                        }`}
                      >
                        <AnimatedMascot
                          mascotId={sp.id}
                          image={sp.image}
                          name={sp.label}
                          mood="idle"
                          sizeClass="w-11 h-11"
                          interactive={false}
                          showShadow={false}
                          showAccents={false}
                          allowAutonomous={false}
                        />
                        <span className="text-[10px] font-bold text-[#152836] mt-1 leading-tight">
                          {sp.label.split(' ')[0]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ABA 5: CONQUISTAS E PROGRESSÃO */}
          {activeTab === 'achievements' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#506575]">
                <span>
                  <strong className="text-[#152836]">{unlockedAchievements}</strong> de {achievements.length} conquistas alcançadas ·{' '}
                  <strong className="text-[#152836]">{pet.missionsCompleted}</strong> missões educativas concluídas
                </span>
                <button
                  type="button"
                  onClick={onGoToIsland}
                  className="text-[#0B74B8] font-bold hover:underline cursor-pointer"
                >
                  Ir para missões educativas →
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {achievements.map((ach) => (
                  <div
                    key={ach.id}
                    className={`p-4 rounded-2xl border ${
                      ach.unlocked
                        ? 'bg-[#EFFAF4] border-[#CBEAD9]'
                        : 'bg-[#F8FBFE] border-[#DCE8F2] opacity-75'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                          ach.unlocked ? 'bg-[#1F8A5B] text-white' : 'bg-[#E2E8F0] text-[#64748B]'
                        }`}
                      >
                        {ach.unlocked ? <Star className="w-4 h-4 fill-white" /> : <Smile className="w-4 h-4" />}
                      </span>
                      <span className="text-[10px] font-bold text-[#506575]">
                        {ach.unlocked ? 'Conquistada' : 'Em descoberta'}
                      </span>
                    </div>
                    <p className="font-display font-bold text-sm text-[#152836] mt-2.5">{ach.title}</p>
                    <p className="text-[11px] text-[#506575] mt-0.5 leading-snug">{ach.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
