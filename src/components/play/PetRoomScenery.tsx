import { useState } from 'react';
import { foxAudio } from '../../lib/foxAudio';
import type { ClosetOutfit, ForestItemId, WorldRoomId } from '../../lib/petWorldEngine';
import {
  BlockSvg,
  ForestItemSvg,
  RugSvg,
  SofaSvg,
  ToyBallSvg,
} from './PetArtAssets';

export interface PetRoomSceneryProps {
  room: WorldRoomId;
  petName: string;
  mascotImage: string;
  lightOn: boolean;
  isSleeping: boolean;
  pillowPlaced: boolean;
  blanketOn: boolean;
  bowlFilled: boolean;
  soapCoverage: number;
  lakeSplashing: boolean;
  reducedMotion: boolean;
  lowStimulus: boolean;
  discoveredForest: ForestItemId[];
  onToggleLight: () => void;
  onSleepOnBed: () => void;
  onOpenToyDrawer: () => void;
  onDrinkBowl: () => void;
  onUseToilet: () => void;
  onDryWithTowel: () => void;
  onTubPlay: () => void;
  onWalkBridge: () => void;
  onLakeJump: () => void;
  onExploreForestItem: (id: ForestItemId) => void;
  onSelectKitchenZone: (zone: 'fruitbowl' | 'fridge' | 'cupboard') => void;
  onSelectClosetTab: (tab: keyof ClosetOutfit) => void;
  onFurnitureAction: (
    action: 'sofa_sit' | 'rug_lie' | 'observe' | 'investigate' | 'dance',
    speech: string,
    moveX?: number,
    sound?: 'pillow' | 'yawn' | 'click' | 'water' | 'discover' | 'lamp' | 'closet' | 'chirp' | 'dry'
  ) => void;
}

/**
 * ETAPA 2 — Cenários completos desenhados 100% em SVG/CSS (Saluve 2.0, sem emojis,
 * sem imagens externas). Cada cômodo possui camadas fundo/meio/frente com sombras,
 * textura e objetos interativos acessíveis (aria-label).
 */
export function PetRoomScenery({
  room,
  petName,
  mascotImage,
  lightOn,
  isSleeping,
  pillowPlaced,
  blanketOn,
  bowlFilled,
  soapCoverage,
  lakeSplashing,
  reducedMotion,
  lowStimulus,
  discoveredForest,
  onToggleLight,
  onSleepOnBed,
  onOpenToyDrawer,
  onDrinkBowl,
  onUseToilet,
  onDryWithTowel,
  onTubPlay,
  onWalkBridge,
  onLakeJump,
  onExploreForestItem,
  onSelectKitchenZone,
  onSelectClosetTab,
  onFurnitureAction,
}: PetRoomSceneryProps) {
  // Interactive local prop states
  const [curtainsOpen, setCurtainsOpen] = useState(true);
  const [fridgeOpen, setFridgeOpen] = useState(false);
  const [kitchenFaucetOn, setKitchenFaucetOn] = useState(false);
  const [bathFaucetOn, setBathFaucetOn] = useState(false);
  const [showerOn, setShowerOn] = useState(false);
  const [closetDrawerOpen, setClosetDrawerOpen] = useState(false);

  const allowAnim = !reducedMotion && !lowStimulus;

  /* =========================================================================
   * 1. SALA / ESPAÇO DE BRINCADEIRAS (living)
   * ========================================================================= */
  if (room === 'living') {
    return (
      <>
        {/* Fundo: parede com painéis, janela ensolarada e quadros */}
        <svg
          viewBox="0 0 800 420"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 z-[1] h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="saluveLivingWall" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#123F46" />
              <stop offset="55%" stopColor="#155B52" />
              <stop offset="100%" stopColor="#21B8A8" />
            </linearGradient>
            <linearGradient id="saluveLivingFloor" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0E6B62" />
              <stop offset="100%" stopColor="#0C3F44" />
            </linearGradient>
          </defs>
          <rect width="800" height="292" fill="url(#saluveLivingWall)" />
          {/* Painéis verticais sutis */}
          {[80, 160, 240, 320, 400, 480, 560, 640, 720].map((x) => (
            <line key={x} x1={x} y1="0" x2={x} y2="292" stroke="#55C5E8" strokeOpacity="0.12" strokeWidth="2" />
          ))}
          {/* Faixa decorativa vibrante */}
          <rect x="0" y="218" width="800" height="10" fill="#FFD34E" opacity="0.88" />
          <rect x="0" y="228" width="800" height="64" fill="#10363C" />
          {/* Rodapé */}
          <rect x="0" y="284" width="800" height="12" fill="#21B8A8" />
          {/* Piso com profundidade */}
          <rect x="0" y="294" width="800" height="126" fill="url(#saluveLivingFloor)" />
          {[0, 100, 200, 300, 400, 500, 600, 700].map((x) => (
            <line key={x} x1={x + 40} y1="294" x2={x - 30} y2="420" stroke="#55C5E8" strokeOpacity="0.18" strokeWidth="2" />
          ))}
          <line x1="0" y1="336" x2="800" y2="336" stroke="#FFFFFF" strokeOpacity="0.09" strokeWidth="2" />
          <line x1="0" y1="378" x2="800" y2="378" stroke="#FFFFFF" strokeOpacity="0.08" strokeWidth="2" />
        </svg>

        {/* Janela iluminada */}
        <button
          type="button"
          onClick={() => {
            setCurtainsOpen((v) => !v);
            onFurnitureAction(
              'observe',
              curtainsOpen ? 'Fechei as cortinas para ficar aconchegante!' : 'Abri a janela! Que dia bonito!',
              50,
              'click'
            );
          }}
          aria-label="Janela com cortinas — abrir ou fechar"
          className="absolute left-1/2 top-[13%] z-[4] -translate-x-1/2 cursor-pointer transition-transform hover:scale-105"
        >
          <svg viewBox="0 0 130 92" className="h-18 w-26 sm:h-22 sm:w-32 drop-shadow-md">
            <rect x="6" y="6" width="118" height="80" rx="10" fill={curtainsOpen ? '#55C5E8' : '#123F46'} stroke="#123F46" strokeWidth="5" />
            {curtainsOpen && (
              <>
                <circle cx="92" cy="28" r="13" fill="#FFD34E" />
                <ellipse cx="42" cy="36" rx="18" ry="8" fill="#FFFFFF" opacity="0.9" />
                <ellipse cx="56" cy="32" rx="12" ry="7" fill="#FFFFFF" opacity="0.9" />
                <path d="M6 68 Q40 50 75 66 T124 60 V86 H6 Z" fill="#A8D94D" />
              </>
            )}
            <line x1="65" y1="6" x2="65" y2="86" stroke="#FFFFFF" strokeWidth="4" />
            <line x1="6" y1="46" x2="124" y2="46" stroke="#FFFFFF" strokeWidth="4" />
            {/* Cortinas */}
            <path
              d={curtainsOpen ? 'M4 4 H30 Q18 46 22 88 H4 Z' : 'M4 4 H64 V88 H4 Z'}
              fill="#FF6F61"
              stroke="#123F46"
              strokeWidth="2.5"
            />
            <path
              d={curtainsOpen ? 'M126 4 H100 Q112 46 108 88 H126 Z' : 'M126 4 H66 V88 H126 Z'}
              fill="#FF6F61"
              stroke="#123F46"
              strokeWidth="2.5"
            />
          </svg>
        </button>

        {/* Prateleira com blocos e livros */}
        <button
          type="button"
          onClick={onOpenToyDrawer}
          aria-label="Prateleira de brinquedos — abrir caixa de brinquedos"
          className="absolute right-[6%] top-[22%] z-[4] cursor-pointer transition-transform hover:scale-105"
        >
          <div className="relative flex items-end gap-1.5 px-2 pb-1">
            <BlockSvg color="#3978F6" label="S" className="h-7 w-7 sm:h-8 sm:w-8" />
            <ToyBallSvg variant="classic" className="h-7 w-7 sm:h-8 sm:w-8" />
            <BlockSvg color="#FF6F61" label="A" className="h-7 w-7 sm:h-8 sm:w-8" />
          </div>
          <div className="h-2.5 w-28 sm:w-32 rounded-full border-2 border-[#123F46] bg-[#FF9848] shadow-md" />
        </button>

        {/* Quadro colorido */}
        <button
          type="button"
          onClick={() => onFurnitureAction('observe', 'Que quadro colorido e alegre!', 22, 'click')}
          aria-label="Quadro decorativo na parede"
          className="absolute left-[7%] top-[22%] z-[4] hidden sm:block cursor-pointer transition-transform hover:scale-105"
        >
          <svg viewBox="0 0 64 52" className="h-12 w-16 drop-shadow-md">
            <rect x="3" y="3" width="58" height="46" rx="8" fill="#FFFFFF" stroke="#123F46" strokeWidth="4" />
            <circle cx="24" cy="24" r="10" fill="#FFD34E" />
            <polygon points="30,42 46,16 56,42" fill="#9670E8" />
            <path d="M8 42 Q22 28 36 42 Z" fill="#21B8A8" />
          </svg>
        </button>

        {/* Sofá coral interativo */}
        <button
          type="button"
          onClick={() =>
            onFurnitureAction('sofa_sit', 'Que sofá macio! Vou sentar um pouquinho!', 20, 'pillow')
          }
          aria-label="Sofá confortável — sentar"
          className="absolute left-[5%] bottom-[17%] z-[5] cursor-pointer transition-transform hover:scale-105"
        >
          <SofaSvg className="h-16 w-26 sm:h-20 sm:w-34 drop-shadow-md" />
        </button>

        {/* Caixa organizadora de brinquedos (integração direta Etapa 1) */}
        <button
          type="button"
          onClick={onOpenToyDrawer}
          aria-label="Caixa organizadora de brinquedos — abrir inventário"
          className="absolute right-[6%] bottom-[17%] z-[6] cursor-pointer transition-transform hover:scale-105"
        >
          <svg viewBox="0 0 96 68" className="h-14 w-20 sm:h-16 sm:w-24 drop-shadow-md">
            <circle cx="32" cy="22" r="12" fill="#FFD34E" stroke="#123F46" strokeWidth="2.5" />
            <rect x="46" y="12" width="18" height="18" rx="4" fill="#3978F6" stroke="#123F46" strokeWidth="2.5" />
            <rect x="10" y="26" width="76" height="36" rx="10" fill="#FF9848" stroke="#123F46" strokeWidth="3" />
            <rect x="6" y="22" width="84" height="10" rx="5" fill="#FFD34E" stroke="#123F46" strokeWidth="2.6" />
            <rect x="34" y="40" width="28" height="10" rx="5" fill="#123F46" opacity="0.22" />
          </svg>
        </button>

        {/* Tapete central interativo */}
        <button
          type="button"
          onClick={() =>
            onFurnitureAction('rug_lie', 'Adoro deitar no tapete quentinho!', 50, 'yawn')
          }
          aria-label="Tapete central — deitar"
          className="absolute left-1/2 bottom-[7%] z-[3] -translate-x-1/2 cursor-pointer transition-transform hover:scale-105"
        >
          <RugSvg className="h-12 w-40 sm:h-14 sm:w-52 drop-shadow" />
        </button>
      </>
    );
  }

  /* =========================================================================
   * 2. QUARTO (bedroom)
   * ========================================================================= */
  if (room === 'bedroom') {
    return (
      <>
        <svg
          viewBox="0 0 800 420"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 z-[1] h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="saluveBedWall" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#281C54" />
              <stop offset="65%" stopColor="#4C3396" />
              <stop offset="100%" stopColor="#6D4CC2" />
            </linearGradient>
            <linearGradient id="saluveBedFloor" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1B3F52" />
              <stop offset="100%" stopColor="#102533" />
            </linearGradient>
          </defs>
          <rect width="800" height="292" fill="url(#saluveBedWall)" />
          {/* Estrelinhas sutis no papel de parede */}
          {[
            [60, 48], [150, 92], [260, 40], [520, 56], [660, 44], [730, 108],
          ].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r="3" fill="#FFD34E" opacity="0.55" />
          ))}
          <rect x="0" y="232" width="800" height="60" fill="#23184A" opacity="0.6" />
          <rect x="0" y="284" width="800" height="12" fill="#9670E8" />
          <rect x="0" y="294" width="800" height="126" fill="url(#saluveBedFloor)" />
          {[100, 220, 340, 460, 580, 700].map((x) => (
            <line key={x} x1={x} y1="294" x2={x - 24} y2="420" stroke="#55C5E8" strokeOpacity="0.14" strokeWidth="2" />
          ))}
          {/* Cone de luz do abajur quando aceso */}
          {lightOn && (
            <polygon points="154,198 40,390 280,390" fill="#FFD34E" opacity="0.16" />
          )}
        </svg>

        {/* Janela com cortinas (abrir/fechar) */}
        <button
          type="button"
          onClick={() => {
            setCurtainsOpen((v) => !v);
            onFurnitureAction(
              'observe',
              curtainsOpen ? 'Cortinas fechadas! Hora de descansar.' : 'Olha a lua e as estrelas lá fora!',
              62,
              'click'
            );
          }}
          aria-label="Janela do quarto — abrir ou fechar cortinas"
          className="absolute right-[10%] top-[12%] z-[4] cursor-pointer transition-transform hover:scale-105"
        >
          <svg viewBox="0 0 120 92" className="h-18 w-24 sm:h-22 sm:w-28 drop-shadow-md">
            <rect x="6" y="6" width="108" height="80" rx="10" fill={lightOn ? '#3978F6' : '#0B172A'} stroke="#123F46" strokeWidth="5" />
            {curtainsOpen && (
              <>
                <circle cx="80" cy="30" r="12" fill="#FFD34E" />
                <circle cx="85" cy="27" r="10" fill={lightOn ? '#3978F6' : '#0B172A'} />
                <circle cx="34" cy="26" r="2.5" fill="#FFFFFF" />
                <circle cx="48" cy="40" r="2" fill="#FFD34E" />
                <circle cx="30" cy="54" r="2" fill="#55C5E8" />
              </>
            )}
            <line x1="60" y1="6" x2="60" y2="86" stroke="#FFFFFF" strokeWidth="3.5" />
            <line x1="6" y1="46" x2="114" y2="46" stroke="#FFFFFF" strokeWidth="3.5" />
            <path
              d={curtainsOpen ? 'M4 4 H26 Q14 46 20 88 H4 Z' : 'M4 4 H59 V88 H4 Z'}
              fill="#21B8A8"
              stroke="#123F46"
              strokeWidth="2.5"
            />
            <path
              d={curtainsOpen ? 'M116 4 H94 Q106 46 100 88 H116 Z' : 'M116 4 H61 V88 H116 Z'}
              fill="#21B8A8"
              stroke="#123F46"
              strokeWidth="2.5"
            />
          </svg>
        </button>

        {/* Quadro noturno */}
        <button
          type="button"
          onClick={() => onFurnitureAction('observe', 'Que quadro calminho da noite!', 42, 'click')}
          aria-label="Quadro decorativo do quarto"
          className="absolute left-[38%] top-[16%] z-[4] hidden sm:block cursor-pointer transition-transform hover:scale-105"
        >
          <svg viewBox="0 0 68 50" className="h-11 w-16 drop-shadow">
            <rect x="3" y="3" width="62" height="44" rx="8" fill="#123F46" stroke="#FFD34E" strokeWidth="3.5" />
            <circle cx="22" cy="20" r="7" fill="#FFD34E" />
            <path d="M6 40 Q26 22 44 34 T62 28 V44 H6 Z" fill="#9670E8" />
          </svg>
        </button>

        {/* Criado-mudo + Abajur clicável (liga/desliga luz de dormir) */}
        <div className="absolute left-[7%] bottom-[17%] z-[6] flex flex-col items-center">
          <button
            type="button"
            onClick={onToggleLight}
            aria-label={lightOn ? 'Abajur aceso — desligar luz de dormir' : 'Abajur apagado — ligar luz'}
            className="cursor-pointer transition-transform hover:scale-110 active:scale-95"
          >
            <svg viewBox="0 0 56 56" className="h-12 w-12 drop-shadow-md">
              <path d="M12 30 L20 10 H36 L44 30 Z" fill={lightOn ? '#FFD34E' : '#556B7A'} stroke="#123F46" strokeWidth="2.8" strokeLinejoin="round" />
              <rect x="25" y="30" width="6" height="16" rx="2" fill="#123F46" />
              <ellipse cx="28" cy="48" rx="14" ry="5" fill="#21B8A8" stroke="#123F46" strokeWidth="2.5" />
            </svg>
          </button>
          <div className="h-11 w-14 rounded-lg border-3 border-[#123F46] bg-[#155B52] shadow-md flex items-center justify-center">
            <span className="h-2 w-5 rounded-full bg-[#FFD34E]" />
          </div>
        </div>

        {/* Cama completa clicável (colchão, travesseiro, lençol, cobertor) */}
        <button
          type="button"
          onClick={onSleepOnBed}
          aria-label="Cama confortável — caminhar até a cama e dormir"
          className="absolute left-[22%] bottom-[14%] z-[5] cursor-pointer transition-transform hover:scale-[1.03]"
        >
          <svg viewBox="0 0 210 104" className="h-20 w-42 sm:h-24 sm:w-52 drop-shadow-lg">
            {/* Sombra */}
            <ellipse cx="105" cy="94" rx="94" ry="9" fill="#000000" opacity="0.28" />
            {/* Cabeceira */}
            <rect x="10" y="18" width="26" height="68" rx="10" fill="#155B52" stroke="#123F46" strokeWidth="3.5" />
            {/* Estrutura */}
            <rect x="26" y="54" width="168" height="32" rx="8" fill="#123F46" />
            {/* Colchão/lençol */}
            <rect x="30" y="42" width="160" height="24" rx="9" fill="#21B8A8" stroke="#123F46" strokeWidth="3" />
            {/* Travesseiro */}
            <rect
              x="34"
              y={pillowPlaced ? '30' : '34'}
              width="44"
              height="20"
              rx="9"
              fill="#FFFFFF"
              stroke="#123F46"
              strokeWidth="2.8"
            />
            {/* Cobertor */}
            <rect
              x={isSleeping || blanketOn ? '64' : '92'}
              y="39"
              width={isSleeping || blanketOn ? '124' : '96'}
              height="29"
              rx="10"
              fill="#3978F6"
              stroke="#123F46"
              strokeWidth="3"
            />
            <rect
              x={isSleeping || blanketOn ? '64' : '92'}
              y="46"
              width={isSleeping || blanketOn ? '124' : '96'}
              height="7"
              fill="#FFD34E"
            />
            {/* Pés */}
            <rect x="26" y="82" width="12" height="12" rx="3" fill="#123F46" />
            <rect x="176" y="82" width="12" height="12" rx="3" fill="#123F46" />
          </svg>
        </button>

        {/* Cesto de brinquedos organizados (integração Etapa 1) */}
        <button
          type="button"
          onClick={onOpenToyDrawer}
          aria-label="Brinquedos organizados — abrir caixa"
          className="absolute right-[7%] bottom-[17%] z-[6] cursor-pointer transition-transform hover:scale-105"
        >
          <svg viewBox="0 0 72 54" className="h-12 w-16 drop-shadow-md">
            <circle cx="24" cy="18" r="10" fill="#FF6F61" stroke="#123F46" strokeWidth="2.4" />
            <rect x="34" y="10" width="16" height="16" rx="4" fill="#A8D94D" stroke="#123F46" strokeWidth="2.4" />
            <rect x="6" y="22" width="60" height="28" rx="8" fill="#FFD34E" stroke="#123F46" strokeWidth="3" />
            <line x1="6" y1="36" x2="66" y2="36" stroke="#123F46" strokeWidth="2" opacity="0.3" />
          </svg>
        </button>

        {/* Tapete do quarto */}
        <div className="pointer-events-none absolute left-1/2 bottom-[6%] z-[3] -translate-x-1/2">
          <RugSvg className="h-10 w-36 sm:h-12 sm:w-44 opacity-90" />
        </div>

        {/* Zzz desenhado em SVG quando dormindo */}
        {isSleeping && (
          <svg
            viewBox="0 0 90 90"
            className={`pointer-events-none absolute left-[46%] top-[18%] z-[25] h-18 w-18 ${
              allowAnim ? 'animate-pulse' : ''
            }`}
            aria-hidden="true"
          >
            <path d="M18 68 H34 L18 82 H34" stroke="#FFD34E" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M36 42 H56 L36 60 H56" stroke="#55C5E8" strokeWidth="4.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M56 14 H80 L56 36 H80" stroke="#FFFFFF" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </>
    );
  }

  /* =========================================================================
   * 3. COZINHA (kitchen)
   * ========================================================================= */
  if (room === 'kitchen') {
    return (
      <>
        <svg
          viewBox="0 0 800 420"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 z-[1] h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="saluveKitWall" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#123F46" />
              <stop offset="100%" stopColor="#1B7A72" />
            </linearGradient>
          </defs>
          <rect width="800" height="292" fill="url(#saluveKitWall)" />
          {/* Azulejos */}
          {[0, 60, 120, 180, 240].map((y) => (
            <line key={y} x1="0" y1={y} x2="800" y2={y} stroke="#55C5E8" strokeOpacity="0.14" strokeWidth="2" />
          ))}
          {/* Bancada */}
          <rect x="170" y="216" width="460" height="76" rx="8" fill="#155B52" stroke="#123F46" strokeWidth="4" />
          <rect x="164" y="206" width="472" height="14" rx="5" fill="#FFD34E" stroke="#123F46" strokeWidth="3" />
          {/* Piso quadriculado vibrante */}
          <rect x="0" y="292" width="800" height="128" fill="#10363C" />
          {Array.from({ length: 12 }).map((_, c) =>
            Array.from({ length: 3 }).map((__, r) =>
              (c + r) % 2 === 0 ? (
                <rect
                  key={`${c}-${r}`}
                  x={c * 68}
                  y={294 + r * 42}
                  width="68"
                  height="42"
                  fill="#21B8A8"
                  opacity="0.32"
                />
              ) : null
            )
          )}
        </svg>

        {/* Armários superiores clicáveis */}
        <button
          type="button"
          onClick={() => {
            onSelectKitchenZone('cupboard');
            onFurnitureAction('observe', 'Abri o armário! Escolha um alimento abaixo.', 52, 'click');
          }}
          aria-label="Armários da cozinha — ver despensa"
          className="absolute left-[27%] top-[13%] z-[4] hidden sm:flex gap-2 cursor-pointer transition-transform hover:scale-105"
        >
          {['#FF6F61', '#FF9848'].map((bg, i) => (
            <div
              key={i}
              className="flex h-14 w-20 items-center justify-center rounded-xl border-3 border-[#123F46] shadow-md"
              style={{ backgroundColor: bg }}
            >
              <span className="h-5 w-2 rounded-full bg-[#FFD34E]" />
            </div>
          ))}
        </button>

        {/* Geladeira clicável (abre/fecha) */}
        <button
          type="button"
          onClick={() => {
            setFridgeOpen((v) => !v);
            onSelectKitchenZone('fridge');
            foxAudio.play('click');
            onFurnitureAction(
              'investigate',
              fridgeOpen ? 'Fechei a geladeira!' : 'Geladeira aberta! Olha quantos lanchinhos fresquinhos!',
              18,
              'click'
            );
          }}
          aria-label={fridgeOpen ? 'Geladeira aberta — fechar' : 'Geladeira fechada — abrir'}
          className="absolute left-[4%] bottom-[22%] z-[5] cursor-pointer transition-transform hover:scale-[1.03]"
        >
          <svg viewBox="0 0 96 156" className="h-28 w-18 sm:h-34 sm:w-22 drop-shadow-lg">
            <rect x="8" y="8" width="76" height="140" rx="14" fill={fridgeOpen ? '#E0F7FF' : '#55C5E8'} stroke="#123F46" strokeWidth="4" />
            {fridgeOpen ? (
              <>
                <line x1="16" y1="48" x2="76" y2="48" stroke="#123F46" strokeWidth="3" />
                <line x1="16" y1="92" x2="76" y2="92" stroke="#123F46" strokeWidth="3" />
                <circle cx="34" cy="36" r="9" fill="#FF6F61" stroke="#123F46" strokeWidth="2" />
                <rect x="52" y="24" width="14" height="22" rx="3" fill="#FFD34E" stroke="#123F46" strokeWidth="2" />
                <circle cx="36" cy="78" r="10" fill="#A8D94D" stroke="#123F46" strokeWidth="2" />
                <circle cx="58" cy="80" r="8" fill="#FF9848" stroke="#123F46" strokeWidth="2" />
                <rect x="28" y="108" width="38" height="24" rx="5" fill="#3978F6" stroke="#123F46" strokeWidth="2" />
              </>
            ) : (
              <>
                <line x1="8" y1="60" x2="84" y2="60" stroke="#123F46" strokeWidth="3.5" />
                <rect x="68" y="26" width="6" height="20" rx="3" fill="#123F46" />
                <rect x="68" y="76" width="6" height="28" rx="3" fill="#123F46" />
              </>
            )}
          </svg>
        </button>

        {/* Pia com torneira clicável (liga/desliga água) */}
        <button
          type="button"
          onClick={() => {
            setKitchenFaucetOn((v) => !v);
            onFurnitureAction(
              'observe',
              kitchenFaucetOn ? 'Fechei a torneira para economizar água!' : 'Água fresquinha na pia!',
              68,
              'water'
            );
          }}
          aria-label="Pia da cozinha — ligar ou desligar torneira"
          className="absolute right-[22%] bottom-[29%] z-[5] cursor-pointer transition-transform hover:scale-105"
        >
          <svg viewBox="0 0 88 64" className="h-14 w-20 drop-shadow">
            <path d="M54 32 V14 C54 6, 36 6, 36 16" fill="none" stroke="#DCE8E6" strokeWidth="6" strokeLinecap="round" />
            {kitchenFaucetOn && (
              <line x1="36" y1="18" x2="36" y2="48" stroke="#55C5E8" strokeWidth="5" strokeLinecap="round" className={allowAnim ? 'animate-pulse' : ''} />
            )}
            <rect x="10" y="34" width="68" height="20" rx="8" fill="#FFFFFF" stroke="#123F46" strokeWidth="3" />
          </svg>
        </button>

        {/* Bebedouro clicável */}
        <button
          type="button"
          onClick={onDrinkBowl}
          aria-label="Bebedouro com água — beber água"
          className="absolute right-[7%] bottom-[11%] z-[6] cursor-pointer transition-transform hover:scale-105"
        >
          <svg viewBox="0 0 88 52" className="h-11 w-18 sm:h-12 sm:w-20 drop-shadow-md">
            <path d="M12 18 H76 L70 44 H18 Z" fill="#3978F6" stroke="#123F46" strokeWidth="3" strokeLinejoin="round" />
            <ellipse cx="44" cy="18" rx="32" ry="8" fill="#55C5E8" stroke="#123F46" strokeWidth="3" />
            <ellipse cx="40" cy="17" rx="14" ry="3" fill="#FFFFFF" opacity="0.65" />
          </svg>
        </button>

        {/* Comedouro no piso */}
        <div className="pointer-events-none absolute left-[18%] bottom-[11%] z-[6]">
          <svg viewBox="0 0 96 56" className="h-12 w-20 sm:h-14 sm:w-24 drop-shadow-md">
            <path d="M12 22 H84 L76 48 H20 Z" fill="#FF6F61" stroke="#123F46" strokeWidth="3" strokeLinejoin="round" />
            <ellipse cx="48" cy="22" rx="36" ry="9" fill={bowlFilled ? '#FFD34E' : '#FFFFFF'} stroke="#123F46" strokeWidth="3" />
            {bowlFilled && (
              <>
                <circle cx="38" cy="21" r="4" fill="#A8D94D" />
                <circle cx="52" cy="20" r="4.5" fill="#FF9848" />
                <circle cx="46" cy="24" r="3.5" fill="#E11D48" />
              </>
            )}
          </svg>
        </div>
      </>
    );
  }

  /* =========================================================================
   * 4. BANHEIRO (bathroom)
   * ========================================================================= */
  if (room === 'bathroom') {
    return (
      <>
        <svg
          viewBox="0 0 800 420"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 z-[1] h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="saluveBathWall" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1B57C7" />
              <stop offset="65%" stopColor="#3978F6" />
              <stop offset="100%" stopColor="#55C5E8" />
            </linearGradient>
          </defs>
          <rect width="800" height="292" fill="url(#saluveBathWall)" />
          {/* Azulejos */}
          {[48, 96, 144, 192, 240].map((y) => (
            <line key={y} x1="0" y1={y} x2="800" y2={y} stroke="#FFFFFF" strokeOpacity="0.16" strokeWidth="2" />
          ))}
          {[100, 200, 300, 400, 500, 600, 700].map((x) => (
            <line key={x} x1={x} y1="0" x2={x} y2="292" stroke="#FFFFFF" strokeOpacity="0.14" strokeWidth="2" />
          ))}
          <rect x="0" y="284" width="800" height="12" fill="#FFFFFF" opacity="0.7" />
          <rect x="0" y="294" width="800" height="126" fill="#123F46" />
          {[0, 80, 160, 240, 320, 400, 480, 560, 640, 720].map((x) => (
            <rect key={x} x={x} y="296" width="40" height="124" fill="#21B8A8" opacity="0.22" />
          ))}
        </svg>

        {/* Espelho com REFLEXO REAL do mascote oficial! */}
        <button
          type="button"
          onClick={() => onFurnitureAction('observe', `Oi, ${petName}! Estou me vendo no espelho!`, 26, 'click')}
          aria-label="Espelho do banheiro com reflexo do mascote"
          className="absolute left-[14%] top-[14%] z-[4] h-20 w-18 sm:h-24 sm:w-22 overflow-hidden rounded-t-full border-4 border-[#123F46] bg-gradient-to-br from-[#E0F7FF] to-[#55C5E8] shadow-lg cursor-pointer"
        >
          <img
            src={mascotImage}
            alt=""
            className="h-full w-full object-contain opacity-65"
            style={{ transform: 'scaleX(-1)' }}
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/25 to-white/45" />
        </button>

        {/* Pia com torneira clicável */}
        <button
          type="button"
          onClick={() => {
            setBathFaucetOn((v) => !v);
            onFurnitureAction('observe', bathFaucetOn ? 'Fechei a pia!' : 'Lavei as patinhas na pia!', 24, 'water');
          }}
          aria-label="Pia do banheiro — abrir ou fechar água"
          className="absolute left-[12%] bottom-[26%] z-[5] cursor-pointer transition-transform hover:scale-105"
        >
          <svg viewBox="0 0 84 62" className="h-14 w-18 drop-shadow-md">
            <path d="M50 28 V14 C50 8, 36 8, 36 16" fill="none" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" />
            {bathFaucetOn && (
              <line x1="36" y1="18" x2="36" y2="38" stroke="#55C5E8" strokeWidth="5" strokeLinecap="round" />
            )}
            <rect x="8" y="30" width="68" height="16" rx="7" fill="#FFFFFF" stroke="#123F46" strokeWidth="3" />
            <rect x="30" y="46" width="24" height="14" rx="4" fill="#DCE8E6" stroke="#123F46" strokeWidth="2.5" />
          </svg>
        </button>

        {/* Chuveiro clicável com jato de água animado */}
        <button
          type="button"
          onClick={() => {
            setShowerOn((v) => !v);
            onFurnitureAction(
              'dance',
              showerOn ? 'Desliguei o chuveiro!' : 'Chuveirinho gostoso!',
              50,
              'water'
            );
          }}
          aria-label="Chuveiro — ligar ou desligar água"
          className="absolute right-[10%] top-[12%] z-[5] cursor-pointer"
        >
          <svg viewBox="0 0 72 96" className="h-22 w-16 drop-shadow">
            <path d="M62 28 V14 H36" fill="none" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
            <path d="M18 22 H54 L48 12 H24 Z" fill="#FFD34E" stroke="#123F46" strokeWidth="2.8" strokeLinejoin="round" />
            {showerOn && (
              <g stroke="#55C5E8" strokeWidth="3" strokeLinecap="round" className={allowAnim ? 'animate-pulse' : ''}>
                <line x1="22" y1="28" x2="18" y2="82" />
                <line x1="32" y1="28" x2="30" y2="88" />
                <line x1="42" y1="28" x2="44" y2="88" />
                <line x1="50" y1="28" x2="54" y2="82" />
              </g>
            )}
          </svg>
        </button>

        {/* Banheira com espuma clicável */}
        <button
          type="button"
          onClick={onTubPlay}
          aria-label="Banheira com espuma — brincar no banho"
          className="absolute right-[4%] bottom-[16%] z-[5] cursor-pointer transition-transform hover:scale-105"
        >
          <svg viewBox="0 0 132 76" className="h-16 w-28 sm:h-18 sm:w-32 drop-shadow-lg">
            {soapCoverage > 10 && (
              <g fill="#FFFFFF" stroke="#55C5E8" strokeWidth="2">
                <circle cx="34" cy="24" r="11" />
                <circle cx="56" cy="20" r="13" />
                <circle cx="80" cy="22" r="12" />
                <circle cx="100" cy="25" r="10" />
              </g>
            )}
            <path d="M12 28 H120 L108 62 H24 Z" fill="#FFFFFF" stroke="#123F46" strokeWidth="3.5" strokeLinejoin="round" />
            <rect x="6" y="24" width="120" height="9" rx="4.5" fill="#21B8A8" stroke="#123F46" strokeWidth="2.8" />
          </svg>
        </button>

        {/* Vaso sanitário clicável */}
        <button
          type="button"
          onClick={onUseToilet}
          aria-label="Vaso sanitário — usar banheiro"
          className="absolute left-[31%] bottom-[16%] z-[5] cursor-pointer transition-transform hover:scale-105"
        >
          <svg viewBox="0 0 64 72" className="h-16 w-14 drop-shadow-md">
            <rect x="10" y="6" width="24" height="32" rx="6" fill="#FFFFFF" stroke="#123F46" strokeWidth="3" />
            <rect x="14" y="12" width="16" height="4" rx="2" fill="#21B8A8" />
            <ellipse cx="38" cy="40" rx="18" ry="8" fill="#FFFFFF" stroke="#123F46" strokeWidth="3" />
            <path d="M24 44 L28 66 H48 L52 44 Z" fill="#E0F7FF" stroke="#123F46" strokeWidth="3" strokeLinejoin="round" />
          </svg>
        </button>

        {/* Toalha pendurada clicável (secar pós-banho) */}
        <button
          type="button"
          onClick={onDryWithTowel}
          aria-label="Toalha macia — secar o mascote"
          className="absolute left-[46%] top-[18%] z-[4] cursor-pointer transition-transform hover:scale-110"
        >
          <svg viewBox="0 0 46 66" className="h-14 w-10 drop-shadow-md">
            <line x1="4" y1="8" x2="42" y2="8" stroke="#123F46" strokeWidth="5" strokeLinecap="round" />
            <rect x="9" y="8" width="28" height="50" rx="6" fill="#FF6F61" stroke="#123F46" strokeWidth="2.8" />
            <rect x="9" y="42" width="28" height="7" fill="#FFD34E" />
          </svg>
        </button>

        {/* Tapete do banheiro */}
        <div className="pointer-events-none absolute left-1/2 bottom-[7%] z-[3] -translate-x-1/2">
          <div className="h-9 w-36 rounded-full border-3 border-[#123F46] bg-[#FFD34E] opacity-90 shadow" />
        </div>
      </>
    );
  }

  /* =========================================================================
   * 5. FLORESTA (forest)
   * ========================================================================= */
  if (room === 'forest') {
    const exploredCount = discoveredForest.length;
    return (
      <>
        <svg
          viewBox="0 0 800 420"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 z-[1] h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="saluveForestSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3978F6" />
              <stop offset="55%" stopColor="#55C5E8" />
              <stop offset="100%" stopColor="#A8D94D" />
            </linearGradient>
          </defs>
          {/* Céu */}
          <rect width="800" height="292" fill="url(#saluveForestSky)" />
          <circle cx="670" cy="70" r="34" fill="#FFD34E" />
          <ellipse cx="190" cy="66" rx="46" ry="16" fill="#FFFFFF" opacity="0.88" />
          <ellipse cx="225" cy="58" rx="30" ry="14" fill="#FFFFFF" opacity="0.92" />
          {/* Colinas em 3 planos parallax */}
          <path d="M0 220 Q160 120 340 190 T800 170 V300 H0 Z" fill="#155B52" />
          <path d="M0 245 Q220 175 440 225 T800 195 V300 H0 Z" fill="#1E7B4E" />
          {/* Árvores variadas */}
          {[
            { x: 54, y: 120, c: '#155B52', h: 168 },
            { x: 132, y: 140, c: '#2E8B57', h: 148 },
            { x: 642, y: 128, c: '#155B52', h: 160 },
            { x: 738, y: 112, c: '#3CA348', h: 176 },
          ].map((t, i) => (
            <g key={i}>
              <rect x={t.x - 9} y={t.y + 42} width="18" height={t.h - 42} rx="5" fill="#6E4B2E" stroke="#123F46" strokeWidth="2.5" />
              <circle cx={t.x} cy={t.y + 24} r="42" fill={t.c} stroke="#123F46" strokeWidth="2.5" />
              <circle cx={t.x - 18} cy={t.y + 38} r="28" fill="#A8D94D" opacity="0.85" />
              {/* Passarinho discreto */}
              {i === 0 && (
                <circle cx={t.x + 18} cy={t.y + 10} r="5" fill="#FFD34E" stroke="#123F46" strokeWidth="1.5" />
              )}
            </g>
          ))}
          {/* Gramado rico */}
          <rect x="0" y="284" width="800" height="136" fill="#2E8B57" />
          <path d="M0 294 Q200 270 420 298 T800 286 V420 H0 Z" fill="#59B546" />
          {/* Trilha */}
          <path d="M18 420 Q200 320 420 345 T780 315" stroke="#FF9848" strokeOpacity="0.45" strokeWidth="44" fill="none" strokeLinecap="round" />
        </svg>

        {/* Folhas ao vento (respeita modo calmo) */}
        {allowAnim && (
          <div className="pointer-events-none absolute inset-0 z-[3] overflow-hidden" aria-hidden="true">
            <span className="absolute left-[18%] top-12 h-3.5 w-5 rounded-full bg-[#A8D94D] animate-bounce" style={{ animationDuration: '4.1s' }} />
            <span className="absolute left-[72%] top-18 h-3 w-4 rounded-full bg-[#FFD34E] animate-bounce" style={{ animationDuration: '5.2s' }} />
            <span className="absolute left-[42%] top-10 h-2.5 w-4 rounded-full bg-[#FF6F61] animate-bounce" style={{ animationDuration: '4.8s' }} />
          </div>
        )}

        {/* Lago animado com ondulações e peixinhos */}
        <button
          type="button"
          onClick={onLakeJump}
          aria-label="Lago da floresta — pular e nadar"
          className="absolute right-[3%] bottom-[8%] z-[4] h-24 w-[48%] max-w-[270px] cursor-pointer transition-transform hover:scale-[1.03]"
        >
          <svg viewBox="0 0 240 100" className="h-full w-full drop-shadow-md">
            <ellipse cx="120" cy="54" rx="108" ry="38" fill="#1B57C7" stroke="#123F46" strokeWidth="3.5" />
            <ellipse cx="120" cy="52" rx="94" ry="30" fill="#3978F6" />
            <ellipse cx="115" cy="48" rx="68" ry="20" fill="#55C5E8" opacity="0.82" />
            {/* Peixinhos */}
            <g className={allowAnim ? 'animate-pulse' : ''}>
              <ellipse cx="88" cy="52" rx="9" ry="5" fill="#FF9848" />
              <polygon points="78,52 70,46 70,58" fill="#FF6F61" />
              <ellipse cx="152" cy="46" rx="8" ry="4.5" fill="#FFD34E" />
              <polygon points="160,46 168,41 168,51" fill="#FF9848" />
            </g>
            <path d="M62 46 Q92 38 118 46" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.7" />
            {lakeSplashing && (
              <g stroke="#FFFFFF" strokeWidth="3.2" fill="none" strokeLinecap="round">
                <ellipse cx="120" cy="52" rx="38" ry="13" opacity="0.9" />
                <path d="M100 40 L92 18 M120 36 L120 12 M140 40 L148 18" />
              </g>
            )}
          </svg>
        </button>

        {/* Ponte de madeira interativa */}
        <button
          type="button"
          onClick={onWalkBridge}
          aria-label="Ponte de madeira — atravessar ponte"
          className="absolute left-[46%] bottom-[16%] z-[5] -translate-x-1/2 cursor-pointer transition-transform hover:scale-105"
        >
          <svg viewBox="0 0 110 46" className="h-10 w-24 sm:h-12 sm:w-28 drop-shadow-md">
            <path d="M6 34 Q55 10 104 34" fill="none" stroke="#123F46" strokeWidth="9" strokeLinecap="round" />
            <path d="M6 34 Q55 10 104 34" fill="none" stroke="#FF9848" strokeWidth="5" strokeLinecap="round" />
            {[20, 38, 55, 72, 90].map((x) => (
              <line key={x} x1={x} y1="18" x2={x} y2="34" stroke="#123F46" strokeWidth="2.5" />
            ))}
          </svg>
        </button>

        {/* Objetos exploráveis direto no chão da floresta */}
        <div className="absolute left-[5%] bottom-[13%] z-[6] flex items-end gap-2">
          {(['mushroom', 'flower', 'leaf', 'stone'] as ForestItemId[]).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => onExploreForestItem(item)}
              aria-label={`Explorar ${item} da floresta (${exploredCount} descobertas)`}
              className={`cursor-pointer transition-transform hover:scale-115 active:scale-95 ${
                discoveredForest.includes(item) ? 'opacity-100' : 'opacity-90'
              }`}
            >
              <ForestItemSvg item={item} className="h-8 w-8 sm:h-10 sm:w-10 drop-shadow" />
            </button>
          ))}
        </div>
      </>
    );
  }

  /* =========================================================================
   * 6. CLOSET (closet)
   * ========================================================================= */
  if (room === 'closet') {
    return (
      <>
        <svg
          viewBox="0 0 800 420"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 z-[1] h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="saluveClosetWall" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#123F46" />
              <stop offset="60%" stopColor="#2863DA" />
              <stop offset="100%" stopColor="#9670E8" />
            </linearGradient>
          </defs>
          <rect width="800" height="292" fill="url(#saluveClosetWall)" />
          <rect x="0" y="284" width="800" height="12" fill="#FFD34E" />
          <rect x="0" y="294" width="800" height="126" fill="#10363C" />
          {[0, 120, 240, 360, 480, 600, 720].map((x) => (
            <line key={x} x1={x} y1="294" x2={x - 24} y2="420" stroke="#9670E8" strokeOpacity="0.22" strokeWidth="2" />
          ))}
        </svg>

        {/* Guarda-roupa com cabides e gavetas que abrem */}
        <div className="absolute left-[4%] bottom-[16%] z-[5] flex flex-col items-center">
          <button
            type="button"
            onClick={() => {
              onSelectClosetTab('outfit');
              onFurnitureAction('dance', 'Cabides cheios de roupas legais!', 20, 'closet');
            }}
            aria-label="Guarda-roupa com cabides — escolher roupa"
            className="cursor-pointer transition-transform hover:scale-[1.02]"
          >
            <svg viewBox="0 0 116 116" className="h-24 w-24 sm:h-28 sm:w-28 drop-shadow-lg">
              <rect x="6" y="6" width="104" height="104" rx="12" fill="#155B52" stroke="#123F46" strokeWidth="4" />
              <rect x="14" y="16" width="90" height="84" rx="8" fill="#123F46" />
              <line x1="16" y1="30" x2="100" y2="30" stroke="#FFD34E" strokeWidth="4" />
              {/* Roupas em cabides */}
              <path d="M26 36 H42 L48 72 H20 Z" fill="#FF6F61" stroke="#123F46" strokeWidth="2" />
              <path d="M52 36 H68 L74 74 H46 Z" fill="#21B8A8" stroke="#123F46" strokeWidth="2" />
              <path d="M78 36 H94 L98 68 H74 Z" fill="#FFD34E" stroke="#123F46" strokeWidth="2" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => {
              setClosetDrawerOpen((v) => !v);
              onSelectClosetTab('shoes');
              foxAudio.play('closet');
            }}
            aria-label={closetDrawerOpen ? 'Gavetas abertas — fechar' : 'Gavetas fechadas — abrir para sapatos'}
            className="mt-1 cursor-pointer"
          >
            <div
              className={`h-8 w-24 rounded-lg border-3 border-[#123F46] transition-transform ${
                closetDrawerOpen ? 'translate-y-1 bg-[#FFD34E]' : 'bg-[#FF9848]'
              } flex items-center justify-center shadow-md`}
            >
              <span className="h-2 w-7 rounded-full bg-[#123F46]" />
            </div>
          </button>
        </div>

        {/* Espelho de corpo inteiro com reflexo real do mascote */}
        <button
          type="button"
          onClick={() => onFurnitureAction('dance', 'Uau! Esse visual ficou incrível no espelho!', 76, 'closet')}
          aria-label="Espelho de corpo inteiro — admirar visual"
          className="absolute right-[6%] bottom-[16%] z-[5] h-28 w-18 sm:h-34 sm:w-22 overflow-hidden rounded-t-full border-4 border-[#FFD34E] bg-gradient-to-br from-[#E0F7FF] to-[#55C5E8] shadow-xl cursor-pointer"
        >
          <img
            src={mascotImage}
            alt=""
            className="h-full w-full object-contain opacity-75"
            style={{ transform: 'scaleX(-1)' }}
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/20 to-white/40" />
        </button>

        {/* Prateleira superior de chapéus e óculos */}
        <button
          type="button"
          onClick={() => {
            onSelectClosetTab('hat');
            foxAudio.play('closet');
          }}
          aria-label="Prateleira de chapéus e óculos"
          className="absolute left-1/2 top-[15%] z-[4] -translate-x-1/2 cursor-pointer transition-transform hover:scale-105"
        >
          <div className="flex items-end gap-4 px-3 pb-1">
            <svg viewBox="0 0 48 32" className="h-8 w-12">
              <ellipse cx="24" cy="24" rx="20" ry="6" fill="#FF9848" stroke="#123F46" strokeWidth="2.5" />
              <path d="M12 22 C12 8, 36 8, 36 22 Z" fill="#FFD34E" stroke="#123F46" strokeWidth="2.5" />
            </svg>
            <svg viewBox="0 0 56 26" className="h-7 w-14">
              <circle cx="15" cy="14" r="9" fill="#55C5E8" stroke="#123F46" strokeWidth="2.5" />
              <circle cx="41" cy="14" r="9" fill="#55C5E8" stroke="#123F46" strokeWidth="2.5" />
              <line x1="24" y1="14" x2="32" y2="14" stroke="#123F46" strokeWidth="3" />
            </svg>
          </div>
          <div className="h-2.5 w-40 rounded-full border-2 border-[#123F46] bg-[#FFD34E] shadow" />
        </button>
      </>
    );
  }

  /* =========================================================================
   * 7. SAÚDE (health) — Sala acolhedora de cuidados
   * ========================================================================= */
  if (room === 'health') {
    return (
      <svg
        viewBox="0 0 800 420"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 z-[1] h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="saluveHealthWall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#123F46" />
            <stop offset="100%" stopColor="#21B8A8" />
          </linearGradient>
        </defs>
        <rect width="800" height="292" fill="url(#saluveHealthWall)" />
        <rect x="330" y="70" width="140" height="100" rx="18" fill="#FFFFFF" opacity="0.16" stroke="#55C5E8" strokeWidth="3" />
        <rect x="388" y="90" width="24" height="60" rx="6" fill="#FFD34E" opacity="0.7" />
        <rect x="370" y="108" width="60" height="24" rx="6" fill="#FFD34E" opacity="0.7" />
        <rect x="0" y="284" width="800" height="12" fill="#A8D94D" />
        <rect x="0" y="294" width="800" height="126" fill="#10363C" />
        {[0, 120, 240, 360, 480, 600, 720].map((x) => (
          <line key={x} x1={x} y1="294" x2={x} y2="420" stroke="#55C5E8" strokeOpacity="0.14" strokeWidth="2" />
        ))}
      </svg>
    );
  }

  /* =========================================================================
   * 8. LOJA / OUTROS (shop, gameroom)
   * ========================================================================= */
  return (
    <svg
      viewBox="0 0 800 420"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 z-[1] h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="saluveDefaultWall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#123F46" />
          <stop offset="100%" stopColor="#21B8A8" />
        </linearGradient>
      </defs>
      <rect width="800" height="292" fill="url(#saluveDefaultWall)" />
      <rect x="0" y="284" width="800" height="12" fill="#FFD34E" />
      <rect x="0" y="294" width="800" height="126" fill="#10363C" />
    </svg>
  );
}
