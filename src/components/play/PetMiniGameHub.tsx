import { useEffect, useMemo, useState } from 'react';
import {
  Brain,
  Check,
  Circle,
  Eye,
  Grid2x2,
  Hash,
  Lightbulb,
  Palette,
  Play,
  Puzzle,
  RotateCcw,
  Shapes,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { FoxMiniGames, type MiniGameId } from './FoxMiniGames';
import { KitchenFoodSvg, ForestItemSvg, ToyBallSvg, BlockSvg } from './PetArtAssets';
import { foxAudio } from '../../lib/foxAudio';
import type {
  DifficultyLevel,
  ExpandedMiniGameId,
  MiniGameStatEntry,
} from '../../lib/petWorldEngine';
import type { PetSpecies } from '../../types/saluve';

export interface MiniGameResultPayload {
  gameId: ExpandedMiniGameId;
  accuracy: number; // 0..100
  bonusFun: number;
  coinsEarned: number;
  xpEarned: number;
}

interface HubProps {
  petName: string;
  species: PetSpecies;
  difficulty: DifficultyLevel;
  difficultyMode: 'auto' | DifficultyLevel;
  onChangeDifficultyMode: (mode: 'auto' | DifficultyLevel) => void;
  shortInstructions: boolean;
  calmMode: boolean;
  stats: Record<string, MiniGameStatEntry>;
  onReact: (text: string) => void;
  onCompleteGame: (result: MiniGameResultPayload) => void;
}

const GAME_CATALOG: {
  id: ExpandedMiniGameId;
  label: string;
  short: string;
  icon: typeof Star;
  color: string;
}[] = [
  { id: 'stars', label: 'Pegue as Estrelas', short: 'Coordenação', icon: Star, color: '#FF9848' },
  { id: 'memory_seq', label: 'Sequência das Cores', short: 'Sequências', icon: Sparkles, color: '#3978F6' },
  { id: 'languages', label: 'Palavras e Idiomas', short: 'Vocabulário', icon: Brain, color: '#21B8A8' },
  { id: 'memory_pairs', label: 'Pares da Ilha', short: 'Memória', icon: Grid2x2, color: '#9670E8' },
  { id: 'association', label: 'Figura e Palavra', short: 'Associação', icon: Puzzle, color: '#FF6F61' },
  { id: 'colors', label: 'Qual é a Cor?', short: 'Cores', icon: Palette, color: '#155B52' },
  { id: 'shapes', label: 'Formas Mágicas', short: 'Formas', icon: Shapes, color: '#3978F6' },
  { id: 'odd_one_out', label: 'Ache o Diferente', short: 'Atenção', icon: Eye, color: '#E07A22' },
  { id: 'logic', label: 'Complete o Padrão', short: 'Lógica', icon: Lightbulb, color: '#7E54DB' },
  { id: 'counting', label: 'Conte com Carinho', short: 'Contagem', icon: Hash, color: '#21B8A8' },
  { id: 'problem_solving', label: 'Desafios da Ilha', short: 'Problemas', icon: Circle, color: '#5E991D' },
];

const DIFF_LABELS: Record<DifficultyLevel, string> = {
  facil: 'Fácil',
  medio: 'Médio',
  desafiador: 'Desafiador',
};

function calcReward(accuracy: number, difficulty: DifficultyLevel) {
  const baseCoins = 8; // participação sempre ganha!
  const perfCoins = Math.round((accuracy / 100) * (difficulty === 'desafiador' ? 14 : difficulty === 'medio' ? 10 : 7));
  const baseXp = 10;
  const perfXp = Math.round((accuracy / 100) * 10);
  return { coinsEarned: baseCoins + perfCoins, xpEarned: baseXp + perfXp };
}

function FinishBanner({
  title,
  accuracy,
  onAgain,
}: {
  title: string;
  accuracy: number;
  onAgain: () => void;
}) {
  return (
    <div className="rounded-2xl bg-[#E4F8F5] border-2 border-[#21B8A8] p-4 text-center space-y-2.5">
      <div className="mx-auto w-11 h-11 rounded-2xl bg-[#21B8A8] text-white flex items-center justify-center">
        <Check className="w-6 h-6" />
      </div>
      <p className="font-display font-bold text-base text-[#123F46]">{title}</p>
      <p className="text-xs font-semibold text-[#155B52]">Desempenho: {accuracy}% · Todo esforço ganha moedas!</p>
      <button
        type="button"
        onClick={onAgain}
        className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-[#123F46] px-4 text-xs font-bold text-[#FFD34E] cursor-pointer"
      >
        <RotateCcw className="w-4 h-4" />
        Jogar de novo
      </button>
    </div>
  );
}

/* ---------- 1. MEMÓRIA (PARES) ---------- */
function MemoryPairsGame({
  difficulty,
  onFinish,
}: {
  difficulty: DifficultyLevel;
  onFinish: (accuracy: number) => void;
}) {
  const pairCount = difficulty === 'desafiador' ? 6 : difficulty === 'medio' ? 4 : 3;
  const symbols = ['apple', 'banana', 'carrot', 'strawberry', 'melon', 'seed'] as const;
  const buildDeck = () => {
    const picked = symbols.slice(0, pairCount);
    const arr = [...picked, ...picked].map((key, idx) => ({ id: `${key}_${idx}`, key }));
    return arr.sort(() => Math.random() - 0.5);
  };
  const [cards, setCards] = useState(buildDeck);
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [done, setDone] = useState(false);

  const flip = (idx: number) => {
    if (done || open.length === 2 || open.includes(idx) || matched.includes(cards[idx].key)) return;
    foxAudio.play('click');
    const nextOpen = [...open, idx];
    setOpen(nextOpen);
    if (nextOpen.length === 2) {
      setMoves((m) => m + 1);
      const [a, b] = nextOpen;
      if (cards[a].key === cards[b].key) {
        foxAudio.play('star_pop');
        const nextMatched = [...matched, cards[a].key];
        setMatched(nextMatched);
        setOpen([]);
        if (nextMatched.length === pairCount) {
          setDone(true);
          const acc = Math.max(55, Math.min(100, Math.round((pairCount / Math.max(pairCount, moves + 1)) * 100)));
          onFinish(acc);
        }
      } else {
        window.setTimeout(() => setOpen([]), 650);
      }
    }
  };

  if (done) {
    const acc = Math.max(55, Math.min(100, Math.round((pairCount / Math.max(pairCount, moves)) * 100)));
    return (
      <FinishBanner
        title="Todos os pares encontrados!"
        accuracy={acc}
        onAgain={() => {
          setCards(buildDeck());
          setOpen([]);
          setMatched([]);
          setMoves(0);
          setDone(false);
        }}
      />
    );
  }

  return (
    <div className="space-y-2.5">
      <p className="text-xs font-semibold text-[#155B52]">Encontre os pares iguais! ({matched.length}/{pairCount})</p>
      <div className={`grid gap-2 ${pairCount >= 6 ? 'grid-cols-4' : 'grid-cols-3'}`}>
        {cards.map((c, idx) => {
          const visible = open.includes(idx) || matched.includes(c.key);
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => flip(idx)}
              className={`min-h-[64px] rounded-2xl border-2 flex items-center justify-center transition-all cursor-pointer ${
                visible ? 'border-[#21B8A8] bg-white' : 'border-[#123F46]/20 bg-[#123F46] text-[#FFD34E]'
              }`}
            >
              {visible ? <KitchenFoodSvg item={c.key} className="w-10 h-10" /> : <Star className="w-6 h-6" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- 2. ASSOCIAÇÃO (FIGURA ↔ PALAVRA) ---------- */
function AssociationGame({
  difficulty,
  onFinish,
}: {
  difficulty: DifficultyLevel;
  onFinish: (accuracy: number) => void;
}) {
  const bank = [
    { key: 'apple' as const, word: 'Maçã', kind: 'food' as const },
    { key: 'banana' as const, word: 'Banana', kind: 'food' as const },
    { key: 'carrot' as const, word: 'Cenoura', kind: 'food' as const },
    { key: 'leaf' as const, word: 'Folha', kind: 'forest' as const },
    { key: 'flower' as const, word: 'Flor', kind: 'forest' as const },
    { key: 'mushroom' as const, word: 'Cogumelo', kind: 'forest' as const },
  ];
  const rounds = difficulty === 'desafiador' ? 5 : difficulty === 'medio' ? 4 : 3;
  const [idx, setIdx] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [done, setDone] = useState(false);

  const current = bank[idx % bank.length];
  const options = useMemo(() => {
    const others = bank.filter((b) => b.word !== current.word).slice(0, 2);
    return [current.word, ...others.map((o) => o.word)].sort(() => Math.random() - 0.5);
  }, [idx]);

  const answer = (choice: string) => {
    const hit = choice === current.word;
    const nextCorrect = hit ? correct + 1 : correct;
    foxAudio.play(hit ? 'star_pop' : 'retry');
    setCorrect(nextCorrect);
    setFeedback(hit ? 'Isso mesmo! Que associação legal!' : `Essa figura é: ${current.word}. Vamos para a próxima!`);
    window.setTimeout(() => {
      if (idx + 1 >= rounds) {
        setDone(true);
        onFinish(Math.round((nextCorrect / rounds) * 100));
      } else {
        setIdx(idx + 1);
        setFeedback('');
      }
    }, 600);
  };

  if (done) {
    return (
      <FinishBanner
        title="Associação concluída!"
        accuracy={Math.round((correct / rounds) * 100)}
        onAgain={() => {
          setIdx(0);
          setCorrect(0);
          setDone(false);
          setFeedback('');
        }}
      />
    );
  }

  return (
    <div className="space-y-3 text-center">
      <p className="text-xs font-semibold text-[#155B52]">Toque na palavra que combina com a figura ({idx + 1}/{rounds})</p>
      <div className="mx-auto w-20 h-20 rounded-2xl bg-[#F3F6F4] border-2 border-[#CFE0DC] flex items-center justify-center">
        {current.kind === 'food' ? (
          <KitchenFoodSvg item={current.key} className="w-14 h-14" />
        ) : (
          <ForestItemSvg item={current.key} className="w-14 h-14" />
        )}
      </div>
      <div className="grid grid-cols-3 gap-2">
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => answer(opt)}
            className="min-h-[48px] rounded-xl border-2 border-[#CFE0DC] bg-white hover:border-[#21B8A8] text-xs font-bold text-[#123F46] cursor-pointer"
          >
            {opt}
          </button>
        ))}
      </div>
      {feedback && <p className="text-xs font-bold text-[#155B52]">{feedback}</p>}
    </div>
  );
}

/* ---------- 3. CORES ---------- */
function ColorsGame({
  difficulty,
  onFinish,
}: {
  difficulty: DifficultyLevel;
  onFinish: (accuracy: number) => void;
}) {
  const palette = [
    { name: 'Vermelho coral', hex: '#FF6F61' },
    { name: 'Azul vivo', hex: '#3978F6' },
    { name: 'Amarelo sol', hex: '#FFD34E' },
    { name: 'Verde limão', hex: '#A8D94D' },
    { name: 'Violeta', hex: '#9670E8' },
    { name: 'Turquesa', hex: '#21B8A8' },
  ];
  const rounds = difficulty === 'desafiador' ? 5 : difficulty === 'medio' ? 4 : 3;
  const [idx, setIdx] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [done, setDone] = useState(false);

  const target = palette[idx % palette.length];
  const choices = useMemo(() => {
    const others = palette.filter((p) => p.name !== target.name).sort(() => Math.random() - 0.5).slice(0, 3);
    return [target, ...others].sort(() => Math.random() - 0.5);
  }, [idx]);

  const pick = (name: string) => {
    const hit = name === target.name;
    const nextCorrect = hit ? correct + 1 : correct;
    foxAudio.play(hit ? 'star_pop' : 'retry');
    setCorrect(nextCorrect);
    if (idx + 1 >= rounds) {
      setDone(true);
      onFinish(Math.round((nextCorrect / rounds) * 100));
    } else {
      setIdx(idx + 1);
    }
  };

  if (done) {
    return (
      <FinishBanner
        title="Arco-íris completo!"
        accuracy={Math.round((correct / rounds) * 100)}
        onAgain={() => {
          setIdx(0);
          setCorrect(0);
          setDone(false);
        }}
      />
    );
  }

  return (
    <div className="space-y-3 text-center">
      <p className="text-sm font-extrabold text-[#123F46]">
        Toque na cor: <span className="underline">{target.name}</span> ({idx + 1}/{rounds})
      </p>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {choices.map((c) => (
          <button
            key={c.name}
            type="button"
            onClick={() => pick(c.name)}
            aria-label={c.name}
            className="min-h-[64px] rounded-2xl border-2 border-[#123F46]/25 shadow-xs transition-transform hover:scale-105 cursor-pointer"
            style={{ backgroundColor: c.hex }}
          />
        ))}
      </div>
    </div>
  );
}

/* ---------- 4. FORMAS ---------- */
function ShapesGame({
  difficulty,
  onFinish,
}: {
  difficulty: DifficultyLevel;
  onFinish: (accuracy: number) => void;
}) {
  const shapes = [
    { id: 'circle', label: 'Círculo' },
    { id: 'square', label: 'Quadrado' },
    { id: 'triangle', label: 'Triângulo' },
    { id: 'diamond', label: 'Losango' },
  ] as const;
  const rounds = difficulty === 'desafiador' ? 5 : difficulty === 'medio' ? 4 : 3;
  const [idx, setIdx] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [done, setDone] = useState(false);
  const target = shapes[idx % shapes.length];

  const renderSvg = (id: string) => (
    <svg viewBox="0 0 64 64" className="w-12 h-12" aria-hidden="true">
      {id === 'circle' && <circle cx="32" cy="32" r="22" fill="#3978F6" stroke="#123F46" strokeWidth="3" />}
      {id === 'square' && <rect x="12" y="12" width="40" height="40" rx="6" fill="#FF9848" stroke="#123F46" strokeWidth="3" />}
      {id === 'triangle' && <polygon points="32,10 54,52 10,52" fill="#A8D94D" stroke="#123F46" strokeWidth="3" strokeLinejoin="round" />}
      {id === 'diamond' && <polygon points="32,8 54,32 32,56 10,32" fill="#9670E8" stroke="#123F46" strokeWidth="3" strokeLinejoin="round" />}
    </svg>
  );

  const pick = (id: string) => {
    const hit = id === target.id;
    const nextCorrect = hit ? correct + 1 : correct;
    foxAudio.play(hit ? 'star_pop' : 'retry');
    setCorrect(nextCorrect);
    if (idx + 1 >= rounds) {
      setDone(true);
      onFinish(Math.round((nextCorrect / rounds) * 100));
    } else {
      setIdx(idx + 1);
    }
  };

  if (done) {
    return (
      <FinishBanner
        title="Formas descobertas!"
        accuracy={Math.round((correct / rounds) * 100)}
        onAgain={() => {
          setIdx(0);
          setCorrect(0);
          setDone(false);
        }}
      />
    );
  }

  return (
    <div className="space-y-3 text-center">
      <p className="text-sm font-extrabold text-[#123F46]">
        Encontre o <span className="underline">{target.label}</span> ({idx + 1}/{rounds})
      </p>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {shapes.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => pick(s.id)}
            aria-label={s.label}
            className="min-h-[72px] rounded-2xl border-2 border-[#CFE0DC] bg-white hover:border-[#21B8A8] flex items-center justify-center cursor-pointer"
          >
            {renderSvg(s.id)}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------- 5. ATENÇÃO (ACHE O DIFERENTE) ---------- */
function OddOneOutGame({
  difficulty,
  onFinish,
}: {
  difficulty: DifficultyLevel;
  onFinish: (accuracy: number) => void;
}) {
  const rounds = difficulty === 'desafiador' ? 5 : difficulty === 'medio' ? 4 : 3;
  const count = difficulty === 'desafiador' ? 6 : 4;
  const [idx, setIdx] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [done, setDone] = useState(false);

  const oddIdx = useMemo(() => Math.floor(Math.random() * count), [idx, count]);

  const pick = (i: number) => {
    const hit = i === oddIdx;
    const nextCorrect = hit ? correct + 1 : correct;
    foxAudio.play(hit ? 'star_pop' : 'retry');
    setCorrect(nextCorrect);
    if (idx + 1 >= rounds) {
      setDone(true);
      onFinish(Math.round((nextCorrect / rounds) * 100));
    } else {
      setIdx(idx + 1);
    }
  };

  if (done) {
    return (
      <FinishBanner
        title="Olhos de explorador!"
        accuracy={Math.round((correct / rounds) * 100)}
        onAgain={() => {
          setIdx(0);
          setCorrect(0);
          setDone(false);
        }}
      />
    );
  }

  return (
    <div className="space-y-3 text-center">
      <p className="text-xs font-semibold text-[#155B52]">Toque no item diferente ({idx + 1}/{rounds})</p>
      <div className={`grid gap-2.5 ${count >= 6 ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {Array.from({ length: count }).map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => pick(i)}
            className="min-h-[68px] rounded-2xl border-2 border-[#CFE0DC] bg-white hover:border-[#21B8A8] flex items-center justify-center cursor-pointer"
          >
            {i === oddIdx ? (
              <ForestItemSvg item={idx % 2 === 0 ? 'flower' : 'mushroom'} className="w-12 h-12" />
            ) : (
              <ForestItemSvg item={idx % 2 === 0 ? 'leaf' : 'stone'} className="w-12 h-12" />
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------- 6. LÓGICA SIMPLES (PADRÃO) ---------- */
function LogicPatternGame({
  difficulty,
  onFinish,
}: {
  difficulty: DifficultyLevel;
  onFinish: (accuracy: number) => void;
}) {
  const puzzles = [
    { seq: ['A', 'B', 'A', '?'], ans: 'B', opts: ['A', 'B', 'C'] },
    { seq: ['A', 'A', 'B', '?'], ans: 'B', opts: ['A', 'B', 'D'] },
    { seq: ['B', 'C', 'B', '?'], ans: 'C', opts: ['A', 'B', 'C'] },
    { seq: ['A', 'B', 'C', '?'], ans: 'A', opts: ['A', 'B', 'D'] },
  ];
  const colorMap: Record<string, string> = { A: '#3978F6', B: '#FF6F61', C: '#A8D94D', D: '#9670E8' };
  const rounds = difficulty === 'desafiador' ? 4 : 3;
  const [idx, setIdx] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [done, setDone] = useState(false);

  const p = puzzles[idx % puzzles.length];
  const pick = (opt: string) => {
    const hit = opt === p.ans;
    const nextCorrect = hit ? correct + 1 : correct;
    foxAudio.play(hit ? 'star_pop' : 'retry');
    setCorrect(nextCorrect);
    if (idx + 1 >= rounds) {
      setDone(true);
      onFinish(Math.round((nextCorrect / rounds) * 100));
    } else {
      setIdx(idx + 1);
    }
  };

  if (done) {
    return (
      <FinishBanner
        title="Padrão resolvido!"
        accuracy={Math.round((correct / rounds) * 100)}
        onAgain={() => {
          setIdx(0);
          setCorrect(0);
          setDone(false);
        }}
      />
    );
  }

  return (
    <div className="space-y-3 text-center">
      <p className="text-xs font-semibold text-[#155B52]">Qual bloco completa a sequência? ({idx + 1}/{rounds})</p>
      <div className="flex items-center justify-center gap-2">
        {p.seq.map((sym, i) => (
          <div key={i} className="w-12 h-12 flex items-center justify-center">
            {sym === '?' ? (
              <span className="w-11 h-11 rounded-xl border-2 border-dashed border-[#123F46] flex items-center justify-center font-bold text-[#123F46]">?</span>
            ) : (
              <BlockSvg color={colorMap[sym]} label={sym} className="w-11 h-11" />
            )}
          </div>
        ))}
      </div>
      <div className="flex items-center justify-center gap-2.5">
        {p.opts.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => pick(opt)}
            className="min-h-[54px] min-w-[54px] rounded-2xl border-2 border-[#CFE0DC] bg-white hover:border-[#21B8A8] p-1 flex items-center justify-center cursor-pointer"
          >
            <BlockSvg color={colorMap[opt]} label={opt} className="w-11 h-11" />
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------- 7. CONTAGEM ---------- */
function CountingGame({
  difficulty,
  onFinish,
}: {
  difficulty: DifficultyLevel;
  onFinish: (accuracy: number) => void;
}) {
  const maxN = difficulty === 'desafiador' ? 8 : difficulty === 'medio' ? 6 : 4;
  const rounds = 3;
  const [idx, setIdx] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [done, setDone] = useState(false);

  const count = useMemo(() => 2 + Math.floor(Math.random() * (maxN - 1)), [idx, maxN]);
  const opts = useMemo(() => {
    const s = new Set<number>([count]);
    while (s.size < 3) s.add(Math.max(1, count + (Math.random() < 0.5 ? -1 : 1) * (1 + Math.floor(Math.random() * 2))));
    return Array.from(s).sort((a, b) => a - b);
  }, [count]);

  const pick = (n: number) => {
    const hit = n === count;
    const nextCorrect = hit ? correct + 1 : correct;
    foxAudio.play(hit ? 'star_pop' : 'retry');
    setCorrect(nextCorrect);
    if (idx + 1 >= rounds) {
      setDone(true);
      onFinish(Math.round((nextCorrect / rounds) * 100));
    } else {
      setIdx(idx + 1);
    }
  };

  if (done) {
    return (
      <FinishBanner
        title="Contagem brilhante!"
        accuracy={Math.round((correct / rounds) * 100)}
        onAgain={() => {
          setIdx(0);
          setCorrect(0);
          setDone(false);
        }}
      />
    );
  }

  return (
    <div className="space-y-3 text-center">
      <p className="text-xs font-semibold text-[#155B52]">Quantas bolas aparecem aqui? ({idx + 1}/{rounds})</p>
      <div className="flex flex-wrap items-center justify-center gap-2 rounded-2xl bg-[#F3F6F4] p-3 min-h-[76px]">
        {Array.from({ length: count }).map((_, i) => (
          <ToyBallSvg key={i} variant={i % 2 === 0 ? 'classic' : 'mini'} className="w-10 h-10" />
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2">
        {opts.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => pick(n)}
            className="min-h-[48px] rounded-xl border-2 border-[#CFE0DC] bg-white hover:border-[#21B8A8] font-display text-lg font-bold text-[#123F46] cursor-pointer"
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------- 8. RESOLUÇÃO DE PROBLEMAS SIMPLES ---------- */
function ProblemSolvingGame({
  onFinish,
}: {
  onFinish: (accuracy: number) => void;
}) {
  const qs = [
    { q: 'O mascote está com fome! Onde vamos?', opts: ['Cozinha', 'Quarto', 'Closet'], ans: 'Cozinha' },
    { q: 'A bola caiu na lama e ele ficou sujo. Onde ir?', opts: ['Sala', 'Banheiro', 'Loja'], ans: 'Banheiro' },
    { q: 'Ele bocejou e está com muito sono. Melhor lugar?', opts: ['Quarto', 'Floresta', 'Cozinha'], ans: 'Quarto' },
  ];
  const [idx, setIdx] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [done, setDone] = useState(false);

  const cur = qs[idx];
  const pick = (opt: string) => {
    const hit = opt === cur.ans;
    const nextCorrect = hit ? correct + 1 : correct;
    foxAudio.play(hit ? 'star_pop' : 'retry');
    setCorrect(nextCorrect);
    if (idx + 1 >= qs.length) {
      setDone(true);
      onFinish(Math.round((nextCorrect / qs.length) * 100));
    } else {
      setIdx(idx + 1);
    }
  };

  if (done) {
    return (
      <FinishBanner
        title="Excelentes escolhas!"
        accuracy={Math.round((correct / qs.length) * 100)}
        onAgain={() => {
          setIdx(0);
          setCorrect(0);
          setDone(false);
        }}
      />
    );
  }

  return (
    <div className="space-y-3 text-center">
      <p className="text-sm font-bold text-[#123F46]">{cur.q}</p>
      <div className="grid grid-cols-3 gap-2">
        {cur.opts.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => pick(opt)}
            className="min-h-[48px] rounded-xl border-2 border-[#CFE0DC] bg-white hover:border-[#21B8A8] text-xs font-bold text-[#123F46] cursor-pointer"
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

export function PetMiniGameHub({
  petName,
  species,
  difficulty,
  difficultyMode,
  onChangeDifficultyMode,
  shortInstructions,
  calmMode,
  stats,
  onReact,
  onCompleteGame,
}: HubProps) {
  const [activeId, setActiveId] = useState<ExpandedMiniGameId | null>(null);

  useEffect(() => {
    // Keep selection clean when switching species
    setActiveId(null);
  }, [species]);

  const finishWith = (gameId: ExpandedMiniGameId, accuracy: number, bonusFun = 12) => {
    const reward = calcReward(accuracy, difficulty);
    onCompleteGame({
      gameId,
      accuracy,
      bonusFun,
      coinsEarned: reward.coinsEarned,
      xpEarned: reward.xpEarned,
    });
  };

  if (activeId === 'stars' || activeId === 'memory_seq' || activeId === 'languages') {
    return (
      <FoxMiniGames
        game={activeId as MiniGameId}
        petName={petName}
        species={species}
        calmMode={calmMode}
        onFoxReact={(_act, text) => onReact(text)}
        onComplete={(g, fun) => finishWith(g, 90, fun)}
        onClose={() => setActiveId(null)}
      />
    );
  }

  if (activeId) {
    const meta = GAME_CATALOG.find((g) => g.id === activeId)!;
    return (
      <div className="rounded-2xl bg-white border-2 border-[#123F46]/15 p-3.5 space-y-3 shadow-md">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E3ECE9]">
          <div className="flex items-center gap-2">
            <span className="h-8 w-8 rounded-xl text-white flex items-center justify-center" style={{ backgroundColor: meta.color }}>
              <meta.icon className="w-4 h-4" />
            </span>
            <div>
              <h3 className="font-display font-bold text-sm text-[#123F46]">{meta.label}</h3>
              <p className="text-[10px] font-bold text-[#155B52]">Nível: {DIFF_LABELS[difficulty]}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveId(null)}
            aria-label="Voltar aos jogos"
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl bg-[#F3F6F4] text-[#123F46] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {activeId === 'memory_pairs' && <MemoryPairsGame difficulty={difficulty} onFinish={(acc) => finishWith('memory_pairs', acc)} />}
        {activeId === 'association' && <AssociationGame difficulty={difficulty} onFinish={(acc) => finishWith('association', acc)} />}
        {activeId === 'colors' && <ColorsGame difficulty={difficulty} onFinish={(acc) => finishWith('colors', acc)} />}
        {activeId === 'shapes' && <ShapesGame difficulty={difficulty} onFinish={(acc) => finishWith('shapes', acc)} />}
        {activeId === 'odd_one_out' && <OddOneOutGame difficulty={difficulty} onFinish={(acc) => finishWith('odd_one_out', acc)} />}
        {activeId === 'logic' && <LogicPatternGame difficulty={difficulty} onFinish={(acc) => finishWith('logic', acc)} />}
        {activeId === 'counting' && <CountingGame difficulty={difficulty} onFinish={(acc) => finishWith('counting', acc)} />}
        {activeId === 'problem_solving' && <ProblemSolvingGame onFinish={(acc) => finishWith('problem_solving', acc)} />}
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-white/95 border-2 border-[#123F46]/15 p-3.5 space-y-3 shadow-md">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display font-bold text-base text-[#123F46]">
            Sala de Jogos ({GAME_CATALOG.length} atividades)
          </h3>
          {!shortInstructions && (
            <p className="text-[11px] text-[#385558]">
              Dificuldade atual: <strong>{DIFF_LABELS[difficulty]}</strong> ({difficultyMode === 'auto' ? 'adaptativa' : 'manual'})
            </p>
          )}
        </div>
        <div className="flex items-center gap-1 overflow-x-auto saluve-scroll-x">
          {(['auto', 'facil', 'medio', 'desafiador'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => onChangeDifficultyMode(m)}
              className={`min-h-[34px] rounded-lg px-2.5 text-[10px] font-bold whitespace-nowrap cursor-pointer ${
                difficultyMode === m
                  ? 'bg-[#123F46] text-[#FFD34E]'
                  : 'bg-[#F3F6F4] text-[#385558] border border-[#CFE0DC]'
              }`}
            >
              {m === 'auto' ? 'Auto' : DIFF_LABELS[m]}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 max-h-[260px] overflow-y-auto pr-0.5">
        {GAME_CATALOG.map((g) => {
          const Icon = g.icon;
          const st = stats[g.id];
          return (
            <button
              key={g.id}
              type="button"
              onClick={() => {
                foxAudio.play('click');
                setActiveId(g.id);
              }}
              className="min-h-[82px] rounded-2xl border-2 border-[#CFE0DC] bg-[#F7FAF9] hover:border-[#123F46] p-2.5 text-left flex flex-col justify-between gap-1.5 cursor-pointer"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="h-7 w-7 rounded-lg text-white flex items-center justify-center shrink-0" style={{ backgroundColor: g.color }}>
                  <Icon className="w-4 h-4" />
                </span>
                <Play className="w-3.5 h-3.5 text-[#123F46]/45" />
              </div>
              <div>
                <p className="font-display font-bold text-[11px] leading-tight text-[#123F46]">{g.label}</p>
                <p className="text-[9px] font-semibold text-[#155B52]">
                  {g.short} {st?.wins ? `· ${st.wins}x` : ''}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
