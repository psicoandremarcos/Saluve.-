import type { ArticulatedAction, MascotHitZone } from '../components/mascots/rigManifests';
import type { FoodKey, PetSpecies } from '../types/saluve';

export type PetRoomId = 'bedroom' | 'kitchen' | 'bathroom' | 'playroom' | 'closet' | 'habitat';

export type HabitatZoneId =
  | 'den'
  | 'feeding'
  | 'trail'
  | 'garden'
  | 'bath'
  | 'stream'
  | 'play'
  | 'obstacles';

export type PetToyId =
  | 'ball'
  | 'leaf'
  | 'stick'
  | 'bubbles'
  | 'plush_carrot'
  | 'clover_ring'
  | 'meadow_ball';

export type PetBedId =
  | 'leaf_mat'
  | 'blue_cushion'
  | 'sun_blanket'
  | 'star_canopy'
  | 'clover_mat'
  | 'chamomile_cushion'
  | 'carrot_blanket'
  | 'daisy_canopy';

export type PetGardenDecorId =
  | 'wildflowers'
  | 'mushroom_ring'
  | 'paper_lanterns'
  | 'wind_chimes'
  | 'lavender_border'
  | 'berry_lanterns'
  | 'bunting_flags'
  | 'pinwheel';

export type PetRoomDecorId = 'classic' | 'stars' | 'leaves' | 'sunset';
export type PetRugStyleId = 'cream' | 'mint' | 'sky' | 'sun';

export interface PetCareStats {
  feeding: number;
  hygiene: number;
  rest: number;
  fun: number;
}

export interface PetRoomDef {
  id: PetRoomId;
  label: string;
  shortLabel: string;
  description: string;
  image: string;
  accent: string;
  /** Exact floor/rug contact X (%) where the mascot's paws anchor */
  petDefaultX: number;
  /** Exact floor/rug contact Y (%) where the bottom of the paws rests */
  petDefaultY: number;
  /** Relative puppet box height as % of the 16:9 room container height */
  petHeightPct: number;
  petScale: number;
  /** Optional room-specific hotspot coordinates (defaults match Fox room art) */
  bedButtonPos?: { x: number; y: number };
  bedSleepPos?: { x: number; y: number; scale: number };
  lampPos?: { x: number; y: number };
  waterPitcherPos?: { x: number; y: number };
  showerheadPos?: { x: number; y: number };
  showerStreamBox?: { left: number; top: number; width: number; height: number };
  showRugTint?: boolean;
}

export interface PetHabitatZoneDef {
  id: HabitatZoneId;
  label: string;
  shortLabel: string;
  description: string;
  hotspotX: number;
  hotspotY: number;
  petX: number;
  petY: number;
  petScale: number;
  facing: 'left' | 'right';
  defaultAction: ArticulatedAction;
  speech: string[];
  icon: 'moon' | 'apple' | 'leaf' | 'droplets' | 'wind' | 'toy' | 'obstacles' | 'trail';
}

export interface UnlockableItem<T extends string> {
  id: T;
  label: string;
  description: string;
  minStage?: number;
  minMissions?: number;
  minFeeds?: number;
  accent: string;
}

export interface PetAccessoryUnlockRule {
  id: string;
  minStage?: number;
  minMissions?: number;
  minFeeds?: number;
}

export interface PetLocalPrefs {
  toy: PetToyId;
  bed: PetBedId;
  gardenDecor: PetGardenDecorId;
  discoveredZones: HabitatZoneId[];
  bathsCompleted: number;
  playSessions: number;
  petsGiven: number;
  soundEnabled: boolean;
  ambientEnabled: boolean;
  volume: number;
  calmMode: boolean;
  lastRoom: PetRoomId;
  care: PetCareStats;
  lampOn: boolean;
  isSleeping: boolean;
  drinksGiven: number;
  miniGamesWon: number;
  napsTaken: number;
  closetChanges: number;
  roomDecor: PetRoomDecorId;
  rugStyle: PetRugStyleId;
}

export interface PetAchievement {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
}

export interface PetCommandSpec {
  id: ArticulatedAction;
  label: string;
  speech: string;
}

export interface MiniGameWordCard {
  pt: string;
  en: string;
  es: string;
  hint: string;
}

export interface PetWorldConfig {
  species: PetSpecies;
  mascotImage: string;
  primaryAccent: string;
  secondaryAccent: string;
  habitatBgClass: string;
  habitatTitle: string;
  habitatAlt: string;
  habitatImage: string;
  habitatPetHeightPct: number;
  floorAnchor: { x: number; y: number };
  storageKeyPrefix: string;
  ambientSoundLabel: string;
  kitchenHint: string;
  stageHint: string;
  cleanLabel: string;
  bathZoneId: HabitatZoneId;
  streamZoneId: HabitatZoneId;
  denZoneId: HabitatZoneId;
  feedingZoneId: HabitatZoneId;
  gardenZoneId: HabitatZoneId;
  playZoneId: HabitatZoneId;
  trailZoneId: HabitatZoneId;
  walkBounds: { minX: number; maxX: number; minY: number; maxY: number; minScale: number; maxScale: number };
  rooms: PetRoomDef[];
  habitatZones: PetHabitatZoneDef[];
  foodReactions: Record<
    FoodKey,
    { action: ArticulatedAction; speech: string; feedingBoost: number; funBoost: number }
  >;
  toys: UnlockableItem<PetToyId>[];
  toyPrompts: Record<string, string>;
  toyHitLines: Record<string, string>;
  beds: UnlockableItem<PetBedId>[];
  gardenDecors: UnlockableItem<PetGardenDecorId>[];
  roomDecors: {
    id: PetRoomDecorId;
    label: string;
    overlayClass: string;
    minMissions?: number;
    minFeeds?: number;
  }[];
  rugStyles: { id: PetRugStyleId; label: string; color: string; border: string }[];
  accessoryUnlocks: PetAccessoryUnlockRule[];
  gardenDiscoveries: string[];
  playroomQuickMoves: { id: ArticulatedAction; label: string }[];
  habitatMoves: PetCommandSpec[];
  wordCards: MiniGameWordCard[];
  roomGreeting: Record<PetRoomId, { action: ArticulatedAction; speech: string }>;
  autonomousMessages: Partial<Record<ArticulatedAction, string>>;
  zoneMessages?: Partial<Record<MascotHitZone, string>>;
  defaultPrefs: PetLocalPrefs;
  loadPrefs: (ownerUid: string, patientId: string) => PetLocalPrefs;
  savePrefs: (ownerUid: string, patientId: string, prefs: PetLocalPrefs) => void;
  computeAchievements: (
    pet: { stage: number; missionsCompleted: number; feedsCount: number },
    prefs: PetLocalPrefs
  ) => PetAchievement[];
}
