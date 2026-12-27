import { useEffect, useRef, useState } from 'react';
import {
  Carrot,
  Check,
  Droplets,
  Flower2,
  Globe,
  Leaf,
  Play,
  RotateCcw,
  Sparkles,
  Star,
  Sun,
  X,
} from 'lucide-react';
import { foxAudio } from '../../lib/foxAudio';
import type { MiniGameWordCard } from '../../lib/petWorldTypes';
import type { PetSpecies } from '../../types/saluve';
import type { ArticulatedAction } from '../mascots/rigManifests';

export type MiniGameId = 'stars' | 'memory_seq' | 'languages';

interface FoxMiniGamesProps {
  game: MiniGameId;
  petName: string;
  species?: PetSpecies;
  calmMode?: boolean;
  wordCards?: MiniGameWordCard[];
  onFoxReact: (action: ArticulatedAction, speech: string, durationMs?: number) => void;
  onComplete: (game: MiniGameId, bonusFun: number) => void;
  onClose: () => void;
}

/* -----------------------------------------------------------
   1. PEGUE AS ESTRELAS (coordenação, atenção e diversão leve)
   ----------------------------------------------------------- */
interface StarBubble {
  id: number;
  x: number;
  y: number;
  isLeaf: boolean;
}

function CatchStarsGame({
  petName,
  species = 'fox',
  onFoxReact,
  onComplete,
}: Omit<FoxMiniGamesProps, 'game' | 'onClose'>) {
  const isRabbit = species === 'rabbit';
  const isTurtle = species === 'turtle';
  const isBird = species === 'bird';
  const isCapybara = species === 'capybara';
  const isHedgehog = species === 'hedgehog';
  const TARGET = 6;
  const nextId = useRef(1);
  const [stars, setStars] = useState<StarBubble[]>([]);
  const [caught, setCaught] = useState(0);
  const [finished, setFinished] = useState(false);

  const spawnStar = () => {
    const id = nextId.current++;
    return {
      id,
      x: 12 + Math.random() * 76,
      y: 16 + Math.random() * 64,
      isLeaf: Math.random() < (isRabbit ? 0.52 : 0.35),
    };
  };

  useEffect(() => {
    setStars([spawnStar(), spawnStar(), spawnStar()]);
  }, []);

  const reactAction: ArticulatedAction = isRabbit
    ? 'binky'
    : isBird
      ? 'jump'
      : isTurtle || isCapybara
        ? 'tail_wag'
        : isHedgehog
          ? 'curious'
          : 'celebrate';

  const handlePop = (id: number) => {
    if (finished) return;
    foxAudio.play('star_pop');
    const nextCaught = caught + 1;
    setCaught(nextCaught);
    if (nextCaught >= TARGET) {
      setFinished(true);
      setStars([]);
      foxAudio.play('celebrate');
      onFoxReact(
        reactAction,
        isRabbit
          ? `Uhuu! Colhemos todas as ${TARGET} cenouras e estrelas do jardim!`
          : `Uhuu! Pegamos todas as ${TARGET} estrelas juntos!`,
        2600
      );
      onComplete('stars', 14);
      return;
    }
    onFoxReact(
      nextCaught % 2 === 0 ? 'jump' : isRabbit ? 'ear_twitch' : 'tail_wag',
      `Boa! Falta só ${TARGET - nextCaught}!`,
      1200
    );
    setStars((prev) => [...prev.filter((s) => s.id !== id), spawnStar()]);
  };

  const handleRestart = () => {
    setCaught(0);
    setFinished(false);
    setStars([spawnStar(), spawnStar(), spawnStar()]);
    onFoxReact(
      'play',
      isRabbit ? 'Vamos colher mais cenourinhas!' : 'Vamos pegar mais estrelinhas!',
      1600
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#152836]">
        <span>
          {isRabbit
            ? `Toque nas cenouras e estrelas para brincar com ${petName}`
            : `Toque nas estrelas e folhas para brincar com ${petName}`}
        </span>
        <span className="tabular-nums text-[#C98500] font-bold">
          {caught}/{TARGET}
        </span>
      </div>
      <div className="relative h-44 rounded-2xl bg-gradient-to-br from-[#FFF9EB] via-[#EFFAF4] to-[#EBF6FC] border border-[#DCE8F2] overflow-hidden">
        {!finished ? (
          stars.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => handlePop(s.id)}
              aria-label={
                isRabbit
                  ? s.isLeaf
                    ? 'Colher cenoura'
                    : 'Pegar estrela'
                  : s.isLeaf
                    ? 'Pegar folha'
                    : 'Pegar estrela'
              }
              style={{ left: `${s.x}%`, top: `${s.y}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-2xl bg-white shadow-md border-2 border-white flex items-center justify-center transition-transform active:scale-90 hover:scale-110 cursor-pointer"
            >
              {s.isLeaf ? (
                isRabbit ? (
                  <Carrot className="w-6 h-6 text-[#DC6819] fill-[#FDBA74]" />
                ) : (
                  <Leaf className="w-6 h-6 text-[#1F8A5B] fill-[#86EFAC]" />
                )
              ) : isRabbit && s.id % 3 === 0 ? (
                <Flower2 className="w-6 h-6 text-[#E11D48] fill-[#FECDD3]" />
              ) : (
                <Star className="w-6 h-6 text-[#E5A500] fill-[#FFC938]" />
              )}
            </button>
          ))
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-4 gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#FEF3C7] text-[#C98500] flex items-center justify-center">
              <Sparkles className="w-6 h-6" />
            </div>
            <p className="font-display font-bold text-base text-[#152836]">
              Parabéns! {petName} adorou brincar!
            </p>
            <button
              type="button"
              onClick={handleRestart}
              className="saluve-btn-tactile inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1F8A5B] text-white text-xs font-bold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Brincar de novo
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* -----------------------------------------------------------
   2. SEQUÊNCIA DAS CORES (atenção e memória de trabalho)
   ----------------------------------------------------------- */
const SEQ_TILES = [
  { id: 0, label: 'Sol', bg: '#FEF3C7', active: '#F59E0B', text: '#92400E', Icon: Sun },
  { id: 1, label: 'Folha', bg: '#DCFCE7', active: '#16A34A', text: '#166534', Icon: Leaf },
  { id: 2, label: 'Lago', bg: '#E0F2FE', active: '#0284C7', text: '#075985', Icon: Droplets },
  { id: 3, label: 'Flor', bg: '#FFE4E6', active: '#E11D48', text: '#9F1239', Icon: Flower2 },
] as const;

function MemorySequenceGame({ petName, calmMode, onFoxReact, onComplete }: Omit<FoxMiniGamesProps, 'game' | 'onClose'>) {
  const [phase, setPhase] = useState<'ready' | 'showing' | 'input' | 'won'>('ready');
  const [sequence, setSequence] = useState<number[]>([]);
  const [litTile, setLitTile] = useState<number | null>(null);
  const [inputIdx, setInputIdx] = useState(0);
  const [round, setRound] = useState(0);
  const [message, setMessage] = useState('Aperte Começar para ver a sequência suave!');
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  const playSequence = (seq: number[]) => {
    clearTimers();
    setPhase('showing');
    setInputIdx(0);
    setMessage(`Observe com calma (${seq.length} ${seq.length === 1 ? 'toque' : 'toques'})…`);
    const stepMs = calmMode ? 880 : 660;
    seq.forEach((tileId, i) => {
      const tOn = window.setTimeout(() => {
        setLitTile(tileId);
        foxAudio.play('memory_tone');
      }, 320 + i * stepMs);
      const tOff = window.setTimeout(() => {
        setLitTile(null);
      }, 320 + i * stepMs + Math.round(stepMs * 0.62));
      timersRef.current.push(tOn, tOff);
    });
    const tDone = window.setTimeout(() => {
      setPhase('input');
      setMessage('Sua vez! Repita a ordem com tranquilidade.');
    }, 360 + seq.length * stepMs);
    timersRef.current.push(tDone);
  };

  const startNewGame = () => {
    const first = [Math.floor(Math.random() * 4), Math.floor(Math.random() * 4)];
    setRound(1);
    setSequence(first);
    onFoxReact('curious', 'Vamos olhar a sequência juntos!', 1600);
    playSequence(first);
  };

  const handleTileClick = (tileId: number) => {
    if (phase !== 'input') return;
    setLitTile(tileId);
    foxAudio.play('click');
    const tOff = window.setTimeout(() => setLitTile(null), 200);
    timersRef.current.push(tOff);

    if (tileId !== sequence[inputIdx]) {
      foxAudio.play('retry');
      setMessage('Quase! Vamos rever a mesma sequência com calma.');
      onFoxReact('sniff', 'Tudo bem tentar de novo! Olha só outra vez.', 1500);
      const tReplay = window.setTimeout(() => playSequence(sequence), 850);
      timersRef.current.push(tReplay);
      return;
    }

    const nextIdx = inputIdx + 1;
    if (nextIdx >= sequence.length) {
      if (sequence.length >= 4) {
        foxAudio.play('celebrate');
        setPhase('won');
        setMessage(`Excelente memória! ${petName} comemorou muito!`);
        onFoxReact('celebrate', 'Que memória incrível! Você arrasou!', 2600);
        onComplete('memory_seq', 16);
      } else {
        const nextSeq = [...sequence, Math.floor(Math.random() * 4)];
        setSequence(nextSeq);
        setRound((r) => r + 1);
        foxAudio.play('eat_happy');
        setMessage('Muito bem! Agora vamos aumentar só mais um passinho.');
        onFoxReact('tail_wag', 'Acertou! Agora mais um símbolo!', 1300);
        const tNext = window.setTimeout(() => playSequence(nextSeq), 900);
        timersRef.current.push(tNext);
      }
    } else {
      setInputIdx(nextIdx);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#152836]">
        <span>{message}</span>
        {round > 0 && <span className="tabular-nums font-bold text-[#0B74B8] shrink-0">Etapa {round}/3</span>}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {SEQ_TILES.map(({ id, label, bg, active, text, Icon }) => {
          const isLit = litTile === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleTileClick(id)}
              disabled={phase !== 'input'}
              style={{
                backgroundColor: isLit ? active : bg,
                color: isLit ? '#FFFFFF' : text,
                transform: isLit ? 'scale(1.04)' : undefined,
              }}
              aria-label={`Símbolo ${label}`}
              className="min-h-[68px] rounded-2xl border-2 border-white shadow-sm flex flex-col items-center justify-center gap-1 font-bold text-xs transition-all cursor-pointer disabled:opacity-75 disabled:cursor-default"
            >
              <Icon className="w-6 h-6" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {(phase === 'ready' || phase === 'won') && (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={startNewGame}
            className="saluve-btn-tactile inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0B74B8] text-white text-xs font-bold cursor-pointer"
          >
            {phase === 'won' ? <RotateCcw className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {phase === 'won' ? 'Jogar outra vez' : 'Começar sequência'}
          </button>
        </div>
      )}
    </div>
  );
}

/* -----------------------------------------------------------
   3. PALAVRAS & IDIOMAS (Linguagem, Leitura e Idiomas leves)
   ----------------------------------------------------------- */
const WORD_CARDS = [
  { pt: 'Raposa', en: 'Fox', es: 'Zorro', hint: 'O nosso bichinho explorador!' },
  { pt: 'Maçã', en: 'Apple', es: 'Manzana', hint: 'Fruta vermelha e crocante.' },
  { pt: 'Água', en: 'Water', es: 'Agua', hint: 'Fresquinha para beber e brincar.' },
  { pt: 'Árvore', en: 'Tree', es: 'Árbol', hint: 'Casa dos passarinhos na floresta.' },
  { pt: 'Sol', en: 'Sun', es: 'Sol', hint: 'Ilumina a clareira durante o dia.' },
  { pt: 'Flor', en: 'Flower', es: 'Flor', hint: 'Colorida e cheirosa no jardim.' },
];

function LanguagesQuizGame({
  petName,
  wordCards,
  onFoxReact,
  onComplete,
}: Omit<FoxMiniGamesProps, 'game' | 'onClose'>) {
  const [lang, setLang] = useState<'en' | 'es'>('en');
  const [idx, setIdx] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  const deck = wordCards && wordCards.length >= 4 ? wordCards : WORD_CARDS;
  const TOTAL = 4;
  const current = deck[idx % deck.length];
  const options = (() => {
    const target = lang === 'en' ? current.en : current.es;
    const pool = deck.filter((w) => w.pt !== current.pt).map((w) => (lang === 'en' ? w.en : w.es));
    const distractors = [pool[idx % pool.length], pool[(idx + 2) % pool.length]];
    return [target, ...distractors].sort();
  })();

  const handleAnswer = (choice: string) => {
    const correct = lang === 'en' ? current.en : current.es;
    if (choice === correct) {
      foxAudio.play('eat_happy');
      const nextScore = score + 1;
      setScore(nextScore);
      setFeedback(`Isso mesmo! ${current.pt} = ${correct}!`);
      onFoxReact('celebrate', `Muito bem! ${current.pt} em ${lang === 'en' ? 'inglês' : 'espanhol'} é ${correct}!`, 1600);
      if (idx + 1 >= TOTAL) {
        setDone(true);
        onComplete('languages', 15);
      } else {
        window.setTimeout(() => {
          setIdx((n) => n + 1);
          setFeedback(null);
        }, 850);
      }
    } else {
      foxAudio.play('retry');
      setFeedback(`Quase! Dica: ${current.hint}`);
      onFoxReact('sniff', 'Boa tentativa! Tenta outra opção com calma.', 1400);
    }
  };

  const handleReset = () => {
    setIdx(0);
    setScore(0);
    setDone(false);
    setFeedback(null);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex p-1 bg-[#F1F6FA] rounded-xl">
          <button
            type="button"
            onClick={() => {
              setLang('en');
              handleReset();
            }}
            className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
              lang === 'en' ? 'bg-white text-[#152836] shadow-sm' : 'text-[#506575]'
            }`}
          >
            Inglês (EN)
          </button>
          <button
            type="button"
            onClick={() => {
              setLang('es');
              handleReset();
            }}
            className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
              lang === 'es' ? 'bg-white text-[#152836] shadow-sm' : 'text-[#506575]'
            }`}
          >
            Espanhol (ES)
          </button>
        </div>
        <span className="text-xs font-bold text-[#1F8A5B] tabular-nums">
          {Math.min(score, TOTAL)}/{TOTAL} palavras
        </span>
      </div>

      {done ? (
        <div className="rounded-2xl bg-[#EFFAF4] border border-[#CBEAD9] p-5 text-center space-y-2.5">
          <div className="w-11 h-11 rounded-2xl bg-white text-[#1F8A5B] flex items-center justify-center mx-auto shadow-sm">
            <Check className="w-6 h-6" />
          </div>
          <p className="font-display font-bold text-base text-[#152836]">
            Que legal! Você e {petName} praticaram {TOTAL} palavras!
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="saluve-btn-tactile inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1F8A5B] text-white text-xs font-bold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Praticar mais
          </button>
        </div>
      ) : (
        <div className="rounded-2xl bg-[#F8FBFE] border border-[#DCE8F2] p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs text-[#506575]">
            <Globe className="w-4 h-4 text-[#0B74B8]" />
            <span>
              Como dizemos <strong className="text-[#152836] text-sm">{current.pt}</strong> em{' '}
              {lang === 'en' ? 'inglês' : 'espanhol'}?
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {options.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => handleAnswer(opt)}
                className="min-h-[46px] px-3 py-2 rounded-xl bg-white border-2 border-[#DCE8F2] hover:border-[#0B74B8] text-xs font-bold text-[#152836] transition-all cursor-pointer"
              >
                {opt}
              </button>
            ))}
          </div>
          {feedback && (
            <p className="text-xs font-semibold text-[#16794E] text-center">{feedback}</p>
          )}
        </div>
      )}
    </div>
  );
}

export function FoxMiniGames({
  game,
  petName,
  species = 'fox',
  calmMode,
  wordCards,
  onFoxReact,
  onComplete,
  onClose,
}: FoxMiniGamesProps) {
  const isRabbit = species === 'rabbit';
  const titles: Record<MiniGameId, string> = {
    stars: isRabbit ? 'Colha as Cenouras' : 'Pegue as Estrelas',
    memory_seq: 'Sequência das Cores',
    languages: 'Palavras e Idiomas',
  };

  return (
    <div className="rounded-2xl bg-white border border-[#DCE8F2] p-4 space-y-3 shadow-sm">
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E9F1F7]">
        <h3 className="font-display font-bold text-sm text-[#152836]">{titles[game]}</h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar minijogo"
          className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#F1F6FA] text-[#506575] hover:text-[#152836] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      {game === 'stars' && (
        <CatchStarsGame
          petName={petName}
          species={species}
          calmMode={calmMode}
          onFoxReact={onFoxReact}
          onComplete={onComplete}
        />
      )}
      {game === 'memory_seq' && (
        <MemorySequenceGame
          petName={petName}
          species={species}
          calmMode={calmMode}
          onFoxReact={onFoxReact}
          onComplete={onComplete}
        />
      )}
      {game === 'languages' && (
        <LanguagesQuizGame
          petName={petName}
          species={species}
          calmMode={calmMode}
          wordCards={wordCards}
          onFoxReact={onFoxReact}
          onComplete={onComplete}
        />
      )}
    </div>
  );
}
