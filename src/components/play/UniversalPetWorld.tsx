import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Award,
  Bath,
  BedDouble,
  CheckCircle2,
  ChefHat,
  Coins,
  Compass,
  Droplets,
  Eye,
  FlaskConical,
  Footprints,
  Gamepad2,
  Heart,
  History,
  Home,
  Lamp,
  LampFloor,
  Moon,
  Palette,
  Play,
  Shirt,
  Smile,
  Sparkles,
  Star,
  Stethoscope,
  Sun,
  Trees,
  Utensils,
  Volume2,
  VolumeX,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { AnimatedMascot, type MascotMood } from '../AnimatedMascot';
import { PetCommandPanel, type PetCommand } from './PetCommandPanel';
import { FoxMiniGames, type MiniGameId } from './FoxMiniGames';
import {
  BallSvg,
  BlanketSvg,
  BowlSvg,
  CompressSvg,
  DirtOverlaySvg,
  KitchenFoodSvg,
  PillowSvg,
  PotionBottleSvg,
  ShovelSvg,
  ShowerHeadSvg,
  SoapFoamSvg,
  SoapSpongeSvg,
  StylizedMessSvg,
  ThermometerSvg,
} from './PetArtAssets';
import {
  applyElapsedTime,
  canStartAction,
  clamp,
  computeWellbeing,
  deriveMoodAndHint,
  getDirtLabel,
  getDirtStage,
  HEALTH_CONDITIONS,
  HEALTH_POTIONS,
  KITCHEN_CATALOG,
  loadPetWorldState,
  pushHistory,
  savePetWorldState,
  SPECIES_PROFILES,
  type HealthConditionId,
  type KitchenItemDef,
  type KitchenStorageZone,
  type PetPhysicalAction,
  type PetWorldState,
  type WorldRoomId,
} from '../../lib/petWorldEngine';
import {
  PET_ACCESSORIES,
  PET_DECORATIONS,
  PET_SPECIES_LIST,
} from '../../lib/missionsCatalog';
import { foxAudio } from '../../lib/foxAudio';
import type { FoodKey, PetSpecies, SaluvePet } from '../../types/saluve';

interface Props {
  pet: SaluvePet;
  species: PetSpecies;
  image: string;
  accessory: string;
  onFeedPet: (food: FoodKey) => Promise<void>;
  onCustomize: (accessory: string, decoration: string, nextSpecies?: PetSpecies) => Promise<void>;
  onSyncCareStats?: (stats: { feeding: number; hygiene: number; rest: number; fun: number }) => Promise<void>;
  onAwardXp?: (xpDelta: number) => Promise<void>;
}

const ROOMS: { id: WorldRoomId; label: string; icon: typeof Home; color: string; bg: string }[] = [
  { id: 'living', label: 'Sala', icon: Home, color: '#155B52', bg: 'from-[#1B7A72] via-[#21B8A8] to-[#55C5E8]' },
  { id: 'kitchen', label: 'Cozinha', icon: ChefHat, color: '#FF6F61', bg: 'from-[#FF6F61] via-[#FF9848] to-[#FFD34E]' },
  { id: 'bathroom', label: 'Banheiro', icon: Bath, color: '#3978F6', bg: 'from-[#1B57C7] via-[#3978F6] to-[#55C5E8]' },
  { id: 'bedroom', label: 'Quarto', icon: BedDouble, color: '#9670E8', bg: 'from-[#422B80] via-[#6D4CC2] to-[#9670E8]' },
  { id: 'health', label: 'Saúde', icon: FlaskConical, color: '#21B8A8', bg: 'from-[#123F46] via-[#155B52] to-[#21B8A8]' },
  { id: 'closet', label: 'Closet', icon: Shirt, color: '#E07A22', bg: 'from-[#123F46] via-[#2863DA] to-[#9670E8]' },
  { id: 'forest', label: 'Floresta', icon: Trees, color: '#5E991D', bg: 'from-[#155B52] via-[#409152] to-[#A8D94D]' },
  { id: 'gameroom', label: 'Jogos', icon: Gamepad2, color: '#FF6F61', bg: 'from-[#3978F6] via-[#9670E8] to-[#FF6F61]' },
];

const LIVING_ACTIONS: { id: PetPhysicalAction; label: string; speech: string }[] = [
  { id: 'walk', label: 'Andar', speech: 'Caminhando devagarinho pela sala!' },
  { id: 'run', label: 'Correr', speech: 'Correndo bem alegre!' },
  { id: 'come', label: 'Vir aqui', speech: 'Estou chegando pertinho de você!' },
  { id: 'jump', label: 'Pular', speech: 'Olha só meu pulão!' },
  { id: 'sit', label: 'Sentar', speech: 'Sentadinho prestando atenção.' },
  { id: 'lie', label: 'Deitar', speech: 'Que conforto deitar um pouquinho.' },
  { id: 'stand', label: 'Levantar', speech: 'De pé e pronto para explorar!' },
  { id: 'stretch', label: 'Espreguiçar', speech: 'Aaaaah… que espreguiçada boa!' },
  { id: 'dance', label: 'Dançar', speech: 'Vamos dançar no ritmo da ilha!' },
  { id: 'sniff', label: 'Farejar', speech: 'Snif snif… que cheirinho interessante!' },
  { id: 'observe', label: 'Observar', speech: 'Estou observando tudo ao redor!' },
  { id: 'fetch', label: 'Pegar bola', speech: 'Vou buscar a bolinha e trazer de volta!' },
];

type DragTool =
  | { type: 'food'; item: KitchenItemDef }
  | { type: 'soap' }
  | { type: 'shower' }
  | { type: 'shovel' }
  | { type: 'pillow' }
  | { type: 'blanket' }
  | { type: 'compress' }
  | { type: 'potion'; potionId: (typeof HEALTH_POTIONS)[number]['id'] };

function toMascotMood(action: PetPhysicalAction, isSleeping: boolean, mood: PetWorldState['mood']): MascotMood {
  if (isSleeping || action === 'sleep') return 'sleep';
  switch (action) {
    case 'eat':
    case 'drink':
      return 'eating';
    case 'pet':
      return 'pet';
    case 'jump':
    case 'fetch':
      return 'jump';
    case 'dance':
    case 'bath_shake':
    case 'treat':
      return 'celebrate';
    case 'walk':
    case 'run':
    case 'come':
      return 'walk';
    case 'sniff':
    case 'observe':
      return 'sniff';
    case 'sit':
    case 'lie':
    case 'stretch':
    case 'yawn':
      return 'rest';
    case 'refuse':
      return 'shell_hide';
    case 'sneeze':
      return 'ear_play';
    case 'bath_scrub':
    case 'bath_rinse':
      return 'happy';
    case 'wake':
    case 'stand':
      return 'happy';
    default:
      if (mood === 'happy' || mood === 'playful') return 'happy';
      if (mood === 'sleepy') return 'rest';
      if (mood === 'affectionate') return 'pet';
      return 'idle';
  }
}

export function UniversalPetWorld({
  pet,
  species,
  image,
  accessory,
  onFeedPet,
  onCustomize,
  onSyncCareStats,
  onAwardXp,
}: Props) {
  const [world, setWorld] = useState<PetWorldState>(() => loadPetWorldState(pet.patientId, pet));
  const [speech, setSpeech] = useState<string>(() => {
    const profile = SPECIES_PROFILES[species];
    return `Oi! Sou ${pet.name}. ${profile.vocalWord} Toque no chão para eu ir até lá!`;
  });
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [decoration, setDecoration] = useState(pet.decoration || 'meadow');
  const [selectedAccessory, setSelectedAccessory] = useState(accessory);
  const [petPosX, setPetPosX] = useState(50);
  const [facingLeft, setFacingLeft] = useState(false);
  const [openKitchenZone, setOpenKitchenZone] = useState<KitchenStorageZone | null>('fruitbowl');
  const [activeGame, setActiveGame] = useState<MiniGameId | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [showAudioBar, setShowAudioBar] = useState(false);
  const [busy, setBusy] = useState(false);
  const [bathSparkle, setBathSparkle] = useState(false);
  const [waterSplash, setWaterSplash] = useState(false);
  const [bowlFilled, setBowlFilled] = useState(false);

  // Active pointer drag state (touch + mouse!)
  const [dragTool, setDragTool] = useState<DragTool | null>(null);
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const petZoneRef = useRef<HTMLDivElement | null>(null);
  const bedZoneRef = useRef<HTMLDivElement | null>(null);
  const messZoneRef = useRef<HTMLDivElement | null>(null);
  const bowlZoneRef = useRef<HTMLDivElement | null>(null);
  const actionTimerRef = useRef<number | null>(null);
  const lastScrubTickRef = useRef<number>(0);
  const syncTimerRef = useRef<number | null>(null);
  const lastSyncedRef = useRef<string>('');
  const prevPatientRef = useRef<string>(pet.patientId);

  const profile = SPECIES_PROFILES[species];
  const dirtStage = getDirtStage(world.needs.hygiene);
  const needInfo = useMemo(() => deriveMoodAndHint(world, species), [world, species]);
  const level = Math.max(pet.stage || 1, 1 + Math.floor(((pet.xp || 0) + world.xpBonus) / 100));

  // Sync species/audio preferences
  useEffect(() => {
    foxAudio.setSpecies(species);
    foxAudio.configure({
      volume: world.soundVolume,
      enabled: !world.soundMuted,
      calmMode: world.reducedMotion,
    });
  }, [species, world.soundVolume, world.soundMuted, world.reducedMotion]);

  // Reload state ONLY when switching patient (NOT when switching species!)
  useEffect(() => {
    if (prevPatientRef.current !== pet.patientId) {
      prevPatientRef.current = pet.patientId;
      const loaded = loadPetWorldState(pet.patientId, pet);
      setWorld(loaded);
      setDecoration(pet.decoration || 'meadow');
      setSelectedAccessory(accessory);
      setPetPosX(50);
      setSpeech(`Oi! Que bom te ver de novo, ${pet.name}!`);
    }
  }, [pet.patientId, pet, accessory]);

  useEffect(() => {
    setSelectedAccessory(accessory);
  }, [accessory]);

  // Persist locally on meaningful changes
  useEffect(() => {
    savePetWorldState(pet.patientId, world);
  }, [pet.patientId, world]);

  // Debounced Firestore sync ONLY for rule-allowed careStats (never during drag!)
  useEffect(() => {
    if (!onSyncCareStats) return;
    const payload = {
      feeding: Math.round(world.needs.hunger),
      hygiene: Math.round(world.needs.hygiene),
      rest: Math.round(world.needs.energy),
      fun: Math.round(world.needs.fun),
    };
    const key = `${pet.patientId}:${payload.feeding}:${payload.hygiene}:${payload.rest}:${payload.fun}`;
    if (key === lastSyncedRef.current) return;
    if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    syncTimerRef.current = window.setTimeout(() => {
      lastSyncedRef.current = key;
      void onSyncCareStats(payload).catch(() => {});
    }, 3500);
    return () => {
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    };
  }, [world.needs.hunger, world.needs.hygiene, world.needs.energy, world.needs.fun, pet.patientId, onSyncCareStats]);

  // Real-time gentle evolution ticker (every 10s)
  useEffect(() => {
    const id = window.setInterval(() => {
      setWorld((prev) => {
        const next = applyElapsedTime(prev, Date.now());
        if (next.isSleeping && !prev.reducedMotion) {
          foxAudio.play('breathe');
        }
        return next;
      });
    }, 10000);
    return () => window.clearInterval(id);
  }, []);

  // Occasional gentle need announcement (speech + sound when low)
  useEffect(() => {
    if (world.action !== 'idle' || world.isSleeping) return;
    if (needInfo.hint && world.room === 'living') {
      setSpeech(needInfo.hint);
    }
  }, [needInfo.hint, world.room, world.action, world.isSleeping]);

  // Clean up timers on unmount
  useEffect(() => {
    return () => {
      if (actionTimerRef.current) window.clearTimeout(actionTimerRef.current);
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    };
  }, []);

  const flashNotice = useCallback((msg: string) => {
    setStatusNotice(msg);
    window.setTimeout(() => setStatusNotice((cur) => (cur === msg ? null : cur)), 3200);
  }, []);

  const scheduleIdle = useCallback((ms: number, nextAction: PetPhysicalAction = 'idle') => {
    if (actionTimerRef.current) window.clearTimeout(actionTimerRef.current);
    actionTimerRef.current = window.setTimeout(() => {
      setWorld((prev) => {
        if (prev.isSleeping) return prev;
        return { ...prev, action: nextAction, actionEndsAt: 0 };
      });
    }, ms);
  }, []);

  const runPhysicalAction = useCallback(
    (requested: PetPhysicalAction, customSpeech?: string, durationMs = 2600) => {
      foxAudio.unlock();
      foxAudio.setSpecies(species);
      const check = canStartAction(world.action, world.isSleeping, requested);
      if (!check.allowed) {
        foxAudio.play('refuse');
        const msg = check.reason || 'Aguarde um pouquinho para fazer isso!';
        setSpeech(msg);
        flashNotice(msg);
        if (check.shouldQueue) {
          setWorld((prev) => ({ ...prev, queuedAction: requested }));
        }
        return false;
      }

      if (check.shouldWake) {
        setWorld((prev) => ({
          ...prev,
          isSleeping: false,
          blanketOn: false,
          action: 'wake',
          shortHistory: pushHistory(prev, `${pet.name} acordou com carinho`),
        }));
      }

      const soundMap: Partial<Record<PetPhysicalAction, Parameters<typeof foxAudio.play>[0]>> = {
        walk: 'step',
        run: 'run',
        come: 'vocal',
        jump: 'jump',
        sit: 'click',
        lie: 'sleep',
        stand: 'wake',
        stretch: 'yawn',
        dance: 'laugh',
        sniff: 'sniff',
        observe: 'discover',
        fetch: 'run',
        pet: 'pet',
        wake: 'yawn',
        yawn: 'yawn',
        sneeze: 'sneeze',
        refuse: 'refuse',
      };
      const snd = soundMap[requested];
      if (snd) foxAudio.play(snd);

      const defaultLines: Partial<Record<PetPhysicalAction, string>> = {
        walk: 'Caminhando devagarinho!',
        run: 'Correndo bem rápido!',
        come: `${profile.vocalWord} Estou chegando!`,
        jump: 'Boing! Que salto!',
        sit: 'Sentadinho e atento!',
        lie: 'Deitando para relaxar.',
        stand: 'De pé e animado!',
        stretch: 'Espreguiçando devagarinho!',
        dance: 'Que dança divertida!',
        sniff: 'Farejando tudo por aqui!',
        observe: 'Observando cada detalhe!',
        fetch: 'Oba! Vou buscar a bola!',
        pet: profile.petLine,
        wake: 'Uaaah… bom dia! Que sono bom!',
      };

      const funGain = requested === 'dance' || requested === 'fetch' || requested === 'jump' ? 6 : requested === 'pet' ? 5 : 2;
      const energyCost = requested === 'run' || requested === 'fetch' ? 4 : requested === 'dance' || requested === 'jump' ? 3 : 0;

      setWorld((prev) => {
        const nextNeeds = {
          ...prev.needs,
          fun: clamp(prev.needs.fun + funGain),
          energy: clamp(prev.needs.energy - energyCost, 20, 100),
          wellbeing: prev.needs.wellbeing,
        };
        nextNeeds.wellbeing = computeWellbeing(nextNeeds);
        const stayPose = requested === 'sit' || requested === 'lie';
        return {
          ...prev,
          action: requested,
          actionStartedAt: Date.now(),
          actionEndsAt: stayPose ? 0 : Date.now() + durationMs,
          needs: nextNeeds,
          isSleeping: requested === 'sleep',
          shortHistory:
            requested === 'pet' || requested === 'fetch' || requested === 'dance'
              ? pushHistory(prev, `${pet.name}: ${requested === 'pet' ? 'ganhou carinho' : requested === 'fetch' ? 'brincou de bola' : 'dançou'}`)
              : prev.shortHistory,
        };
      });

      setSpeech(customSpeech || defaultLines[requested] || 'Vamos lá!');
      if (requested === 'fetch') {
        window.setTimeout(() => foxAudio.play('discover'), 900);
        window.setTimeout(() => foxAudio.play('celebrate'), 2100);
      }
      if (requested !== 'sit' && requested !== 'lie' && requested !== 'sleep') {
        scheduleIdle(durationMs);
      }
      return true;
    },
    [world.action, world.isSleeping, species, profile, pet.name, flashNotice, scheduleIdle]
  );

  // Switch room gracefully
  const changeRoom = useCallback(
    (next: WorldRoomId) => {
      foxAudio.unlock();
      foxAudio.play('click');
      setDragTool(null);
      setDragPos(null);
      setActiveGame(null);
      setWorld((prev) => ({
        ...prev,
        room: next,
        ...(next !== 'bathroom' ? { soapCoverage: prev.soapCoverage, rinseCoverage: prev.rinseCoverage } : {}),
      }));
      setPetPosX(50);
      const roomGreeting: Record<WorldRoomId, string> = {
        living: `${profile.vocalWord} Toque no chão para eu caminhar até lá!`,
        kitchen: 'Abra a geladeira, armário ou fruteira e arraste um lanchinho até mim!',
        bathroom:
          dirtStage > 0
            ? 'Arraste o sabonete sobre meu corpo para fazer espuma e depois enxágue com o chuveiro!'
            : 'Que banheiro cheiroso! Arraste o sabonete se quiser um banho extra.',
        bedroom: world.isSleeping
          ? 'Shhh… estou tirando uma soneca quentinha.'
          : 'Ajeite o travesseiro e o cobertor, ou toque em Dormir!',
        health: world.condition
          ? HEALTH_CONDITIONS[world.condition].symptomLine
          : 'Tudo ótimo por aqui! Você pode fazer um check-up leve se quiser.',
        closet: 'Escolha acessórios, cenários ou troque de mascote sem perder seu progresso!',
        forest: 'Toque na árvore, no riacho ou na bola para explorar a floresta!',
        gameroom: 'Escolha um minijogo para ganhar moedas, XP e diversão!',
      };
      setSpeech(roomGreeting[next]);
    },
    [profile.vocalWord, dirtStage, world.isSleeping, world.condition]
  );

  // Tap floor to walk there
  const handleStageTap = (e: React.MouseEvent<HTMLDivElement>) => {
    if (dragTool || !stageRef.current) return;
    if ((e.target as HTMLElement).closest('button, [data-interactive-prop="true"]')) return;
    if (world.isSleeping) {
      setSpeech('Shhh… estou dormindo! Toque em mim ou em Acordar.');
      return;
    }
    const rect = stageRef.current.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * 100;
    const clampedX = clamp(relX, 18, 82);
    setFacingLeft(clampedX < petPosX);
    setPetPosX(clampedX);
    runPhysicalAction('walk', `${profile.vocalWord} Fui até aqui!`, 1400);
  };

  // Feed / drink logic (used by kitchen drag-and-drop!)
  const handleConsumeKitchenItem = useCallback(
    async (item: KitchenItemDef) => {
      if (busy) return;
      const check = canStartAction(world.action, world.isSleeping, item.kind === 'drink' ? 'drink' : 'eat');
      if (!check.allowed) {
        foxAudio.play('refuse');
        setSpeech(check.reason || 'Espere um pouquinho!');
        flashNotice(check.reason || 'Ação incompatível no momento.');
        return;
      }

      // If full, naturally refuse food (water is always welcome if < 99)
      if (item.kind === 'food' && world.needs.hunger >= 95) {
        foxAudio.play('refuse');
        setWorld((prev) => ({
          ...prev,
          action: 'refuse',
          shortHistory: pushHistory(prev, `${pet.name} recusou ${item.shortLabel} (satisfeito)`),
        }));
        setSpeech(profile.refuseLine);
        scheduleIdle(1800);
        return;
      }

      setBusy(true);
      try {
        setBowlFilled(true);
        setPetPosX(50);
        foxAudio.play(item.kind === 'drink' ? 'drink' : 'eat');

        // If the item is backed by Firestore inventory AND player has stock, consume it there too
        if (item.firestoreFoodKey && (pet.inventory?.[item.firestoreFoodKey] || 0) > 0) {
          try {
            await onFeedPet(item.firestoreFoodKey);
          } catch {
            // Do not block the care interaction if network/inventory fails
          }
        } else if (onAwardXp) {
          void onAwardXp(Math.min(item.xpBonus, 12)).catch(() => {});
        }

        setWorld((prev) => {
          const nextMeals = prev.mealsSinceToilet + 1;
          const nextBladder = clamp(prev.needs.bladder + item.bladderIncrease, 0, 96);
          const nextNeeds = {
            ...prev.needs,
            hunger: clamp(prev.needs.hunger + item.hungerBoost),
            energy: clamp(prev.needs.energy + item.energyBoost),
            fun: clamp(prev.needs.fun + item.funBoost),
            health: clamp(prev.needs.health + item.healthBoost),
            bladder: nextBladder,
            wellbeing: prev.needs.wellbeing,
          };
          nextNeeds.wellbeing = computeWellbeing(nextNeeds);
          return {
            ...prev,
            needs: nextNeeds,
            action: item.kind === 'drink' ? 'drink' : 'eat',
            coins: prev.coins + 4,
            xpBonus: prev.xpBonus + (item.firestoreFoodKey ? 0 : 6),
            lastMealAt: Date.now(),
            mealsSinceToilet: nextMeals,
            poopPresent: prev.poopPresent || nextBladder >= 88,
            shortHistory: pushHistory(prev, `${item.kind === 'drink' ? 'Bebeu' : 'Comeu'} ${item.shortLabel}`),
          };
        });

        setSpeech(
          item.kind === 'drink'
            ? `Glup glup! ${item.label} bem fresquinha!`
            : `Nhac nhac! ${item.label} estava uma delícia!`
        );
        window.setTimeout(() => {
          setBowlFilled(false);
          foxAudio.play('eat_happy');
        }, 1200);
        scheduleIdle(2200);
      } finally {
        setBusy(false);
      }
    },
    [busy, world.action, world.isSleeping, world.needs.hunger, pet.inventory, pet.name, onFeedPet, onAwardXp, profile.refuseLine, flashNotice, scheduleIdle]
  );

  // Trigger evacuation discreetly
  const sendToPotty = () => {
    const check = canStartAction(world.action, world.isSleeping, 'toilet');
    if (!check.allowed) {
      foxAudio.play('refuse');
      setSpeech(check.reason || 'Aguarde um pouquinho!');
      return;
    }
    setPetPosX(68);
    foxAudio.play('step');
    setWorld((prev) => ({ ...prev, action: 'toilet' }));
    setSpeech('Indo ao tapete do banheiro com calma…');
    window.setTimeout(() => {
      foxAudio.play('toilet_done');
      setWorld((prev) => ({
        ...prev,
        action: 'idle',
        poopPresent: true,
        poopSpot: { x: 66, y: 74 },
        needs: {
          ...prev.needs,
          bladder: Math.max(20, prev.needs.bladder - 30),
        },
        shortHistory: pushHistory(prev, `${pet.name} usou o tapete do banheiro`),
      }));
      setSpeech('Prontinho! Agora arraste a pá até o tapete para limpar.');
    }, 1500);
  };

  // Scoop stylized mess
  const completeScoop = () => {
    foxAudio.play('scoop');
    window.setTimeout(() => foxAudio.play('clean_sparkle'), 220);
    setWorld((prev) => {
      const nextNeeds = {
        ...prev.needs,
        bladder: 0,
        hygiene: clamp(prev.needs.hygiene + 8),
        wellbeing: prev.needs.wellbeing,
      };
      nextNeeds.wellbeing = computeWellbeing(nextNeeds);
      return {
        ...prev,
        poopPresent: false,
        mealsSinceToilet: 0,
        coins: prev.coins + 8,
        needs: nextNeeds,
        shortHistory: pushHistory(prev, 'Ambiente limpo com a pá (+8 moedas)'),
      };
    });
    setSpeech('Tudo limpinho e cheiroso! Obrigado por cuidar!');
  };

  // Put to sleep / wake up
  const startSleep = () => {
    const check = canStartAction(world.action, world.isSleeping, 'sleep');
    if (!check.allowed) {
      foxAudio.play('refuse');
      setSpeech(check.reason || 'Espere um pouquinho antes de dormir!');
      flashNotice(check.reason || 'Ação em andamento.');
      return;
    }
    setPetPosX(50);
    foxAudio.play('sleep');
    setWorld((prev) => ({
      ...prev,
      isSleeping: true,
      lightOn: false,
      blanketOn: true,
      pillowPlaced: true,
      action: 'sleep',
      shortHistory: pushHistory(prev, `${pet.name} foi dormir no quarto`),
    }));
    setSpeech('Boa noite… respirando devagarinho e recarregando energia.');
  };

  const wakeUp = () => {
    foxAudio.play('yawn');
    window.setTimeout(() => foxAudio.play('wake'), 450);
    setWorld((prev) => ({
      ...prev,
      isSleeping: false,
      lightOn: true,
      blanketOn: false,
      action: 'stretch',
      shortHistory: pushHistory(prev, `${pet.name} acordou renovado`),
    }));
    setSpeech('Uaaah! Que espreguiçada gostosa! Energia recarregada!');
    scheduleIdle(2200);
  };

  // Health Lab: mild fictional checkup/condition simulator + compress + potions
  const triggerMildCondition = () => {
    const list: HealthConditionId[] = ['cold', 'sneeze', 'tired', 'tummy'];
    const picked = list[Math.floor(Math.random() * list.length)];
    foxAudio.play('sneeze');
    setWorld((prev) => {
      const nextNeeds = {
        ...prev.needs,
        health: Math.min(prev.needs.health, 62),
        wellbeing: prev.needs.wellbeing,
      };
      nextNeeds.wellbeing = computeWellbeing(nextNeeds);
      return {
        ...prev,
        condition: picked,
        conditionRecovery: 0,
        action: 'sneeze',
        needs: nextNeeds,
        shortHistory: pushHistory(prev, `Check-up: ${HEALTH_CONDITIONS[picked].label}`),
      };
    });
    setSpeech(HEALTH_CONDITIONS[picked].symptomLine);
    scheduleIdle(1800);
  };

  const applyCompress = () => {
    foxAudio.play('compress');
    setWorld((prev) => {
      const nextRec = clamp(prev.conditionRecovery + 55);
      const cured = prev.condition && nextRec >= 100;
      const nextNeeds = {
        ...prev.needs,
        health: clamp(prev.needs.health + 18),
        energy: clamp(prev.needs.energy + 6),
        wellbeing: prev.needs.wellbeing,
      };
      nextNeeds.wellbeing = computeWellbeing(nextNeeds);
      return {
        ...prev,
        needs: nextNeeds,
        condition: cured ? null : prev.condition,
        conditionRecovery: cured ? 0 : nextRec,
        action: 'treat',
        coins: prev.coins + 6,
        shortHistory: pushHistory(prev, cured ? `${pet.name} se recuperou com a compressa!` : 'Compressa gentil aplicada'),
      };
    });
    setSpeech('Huum… essa compressa está tão gostosa e aliviante!');
    scheduleIdle(2000);
  };

  const givePotion = (potionId: (typeof HEALTH_POTIONS)[number]['id']) => {
    const potion = HEALTH_POTIONS.find((p) => p.id === potionId);
    if (!potion) return;
    foxAudio.play('potion');
    setWorld((prev) => {
      const clearsIt = prev.condition && potion.clears.includes(prev.condition);
      const nextRec = clearsIt ? 100 : clamp(prev.conditionRecovery + 65);
      const cured = nextRec >= 100;
      const nextNeeds = {
        ...prev.needs,
        health: clamp(prev.needs.health + potion.healthBoost),
        energy: clamp(prev.needs.energy + potion.energyBoost),
        wellbeing: prev.needs.wellbeing,
      };
      nextNeeds.wellbeing = computeWellbeing(nextNeeds);
      return {
        ...prev,
        needs: nextNeeds,
        condition: cured ? null : prev.condition,
        conditionRecovery: cured ? 0 : nextRec,
        action: 'treat',
        coins: prev.coins + 8,
        xpBonus: prev.xpBonus + 10,
        shortHistory: pushHistory(prev, `Usou ${potion.label} (${cured ? 'recuperado!' : 'melhorando'})`),
      };
    });
    setSpeech(`Oba! ${potion.label} me deixou muito melhor!`);
    scheduleIdle(2200);
  };

  // Global Pointer Move / Up handlers for buttery touch & mouse drag
  const isPointInRect = (clientX: number, clientY: number, el: HTMLElement | null, pad = 18) => {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return clientX >= r.left - pad && clientX <= r.right + pad && clientY >= r.top - pad && clientY <= r.bottom + pad;
  };

  const startDrag = (tool: DragTool, e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    foxAudio.unlock();
    setDragTool(tool);
    setDragPos({ x: e.clientX, y: e.clientY });
  };

  useEffect(() => {
    if (!dragTool) return;
    const handleMove = (e: PointerEvent) => {
      setDragPos({ x: e.clientX, y: e.clientY });
      const now = Date.now();
      if (now - lastScrubTickRef.current < 85) return;

      // Direct-manipulation BATH scrubbing (Soap -> Foam, Shower -> Rinse)
      if (dragTool.type === 'soap' && isPointInRect(e.clientX, e.clientY, petZoneRef.current, 14)) {
        lastScrubTickRef.current = now;
        const check = canStartAction(world.action, world.isSleeping, 'bath_scrub');
        if (!check.allowed) return;
        foxAudio.play('soap');
        setWorld((prev) => {
          const nextSoap = clamp(prev.soapCoverage + 9);
          return {
            ...prev,
            action: 'bath_scrub',
            soapCoverage: nextSoap,
            rinseCoverage: 0,
          };
        });
        setSpeech('Esfregando com espuma! Continue passando por todo o corpo!');
      } else if (dragTool.type === 'shower' && isPointInRect(e.clientX, e.clientY, petZoneRef.current, 16)) {
        lastScrubTickRef.current = now;
        if (world.soapCoverage < 35) {
          foxAudio.play('refuse');
          setSpeech('Primeiro arraste o sabonete sobre meu corpo para fazer espuma!');
          return;
        }
        foxAudio.play('rinse');
        setWaterSplash(true);
        window.setTimeout(() => setWaterSplash(false), 260);
        const nextRinse = clamp(world.rinseCoverage + 11);
        if (nextRinse >= 100) {
          // ONLY update hygiene when rinse completes!
          foxAudio.play('shake');
          window.setTimeout(() => foxAudio.play('clean_sparkle'), 320);
          setBathSparkle(true);
          window.setTimeout(() => setBathSparkle(false), 2000);
          setSpeech('Brrr! Sacudindo as gotinhas… limpinho e cheiroso!');
          scheduleIdle(2100);
          setWorld((prev) => {
            const nextNeeds = {
              ...prev.needs,
              hygiene: 100,
              fun: clamp(prev.needs.fun + 6),
              wellbeing: prev.needs.wellbeing,
            };
            nextNeeds.wellbeing = computeWellbeing(nextNeeds);
            return {
              ...prev,
              action: 'bath_shake',
              soapCoverage: 0,
              rinseCoverage: 0,
              coins: prev.coins + 12,
              xpBonus: prev.xpBonus + 14,
              needs: nextNeeds,
              shortHistory: pushHistory(prev, `${pet.name} tomou banho completo (+12 moedas)`),
            };
          });
        } else {
          setSpeech('Água fresquinha tirando toda a espuma…');
          setWorld((prev) => ({
            ...prev,
            action: 'bath_rinse',
            rinseCoverage: nextRinse,
          }));
        }
      }
    };

    const handleUp = (e: PointerEvent) => {
      const tool = dragTool;
      setDragTool(null);
      setDragPos(null);

      if (tool.type === 'food') {
        if (
          isPointInRect(e.clientX, e.clientY, petZoneRef.current, 28) ||
          isPointInRect(e.clientX, e.clientY, bowlZoneRef.current, 32)
        ) {
          void handleConsumeKitchenItem(tool.item);
        }
      } else if (tool.type === 'shovel') {
        if (world.poopPresent && isPointInRect(e.clientX, e.clientY, messZoneRef.current, 38)) {
          completeScoop();
        }
      } else if (tool.type === 'pillow') {
        if (isPointInRect(e.clientX, e.clientY, bedZoneRef.current, 38) || isPointInRect(e.clientX, e.clientY, petZoneRef.current, 32)) {
          foxAudio.play('pillow');
          setWorld((prev) => ({ ...prev, pillowPlaced: true }));
          setSpeech('Travesseiro bem fofinho na cama!');
        }
      } else if (tool.type === 'blanket') {
        if (isPointInRect(e.clientX, e.clientY, bedZoneRef.current, 38) || isPointInRect(e.clientX, e.clientY, petZoneRef.current, 34)) {
          foxAudio.play('blanket');
          startSleep();
        }
      } else if (tool.type === 'compress') {
        if (isPointInRect(e.clientX, e.clientY, petZoneRef.current, 36)) {
          applyCompress();
        }
      } else if (tool.type === 'potion') {
        if (isPointInRect(e.clientX, e.clientY, petZoneRef.current, 36)) {
          givePotion(tool.potionId);
        }
      }
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [dragTool, world.action, world.isSleeping, world.poopPresent, world.soapCoverage, world.rinseCoverage, handleConsumeKitchenItem, pet.name, scheduleIdle]);

  // Voice / text command handler
  const handleCommand = (command: PetCommand) => {
    switch (command) {
      case 'room-kitchen': changeRoom('kitchen'); break;
      case 'room-bathroom': changeRoom('bathroom'); break;
      case 'room-bedroom': changeRoom('bedroom'); break;
      case 'room-health': changeRoom('health'); break;
      case 'room-closet': changeRoom('closet'); break;
      case 'room-forest': changeRoom('forest'); break;
      case 'room-gameroom': changeRoom('gameroom'); break;
      case 'room-living': changeRoom('living'); break;
      case 'fetch-ball': runPhysicalAction('fetch', 'A bola vai rolar! Indo buscar!', 2800); break;
      case 'jump-water':
        changeRoom('forest');
        window.setTimeout(() => {
          foxAudio.play('water');
          runPhysicalAction('jump', 'Splash no riacho! Que refrescante!', 2000);
        }, 120);
        break;
      case 'rest':
        changeRoom('bedroom');
        window.setTimeout(startSleep, 150);
        break;
      case 'wake': wakeUp(); break;
      case 'come-here': runPhysicalAction('come'); break;
      case 'pet': runPhysicalAction('pet'); break;
      default:
        runPhysicalAction(command as PetPhysicalAction);
        break;
    }
  };

  // Customize (keeps ALL coins, XP, needs, inventory, history, mini-game progress!)
  const customize = async (nextAcc: string, nextDec: string, nextSpecies?: PetSpecies) => {
    try {
      await onCustomize(nextAcc, nextDec, nextSpecies);
      setSelectedAccessory(nextAcc);
      setDecoration(nextDec);
      if (nextSpecies) {
        foxAudio.setSpecies(nextSpecies);
        foxAudio.play('vocal');
        setWorld((prev) => ({
          ...prev,
          shortHistory: pushHistory(prev, `Trocou para ${SPECIES_PROFILES[nextSpecies].shortLabel} (progresso preservado!)`),
        }));
        setSpeech(`Agora sou ${SPECIES_PROFILES[nextSpecies].label}! Todo seu progresso continua aqui.`);
      } else {
        foxAudio.play('closet');
        setSpeech('Visual atualizado! Que charme!');
      }
    } catch {
      setSpeech('Não consegui salvar agora. Tente novamente.');
    }
  };

  // Mini-game completion
  const handleMiniGameComplete = (game: MiniGameId, bonusFun: number) => {
    foxAudio.play('coin');
    setWorld((prev) => {
      const mp = { ...prev.minigameProgress, totalPlayed: prev.minigameProgress.totalPlayed + 1 };
      if (game === 'stars') { mp.starsWins += 1; mp.starsBest = Math.max(mp.starsBest, 6); }
      if (game === 'memory_seq') mp.memoryWins += 1;
      if (game === 'languages') mp.languagesWins += 1;
      const nextNeeds = {
        ...prev.needs,
        fun: clamp(prev.needs.fun + bonusFun),
        energy: clamp(prev.needs.energy - 3, 20, 100),
        wellbeing: prev.needs.wellbeing,
      };
      nextNeeds.wellbeing = computeWellbeing(nextNeeds);
      return {
        ...prev,
        coins: prev.coins + 18,
        xpBonus: prev.xpBonus + 20,
        needs: nextNeeds,
        minigameProgress: mp,
        shortHistory: pushHistory(prev, `Concluiu minijogo (+18 moedas)`),
      };
    });
    if (onAwardXp) void onAwardXp(15).catch(() => {});
  };

  const activeRoomMeta = ROOMS.find((r) => r.id === world.room) || ROOMS[0];

  const needMeters = [
    { key: 'hunger', label: 'Fome', val: Math.round(world.needs.hunger), Icon: Utensils, bar: '#FF9848', target: 'kitchen' as WorldRoomId },
    { key: 'hygiene', label: 'Higiene', val: Math.round(world.needs.hygiene), Icon: Droplets, bar: '#55C5E8', target: 'bathroom' as WorldRoomId },
    { key: 'health', label: 'Saúde', val: Math.round(world.needs.health), Icon: Stethoscope, bar: '#21B8A8', target: 'health' as WorldRoomId },
    { key: 'energy', label: 'Energia', val: Math.round(world.needs.energy), Icon: Zap, bar: '#FFD34E', target: 'bedroom' as WorldRoomId },
    { key: 'fun', label: 'Diversão', val: Math.round(world.needs.fun), Icon: Gamepad2, bar: '#9670E8', target: 'gameroom' as WorldRoomId },
    { key: 'wellbeing', label: 'Bem-estar', val: Math.round(world.needs.wellbeing), Icon: Heart, bar: '#FF6F61', target: 'living' as WorldRoomId },
    { key: 'bladder', label: 'Banheiro', val: Math.round(world.needs.bladder), Icon: Bath, bar: world.needs.bladder >= 75 ? '#FF6F61' : world.needs.bladder >= 48 ? '#FFD34E' : '#A8D94D', target: 'bathroom' as WorldRoomId },
  ];

  const kitchenItems = openKitchenZone
    ? KITCHEN_CATALOG.filter((i) => i.zone === openKitchenZone)
    : [];

  return (
    <section className="space-y-3.5 pb-6 select-none">
      <style>{`
        @keyframes pw-breathe { 0%,100%{transform:scaleY(1) translateY(0)} 50%{transform:scaleY(1.045) translateY(-3px)} }
        @keyframes pw-shake { 0%,100%{transform:rotate(0)} 20%{transform:rotate(-8deg)} 40%{transform:rotate(8deg)} 60%{transform:rotate(-6deg)} 80%{transform:rotate(6deg)} }
        @keyframes pw-dance { 0%,100%{transform:translateY(0) rotate(0)} 25%{transform:translateY(-14px) rotate(-6deg)} 75%{transform:translateY(-14px) rotate(6deg)} }
        @keyframes pw-stretch { 0%,100%{transform:scale(1,1)} 50%{transform:scale(1.09,0.9)} }
        @keyframes pw-float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-8px)} }
        .pw-anim-breathe { animation: pw-breathe 2.6s ease-in-out infinite; }
        .pw-anim-shake { animation: pw-shake 0.45s ease-in-out 3; }
        .pw-anim-dance { animation: pw-dance 0.6s ease-in-out 4; }
        .pw-anim-stretch { animation: pw-stretch 0.9s ease-in-out 2; }
        .pw-anim-float { animation: pw-float 1.8s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .pw-anim-breathe, .pw-anim-shake, .pw-anim-dance, .pw-anim-stretch, .pw-anim-float { animation: none !important; }
        }
      `}</style>

      {/* Top HUD: Always-visible Needs, Coins, Level, Accessibility Controls */}
      <div className="rounded-3xl bg-[#123F46] p-3.5 text-white shadow-[0_14px_30px_-18px_rgba(18,63,70,0.6)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFD34E] px-2.5 py-1 text-xs font-extrabold text-[#123F46]">
              <Coins className="h-3.5 w-3.5" />
              {world.coins}
            </span>
            <span className="inline-flex items-center gap-1 rounded-xl bg-[#21B8A8] px-2.5 py-1 text-xs font-extrabold text-[#0B2E33]">
              <Star className="h-3.5 w-3.5" />
              Nv {level}
            </span>
            <span className="truncate text-xs font-bold text-[#CBE7E8]">
              {pet.name} · {profile.shortLabel}
              {world.condition ? ` · ${HEALTH_CONDITIONS[world.condition].label}` : ''}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowAudioBar((v) => !v)}
              aria-label="Controle de som"
              className={`grid h-9 w-9 place-items-center rounded-xl border transition cursor-pointer ${
                world.soundMuted ? 'bg-[#FF6F61]/25 border-[#FF6F61] text-[#FFD1CB]' : 'bg-white/12 border-white/20 text-white hover:bg-white/20'
              }`}
            >
              {world.soundMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setWorld((p) => ({ ...p, reducedMotion: !p.reducedMotion }))}
              title={world.reducedMotion ? 'Ativar animações completas' : 'Reduzir animações'}
              aria-label="Reduzir animações"
              className={`inline-flex h-9 items-center gap-1 rounded-xl border px-2.5 text-[11px] font-bold transition cursor-pointer ${
                world.reducedMotion ? 'bg-[#FFD34E] border-[#FFD34E] text-[#123F46]' : 'bg-white/12 border-white/20 text-white hover:bg-white/20'
              }`}
            >
              <Wind className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{world.reducedMotion ? 'Calmo' : 'Animação'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowHistory((v) => !v)}
              aria-label="Histórico recente"
              className={`grid h-9 w-9 place-items-center rounded-xl border transition cursor-pointer ${
                showHistory ? 'bg-[#21B8A8] border-[#21B8A8] text-[#123F46]' : 'bg-white/12 border-white/20 text-white hover:bg-white/20'
              }`}
            >
              <History className="h-4 w-4" />
            </button>
          </div>
        </div>

        {showAudioBar && (
          <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-white/10 px-3 py-2 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setWorld((p) => ({ ...p, soundMuted: !p.soundMuted }))}
              className="rounded-lg bg-[#FFD34E] px-2.5 py-1 font-bold text-[#123F46] cursor-pointer"
            >
              {world.soundMuted ? 'Ativar som' : 'Silenciar'}
            </button>
            <label className="flex flex-1 min-w-[140px] items-center gap-2">
              <span>Volume</span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(world.soundVolume * 100)}
                onChange={(e) => setWorld((p) => ({ ...p, soundVolume: Number(e.target.value) / 100, soundMuted: false }))}
                className="flex-1 accent-[#FFD34E]"
              />
              <span className="w-8 text-right tabular-nums">{Math.round(world.soundVolume * 100)}%</span>
            </label>
            <button
              type="button"
              onClick={() => {
                foxAudio.setSpecies(species);
                foxAudio.play('vocal');
              }}
              className="rounded-lg bg-white/15 px-2.5 py-1 font-bold hover:bg-white/25 cursor-pointer"
            >
              Ouvir voz
            </button>
          </div>
        )}

        {/* 7 Always-visible Need Indicators */}
        <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-7">
          {needMeters.map(({ key, label, val, Icon, bar, target }) => (
            <button
              key={key}
              type="button"
              onClick={() => changeRoom(target)}
              className="flex flex-col gap-1 rounded-xl bg-white/10 hover:bg-white/18 px-2 py-1.5 text-left transition cursor-pointer"
              title={`${label}: ${val}%`}
            >
              <span className="flex items-center justify-between gap-1 text-[10px] font-bold text-white/90">
                <span className="inline-flex items-center gap-1 truncate">
                  <Icon className="h-3 w-3 shrink-0" style={{ color: bar }} />
                  <span className="truncate">{label}</span>
                </span>
                <span className="tabular-nums">{val}</span>
              </span>
              <span className="h-1.5 w-full overflow-hidden rounded-full bg-white/20">
                <span
                  className="block h-full rounded-full transition-all duration-500"
                  style={{ width: `${val}%`, backgroundColor: bar }}
                />
              </span>
            </button>
          ))}
        </div>

        {showHistory && (
          <div className="rounded-2xl bg-[#0C2D33] p-3 text-xs space-y-1.5 border border-white/15">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#FFD34E]">Histórico curto</span>
              <button type="button" onClick={() => setShowHistory(false)} className="text-white/70 hover:text-white cursor-pointer">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="max-h-32 overflow-y-auto space-y-1 pr-1">
              {world.shortHistory.map((h) => (
                <div key={h.id} className="flex items-center justify-between gap-2 text-white/85">
                  <span className="truncate">{h.text}</span>
                  <span className="shrink-0 text-[10px] text-[#88D8CF]">
                    {new Date(h.at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 8-Room Navigation Rail */}
      <nav aria-label="Cômodos do mundo dos mascotes" className="flex items-center gap-2 overflow-x-auto saluve-scroll-x pb-1">
        {ROOMS.map(({ id, label, icon: Icon, color }) => {
          const active = world.room === id;
          const badge =
            (id === 'kitchen' && world.needs.hunger < 45) ||
            (id === 'bathroom' && (world.needs.hygiene < 48 || world.needs.bladder >= 75 || world.poopPresent)) ||
            (id === 'bedroom' && world.needs.energy < 38) ||
            (id === 'health' && (!!world.condition || world.needs.health < 55)) ||
            (id === 'gameroom' && world.needs.fun < 45);
          return (
            <button
              key={id}
              type="button"
              onClick={() => changeRoom(id)}
              className={`relative shrink-0 inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-extrabold transition-all cursor-pointer ${
                active
                  ? 'text-white shadow-md scale-[1.02]'
                  : 'bg-white border-2 border-[#CFE0DC] text-[#123F46] hover:border-[#21B8A8]'
              }`}
              style={active ? { backgroundColor: color } : undefined}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
              {badge && !active && (
                <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-[#FF6F61] ring-2 ring-white" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Main Interactive Room Stage */}
      <div
        ref={stageRef}
        onClick={handleStageTap}
        className={`relative isolate overflow-hidden rounded-[2rem] bg-gradient-to-b ${activeRoomMeta.bg} min-h-[400px] sm:min-h-[430px] shadow-[0_24px_50px_-24px_rgba(18,63,70,0.58)] transition-all`}
      >
        {/* Night dim overlay when lamp is off in bedroom */}
        {world.room === 'bedroom' && !world.lightOn && (
          <div className="pointer-events-none absolute inset-0 z-0 bg-[#0A1026]/58 transition-opacity duration-500" />
        )}
        {/* Floor horizon */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-[34%] bg-gradient-to-t from-[#0D2E33]/55 via-[#123F46]/25 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-[34%] z-0 h-px bg-white/30" />
        <div className="pointer-events-none absolute inset-0 z-0 saluve-dots opacity-20" />

        {/* Room Title + State Badge + Action Notice */}
        <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 p-4">
          <div className="flex items-center gap-2">
            <span className="rounded-xl bg-white/95 px-3 py-1.5 text-xs font-extrabold text-[#123F46] shadow-sm">
              {activeRoomMeta.label}
            </span>
            {world.room === 'bathroom' && (
              <span className="rounded-xl bg-[#123F46]/85 px-2.5 py-1.5 text-[11px] font-bold text-[#FFD34E]">
                {getDirtLabel(world.needs.hygiene)}
              </span>
            )}
            {world.room === 'health' && (
              <span className="rounded-xl bg-[#123F46]/85 px-2.5 py-1.5 text-[11px] font-bold text-white inline-flex items-center gap-1">
                <Activity className="h-3.5 w-3.5 text-[#A8D94D]" />
                {world.condition ? HEALTH_CONDITIONS[world.condition].temperature : '36,6°'}
              </span>
            )}
          </div>

          {world.isSleeping && (
            <button
              type="button"
              data-interactive-prop="true"
              onClick={wakeUp}
              className="saluve-btn-tactile rounded-xl bg-[#FFD34E] px-3.5 py-1.5 text-xs font-extrabold text-[#123F46] shadow-md cursor-pointer inline-flex items-center gap-1.5"
            >
              <Sun className="h-4 w-4" />
              Acordar
            </button>
          )}
          {world.room === 'bedroom' && !world.isSleeping && (
            <button
              type="button"
              data-interactive-prop="true"
              onClick={() => setWorld((p) => ({ ...p, lightOn: !p.lightOn }))}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/92 px-3 py-1.5 text-xs font-bold text-[#123F46] shadow-sm cursor-pointer"
            >
              {world.lightOn ? <Lamp className="h-4 w-4 text-[#FF9848]" /> : <LampFloor className="h-4 w-4 text-[#9670E8]" />}
              {world.lightOn ? 'Apagar luz' : 'Acender luz'}
            </button>
          )}
          {world.room === 'health' && !world.condition && (
            <button
              type="button"
              data-interactive-prop="true"
              onClick={triggerMildCondition}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFD34E] px-3 py-1.5 text-xs font-bold text-[#123F46] shadow-sm cursor-pointer"
            >
              <Stethoscope className="h-4 w-4" />
              Simular check-up
            </button>
          )}
        </div>

        {/* Incompatible action notice */}
        {statusNotice && (
          <div className="relative z-30 mx-4 rounded-xl bg-[#FF6F61] px-3.5 py-2 text-xs font-bold text-white shadow-md">
            {statusNotice}
          </div>
        )}

        {/* BEDROOM BED behind mascot */}
        {world.room === 'bedroom' && (
          <div
            ref={bedZoneRef}
            data-interactive-prop="true"
            className="absolute bottom-7 left-1/2 z-10 -translate-x-1/2 flex flex-col items-center pointer-events-none"
          >
            <div className="relative w-64 sm:w-80 h-24 rounded-[1.8rem] bg-gradient-to-b from-[#FFFFFF] to-[#DCE8E6] border-4 border-[#123F46] shadow-2xl">
              <div className="absolute -top-6 left-4 right-4 h-8 rounded-t-2xl bg-[#123F46]" />
              {world.pillowPlaced && (
                <div className="absolute -top-4 left-6">
                  <PillowSvg className="w-20 h-12" />
                </div>
              )}
            </div>
          </div>
        )}

        {/* KITCHEN BOWL */}
        {world.room === 'kitchen' && (
          <div
            ref={bowlZoneRef}
            data-interactive-prop="true"
            className="absolute bottom-8 left-[22%] z-20 -translate-x-1/2 flex flex-col items-center"
          >
            <BowlSvg filled={bowlFilled} className={`w-20 h-12 transition-transform ${dragTool?.type === 'food' ? 'scale-110 drop-shadow-[0_0_14px_#FFD34E]' : ''}`} />
            <span className="mt-0.5 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-[#123F46]">
              Tigela
            </span>
          </div>
        )}

        {/* BATHROOM POTTY MAT & STYLIZED MESS */}
        {world.room === 'bathroom' && (
          <div
            ref={messZoneRef}
            data-interactive-prop="true"
            className="absolute bottom-9 right-[12%] z-20 flex flex-col items-center gap-1"
          >
            <div className={`relative flex h-16 w-24 items-center justify-center rounded-2xl border-3 ${world.poopPresent ? 'border-[#FF6F61] bg-[#FFF0EB]' : 'border-white/70 bg-[#E4F8F5]/80'} shadow-md`}>
              {world.poopPresent ? (
                <StylizedMessSvg className="w-12 h-12 animate-soft-pop" />
              ) : (
                <CheckCircle2 className="h-6 w-6 text-[#21B8A8]" />
              )}
            </div>
            <span className="rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-[#123F46]">
              {world.poopPresent ? 'Arraste a pá' : 'Tapete limpo'}
            </span>
          </div>
        )}

        {/* HEALTH LAB THERMOMETER */}
        {world.room === 'health' && (
          <div className="absolute left-5 top-20 z-20 flex flex-col items-center rounded-2xl bg-white/92 p-2.5 shadow-lg">
            <ThermometerSvg hot={Boolean(world.condition)} className="w-8 h-16" />
            <span className="mt-1 text-[10px] font-extrabold text-[#123F46]">
              {world.condition ? HEALTH_CONDITIONS[world.condition].temperature : 'Ótimo!'}
            </span>
          </div>
        )}

        {/* FOREST PROPS */}
        {world.room === 'forest' && (
          <div className="relative z-20 mx-auto mt-1 flex max-w-md justify-around px-4">
            <button
              type="button"
              data-interactive-prop="true"
              onClick={() => {
                foxAudio.play('discover');
                setWorld((p) => ({ ...p, coins: p.coins + 3, needs: { ...p.needs, fun: clamp(p.needs.fun + 5) } }));
                setSpeech('Senti o cheirinho da mata e achei uma moedinha!');
              }}
              className="flex flex-col items-center gap-1 rounded-2xl bg-white/90 px-3 py-2 text-[11px] font-bold text-[#155B52] shadow-md hover:-translate-y-0.5 cursor-pointer"
            >
              <Trees className="h-6 w-6 text-[#155B52]" />
              Árvore
            </button>
            <button
              type="button"
              data-interactive-prop="true"
              onClick={() => {
                foxAudio.play('water');
                runPhysicalAction('jump', 'Splash no riacho! Que água fresquinha!', 1800);
              }}
              className="flex flex-col items-center gap-1 rounded-2xl bg-white/90 px-3 py-2 text-[11px] font-bold text-[#1B57C7] shadow-md hover:-translate-y-0.5 cursor-pointer"
            >
              <Droplets className="h-6 w-6 text-[#3978F6]" />
              Riacho
            </button>
            <button
              type="button"
              data-interactive-prop="true"
              onClick={() => runPhysicalAction('fetch', 'A bola quicou no gramado! Vou buscar!', 2600)}
              className="flex flex-col items-center gap-1 rounded-2xl bg-white/90 px-3 py-2 text-[11px] font-bold text-[#C94437] shadow-md hover:-translate-y-0.5 cursor-pointer"
            >
              <BallSvg className="h-6 w-6" />
              Bola
            </button>
          </div>
        )}

        {/* MASCOT ACTOR */}
        <div
          ref={petZoneRef}
          data-interactive-prop="true"
          style={{
            left: `${petPosX}%`,
            transform: `translateX(-50%) scaleX(${facingLeft ? -1 : 1})`,
            transition: world.reducedMotion ? 'none' : 'left 650ms cubic-bezier(.22,.8,.32,1)',
          }}
          className={`absolute z-20 ${world.room === 'bedroom' ? 'bottom-12' : 'bottom-10'}`}
        >
          <div
            className={`relative w-44 sm:w-52 drop-shadow-[0_18px_20px_rgba(12,45,51,0.34)] ${
              world.reducedMotion
                ? ''
                : world.isSleeping
                  ? 'pw-anim-breathe'
                  : world.action === 'bath_shake'
                    ? 'pw-anim-shake'
                    : world.action === 'dance'
                      ? 'pw-anim-dance'
                      : world.action === 'stretch'
                        ? 'pw-anim-stretch'
                        : ''
            }`}
          >
            <AnimatedMascot
              mascotId={species}
              image={image}
              name={pet.name}
              mood={toMascotMood(world.action, world.isSleeping, needInfo.mood)}
              accessory={selectedAccessory}
              sizeClass="w-full aspect-square"
              allowAutonomous={!world.reducedMotion && !world.isSleeping}
              onTap={() => {
                if (world.isSleeping) {
                  wakeUp();
                } else {
                  runPhysicalAction('pet');
                }
              }}
            />

            {/* Progressive dirt smudges tied to hygiene */}
            <DirtOverlaySvg stage={dirtStage} soapCoverage={world.soapCoverage} />

            {/* Live soap foam bubbles removed progressively by shower */}
            <SoapFoamSvg coverage={world.soapCoverage} rinse={world.rinseCoverage} />

            {/* Animated water spray */}
            {waterSplash && (
              <div className="pointer-events-none absolute inset-x-4 top-2 flex justify-around text-[#55C5E8] animate-pulse">
                <Droplets className="h-7 w-7 fill-[#55C5E8]" />
                <Droplets className="h-8 w-8 fill-[#E0F7FF]" />
                <Droplets className="h-7 w-7 fill-[#55C5E8]" />
              </div>
            )}

            {/* Clean sparkles on bath completion */}
            {bathSparkle && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-[#FFD34E] animate-ping">
                <Sparkles className="h-16 w-16" />
              </div>
            )}

            {/* Blanket over sleeping mascot */}
            {world.room === 'bedroom' && world.isSleeping && world.blanketOn && (
              <div className="pointer-events-none absolute inset-x-3 bottom-1 z-30">
                <BlanketSvg className="w-full h-16 drop-shadow-md" />
              </div>
            )}

            {/* Sleeping Zzz */}
            {world.isSleeping && (
              <div
                className="pointer-events-none absolute -top-2 right-2 z-30 flex items-center gap-1 rounded-full bg-[#123F46] px-2.5 py-1 text-xs font-extrabold text-[#FFD34E] shadow-md pw-anim-float"
                style={{ transform: facingLeft ? 'scaleX(-1)' : undefined }}
              >
                <Moon className="h-3.5 w-3.5" />
                Zzz
              </div>
            )}

            {/* Mild health condition indicator */}
            {world.condition && !world.isSleeping && (
              <div
                className="pointer-events-none absolute -top-1 left-2 z-30 rounded-full bg-[#FF6F61] px-2.5 py-1 text-[10px] font-bold text-white shadow-md"
                style={{ transform: facingLeft ? 'scaleX(-1)' : undefined }}
              >
                {HEALTH_CONDITIONS[world.condition].label}
              </div>
            )}
          </div>
        </div>

        {/* Speech bubble */}
        <div className="absolute inset-x-4 bottom-3 z-30">
          <div className="mx-auto flex max-w-md items-center justify-between gap-2 rounded-2xl border-2 border-[#21B8A8]/50 bg-white/95 px-3.5 py-2 text-xs font-bold text-[#123F46] shadow-lg">
            <span>{speech}</span>
            {needInfo.targetRoom && needInfo.targetRoom !== world.room && (
              <button
                type="button"
                data-interactive-prop="true"
                onClick={() => changeRoom(needInfo.targetRoom!)}
                className="shrink-0 rounded-lg bg-[#FF6F61] px-2.5 py-1 text-[11px] font-extrabold text-white cursor-pointer"
              >
                Ir lá
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Room-Specific Interactive Controls & Draggable Tools */}
      {world.room === 'living' && (
        <div className="rounded-3xl bg-white border-2 border-[#B8DCD6] p-4 space-y-3 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 font-display text-sm font-bold text-[#123F46]">
              <Footprints className="h-4 w-4 text-[#21B8A8]" />
              Ações físicas de {pet.name}
            </h3>
            <span className="text-[11px] font-semibold text-[#385558]">
              Toque no mascote para carinho ou no chão para caminhar
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {LIVING_ACTIONS.map((act) => (
              <button
                key={act.id}
                type="button"
                onClick={() => runPhysicalAction(act.id, act.speech)}
                className={`min-h-[42px] rounded-xl border-2 px-2 py-1.5 text-xs font-bold transition cursor-pointer ${
                  world.action === act.id
                    ? 'border-[#123F46] bg-[#123F46] text-[#FFD34E]'
                    : 'border-[#DCE8E6] bg-[#F3F6F4] text-[#123F46] hover:border-[#21B8A8] hover:bg-[#E7F9F5]'
                }`}
              >
                {act.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {world.room === 'kitchen' && (
        <div className="rounded-3xl bg-white border-2 border-[#FFCFAB] p-4 space-y-3 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              {([
                { id: 'fruitbowl', label: 'Fruteira' },
                { id: 'fridge', label: 'Geladeira' },
                { id: 'cupboard', label: 'Armário' },
              ] as const).map((z) => (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => setOpenKitchenZone(z.id)}
                  className={`min-h-[40px] rounded-xl px-4 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                    openKitchenZone === z.id
                      ? 'bg-[#FF6F61] text-white shadow-sm'
                      : 'bg-[#FFF3E7] text-[#123F46] hover:bg-[#FFE3C8]'
                  }`}
                >
                  {z.label}
                </button>
              ))}
            </div>
            <span className="text-[11px] font-bold text-[#B84A15]">
              Arraste o alimento até o mascote ou a tigela!
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-5">
            {kitchenItems.map((item) => {
              const stock = item.firestoreFoodKey ? pet.inventory?.[item.firestoreFoodKey] : undefined;
              return (
                <div
                  key={item.key}
                  onPointerDown={(e) => startDrag({ type: 'food', item }, e)}
                  className="touch-none flex flex-col items-center gap-1 rounded-2xl border-2 border-[#F0D5C2] bg-[#FFF8F2] p-2.5 text-center shadow-xs hover:border-[#FF9848] hover:shadow-md active:scale-95 transition cursor-grab"
                >
                  <KitchenFoodSvg item={item.key} className="w-12 h-12 pointer-events-none" />
                  <span className="text-xs font-extrabold text-[#123F46] leading-tight">
                    {item.shortLabel}
                  </span>
                  <span className="text-[10px] font-semibold text-[#5A7679]">
                    {item.kind === 'drink' ? 'Bebida' : `+${item.hungerBoost} fome`}
                    {typeof stock === 'number' && stock > 0 ? ` · ${stock} mochila` : ''}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {world.room === 'bathroom' && (
        <div className="rounded-3xl bg-white border-2 border-[#B3CEFB] p-4 space-y-3 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold text-[#123F46]">
                Banho interativo (arraste sobre o mascote)
              </h3>
              <p className="text-[11px] font-medium text-[#385558]">
                Espuma: <strong className="text-[#3978F6]">{Math.round(world.soapCoverage)}%</strong> · Enxágue:{' '}
                <strong className="text-[#21B8A8]">{Math.round(world.rinseCoverage)}%</strong> (a higiene sobe ao concluir o enxágue!)
              </p>
            </div>
            <button
              type="button"
              onClick={sendToPotty}
              disabled={world.poopPresent}
              className="min-h-[40px] rounded-xl bg-[#9670E8] hover:bg-[#7A53D1] disabled:opacity-45 px-3.5 py-2 text-xs font-extrabold text-white cursor-pointer"
            >
              Ir ao tapete
            </button>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div
              onPointerDown={(e) => startDrag({ type: 'soap' }, e)}
              className="touch-none flex flex-col items-center gap-1 rounded-2xl border-2 border-[#FFD34E] bg-[#FFFBEB] p-3 cursor-grab hover:shadow-md active:scale-95 transition"
            >
              <SoapSpongeSvg className="w-14 h-14 pointer-events-none" />
              <span className="text-xs font-extrabold text-[#123F46]">1. Sabonete</span>
              <span className="text-[10px] text-[#6B5000] text-center">Arraste para espumar</span>
            </div>
            <div
              onPointerDown={(e) => startDrag({ type: 'shower' }, e)}
              className="touch-none flex flex-col items-center gap-1 rounded-2xl border-2 border-[#55C5E8] bg-[#EFFAFF] p-3 cursor-grab hover:shadow-md active:scale-95 transition"
            >
              <ShowerHeadSvg spraying={dragTool?.type === 'shower'} className="w-14 h-14 pointer-events-none" />
              <span className="text-xs font-extrabold text-[#123F46]">2. Chuveiro</span>
              <span className="text-[10px] text-[#0E5870] text-center">Arraste para enxaguar</span>
            </div>
            <div
              onPointerDown={(e) => startDrag({ type: 'shovel' }, e)}
              className={`touch-none flex flex-col items-center gap-1 rounded-2xl border-2 p-3 cursor-grab transition ${
                world.poopPresent
                  ? 'border-[#FF6F61] bg-[#FFF0EB] shadow-md animate-pulse'
                  : 'border-[#CFE0DC] bg-[#F3F6F4] opacity-70'
              }`}
            >
              <ShovelSvg className="w-14 h-14 pointer-events-none" />
              <span className="text-xs font-extrabold text-[#123F46]">3. Pá</span>
              <span className="text-[10px] text-[#385558] text-center">
                {world.poopPresent ? 'Arraste até o tapete' : 'Sem sujeira agora'}
              </span>
            </div>
          </div>
        </div>
      )}

      {world.room === 'bedroom' && (
        <div className="rounded-3xl bg-white border-2 border-[#D2C2F7] p-4 space-y-3 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold text-[#123F46]">Hora do descanso</h3>
              <p className="text-[11px] font-medium text-[#5A4982]">
                Arraste o travesseiro e o cobertor para a cama ou toque em Dormir.
              </p>
            </div>
            <button
              type="button"
              onClick={world.isSleeping ? wakeUp : startSleep}
              className="saluve-btn-tactile min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-[#9670E8] hover:bg-[#7A53D1] px-4 py-2 text-xs font-extrabold text-white cursor-pointer"
            >
              {world.isSleeping ? <Sun className="h-4 w-4 text-[#FFD34E]" /> : <Moon className="h-4 w-4" />}
              {world.isSleeping ? 'Acordar agora' : 'Colocar para dormir'}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div
              onPointerDown={(e) => startDrag({ type: 'pillow' }, e)}
              className="touch-none flex flex-col items-center gap-1 rounded-2xl border-2 border-[#D2C2F7] bg-[#F7F3FF] p-3 cursor-grab hover:shadow-md"
            >
              <PillowSvg className="w-16 h-11 pointer-events-none" />
              <span className="text-xs font-extrabold text-[#123F46]">Travesseiro</span>
            </div>
            <div
              onPointerDown={(e) => startDrag({ type: 'blanket' }, e)}
              className="touch-none flex flex-col items-center gap-1 rounded-2xl border-2 border-[#93C5FD] bg-[#EFF6FF] p-3 cursor-grab hover:shadow-md"
            >
              <BlanketSvg className="w-16 h-11 pointer-events-none" />
              <span className="text-xs font-extrabold text-[#123F46]">Cobertor (dormir)</span>
            </div>
            <button
              type="button"
              onClick={() => setWorld((p) => ({ ...p, lightOn: !p.lightOn }))}
              className="col-span-2 sm:col-span-1 flex flex-col items-center justify-center gap-1 rounded-2xl border-2 border-[#FFD34E] bg-[#FFFBEB] p-3 cursor-pointer"
            >
              {world.lightOn ? <Lamp className="h-8 w-8 text-[#FF9848]" /> : <LampFloor className="h-8 w-8 text-[#9670E8]" />}
              <span className="text-xs font-extrabold text-[#123F46]">
                Luz: {world.lightOn ? 'Acesa' : 'Apagada'}
              </span>
            </button>
          </div>
        </div>
      )}

      {world.room === 'health' && (
        <div className="rounded-3xl bg-white border-2 border-[#9AE3D7] p-4 space-y-3 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold text-[#123F46]">
                Laboratório de Saúde (itens fictícios e educativos)
              </h3>
              <p className="text-[11px] font-medium text-[#385558]">
                {world.condition
                  ? HEALTH_CONDITIONS[world.condition].careHint
                  : 'Arraste a compressa ou ofereça uma poção mágica para manter a vitalidade alta.'}
              </p>
            </div>
            {world.condition && (
              <span className="rounded-xl bg-[#E4F8F5] px-2.5 py-1 text-xs font-bold text-[#155B52]">
                Recuperação: {Math.round(world.conditionRecovery)}%
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div
              onPointerDown={(e) => startDrag({ type: 'compress' }, e)}
              className="touch-none flex flex-col items-center gap-1 rounded-2xl border-2 border-[#55C5E8] bg-[#EFFAFF] p-3 text-center cursor-grab hover:shadow-md"
            >
              <CompressSvg className="w-14 h-10 pointer-events-none" />
              <span className="text-xs font-extrabold text-[#123F46]">Compressa</span>
              <span className="text-[10px] text-[#0E5870]">Arraste até o mascote</span>
            </div>
            {HEALTH_POTIONS.map((potion) => (
              <div
                key={potion.id}
                onPointerDown={(e) => startDrag({ type: 'potion', potionId: potion.id }, e)}
                onClick={() => givePotion(potion.id)}
                className="touch-none flex flex-col items-center gap-1 rounded-2xl border-2 border-[#CFE0DC] bg-[#F3F6F4] hover:bg-white p-3 text-center cursor-grab hover:shadow-md transition"
              >
                <PotionBottleSvg color={potion.color} liquid={potion.liquid} className="w-12 h-12 pointer-events-none" />
                <span className="text-xs font-extrabold text-[#123F46] leading-tight">{potion.label}</span>
                <span className="text-[10px] text-[#385558]">+{potion.healthBoost} saúde</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {world.room === 'closet' && (
        <div className="grid gap-4 rounded-3xl border-2 border-[#CFE0DC] bg-white p-4 sm:grid-cols-2 shadow-xs">
          <div>
            <h3 className="mb-2 flex items-center gap-1.5 text-sm font-extrabold text-[#123F46]">
              <Palette className="h-4 w-4 text-[#FF6F61]" />
              Acessórios
            </h3>
            <div className="flex flex-wrap gap-2">
              {PET_ACCESSORIES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => void customize(item.id, decoration)}
                  className={`rounded-xl border-2 px-3 py-1.5 text-xs font-bold cursor-pointer ${
                    selectedAccessory === item.id
                      ? 'border-[#123F46] bg-[#123F46] text-[#FFD34E]'
                      : 'border-[#DCE8E6] text-[#123F46] hover:border-[#21B8A8]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <h3 className="mb-2 flex items-center gap-1.5 text-sm font-extrabold text-[#123F46]">
              <Star className="h-4 w-4 text-[#FF9848]" />
              Cenário
            </h3>
            <div className="flex flex-wrap gap-2">
              {PET_DECORATIONS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => void customize(selectedAccessory, item.id)}
                  className={`rounded-xl border-2 px-3 py-1.5 text-xs font-bold cursor-pointer ${
                    decoration === item.id
                      ? 'border-[#21B8A8] bg-[#E4F8F5] text-[#123F46]'
                      : 'border-[#DCE8E6] text-[#123F46] hover:border-[#21B8A8]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <div className="sm:col-span-2 pt-2 border-t border-[#E3ECE9]">
            <h3 className="mb-2 flex items-center gap-2 text-sm font-extrabold text-[#123F46]">
              <Compass className="h-4 w-4 text-[#3978F6]" />
              Trocar mascote (mantém moedas, XP, necessidades e acessórios)
            </h3>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {PET_SPECIES_LIST.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => void customize(selectedAccessory, decoration, item.id)}
                  className={`rounded-2xl border-2 p-2 text-center text-[11px] font-bold transition cursor-pointer ${
                    species === item.id
                      ? 'border-[#21B8A8] bg-[#E4F8F5] text-[#123F46] shadow-sm'
                      : 'border-[#DCE8E6] bg-white text-[#385558] hover:border-[#21B8A8]'
                  }`}
                >
                  <img src={item.image} alt={item.label} className="mx-auto mb-1 h-12 w-12 object-contain" />
                  <span className="line-clamp-1">{item.label.split(' ')[0]}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {world.room === 'forest' && (
        <div className="rounded-3xl border-2 border-[#C5E68B] bg-white p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div>
            <h3 className="font-display text-sm font-bold text-[#155B52]">Floresta das descobertas</h3>
            <p className="text-xs text-[#385558]">
              Toque na Árvore, no Riacho ou na Bola no cenário para explorar e ganhar moedas.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => runPhysicalAction('sniff', 'Descobri uma folha cheirosa na trilha!')}
              className="rounded-xl bg-[#A8D94D] px-3.5 py-2 text-xs font-extrabold text-[#123F46] cursor-pointer inline-flex items-center gap-1"
            >
              <Eye className="h-3.5 w-3.5" />
              Farejar pista
            </button>
            <button
              type="button"
              onClick={() => runPhysicalAction('dance', 'Dançando ao som dos passarinhos!')}
              className="rounded-xl bg-[#155B52] px-3.5 py-2 text-xs font-extrabold text-white cursor-pointer inline-flex items-center gap-1"
            >
              <Smile className="h-3.5 w-3.5" />
              Dançar
            </button>
          </div>
        </div>
      )}

      {world.room === 'gameroom' && (
        <div className="space-y-3">
          {activeGame ? (
            <FoxMiniGames
              game={activeGame}
              petName={pet.name}
              species={species}
              calmMode={world.reducedMotion}
              onFoxReact={(act, msg) => runPhysicalAction(act === 'binky' ? 'jump' : act === 'celebrate' ? 'dance' : 'observe', msg, 1800)}
              onComplete={handleMiniGameComplete}
              onClose={() => setActiveGame(null)}
            />
          ) : (
            <div className="rounded-3xl border-2 border-[#D2C2F7] bg-white p-4 space-y-3 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 font-display text-sm font-bold text-[#123F46]">
                  <Award className="h-4 w-4 text-[#9670E8]" />
                  Sala de jogos ({world.minigameProgress.totalPlayed} partida(s))
                </h3>
                <span className="text-xs font-bold text-[#155B52]">+18 moedas e diversão por jogo!</span>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {([
                  { id: 'stars' as MiniGameId, label: 'Pegue as Estrelas', desc: `Vitórias: ${world.minigameProgress.starsWins}`, bg: 'from-[#FF9848] to-[#FFD34E]', text: 'text-[#123F46]' },
                  { id: 'memory_seq' as MiniGameId, label: 'Sequência das Cores', desc: `Vitórias: ${world.minigameProgress.memoryWins}`, bg: 'from-[#3978F6] to-[#55C5E8]', text: 'text-white' },
                  { id: 'languages' as MiniGameId, label: 'Palavras & Idiomas', desc: `Vitórias: ${world.minigameProgress.languagesWins}`, bg: 'from-[#9670E8] to-[#FF6F61]', text: 'text-white' },
                ]).map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setActiveGame(g.id)}
                    className={`rounded-2xl bg-gradient-to-br ${g.bg} ${g.text} p-4 text-left shadow-md hover:-translate-y-0.5 transition cursor-pointer`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display font-bold text-sm">{g.label}</span>
                      <Play className="h-4 w-4" />
                    </div>
                    <p className="mt-1 text-xs font-semibold opacity-90">{g.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Voice / Text Command Bar */}
      <PetCommandPanel species={species} onCommand={handleCommand} />

      {/* Floating Drag Ghost (follows pointer smoothly on touch and mouse) */}
      {dragTool && dragPos && (
        <div
          className="pointer-events-none fixed z-[90] -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_14px_20px_rgba(18,63,70,0.45)]"
          style={{ left: dragPos.x, top: dragPos.y }}
        >
          {dragTool.type === 'food' && <KitchenFoodSvg item={dragTool.item.key} className="w-16 h-16" />}
          {dragTool.type === 'soap' && <SoapSpongeSvg className="w-16 h-16" />}
          {dragTool.type === 'shower' && <ShowerHeadSvg spraying className="w-16 h-16" />}
          {dragTool.type === 'shovel' && <ShovelSvg className="w-16 h-16" />}
          {dragTool.type === 'pillow' && <PillowSvg className="w-20 h-14" />}
          {dragTool.type === 'blanket' && <BlanketSvg className="w-20 h-14" />}
          {dragTool.type === 'compress' && <CompressSvg className="w-16 h-12" />}
          {dragTool.type === 'potion' && (() => {
            const p = HEALTH_POTIONS.find((x) => x.id === dragTool.potionId)!;
            return <PotionBottleSvg color={p.color} liquid={p.liquid} className="w-14 h-14" />;
          })()}
        </div>
      )}
    </section>
  );
}
