import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Apple,
  Award,
  BedDouble,
  BookOpen,
  Carrot,
  Check,
  Cherry,
  CircleDot,
  Citrus,
  Compass,
  Crown,
  Droplets,
  Flower2,
  Gamepad2,
  GlassWater,
  Globe,
  Heart,
  Lamp,
  Leaf,
  Lock,
  Minus,
  Moon,
  Palette,
  Ribbon,
  Shirt,
  ShowerHead,
  Smile,
  Sparkles,
  Sprout,
  Star,
  Sun,
  Trees,
  UtensilsCrossed,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import {
  FOOD_CATALOG,
  getStageLabel,
  ISLAND_MISSIONS,
  PET_ACCESSORIES,
  PET_DECORATIONS,
  type AccessoryIconName,
  type FoodIconName,
  type IslandMission,
} from '../../lib/missionsCatalog';
import { foxAudio } from '../../lib/foxAudio';
import { updatePetState } from '../../lib/firestoreService';
import {
  applyCareBoost,
  FOX_WORLD_CONFIG,
  getCareStatusLabel,
  getUnlockRequirementLabel,
  getWellbeingScore,
  isItemUnlocked,
} from '../../lib/foxHabitatCatalog';
import type {
  PetBedId,
  PetLocalPrefs,
  PetRoomDecorId,
  PetRoomId,
  PetRugStyleId,
  PetToyId,
  PetWorldConfig,
} from '../../lib/petWorldTypes';
import { ArticulatedMascot } from '../mascots/ArticulatedMascot';
import { Fox3DPrototype } from './Fox3DPrototype';
import type { ArticulatedAction, FoxHitZone } from '../mascots/rigManifests';
import { FoxCareOverlay, type BathStep } from './FoxCareOverlay';
import { FoxHabitatView } from './FoxHabitatView';
import { FoxMiniGames, type MiniGameId } from './FoxMiniGames';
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

function RoomIcon({ room, className = 'w-4 h-4' }: { room: PetRoomId; className?: string }) {
  switch (room) {
    case 'bedroom':
      return <BedDouble className={className} />;
    case 'kitchen':
      return <UtensilsCrossed className={className} />;
    case 'bathroom':
      return <Droplets className={className} />;
    case 'playroom':
      return <Gamepad2 className={className} />;
    case 'closet':
      return <Shirt className={className} />;
    case 'habitat':
    default:
      return <Trees className={className} />;
  }
}

type ClosetSection = 'outfits' | 'beds' | 'decor' | 'achievements';

interface DraggedFood {
  key: FoodKey;
  x: number;
  y: number;
  overFox: boolean;
}

export interface FoxPetHomeProps {
  ownerUid: string;
  pet: SaluvePet;
  currentAccessory: string;
  config?: PetWorldConfig;
  onFeedPet: (foodKey: FoodKey) => Promise<void>;
  onCustomize: (accessory: string, decoration: string, nextSpecies?: PetSpecies) => Promise<void>;
  onGoToIsland: () => void;
  onStartMission: (mission: IslandMission) => void;
  onCalmModeChange?: (calm: boolean) => void;
}

export function FoxPetHome({
  ownerUid,
  pet,
  currentAccessory,
  config = FOX_WORLD_CONFIG,
  onFeedPet,
  onCustomize,
  onGoToIsland,
  onStartMission,
  onCalmModeChange,
}: FoxPetHomeProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const foxWrapRef = useRef<HTMLDivElement | null>(null);
  const moodTimerRef = useRef<number | null>(null);
  const speechTimerRef = useRef<number | null>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const justFedByDragRef = useRef(false);
  const feedingRef = useRef(false);

  const isRabbit = config.species === 'rabbit';
  const bedroomDef = config.rooms.find((r) => r.id === 'bedroom') || config.rooms[0];
  const bedSleepPos = bedroomDef.bedSleepPos || { x: 24.5, y: 73.5, scale: 0.78 };

  const [prefs, setPrefs] = useState<PetLocalPrefs>(() => config.loadPrefs(ownerUid, pet.patientId));
  const [show3DPreview, setShow3DPreview] = useState(false);
  const [prefsReadyKey, setPrefsReadyKey] = useState<string | null>(null);
  const activePrefsKey = `${ownerUid}::${pet.patientId}`;
  const [room, setRoom] = useState<PetRoomId>(() => prefs.lastRoom || 'playroom');
  const [foxAction, setFoxAction] = useState<ArticulatedAction>(
    prefs.isSleeping ? 'sleep' : 'idle'
  );
  const [foxPos, setFoxPos] = useState<{ x: number; y: number }>(() => {
    const startRoom = prefs.lastRoom || 'playroom';
    if (startRoom === 'bedroom' && prefs.isSleeping) {
      return { x: bedSleepPos.x, y: bedSleepPos.y };
    }
    const def = config.rooms.find((r) => r.id === startRoom) || config.rooms[0];
    return { x: def.petDefaultX, y: def.petDefaultY };
  });
  const [facing, setFacing] = useState<'left' | 'right'>('right');
  const [speech, setSpeech] = useState<string | null>(null);
  const [showAudioPanel, setShowAudioPanel] = useState(false);

  // Room-specific interactive state
  const [eatingFoodKey, setEatingFoodKey] = useState<FoodKey | null>(null);
  const [draggedFood, setDraggedFood] = useState<DraggedFood | null>(null);
  const [careMode, setCareMode] = useState<'none' | 'bath' | 'play'>('none');
  const [bathStep, setBathStep] = useState<BathStep>('wet');
  const [showerOn, setShowerOn] = useState(false);
  const [isWet, setIsWet] = useState(false);
  const [activeMiniGame, setActiveMiniGame] = useState<MiniGameId | null>(null);
  const [closetSection, setClosetSection] = useState<ClosetSection>('outfits');

  const updatePrefs = useCallback(
    (updater: (prev: PetLocalPrefs) => PetLocalPrefs) => {
      setPrefs((prev) => {
        const next = updater(prev);
        config.savePrefs(ownerUid, pet.patientId, next);
        return next;
      });
    },
    [config, ownerUid, pet.patientId]
  );

  useEffect(() => {
    foxAudio.setSpecies(isRabbit ? 'rabbit' : 'fox');
  }, [isRabbit]);

  useEffect(() => {
    setPrefsReadyKey(null);
    const localPrefs = config.loadPrefs(ownerUid, pet.patientId);
    const loaded = pet.careStats
      ? { ...localPrefs, care: pet.careStats }
      : localPrefs;
    const startRoom = loaded.lastRoom || 'playroom';
    const def = config.rooms.find((r) => r.id === startRoom) || config.rooms[0];
    const sleepPt = def.bedSleepPos || bedSleepPos;
    setPrefs(loaded);
    setPrefsReadyKey(activePrefsKey);
    setRoom(startRoom);
    setFoxPos(startRoom === 'bedroom' && loaded.isSleeping ? { x: sleepPt.x, y: sleepPt.y } : { x: def.petDefaultX, y: def.petDefaultY });
    setFoxAction(loaded.isSleeping ? 'sleep' : 'idle');
    setCareMode('none');
    setActiveMiniGame(null);
    onCalmModeChange?.(loaded.calmMode);
  }, [config, ownerUid, pet.patientId, activePrefsKey, onCalmModeChange]);

  useEffect(() => {
    // Só sincroniza depois que as preferências do paciente atualmente aberto
    // foram carregadas; evita gravar os dados do paciente anterior na troca.
    if (prefsReadyKey !== activePrefsKey) return;
    void updatePetState(pet.patientId, { careStats: prefs.care }).catch(() => {
      // A cópia local permanece disponível caso a sincronização esteja temporariamente indisponível.
    });
  }, [prefsReadyKey, activePrefsKey, prefs.care, pet.patientId]);

  useEffect(() => {
    foxAudio.configure({
      enabled: prefs.soundEnabled,
      ambientEnabled: prefs.ambientEnabled,
      volume: prefs.volume,
      calmMode: prefs.calmMode,
    });
  }, [prefs.soundEnabled, prefs.ambientEnabled, prefs.volume, prefs.calmMode]);

  useEffect(() => {
    return () => {
      if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
      if (speechTimerRef.current) window.clearTimeout(speechTimerRef.current);
      foxAudio.stopAmbient();
    };
  }, []);

  const showSpeech = useCallback((msg: string, ms = 3200) => {
    if (speechTimerRef.current) window.clearTimeout(speechTimerRef.current);
    setSpeech(msg);
    speechTimerRef.current = window.setTimeout(() => setSpeech(null), ms);
  }, []);

  const triggerFoxAction = useCallback(
    (action: ArticulatedAction, msg?: string, durationMs = 2400) => {
      if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
      setEatingFoodKey(null);
      setFoxAction(action);
      if (msg) showSpeech(msg, durationMs + 600);
      const persistent = action === 'sleep' || action === 'lie' || action === 'sit' || action === 'rest';
      if (!persistent) {
        moodTimerRef.current = window.setTimeout(() => {
          setFoxAction((curr) => (curr === action ? 'idle' : curr));
        }, durationMs);
      }
    },
    [showSpeech]
  );

  // Switch between the 6 rooms smoothly
  const handleSelectRoom = (nextRoom: PetRoomId) => {
    foxAudio.unlock();
    foxAudio.play('click');
    if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
    setCareMode('none');
    setShowerOn(false);
    setEatingFoodKey(null);
    setDraggedFood(null);
    setActiveMiniGame(null);
    setRoom(nextRoom);
    updatePrefs((prev) => ({ ...prev, lastRoom: nextRoom }));

    const def = config.rooms.find((r) => r.id === nextRoom) || config.rooms[0];
    setFoxPos(
      nextRoom === 'bedroom' && prefs.isSleeping
        ? { x: bedSleepPos.x, y: bedSleepPos.y }
        : { x: def.petDefaultX, y: def.petDefaultY }
    );

    if (nextRoom === 'bedroom' && prefs.isSleeping) {
      setFoxAction('sleep');
      showSpeech(`ZzZ… ${pet.name} está descansando bem quentinho.`, 2600);
    } else {
      const greeting = config.roomGreeting[nextRoom];
      if (nextRoom === 'closet') foxAudio.play('closet');
      if (greeting) triggerFoxAction(greeting.action, greeting.speech, 2800);
    }
  };

  // Call pet from anywhere
  const handleCallFox = () => {
    foxAudio.unlock();
    foxAudio.play('chirp');
    if (prefs.isSleeping) {
      if (room === 'bedroom') {
        setFoxPos({ x: bedroomDef.petDefaultX, y: bedroomDef.petDefaultY });
      }
      updatePrefs((p) => ({ ...p, isSleeping: false, care: applyCareBoost(p.care, { fun: 4 }) }));
      triggerFoxAction('wake', `Oi! Acordei prontinho para você!`, 2400);
      return;
    }
    updatePrefs((p) => ({ ...p, care: applyCareBoost(p.care, { fun: 4 }) }));
    triggerFoxAction('call', `Estou aqui! Que bom que você me chamou!`, 2200);
  };

  // Direct hit-zone interactions (ears, head, scarf, tail, belly)
  const handleZoneTap = (_zone: FoxHitZone, suggested: ArticulatedAction, message: string) => {
    foxAudio.unlock();
    if (suggested === 'tail_wag') foxAudio.play('tail');
    else if (suggested === 'sniff') foxAudio.play('sniff');
    else if (suggested === 'jump' || suggested === 'binky') foxAudio.play('jump');
    else if (suggested === 'celebrate' || suggested === 'ear_twitch') foxAudio.play('chirp');
    else foxAudio.play('pet');

    updatePrefs((p) => ({
      ...p,
      petsGiven: p.petsGiven + 1,
      isSleeping: false,
      care: applyCareBoost(p.care, { fun: 3 }),
    }));
    triggerFoxAction(suggested, message, 2200);
  };

  const handleStrokePet = () => {
    foxAudio.unlock();
    foxAudio.play('pet');
    updatePrefs((p) => ({
      ...p,
      petsGiven: p.petsGiven + 1,
      isSleeping: false,
      care: applyCareBoost(p.care, { fun: 2, rest: 1 }),
    }));
    triggerFoxAction('pet', 'Que carinho gostoso! Estou amando!', 1800);
  };

  // Feeding (click OR drag-and-drop onto mouth!)
  const handleFeedInsideRoom = async (foodKey: FoodKey) => {
    // Impede consumo duplicado por toques rápidos.
    if (feedingRef.current) return;

    const qty = pet.inventory?.[foodKey] || 0;
    if (qty <= 0) {
      showSpeech('Essa frutinha acabou! Conclua uma missão para colher mais.', 2800);
      return;
    }

    feedingRef.current = true;
    foxAudio.unlock();
    foxAudio.play('eat');
    const reaction = config.foodReactions[foodKey];
    setCareMode('none');
    setEatingFoodKey(foodKey);
    setFoxAction('eating');
    showSpeech(`Nham nham… ${FOOD_CATALOG[foodKey].label}!`, 2600);

    try {
      // Só concede os benefícios depois que o alimento for debitado.
      await onFeedPet(foodKey);
      updatePrefs((p) => ({
        ...p,
        isSleeping: false,
        care: applyCareBoost(p.care, { feeding: reaction.feedingBoost, fun: reaction.funBoost }),
      }));

      if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
      moodTimerRef.current = window.setTimeout(() => {
        setEatingFoodKey(null);
        foxAudio.play('eat_happy');
        triggerFoxAction(reaction.action, reaction.speech, 2600);
      }, 1250);
    } catch (error) {
      setEatingFoodKey(null);
      setFoxAction('idle');
      showSpeech('Não consegui concluir a alimentação. Tente novamente.', 3000);
      // A falha já foi comunicada visualmente; mantém a interação estável.
    } finally {
      feedingRef.current = false;
    }
  };

  // Drink fresh water (always available!)
  const handleDrinkWater = () => {
    foxAudio.unlock();
    foxAudio.play('drink');
    setCareMode('none');
    updatePrefs((p) => ({
      ...p,
      isSleeping: false,
      drinksGiven: p.drinksGiven + 1,
      care: applyCareBoost(p.care, { feeding: 8, rest: 3 }),
    }));
    triggerFoxAction('drink', 'Glub glub! Que água fresquinha e gostosa!', 2400);
  };

  // Pointer-based drag-and-drop of foods (works seamlessly on Android touch & desktop mouse!)
  const isPointOverFox = (clientX: number, clientY: number): boolean => {
    const rect = foxWrapRef.current?.getBoundingClientRect();
    if (!rect) return false;
    const pad = 28;
    return (
      clientX >= rect.left - pad &&
      clientX <= rect.right + pad &&
      clientY >= rect.top - pad &&
      clientY <= rect.bottom + pad
    );
  };

  const handleFoodPointerDown = (e: React.PointerEvent<HTMLButtonElement>, key: FoodKey) => {
    const qty = pet.inventory?.[key] || 0;
    if (qty <= 0) return;
    foxAudio.unlock();
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    justFedByDragRef.current = false;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setDraggedFood({
      key,
      x: e.clientX,
      y: e.clientY,
      overFox: isPointOverFox(e.clientX, e.clientY),
    });
  };

  const handleFoodPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!draggedFood) return;
    setDraggedFood((prev) =>
      prev
        ? { ...prev, x: e.clientX, y: e.clientY, overFox: isPointOverFox(e.clientX, e.clientY) }
        : null
    );
  };

  const handleFoodPointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!draggedFood) return;
    const dropKey = draggedFood.key;
    const start = dragStartRef.current;
    const dist = start ? Math.hypot(e.clientX - start.x, e.clientY - start.y) : 0;
    const droppedOnFox = isPointOverFox(e.clientX, e.clientY);
    dragStartRef.current = null;
    setDraggedFood(null);
    if (dist > 14 && droppedOnFox) {
      justFedByDragRef.current = true;
      void handleFeedInsideRoom(dropKey);
    } else if (dist > 14) {
      justFedByDragRef.current = true;
    }
  };

  // Bedroom interactions
  const handleToggleLamp = () => {
    foxAudio.unlock();
    foxAudio.play('lamp');
    updatePrefs((p) => {
      const nextLamp = !p.lampOn;
      showSpeech(
        nextLamp ? 'Luminária acesa! Que luzinha quentinha.' : 'Luz baixinha… clima gostoso para dormir.',
        2400
      );
      return { ...p, lampOn: nextLamp };
    });
  };

  const handleSleepOrWake = (mode: 'lie' | 'sleep' | 'wake') => {
    foxAudio.unlock();
    if (mode === 'lie') {
      foxAudio.play('sleep');
      setFoxPos({ x: bedSleepPos.x, y: Math.min(82, bedSleepPos.y + 0.5) });
      setFacing('right');
      updatePrefs((p) => ({
        ...p,
        isSleeping: false,
        care: applyCareBoost(p.care, { rest: 8 }),
      }));
      triggerFoxAction('lie', 'Que cama macia… deitando para relaxar.', 3000);
      return;
    }
    if (mode === 'sleep') {
      foxAudio.play('sleep');
      setFoxPos({ x: bedSleepPos.x, y: bedSleepPos.y });
      setFacing('right');
      updatePrefs((p) => ({
        ...p,
        lampOn: false,
        isSleeping: true,
        napsTaken: p.napsTaken + 1,
        care: applyCareBoost(p.care, { rest: 18 }),
      }));
      triggerFoxAction('sleep', 'Boa noite… ZzZ, respirando bem calminho.', 3200);
      return;
    }
    foxAudio.play('wake');
    setFoxPos({ x: bedroomDef.petDefaultX, y: bedroomDef.petDefaultY });
    updatePrefs((p) => ({
      ...p,
      lampOn: true,
      isSleeping: false,
      care: applyCareBoost(p.care, { rest: 10, fun: 4 }),
    }));
    triggerFoxAction('wake', 'Bom dia! Tudo descansado e pronto para brincar!', 2400);
  };

  // Bathroom interactions
  const startBath = () => {
    const bathRoom = config.rooms.find((r) => r.id === 'bathroom') || config.rooms[0];
    foxAudio.unlock();
    foxAudio.play('water');
    setCareMode('bath');
    setBathStep('wet');
    setIsWet(true);
    setShowerOn(true);
    setFoxPos({ x: bathRoom.petDefaultX, y: bathRoom.petDefaultY });
    setFoxAction('wet');
    showSpeech('Primeiro vamos molhar a pelagem! Arraste a água ou use o botão rápido.', 3400);
  };

  const handleToggleShower = () => {
    foxAudio.unlock();
    foxAudio.play('water');
    setShowerOn((prev) => {
      const next = !prev;
      if (next) {
        setIsWet(true);
        triggerFoxAction('wet', 'Chuveirinho morninho que delícia!', 2400);
      } else {
        showSpeech('Chuveiro desligado! Agora pode secar ou sacudir!', 2200);
      }
      return next;
    });
  };

  const handleShakeBody = () => {
    foxAudio.unlock();
    foxAudio.play('shake');
    setIsWet(false);
    setShowerOn(false);
    updatePrefs((p) => ({
      ...p,
      care: applyCareBoost(p.care, { hygiene: 8, fun: 6 }),
    }));
    triggerFoxAction('shake', 'Vuuush! Sacudindo toda a água da pelagem!', 2100);
  };

  // Playroom toy activation
  const handlePickToy = (toy: PetToyId) => {
    foxAudio.unlock();
    foxAudio.play('play');
    updatePrefs((p) => ({ ...p, toy, isSleeping: false, care: applyCareBoost(p.care, { fun: 5 }) }));
    setCareMode('play');
    setActiveMiniGame(null);
    setFoxAction('play');
    showSpeech(config.toyPrompts[toy] || 'Vamos brincar!', 2800);
  };

  const handleMiniGameComplete = (_game: MiniGameId, bonusFun: number) => {
    updatePrefs((p) => ({
      ...p,
      miniGamesWon: p.miniGamesWon + 1,
      care: applyCareBoost(p.care, { fun: bonusFun }),
    }));
  };

  const handleAutonomous = useCallback(
    (action: ArticulatedAction) => {
      if (room === 'bedroom' && prefs.isSleeping) return;
      const custom = config.autonomousMessages[action];
      if (custom) {
        showSpeech(custom, 2200);
        return;
      }
      if (action === 'yawn') showSpeech('Haa… que gostoso dar uma espreguiçadinha.', 2200);
      if (action === 'stretch') showSpeech('Espreguiçando as patinhas!', 2200);
      if (action === 'curious') showSpeech('Hmm, o que será que tem ali?', 2200);
    },
    [config.autonomousMessages, room, prefs.isSleeping, showSpeech]
  );

  // Outdoor habitat view with room return bar
  if (room === 'habitat') {
    return (
      <div className="space-y-4">
        <div className="saluve-card rounded-2xl p-2 flex items-center gap-1.5 overflow-x-auto">
          {config.rooms.map((r) => {
            const active = room === r.id;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => handleSelectRoom(r.id)}
                className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                  active
                    ? 'bg-[#1F8A5B] text-white shadow-sm'
                    : 'bg-[#F8FBFE] text-[#506575] hover:text-[#152836]'
                }`}
              >
                <RoomIcon room={r.id} className="w-4 h-4 shrink-0" />
                <span>{r.shortLabel}</span>
              </button>
            );
          })}
        </div>
        <FoxHabitatView
          ownerUid={ownerUid}
          pet={pet}
          currentAccessory={currentAccessory}
          config={config}
          onFeedPet={onFeedPet}
          onCustomize={onCustomize}
          onGoToIsland={onGoToIsland}
          onCalmModeChange={(calm) => {
            updatePrefs((p) => ({ ...p, calmMode: calm }));
            onCalmModeChange?.(calm);
          }}
        />
      </div>
    );
  }

  const activeRoomDef = config.rooms.find((r) => r.id === room) || config.rooms[0];
  const progress = {
    stage: pet.stage,
    missionsCompleted: pet.missionsCompleted || 0,
    feedsCount: pet.feedsCount || 0,
  };
  const roomDecorDef = config.roomDecors.find((d) => d.id === prefs.roomDecor) || config.roomDecors[0];
  const rugDef = config.rugStyles.find((r) => r.id === prefs.rugStyle) || config.rugStyles[0];
  const bedDef = config.beds.find((b) => b.id === prefs.bed) || config.beds[0];
  const wellbeing = getWellbeingScore(prefs.care);
  const achievements = config.computeAchievements(progress, prefs);
  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const totalFoods = Object.values(pet.inventory || {}).reduce((acc, n) => acc + (Number(n) || 0), 0);
  const xpPercent = Math.min(100, (pet.xp || 0) % 100 || (pet.xp >= 260 ? 100 : 12));

  const careBars = [
    { id: 'feeding', label: 'Alimentação', value: prefs.care.feeding, color: '#DC6819', Icon: Apple },
    { id: 'hygiene', label: 'Higiene', value: prefs.care.hygiene, color: '#0B74B8', Icon: Droplets },
    { id: 'rest', label: 'Descanso', value: prefs.care.rest, color: '#6366F1', Icon: Moon },
    { id: 'fun', label: 'Diversão', value: prefs.care.fun, color: '#1F8A5B', Icon: Smile },
    { id: 'wellbeing', label: 'Bem-estar', value: wellbeing, color: '#C98500', Icon: Heart },
  ];

  const isNightBedroom = room === 'bedroom' && !prefs.lampOn;
  const isOnBed = room === 'bedroom' && foxPos.x < 35;
  const activeFoxScale = isOnBed ? bedSleepPos.scale : activeRoomDef.petScale;
  const anchorRight = config.floorAnchor.x;
  const anchorXPct = `${facing === 'left' ? 100 - anchorRight : anchorRight}%`;
  const anchorYPct = `${config.floorAnchor.y}%`;
  const lampPos = bedroomDef.lampPos || { x: 47.5, y: 53 };
  const bedButtonPos = bedroomDef.bedButtonPos || { x: 24, y: 60 };
  const waterPitcherPos = activeRoomDef.waterPitcherPos || { x: 89.5, y: 61 };
  const showerheadPos = activeRoomDef.showerheadPos || { x: 28, y: 14 };
  const showerStreamBox = activeRoomDef.showerStreamBox || { left: 24, top: 18, width: 10, height: 40 };

  return (
    <div className="space-y-4 animate-soft-pop">
      {/* 1. COMPACT NON-PUNITIVE CARE BAR + AUDIO / CALM / CALL */}
      <div className="saluve-card rounded-3xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#506575]">
              <span className="font-display font-bold text-sm text-[#152836]">{pet.name}</span>
              <span aria-hidden="true">·</span>
              <span>{getStageLabel(pet.stage)}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Nível {pet.stage}/5</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{unlockedCount}/{achievements.length} conquistas</span>
            </div>
            <div className="mt-1.5 flex items-center gap-2 max-w-xs">
              <div className="flex-1 h-2 rounded-full bg-[#EDF3F8] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#DC6819] to-[#FFC938] transition-all duration-300"
                  style={{ width: `${xpPercent}%` }}
                />
              </div>
              <span className="text-[11px] font-bold text-[#C4550E] tabular-nums">{pet.xp || 0} XP</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleCallFox}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#FFF3E8] border border-[#DC6819]/30 text-[#C4550E] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Heart className="w-3.5 h-3.5" />
              Chamar
            </button>
            <button
              type="button"
              onClick={() => {
                const next = !prefs.calmMode;
                updatePrefs((p) => ({ ...p, calmMode: next }));
                onCalmModeChange?.(next);
              }}
              className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                prefs.calmMode
                  ? 'bg-[#1F8A5B] border-[#1F8A5B] text-white'
                  : 'bg-[#F8FBFE] border-[#DCE8F2] text-[#506575]'
              }`}
            >
              <Wind className="w-3.5 h-3.5" />
              {prefs.calmMode ? 'Calmo ativo' : 'Modo calmo'}
            </button>
            <button
              type="button"
              onClick={() => setShowAudioPanel((v) => !v)}
              aria-label="Ajustes de som"
              className="min-h-[40px] min-w-[40px] rounded-xl border border-[#DCE8F2] bg-[#F8FBFE] text-[#152836] inline-flex items-center justify-center cursor-pointer"
            >
              {prefs.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onGoToIsland}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#152836] text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5" />
              Ilha
            </button>
          </div>
        </div>

        {/* 5 Playful Non-Punitive Care Indicators */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-2 border-t border-[#E9F1F7]">
          {careBars.map(({ id, label, value, color, Icon }) => (
            <div key={id} className="space-y-1">
              <div className="flex items-center justify-between gap-1 text-[11px]">
                <span className="inline-flex items-center gap-1 font-semibold text-[#152836] truncate">
                  <Icon className="w-3.5 h-3.5 shrink-0" style={{ color }} />
                  <span className="truncate">{label}</span>
                </span>
                <span className="tabular-nums font-bold text-[#506575]">{value}%</span>
              </div>
              <div className="h-2 rounded-full bg-[#EDF3F8] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${value}%`, backgroundColor: color }}
                />
              </div>
              <p className="text-[10px] text-[#506575]">{getCareStatusLabel(value)}</p>
            </div>
          ))}
        </div>

        {showAudioPanel && (
          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#E9F1F7] text-xs">
            <button
              type="button"
              onClick={() => updatePrefs((p) => ({ ...p, soundEnabled: !p.soundEnabled }))}
              className={`px-3 py-1.5 rounded-lg border font-bold cursor-pointer ${
                prefs.soundEnabled
                  ? 'bg-[#EFFAF4] border-[#CBEAD9] text-[#16794E]'
                  : 'bg-[#F8FBFE] border-[#DCE8F2] text-[#506575]'
              }`}
            >
              {prefs.soundEnabled ? 'Efeitos ligados' : 'Efeitos mudos'}
            </button>
            <button
              type="button"
              onClick={() => updatePrefs((p) => ({ ...p, ambientEnabled: !p.ambientEnabled }))}
              className={`px-3 py-1.5 rounded-lg border font-bold cursor-pointer ${
                prefs.ambientEnabled
                  ? 'bg-[#E0F2FE] border-[#BAE6FD] text-[#0369A1]'
                  : 'bg-[#F8FBFE] border-[#DCE8F2] text-[#506575]'
              }`}
            >
              {prefs.ambientEnabled ? 'Brisa ativa' : 'Brisa desligada'}
            </button>
            <label className="flex items-center gap-2 text-[#506575] font-medium">
              Volume
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={prefs.volume}
                onChange={(e) => updatePrefs((p) => ({ ...p, volume: Number(e.target.value) }))}
                className="accent-[#DC6819]"
              />
            </label>
          </div>
        )}
      </div>

      {/* 2. 6-ROOM NAVIGATION BAR (Pou-style room switcher) */}
      <div className="saluve-card rounded-2xl p-2 flex items-center gap-1.5 overflow-x-auto">
        {config.rooms.map((r) => {
          const active = room === r.id;
          return (
            <button
              key={r.id}
              type="button"
              onClick={() => handleSelectRoom(r.id)}
              className={`min-h-[44px] flex-1 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                active
                  ? 'text-white shadow-sm'
                  : 'bg-[#F8FBFE] text-[#506575] hover:text-[#152836]'
              }`}
              style={active ? { backgroundColor: r.accent } : undefined}
            >
              <RoomIcon room={r.id} className="w-4 h-4 shrink-0" />
              <span>{r.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* 3. INTERACTIVE ROOM STAGE */}
      <div
        ref={stageRef}
        key={room}
        className="fox-room-enter relative rounded-[2rem] overflow-hidden border-2 border-white shadow-[0_8px_0_rgba(21,40,54,0.06),0_20px_40px_-20px_rgba(21,40,54,0.28)] bg-[#F7F1E5] aspect-[16/9]"
      >
        <img
          src={activeRoomDef.image}
          alt={activeRoomDef.label}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover select-none"
        />

        {/* Subtle mood overlay chosen in Closet */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 bg-gradient-to-br transition-all duration-500 ${roomDecorDef.overlayClass}`}
        />

        {/* Night mood overlay in Bedroom when bedside lamp is turned off */}
        {isNightBedroom && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0F172A]/62 via-[#1E293B]/42 to-[#0F172A]/48 transition-opacity duration-500"
          >
            <svg viewBox="0 0 100 56.25" className="w-full h-full">
              <circle cx="72" cy="14" r="0.6" fill="#FEF3C7" opacity="0.9" />
              <circle cx="79" cy="19" r="0.45" fill="#FDE68A" opacity="0.85" />
              <circle cx="84" cy="12" r="0.55" fill="#FFFFFF" opacity="0.8" />
              <circle cx="67" cy="21" r="0.4" fill="#FEF3C7" opacity="0.7" />
              <circle cx="48" cy="11" r="0.45" fill="#FFFFFF" opacity="0.65" />
            </svg>
          </div>
        )}

        {/* Warm lamp glow in Bedroom when lamp is ON */}
        {room === 'bedroom' && prefs.lampOn && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-[#FDE68A]/45 blur-2xl fox-lamp-glow"
            style={{ left: `${lampPos.x}%`, top: `${lampPos.y}%`, transform: 'translate(-50%, -50%)' }}
          />
        )}

        {/* Custom rug tint ring subtly placed under the mascot's paws in rooms with a rug */}
        {prefs.rugStyle !== 'cream' && (activeRoomDef.showRugTint ?? room !== 'kitchen') && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -translate-x-1/2 w-[38%] h-[15%] rounded-[100%] border-2 opacity-45 transition-colors duration-300"
            style={{
              left: `${activeRoomDef.petDefaultX}%`,
              bottom: '4%',
              backgroundColor: rugDef.color,
              borderColor: rugDef.border,
            }}
          />
        )}

        {/* Custom bed blanket tint badge on Bedroom bed */}
        {room === 'bedroom' && (
          <button
            type="button"
            onClick={() => handleSleepOrWake(prefs.isSleeping ? 'wake' : 'sleep')}
            aria-label="Tocar na cama para deitar ou acordar"
            title={prefs.isSleeping ? 'Tocar para acordar' : 'Tocar para dormir na cama'}
            style={{ left: `${bedButtonPos.x}%`, top: `${bedButtonPos.y}%` }}
            className="absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl bg-white/90 hover:bg-white text-[10px] sm:text-[11px] font-bold text-[#152836] shadow border border-white/80 cursor-pointer transition-transform hover:scale-105 z-20"
          >
            <span className="inline-flex items-center gap-1">
              <BedDouble className="w-3.5 h-3.5" style={{ color: bedDef.accent }} />
              {prefs.isSleeping ? 'Acordar' : 'Dormir'}
            </span>
          </button>
        )}

        {/* Bedroom Lamp Hotspot */}
        {room === 'bedroom' && (
          <button
            type="button"
            onClick={handleToggleLamp}
            aria-label={prefs.lampOn ? 'Apagar luminária' : 'Acender luminária'}
            style={{ left: `${lampPos.x}%`, top: `${lampPos.y}%` }}
            className="absolute -translate-x-1/2 -translate-y-1/2 min-w-[38px] min-h-[38px] sm:min-w-[44px] sm:min-h-[44px] rounded-full bg-white/85 hover:bg-white border border-white shadow flex items-center justify-center cursor-pointer transition-transform hover:scale-105 z-20"
          >
            <Lamp className={`w-4 h-4 ${prefs.lampOn ? 'text-[#C98500]' : 'text-[#506575]'}`} />
          </button>
        )}

        {/* Kitchen water pitcher hotspot */}
        {room === 'kitchen' && (
          <button
            type="button"
            onClick={handleDrinkWater}
            aria-label="Dar água fresquinha"
            style={{ left: `${waterPitcherPos.x}%`, top: `${waterPitcherPos.y}%` }}
            className="absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl bg-[#E0F2FE]/95 hover:bg-[#BAE6FD] text-[#0369A1] text-[10px] sm:text-[11px] font-bold shadow border border-white inline-flex items-center gap-1 cursor-pointer transition-transform hover:scale-105 z-20"
          >
            <GlassWater className="w-3.5 h-3.5" />
            Água
          </button>
        )}

        {/* Bathroom Showerhead & Tub Hotspots + animated rainfall stream */}
        {room === 'bathroom' && (
          <>
            <button
              type="button"
              onClick={handleToggleShower}
              aria-label={showerOn ? 'Desligar chuveiro' : 'Ligar chuveiro'}
              style={{ left: `${showerheadPos.x}%`, top: `${showerheadPos.y}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl text-[10px] sm:text-[11px] font-bold shadow border border-white inline-flex items-center gap-1 cursor-pointer transition-transform hover:scale-105 z-20 ${
                showerOn ? 'bg-[#0B74B8] text-white' : 'bg-white/92 text-[#0369A1]'
              }`}
            >
              <ShowerHead className="w-3.5 h-3.5" />
              {showerOn ? 'Desligar' : 'Chuveiro'}
            </button>

            {showerOn && !prefs.calmMode && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute overflow-hidden"
                style={{
                  left: `${showerStreamBox.left}%`,
                  top: `${showerStreamBox.top}%`,
                  width: `${showerStreamBox.width}%`,
                  height: `${showerStreamBox.height}%`,
                }}
              >
                {[12, 32, 52, 72, 88].map((leftPct, i) => (
                  <span
                    key={leftPct}
                    className="absolute w-1 h-4 rounded-full bg-[#38BDF8]/80 fox-shower-drop"
                    style={{ left: `${leftPct}%`, animationDelay: `${i * 0.16}s` }}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {/* Quiet room caption in top-left corner */}
        <div className="pointer-events-none absolute top-3 left-3 sm:top-4 sm:left-4 px-3 py-1.5 rounded-xl bg-white/88 backdrop-blur-sm shadow-sm text-xs font-bold text-[#152836]">
          {activeRoomDef.label}
        </div>

        {/* Speech bubble cleanly above mascot */}
        {speech && (
          <div className="pointer-events-none absolute top-3 right-3 sm:top-4 sm:right-4 max-w-[230px] sm:max-w-xs px-3.5 py-2 rounded-2xl bg-white/95 backdrop-blur-sm border border-[#DCE8F2] shadow-md text-xs font-semibold text-[#152836] animate-soft-pop z-30">
            {speech}
          </div>
        )}

        {!isRabbit && (
          <button
            type="button"
            onClick={() => setShow3DPreview((value) => !value)}
            aria-pressed={show3DPreview}
            className="absolute right-3 top-12 z-30 rounded-xl border border-white/90 bg-white/95 px-3 py-2 text-[11px] font-bold text-[#24563A] shadow-md"
          >
            {show3DPreview ? 'Ver mascote 2D' : 'Testar Raposa 3D'}
          </button>
        )}

        {/* CENTERPIECE: ARTICULATED MASCOT ANCHORED AT EXACT PAW BASELINE */}
        <div
          ref={foxWrapRef}
          className="absolute transition-[left,top,transform] duration-500 ease-out z-10"
          style={{
            left: `${foxPos.x}%`,
            top: `${foxPos.y}%`,
            height: `${activeRoomDef.petHeightPct}%`,
            aspectRatio: '1 / 1',
            transformOrigin: `${anchorXPct} ${anchorYPct}`,
            transform: `translate(-${anchorXPct}, -${anchorYPct}) scale(${activeFoxScale})`,
          }}
        >
          {show3DPreview && !isRabbit && careMode === 'none' ? (
            <Fox3DPrototype
              name={pet.name}
              mood={foxAction}
              onTap={() => handleZoneTap('head', 'call', `Oi! Adoro estar com você em ${activeRoomDef.label}!`)}
            />
          ) : (
          <ArticulatedMascot
            mascotId={config.species}
            image={config.mascotImage}
            name={pet.name}
            mood={foxAction}
            accessory={currentAccessory}
            sizeClass="w-full h-full"
            calmMode={prefs.calmMode}
            facing={facing}
            isWet={isWet}
            dropHighlight={Boolean(draggedFood?.overFox)}
            onTap={() => handleZoneTap('head', 'call', `Oi! Adoro estar com você em ${activeRoomDef.label}!`)}
            onZoneTap={handleZoneTap}
            onStrokePet={handleStrokePet}
            onAutonomousAction={handleAutonomous}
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
            incomingCup={
              <span className="w-10 h-10 rounded-xl bg-[#E0F2FE] border-2 border-white shadow-md flex items-center justify-center text-[#0284C7]">
                <GlassWater className="w-5 h-5" />
              </span>
            }
            careOverlay={
              careMode !== 'none' ? (
                <FoxCareOverlay
                  mode={careMode}
                  bathStep={bathStep}
                  toy={prefs.toy}
                  cleanLabel={config.cleanLabel}
                  calmMode={prefs.calmMode}
                  onBathStepChange={(step) => {
                    setBathStep(step);
                    if (step === 'soap') {
                      foxAudio.play('soap');
                      setFoxAction('bath');
                      showSpeech('Espuma fofinha! Arraste para ensaboar!', 2400);
                    }
                    if (step === 'rinse') {
                      foxAudio.play('rinse');
                      setFoxAction('wet');
                      showSpeech('Agora enxágue toda a espuma!', 2400);
                    }
                    if (step === 'dry') {
                      foxAudio.play('dry');
                      setFoxAction('bath');
                      showSpeech('Passe a toalha quentinha para secar!', 2400);
                    }
                  }}
                  onBathComplete={() => {
                    foxAudio.play('celebrate');
                    setIsWet(false);
                    setShowerOn(false);
                    updatePrefs((p) => ({
                      ...p,
                      bathsCompleted: p.bathsCompleted + 1,
                      care: applyCareBoost(p.care, { hygiene: 22, fun: 6 }),
                    }));
                    triggerFoxAction('shake', `${config.cleanLabel} Que banho bom!`, 2400);
                    window.setTimeout(() => setCareMode('none'), 2200);
                  }}
                  onPlayBallHit={(toy) => {
                    foxAudio.play('play');
                    updatePrefs((p) => ({
                      ...p,
                      playSessions: p.playSessions + 1,
                      care: applyCareBoost(p.care, { fun: 6 }),
                    }));
                    triggerFoxAction(
                      'binky',
                      config.toyHitLines[toy] || 'Peguei! Que brincadeira legal!',
                      950
                    );
                  }}
                  onScrubPulse={(step) => {
                    if (step === 'wet' || step === 'rinse') foxAudio.play('water');
                    else if (step === 'soap') foxAudio.play('soap');
                    else foxAudio.play('dry');
                    setFoxAction(step === 'wet' || step === 'rinse' ? 'wet' : 'bath');
                  }}
                />
              ) : null
            }
          />
          )}
        </div>

        {/* Tiny gentle hint in bottom center */}
        <div className="pointer-events-none hidden sm:flex absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-xl bg-white/84 backdrop-blur-sm text-[11px] font-medium text-[#506575]">
          {room === 'kitchen' ? config.kitchenHint : config.stageHint}
        </div>
      </div>

      {/* Floating dragged food chip following pointer/finger */}
      {draggedFood && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 w-14 h-14 rounded-2xl shadow-xl border-2 border-white flex items-center justify-center scale-110"
          style={{
            left: draggedFood.x,
            top: draggedFood.y,
            backgroundColor: FOOD_CATALOG[draggedFood.key].bg,
            color: FOOD_CATALOG[draggedFood.key].color,
          }}
        >
          <FoodIcon name={FOOD_CATALOG[draggedFood.key].iconName} className="w-7 h-7" />
        </div>
      )}

      {/* 4. ROOM-SPECIFIC FUNCTIONAL ACTION PANEL */}
      <div className="saluve-card rounded-3xl p-4 sm:p-5 space-y-4">
        {/* --- QUARTO --- */}
        {room === 'bedroom' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#152836]">Cuidados do quarto · {bedDef.label}</p>
              <span className="text-xs text-[#506575]">
                Luminária: {prefs.lampOn ? 'Acesa' : 'Apagada'}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              <button
                type="button"
                onClick={() => handleSleepOrWake('lie')}
                className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  foxAction === 'lie'
                    ? 'bg-[#6366F1] border-[#6366F1] text-white'
                    : 'bg-[#F8FBFE] border-[#DCE8F2] text-[#152836]'
                }`}
              >
                <BedDouble className="w-4 h-4" />
                Deitar
              </button>
              <button
                type="button"
                onClick={() => handleSleepOrWake(prefs.isSleeping ? 'wake' : 'sleep')}
                className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  prefs.isSleeping
                    ? 'bg-[#1F8A5B] border-[#1F8A5B] text-white'
                    : 'bg-[#152836] border-[#152836] text-white'
                }`}
              >
                {prefs.isSleeping ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                {prefs.isSleeping ? 'Acordar' : 'Dormir'}
              </button>
              <button
                type="button"
                onClick={handleToggleLamp}
                className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  prefs.lampOn
                    ? 'bg-[#FEF3C7] border-[#FCD34D] text-[#92400E]'
                    : 'bg-[#F8FBFE] border-[#DCE8F2] text-[#152836]'
                }`}
              >
                <Lamp className="w-4 h-4" />
                Luminária
              </button>
              <button
                type="button"
                onClick={() => triggerFoxAction('yawn', 'Haa… um bocejo bem gostoso!', 2600)}
                className="min-h-[44px] px-3 py-2 rounded-xl border border-[#DCE8F2] bg-[#F8FBFE] text-xs font-bold text-[#152836] cursor-pointer"
              >
                Bocejar
              </button>
              <button
                type="button"
                onClick={() => triggerFoxAction('stretch', 'Espreguiçando as patinhas com calma!', 2600)}
                className="min-h-[44px] px-3 py-2 rounded-xl border border-[#DCE8F2] bg-[#F8FBFE] text-xs font-bold text-[#152836] cursor-pointer"
              >
                Espreguiçar
              </button>
            </div>
          </div>
        )}

        {/* --- COZINHA --- */}
        {room === 'kitchen' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#152836]">
                Despensa e geladeira · {totalFoods} alimento(s)
              </p>
              <button
                type="button"
                onClick={handleDrinkWater}
                className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#E0F2FE] border border-[#BAE6FD] text-[#0369A1] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <GlassWater className="w-4 h-4" />
                Dar água fresca
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {(Object.keys(FOOD_CATALOG) as FoodKey[]).map((key) => {
                const food = FOOD_CATALOG[key];
                const qty = pet.inventory?.[key] || 0;
                return (
                  <button
                    key={key}
                    type="button"
                    disabled={qty <= 0}
                    onPointerDown={(e) => handleFoodPointerDown(e, key)}
                    onPointerMove={handleFoodPointerMove}
                    onPointerUp={handleFoodPointerUp}
                    onPointerCancel={() => setDraggedFood(null)}
                    onClick={() => {
                      if (justFedByDragRef.current) {
                        justFedByDragRef.current = false;
                        return;
                      }
                      void handleFeedInsideRoom(key);
                    }}
                    style={{
                      touchAction: 'none',
                      backgroundColor: qty > 0 ? food.bg : '#F3F7FA',
                      borderColor: qty > 0 ? `${food.color}40` : '#DCE8F2',
                    }}
                    className="p-3 rounded-2xl border-2 text-left transition-all disabled:opacity-45 cursor-grab active:cursor-grabbing"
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
                    <p className="text-[11px] font-bold text-[#152836] mt-2 truncate">{food.label}</p>
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-[#506575]">
              Dica: arraste um alimento direto até a boca de {pet.name} ou dê um toque rápido. Cada
              comida gera uma reação diferente!
            </p>
          </div>
        )}

        {/* --- BANHEIRO --- */}
        {room === 'bathroom' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#152836]">
                Rotina de banho em 4 etapas (Molhar → Ensaboar → Enxaguar → Secar)
              </p>
              <span className="text-xs text-[#506575] tabular-nums">
                {prefs.bathsCompleted} banho(s) completo(s)
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <button
                type="button"
                onClick={careMode === 'bath' ? () => setCareMode('none') : startBath}
                className={`min-h-[46px] px-4 py-2 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  careMode === 'bath'
                    ? 'bg-[#0B74B8] border-[#0B74B8] text-white'
                    : 'bg-[#E0F2FE] border-[#BAE6FD] text-[#0369A1]'
                }`}
              >
                <Droplets className="w-4 h-4" />
                {careMode === 'bath' ? 'Fechar banho' : 'Iniciar banho'}
              </button>
              <button
                type="button"
                onClick={handleToggleShower}
                className={`min-h-[46px] px-4 py-2 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  showerOn
                    ? 'bg-[#0284C7] border-[#0284C7] text-white'
                    : 'bg-[#F8FBFE] border-[#DCE8F2] text-[#152836]'
                }`}
              >
                <ShowerHead className="w-4 h-4" />
                {showerOn ? 'Desligar ducha' : 'Ligar chuveiro'}
              </button>
              <button
                type="button"
                onClick={handleShakeBody}
                className="min-h-[46px] px-4 py-2 rounded-xl border border-[#DCE8F2] bg-[#F8FBFE] text-xs font-bold text-[#152836] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Wind className="w-4 h-4 text-[#0B74B8]" />
                Sacudir pelo
              </button>
              <button
                type="button"
                onClick={() => triggerFoxAction('splash', 'Tchibum! Que água fresquinha!', 2200)}
                className="min-h-[46px] px-4 py-2 rounded-xl border border-[#DCE8F2] bg-[#F8FBFE] text-xs font-bold text-[#152836] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[#0B74B8]" />
                Respingar água
              </button>
            </div>
          </div>
        )}

        {/* --- SALA DE BRINCADEIRAS --- */}
        {room === 'playroom' && (
          <div className="space-y-4">
            {/* Toys */}
            <div className="space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <p className="text-xs font-bold text-[#152836]">Brinquedos e ações</p>
                <div className="flex flex-wrap items-center gap-1.5">
                  {config.playroomQuickMoves.map((act) => {
                    const isActive = foxAction === act.id && careMode === 'none';
                    return (
                      <button
                        key={act.id}
                        type="button"
                        onClick={() => {
                          foxAudio.unlock();
                          if (act.id === 'walk') foxAudio.play('step');
                          else if (act.id === 'run') foxAudio.play('run');
                          else if (act.id === 'jump' || act.id === 'binky') foxAudio.play('jump');
                          else if (act.id === 'sniff') foxAudio.play('sniff');
                          else if (act.id === 'sleep') foxAudio.play('sleep');
                          else if (act.id === 'shy') foxAudio.play('pet');
                          else foxAudio.play('chirp');
                          triggerFoxAction(
                            act.id,
                            act.id === 'shy'
                              ? 'Huum… baixei as orelhinhas devagarinho.'
                              : act.id === 'surprise'
                                ? 'Opa! As orelhas ficaram bem em pé!'
                                : act.id === 'sleep'
                                  ? 'Hora de fechar os olhos um pouquinho… ZzZ'
                                  : `${act.label}! Vamos lá!`,
                            2400
                          );
                        }}
                        className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-all cursor-pointer ${
                          isActive
                            ? 'text-white shadow-sm border-transparent'
                            : 'bg-[#F8FBFE] border-[#DCE8F2] text-[#506575] hover:text-[#152836]'
                        }`}
                        style={isActive ? { backgroundColor: config.primaryAccent } : undefined}
                      >
                        {act.label}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {config.toys.map((toy) => {
                  const unlocked = isItemUnlocked(toy, progress);
                  const active = prefs.toy === toy.id && careMode === 'play';
                  return (
                    <button
                      key={toy.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => handlePickToy(toy.id)}
                      className={`min-h-[48px] p-3 rounded-2xl border-2 text-left flex items-center gap-2 transition-all cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${
                        active
                          ? 'bg-[#EFFAF4] border-[#1F8A5B] text-[#152836]'
                          : 'bg-[#F8FBFE] border-[#DCE8F2] text-[#152836]'
                      }`}
                    >
                      <span
                        className="w-8 h-8 rounded-xl bg-white shadow-sm flex items-center justify-center shrink-0"
                        style={{ color: toy.accent }}
                      >
                        {unlocked ? <ToyIcon toy={toy.id} className="w-4 h-4" /> : <Lock className="w-3.5 h-3.5" />}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs font-bold truncate">{toy.label}</span>
                        {!unlocked && (
                          <span className="block text-[10px] text-[#506575]">
                            {getUnlockRequirementLabel(toy)}
                          </span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Embedded Mini-Games */}
            <div className="space-y-2 pt-3 border-t border-[#E9F1F7]">
              <p className="text-xs font-bold text-[#152836]">Minijogos e aprendizagem leve</p>
              {activeMiniGame ? (
                <FoxMiniGames
                  game={activeMiniGame}
                  petName={pet.name}
                  species={config.species}
                  calmMode={prefs.calmMode}
                  wordCards={config.wordCards}
                  onFoxReact={triggerFoxAction}
                  onComplete={handleMiniGameComplete}
                  onClose={() => setActiveMiniGame(null)}
                />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setCareMode('none');
                      setActiveMiniGame('stars');
                    }}
                    className="p-3.5 rounded-2xl bg-[#FFF9EB] border border-[#FCD34D]/60 text-left flex items-center gap-3 cursor-pointer hover:shadow-sm transition-all"
                  >
                    {isRabbit ? (
                      <Carrot className="w-6 h-6 text-[#DC6819] fill-[#FDBA74] shrink-0" />
                    ) : (
                      <Star className="w-6 h-6 text-[#C98500] fill-[#FFC938] shrink-0" />
                    )}
                    <div>
                      <p className="text-xs font-bold text-[#152836]">
                        {isRabbit ? 'Colha as Cenouras' : 'Pegue as Estrelas'}
                      </p>
                      <p className="text-[11px] text-[#506575]">Atenção e coordenação</p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCareMode('none');
                      setActiveMiniGame('memory_seq');
                    }}
                    className="p-3.5 rounded-2xl bg-[#EBF6FC] border border-[#7DD3FC]/60 text-left flex items-center gap-3 cursor-pointer hover:shadow-sm transition-all"
                  >
                    <Gamepad2 className="w-6 h-6 text-[#0B74B8] shrink-0" />
                    <div>
                      <p className="text-xs font-bold text-[#152836]">Sequência das Cores</p>
                      <p className="text-[11px] text-[#506575]">Memória de trabalho</p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCareMode('none');
                      setActiveMiniGame('languages');
                    }}
                    className="p-3.5 rounded-2xl bg-[#EFFAF4] border border-[#86EFAC]/70 text-left flex items-center gap-3 cursor-pointer hover:shadow-sm transition-all"
                  >
                    <Globe className="w-6 h-6 text-[#1F8A5B] shrink-0" />
                    <div>
                      <p className="text-xs font-bold text-[#152836]">Palavras e Idiomas</p>
                      <p className="text-[11px] text-[#506575]">Português · EN · ES</p>
                    </div>
                  </button>
                </div>
              )}
            </div>

            {/* Direct Link to Saluve Play Psychopedagogical Missions */}
            <div className="space-y-2 pt-3 border-t border-[#E9F1F7]">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#152836] inline-flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-[#DC6819]" />
                  Aprender com {pet.name} (missões educativas)
                </p>
                <button
                  type="button"
                  onClick={onGoToIsland}
                  className="text-xs font-bold text-[#0B74B8] hover:underline cursor-pointer"
                >
                  Ver todas (10)
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                {ISLAND_MISSIONS.slice(0, 4).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onStartMission(m)}
                    className="p-3 rounded-2xl bg-[#F8FBFE] border border-[#DCE8F2] hover:border-[#DC6819]/50 text-left transition-all cursor-pointer"
                  >
                    <p className="text-[10px] font-bold" style={{ color: m.accentColor }}>
                      {m.domain}
                    </p>
                    <p className="text-xs font-bold text-[#152836] truncate mt-0.5">{m.title}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* --- CLOSET --- */}
        {room === 'closet' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F1F6FA] rounded-xl w-fit">
              {(
                [
                  { id: 'outfits', label: 'Roupas e acessórios', Icon: Shirt },
                  { id: 'beds', label: 'Caminhas', Icon: BedDouble },
                  { id: 'decor', label: 'Clima e tapete', Icon: Palette },
                  { id: 'achievements', label: 'Conquistas', Icon: Award },
                ] as const
              ).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setClosetSection(id)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                    closetSection === id
                      ? 'bg-white text-[#152836] shadow-sm'
                      : 'text-[#506575] hover:text-[#152836]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            {closetSection === 'outfits' && (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {PET_ACCESSORIES.map((acc) => {
                  const rule = config.accessoryUnlocks.find((r) => r.id === acc.id) || { id: acc.id };
                  const unlocked = isItemUnlocked(rule, progress);
                  const active = currentAccessory === acc.id;
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => {
                        foxAudio.play('closet');
                        updatePrefs((p) => ({ ...p, closetChanges: p.closetChanges + 1 }));
                        void onCustomize(acc.id, pet.decoration);
                        triggerFoxAction(isRabbit ? 'ear_twitch' : 'tail_wag', `Adorei usar ${acc.label}!`, 2000);
                      }}
                      className={`min-h-[54px] p-2.5 rounded-2xl border-2 text-left transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                        active
                          ? 'bg-[#FFF3E8] border-[#DC6819]'
                          : 'bg-[#F8FBFE] border-[#DCE8F2]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span style={{ color: acc.color }}>
                          {unlocked ? (
                            <AccessoryIcon name={acc.iconName} className="w-4 h-4" />
                          ) : (
                            <Lock className="w-3.5 h-3.5" />
                          )}
                        </span>
                        {active && <Check className="w-3.5 h-3.5 text-[#DC6819]" />}
                      </div>
                      <p className="text-[11px] font-bold text-[#152836] mt-1.5 leading-tight">
                        {acc.label}
                      </p>
                      {!unlocked && (
                        <p className="text-[10px] text-[#506575] mt-0.5">
                          {getUnlockRequirementLabel(rule)}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {closetSection === 'beds' && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {config.beds.map((bed) => {
                  const unlocked = isItemUnlocked(bed, progress);
                  const active = prefs.bed === bed.id;
                  return (
                    <button
                      key={bed.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => {
                        foxAudio.play('closet');
                        updatePrefs((p) => ({ ...p, bed: bed.id as PetBedId, closetChanges: p.closetChanges + 1 }));
                        showSpeech(`${bed.label} colocada no Quarto e na Toca!`, 2400);
                      }}
                      className={`p-3 rounded-2xl border-2 text-left cursor-pointer disabled:opacity-50 ${
                        active ? 'bg-[#EFFAF4] border-[#1F8A5B]' : 'bg-[#F8FBFE] border-[#DCE8F2]'
                      }`}
                    >
                      <p className="text-xs font-bold text-[#152836]">{bed.label}</p>
                      <p className="text-[10px] text-[#506575] mt-1">
                        {unlocked ? bed.description : `Desbloqueia com ${getUnlockRequirementLabel(bed)}`}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}

            {closetSection === 'decor' && (
              <div className="space-y-4">
                <div>
                  <p className="text-xs font-semibold text-[#506575] mb-2">Clima dos ambientes</p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {config.roomDecors.map((d) => {
                      const unlocked = isItemUnlocked(d, progress);
                      const active = prefs.roomDecor === d.id;
                      return (
                        <button
                          key={d.id}
                          type="button"
                          disabled={!unlocked}
                          onClick={() => {
                            foxAudio.play('closet');
                            updatePrefs((p) => ({ ...p, roomDecor: d.id as PetRoomDecorId, closetChanges: p.closetChanges + 1 }));
                          }}
                          className={`min-h-[44px] px-3 py-2 rounded-xl border-2 text-xs font-bold cursor-pointer disabled:opacity-50 ${
                            active ? 'bg-[#FFF3E8] border-[#DC6819] text-[#152836]' : 'bg-[#F8FBFE] border-[#DCE8F2] text-[#506575]'
                          }`}
                        >
                          {unlocked ? d.label : `${d.label} (${getUnlockRequirementLabel(d)})`}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#506575] mb-2">Tapete central</p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {config.rugStyles.map((rg) => {
                      const active = prefs.rugStyle === rg.id;
                      return (
                        <button
                          key={rg.id}
                          type="button"
                          onClick={() => {
                            foxAudio.play('closet');
                            updatePrefs((p) => ({ ...p, rugStyle: rg.id as PetRugStyleId, closetChanges: p.closetChanges + 1 }));
                          }}
                          className={`min-h-[44px] px-3 py-2 rounded-xl border-2 text-xs font-bold flex items-center gap-2 cursor-pointer ${
                            active ? 'border-[#152836]' : 'border-[#DCE8F2]'
                          }`}
                          style={{ backgroundColor: rg.color }}
                        >
                          <span className="text-[#152836]">{rg.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#506575] mb-2">Cenário favorito salvo</p>
                  <div className="flex flex-wrap gap-2">
                    {PET_DECORATIONS.map((dec) => (
                      <button
                        key={dec.id}
                        type="button"
                        onClick={() => void onCustomize(currentAccessory, dec.id)}
                        className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
                          pet.decoration === dec.id
                            ? 'bg-[#1F8A5B] border-[#1F8A5B] text-white'
                            : 'bg-[#F8FBFE] border-[#DCE8F2] text-[#152836]'
                        }`}
                      >
                        {dec.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {closetSection === 'achievements' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {achievements.map((ach) => (
                  <div
                    key={ach.id}
                    className={`p-3 rounded-2xl border flex items-start gap-2.5 ${
                      ach.unlocked
                        ? 'bg-[#EFFAF4] border-[#CBEAD9]'
                        : 'bg-[#F8FBFE] border-[#DCE8F2] opacity-75'
                    }`}
                  >
                    <span
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                        ach.unlocked ? 'bg-white text-[#1F8A5B] shadow-sm' : 'bg-[#E9F1F7] text-[#506575]'
                      }`}
                    >
                      {ach.unlocked ? <Award className="w-4 h-4" /> : <Lock className="w-3.5 h-3.5" />}
                    </span>
                    <div>
                      <p className="text-xs font-bold text-[#152836]">{ach.title}</p>
                      <p className="text-[11px] text-[#506575] mt-0.5">{ach.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
