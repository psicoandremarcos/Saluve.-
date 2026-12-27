import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Award,
  Bath,
  BedDouble,
  Box,
  CheckCircle2,
  ChefHat,
  Cloud,
  CloudOff,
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
  Package,
  Play,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  Smile,
  Sparkles,
  Stethoscope,
  Sun,
  Trees,
  Utensils,
  Volume2,
  VolumeX,
  Waves,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { AnimatedMascot, type MascotMood } from '../AnimatedMascot';
import { PetCommandPanel, type PetCommand } from './PetCommandPanel';
import { PetMiniGameHub, type MiniGameResultPayload } from './PetMiniGameHub';
import { GuardianCarePanel, PetShopPanel } from './PetShopAndProgressPanel';
import { PetToyInteractionStage, type ToyRewardPayload } from './PetToyInteractionStage';
import { PetRoomScenery } from './PetRoomScenery';
import {
  BasketSvg,
  BlanketSvg,
  BlockSvg,
  BowlSvg,
  ButterflySvg,
  CompressSvg,
  DirtOverlaySvg,
  ForestItemSvg,
  ForestLakeSvg,
  KitchenFoodSvg,
  MascotOutfitOverlay,
  MysteryBoxSvg,
  PillowSvg,
  PotionBottleSvg,
  RoomWallpaperOverlay,
  RopeSvg,
  RugSvg,
  ShovelSvg,
  ShowerHeadSvg,
  SoapFoamSvg,
  SoapSpongeSvg,
  SofaSvg,
  SqueakyToySvg,
  StylizedMessSvg,
  ThermometerSvg,
  ToyBallSvg,
  ToyPreviewSvg,
} from './PetArtAssets';
import {
  ACHIEVEMENTS_CATALOG,
  applyElapsedTime,
  buildWorldSyncSignature,
  canStartAction,
  clamp,
  computeNextDifficulty,
  computePetLevel,
  computeWellbeing,
  deriveMoodAndHint,
  deserializePetWorldFromPetDoc,
  EMOTION_LABELS,
  extractPetWorldFirestorePayload,
  FOREST_ITEMS,
  getDirtLabel,
  getDirtStage,
  hasLocalPetWorldCache,
  HEALTH_CONDITIONS,
  HEALTH_POTIONS,
  isPetWorldDirty,
  KITCHEN_CATALOG,
  loadPetWorldState,
  mergePetWorldStates,
  pushHistory,
  savePetWorldState,
  setPetWorldDirty,
  SPECIES_PROFILES,
  SPECIES_TOY_GRIP,
  WORLD_TOYS_CATALOG,
  type ClosetGlassesId,
  type ClosetHatId,
  type ClosetNeckId,
  type ClosetOutfit,
  type ClosetOutfitId,
  type ClosetRoomDecorId,
  type ClosetShoesId,
  type ClosetWallpaperId,
  type ForestItemId,
  type HealthConditionId,
  type KitchenItemDef,
  type KitchenStorageZone,
  type PetEmotionMood,
  type PetPhysicalAction,
  type PetWorldState,
  type ShopItemDef,
  type TherapistSettings,
  type WorldRoomId,
  type WorldToyId,
} from '../../lib/petWorldEngine';
import { PET_DECORATIONS, PET_SPECIES_LIST } from '../../lib/missionsCatalog';
import { foxAudio, speakPtBr } from '../../lib/foxAudio';
import type { FoodKey, PetSpecies, SaluvePet, SaluvePetWorldPayload } from '../../types/saluve';
import type {
  PetCreateBaseData,
  PetDocFetchResult,
  PetWorldSyncResult,
} from '../../lib/firestoreService';

interface Props {
  pet: SaluvePet;
  species: PetSpecies;
  image: string;
  accessory: string;
  onFeedPet: (food: FoodKey) => Promise<void>;
  onCustomize: (accessory: string, decoration: string, nextSpecies?: PetSpecies) => Promise<void>;
  onSyncCareStats?: (stats: {
    feeding: number;
    hygiene: number;
    rest: number;
    fun: number;
  }) => Promise<void>;
  onAwardXp?: (xpDelta: number) => Promise<void>;
  onAddFoodToInventory?: (foodKey: FoodKey, qty?: number) => Promise<void>;
  onFetchPetDoc?: (patientId: string) => Promise<PetDocFetchResult>;
  onSyncPetWorld?: (
    patientId: string,
    payload: SaluvePetWorldPayload,
    opts?: { hasRemoteDoc?: boolean; existingDoc?: SaluvePet | null; createBase?: PetCreateBaseData }
  ) => Promise<PetWorldSyncResult>;
}

const ROOMS: { id: WorldRoomId; label: string; icon: typeof Home; color: string; bg: string }[] = [
  { id: 'living', label: 'Sala', icon: Home, color: '#155B52', bg: 'from-[#1B7A72] via-[#21B8A8] to-[#55C5E8]' },
  { id: 'kitchen', label: 'Cozinha', icon: ChefHat, color: '#FF6F61', bg: 'from-[#FF6F61] via-[#FF9848] to-[#FFD34E]' },
  { id: 'bathroom', label: 'Banheiro', icon: Bath, color: '#3978F6', bg: 'from-[#1B57C7] via-[#3978F6] to-[#55C5E8]' },
  { id: 'bedroom', label: 'Quarto', icon: BedDouble, color: '#9670E8', bg: 'from-[#422B80] via-[#6D4CC2] to-[#9670E8]' },
  { id: 'health', label: 'Saúde', icon: FlaskConical, color: '#21B8A8', bg: 'from-[#123F46] via-[#155B52] to-[#21B8A8]' },
  { id: 'closet', label: 'Closet', icon: Shirt, color: '#E07A22', bg: 'from-[#123F46] via-[#2863DA] to-[#9670E8]' },
  { id: 'forest', label: 'Floresta', icon: Trees, color: '#5E991D', bg: 'from-[#155B52] via-[#3A8B50] to-[#A8D94D]' },
  { id: 'gameroom', label: 'Jogos', icon: Gamepad2, color: '#FF6F61', bg: 'from-[#3978F6] via-[#9670E8] to-[#FF6F61]' },
  { id: 'shop', label: 'Loja', icon: ShoppingBag, color: '#155B52', bg: 'from-[#123F46] via-[#21B8A8] to-[#FFD34E]' },
];

const CLOSET_TABS: {
  id: keyof ClosetOutfit;
  label: string;
  options: { id: string; label: string; color: string }[];
}[] = [
  {
    id: 'hat',
    label: 'Chapéu',
    options: [
      { id: 'none', label: 'Tirar', color: '#DCE8E6' },
      { id: 'explorer', label: 'Explorador', color: '#FF9848' },
      { id: 'crown', label: 'Coroa', color: '#FFD34E' },
      { id: 'cap', label: 'Boné', color: '#3978F6' },
      { id: 'flower_crown', label: 'Flores', color: '#FF6F61' },
      { id: 'wizard', label: 'Mágico', color: '#9670E8' },
    ],
  },
  {
    id: 'glasses',
    label: 'Óculos',
    options: [
      { id: 'none', label: 'Tirar', color: '#DCE8E6' },
      { id: 'round', label: 'Redondo', color: '#55C5E8' },
      { id: 'sun', label: 'Sol', color: '#123F46' },
      { id: 'star', label: 'Estrela', color: '#FFD34E' },
    ],
  },
  {
    id: 'neck',
    label: 'Pescoço',
    options: [
      { id: 'none', label: 'Tirar', color: '#DCE8E6' },
      { id: 'scarf_leaf', label: 'Cachecol verde', color: '#21B8A8' },
      { id: 'scarf_coral', label: 'Cachecol coral', color: '#FF6F61' },
      { id: 'bow_blue', label: 'Gravata azul', color: '#3978F6' },
      { id: 'medal', label: 'Medalha', color: '#FFD34E' },
    ],
  },
  {
    id: 'outfit',
    label: 'Roupa',
    options: [
      { id: 'none', label: 'Tirar', color: '#DCE8E6' },
      { id: 'cape_forest', label: 'Capa floresta', color: '#155B52' },
      { id: 'vest_cozy', label: 'Colete alegre', color: '#FF9848' },
      { id: 'poncho_sky', label: 'Poncho céu', color: '#3978F6' },
      { id: 'tutu_stars', label: 'Estrelas', color: '#9670E8' },
    ],
  },
  {
    id: 'shoes',
    label: 'Calçado',
    options: [
      { id: 'none', label: 'Tirar', color: '#DCE8E6' },
      { id: 'boots_teal', label: 'Botinhas', color: '#21B8A8' },
      { id: 'sneakers_coral', label: 'Tênis coral', color: '#FF6F61' },
    ],
  },
  {
    id: 'wallpaper',
    label: 'Parede',
    options: [
      { id: 'default', label: 'Padrão', color: '#DCE8E6' },
      { id: 'stars', label: 'Estrelinhas', color: '#FFD34E' },
      { id: 'leaves', label: 'Folhagens', color: '#A8D94D' },
      { id: 'rainbow', label: 'Arco-íris', color: '#FF6F61' },
      { id: 'waves', label: 'Ondinhas', color: '#55C5E8' },
    ],
  },
  {
    id: 'roomDecor',
    label: 'Decoração',
    options: [
      { id: 'none', label: 'Nenhuma', color: '#DCE8E6' },
      { id: 'banners', label: 'Bandeirinhas', color: '#FF6F61' },
      { id: 'lanterns', label: 'Lanternas', color: '#FFD34E' },
      { id: 'plants', label: 'Plantinhas', color: '#155B52' },
    ],
  },
];

type DragKind =
  | { type: 'food'; item: KitchenItemDef }
  | { type: 'sponge' }
  | { type: 'shower' }
  | { type: 'shovel' }
  | { type: 'compress' }
  | { type: 'potion'; potionId: 'tea_stars' | 'sun_elixir' | 'breeze_drops' }
  | { type: 'pillow' }
  | { type: 'blanket' }
  | { type: 'basket' }
  | { type: 'ball' }
  | { type: 'block'; blockId: number }
  | { type: 'forest_item'; itemId: ForestItemId }
  | { type: 'inventory_toy'; toyId: WorldToyId };

interface ActiveBallState {
  variant: 'classic' | 'big' | 'mini';
  bounce: number;
  size: number;
  x: number; // % 0..100
  y: number; // % 0..100 (floor is ~82)
  vx: number; // % per s
  vy: number; // % per s
  phase: 'idle' | 'flying' | 'landed' | 'fetched' | 'returned';
}

interface ToyBlock {
  id: number;
  label: string;
  color: string;
  x: number; // %
  y: number; // % from top
}

const INITIAL_BLOCKS: ToyBlock[] = [
  { id: 1, label: 'A', color: '#3978F6', x: 22, y: 78 },
  { id: 2, label: 'B', color: '#FF6F61', x: 32, y: 78 },
  { id: 3, label: 'C', color: '#A8D94D', x: 42, y: 78 },
  { id: 4, label: 'D', color: '#9670E8', x: 52, y: 78 },
];

const NEED_META: {
  key: 'hunger' | 'hygiene' | 'health' | 'energy' | 'fun' | 'wellbeing' | 'bladder';
  label: string;
  color: string;
  icon: typeof Utensils;
  room: WorldRoomId;
  invert?: boolean;
}[] = [
  { key: 'hunger', label: 'Fome', color: '#FF9848', icon: Utensils, room: 'kitchen' },
  { key: 'hygiene', label: 'Higiene', color: '#3978F6', icon: Droplets, room: 'bathroom' },
  { key: 'health', label: 'Saúde', color: '#21B8A8', icon: Stethoscope, room: 'health' },
  { key: 'energy', label: 'Energia', color: '#9670E8', icon: Zap, room: 'bedroom' },
  { key: 'fun', label: 'Diversão', color: '#FF6F61', icon: Smile, room: 'gameroom' },
  { key: 'wellbeing', label: 'Bem-estar', color: '#A8D94D', icon: Heart, room: 'living' },
  { key: 'bladder', label: 'Banheiro', color: '#55C5E8', icon: Activity, room: 'bathroom', invert: true },
];

function actionToMascotMood(action: PetPhysicalAction, fallback: PetEmotionMood): MascotMood {
  switch (action) {
    case 'walk':
    case 'come':
    case 'fetch':
    case 'chase':
      return 'walk';
    case 'run':
      return 'walk';
    case 'jump':
    case 'lake_jump':
    case 'stack_cheer':
      return 'jump';
    case 'sit':
    case 'lie':
    case 'sofa_sit':
    case 'rug_lie':
    case 'stretch':
    case 'yawn':
      return 'rest';
    case 'sleep':
      return 'sleep';
    case 'eat':
    case 'drink':
      return 'eating';
    case 'dance':
    case 'tug':
    case 'pet':
      return 'celebrate';
    case 'sniff':
    case 'observe':
    case 'investigate':
      return 'ear_play';
    case 'bath_shake':
      return 'happy';
    case 'sneeze':
    case 'refuse':
      return 'rest';
    case 'wake':
    case 'stand':
      return 'happy';
    default:
      if (fallback === 'sleepy') return 'sleep';
      if (fallback === 'happy' || fallback === 'excited' || fallback === 'affectionate') return 'happy';
      return 'idle';
  }
}

function buildCareStatsKey(patientId: string, state: PetWorldState): string {
  return `${patientId}:${Math.round(state.needs.hunger)}:${Math.round(state.needs.hygiene)}:${Math.round(state.needs.energy)}:${Math.round(state.needs.fun)}`;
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
  onAddFoodToInventory,
  onFetchPetDoc,
  onSyncPetWorld,
}: Props) {
  const [world, setWorld] = useState<PetWorldState>(() => loadPetWorldState(pet.patientId, pet));
  const [syncStatus, setSyncStatus] = useState<'saved' | 'saving' | 'offline'>(() =>
    typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'saved'
  );
  const [syncErrorInfo, setSyncErrorInfo] = useState<{ code: string; target: string } | null>(null);
  const [speech, setSpeech] = useState<string>(`Oi! Eu sou ${pet.name}. Vamos cuidar e brincar juntos!`);
  const [tempEmotion, setTempEmotion] = useState<PetEmotionMood | null>(null);
  const [kitchenZone, setKitchenZone] = useState<KitchenStorageZone>('fruitbowl');
  const [guardianOpen, setGuardianOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [toyDrawerOpen, setToyDrawerOpen] = useState(false);
  const [activeClosetTab, setActiveClosetTab] = useState<keyof ClosetOutfit>('hat');
  const [checkupDone, setCheckupDone] = useState(false);
  const [lakeSplashing, setLakeSplashing] = useState(false);
  const [lakePhase, setLakePhase] = useState<'none' | 'run' | 'crouch' | 'leap' | 'swim' | 'shake'>('none');
  const [petPosX, setPetPosX] = useState(50);
  const [petPosY, setPetPosY] = useState<number | null>(null); // override % top when jumping lake or lying
  const [petFacing, setPetFacing] = useState<1 | -1>(1);
  const [bowlFilled, setBowlFilled] = useState(false);
  const [decoration, setDecoration] = useState(pet.decoration || 'meadow');
  const [selectedAccessory, setSelectedAccessory] = useState(accessory);
  const [savingSpecies, setSavingSpecies] = useState(false);
  const [bathHint, setBathHint] = useState<string>('Passe a esponja com sabão sobre o mascote.');

  // Stage 3 Physical Toys state
  const [activeBall, setActiveBall] = useState<ActiveBallState | null>(null);
  const [basketActive, setBasketActive] = useState(false);
  const [basketPos, setBasketPos] = useState({ x: 80, y: 78 });
  const [basketHasBall, setBasketHasBall] = useState(false);
  const [portablePillowPos, setPortablePillowPos] = useState<{ x: number; y: number } | null>(null);
  const [ropeActive, setRopeActive] = useState(false);
  const [blocksActive, setBlocksActive] = useState(false);
  const [blocks, setBlocks] = useState<ToyBlock[]>(INITIAL_BLOCKS);
  const [squeakyActive, setSqueakyActive] = useState(false);
  const [butterflyActive, setButterflyActive] = useState(false);
  const [butterflyPos, setButterflyPos] = useState({ x: 68, y: 28 });
  const [mysteryBoxActive, setMysteryBoxActive] = useState(false);
  const [mysteryBoxOpened, setMysteryBoxOpened] = useState(false);
  // Etapa 1 unified active toy slot (rope, plush, disc, rattle, sorter, bubbles, sensory)
  const [stageToyId, setStageToyId] = useState<WorldToyId | null>(null);
  const [stageToyDropPoint, setStageToyDropPoint] = useState<{ x: number; y: number } | null>(null);
  const [mascotPose, setMascotPose] = useState<{ headDip: boolean; tugTilt: number; offsetY: number | null }>({
    headDip: false,
    tugTilt: 0,
    offsetY: null,
  });
  const ballAutoReturnRef = useRef<number | null>(null);
  const drawerDragCandidateRef = useRef<{ toyId: WorldToyId; x: number; y: number; promoted: boolean } | null>(null);

  // Pointer drag state (works seamlessly for touch + mouse)
  const [dragKind, setDragKind] = useState<DragKind | null>(null);
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);
  const dragVelocityRef = useRef<{ lastX: number; lastY: number; lastT: number; vx: number; vy: number }>({
    lastX: 0,
    lastY: 0,
    lastT: 0,
    vx: 0,
    vy: 0,
  });

  const stageRef = useRef<HTMLDivElement | null>(null);
  const mascotRef = useRef<HTMLDivElement | null>(null);
  const actionTimerRef = useRef<number | null>(null);
  const speechTimerRef = useRef<number | null>(null);
  const emotionTimerRef = useRef<number | null>(null);
  const strokeRef = useRef<{ lastX: number; lastTime: number; accum: number }>({
    lastX: 0,
    lastTime: 0,
    accum: 0,
  });
  const scrubRef = useRef<{ lastX: number; lastY: number }>({ lastX: 0, lastY: 0 });
  const syncTimerRef = useRef<number | null>(null);
  // Firestore-first sync tracking
  const hydratedPatientRef = useRef<string | null>(null);
  const lastSyncedRef = useRef<string>(buildCareStatsKey(pet.patientId, world));
  const lastWorldSigRef = useRef<string>(buildWorldSyncSignature(pet.patientId, world));
  const worldRef = useRef<PetWorldState>(world);
  worldRef.current = world;
  const remoteMetaRef = useRef<{ exists: boolean; doc: SaluvePet | null }>({
    exists: true,
    doc: pet,
  });
  const permissionWarnedRef = useRef(false);
  const prevPatientRef = useRef<string>(pet.patientId);
  const lakeTimersRef = useRef<number[]>([]);
  const fetchTimersRef = useRef<number[]>([]);

  const profile = SPECIES_PROFILES[species] || SPECIES_PROFILES.fox;
  const currentRoomDef = ROOMS.find((r) => r.id === world.room) || ROOMS[0];

  // Clear timers on unmount
  useEffect(() => {
    return () => {
      if (actionTimerRef.current) window.clearTimeout(actionTimerRef.current);
      if (speechTimerRef.current) window.clearTimeout(speechTimerRef.current);
      if (emotionTimerRef.current) window.clearTimeout(emotionTimerRef.current);
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
      lakeTimersRef.current.forEach((t) => window.clearTimeout(t));
      fetchTimersRef.current.forEach((t) => window.clearTimeout(t));
      if (ballAutoReturnRef.current) window.clearTimeout(ballAutoReturnRef.current);
    };
  }, []);

  // Configure audio engine whenever species / volume / reducedMotion / therapistSettings changes
  const effectiveReducedMotion = world.reducedMotion || world.therapistSettings.reduceAnimations || world.therapistSettings.lowStimulus;
  const effectiveVolume = world.therapistSettings.reduceSounds || world.therapistSettings.lowStimulus ? world.soundVolume * 0.4 : world.soundVolume;
  const totalXp = (pet.xp || 0) + world.xpBonus;
  const petLevelInfo = useMemo(() => computePetLevel(totalXp), [totalXp]);
  const prevLevelRef = useRef<number>(petLevelInfo.level);

  useEffect(() => {
    foxAudio.setSpecies(species);
    foxAudio.setVolume(effectiveVolume);
    foxAudio.setMuted(world.soundMuted);
    foxAudio.configure({ calmMode: effectiveReducedMotion });
  }, [species, effectiveVolume, world.soundMuted, effectiveReducedMotion]);

  // Reload local cache immediately when patient changes (never when species changes!)
  useEffect(() => {
    if (prevPatientRef.current !== pet.patientId) {
      prevPatientRef.current = pet.patientId;
      hydratedPatientRef.current = null;
      const loaded = loadPetWorldState(pet.patientId, pet);
      setWorld(loaded);
      lastSyncedRef.current = buildCareStatsKey(pet.patientId, loaded);
      lastWorldSigRef.current = buildWorldSyncSignature(pet.patientId, loaded);
      setDecoration(pet.decoration || 'meadow');
      setSelectedAccessory(accessory);
      setPetPosX(50);
      setPetPosY(null);
      setActiveBall(null);
      setPortablePillowPos(null);
      setTempEmotion(null);
      setSpeech(`Oi! Que bom te ver de novo, ${pet.name}!`);
    }
  }, [pet.patientId, pet, accessory]);

  useEffect(() => {
    setSelectedAccessory(accessory);
  }, [accessory]);

  // Helper to push full extended state to Firestore safely (zero console.error)
  const flushWorldToCloud = useCallback(
    async (patientId: string, stateToSync: PetWorldState, sig: string) => {
      if (!onSyncPetWorld) return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setPetWorldDirty(patientId, true);
        setSyncStatus('offline');
        setSyncErrorInfo({ code: 'offline', target: '' });
        return;
      }
      setSyncStatus('saving');
      const payload = extractPetWorldFirestorePayload(stateToSync);
      const baseDoc = remoteMetaRef.current.doc || pet;
      const createBase: PetCreateBaseData = {
        ownerId: baseDoc.ownerId,
        patientId,
        name: baseDoc.name,
        species: baseDoc.species,
        accessory: baseDoc.accessory,
        decoration: baseDoc.decoration,
        stage: baseDoc.stage,
        xp: baseDoc.xp,
        feedsCount: baseDoc.feedsCount,
        missionsCompleted: baseDoc.missionsCompleted,
        inventory: baseDoc.inventory,
      };
      const res = await onSyncPetWorld(patientId, payload, {
        hasRemoteDoc: remoteMetaRef.current.exists,
        existingDoc: remoteMetaRef.current.doc,
        createBase,
      });
      if (res.ok) {
        remoteMetaRef.current = {
          exists: true,
          doc: { ...(remoteMetaRef.current.doc || pet), ...payload },
        };
        lastWorldSigRef.current = sig;
        lastSyncedRef.current = buildCareStatsKey(patientId, stateToSync);
        setPetWorldDirty(patientId, false);
        setSyncErrorInfo(null);
        setSyncStatus('saved');
      } else {
        setPetWorldDirty(patientId, true);
        setSyncStatus('offline');
        setSyncErrorInfo({ code: res.code, target: res.target });
        if (!permissionWarnedRef.current) {
          permissionWarnedRef.current = true;
          console.warn(
            `Persistência estendida do Mundo dos Mascotes em fallback local (${res.code}):`,
            {
              code: res.code,
              op: res.op,
              target: res.target,
              sentKeys: res.sentKeys,
              diagnostic: res.diagnostic || null,
            }
          );
        }
      }
    },
    [onSyncPetWorld, pet]
  );

  // Hydrate from Firestore as PRIMARY source of truth (merges safely without regressing progress)
  useEffect(() => {
    let cancelled = false;
    const pid = pet.patientId;
    if (!onFetchPetDoc) {
      hydratedPatientRef.current = pid;
      return;
    }
    if (hydratedPatientRef.current === pid) return;

    const runHydration = async () => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        hydratedPatientRef.current = pid;
        setSyncStatus('offline');
        setSyncErrorInfo({ code: 'offline', target: '' });
        return;
      }
      const fetchRes = await onFetchPetDoc(pid);
      if (cancelled) return;

      if (fetchRes.errorCode) {
        remoteMetaRef.current = { exists: true, doc: pet };
        hydratedPatientRef.current = pid;
        setSyncStatus('offline');
        setSyncErrorInfo({ code: `get:${fetchRes.errorCode}`, target: '' });
        if (!permissionWarnedRef.current) {
          permissionWarnedRef.current = true;
          console.warn(`Leitura remota de pets/${pid} em fallback local (${fetchRes.errorCode}).`);
        }
        return;
      }

      remoteMetaRef.current = { exists: fetchRes.exists, doc: fetchRes.data || pet };
      const effectivePet = fetchRes.data || pet;
      const remoteState = fetchRes.exists ? deserializePetWorldFromPetDoc(effectivePet) : null;
      const hasCache = hasLocalPetWorldCache(pid);
      const localState = hasCache ? loadPetWorldState(pid, effectivePet) : null;
      const dirty = isPetWorldDirty(pid);

      const { state: merged, shouldUpload } = mergePetWorldStates(
        remoteState,
        localState,
        dirty,
        effectivePet
      );

      hydratedPatientRef.current = pid;
      const mergedSig = buildWorldSyncSignature(pid, merged);
      lastWorldSigRef.current = mergedSig;
      lastSyncedRef.current = buildCareStatsKey(pid, merged);
      setWorld(merged);
      savePetWorldState(pid, merged);
      if (fetchRes.data?.decoration) {
        setDecoration(fetchRes.data.decoration);
      }

      if ((shouldUpload || !fetchRes.exists) && onSyncPetWorld) {
        await flushWorldToCloud(pid, merged, mergedSig);
      } else {
        setSyncErrorInfo(null);
        setSyncStatus('saved');
      }
    };

    void runHydration();
    return () => {
      cancelled = true;
    };
  }, [pet.patientId, pet, onFetchPetDoc, onSyncPetWorld, flushWorldToCloud]);

  // Persist local cache immediately (offline fallback shared across all 6 species)
  useEffect(() => {
    savePetWorldState(pet.patientId, world);
  }, [pet.patientId, world]);

  // Reconnect flush for queued offline edits
  useEffect(() => {
    const handleOnline = () => {
      if (isPetWorldDirty(pet.patientId)) {
        const current = worldRef.current;
        const sig = buildWorldSyncSignature(pet.patientId, current);
        void flushWorldToCloud(pet.patientId, current, sig);
      } else {
        setSyncStatus('saved');
      }
    };
    const handleOffline = () => {
      setSyncStatus('offline');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [pet.patientId, flushWorldToCloud]);

  // Debounced Firestore sync ONLY when persisted world signature actually changes
  useEffect(() => {
    if (hydratedPatientRef.current !== pet.patientId) return;
    if (onSyncPetWorld) {
      const sig = buildWorldSyncSignature(pet.patientId, world);
      if (sig === lastWorldSigRef.current) return;
      setPetWorldDirty(pet.patientId, true);
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setSyncStatus('offline');
        return;
      }
      setSyncStatus('saving');
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
      const snapshot = world;
      syncTimerRef.current = window.setTimeout(() => {
        void flushWorldToCloud(pet.patientId, snapshot, sig);
      }, 2000);
      return () => {
        if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
      };
    }

    // Fallback legado: apenas careStats se onSyncPetWorld não for fornecido
    if (!onSyncCareStats) return;
    const key = buildCareStatsKey(pet.patientId, world);
    if (key === lastSyncedRef.current) return;
    if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    const payload = {
      feeding: Math.round(world.needs.hunger),
      hygiene: Math.round(world.needs.hygiene),
      rest: Math.round(world.needs.energy),
      fun: Math.round(world.needs.fun),
    };
    syncTimerRef.current = window.setTimeout(() => {
      lastSyncedRef.current = key;
      void onSyncCareStats(payload).catch(() => {
        // Handled cleanly in SaluvePlayView
      });
    }, 3500);
    return () => {
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    };
  }, [world, pet.patientId, onSyncPetWorld, onSyncCareStats, flushWorldToCloud]);

  // Gentle real-time evolution ticker (every 10s)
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

  const flashEmotion = useCallback((emotion: PetEmotionMood, durationMs = 4200) => {
    setTempEmotion(emotion);
    if (emotionTimerRef.current) window.clearTimeout(emotionTimerRef.current);
    emotionTimerRef.current = window.setTimeout(() => setTempEmotion(null), durationMs);
  }, []);

  const say = useCallback(
    (text: string, durationMs = 4600, allowVoice = false) => {
      setSpeech(text);
      if (allowVoice) {
        speakPtBr(text, species, world.voiceReplyEnabled, world.soundVolume);
      }
      if (speechTimerRef.current) window.clearTimeout(speechTimerRef.current);
      speechTimerRef.current = window.setTimeout(() => setSpeech(''), durationMs);
    },
    [species, world.voiceReplyEnabled, world.soundVolume]
  );

  const scheduleIdle = useCallback((delayMs: number) => {
    if (actionTimerRef.current) window.clearTimeout(actionTimerRef.current);
    actionTimerRef.current = window.setTimeout(() => {
      setWorld((prev) =>
        prev.isSleeping || prev.action === 'sleep' ? prev : { ...prev, action: 'idle' }
      );
    }, delayMs);
  }, []);

  // Derive mood & low-need hint
  const derived = useMemo(() => deriveMoodAndHint(world, species), [world, species]);
  const displayEmotion: PetEmotionMood = tempEmotion || derived.mood;
  const emotionMeta = EMOTION_LABELS[displayEmotion] || EMOTION_LABELS.calm;
  const dirtStage = getDirtStage(world.needs.hygiene);
  const mascotMood = actionToMascotMood(world.action, displayEmotion);

  // Move mascot helper
  const moveMascotTo = useCallback((targetX: number) => {
    const clampedX = Math.max(16, Math.min(84, targetX));
    setPetFacing(clampedX < petPosX ? -1 : 1);
    setPetPosX(clampedX);
  }, [petPosX]);

  // Trigger a physical action via the state machine
  const performAction = useCallback(
    (
      requested: PetPhysicalAction,
      text: string,
      opts?: {
        durationMs?: number;
        moveX?: number;
        emotion?: PetEmotionMood;
        sound?: Parameters<typeof foxAudio.play>[0];
        speak?: boolean;
        onAllowed?: () => void;
      }
    ): boolean => {
      const check = canStartAction(world.action, world.isSleeping, requested);
      if (!check.allowed) {
        foxAudio.play('emotion_frustrated');
        flashEmotion('frustrated', 2800);
        say(check.reason || 'Espere um pouquinho para fazer isso!', 3600, opts?.speak);
        setWorld((prev) => ({ ...prev, queuedAction: check.shouldQueue ? requested : null }));
        return false;
      }
      if (opts?.moveX !== undefined) {
        moveMascotTo(opts.moveX);
      }
      if (opts?.sound) {
        foxAudio.play(opts.sound);
      }
      if (opts?.emotion) {
        flashEmotion(opts.emotion, (opts.durationMs || 2400) + 1200);
      }
      setWorld((prev) => ({
        ...prev,
        isSleeping: requested === 'sleep' ? true : check.shouldWake ? false : requested === 'wake' ? false : prev.isSleeping,
        action: requested,
        actionStartedAt: Date.now(),
        actionEndsAt: Date.now() + (opts?.durationMs || 2200),
      }));
      say(text, (opts?.durationMs || 2600) + 1500, opts?.speak);
      if (requested !== 'sleep' && requested !== 'sit' && requested !== 'sofa_sit' && requested !== 'rug_lie' && requested !== 'lie') {
        scheduleIdle(opts?.durationMs || 2200);
      }
      opts?.onAllowed?.();
      return true;
    },
    [world.action, world.isSleeping, moveMascotTo, flashEmotion, say, scheduleIdle]
  );

  // Switch room cleanly
  const goToRoom = useCallback(
    (room: WorldRoomId, announce = true) => {
      foxAudio.play('click');
      setWorld((prev) => ({
        ...prev,
        room,
        action: prev.isSleeping ? 'sleep' : 'idle',
      }));
      setPetPosY(null);
      setLakePhase('none');
      setLakeSplashing(false);
      if (room === 'bathroom' && world.soapCoverage >= 35) {
        setBathHint('Agora arraste o chuveirinho para enxaguar toda a espuma!');
      } else if (room === 'bathroom') {
        setBathHint('Passe a esponja com sabão sobre o mascote.');
      }
      if (announce) {
        const label = ROOMS.find((r) => r.id === room)?.label || room;
        say(`Chegamos: ${label}!`, 2600);
      }
    },
    [world.soapCoverage, say]
  );

  // Check if pointer is inside mascot hitbox
  const isOverMascot = useCallback((clientX: number, clientY: number, pad = 28) => {
    const el = mascotRef.current;
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    return (
      clientX >= rect.left - pad &&
      clientX <= rect.right + pad &&
      clientY >= rect.top - pad &&
      clientY <= rect.bottom + pad
    );
  }, []);

  // Gentle petting via pointer movement over mascot
  const handleMascotPointerMove = (e: React.PointerEvent) => {
    if (dragKind) return;
    if (!(e.buttons & 1) && e.pointerType === 'mouse') return;
    const now = Date.now();
    const s = strokeRef.current;
    const dx = Math.abs(e.clientX - s.lastX);
    if (now - s.lastTime < 220) {
      s.accum += dx;
    } else {
      s.accum = dx;
    }
    s.lastX = e.clientX;
    s.lastTime = now;
    if (s.accum > 70) {
      s.accum = 0;
      foxAudio.play('pet');
      flashEmotion('affectionate', 3400);
      setWorld((prev) => {
        const nextNeeds = {
          ...prev.needs,
          wellbeing: clamp(prev.needs.wellbeing + 4, 10, 100),
          fun: clamp(prev.needs.fun + 2, 20, 100),
        };
        return {
          ...prev,
          isSleeping: false,
          action: 'pet',
          needs: nextNeeds,
          shortHistory: pushHistory(prev, `${pet.name} recebeu um carinho especial.`),
        };
      });
      say(
        activeBall && (activeBall.phase === 'fetched' || activeBall.phase === 'returned')
          ? `${profile.petLine} Quer lançar a bola de novo?`
          : profile.petLine,
        3000
      );
      if (activeBall && activeBall.phase === 'returned' && ballAutoReturnRef.current) {
        window.clearTimeout(ballAutoReturnRef.current);
        ballAutoReturnRef.current = window.setTimeout(() => {
          setActiveBall(null);
          say('Guardei a bola na caixa de brinquedos!', 2400);
        }, 12000);
      }
      scheduleIdle(1600);
    }
  };

  // --- STAGE 3 + ETAPA 1: PHYSICS BALL LOOP (abaixar cabeça, pegar com boca, devolver e auto-guardar) ---
  const triggerBallFetchSequence = useCallback(
    (landingX: number) => {
      fetchTimersRef.current.forEach((t) => window.clearTimeout(t));
      fetchTimersRef.current = [];
      if (ballAutoReturnRef.current) {
        window.clearTimeout(ballAutoReturnRef.current);
        ballAutoReturnRef.current = null;
      }
      moveMascotTo(landingX);
      setWorld((prev) => ({ ...prev, action: 'observe' }));
      say('Olha a bola! Vou pegar!', 2200);
      foxAudio.play('play');

      const t1 = window.setTimeout(() => {
        setWorld((prev) => ({ ...prev, action: 'run' }));
        foxAudio.play('run');
      }, 260);

      // Abaixa a cabeça para pegar a bola
      const t2 = window.setTimeout(() => {
        setMascotPose((p) => ({ ...p, headDip: true }));
        setWorld((prev) => ({ ...prev, action: 'investigate' }));
      }, 920);

      // Pega com a boca/patas e retorna carregando
      const t3 = window.setTimeout(() => {
        setMascotPose((p) => ({ ...p, headDip: false }));
        setActiveBall((b) => (b ? { ...b, phase: 'fetched', x: landingX, y: 72 } : null));
        setWorld((prev) => ({ ...prev, action: 'fetch' }));
        foxAudio.play('jump');
        moveMascotTo(50);
      }, 1220);

      // Solta pertinho do usuário e inicia auto-retorno ocioso
      const t4 = window.setTimeout(() => {
        setActiveBall((b) => (b ? { ...b, phase: 'returned', x: 50, y: 80, vx: 0, vy: 0 } : null));
        setWorld((prev) => {
          const nextNeeds = {
            ...prev.needs,
            fun: clamp(prev.needs.fun + 9, 20, 100),
            wellbeing: clamp(prev.needs.wellbeing + 4, 10, 100),
            energy: clamp(prev.needs.energy - 2, 20, 100),
          };
          return {
            ...prev,
            action: 'idle',
            coins: prev.coins + 3,
            needs: nextNeeds,
            shortHistory: pushHistory(prev, `${pet.name} buscou e devolveu a bola!`),
          };
        });
        flashEmotion('excited', 3200);
        foxAudio.play('emotion_excited');
        say('Trouxe a bola! Jogue de novo ou faça um carinho!', 3200);

        ballAutoReturnRef.current = window.setTimeout(() => {
          setActiveBall(null);
          say('Bola guardada na caixa de brinquedos!', 2400);
        }, 12000);
      }, 1980);

      fetchTimersRef.current = [t1, t2, t3, t4];
    },
    [moveMascotTo, pet.name, flashEmotion, say]
  );

  // Physics animation loop for thrown ball
  useEffect(() => {
    if (!activeBall || activeBall.phase !== 'flying') return;
    let rafId = 0;
    let lastTs = performance.now();
    const step = (ts: number) => {
      const dt = Math.min(0.04, Math.max(0.004, (ts - lastTs) / 1000));
      lastTs = ts;
      let landedAtX: number | null = null;
      let scoredBasket = false;

      setActiveBall((prev) => {
        if (!prev || prev.phase !== 'flying') return prev;
        let { x, y, vx, vy } = prev;
        const gravity = 195;
        const floorY = 82;
        vy += gravity * dt;
        x += vx * dt;
        y += vy * dt;

        // Walls
        if (x < 8) {
          x = 8;
          vx = Math.abs(vx) * 0.72;
          foxAudio.play('soft_drop');
        } else if (x > 92) {
          x = 92;
          vx = -Math.abs(vx) * 0.72;
          foxAudio.play('soft_drop');
        }

        // Ceiling
        if (y < 14) {
          y = 14;
          vy = Math.abs(vy) * 0.5;
        }

        // Basket hit check
        if (basketActive && Math.abs(x - basketPos.x) < 10 && Math.abs(y - basketPos.y) < 12 && vy > 0) {
          scoredBasket = true;
          return { ...prev, x: basketPos.x, y: basketPos.y - 4, vx: 0, vy: 0, phase: 'idle' };
        }

        // Floor bounce
        if (y >= floorY) {
          y = floorY;
          if (Math.abs(vy) > 18) {
            vy = -vy * prev.bounce;
            vx *= 0.84;
            foxAudio.play('soft_drop');
          } else {
            vy = 0;
            vx *= 0.78;
            if (Math.abs(vx) < 3) {
              vx = 0;
              landedAtX = x;
              return { ...prev, x, y, vx: 0, vy: 0, phase: 'landed' };
            }
          }
        }
        return { ...prev, x, y, vx, vy };
      });

      if (scoredBasket) {
        setBasketHasBall(true);
        foxAudio.play('celebrate');
        flashEmotion('excited', 4000);
        setWorld((prev) => ({
          ...prev,
          action: 'stack_cheer',
          coins: prev.coins + 8,
          needs: {
            ...prev.needs,
            fun: clamp(prev.needs.fun + 14, 20, 100),
            wellbeing: clamp(prev.needs.wellbeing + 8, 10, 100),
          },
          shortHistory: pushHistory(prev, 'Cesta! A bola caiu certinho no cesto!'),
        }));
        say('Cestinha! Que jogada incrível! +8 moedas!', 3800, true);
        scheduleIdle(2200);
        return;
      }

      if (landedAtX !== null) {
        triggerBallFetchSequence(landedAtX);
        return;
      }
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [activeBall?.phase, basketActive, basketPos.x, basketPos.y, flashEmotion, say, scheduleIdle, triggerBallFetchSequence]);

  // Smooth butterfly flight loop
  useEffect(() => {
    if (!butterflyActive) return;
    let tick = 0;
    const id = window.setInterval(() => {
      if (world.reducedMotion) return;
      tick += 0.4;
      const nx = 50 + Math.sin(tick * 0.9) * 32;
      const ny = 28 + Math.cos(tick * 1.4) * 14;
      setButterflyPos({ x: nx, y: ny });
    }, 520);
    return () => window.clearInterval(id);
  }, [butterflyActive, world.reducedMotion]);

  // Launch ball programmatically (for command "Pegue a bola" or drop from drawer)
  const launchBallQuick = useCallback(
    (variant: 'classic' | 'big' | 'mini' = 'classic', dropAt?: { x: number; y: number }) => {
      if (ballAutoReturnRef.current) {
        window.clearTimeout(ballAutoReturnRef.current);
        ballAutoReturnRef.current = null;
      }
      const def =
        WORLD_TOYS_CATALOG.find((t) => t.id === `ball_${variant}`) || WORLD_TOYS_CATALOG[0];
      setBasketHasBall(false);
      const sx = dropAt ? clamp(dropAt.x, 12, 88) : 50;
      const sy = dropAt ? clamp(dropAt.y, 20, 68) : 52;
      const dir = sx > 50 ? -1 : 1;
      setActiveBall({
        variant,
        bounce: def.bounce || 0.72,
        size: def.size || 46,
        x: sx,
        y: sy,
        vx: dir * (48 + Math.random() * 28),
        vy: -58,
        phase: 'flying',
      });
      foxAudio.play('play');
    },
    []
  );

  // --- STAGE 4: FOREST LAKE JUMP SEQUENCE ---
  const triggerLakeJump = useCallback(() => {
    const check = canStartAction(world.action, world.isSleeping, 'lake_jump');
    if (!check.allowed) {
      foxAudio.play('emotion_frustrated');
      flashEmotion('frustrated', 2800);
      say(check.reason || 'Espere terminar o que estou fazendo antes do mergulho!');
      return;
    }
    lakeTimersRef.current.forEach((t) => window.clearTimeout(t));
    lakeTimersRef.current = [];
    if (world.room !== 'forest') {
      setWorld((prev) => ({ ...prev, room: 'forest' }));
    }
    setLakePhase('run');
    setPetFacing(1);
    setPetPosX(28);
    setPetPosY(null);
    setWorld((prev) => ({ ...prev, action: 'run', isSleeping: false }));
    say('Correndo até a beira do lago!', 2200, true);
    foxAudio.play('run');

    const t1 = window.setTimeout(() => {
      setLakePhase('crouch');
      setWorld((prev) => ({ ...prev, action: 'sit' }));
      say('Preparar…', 1000);
    }, 650);

    const t2 = window.setTimeout(() => {
      setLakePhase('leap');
      setPetPosX(56);
      setPetPosY(46);
      setWorld((prev) => ({ ...prev, action: 'lake_jump' }));
      foxAudio.play('jump');
    }, 1150);

    const t3 = window.setTimeout(() => {
      setLakePhase('swim');
      setLakeSplashing(true);
      setPetPosY(64);
      foxAudio.play('splash_big');
      flashEmotion('excited', 3800);
      say('Splash! Que água gostosa e fresquinha!', 2600);
    }, 1680);

    const t4 = window.setTimeout(() => {
      setLakeSplashing(false);
      setLakePhase('shake');
      setPetPosX(30);
      setPetPosY(null);
      setWorld((prev) => {
        const nextNeeds = {
          ...prev.needs,
          fun: clamp(prev.needs.fun + 16, 20, 100),
          hygiene: clamp(prev.needs.hygiene + 12, 22, 100),
          wellbeing: clamp(prev.needs.wellbeing + 8, 10, 100),
          energy: clamp(prev.needs.energy - 4, 20, 100),
        };
        return {
          ...prev,
          action: 'bath_shake',
          coins: prev.coins + 6,
          needs: nextNeeds,
          shortHistory: pushHistory(prev, `${pet.name} pulou e nadou no lago da floresta!`, 'forest'),
        };
      });
      foxAudio.play('shake');
      say('Brrr! Sacudindo as gotinhas!', 2400);
    }, 3250);

    const t5 = window.setTimeout(() => {
      setLakePhase('none');
      setWorld((prev) => ({ ...prev, action: 'idle' }));
    }, 4450);

    lakeTimersRef.current = [t1, t2, t3, t4, t5];
  }, [world.action, world.isSleeping, world.room, pet.name, flashEmotion, say]);

  // --- ETAPA 1: SINGLE ACTIVE TOY LIFECYCLE & PUT-AWAY ---
  const putAwayAllToys = useCallback(
    (message?: string, keepBasket = false) => {
      fetchTimersRef.current.forEach((t) => window.clearTimeout(t));
      fetchTimersRef.current = [];
      if (ballAutoReturnRef.current) {
        window.clearTimeout(ballAutoReturnRef.current);
        ballAutoReturnRef.current = null;
      }
      setStageToyId(null);
      setStageToyDropPoint(null);
      setActiveBall(null);
      setRopeActive(false);
      setBlocksActive(false);
      setSqueakyActive(false);
      setButterflyActive(false);
      setMysteryBoxActive(false);
      setMysteryBoxOpened(false);
      setPortablePillowPos(null);
      if (!keepBasket) {
        setBasketActive(false);
        setBasketHasBall(false);
      }
      setMascotPose({ headDip: false, tugTilt: 0, offsetY: null });
      if (message) say(message, 2600);
    },
    [say]
  );

  const hasActiveToy = Boolean(
    stageToyId ||
      activeBall ||
      ropeActive ||
      blocksActive ||
      squeakyActive ||
      butterflyActive ||
      mysteryBoxActive ||
      portablePillowPos ||
      basketActive
  );

  const handleSetMascotAction = useCallback(
    (action: PetPhysicalAction, emotion?: PetEmotionMood) => {
      setWorld((prev) => ({ ...prev, isSleeping: false, action }));
      if (emotion) flashEmotion(emotion, 2800);
    },
    [flashEmotion]
  );

  const handleSetMascotPose = useCallback(
    (pose: { headDip?: boolean; tugTilt?: number; offsetY?: number | null }) => {
      setMascotPose((prev) => ({
        headDip: pose.headDip !== undefined ? pose.headDip : prev.headDip,
        tugTilt: pose.tugTilt !== undefined ? pose.tugTilt : prev.tugTilt,
        offsetY: pose.offsetY !== undefined ? pose.offsetY : prev.offsetY,
      }));
    },
    []
  );

  const handleToyReward = useCallback((reward: ToyRewardPayload) => {
    setWorld((prev) => {
      const nextBase = {
        hunger: prev.needs.hunger,
        hygiene: prev.needs.hygiene,
        health: prev.needs.health,
        energy: clamp(prev.needs.energy + (reward.energyDelta || 0), 20, 100),
        fun: clamp(prev.needs.fun + (reward.funDelta || 0), 20, 100),
        bladder: prev.needs.bladder,
      };
      const coinsDelta = reward.coinsDelta || 0;
      return {
        ...prev,
        coins: prev.coins + coinsDelta,
        coinLedger:
          coinsDelta > 0 && reward.historyText
            ? [{ id: `ct_${Date.now()}`, at: Date.now(), delta: coinsDelta, reason: reward.historyText }, ...prev.coinLedger].slice(0, 25)
            : prev.coinLedger,
        needs: {
          ...nextBase,
          wellbeing: clamp(computeWellbeing(nextBase) + (reward.wellbeingDelta || 0), 10, 100),
        },
        shortHistory: reward.historyText ? pushHistory(prev, reward.historyText) : prev.shortHistory,
      };
    });
  }, []);

  const handleToyAutoReturn = useCallback(
    (message?: string) => {
      putAwayAllToys(message || 'Brinquedo guardado de volta na caixa!');
    },
    [putAwayAllToys]
  );

  // --- ACTIVATE TOY FROM COLLAPSED DRAWER (tap OR pointer-drop!) ---
  const handleSelectToy = useCallback(
    (toyId: WorldToyId, dropAt?: { x: number; y: number }) => {
      setToyDrawerOpen(false);
      foxAudio.play('click');
      if (toyId === 'basket') {
        setBasketActive((v) => {
          const next = !v;
          if (next) {
            if (dropAt) setBasketPos({ x: clamp(dropAt.x, 14, 86), y: Math.max(66, clamp(dropAt.y, 66, 82)) });
            say('Cesto posicionado! Arraste onde quiser e jogue a bola nele!');
          } else {
            say('Cesto guardado na caixa!');
          }
          return next;
        });
        return;
      }

      const isBall = toyId === 'ball_classic' || toyId === 'ball_big' || toyId === 'ball_mini';
      putAwayAllToys(undefined, isBall);

      if (toyId === 'ball_classic') {
        launchBallQuick('classic', dropAt);
        return;
      }
      if (toyId === 'ball_big') {
        launchBallQuick('big', dropAt);
        return;
      }
      if (toyId === 'ball_mini') {
        launchBallQuick('mini', dropAt);
        return;
      }
      if (
        toyId === 'rope' ||
        toyId === 'plush' ||
        toyId === 'disc' ||
        toyId === 'rattle' ||
        toyId === 'sorter' ||
        toyId === 'bubbles' ||
        toyId === 'sensory'
      ) {
        setStageToyDropPoint(dropAt || null);
        setStageToyId(toyId);
        return;
      }
      if (toyId === 'pillow') {
        setPortablePillowPos(dropAt ? { x: clamp(dropAt.x, 16, 84), y: Math.max(68, clamp(dropAt.y, 68, 82)) } : { x: 30, y: 78 });
        say('Travesseiro portátil pronto! Toque nele para o mascote deitar e descansar!');
        return;
      }
      if (toyId === 'blocks') {
        setBlocksActive(true);
        setBlocks(INITIAL_BLOCKS);
        say('Arraste os blocos coloridos para empilhar! 3 ou mais juntos = festa!');
        return;
      }
      if (toyId === 'squeaky') {
        setSqueakyActive(true);
        performAction('dance', 'Bip-bip musical! Adoro dançar com esse brinquedo!', {
          durationMs: 2600,
          emotion: 'happy',
          sound: 'squeak',
        });
        return;
      }
      if (toyId === 'butterfly') {
        setButterflyActive(true);
        foxAudio.play('butterfly');
        flashEmotion('curious', 3500);
        say('Uma borboleta! Vou perseguir ela devagarinho!');
        return;
      }
      if (toyId === 'mystery_box') {
        setMysteryBoxActive(true);
        setMysteryBoxOpened(false);
        say('O que será que tem na Caixa Misteriosa? Toque para investigar!');
      }
    },
    [flashEmotion, launchBallQuick, performAction, putAwayAllToys, say]
  );

  // Promote drawer pointer drag into live stage drag once finger/mouse moves >8px
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const c = drawerDragCandidateRef.current;
      if (!c || c.promoted) return;
      if (Math.hypot(e.clientX - c.x, e.clientY - c.y) > 8) {
        c.promoted = true;
        setToyDrawerOpen(false);
        foxAudio.unlock();
        setDragKind({ type: 'inventory_toy', toyId: c.toyId });
        setDragPos({ x: e.clientX, y: e.clientY });
      }
    };
    const onUp = () => {
      const c = drawerDragCandidateRef.current;
      drawerDragCandidateRef.current = null;
      if (c && !c.promoted) {
        handleSelectToy(c.toyId);
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [handleSelectToy]);

  // --- FEEDING (drag & drop onto mascot/bowl) ---
  const handleDeliverFood = (item: KitchenItemDef) => {
    if (world.isSleeping) {
      foxAudio.play('emotion_frustrated');
      flashEmotion('frustrated', 2600);
      say('Shhh… acorde o mascote antes de oferecer comida!');
      return;
    }
    if (world.action === 'bath_scrub' || world.action === 'bath_rinse') {
      foxAudio.play('emotion_frustrated');
      say('Termine o banho primeiro antes do lanchinho!');
      return;
    }
    if (world.needs.hunger >= 95) {
      performAction('refuse', profile.refuseLine, {
        durationMs: 2000,
        emotion: 'calm',
        sound: 'refuse',
      });
      return;
    }
    setBowlFilled(true);
    window.setTimeout(() => setBowlFilled(false), 2600);

    const isDrink = item.kind === 'drink';
    performAction(isDrink ? 'drink' : 'eat', isDrink ? `Glub glub! Que ${item.shortLabel.toLowerCase()} refrescante!` : `Nham nham! Adorei ${item.label.toLowerCase()}!`, {
      durationMs: 2100,
      emotion: 'happy',
      sound: isDrink ? 'drink' : 'eat',
      onAllowed: () => {
        setWorld((prev) => {
          const nextHunger = clamp(prev.needs.hunger + item.hungerBoost, 18, 100);
          const nextEnergy = clamp(prev.needs.energy + item.energyBoost, 20, 100);
          const nextFun = clamp(prev.needs.fun + item.funBoost, 20, 100);
          const nextHealth = clamp(prev.needs.health + item.healthBoost, 35, 100);
          const nextBladder = clamp(prev.needs.bladder + item.bladderIncrease, 0, 96);
          const nextNeedsBase = {
            hunger: nextHunger,
            hygiene: prev.needs.hygiene,
            health: nextHealth,
            energy: nextEnergy,
            fun: nextFun,
            bladder: nextBladder,
          };
          const meals = prev.mealsSinceToilet + 1;
          const spawnPoop = !prev.poopPresent && (nextBladder >= 82 || meals >= 4);
          return {
            ...prev,
            needs: { ...nextNeedsBase, wellbeing: computeWellbeing(nextNeedsBase) },
            coins: prev.coins + 2,
            feedCount: prev.feedCount + 1,
            careCount: prev.careCount + 1,
            lastInteractionAt: Date.now(),
            coinLedger: [{ id: `c_${Date.now()}`, at: Date.now(), delta: 2, reason: `Lanchinho: ${item.shortLabel}` }, ...prev.coinLedger].slice(0, 25),
            lastMealAt: Date.now(),
            mealsSinceToilet: spawnPoop ? 0 : meals,
            poopPresent: prev.poopPresent || spawnPoop,
            shortHistory: pushHistory(prev, `${pet.name} saboreou ${item.label}.`, 'kitchen'),
          };
        });
        if (item.firestoreFoodKey && (pet.inventory?.[item.firestoreFoodKey] || 0) > 0) {
          void onFeedPet(item.firestoreFoodKey).catch(() => {});
        }
        if (item.xpBonus > 0 && onAwardXp) {
          void onAwardXp(Math.min(8, item.xpBonus)).catch(() => {});
        }
      },
    });
  };

  // --- HEALTH POTION / COMPRESS ---
  const handleDeliverPotion = (potionId: 'tea_stars' | 'sun_elixir' | 'breeze_drops') => {
    const potion = HEALTH_POTIONS.find((p) => p.id === potionId);
    if (!potion) return;
    performAction('treat', `Que alívio! O ${potion.label} me deixou bem melhor!`, {
      durationMs: 2400,
      emotion: 'calm',
      sound: 'potion',
      onAllowed: () => {
        setWorld((prev) => {
          const clears = prev.condition && potion.clears.includes(prev.condition);
          const nextRecovery = Math.min(100, prev.conditionRecovery + (clears ? 65 : 35));
          const cured = nextRecovery >= 100 || (!prev.condition && prev.needs.health >= 80);
          const nextHealth = clamp(prev.needs.health + potion.healthBoost, 35, 100);
          const nextEnergy = clamp(prev.needs.energy + potion.energyBoost, 20, 100);
          const nextBase = {
            hunger: prev.needs.hunger,
            hygiene: prev.needs.hygiene,
            health: nextHealth,
            energy: nextEnergy,
            fun: prev.needs.fun,
            bladder: prev.needs.bladder,
          };
          return {
            ...prev,
            condition: cured ? null : prev.condition,
            conditionRecovery: cured ? 0 : nextRecovery,
            needs: { ...nextBase, wellbeing: computeWellbeing(nextBase) },
            coins: prev.coins + 4,
            shortHistory: pushHistory(prev, `${pet.name} recebeu ${potion.label} no laboratório.`, 'health'),
          };
        });
      },
    });
  };

  const handleDeliverCompress = () => {
    foxAudio.play('compress');
    flashEmotion('affectionate', 3200);
    say('Huum… que compressa morna e gostosa na testa!');
    setWorld((prev) => {
      const nextRecovery = Math.min(100, prev.conditionRecovery + 40);
      const cured = nextRecovery >= 100;
      const nextHealth = clamp(prev.needs.health + 12, 35, 100);
      const nextBase = {
        hunger: prev.needs.hunger,
        hygiene: prev.needs.hygiene,
        health: nextHealth,
        energy: prev.needs.energy,
        fun: prev.needs.fun,
        bladder: prev.needs.bladder,
      };
      return {
        ...prev,
        condition: cured ? null : prev.condition,
        conditionRecovery: cured ? 0 : nextRecovery,
        needs: { ...nextBase, wellbeing: computeWellbeing(nextBase) },
        shortHistory: pushHistory(prev, `${pet.name} recebeu compressa gentil.`, 'health'),
      };
    });
  };

  // --- FOREST ITEM DISCOVERY ---
  const handleDeliverForestItem = (itemId: ForestItemId) => {
    const def = FOREST_ITEMS.find((i) => i.id === itemId);
    if (!def) return;
    performAction('sniff', def.speech, {
      durationMs: 2400,
      emotion: 'curious',
      sound: 'discover',
      onAllowed: () => {
        setWorld((prev) => {
          const isNew = !prev.discoveredForest.includes(itemId);
          const nextDiscovered = isNew ? [...prev.discoveredForest, itemId] : prev.discoveredForest;
          const nextBase = {
            hunger: prev.needs.hunger,
            hygiene: prev.needs.hygiene,
            health: prev.needs.health,
            energy: prev.needs.energy,
            fun: clamp(prev.needs.fun + def.funBoost, 20, 100),
            bladder: prev.needs.bladder,
          };
          return {
            ...prev,
            discoveredForest: nextDiscovered,
            coins: prev.coins + (isNew ? def.coins * 2 : def.coins),
            needs: { ...nextBase, wellbeing: computeWellbeing(nextBase) },
            shortHistory: pushHistory(
              prev,
              isNew ? `Descoberta nova na floresta: ${def.label}!` : `${pet.name} observou ${def.label} na floresta.`,
              'forest'
            ),
          };
        });
      },
    });
  };

  // --- GLOBAL POINTER DRAG MOVE & UP ---
  useEffect(() => {
    if (!dragKind) return;

    const handleMove = (e: PointerEvent) => {
      const now = performance.now();
      const v = dragVelocityRef.current;
      if (v.lastT > 0) {
        const dt = Math.max(8, now - v.lastT);
        v.vx = ((e.clientX - v.lastX) / dt) * 1000;
        v.vy = ((e.clientY - v.lastY) / dt) * 1000;
      }
      v.lastX = e.clientX;
      v.lastY = e.clientY;
      v.lastT = now;
      setDragPos({ x: e.clientX, y: e.clientY });

      const stageRect = stageRef.current?.getBoundingClientRect();

      // Continuous scrub for soap sponge & shower head
      if (dragKind.type === 'sponge' && world.room === 'bathroom' && isOverMascot(e.clientX, e.clientY, 24)) {
        const dist = Math.hypot(e.clientX - scrubRef.current.lastX, e.clientY - scrubRef.current.lastY);
        scrubRef.current = { lastX: e.clientX, lastY: e.clientY };
        if (dist > 6) {
          foxAudio.play('soap');
          setWorld((prev) => {
            const nextSoap = clamp(prev.soapCoverage + Math.min(14, dist * 0.25), 0, 100);
            return { ...prev, soapCoverage: nextSoap, action: 'bath_scrub' };
          });
        }
      }

      if (dragKind.type === 'shower' && world.room === 'bathroom' && isOverMascot(e.clientX, e.clientY, 28)) {
        const dist = Math.hypot(e.clientX - scrubRef.current.lastX, e.clientY - scrubRef.current.lastY);
        scrubRef.current = { lastX: e.clientX, lastY: e.clientY };
        if (dist > 6) {
          if (world.soapCoverage < 35) {
            setBathHint('Passe primeiro a esponja com sabão para fazer espuma!');
          } else {
            foxAudio.play('rinse');
            let completedNow = false;
            setWorld((prev) => {
              const nextRinse = clamp(prev.rinseCoverage + Math.min(18, dist * 0.3), 0, 100);
              if (nextRinse >= 92 && prev.soapCoverage >= 35) {
                completedNow = true;
                const nextBase = {
                  hunger: prev.needs.hunger,
                  hygiene: 100,
                  health: clamp(prev.needs.health + 4, 35, 100),
                  energy: prev.needs.energy,
                  fun: clamp(prev.needs.fun + 6, 20, 100),
                  bladder: prev.needs.bladder,
                };
                return {
                  ...prev,
                  soapCoverage: 0,
                  rinseCoverage: 0,
                  action: 'bath_shake',
                  coins: prev.coins + 8,
                  bathCount: prev.bathCount + 1,
                  careCount: prev.careCount + 1,
                  lastInteractionAt: Date.now(),
                  coinLedger: [{ id: `cb_${Date.now()}`, at: Date.now(), delta: 8, reason: 'Banho completo!' }, ...prev.coinLedger].slice(0, 25),
                  needs: { ...nextBase, wellbeing: computeWellbeing(nextBase) },
                  shortHistory: pushHistory(prev, `${pet.name} tomou banho completo e ficou cheiroso!`, 'bathroom'),
                };
              }
              return { ...prev, rinseCoverage: nextRinse, action: 'bath_rinse' };
            });
            if (completedNow) {
              foxAudio.play('clean_sparkle');
              flashEmotion('happy', 4000);
              setBathHint('Banho completo! Cheiroso e brilhando!');
              say('Brrr! Que banho gostoso! Estou limpinho!', 3600, true);
              scheduleIdle(2200);
            }
          }
        }
      }

      // Live reposition for basket & blocks inside stage
      if (stageRect) {
        const px = clamp(((e.clientX - stageRect.left) / stageRect.width) * 100, 12, 88);
        const py = clamp(((e.clientY - stageRect.top) / stageRect.height) * 100, 22, 82);
        if (dragKind.type === 'basket') {
          setBasketPos({ x: px, y: Math.max(66, py) });
        } else if (dragKind.type === 'block') {
          setBlocks((prev) =>
            prev.map((b) => (b.id === dragKind.blockId ? { ...b, x: px, y: py } : b))
          );
        }
      }
    };

    const handleUp = (e: PointerEvent) => {
      const stageRect = stageRef.current?.getBoundingClientRect();
      const px = stageRect ? clamp(((e.clientX - stageRect.left) / stageRect.width) * 100, 12, 88) : 50;
      const py = stageRect ? clamp(((e.clientY - stageRect.top) / stageRect.height) * 100, 22, 82) : 78;

      if (dragKind.type === 'food' && isOverMascot(e.clientX, e.clientY, 44)) {
        handleDeliverFood(dragKind.item);
      } else if (dragKind.type === 'potion' && isOverMascot(e.clientX, e.clientY, 44)) {
        handleDeliverPotion(dragKind.potionId);
      } else if (dragKind.type === 'compress' && isOverMascot(e.clientX, e.clientY, 44)) {
        handleDeliverCompress();
      } else if (dragKind.type === 'forest_item' && isOverMascot(e.clientX, e.clientY, 46)) {
        handleDeliverForestItem(dragKind.itemId);
      } else if (dragKind.type === 'shovel' && world.poopPresent && stageRect) {
        const dist = Math.hypot(px - world.poopSpot.x, py - world.poopSpot.y);
        if (dist < 22 || isOverMascot(e.clientX, e.clientY, 50)) {
          foxAudio.play('scoop');
          setWorld((prev) => ({
            ...prev,
            poopPresent: false,
            coins: prev.coins + 6,
            needs: {
              ...prev.needs,
              bladder: 12,
              hygiene: clamp(prev.needs.hygiene + 8, 22, 100),
              wellbeing: clamp(prev.needs.wellbeing + 6, 10, 100),
            },
            shortHistory: pushHistory(prev, 'Banheiro limpinho com a pá!', 'bathroom'),
          }));
          say('Tudo limpinho! Obrigado por cuidar!', 3000);
        }
      } else if (dragKind.type === 'pillow') {
        if (world.room === 'bedroom' && isOverMascot(e.clientX, e.clientY, 44)) {
          setWorld((prev) => ({ ...prev, pillowPlaced: true }));
          foxAudio.play('pillow');
          say('Que travesseiro macio na cama!');
        } else if (stageRect) {
          setPortablePillowPos({ x: px, y: Math.max(70, py) });
          moveMascotTo(px);
          foxAudio.play('pillow');
          say('Travesseiro colocado! Vou deitar pertinho dele!');
          setWorld((prev) => ({
            ...prev,
            action: 'lie',
            needs: { ...prev.needs, energy: clamp(prev.needs.energy + 6, 20, 100) },
          }));
        }
      } else if (dragKind.type === 'blanket' && isOverMascot(e.clientX, e.clientY, 48)) {
        setWorld((prev) => ({ ...prev, blanketOn: true, isSleeping: true, action: 'sleep' }));
        foxAudio.play('blanket');
        flashEmotion('sleepy', 4000);
        say('Cobertor quentinho… boa noite!');
      } else if (dragKind.type === 'inventory_toy' && stageRect) {
        handleSelectToy(dragKind.toyId, { x: px, y: py });
      } else if (dragKind.type === 'ball' && activeBall && stageRect) {
        if (ballAutoReturnRef.current) {
          window.clearTimeout(ballAutoReturnRef.current);
          ballAutoReturnRef.current = null;
        }
        const vx = clamp((dragVelocityRef.current.vx / stageRect.width) * 100, -135, 135);
        const vy = clamp((dragVelocityRef.current.vy / stageRect.height) * 100, -135, -32);
        setBasketHasBall(false);
        setActiveBall({
          ...activeBall,
          x: px,
          y: Math.min(72, py),
          vx: Math.abs(vx) < 16 ? (px < 50 ? 55 : -55) : vx,
          vy,
          phase: 'flying',
        });
        foxAudio.play('play');
      } else if (dragKind.type === 'block') {
        // Simple stacking gravity drop
        setBlocks((prev) => {
          const moving = prev.find((b) => b.id === dragKind.blockId);
          if (!moving) return prev;
          const others = prev.filter((b) => b.id !== dragKind.blockId);
          const support = others
            .filter((b) => Math.abs(b.x - px) < 9)
            .sort((a, b) => a.y - b.y)[0];
          const finalY = support ? Math.max(24, support.y - 12) : 78;
          const next = prev.map((b) => (b.id === dragKind.blockId ? { ...b, x: px, y: finalY } : b));
          // Check stack height (3+ blocks aligned vertically)
          const colCount = next.filter((b) => Math.abs(b.x - px) < 10).length;
          foxAudio.play('soft_drop');
          if (colCount >= 3) {
            window.setTimeout(() => {
              foxAudio.play('celebrate');
              flashEmotion('excited', 3500);
              setWorld((p) => ({
                ...p,
                action: 'stack_cheer',
                coins: p.coins + 10,
                needs: {
                  ...p.needs,
                  fun: clamp(p.needs.fun + 12, 20, 100),
                  wellbeing: clamp(p.needs.wellbeing + 6, 10, 100),
                },
                shortHistory: pushHistory(p, 'Torre de 3+ blocos empilhada!'),
              }));
              say('Uau! Uma torre gigante de blocos! +10 moedas!', 3500, true);
              scheduleIdle(2000);
            }, 60);
          }
          return next;
        });
      }

      setDragKind(null);
      setDragPos(null);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [
    dragKind,
    world.room,
    world.soapCoverage,
    world.poopPresent,
    world.poopSpot.x,
    world.poopSpot.y,
    activeBall,
    isOverMascot,
    pet.name,
    flashEmotion,
    say,
    scheduleIdle,
    moveMascotTo,
    handleSelectToy,
  ]);

  const startDrag = (kind: DragKind, e: React.PointerEvent) => {
    e.preventDefault();
    foxAudio.unlock();
    scrubRef.current = { lastX: e.clientX, lastY: e.clientY };
    dragVelocityRef.current = { lastX: e.clientX, lastY: e.clientY, lastT: performance.now(), vx: 0, vy: 0 };
    setDragKind(kind);
    setDragPos({ x: e.clientX, y: e.clientY });
    if (kind.type === 'sponge') {
      setBathHint('Esfregue a esponja sobre o mascote até fazer bastante espuma!');
    } else if (kind.type === 'shower' && world.soapCoverage < 35) {
      setBathHint('Passe primeiro a esponja com sabão para fazer espuma!');
    }
  };

  // --- STAGE 5: COMMAND PANEL HANDLER (real cross-room physical sequences!) ---
  const handleCommand = (command: PetCommand) => {
    foxAudio.unlock();
    switch (command) {
      case 'fetch-ball':
        if (world.isSleeping) {
          say('Shhh… acorde primeiro para buscar a bola!', 3000, true);
          flashEmotion('frustrated', 2600);
          return;
        }
        launchBallQuick('classic');
        break;
      case 'jump-water':
        triggerLakeJump();
        break;
      case 'go-forest':
        goToRoom('forest', false);
        performAction('walk', 'Vamos passear pela floresta e descobrir coisas novas!', {
          durationMs: 2800,
          moveX: 44,
          emotion: 'curious',
          sound: 'vocal',
          speak: true,
        });
        break;
      case 'go-bath':
        goToRoom('bathroom', false);
        say('Estou no banheiro! Arraste o sabonete e depois o chuveiro para dar banho.', 4600, true);
        flashEmotion('dirty', 3200);
        break;
      case 'go-eat':
        goToRoom('kitchen', false);
        setKitchenZone('fruitbowl');
        performAction('observe', 'Estou perto da tigela! Arraste uma frutinha ou lanche para mim!', {
          durationMs: 2600,
          moveX: 50,
          emotion: 'hungry',
          sound: 'vocal',
          speak: true,
        });
        break;
      case 'go-drink':
        goToRoom('kitchen', false);
        setKitchenZone('fridge');
        performAction('observe', 'Estou na cozinha! Arraste a água fresca ou suquinho da geladeira!', {
          durationMs: 2600,
          moveX: 50,
          emotion: 'curious',
          sound: 'vocal',
          speak: true,
        });
        break;
      case 'play-invite':
        performAction('jump', 'Eba! Vamos brincar! Abra o botão Brinquedos ou entre na sala Jogos!', {
          durationMs: 2200,
          emotion: 'excited',
          sound: 'emotion_excited',
          speak: true,
        });
        break;
      case 'rest':
        goToRoom('bedroom', false);
        performAction('sleep', 'Indo descansar na caminha… boa noite!', {
          durationMs: 2400,
          emotion: 'sleepy',
          sound: 'yawn',
          speak: true,
        });
        break;
      case 'wake':
        performAction('wake', 'Bom dia! Acordei com energia!', {
          durationMs: 1800,
          emotion: 'happy',
          sound: 'wake',
          speak: true,
        });
        break;
      case 'come-here':
        performAction('come', 'Estou chegando pertinho de você!', {
          durationMs: 1800,
          moveX: 50,
          emotion: 'affectionate',
          sound: 'run',
          speak: true,
        });
        break;
      case 'jump':
        performAction('jump', 'Olha que pulão!', {
          durationMs: 1500,
          emotion: 'excited',
          sound: 'jump',
          speak: true,
        });
        break;
      case 'dance':
        performAction('dance', 'Vamos dançar juntos!', {
          durationMs: 2600,
          emotion: 'happy',
          sound: 'laugh',
          speak: true,
        });
        break;
      case 'sit':
        performAction('sit', 'Sentadinho e atento!', {
          durationMs: 3000,
          emotion: 'calm',
          sound: 'vocal',
          speak: true,
        });
        break;
      case 'lie':
        performAction('lie', 'Deitando bem confortável!', {
          durationMs: 3000,
          emotion: 'calm',
          sound: 'yawn',
          speak: true,
        });
        break;
      case 'stand':
        performAction('stand', 'De pé e pronto para explorar!', {
          durationMs: 1800,
          emotion: 'happy',
          sound: 'wake',
          speak: true,
        });
        break;
      case 'stretch':
        performAction('stretch', 'Aaaah… que espreguiçada boa!', {
          durationMs: 2200,
          emotion: 'calm',
          sound: 'yawn',
          speak: true,
        });
        break;
      case 'sniff':
        performAction('sniff', 'Snif snif… farejando novidades!', {
          durationMs: 2200,
          emotion: 'curious',
          sound: 'sniff',
          speak: true,
        });
        break;
      case 'observe':
        performAction('observe', 'Observando tudo ao redor!', {
          durationMs: 2200,
          emotion: 'curious',
          sound: 'vocal',
          speak: true,
        });
        break;
      case 'pet':
        performAction('pet', profile.petLine, {
          durationMs: 2000,
          emotion: 'affectionate',
          sound: 'pet',
          speak: true,
        });
        break;
      case 'room-living':
        goToRoom('living');
        break;
      case 'room-kitchen':
        goToRoom('kitchen');
        break;
      case 'room-bathroom':
        goToRoom('bathroom');
        break;
      case 'room-bedroom':
        goToRoom('bedroom');
        break;
      case 'room-health':
        goToRoom('health');
        break;
      case 'room-closet':
        goToRoom('closet');
        break;
      case 'room-forest':
        goToRoom('forest');
        break;
      case 'room-gameroom':
        goToRoom('gameroom');
        break;
    }
  };

  // --- CLOSET UPDATE (layered SVG wearables; NEVER changes species!) ---
  const setOutfitPiece = (category: keyof ClosetOutfit, value: string) => {
    foxAudio.play('closet_wear');
    setWorld((prev) => ({
      ...prev,
      outfit: {
        ...prev.outfit,
        [category]: value,
      } as ClosetOutfit,
      shortHistory: pushHistory(prev, `Look atualizado no Closet (${category}).`, 'closet'),
    }));
    flashEmotion('happy', 2400);
    say(value === 'none' || value === 'default' ? 'Prontinho, tirei o item!' : 'Adorei esse visual novo!', 2400);
  };

  const handleSwitchSpecies = async (nextSpecies: PetSpecies) => {
    if (nextSpecies === species || savingSpecies) return;
    setSavingSpecies(true);
    try {
      await onCustomize(selectedAccessory, decoration, nextSpecies);
      foxAudio.play('vocal');
      say(`Oi! Agora sou ${SPECIES_PROFILES[nextSpecies].label} — todo seu progresso foi mantido!`);
    } finally {
      setSavingSpecies(false);
    }
  };

  // --- LEVEL-UP CELEBRATION ---
  useEffect(() => {
    if (petLevelInfo.level > prevLevelRef.current) {
      prevLevelRef.current = petLevelInfo.level;
      foxAudio.play('celebrate');
      flashEmotion('excited', 4200);
      say(`Parabéns! Subimos para o Nível ${petLevelInfo.level} — ${petLevelInfo.phaseLabel}!`, 4500, true);
    }
  }, [petLevelInfo.level, petLevelInfo.phaseLabel, flashEmotion, say]);

  // --- AUTOMATIC ACHIEVEMENT UNLOCKS ---
  useEffect(() => {
    const totalGames = Object.values(world.minigameStats).reduce((acc, s) => acc + s.wins, 0);
    const checks: { id: string; ok: boolean }[] = [
      { id: 'first_meal', ok: world.feedCount >= 1 },
      { id: 'clean_shine', ok: world.bathCount >= 1 },
      { id: 'forest_explorer', ok: world.discoveredForest.length >= FOREST_ITEMS.length },
      { id: 'game_starter', ok: totalGames >= 3 },
      { id: 'game_master', ok: totalGames >= 10 },
      { id: 'first_purchase', ok: world.shopPurchases >= 1 },
      { id: 'coin_saver', ok: world.coins >= 100 },
      { id: 'level_three', ok: petLevelInfo.level >= 3 },
    ];
    const newly = checks
      .filter((c) => c.ok && !world.unlockedAchievements.includes(c.id))
      .map((c) => ACHIEVEMENTS_CATALOG.find((a) => a.id === c.id))
      .filter((a): a is NonNullable<typeof a> => Boolean(a));
    if (newly.length === 0) return;

    const bonusCoins = newly.reduce((acc, a) => acc + a.rewardCoins, 0);
    const bonusXp = newly.reduce((acc, a) => acc + a.rewardXp, 0);
    foxAudio.play('celebrate');
    flashEmotion('excited', 4000);
    setWorld((prev) => ({
      ...prev,
      unlockedAchievements: [...prev.unlockedAchievements, ...newly.map((a) => a.id)],
      coins: prev.coins + bonusCoins,
      xpBonus: prev.xpBonus + bonusXp,
      coinLedger: [
        ...newly.map((a) => ({
          id: `ach_${a.id}_${Date.now()}`,
          at: Date.now(),
          delta: a.rewardCoins,
          reason: `Conquista: ${a.title}`,
        })),
        ...prev.coinLedger,
      ].slice(0, 25),
      shortHistory: pushHistory(prev, `Conquista desbloqueada: ${newly[0].title}!`),
    }));
    if (onAwardXp && bonusXp > 0) void onAwardXp(bonusXp).catch(() => {});
    say(`Nova conquista: ${newly[0].title}! +${bonusCoins} moedas!`, 4200, true);
  }, [
    world.feedCount,
    world.bathCount,
    world.discoveredForest.length,
    world.minigameStats,
    world.shopPurchases,
    world.coins,
    world.unlockedAchievements,
    petLevelInfo.level,
    flashEmotion,
    onAwardXp,
    say,
  ]);

  // --- MINI-GAME HUB COMPLETION (ALL 11 ADAPTIVE GAMES) ---
  const activeDifficulty =
    world.therapistSettings.difficultyMode === 'auto'
      ? world.adaptiveDifficulty
      : world.therapistSettings.manualDifficulty;

  const handleExpandedGameComplete = (res: MiniGameResultPayload) => {
    foxAudio.play('celebrate');
    flashEmotion('excited', 4000);
    setWorld((prev) => {
      const oldStat = prev.minigameStats[res.gameId] || { wins: 0, attempts: 0, accuracyAvg: 0 };
      const nextAttempts = oldStat.attempts + 1;
      const nextAvg = Math.round((oldStat.accuracyAvg * oldStat.attempts + res.accuracy) / nextAttempts);
      const nextMg = { ...prev.minigameProgress, totalPlayed: prev.minigameProgress.totalPlayed + 1 };
      if (res.gameId === 'stars') nextMg.starsWins += 1;
      if (res.gameId === 'memory_seq') nextMg.memoryWins += 1;
      if (res.gameId === 'languages') nextMg.languagesWins += 1;
      const nextBase = {
        hunger: prev.needs.hunger,
        hygiene: prev.needs.hygiene,
        health: prev.needs.health,
        energy: clamp(prev.needs.energy - 2, 20, 100),
        fun: clamp(prev.needs.fun + res.bonusFun, 20, 100),
        bladder: prev.needs.bladder,
      };
      return {
        ...prev,
        minigameProgress: nextMg,
        minigameStats: {
          ...prev.minigameStats,
          [res.gameId]: { wins: oldStat.wins + 1, attempts: nextAttempts, accuracyAvg: nextAvg },
        },
        adaptiveDifficulty: computeNextDifficulty(prev.adaptiveDifficulty, res.accuracy),
        playCount: prev.playCount + 1,
        coins: prev.coins + res.coinsEarned,
        xpBonus: prev.xpBonus + res.xpEarned,
        lastInteractionAt: Date.now(),
        coinLedger: [
          { id: `mg_${Date.now()}`, at: Date.now(), delta: res.coinsEarned, reason: `Minijogo (${res.accuracy}%)` },
          ...prev.coinLedger,
        ].slice(0, 25),
        needs: { ...nextBase, wellbeing: computeWellbeing(nextBase) },
        shortHistory: pushHistory(prev, `Concluiu minijogo! +${res.coinsEarned} moedas.`, 'gameroom'),
      };
    });
    if (onAwardXp) void onAwardXp(res.xpEarned).catch(() => {});
    say(`Boa jogada! +${res.coinsEarned} moedas e +${res.xpEarned} XP!`, 3600, true);
  };

  // --- SHOP BUY / EQUIP (real coin debit + Firestore allowed field sync!) ---
  const handleEquipShopItem = (item: ShopItemDef) => {
    if (item.closetCategory && item.closetValue) {
      setOutfitPiece(item.closetCategory, item.closetValue);
      if (item.closetCategory === 'hat' || item.closetCategory === 'neck') {
        void onCustomize(item.closetValue.slice(0, 40), decoration).catch(() => {});
      } else if (item.closetCategory === 'wallpaper') {
        void onCustomize(selectedAccessory, item.closetValue.slice(0, 40)).catch(() => {});
      }
      return;
    }
    if (item.toyId) {
      goToRoom('living', false);
      handleSelectToy(item.toyId);
    }
  };

  const handleBuyShopItem = (item: ShopItemDef) => {
    if (petLevelInfo.level < item.requiredLevel) {
      foxAudio.play('refuse');
      say(`Suba até o Nível ${item.requiredLevel} para desbloquear ${item.label}!`);
      return;
    }
    if (world.coins < item.price) {
      foxAudio.play('refuse');
      say(`Faltam ${item.price - world.coins} moedas. Brinque nos minijogos ou cuide do mascote para juntar!`);
      return;
    }
    foxAudio.play('coin');
    setWorld((prev) => {
      const nextOwned =
        item.category === 'food' || item.category === 'special' || prev.ownedShopIds.includes(item.id)
          ? prev.ownedShopIds
          : [...prev.ownedShopIds, item.id];
      let nextNeeds = { ...prev.needs };
      let nextXpBonus = prev.xpBonus;
      if (item.specialEffect === 'vitality_elixir') {
        nextNeeds.health = clamp(nextNeeds.health + 22, 35, 100);
        nextNeeds.energy = clamp(nextNeeds.energy + 22, 20, 100);
      } else if (item.specialEffect === 'joy_charm') {
        nextNeeds.fun = clamp(nextNeeds.fun + 24, 20, 100);
        nextNeeds.wellbeing = clamp(nextNeeds.wellbeing + 18, 10, 100);
      } else if (item.specialEffect === 'sparkle_boost') {
        nextXpBonus += 25;
      }
      nextNeeds.wellbeing = computeWellbeing(nextNeeds);
      return {
        ...prev,
        coins: prev.coins - item.price,
        ownedShopIds: nextOwned,
        shopPurchases: prev.shopPurchases + 1,
        xpBonus: nextXpBonus,
        needs: nextNeeds,
        lastInteractionAt: Date.now(),
        coinLedger: [
          { id: `buy_${Date.now()}`, at: Date.now(), delta: -item.price, reason: `Comprou: ${item.label}` },
          ...prev.coinLedger,
        ].slice(0, 25),
        shortHistory: pushHistory(prev, `Comprou ${item.label} na Loja!`, 'shop'),
      };
    });

    if (item.firestoreFoodKey && onAddFoodToInventory) {
      void onAddFoodToInventory(item.firestoreFoodKey, 1).catch(() => {});
    }
    if (item.specialEffect === 'sparkle_boost' && onAwardXp) {
      void onAwardXp(25).catch(() => {});
    }
    if (item.closetCategory && item.closetValue) {
      setOutfitPiece(item.closetCategory, item.closetValue);
      if (item.closetCategory === 'hat' || item.closetCategory === 'neck') {
        void onCustomize(item.closetValue.slice(0, 40), decoration).catch(() => {});
      } else if (item.closetCategory === 'wallpaper') {
        void onCustomize(selectedAccessory, item.closetValue.slice(0, 40)).catch(() => {});
      }
    }
    say(`Você adquiriu ${item.label}! Aproveite no mundo dos mascotes!`, 3400, true);
  };

  const handleUpdateTherapistSettings = (partial: Partial<TherapistSettings>) => {
    setWorld((prev) => ({
      ...prev,
      therapistSettings: { ...prev.therapistSettings, ...partial },
    }));
  };

  // Visible kitchen items by storage zone
  const kitchenItems = KITCHEN_CATALOG.filter((i) => i.zone === kitchenZone);
  const currentClosetTabDef = CLOSET_TABS.find((t) => t.id === activeClosetTab) || CLOSET_TABS[0];

  // Computed mascot position style
  const mascotLeft = `${petPosX}%`;
  const mascotTop = petPosY !== null ? `${petPosY}%` : undefined;

  return (
    <div className="space-y-3 select-none">
      {/* Compact Saluve 2.0 Top Status Bar */}
      <div className="rounded-2xl border-2 border-[#B8DCD6] bg-white px-3.5 py-2.5 shadow-xs space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="h-3 w-3 rounded-full shrink-0"
              style={{ backgroundColor: profile.accent }}
            />
            <span className="font-display font-bold text-sm text-[#123F46] truncate">
              {pet.name} · {profile.shortLabel}
            </span>
            <span
              className="inline-flex items-center gap-1 rounded-xl px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap"
              style={{ backgroundColor: emotionMeta.bg, color: emotionMeta.color }}
            >
              {emotionMeta.label}
            </span>
            <span className="inline-flex items-center gap-1 rounded-xl bg-[#E4F8F5] border border-[#21B8A8] px-2 py-0.5 text-[11px] font-extrabold text-[#155B52] tabular-nums">
              Nív. {petLevelInfo.level}
            </span>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap justify-end">
            <span
              role="status"
              aria-live="polite"
              title={
                syncStatus === 'offline' && syncErrorInfo?.code
                  ? `Offline — ${syncErrorInfo.code}${syncErrorInfo.target ? ` (${syncErrorInfo.target})` : ''}`
                  : 'Status de sincronização com a nuvem'
              }
              className={`inline-flex items-center gap-1 rounded-xl border px-2 py-1 text-[10px] font-bold whitespace-nowrap ${
                syncStatus === 'saved'
                  ? 'border-[#9AE3D7] bg-[#E4F8F5] text-[#155B52]'
                  : syncStatus === 'saving'
                    ? 'border-[#FFD34E] bg-[#FFF6D6] text-[#8A530C]'
                    : 'border-[#CFE0DC] bg-[#EEF4F2] text-[#385558]'
              }`}
            >
              {syncStatus === 'offline' ? (
                <CloudOff className="w-3 h-3 shrink-0" />
              ) : (
                <Cloud className={`w-3 h-3 shrink-0 ${syncStatus === 'saving' ? 'animate-pulse' : ''}`} />
              )}
              <span>
                {syncStatus === 'saved'
                  ? 'Salvo na nuvem'
                  : syncStatus === 'saving'
                    ? 'Salvando…'
                    : syncErrorInfo?.code && syncErrorInfo.code !== 'offline'
                      ? `Offline — ${syncErrorInfo.code}`
                      : 'Offline — salvo neste aparelho'}
              </span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-xl bg-[#FFF6D6] border border-[#FFD34E] px-2.5 py-1 text-xs font-extrabold text-[#123F46] tabular-nums">
              <Coins className="w-3.5 h-3.5 text-[#E09F1F]" />
              {world.coins}
            </span>
            <button
              type="button"
              onClick={() => setWorld((p) => ({ ...p, soundMuted: !p.soundMuted }))}
              aria-label={world.soundMuted ? 'Ativar sons' : 'Silenciar sons'}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-[#CFE0DC] bg-[#F3F6F4] text-[#123F46] cursor-pointer"
            >
              {world.soundMuted ? <VolumeX className="w-4 h-4 text-[#FF6F61]" /> : <Volume2 className="w-4 h-4 text-[#155B52]" />}
            </button>
            <button
              type="button"
              onClick={() => setGuardianOpen((v) => !v)}
              aria-label="Painel do responsável e terapeuta"
              title="Acessibilidade e ajustes do responsável/terapeuta"
              className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border cursor-pointer ${
                guardianOpen
                  ? 'border-[#123F46] bg-[#123F46] text-[#FFD34E]'
                  : 'border-[#CFE0DC] bg-[#F3F6F4] text-[#155B52]'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setHistoryOpen((v) => !v)}
              aria-label="Histórico recente"
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-[#CFE0DC] bg-[#F3F6F4] text-[#123F46] cursor-pointer"
            >
              <History className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Gradual XP Growth Bar */}
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold text-[#155B52] shrink-0">{petLevelInfo.phaseLabel}</span>
          <div className="h-1.5 flex-1 rounded-full bg-[#DCE8E6] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#21B8A8] to-[#FFD34E] transition-all duration-500"
              style={{ width: `${petLevelInfo.progressPct}%` }}
            />
          </div>
          <span className="text-[10px] font-bold text-[#123F46] tabular-nums shrink-0">
            {petLevelInfo.xpInLevel}/{petLevelInfo.xpForNext} XP
          </span>
        </div>

        {/* 7 Compact Need Bars */}
        <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
          {NEED_META.map((nm) => {
            const Icon = nm.icon;
            const rawVal = Math.round(world.needs[nm.key]);
            const displayPct = nm.invert ? rawVal : rawVal;
            const alert = nm.invert ? rawVal >= 75 : rawVal < 40;
            return (
              <button
                key={nm.key}
                type="button"
                onClick={() => goToRoom(nm.room)}
                className={`rounded-xl border px-2 py-1 text-left transition-all cursor-pointer ${
                  alert
                    ? 'border-[#FF6F61] bg-[#FFF0EB]'
                    : 'border-[#E3ECE9] bg-[#F7FAF9] hover:border-[#21B8A8]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <Icon className="w-3 h-3 shrink-0" style={{ color: alert ? '#FF6F61' : nm.color }} />
                  <span className="text-[10px] font-bold text-[#123F46] tabular-nums">{displayPct}%</span>
                </div>
                <div className="mt-1 h-1.5 w-full rounded-full bg-[#DCE8E6] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${displayPct}%`, backgroundColor: alert ? '#FF6F61' : nm.color }}
                  />
                </div>
                <span className="block text-[9px] font-semibold text-[#4B6B6E] truncate mt-0.5">{nm.label}</span>
              </button>
            );
          })}
        </div>

        {/* Discreet Low-Need Hint */}
        {derived.hint && derived.targetRoom && derived.targetRoom !== world.room && (
          <div className="flex items-center justify-between gap-2 rounded-xl bg-[#FFF6D6] border border-[#FFD34E] px-3 py-1.5 text-xs font-semibold text-[#123F46]">
            <span className="truncate">{derived.hint}</span>
            <button
              type="button"
              onClick={() => goToRoom(derived.targetRoom!)}
              className="shrink-0 rounded-lg bg-[#123F46] px-2.5 py-1 text-[11px] font-bold text-[#FFD34E] cursor-pointer"
            >
              Ir lá
            </button>
          </div>
        )}
      </div>

      {/* 8-Room Navigation Rail (touch >= 44px) */}
      <div className="flex items-center gap-1.5 overflow-x-auto saluve-scroll-x pb-0.5">
        {ROOMS.map((r) => {
          const Icon = r.icon;
          const active = world.room === r.id;
          return (
            <button
              key={r.id}
              type="button"
              onClick={() => goToRoom(r.id)}
              className={`shrink-0 min-h-[44px] inline-flex items-center gap-1.5 rounded-2xl border-2 px-3.5 text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                active
                  ? 'border-[#123F46] bg-[#123F46] text-[#FFD34E] shadow-xs'
                  : 'border-[#CFE0DC] bg-white text-[#123F46] hover:border-[#21B8A8]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{r.label}</span>
            </button>
          );
        })}
      </div>

      {/* MAIN PLAYABLE STAGE (compact for mobile, full depth + shadows) */}
      <div
        ref={stageRef}
        className={`relative min-h-[345px] sm:min-h-[400px] w-full overflow-hidden rounded-[1.75rem] border-2 border-[#123F46]/15 bg-gradient-to-b ${currentRoomDef.bg} shadow-[0_8px_0_rgba(18,63,70,0.12),0_20px_38px_-20px_rgba(18,63,70,0.45)]`}
      >
        {/* Etapa 2 — Cenários completos SVG/CSS com objetos interativos */}
        {world.room !== 'gameroom' && (
          <PetRoomScenery
            room={world.room}
            petName={pet.name}
            mascotImage={image}
            lightOn={world.lightOn}
            isSleeping={world.isSleeping}
            pillowPlaced={world.pillowPlaced}
            blanketOn={world.blanketOn}
            bowlFilled={bowlFilled}
            soapCoverage={world.soapCoverage}
            lakeSplashing={lakeSplashing}
            reducedMotion={effectiveReducedMotion}
            lowStimulus={world.therapistSettings.lowStimulus}
            discoveredForest={world.discoveredForest}
            onToggleLight={() => {
              foxAudio.play('lamp');
              setWorld((prev) => ({ ...prev, lightOn: !prev.lightOn }));
              say(world.lightOn ? 'Luz apagada! Ambiente calminho para dormir.' : 'Luz acesa!');
            }}
            onSleepOnBed={() => {
              moveMascotTo(42);
              setWorld((prev) => ({
                ...prev,
                isSleeping: !prev.isSleeping,
                blanketOn: !prev.isSleeping,
                action: prev.isSleeping ? 'wake' : 'sleep',
                needs: !prev.isSleeping
                  ? { ...prev.needs, energy: clamp(prev.needs.energy + 12, 20, 100), wellbeing: clamp(prev.needs.wellbeing + 6, 10, 100) }
                  : prev.needs,
                shortHistory: !prev.isSleeping
                  ? pushHistory(prev, `${pet.name} deitou na cama e tirou uma soneca!`, 'bedroom')
                  : prev.shortHistory,
              }));
              foxAudio.play(world.isSleeping ? 'wake' : 'yawn');
              flashEmotion(world.isSleeping ? 'happy' : 'sleepy', 3400);
              say(
                world.isSleeping
                  ? 'Bom dia! Acordei descansado e cheio de energia!'
                  : 'Boa noite… cobertor quentinho na cama!'
              );
            }}
            onOpenToyDrawer={() => setToyDrawerOpen(true)}
            onDrinkBowl={() => {
              moveMascotTo(82);
              performAction('drink', 'Glub glub! Água fresquinha e deliciosa!', {
                durationMs: 2200,
                emotion: 'happy',
                sound: 'drink',
                onAllowed: () =>
                  setWorld((prev) => ({
                    ...prev,
                    needs: {
                      ...prev.needs,
                      hunger: clamp(prev.needs.hunger + 5, 20, 100),
                      health: clamp(prev.needs.health + 4, 35, 100),
                      wellbeing: clamp(prev.needs.wellbeing + 4, 10, 100),
                    },
                    shortHistory: pushHistory(prev, `${pet.name} bebeu água no bebedouro.`, 'kitchen'),
                  })),
              });
            }}
            onUseToilet={() => {
              moveMascotTo(35);
              foxAudio.play('toilet_done');
              flashEmotion('calm', 2800);
              setWorld((prev) => ({
                ...prev,
                action: 'sit',
                poopPresent: false,
                needs: {
                  ...prev.needs,
                  bladder: 12,
                  wellbeing: clamp(prev.needs.wellbeing + 7, 10, 100),
                },
                shortHistory: pushHistory(prev, `${pet.name} usou o banheiro!`, 'bathroom'),
              }));
              say('Prontinho! Muito mais aliviado!');
              scheduleIdle(2200);
            }}
            onDryWithTowel={() => {
              moveMascotTo(48);
              foxAudio.play('dry');
              flashEmotion('happy', 3000);
              setWorld((prev) => ({
                ...prev,
                action: 'bath_shake',
                needs: {
                  ...prev.needs,
                  hygiene: clamp(prev.needs.hygiene + 8, 22, 100),
                  wellbeing: clamp(prev.needs.wellbeing + 6, 10, 100),
                },
                shortHistory: pushHistory(prev, `${pet.name} se secou com a toalha macia!`, 'bathroom'),
              }));
              say('Que toalha fofinha! Agora estou bem sequinho!');
              scheduleIdle(2000);
            }}
            onTubPlay={() => {
              moveMascotTo(78);
              foxAudio.play('splash_big');
              flashEmotion('excited', 3000);
              setWorld((prev) => ({
                ...prev,
                action: 'dance',
                soapCoverage: clamp(prev.soapCoverage + 20, 0, 100),
                needs: {
                  ...prev.needs,
                  fun: clamp(prev.needs.fun + 8, 20, 100),
                  hygiene: clamp(prev.needs.hygiene + 10, 22, 100),
                },
              }));
              say('Splash na banheira de espuma!');
              scheduleIdle(2200);
            }}
            onWalkBridge={() => {
              moveMascotTo(46);
              foxAudio.play('step');
              performAction('walk', 'Atravessando a ponte de madeira sobre o lago!', {
                durationMs: 2400,
                moveX: 54,
                emotion: 'curious',
                sound: 'step',
                onAllowed: () =>
                  setWorld((prev) => ({
                    ...prev,
                    needs: { ...prev.needs, fun: clamp(prev.needs.fun + 6, 20, 100) },
                  })),
              });
            }}
            onLakeJump={triggerLakeJump}
            onExploreForestItem={handleDeliverForestItem}
            onSelectKitchenZone={setKitchenZone}
            onSelectClosetTab={setActiveClosetTab}
            onFurnitureAction={(action, text, moveX, sound) => {
              if (moveX !== undefined) moveMascotTo(moveX);
              performAction(action, text, {
                durationMs: 2800,
                moveX,
                emotion: action === 'rug_lie' || action === 'sofa_sit' ? 'calm' : 'happy',
                sound: sound || 'click',
              });
            }}
          />
        )}

        {/* Room Wallpaper & Decor from Closet */}
        <div className="pointer-events-none absolute inset-0 z-[2]">
          <RoomWallpaperOverlay wallpaper={world.outfit.wallpaper} roomDecor={world.outfit.roomDecor} />
        </div>

        {/* Night dimming in Bedroom when lamp is OFF */}
        {world.room === 'bedroom' && !world.lightOn && (
          <div className="pointer-events-none absolute inset-0 z-[7] bg-[#0B172A]/48 transition-opacity duration-500" />
        )}

        {/* Room Label + Collapsed Toys Drawer Button */}
        <div className="absolute top-3 left-3 right-3 z-20 flex items-center justify-between gap-2 pointer-events-none">
          <div className="pointer-events-auto inline-flex items-center gap-1.5 rounded-xl bg-white/90 px-3 py-1.5 text-xs font-extrabold text-[#123F46] shadow-xs">
            <currentRoomDef.icon className="w-3.5 h-3.5" style={{ color: currentRoomDef.color }} />
            <span>{currentRoomDef.label}</span>
            {world.room === 'bathroom' && (
              <span className="ml-1 rounded-md bg-[#E0F2FE] px-1.5 py-0.5 text-[10px] text-[#0369A1]">
                {getDirtLabel(world.needs.hygiene)}
              </span>
            )}
            {world.room === 'forest' && (
              <span className="ml-1 rounded-md bg-[#ECFCCB] px-1.5 py-0.5 text-[10px] text-[#3F6212]">
                {world.discoveredForest.length}/{FOREST_ITEMS.length} descobertas
              </span>
            )}
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            {world.room === 'forest' && (
              <button
                type="button"
                onClick={triggerLakeJump}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-[#FFD34E] hover:bg-[#ffdc6a] border-2 border-[#123F46] px-3 text-xs font-extrabold text-[#123F46] shadow-xs cursor-pointer"
              >
                <Waves className="w-4 h-4" />
                <span>Pule no lago</span>
              </button>
            )}
            {world.room !== 'gameroom' && hasActiveToy && (
              <button
                type="button"
                onClick={() => putAwayAllToys('Brinquedo guardado na caixa!')}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-[#123F46] hover:bg-[#155B52] border-2 border-[#123F46] px-3 text-xs font-extrabold text-white shadow-xs cursor-pointer"
                title="Interromper brincadeira e guardar brinquedo"
              >
                <X className="w-4 h-4 text-[#FFD34E]" />
                <span>Guardar</span>
              </button>
            )}
            {world.room !== 'gameroom' && (
              <button
                type="button"
                onClick={() => setToyDrawerOpen((v) => !v)}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-white/95 hover:bg-white border-2 border-[#123F46]/20 px-3 text-xs font-extrabold text-[#123F46] shadow-xs cursor-pointer"
              >
                <Package className="w-4 h-4 text-[#FF6F61]" />
                <span>Brinquedos</span>
              </button>
            )}
          </div>
        </div>

        {/* COLLAPSED TOY DRAWER OVERLAY (Etapa 1: toque ou arraste para o cenário!) */}
        {toyDrawerOpen && (
          <div className="absolute right-3 top-14 z-40 w-[276px] sm:w-[330px] max-h-[290px] overflow-y-auto rounded-2xl border-2 border-[#123F46] bg-white p-3 shadow-xl space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="block text-xs font-extrabold text-[#123F46]">Caixa de Brinquedos</span>
                <span className="block text-[10px] font-semibold text-[#4B6B6E]">Toque ou arraste para o cenário</span>
              </div>
              <button
                type="button"
                onClick={() => setToyDrawerOpen(false)}
                className="p-1 rounded-lg hover:bg-[#EEF4F2] cursor-pointer"
                aria-label="Fechar brinquedos"
              >
                <X className="w-4 h-4 text-[#123F46]" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {WORLD_TOYS_CATALOG.map((t) => {
                const isSelected = stageToyId === t.id || (t.id === 'basket' && basketActive);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onPointerDown={(e) => {
                      if (e.button !== 0 && e.pointerType === 'mouse') return;
                      drawerDragCandidateRef.current = {
                        toyId: t.id,
                        x: e.clientX,
                        y: e.clientY,
                        promoted: false,
                      };
                    }}
                    className={`flex flex-col items-center gap-1 rounded-xl border-2 p-2 text-center touch-none cursor-grab active:cursor-grabbing transition-colors ${
                      isSelected
                        ? 'border-[#21B8A8] bg-[#E7F9F5]'
                        : 'border-[#CFE0DC] bg-[#F7FAF9] hover:border-[#21B8A8] hover:bg-[#E7F9F5]'
                    }`}
                  >
                    <div className="w-10 h-10 flex items-center justify-center pointer-events-none">
                      <ToyPreviewSvg toyId={t.id} className={t.id === 'ball_big' ? 'w-10 h-10' : 'w-9 h-9'} />
                    </div>
                    <span className="text-[11px] font-bold text-[#123F46] leading-tight pointer-events-none">{t.label}</span>
                    <span className="text-[9px] text-[#4B6B6E] leading-tight pointer-events-none">{t.hint}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Etapa 2: Forest, Living Sofa/Rug e Kitchen Bowl agora vêm de PetRoomScenery */}

        {/* --- BATHROOM STYLIZED MESS --- */}
        {world.room === 'bathroom' && world.poopPresent && (
          <div
            className="absolute z-[7] -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${world.poopSpot.x}%`, top: `${world.poopSpot.y}%` }}
          >
            <StylizedMessSvg className="w-12 h-12" />
          </div>
        )}

        {/* --- PORTABLE PILLOW (usable in ANY room!) --- */}
        {portablePillowPos && (
          <button
            type="button"
            onPointerDown={(e) => startDrag({ type: 'pillow' }, e)}
            onClick={() =>
              performAction('lie', 'Mmm… que travesseiro gostoso para descansar!', {
                durationMs: 3600,
                moveX: portablePillowPos.x,
                emotion: 'sleepy',
                sound: 'pillow',
                onAllowed: () => {
                  setWorld((prev) => ({
                    ...prev,
                    needs: { ...prev.needs, energy: clamp(prev.needs.energy + 8, 20, 100) },
                  }));
                },
              })
            }
            style={{ left: `${portablePillowPos.x}%`, top: `${portablePillowPos.y}%` }}
            className="absolute z-[6] -translate-x-1/2 -translate-y-1/2 touch-none cursor-grab active:cursor-grabbing"
            title="Arraste para qualquer lugar ou toque para deitar"
          >
            <PillowSvg className="w-16 h-11" />
          </button>
        )}

        {/* --- DRAGGABLE BASKET (Etapa 3) --- */}
        {basketActive && (
          <div
            onPointerDown={(e) => startDrag({ type: 'basket' }, e)}
            style={{ left: `${basketPos.x}%`, top: `${basketPos.y}%` }}
            className="absolute z-[8] -translate-x-1/2 -translate-y-1/2 touch-none cursor-grab active:cursor-grabbing"
            title="Arraste o cesto pelo cômodo"
          >
            <BasketSvg hasBall={basketHasBall} className="w-20 h-14" />
          </div>
        )}

        {/* --- STACKING BLOCKS (Etapa 3) --- */}
        {blocksActive &&
          blocks.map((block) => (
            <div
              key={block.id}
              onPointerDown={(e) => startDrag({ type: 'block', blockId: block.id }, e)}
              style={{ left: `${block.x}%`, top: `${block.y}%` }}
              className="absolute z-[9] -translate-x-1/2 -translate-y-1/2 touch-none cursor-grab active:cursor-grabbing"
            >
              <BlockSvg color={block.color} label={block.label} className="w-11 h-11 drop-shadow" />
            </div>
          ))}

        {/* --- ACTIVE PHYSICAL TOYS (Rope, Squeaky, Butterfly, Mystery Box) --- */}
        {ropeActive && (
          <button
            type="button"
            onClick={() =>
              performAction('tug', 'Puxa! Grrr brincalhão!', {
                durationMs: 1900,
                emotion: 'excited',
                sound: 'tug',
                onAllowed: () =>
                  setWorld((p) => ({
                    ...p,
                    needs: { ...p.needs, fun: clamp(p.needs.fun + 6, 20, 100) },
                  })),
              })
            }
            className="absolute left-[14%] bottom-[13%] z-[8] hover:scale-105 transition-transform cursor-pointer"
          >
            <RopeSvg className="w-16 h-10" />
          </button>
        )}

        {squeakyActive && (
          <button
            type="button"
            onClick={() =>
              performAction('dance', 'Nota musical alegre! Olha minha dancinha!', {
                durationMs: 2200,
                emotion: 'happy',
                sound: 'squeak',
                onAllowed: () =>
                  setWorld((p) => ({
                    ...p,
                    needs: { ...p.needs, fun: clamp(p.needs.fun + 6, 20, 100) },
                  })),
              })
            }
            className="absolute right-[14%] bottom-[13%] z-[8] hover:scale-110 transition-transform cursor-pointer"
          >
            <SqueakyToySvg className="w-12 h-12" />
          </button>
        )}

        {butterflyActive && (
          <button
            type="button"
            onClick={() => {
              foxAudio.play('butterfly');
              moveMascotTo(butterflyPos.x);
              performAction('chase', 'Vou alcançar a borboleta!', {
                durationMs: 1600,
                emotion: 'curious',
                sound: 'jump',
                onAllowed: () =>
                  setWorld((p) => ({
                    ...p,
                    needs: { ...p.needs, fun: clamp(p.needs.fun + 7, 20, 100) },
                  })),
              });
            }}
            style={{ left: `${butterflyPos.x}%`, top: `${butterflyPos.y}%` }}
            className="absolute z-[12] -translate-x-1/2 -translate-y-1/2 transition-all duration-500 cursor-pointer"
          >
            <ButterflySvg className="w-12 h-12 drop-shadow" />
          </button>
        )}

        {mysteryBoxActive && (
          <button
            type="button"
            onClick={() => {
              if (!mysteryBoxOpened) {
                setMysteryBoxOpened(true);
                foxAudio.play('box_open');
                flashEmotion('surprised', 3600);
                setWorld((p) => ({
                  ...p,
                  action: 'investigate',
                  coins: p.coins + 7,
                  needs: {
                    ...p.needs,
                    fun: clamp(p.needs.fun + 10, 20, 100),
                    wellbeing: clamp(p.needs.wellbeing + 5, 10, 100),
                  },
                  shortHistory: pushHistory(p, `${pet.name} abriu a Caixa Misteriosa e ganhou +7 moedas!`),
                }));
                say('Opa! Uma estrelinha brilhante e +7 moedas!', 3400, true);
                scheduleIdle(2000);
              } else {
                setMysteryBoxOpened(false);
                say('Fechei a caixa! Toque de novo para outra surpresa!');
              }
            }}
            className="absolute right-[24%] bottom-[13%] z-[8] hover:scale-105 transition-transform cursor-pointer"
          >
            <MysteryBoxSvg opened={mysteryBoxOpened} className="w-14 h-14" />
          </button>
        )}

        {/* --- ETAPA 1 INTERACTIVE TOYS (Rope, Plush, Disc, Rattle, Sorter, Bubbles, Sensory) --- */}
        {world.room !== 'gameroom' && (
          <PetToyInteractionStage
            activeToy={stageToyId}
            dropPoint={stageToyDropPoint}
            stageRef={stageRef}
            species={species}
            petName={pet.name}
            petPosX={petPosX}
            petFacing={petFacing}
            reducedMotion={effectiveReducedMotion}
            lowStimulus={world.therapistSettings.lowStimulus}
            onMoveMascot={moveMascotTo}
            onSetMascotAction={handleSetMascotAction}
            onSetMascotPose={handleSetMascotPose}
            onSay={say}
            onReward={handleToyReward}
            onAutoReturn={handleToyAutoReturn}
          />
        )}

        {/* --- PHYSICS THROWABLE BALL --- */}
        {activeBall && activeBall.phase !== 'fetched' && (
          <div
            onPointerDown={(e) => startDrag({ type: 'ball' }, e)}
            style={{
              left: `${activeBall.x}%`,
              top: `${activeBall.y}%`,
              width: activeBall.size,
              height: activeBall.size,
            }}
            className="absolute z-[14] -translate-x-1/2 -translate-y-1/2 touch-none cursor-grab active:cursor-grabbing drop-shadow-md"
            title="Arraste e solte rápido para lançar!"
          >
            <ToyBallSvg variant={activeBall.variant} className="w-full h-full" />
          </div>
        )}

        {/* --- GAMEROOM OVERLAY (ALL 11 ADAPTIVE MINI-GAMES) --- */}
        {world.room === 'gameroom' ? (
          <div className="relative z-10 p-3 pt-14">
            <PetMiniGameHub
              petName={pet.name}
              species={species}
              difficulty={activeDifficulty}
              difficultyMode={world.therapistSettings.difficultyMode}
              onChangeDifficultyMode={(m) =>
                handleUpdateTherapistSettings({
                  difficultyMode: m,
                  ...(m !== 'auto' ? { manualDifficulty: m } : {}),
                })
              }
              shortInstructions={world.therapistSettings.shortInstructions}
              calmMode={effectiveReducedMotion}
              stats={world.minigameStats}
              onReact={(text) => say(text, 2800)}
              onCompleteGame={handleExpandedGameComplete}
            />
          </div>
        ) : (
          /* --- OFFICIAL MASCOT ACTOR (with gradual growth scale + Outfit + Dirt + Foam) --- */
          <div
            ref={mascotRef}
            onPointerMove={handleMascotPointerMove}
            style={{
              left: mascotLeft,
              top: mascotTop,
              transform: `translate(-50%, ${mascotTop ? '-50%' : mascotPose.headDip ? '12px' : '0'}) rotate(${
                mascotPose.headDip ? petFacing * 9 : mascotPose.tugTilt
              }deg) scaleX(${petFacing * petLevelInfo.growthScale}) scaleY(${
                (lakePhase === 'crouch' ? 0.84 : mascotPose.headDip ? 0.92 : 1) * petLevelInfo.growthScale
              })`,
            }}
            className={`absolute ${mascotTop ? '' : 'bottom-[13%]'} z-10 w-44 h-44 sm:w-52 sm:h-52 transition-all duration-500 ease-out touch-none cursor-pointer`}
          >
            <div className="relative h-full w-full">
              <AnimatedMascot
                mascotId={species}
                image={image}
                name={pet.name}
                mood={mascotMood}
                accessory={selectedAccessory}
                sizeClass="w-full h-full"
                allowAutonomous={!effectiveReducedMotion}
                interactive={!dragKind}
                onTap={() => {
                  foxAudio.play('vocal');
                  flashEmotion('happy', 2600);
                  say(profile.vocalWord + ' ' + profile.petLine, 3000);
                }}
              />
              {/* Layered Closet Wearables directly over official mascot PNG */}
              <MascotOutfitOverlay
                hat={world.outfit.hat}
                glasses={world.outfit.glasses}
                neck={world.outfit.neck}
                outfit={world.outfit.outfit}
                shoes={world.outfit.shoes}
              />
              {/* Ball carried visibly in mouth/paws while fetching back */}
              {activeBall && activeBall.phase === 'fetched' && (
                <div
                  style={{
                    top: `${(SPECIES_TOY_GRIP[species] || SPECIES_TOY_GRIP.fox).anchorOffsetY}px`,
                    right: '14px',
                    width: Math.max(28, activeBall.size * 0.72),
                    height: Math.max(28, activeBall.size * 0.72),
                  }}
                  className="pointer-events-none absolute -translate-y-1/2 drop-shadow-md"
                >
                  <ToyBallSvg variant={activeBall.variant} className="w-full h-full" />
                </div>
              )}
              {/* Progressive Dirt & Bath Soap Foam */}
              <DirtOverlaySvg stage={dirtStage} soapCoverage={world.soapCoverage} />
              <SoapFoamSvg coverage={world.soapCoverage} rinse={world.rinseCoverage} />
            </div>
          </div>
        )}

        {/* Speech Bubble */}
        {speech && world.room !== 'gameroom' && (
          <div className="pointer-events-none absolute inset-x-4 bottom-3 z-30 flex justify-center">
            <div className="rounded-2xl border-2 border-[#123F46]/15 bg-white/95 px-4 py-2 text-center text-xs sm:text-sm font-bold text-[#123F46] shadow-md max-w-md">
              {speech}
            </div>
          </div>
        )}
      </div>

      {/* --- ROOM-SPECIFIC INTERACTIVE TRAYS (drag & drop required where applicable!) --- */}
      {world.room === 'kitchen' && (
        <div className="rounded-2xl border-2 border-[#B8DCD6] bg-white p-3 space-y-2.5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: 'fruitbowl', label: 'Fruteira' },
                  { id: 'fridge', label: 'Geladeira' },
                  { id: 'cupboard', label: 'Armário' },
                ] as const
              ).map((z) => (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => setKitchenZone(z.id)}
                  className={`min-h-[38px] rounded-xl px-3 text-xs font-bold cursor-pointer ${
                    kitchenZone === z.id
                      ? 'bg-[#FF6F61] text-white'
                      : 'bg-[#F3F6F4] text-[#123F46] border border-[#CFE0DC]'
                  }`}
                >
                  {z.label}
                </button>
              ))}
            </div>
            <span className="text-[11px] font-semibold text-[#385558]">
              Arraste um item até o mascote para alimentar
            </span>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
            {kitchenItems.map((item) => {
              const bagQty = item.firestoreFoodKey ? pet.inventory?.[item.firestoreFoodKey] || 0 : null;
              return (
                <div
                  key={item.key}
                  onPointerDown={(e) => startDrag({ type: 'food', item }, e)}
                  className="flex flex-col items-center gap-1 rounded-2xl border-2 border-[#DCE8E6] bg-[#F7FAF9] hover:border-[#FF9848] p-2 text-center touch-none cursor-grab active:cursor-grabbing"
                >
                  <KitchenFoodSvg item={item.key} className="w-11 h-11" />
                  <span className="text-[11px] font-bold text-[#123F46] leading-tight">
                    {item.shortLabel}
                  </span>
                  {bagQty !== null && (
                    <span className="text-[10px] font-semibold text-[#155B52]">Mochila: {bagQty}</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {world.room === 'bathroom' && (
        <div className="rounded-2xl border-2 border-[#B8DCD6] bg-white p-3 flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3 flex-wrap">
            <div
              onPointerDown={(e) => startDrag({ type: 'sponge' }, e)}
              className="flex flex-col items-center gap-1 rounded-2xl border-2 border-[#FFD34E] bg-[#FFFBEB] px-3 py-2 touch-none cursor-grab active:cursor-grabbing"
            >
              <SoapSpongeSvg className="w-11 h-11" />
              <span className="text-[11px] font-bold text-[#123F46]">
                Sabão ({Math.round(world.soapCoverage)}%)
              </span>
            </div>
            <div
              onPointerDown={(e) => startDrag({ type: 'shower' }, e)}
              className="flex flex-col items-center gap-1 rounded-2xl border-2 border-[#55C5E8] bg-[#E0F7FF] px-3 py-2 touch-none cursor-grab active:cursor-grabbing"
            >
              <ShowerHeadSvg spraying={dragKind?.type === 'shower'} className="w-11 h-11" />
              <span className="text-[11px] font-bold text-[#123F46]">
                Chuveiro ({Math.round(world.rinseCoverage)}%)
              </span>
            </div>
            {world.poopPresent && (
              <div
                onPointerDown={(e) => startDrag({ type: 'shovel' }, e)}
                className="flex flex-col items-center gap-1 rounded-2xl border-2 border-[#21B8A8] bg-[#E4F8F5] px-3 py-2 touch-none cursor-grab active:cursor-grabbing"
              >
                <ShovelSvg className="w-11 h-11" />
                <span className="text-[11px] font-bold text-[#123F46]">Pá</span>
              </div>
            )}
          </div>
          <p className="text-xs font-semibold text-[#155B52] max-w-xs">{bathHint}</p>
        </div>
      )}

      {world.room === 'bedroom' && (
        <div className="rounded-2xl border-2 border-[#B8DCD6] bg-white p-3 flex flex-wrap items-center justify-between gap-2.5 shadow-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => {
                foxAudio.play('lamp');
                setWorld((prev) => ({ ...prev, lightOn: !prev.lightOn }));
                say(world.lightOn ? 'Luz apagada! Ambiente calminho para dormir.' : 'Luz acesa!');
              }}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border-2 border-[#123F46]/20 bg-[#F3F6F4] px-3 text-xs font-bold text-[#123F46] cursor-pointer"
            >
              {world.lightOn ? <Lamp className="w-4 h-4 text-[#E09F1F]" /> : <LampFloor className="w-4 h-4 text-[#9670E8]" />}
              {world.lightOn ? 'Apagar luz' : 'Acender luz'}
            </button>
            <div
              onPointerDown={(e) => startDrag({ type: 'pillow' }, e)}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border-2 border-[#9670E8] bg-[#F5F0FF] px-3 py-1.5 touch-none cursor-grab active:cursor-grabbing"
            >
              <PillowSvg className="w-9 h-7" />
              <span className="text-xs font-bold text-[#123F46]">Travesseiro</span>
            </div>
            <div
              onPointerDown={(e) => startDrag({ type: 'blanket' }, e)}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border-2 border-[#3978F6] bg-[#EFF6FF] px-3 py-1.5 touch-none cursor-grab active:cursor-grabbing"
            >
              <BlanketSvg className="w-9 h-7" />
              <span className="text-xs font-bold text-[#123F46]">Cobertor</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              performAction(
                world.isSleeping ? 'wake' : 'sleep',
                world.isSleeping ? 'Bom dia! Energia recarregada!' : 'Boa noite… descansando tranquilo!',
                { durationMs: 2200, sound: world.isSleeping ? 'wake' : 'yawn', emotion: world.isSleeping ? 'happy' : 'sleepy' }
              )
            }
            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-[#9670E8] px-4 text-xs font-bold text-white cursor-pointer"
          >
            {world.isSleeping ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            {world.isSleeping ? 'Acordar' : 'Dormir'}
          </button>
        </div>
      )}

      {world.room === 'health' && (
        <div className="rounded-2xl border-2 border-[#B8DCD6] bg-white p-3 space-y-2.5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ThermometerSvg hot={Boolean(world.condition)} className="w-7 h-12" />
              <div>
                <p className="text-xs font-extrabold text-[#123F46]">
                  {world.condition
                    ? HEALTH_CONDITIONS[world.condition].label
                    : checkupDone
                      ? 'Check-up concluído: tudo saudável!'
                      : 'Pronto para o check-up'}
                </p>
                <p className="text-[11px] text-[#385558]">
                  {world.condition
                    ? HEALTH_CONDITIONS[world.condition].careHint
                    : 'Arraste a compressa ou uma poção fictícia até o mascote.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setCheckupDone(true);
                foxAudio.play('discover');
                say(
                  world.condition
                    ? HEALTH_CONDITIONS[world.condition].symptomLine
                    : 'Temperatura normal e coração forte! Tudo ótimo!'
                );
              }}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-[#155B52] px-3 text-xs font-bold text-white cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              Check-up
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div
              onPointerDown={(e) => startDrag({ type: 'compress' }, e)}
              className="flex flex-col items-center gap-1 rounded-xl border-2 border-[#55C5E8] bg-[#E0F7FF] px-3 py-1.5 touch-none cursor-grab active:cursor-grabbing"
            >
              <CompressSvg className="w-11 h-7" />
              <span className="text-[10px] font-bold text-[#123F46]">Compressa</span>
            </div>
            {HEALTH_POTIONS.map((p) => (
              <div
                key={p.id}
                onPointerDown={(e) => startDrag({ type: 'potion', potionId: p.id }, e)}
                className="flex flex-col items-center gap-1 rounded-xl border-2 border-[#DCE8E6] bg-[#F7FAF9] hover:border-[#21B8A8] px-3 py-1.5 touch-none cursor-grab active:cursor-grabbing"
              >
                <PotionBottleSvg color={p.color} liquid={p.liquid} className="w-9 h-9" />
                <span className="text-[10px] font-bold text-[#123F46]">{p.label}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {world.room === 'forest' && (
        <div className="rounded-2xl border-2 border-[#B8DCD6] bg-white p-3 space-y-2 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-[#123F46]">
              Itens da Floresta — arraste até o mascote para explorar
            </span>
            <span className="text-[11px] font-bold text-[#155B52]">
              {world.discoveredForest.length}/{FOREST_ITEMS.length}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {FOREST_ITEMS.map((item) => {
              const found = world.discoveredForest.includes(item.id);
              return (
                <div
                  key={item.id}
                  onPointerDown={(e) => startDrag({ type: 'forest_item', itemId: item.id }, e)}
                  className={`flex flex-col items-center gap-1 rounded-2xl border-2 p-2 text-center touch-none cursor-grab active:cursor-grabbing ${
                    found ? 'border-[#A8D94D] bg-[#F4FCE3]' : 'border-[#DCE8E6] bg-[#F7FAF9]'
                  }`}
                >
                  <ForestItemSvg item={item.id} className="w-10 h-10" />
                  <span className="text-[11px] font-bold text-[#123F46]">{item.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {world.room === 'closet' && (
        <div className="rounded-2xl border-2 border-[#B8DCD6] bg-white p-3.5 space-y-3 shadow-xs">
          <div className="flex items-center gap-1.5 overflow-x-auto saluve-scroll-x pb-0.5">
            {CLOSET_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveClosetTab(tab.id)}
                className={`shrink-0 min-h-[38px] rounded-xl px-3 text-xs font-bold whitespace-nowrap cursor-pointer ${
                  activeClosetTab === tab.id
                    ? 'bg-[#123F46] text-[#FFD34E]'
                    : 'bg-[#F3F6F4] text-[#123F46] border border-[#CFE0DC]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {currentClosetTabDef.options.map((opt) => {
              const selected = world.outfit[activeClosetTab] === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setOutfitPiece(activeClosetTab, opt.id)}
                  className={`min-h-[40px] inline-flex items-center gap-2 rounded-xl border-2 px-3 text-xs font-bold cursor-pointer ${
                    selected
                      ? 'border-[#123F46] bg-[#E7F9F5] text-[#123F46]'
                      : 'border-[#DCE8E6] bg-white text-[#385558] hover:border-[#21B8A8]'
                  }`}
                >
                  <span className="h-3.5 w-3.5 rounded-full border border-[#123F46]/25" style={{ backgroundColor: opt.color }} />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          {/* 6-Species Switcher (preserves 100% of progress, coins, XP, outfit & needs!) */}
          <div className="border-t border-[#E3ECE9] pt-3 space-y-2">
            <p className="text-[11px] font-bold text-[#385558]">
              Trocar aparência do mascote (mantém todo progresso, moedas, roupas e necessidades)
            </p>
            <div className="flex items-center gap-2 overflow-x-auto saluve-scroll-x pb-0.5">
              {PET_SPECIES_LIST.map((sp) => {
                const active = sp.id === species;
                return (
                  <button
                    key={sp.id}
                    type="button"
                    disabled={savingSpecies}
                    onClick={() => void handleSwitchSpecies(sp.id)}
                    className={`shrink-0 min-h-[44px] inline-flex items-center gap-2 rounded-xl border-2 px-2.5 text-xs font-bold cursor-pointer ${
                      active
                        ? 'border-[#FF6F61] bg-[#FFF0EB] text-[#123F46]'
                        : 'border-[#DCE8E6] bg-[#F7FAF9] text-[#385558] hover:border-[#21B8A8]'
                    }`}
                  >
                    <img src={sp.image} alt={sp.label} className="w-7 h-7 object-contain" />
                    <span>{SPECIES_PROFILES[sp.id]?.shortLabel || sp.label}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {PET_DECORATIONS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={async () => {
                    setDecoration(d.id);
                    await onCustomize(selectedAccessory, d.id);
                  }}
                  className={`rounded-lg px-2.5 py-1 text-[10px] font-bold cursor-pointer ${
                    decoration === d.id
                      ? 'bg-[#21B8A8] text-white'
                      : 'bg-[#EEF4F2] text-[#385558]'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {world.room === 'shop' && (
        <PetShopPanel
          world={world}
          level={petLevelInfo.level}
          onBuy={handleBuyShopItem}
          onEquip={handleEquipShopItem}
        />
      )}

      {guardianOpen && (
        <GuardianCarePanel
          world={world}
          level={petLevelInfo.level}
          onUpdateSettings={handleUpdateTherapistSettings}
          onUpdateVolume={(v) => setWorld((p) => ({ ...p, soundVolume: v }))}
          onClose={() => setGuardianOpen(false)}
        />
      )}

      {/* --- VOICE / TEXT COMMAND PANEL (Etapa 5) --- */}
      <PetCommandPanel
        species={species}
        voiceReplyEnabled={world.voiceReplyEnabled}
        onToggleVoiceReply={() =>
          setWorld((p) => ({ ...p, voiceReplyEnabled: !p.voiceReplyEnabled }))
        }
        onCommand={handleCommand}
      />

      {/* --- SHORT HISTORY DRAWER --- */}
      {historyOpen && (
        <div className="rounded-2xl border-2 border-[#B8DCD6] bg-white p-3.5 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#123F46]">
              <Compass className="w-4 h-4 text-[#21B8A8]" />
              Aconteceu recentemente
            </span>
            <button
              type="button"
              onClick={() => setHistoryOpen(false)}
              className="text-xs font-bold text-[#385558] hover:text-[#123F46] cursor-pointer"
            >
              Fechar
            </button>
          </div>
          <ul className="space-y-1 max-h-40 overflow-y-auto text-xs text-[#385558]">
            {world.shortHistory.map((h) => (
              <li key={h.id} className="flex items-center justify-between gap-2 border-b border-[#EEF4F2] pb-1">
                <span>{h.text}</span>
                <span className="text-[10px] text-[#769092] shrink-0">
                  {new Date(h.at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* --- FLOATING POINTER DRAG GHOST (null-safe) --- */}
      {dragKind && dragPos && (
        <div
          style={{ left: dragPos.x, top: dragPos.y }}
          className="pointer-events-none fixed z-[90] -translate-x-1/2 -translate-y-1/2 drop-shadow-xl"
        >
          {dragKind.type === 'food' && <KitchenFoodSvg item={dragKind.item.key} className="w-14 h-14" />}
          {dragKind.type === 'sponge' && <SoapSpongeSvg className="w-14 h-14" />}
          {dragKind.type === 'shower' && <ShowerHeadSvg spraying className="w-14 h-14" />}
          {dragKind.type === 'shovel' && <ShovelSvg className="w-14 h-14" />}
          {dragKind.type === 'compress' && <CompressSvg className="w-14 h-10" />}
          {dragKind.type === 'pillow' && <PillowSvg className="w-14 h-10" />}
          {dragKind.type === 'blanket' && <BlanketSvg className="w-16 h-11" />}
          {dragKind.type === 'forest_item' && <ForestItemSvg item={dragKind.itemId} className="w-13 h-13" />}
          {dragKind.type === 'inventory_toy' && <ToyPreviewSvg toyId={dragKind.toyId} className="w-14 h-14" />}
          {dragKind.type === 'potion' && (() => {
            const p = HEALTH_POTIONS.find((item) => item.id === dragKind.potionId);
            return p ? <PotionBottleSvg color={p.color} liquid={p.liquid} className="w-13 h-13" /> : null;
          })()}
        </div>
      )}
    </div>
  );
}
