import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Apple,
  Check,
  Circle,
  Cloud,
  Diamond,
  Droplets,
  Eye,
  Flower2,
  Gem,
  Heart,
  Hexagon,
  Leaf,
  Moon,
  Sparkles,
  Square,
  Star,
  Sun,
  Triangle,
} from 'lucide-react';
import { foxAudio } from '../../../lib/foxAudio';
import {
  cleanWordToken,
  pickEncouragement,
  shuffleArray,
  type GameEngineProps,
} from '../../../lib/activityGameEngine';

const CARD_GLYPHS = [
  { key: 'leaf', label: 'Folha', color: '#155B52', bg: '#E4F8F5', Icon: Leaf },
  { key: 'flower', label: 'Flor', color: '#FF6F61', bg: '#FFF0EB', Icon: Flower2 },
  { key: 'sun', label: 'Sol', color: '#D97706', bg: '#FFF6D6', Icon: Sun },
  { key: 'drop', label: 'Gota', color: '#2563EB', bg: '#EFF6FF', Icon: Droplets },
  { key: 'star', label: 'Estrela', color: '#B45309', bg: '#FEF3C7', Icon: Star },
  { key: 'moon', label: 'Lua', color: '#6D28D9', bg: '#F4F0FF', Icon: Moon },
  { key: 'apple', label: 'Maçã', color: '#DC2626', bg: '#FEE2E2', Icon: Apple },
  { key: 'heart', label: 'Coração', color: '#E11D48', bg: '#FFE4E6', Icon: Heart },
] as const;

function glyphForIndex(idx: number) {
  return CARD_GLYPHS[idx % CARD_GLYPHS.length];
}

/* ============================================================================
 * 1. MEMÓRIA (PARES VIRAR / COMBINAR)
 * ============================================================================ */
interface MemCard {
  uid: number;
  pairId: string;
  label: string;
  color: string;
  bg: string;
  glyphIdx: number;
}

export function MemoryPairsEngine({
  activity,
  difficulty,
  calmMode,
  species,
  hintSignal,
  callbacks,
}: GameEngineProps) {
  const rawItems = (activity.content?.items || []).filter(Boolean);
  const pairCount =
    rawItems.length >= 2 && rawItems.length <= 6
      ? rawItems.length
      : difficulty === 'desafiador'
        ? 6
        : difficulty === 'medio'
          ? 5
          : 4;

  const deck = useMemo<MemCard[]>(() => {
    const labels =
      rawItems.length >= 2
        ? rawItems.slice(0, pairCount)
        : CARD_GLYPHS.slice(0, pairCount).map((g) => g.label);
    const padded = [...labels];
    let padIdx = 0;
    while (padded.length < pairCount) {
      const candidate = CARD_GLYPHS[padIdx % CARD_GLYPHS.length].label;
      if (!padded.includes(candidate)) padded.push(candidate);
      padIdx++;
    }
    const cards: MemCard[] = [];
    padded.slice(0, pairCount).forEach((label, i) => {
      const g = glyphForIndex(i);
      cards.push(
        { uid: i * 2, pairId: `p${i}`, label, color: g.color, bg: g.bg, glyphIdx: i },
        { uid: i * 2 + 1, pairId: `p${i}`, label, color: g.color, bg: g.bg, glyphIdx: i }
      );
    });
    return shuffleArray(cards);
  }, [activity.id, rawItems.join('|'), pairCount]);

  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [locked, setLocked] = useState(false);
  const [hintPairId, setHintPairId] = useState<string | null>(null);
  const doneRef = useRef(false);

  useEffect(() => {
    setFlipped([]);
    setMatched([]);
    setLocked(false);
    setHintPairId(null);
    doneRef.current = false;
    callbacks.onProgress(0, pairCount);
  }, [deck, pairCount]);

  useEffect(() => {
    if (hintSignal <= 0) return;
    const remaining = deck.find((c) => !matched.includes(c.pairId));
    if (remaining) {
      setHintPairId(remaining.pairId);
      callbacks.onHintUsed(1, `Observe o par brilhando suavemente: "${remaining.label}".`);
      window.setTimeout(() => setHintPairId(null), calmMode ? 2400 : 1800);
    }
  }, [hintSignal]);

  const handleFlip = (uid: number) => {
    if (locked || doneRef.current) return;
    const card = deck.find((c) => c.uid === uid);
    if (!card || matched.includes(card.pairId) || flipped.includes(uid)) return;

    foxAudio.play('click');
    const next = [...flipped, uid];
    setFlipped(next);

    if (next.length === 2) {
      const [aId, bId] = next;
      const a = deck.find((c) => c.uid === aId);
      const b = deck.find((c) => c.uid === bId);
      if (a && b && a.pairId === b.pairId) {
        const nextMatched = [...matched, a.pairId];
        setMatched(nextMatched);
        setFlipped([]);
        foxAudio.play('sorter_fit');
        callbacks.onProgress(nextMatched.length, pairCount);
        if (nextMatched.length >= pairCount) {
          doneRef.current = true;
          callbacks.onCorrect(`Uhuu! Você encontrou todos os ${pairCount} pares!`);
          window.setTimeout(() => callbacks.onFinish(pairCount, pairCount), 500);
        } else {
          callbacks.onCorrect(`${pickEncouragement(species)} Par "${a.label}" encontrado!`);
        }
      } else {
        setLocked(true);
        foxAudio.play('retry');
        callbacks.onMistake('Quase! Guarde a posição dessas cartas e tente outro par.');
        window.setTimeout(() => {
          setFlipped([]);
          setLocked(false);
        }, calmMode ? 1100 : 780);
      }
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-xs sm:text-sm font-semibold text-[#123F46] text-center">
        {activity.content?.prompt || 'Toque em duas cartas para encontrar os pares iguais.'}
      </p>
      <div
        className={`grid gap-2.5 sm:gap-3 mx-auto max-w-xl ${
          pairCount >= 5 ? 'grid-cols-3 sm:grid-cols-5' : 'grid-cols-2 sm:grid-cols-4'
        }`}
      >
        {deck.map((card) => {
          const isOpen = flipped.includes(card.uid) || matched.includes(card.pairId);
          const isMatched = matched.includes(card.pairId);
          const isHint = hintPairId === card.pairId && !isMatched;
          const { Icon } = glyphForIndex(card.glyphIdx);
          return (
            <button
              key={card.uid}
              type="button"
              onClick={() => handleFlip(card.uid)}
              aria-label={isOpen ? `Carta aberta: ${card.label}` : 'Virar carta da memória'}
              aria-pressed={isOpen}
              className={`min-h-[88px] sm:min-h-[104px] rounded-2xl border-2 p-2 flex flex-col items-center justify-center gap-1.5 font-bold transition-all cursor-pointer select-none ${
                isMatched
                  ? 'border-[#21B8A8] opacity-90 shadow-inner'
                  : isHint
                    ? 'border-[#FF9848] ring-4 ring-[#FF9848]/40 bg-[#FFF6D6]'
                    : isOpen
                      ? 'border-white shadow-md scale-[1.02]'
                      : 'bg-[#123F46] border-[#1A5A63] text-white hover:bg-[#19535C] shadow-sm'
              }`}
              style={isOpen ? { backgroundColor: card.bg, color: card.color } : undefined}
            >
              {isOpen ? (
                <>
                  <Icon className="w-7 h-7 sm:w-8 sm:h-8" strokeWidth={2.2} />
                  <span className="text-[11px] sm:text-xs leading-tight text-center">
                    {card.label}
                  </span>
                </>
              ) : (
                <Sparkles className="w-6 h-6 text-[#21B8A8]" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. QUEBRA-CABEÇAS / ENCAIXE (ARRASTAR + TOQUE + TECLADO)
 * ============================================================================ */
const SHAPE_DEFS = [
  { key: 'circulo', label: 'Círculo', color: '#FF6F61', bg: '#FFF0EB', Icon: Circle },
  { key: 'triangulo', label: 'Triângulo', color: '#21B8A8', bg: '#E4F8F5', Icon: Triangle },
  { key: 'quadrado', label: 'Quadrado', color: '#3978F6', bg: '#EFF6FF', Icon: Square },
  { key: 'losango', label: 'Losango', color: '#9670E8', bg: '#F4F0FF', Icon: Diamond },
  { key: 'hexagono', label: 'Hexágono', color: '#FF9848', bg: '#FFF4E8', Icon: Hexagon },
  { key: 'estrela', label: 'Estrela', color: '#D97706', bg: '#FFF6D6', Icon: Star },
] as const;

interface PuzzlePiece {
  id: string;
  label: string;
  color: string;
  bg: string;
  shapeIdx: number;
}

export function PuzzleSlotsEngine({
  activity,
  difficulty,
  species,
  hintSignal,
  callbacks,
}: GameEngineProps) {
  const count = difficulty === 'desafiador' ? 5 : difficulty === 'medio' ? 4 : 3;

  const pieces = useMemo<PuzzlePiece[]>(() => {
    const raw = (activity.content?.items || []).filter(Boolean);
    const baseLabels =
      raw.length >= 2 ? raw.slice(0, count) : SHAPE_DEFS.slice(0, count).map((s) => s.label);
    const padded = [...baseLabels];
    let i = 0;
    while (padded.length < count) {
      const cand = SHAPE_DEFS[i % SHAPE_DEFS.length].label;
      if (!padded.includes(cand)) padded.push(cand);
      i++;
    }
    return padded.slice(0, count).map((label, idx) => {
      const normLabel = label.toLowerCase();
      const matchedShapeIdx = SHAPE_DEFS.findIndex((s) =>
        normLabel.includes(s.key.slice(0, 4))
      );
      const sIdx = matchedShapeIdx >= 0 ? matchedShapeIdx : idx % SHAPE_DEFS.length;
      const def = SHAPE_DEFS[sIdx];
      return { id: `pc_${idx}`, label, color: def.color, bg: def.bg, shapeIdx: sIdx };
    });
  }, [activity.id, activity.content?.items, count]);

  const [trayOrder, setTrayOrder] = useState<string[]>([]);
  const [placed, setPlaced] = useState<string[]>([]);
  const [selectedPieceId, setSelectedPieceId] = useState<string | null>(null);
  const [hintPieceId, setHintPieceId] = useState<string | null>(null);
  const [dragPieceId, setDragPieceId] = useState<string | null>(null);
  const doneRef = useRef(false);

  useEffect(() => {
    setTrayOrder(shuffleArray(pieces.map((p) => p.id)));
    setPlaced([]);
    setSelectedPieceId(null);
    setHintPieceId(null);
    doneRef.current = false;
    callbacks.onProgress(0, pieces.length);
  }, [pieces]);

  useEffect(() => {
    if (hintSignal <= 0) return;
    const next = pieces.find((p) => !placed.includes(p.id));
    if (next) {
      setSelectedPieceId(next.id);
      setHintPieceId(next.id);
      callbacks.onHintUsed(1, `Encaixe a peça "${next.label}" no contorno destacado.`);
      window.setTimeout(() => setHintPieceId(null), 2400);
    }
  }, [hintSignal]);

  const tryPlace = (pieceId: string, slotId: string) => {
    if (doneRef.current || placed.includes(slotId)) return;
    if (pieceId === slotId) {
      foxAudio.play('sorter_fit');
      const nextPlaced = [...placed, slotId];
      setPlaced(nextPlaced);
      setSelectedPieceId(null);
      setDragPieceId(null);
      callbacks.onProgress(nextPlaced.length, pieces.length);
      if (nextPlaced.length >= pieces.length) {
        doneRef.current = true;
        callbacks.onCorrect('Perfeito! Todas as peças se encaixaram!');
        window.setTimeout(() => callbacks.onFinish(pieces.length, pieces.length), 500);
      } else {
        callbacks.onCorrect(`${pickEncouragement(species)} Encaixe certo!`);
      }
    } else {
      foxAudio.play('retry');
      setDragPieceId(null);
      callbacks.onMistake('Esse espaço tem outro formato. Olhe a cor e a forma com calma!');
    }
  };

  return (
    <div className="space-y-5">
      <p className="text-xs sm:text-sm font-semibold text-[#123F46] text-center">
        {activity.content?.prompt || 'Arraste cada peça até seu encaixe (ou toque na peça e depois no espaço).'}
      </p>

      {/* Target Slots */}
      <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center justify-center gap-3">
        {pieces.map((slot) => {
          const isFilled = placed.includes(slot.id);
          const isHint = hintPieceId === slot.id && !isFilled;
          const { Icon } = SHAPE_DEFS[slot.shapeIdx];
          return (
            <button
              key={slot.id}
              type="button"
              onClick={() => {
                if (selectedPieceId) tryPlace(selectedPieceId, slot.id);
              }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const dragged = e.dataTransfer.getData('text/plain') || dragPieceId;
                if (dragged) tryPlace(dragged, slot.id);
              }}
              aria-label={`Espaço de encaixe: ${slot.label}${isFilled ? ' (preenchido)' : ''}`}
              className={`min-h-[96px] w-full sm:w-28 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-1.5 p-2 transition-all cursor-pointer ${
                isFilled
                  ? 'border-solid shadow-md'
                  : isHint
                    ? 'border-[#FF9848] ring-4 ring-[#FF9848]/40 bg-[#FFF6D6]'
                    : selectedPieceId
                      ? 'border-[#21B8A8] bg-[#F2FBF9] hover:bg-[#E4F8F5]'
                      : 'border-[#9BC1BA] bg-[#F7FBFA]'
              }`}
              style={isFilled ? { backgroundColor: slot.bg, borderColor: slot.color, color: slot.color } : undefined}
            >
              <Icon
                className={`w-9 h-9 ${isFilled ? '' : 'opacity-30'}`}
                style={{ color: slot.color }}
                strokeWidth={isFilled ? 2.4 : 1.8}
              />
              <span className="text-[11px] font-bold text-[#123F46] text-center leading-tight">
                {slot.label}
              </span>
              {isFilled && <Check className="w-4 h-4 text-[#155B52]" />}
            </button>
          );
        })}
      </div>

      {/* Draggable / Selectable Pieces */}
      <div className="bg-[#EEF4F2] rounded-2xl p-3 flex flex-wrap items-center justify-center gap-2.5 min-h-[82px]">
        {trayOrder
          .filter((id) => !placed.includes(id))
          .map((id) => {
            const pc = pieces.find((p) => p.id === id);
            if (!pc) return null;
            const selected = selectedPieceId === pc.id;
            const { Icon } = SHAPE_DEFS[pc.shapeIdx];
            return (
              <button
                key={pc.id}
                type="button"
                draggable
                onDragStart={(e) => {
                  setDragPieceId(pc.id);
                  setSelectedPieceId(pc.id);
                  e.dataTransfer.setData('text/plain', pc.id);
                }}
                onClick={() => {
                  foxAudio.play('click');
                  setSelectedPieceId(selected ? null : pc.id);
                }}
                aria-label={`Peça: ${pc.label}${selected ? ' (selecionada)' : ''}`}
                aria-pressed={selected}
                className={`min-h-[60px] px-4 py-2 rounded-2xl border-2 bg-white flex items-center gap-2 font-bold text-xs shadow-sm transition-all cursor-grab active:cursor-grabbing ${
                  selected ? 'ring-4 ring-[#21B8A8]/40 scale-105 border-[#21B8A8]' : 'border-white hover:scale-105'
                }`}
                style={{ color: pc.color }}
              >
                <Icon className="w-6 h-6" strokeWidth={2.4} fill={pc.bg} />
                <span className="text-[#123F46]">{pc.label}</span>
              </button>
            );
          })}
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. CAÇA-PALAVRAS (GRADE INTERATIVA REAL)
 * ============================================================================ */
interface PlacedWord {
  word: string;
  display: string;
  cells: string[]; // "r,c"
}

const FALLBACK_SEARCH_WORDS = ['SOL', 'FLOR', 'BOLA', 'CASA', 'GATO', 'AMOR', 'RIO', 'LUA'];
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVXZ';

function buildWordSearchGrid(rawWords: string[], size: number) {
  const cleaned = rawWords
    .map((w) => ({ display: w.trim(), word: cleanWordToken(w) }))
    .filter((w) => w.word.length >= 2 && w.word.length <= size);
  const targetPool =
    cleaned.length >= 2
      ? cleaned.slice(0, Math.min(4, size >= 7 ? 4 : 3))
      : FALLBACK_SEARCH_WORDS.slice(0, 3).map((w) => ({ display: w, word: w }));

  const grid: string[][] = Array.from({ length: size }, () => Array(size).fill(''));
  const placed: PlacedWord[] = [];

  for (const item of targetPool) {
    let ok = false;
    for (let attempt = 0; attempt < 40 && !ok; attempt++) {
      const horiz = attempt % 2 === 0;
      const maxR = horiz ? size : size - item.word.length + 1;
      const maxC = horiz ? size - item.word.length + 1 : size;
      if (maxR <= 0 || maxC <= 0) continue;
      const r0 = Math.floor(Math.random() * maxR);
      const c0 = Math.floor(Math.random() * maxC);
      const cells: string[] = [];
      let collides = false;
      for (let i = 0; i < item.word.length; i++) {
        const r = horiz ? r0 : r0 + i;
        const c = horiz ? c0 + i : c0;
        const existing = grid[r][c];
        if (existing && existing !== item.word[i]) {
          collides = true;
          break;
        }
        cells.push(`${r},${c}`);
      }
      if (!collides) {
        cells.forEach((key, idx) => {
          const [r, c] = key.split(',').map(Number);
          grid[r][c] = item.word[idx];
        });
        placed.push({ word: item.word, display: item.display.toUpperCase(), cells });
        ok = true;
      }
    }
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!grid[r][c]) grid[r][c] = ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
    }
  }
  return { grid, placed };
}

export function WordSearchEngine({
  activity,
  difficulty,
  species,
  hintSignal,
  callbacks,
}: GameEngineProps) {
  const size = difficulty === 'desafiador' ? 8 : difficulty === 'medio' ? 7 : 6;
  const rawTargets = useMemo(() => {
    const out: string[] = [];
    if (activity.content?.answer) out.push(activity.content.answer);
    for (const i of activity.content?.items || []) {
      if (i && !out.includes(i) && cleanWordToken(i).length >= 2) out.push(i);
    }
    return out;
  }, [activity.content]);

  const { grid, placed } = useMemo(
    () => buildWordSearchGrid(rawTargets, size),
    [activity.id, size, rawTargets.join('|')]
  );

  const [selectedCells, setSelectedCells] = useState<string[]>([]);
  const [foundWords, setFoundWords] = useState<string[]>([]);
  const [hintCell, setHintCell] = useState<string | null>(null);
  const doneRef = useRef(false);

  useEffect(() => {
    setSelectedCells([]);
    setFoundWords([]);
    setHintCell(null);
    doneRef.current = false;
    callbacks.onProgress(0, placed.length);
  }, [placed]);

  useEffect(() => {
    if (hintSignal <= 0) return;
    const target = placed.find((w) => !foundWords.includes(w.word));
    if (target) {
      setHintCell(target.cells[0]);
      callbacks.onHintUsed(1, `A palavra "${target.display}" começa na letra destacada!`);
      window.setTimeout(() => setHintCell(null), 2600);
    }
  }, [hintSignal]);

  const foundCellSet = useMemo(() => {
    const s = new Set<string>();
    for (const pw of placed) {
      if (foundWords.includes(pw.word)) pw.cells.forEach((c) => s.add(c));
    }
    return s;
  }, [placed, foundWords]);

  const handleCellTap = (r: number, c: number) => {
    if (doneRef.current) return;
    const key = `${r},${c}`;
    foxAudio.play('click');
    const next = selectedCells.includes(key)
      ? selectedCells.filter((k) => k !== key)
      : [...selectedCells, key];
    setSelectedCells(next);

    const match = placed.find(
      (pw) =>
        !foundWords.includes(pw.word) &&
        pw.cells.length === next.length &&
        pw.cells.every((cell) => next.includes(cell))
    );
    if (match) {
      const nextFound = [...foundWords, match.word];
      setFoundWords(nextFound);
      setSelectedCells([]);
      foxAudio.play('discover');
      callbacks.onProgress(nextFound.length, placed.length);
      if (nextFound.length >= placed.length) {
        doneRef.current = true;
        callbacks.onCorrect(`Incrível! Você encontrou todas as palavras!`);
        window.setTimeout(() => callbacks.onFinish(placed.length, placed.length), 500);
      } else {
        callbacks.onCorrect(`${pickEncouragement(species)} Achou "${match.display}"!`);
      }
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-center gap-2">
        {placed.map((pw) => {
          const found = foundWords.includes(pw.word);
          return (
            <span
              key={pw.word}
              className={`px-3 py-1 rounded-xl text-xs font-bold border ${
                found
                  ? 'bg-[#E4F8F5] border-[#21B8A8] text-[#155B52] line-through'
                  : 'bg-white border-[#CFE0DC] text-[#123F46]'
              }`}
            >
              {pw.display}
            </span>
          );
        })}
      </div>

      <div
        className="grid gap-1.5 mx-auto max-w-sm"
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
      >
        {grid.map((row, r) =>
          row.map((letter, c) => {
            const key = `${r},${c}`;
            const isSel = selectedCells.includes(key);
            const isFound = foundCellSet.has(key);
            const isHint = hintCell === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleCellTap(r, c)}
                aria-label={`Letra ${letter}, linha ${r + 1}, coluna ${c + 1}`}
                aria-pressed={isSel || isFound}
                className={`aspect-square rounded-xl border-2 font-display font-bold text-sm sm:text-base flex items-center justify-center transition-all cursor-pointer select-none ${
                  isFound
                    ? 'bg-[#21B8A8] border-[#155B52] text-white'
                    : isHint
                      ? 'bg-[#FFF6D6] border-[#FF9848] text-[#123F46] ring-2 ring-[#FF9848]'
                      : isSel
                        ? 'bg-[#123F46] border-[#123F46] text-white scale-105'
                        : 'bg-white border-[#CFE0DC] text-[#123F46] hover:border-[#21B8A8]'
                }`}
              >
                {letter}
              </button>
            );
          })
        )}
      </div>

      {selectedCells.length > 0 && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setSelectedCells([])}
            className="text-xs font-bold text-[#385558] hover:text-[#123F46] underline cursor-pointer"
          >
            Limpar seleção
          </button>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 4. ATENÇÃO VISUAL (LOCALIZAR ALVOS / ELEMENTO AUSENTE / DIFERENÇAS)
 * ============================================================================ */
const SCENE_ITEMS = [
  { key: 'flor', label: 'Flor', color: '#FF6F61', Icon: Flower2, x: 18, y: 66 },
  { key: 'folha', label: 'Folha', color: '#155B52', Icon: Leaf, x: 40, y: 42 },
  { key: 'sol', label: 'Sol', color: '#D97706', Icon: Sun, x: 78, y: 22 },
  { key: 'estrela', label: 'Estrela', color: '#FF9848', Icon: Star, x: 64, y: 68 },
  { key: 'nuvem', label: 'Nuvem', color: '#3978F6', Icon: Cloud, x: 26, y: 25 },
  { key: 'gema', label: 'Cristal', color: '#9670E8', Icon: Gem, x: 82, y: 58 },
] as const;

export function AttentionFindEngine({
  activity,
  difficulty,
  calmMode,
  species,
  hintSignal,
  callbacks,
}: GameEngineProps) {
  const isMissingMode = activity.skillArea.toLowerCase().includes('ausente');
  const [phase, setPhase] = useState<'memorize' | 'answer'>(isMissingMode ? 'memorize' : 'answer');
  const [foundKeys, setFoundKeys] = useState<string[]>([]);
  const [hintKey, setHintKey] = useState<string | null>(null);
  const doneRef = useRef(false);

  const visibleCount = difficulty === 'desafiador' ? 6 : difficulty === 'medio' ? 5 : 4;
  const targets = useMemo(() => {
    const sub = SCENE_ITEMS.slice(0, visibleCount);
    return sub.slice(0, Math.min(3, difficulty === 'desafiador' ? 3 : 2));
  }, [visibleCount, difficulty]);

  const missingItem = SCENE_ITEMS[0];

  useEffect(() => {
    setFoundKeys([]);
    setHintKey(null);
    doneRef.current = false;
    setPhase(isMissingMode ? 'memorize' : 'answer');
    callbacks.onProgress(0, isMissingMode ? 1 : targets.length);
    if (isMissingMode) {
      const t = window.setTimeout(() => setPhase('answer'), calmMode ? 4000 : 3000);
      return () => window.clearTimeout(t);
    }
  }, [activity.id, difficulty, isMissingMode, calmMode, targets.length]);

  useEffect(() => {
    if (hintSignal <= 0) return;
    if (isMissingMode) {
      callbacks.onHintUsed(1, `O item que sumiu tem a cor ${missingItem.label === 'Flor' ? 'coral' : 'viva'} e é da natureza.`);
      return;
    }
    const next = targets.find((t) => !foundKeys.includes(t.key));
    if (next) {
      setHintKey(next.key);
      callbacks.onHintUsed(1, `Olhe com atenção perto de "${next.label}"!`);
      window.setTimeout(() => setHintKey(null), 2200);
    }
  }, [hintSignal]);

  if (isMissingMode) {
    const shown = SCENE_ITEMS.slice(0, visibleCount);
    const displayed = phase === 'memorize' ? shown : shown.filter((i) => i.key !== missingItem.key);
    return (
      <div className="space-y-4">
        <p className="text-xs sm:text-sm font-semibold text-[#123F46] text-center">
          {phase === 'memorize'
            ? 'Observe bem todos os objetos da bandeja...'
            : 'Qual objeto desapareceu da bandeja?'}
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-[#E4F8F5] border-2 border-[#21B8A8]/40 rounded-3xl p-5 min-h-[156px]">
          {displayed.map(({ key, label, color, Icon }) => (
            <div
              key={key}
              className="bg-white rounded-2xl p-3 flex flex-col items-center justify-center gap-1.5 shadow-sm border border-[#CFE0DC]"
            >
              <Icon className="w-8 h-8" style={{ color }} />
              <span className="text-xs font-bold text-[#123F46]">{label}</span>
            </div>
          ))}
        </div>

        {phase === 'answer' && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {shown.slice(0, 4).map(({ key, label, color, Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  if (doneRef.current) return;
                  if (key === missingItem.key) {
                    doneRef.current = true;
                    foxAudio.play('celebrate');
                    callbacks.onProgress(1, 1);
                    callbacks.onCorrect(`Acertou! Faltava mesmo: ${label}!`);
                    window.setTimeout(() => callbacks.onFinish(1, 1), 500);
                  } else {
                    foxAudio.play('retry');
                    callbacks.onMistake(`"${label}" ainda está na bandeja. Tente outro!`);
                  }
                }}
                aria-label={`Escolher ${label} como item ausente`}
                className="min-h-[64px] rounded-2xl bg-white border-2 border-[#CFE0DC] hover:border-[#21B8A8] flex flex-col items-center justify-center gap-1 p-2 font-bold text-xs text-[#123F46] cursor-pointer"
              >
                <Icon className="w-6 h-6" style={{ color }} />
                <span>{label}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-bold">
        <span className="text-[#385558] inline-flex items-center gap-1">
          <Eye className="w-4 h-4 text-[#21B8A8]" /> Encontre:
        </span>
        {targets.map((t) => {
          const found = foundKeys.includes(t.key);
          return (
            <span
              key={t.key}
              className={`px-3 py-1 rounded-xl border ${
                found
                  ? 'bg-[#E4F8F5] border-[#21B8A8] text-[#155B52] line-through'
                  : 'bg-white border-[#CFE0DC] text-[#123F46]'
              }`}
            >
              {t.label}
            </span>
          );
        })}
      </div>

      {/* Layered SVG Nature Scene */}
      <div className="relative h-56 sm:h-64 rounded-3xl overflow-hidden border-2 border-[#123F46]/15 bg-gradient-to-b from-[#7CD3F7] via-[#B4EBD9] to-[#4CA978]">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
          <path d="M0 70 Q25 50 55 68 T100 62 L100 100 L0 100 Z" fill="#2F8E62" />
          <path d="M0 80 Q35 66 65 82 T100 76 L100 100 L0 100 Z" fill="#1F6F52" />
        </svg>

        {SCENE_ITEMS.slice(0, visibleCount).map((item) => {
          const isTarget = targets.some((t) => t.key === item.key);
          const isFound = foundKeys.includes(item.key);
          const isHint = hintKey === item.key && !isFound;
          const Icon = item.Icon;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                if (doneRef.current || isFound) return;
                if (isTarget) {
                  foxAudio.play('discover');
                  const nextFound = [...foundKeys, item.key];
                  setFoundKeys(nextFound);
                  callbacks.onProgress(nextFound.length, targets.length);
                  if (nextFound.length >= targets.length) {
                    doneRef.current = true;
                    callbacks.onCorrect('Você encontrou todos os elementos!');
                    window.setTimeout(() => callbacks.onFinish(targets.length, targets.length), 500);
                  } else {
                    callbacks.onCorrect(`${pickEncouragement(species)} Achou ${item.label}!`);
                  }
                } else {
                  foxAudio.play('retry');
                  callbacks.onMistake(`Isso é ${item.label}. Procure os itens pedidos acima!`);
                }
              }}
              aria-label={`Objeto na cena: ${item.label}`}
              style={{ left: `${item.x}%`, top: `${item.y}%`, color: item.color }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-2xl flex items-center justify-center border-2 transition-all cursor-pointer ${
                isFound
                  ? 'bg-[#E4F8F5] border-[#21B8A8] scale-110 shadow-lg'
                  : isHint
                    ? 'bg-[#FFF6D6] border-[#FF9848] ring-4 ring-[#FF9848]/50 scale-110'
                    : 'bg-white/95 border-white shadow-md hover:scale-110'
              }`}
            >
              <Icon className="w-6 h-6" strokeWidth={2.4} />
              {isFound && (
                <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#21B8A8] text-white flex items-center justify-center">
                  <Check className="w-3 h-3" />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
