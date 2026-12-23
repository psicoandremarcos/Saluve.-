import { useState, useEffect, useMemo } from 'react';
import { ArrowLeft, CheckCircle2, HeartHandshake } from 'lucide-react';
import type { IslandMission } from '../lib/missionsCatalog';

import { ArticulatedMascot } from './mascots/ArticulatedMascot';
import type { ArticulatedAction } from './mascots/rigManifests';
import { foxAudio } from '../lib/foxAudio';
import type { PetSpecies } from '../types/saluve';

export interface MissionResult {
  attempts: number;
  correctCount: number;
  errorCount: number;
  durationSec: number;
  promptLevel: string;
  difficulty: 'leve' | 'moderado' | 'desafio';
}

interface MissionRunnerProps {
  mission: IslandMission;
  petName: string;
  species?: PetSpecies;
  accessory?: string;
  calmMode?: boolean;
  onCancel: () => void;
  onFinish: (result: MissionResult) => void;
}

interface RoundQuestion {
  prompt: string;
  visual?: string;
  options: { label: string; isCorrect: boolean }[];
}

function buildRounds(gameType: IslandMission['gameType'], difficulty: MissionResult['difficulty']): RoundQuestion[] {
  const count = difficulty === 'leve' ? 3 : difficulty === 'moderado' ? 4 : 5;
  if (gameType === 'attention') {
    const sets = [
      { prompt: 'Qual forma é diferente das outras?', items: ['●', '●', '●', '▲', '●', '●'], diffIdx: 3 },
      { prompt: 'Encontre a estrela que está sozinha no grupo:', items: ['◆', '◆', '★', '◆', '◆', '◆'], diffIdx: 2 },
      { prompt: 'Toque no símbolo que não se repete:', items: ['■', '■', '■', '■', '◎', '■'], diffIdx: 4 },
      { prompt: 'Onde está o triângulo diferente?', items: ['▼', '▲', '▲', '▲', '▲', '▲'], diffIdx: 0 },
      { prompt: 'Qual figura é diferente neste grupo?', items: ['◇', '◇', '◇', '◇', '◇', '◈'], diffIdx: 5 },
    ];
    return sets.slice(0, count).map((s) => ({
      prompt: s.prompt,
      options: s.items.map((label, idx) => ({ label, isCorrect: idx === s.diffIdx })),
    }));
  }
  if (gameType === 'phonology') {
    const sets = [
      { prompt: 'Qual palavra começa com o mesmo som de SOL?', visual: 'SOL', opts: ['SAPO', 'BOLA', 'LUA'], ok: 0 },
      { prompt: 'Qual palavra começa com o mesmo som de BOLA?', visual: 'BOLA', opts: ['GATO', 'BARCO', 'PATO'], ok: 1 },
      { prompt: 'Qual palavra começa com o mesmo som de CASA?', visual: 'CASA', opts: ['DADO', 'FACA', 'CAMA'], ok: 2 },
      { prompt: 'Qual palavra começa com o mesmo som de MALA?', visual: 'MALA', opts: ['MAPA', 'RATO', 'SINO'], ok: 0 },
      { prompt: 'Qual palavra começa com o mesmo som de VELA?', visual: 'VELA', opts: ['BOCA', 'VASO', 'NUVEM'], ok: 1 },
    ];
    return sets.slice(0, count).map((s) => ({
      prompt: s.prompt,
      visual: s.visual,
      options: s.opts.map((label, idx) => ({ label, isCorrect: idx === s.ok })),
    }));
  }
  if (gameType === 'math') {
    const sets = [
      { prompt: 'Conte as conchas da enseada:', visual: '● ● ● ●', opts: ['3', '4', '5'], ok: 1 },
      { prompt: 'Se você juntar 2 maçãs + 3 maçãs, quantas ficam?', visual: '2 + 3', opts: ['4', '5', '6'], ok: 1 },
      { prompt: 'Qual número vem logo depois do 7?', visual: '6, 7, ?', opts: ['8', '9', '5'], ok: 0 },
      { prompt: 'Quantos pontos aparecem aqui?', visual: '● ● ● ● ● ●', opts: ['5', '6', '7'], ok: 1 },
      { prompt: 'Quanto é 4 + 4?', visual: '4 + 4', opts: ['7', '8', '9'], ok: 1 },
    ];
    return sets.slice(0, count).map((s) => ({
      prompt: s.prompt,
      visual: s.visual,
      options: s.opts.map((label, idx) => ({ label, isCorrect: idx === s.ok })),
    }));
  }
  if (gameType === 'logic') {
    const sets = [
      { prompt: 'Complete a sequência:', visual: 'AZUL · VERDE · AZUL · VERDE · ?', opts: ['AZUL', 'LARANJA', 'AMARELO'], ok: 0 },
      { prompt: 'Qual forma continua o padrão?', visual: '▲ · ● · ● · ▲ · ● · ?', opts: ['▲', '●', '■'], ok: 1 },
      { prompt: 'Descubra o próximo número:', visual: '2 · 4 · 6 · ?', opts: ['7', '8', '10'], ok: 1 },
      { prompt: 'Qual cor completa o caminho?', visual: 'AMARELO · LARANJA · AMARELO · ?', opts: ['VERDE', 'AZUL', 'LARANJA'], ok: 2 },
      { prompt: 'Complete a trilha numérica:', visual: '10 · 20 · 30 · ?', opts: ['35', '40', '50'], ok: 1 },
    ];
    return sets.slice(0, count).map((s) => ({
      prompt: s.prompt,
      visual: s.visual,
      options: s.opts.map((label, idx) => ({ label, isCorrect: idx === s.ok })),
    }));
  }
  if (gameType === 'working_memory') {
    const sets = [
      { prompt: 'Qual é a sequência ao contrário de 3 · 7?', visual: '3 · 7', opts: ['7 · 3', '3 · 7', '7 · 7'], ok: 0 },
      { prompt: 'Quantas frutas aparecem e qual é a primeira?', visual: 'MAÇÃ · PERA · UVA', opts: ['2 e PERA', '3 e MAÇÃ', '3 e UVA'], ok: 1 },
      { prompt: 'Qual número ficou no meio da lista?', visual: '4 · 9 · 2', opts: ['4', '2', '9'], ok: 2 },
      { prompt: 'Inverta a ordem das cores:', visual: 'SOL · MAR', opts: ['MAR · SOL', 'SOL · MAR', 'MAR · MAR'], ok: 0 },
      { prompt: 'Qual é a segunda letra do código?', visual: 'B · R · K · T', opts: ['K', 'R', 'T'], ok: 1 },
    ];
    return sets.slice(0, count).map((s) => ({
      prompt: s.prompt,
      visual: s.visual,
      options: s.opts.map((label, idx) => ({ label, isCorrect: idx === s.ok })),
    }));
  }
  if (gameType === 'writing') {
    const sets = [
      { prompt: 'Qual sílaba completa a palavra?', visual: 'CA · __ · LO', opts: ['VA', 'FA', 'BA'], ok: 0 },
      { prompt: 'Complete o nome do animal:', visual: 'GI · __ · FA', opts: ['LE', 'RA', 'MO'], ok: 1 },
      { prompt: 'Qual opção completa corretamente?', visual: 'ES · CO · __', opts: ['MA', 'PA', 'LA'], ok: 2 },
      { prompt: 'Qual vogal completa a palavra?', visual: 'FL __ R', opts: ['O', 'A', 'I'], ok: 0 },
      { prompt: 'Complete a palavra da ilha:', visual: 'A · __ · GO', opts: ['LI', 'MI', 'TO'], ok: 1 },
    ];
    return sets.slice(0, count).map((s) => ({
      prompt: s.prompt,
      visual: s.visual,
      options: s.opts.map((label, idx) => ({ label, isCorrect: idx === s.ok })),
    }));
  }
  if (gameType === 'visual_perception') {
    const sets = [
      { prompt: 'Qual seta aponta para o mesmo lado do modelo?', visual: '↗', opts: ['↖', '↗', '↙'], ok: 1 },
      { prompt: 'Encontre o par igual ao símbolo do farol:', visual: '◐', opts: ['◐', '◑', '◒'], ok: 0 },
      { prompt: 'Qual figura tem a mesma posição da barra?', visual: '◧', opts: ['◨', '⬒', '◧'], ok: 2 },
      { prompt: 'Combine com o padrão destacado:', visual: '▲ · ■', opts: ['▲ · ■', '■ · ▲', '▲ · ●'], ok: 0 },
      { prompt: 'Qual bloco repete exatamente o modelo?', visual: '◆ ◇', opts: ['◇ ◆', '◆ ◇', '◆ ◆'], ok: 1 },
    ];
    return sets.slice(0, count).map((s) => ({
      prompt: s.prompt,
      visual: s.visual,
      options: s.opts.map((label, idx) => ({ label, isCorrect: idx === s.ok })),
    }));
  }
  if (gameType === 'executive') {
    const sets = [
      { prompt: 'Para escovar os dentes, qual passo vem PRIMEIRO?', opts: ['Enxaguar a escova no final', 'Colocar pasta na escova', 'Guardar a escova'], ok: 1 },
      { prompt: 'Você tem um desafio grande de matemática. Qual é uma boa estratégia?', opts: ['Fazer uma etapa por vez com calma', 'Pular tudo sem olhar', 'Adivinhar rápido'], ok: 0 },
      { prompt: 'Antes de sair de casa para a escola, o que devemos conferir?', opts: ['Desarrumar a cama', 'Se o caderno e a água estão na mochila', 'Esconder os sapatos'], ok: 1 },
      { prompt: 'Se o sinal pede para ESPERAR antes de responder, o que fazemos?', opts: ['Responder gritando', 'Contar até 3 e ouvir a pergunta inteira', 'Fechar os olhos e sair'], ok: 1 },
      { prompt: 'Como organizar 3 tarefas da tarde?', opts: ['Fazer a lista da mais importante para a mais leve', 'Começar todas ao mesmo tempo', 'Não fazer nenhuma'], ok: 0 },
    ];
    return sets.slice(0, count).map((s) => ({
      prompt: s.prompt,
      options: s.opts.map((label, idx) => ({ label, isCorrect: idx === s.ok })),
    }));
  }
  // Emotion
  const sets = [
    {
      prompt: 'Leo construiu uma torre bem alta com blocos e conseguiu terminar sozinho. Como ele pode estar se sentindo?',
      opts: ['Orgulhoso e alegre', 'Com sono', 'Assustado'],
      ok: 0,
    },
    {
      prompt: 'Bia queria brincar no parque, mas começou a chover forte. O que ajuda mais nesse momento?',
      opts: ['Ficar chateada para sempre', 'Respirar fundo e escolher um jogo em casa', 'Jogar os brinquedos fora'],
      ok: 1,
    },
    {
      prompt: 'Um amigo pediu ajuda porque derrubou os lápis no chão. Qual é uma atitude acolhedora?',
      opts: ['Rir da situação', 'Sair correndo', 'Ajudar a recolher juntos'],
      ok: 2,
    },
    {
      prompt: 'Antes de apresentar um trabalho na escola, Clara sente borboletas na barriga. Que sentimento pode ser esse?',
      opts: ['Ansiedade / frio na barriga', 'Fome', 'Tédio'],
      ok: 0,
    },
    {
      prompt: 'Quando algo dá errado em uma brincadeira, o que podemos dizer?',
      opts: ['Eu nunca consigo', 'Posso tentar de outro jeito', 'Vou desistir de tudo'],
      ok: 1,
    },
  ];
  return sets.slice(0, count).map((s) => ({
    prompt: s.prompt,
    options: s.opts.map((label, idx) => ({ label, isCorrect: idx === s.ok })),
  }));
}

export function MissionRunner({
  mission,
  petName,
  species = 'fox',
  accessory = 'scarf_leaf',
  calmMode = false,
  onCancel,
  onFinish,
}: MissionRunnerProps) {
  const [phase, setPhase] = useState<'intro' | 'play' | 'done'>('intro');
  const [difficulty, setDifficulty] = useState<MissionResult['difficulty']>('leve');
  const [promptLevel, setPromptLevel] = useState('Independente');
  const [startTime, setStartTime] = useState(0);
  const [companionMood, setCompanionMood] = useState<ArticulatedAction>('curious');

  // Memory card game state
  const memorySymbols = useMemo(() => ['Sol', 'Folha', 'Rio', 'Flor', 'Nuvem', 'Estrela'], []);
  const pairCount = difficulty === 'leve' ? 3 : difficulty === 'moderado' ? 4 : 6;
  const [cards, setCards] = useState<{ id: number; symbol: string; matched: boolean }[]>([]);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [memMoves, setMemMoves] = useState(0);
  const [memErrors, setMemErrors] = useState(0);

  // Quiz round game state
  const [rounds, setRounds] = useState<RoundQuestion[]>([]);
  const [roundIdx, setRoundIdx] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [errors, setErrors] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);

  const startMission = () => {
    setStartTime(Date.now());
    setAttempts(0);
    setCorrect(0);
    setErrors(0);
    setFeedback(null);
    if (mission.gameType === 'memory') {
      const chosen = memorySymbols.slice(0, pairCount);
      const deck = [...chosen, ...chosen]
        .sort(() => Math.random() - 0.5)
        .map((symbol, id) => ({ id, symbol, matched: false }));
      setCards(deck);
      setFlipped([]);
      setMemMoves(0);
      setMemErrors(0);
    } else {
      setRounds(buildRounds(mission.gameType, difficulty));
      setRoundIdx(0);
    }
    setPhase('play');
  };

  useEffect(() => {
    if (mission.gameType !== 'memory' || phase !== 'play' || flipped.length !== 2) return;
    const [a, b] = flipped;
    const t = window.setTimeout(() => {
      setMemMoves((m) => m + 1);
      if (cards[a].symbol === cards[b].symbol) {
        setCards((prev) =>
          prev.map((c, idx) => (idx === a || idx === b ? { ...c, matched: true } : c))
        );
        setCorrect((c) => c + 1);
        setCompanionMood('celebrate');
        foxAudio.play('eat_happy');
        window.setTimeout(() => setCompanionMood('idle'), 900);
      } else {
        setMemErrors((e) => e + 1);
        setCompanionMood('sniff');
        foxAudio.play('retry');
        window.setTimeout(() => setCompanionMood('idle'), 900);
      }
      setFlipped([]);
    }, 650);
    return () => window.clearTimeout(t);
  }, [flipped, cards, mission.gameType, phase]);

  useEffect(() => {
    if (mission.gameType === 'memory' && phase === 'play' && cards.length > 0 && cards.every((c) => c.matched)) {
      const sec = Math.max(1, Math.round((Date.now() - startTime) / 1000));
      setElapsedSec(sec);
      setAttempts(Math.max(memMoves, pairCount));
      setErrors(memErrors);
      setCompanionMood('celebrate');
      foxAudio.play('celebrate');
      setPhase('done');
    }
  }, [cards, mission.gameType, phase, startTime, memMoves, memErrors, pairCount]);

  const handleOptionClick = (isCorrect: boolean) => {
    setAttempts((a) => a + 1);
    if (isCorrect) {
      setCorrect((c) => c + 1);
      setCompanionMood('celebrate');
      foxAudio.play('eat_happy');
      setFeedback('Muito bem! Vamos para o próximo desafio.');
      window.setTimeout(() => {
        setFeedback(null);
        if (roundIdx + 1 >= rounds.length) {
          setElapsedSec(Math.max(1, Math.round((Date.now() - startTime) / 1000)));
          foxAudio.play('celebrate');
          setPhase('done');
        } else {
          setCompanionMood('idle');
          setRoundIdx((r) => r + 1);
        }
      }, 650);
    } else {
      setErrors((e) => e + 1);
      setCompanionMood('sniff');
      foxAudio.play('retry');
      setFeedback(`Quase lá! ${petName} incentiva você a tentar outra opção com calma.`);
      window.setTimeout(() => setCompanionMood('idle'), 1100);
    }
  };

  if (phase === 'intro') {
    return (
      <div className="saluve-card rounded-[2rem] p-6 sm:p-10 max-w-2xl mx-auto space-y-6 animate-soft-pop">
        <button
          onClick={onCancel}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#506575] hover:text-[#152836]"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar para a ilha
        </button>

        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="shrink-0 mx-auto sm:mx-0">
            <ArticulatedMascot
              mascotId={species}
              name={petName}
              mood="curious"
              accessory={accessory}
              sizeClass="w-24 h-24"
              calmMode={calmMode}
              interactive={false}
            />
          </div>
          <div>
            <p className="text-xs font-bold" style={{ color: mission.accentColor }}>
              {mission.zoneLabel} · {mission.domain}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#152836] mt-1">
              {mission.title}
            </h2>
            <p className="text-sm text-[#506575] mt-2 leading-relaxed">{mission.instructions}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#DCE8F2]">
          <div className="space-y-2">
            <span className="text-xs font-semibold text-[#506575]">Nível da missão</span>
            <div className="flex gap-1.5 p-1 bg-[#E3EDF5] rounded-2xl">
              {(['leve', 'moderado', 'desafio'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setDifficulty(lvl)}
                  className={`flex-1 py-2 text-xs font-semibold rounded-xl capitalize transition-all ${
                    difficulty === lvl ? 'bg-white text-[#152836] shadow-sm' : 'text-[#506575]'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <label className="space-y-2 block">
            <span className="text-xs font-semibold text-[#506575]">Nível de ajuda (registro profissional)</span>
            <select
              value={promptLevel}
              onChange={(e) => setPromptLevel(e.target.value)}
              className="saluve-input w-full px-3.5 py-2.5 text-sm"
            >
              <option value="Independente">Independente</option>
              <option value="Dica verbal leve">Dica verbal leve</option>
              <option value="Apoio visual / modelo">Apoio visual / modelo</option>
              <option value="Mediação guiada">Mediação guiada</option>
            </select>
          </label>
        </div>

        <button
          onClick={startMission}
          className="saluve-btn-tactile w-full py-3.5 rounded-2xl text-white font-bold text-sm"
          style={{ backgroundColor: mission.accentColor }}
        >
          Começar missão com {petName}
        </button>
      </div>
    );
  }

  if (phase === 'done') {
    return (
      <div className="saluve-card rounded-[2rem] p-8 sm:p-10 max-w-xl mx-auto text-center space-y-5 animate-soft-pop">
        <div className="flex flex-col items-center">
          <ArticulatedMascot
            mascotId={species}
            name={petName}
            mood="celebrate"
            accessory={accessory}
            sizeClass="w-28 h-28"
            calmMode={calmMode}
            interactive={false}
          />
          <div className="w-10 h-10 -mt-3 rounded-xl bg-[#EFFAF4] text-[#1F8A5B] border border-white shadow-sm flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#152836]">
          Missão concluída com carinho!
        </h2>
        <p className="text-sm text-[#506575] leading-relaxed">
          Parabéns por explorar <span className="font-semibold text-[#152836]">{mission.title}</span>!{' '}
          {petName} ganhou <span className="font-bold text-[#DC6819]">{mission.rewardQty} alimentos</span>{' '}
          na mochila da ilha para celebrar a sua participação.
        </p>

        <div className="grid grid-cols-3 gap-3 py-4 border-y border-[#DCE8F2] text-sm tabular-nums">
          <div>
            <p className="text-xs text-[#506575]">Tentativas</p>
            <p className="font-display text-xl font-bold text-[#152836]">{attempts}</p>
          </div>
          <div>
            <p className="text-xs text-[#506575]">Acertos</p>
            <p className="font-display text-xl font-bold text-[#1F8A5B]">{correct}</p>
          </div>
          <div>
            <p className="text-xs text-[#506575]">Tempo</p>
            <p className="font-display text-xl font-bold text-[#0B74B8]">{elapsedSec}s</p>
          </div>
        </div>

        <button
          onClick={() =>
            onFinish({
              attempts,
              correctCount: correct,
              errorCount: errors,
              durationSec: elapsedSec,
              promptLevel,
              difficulty,
            })
          }
          className="saluve-btn-tactile w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#1F8A5B] to-[#36AF73] text-white text-sm font-bold inline-flex items-center justify-center gap-2"
        >
          <HeartHandshake className="w-4 h-4" />
          Guardar recompensa e voltar à ilha
        </button>
      </div>
    );
  }

  // PLAYING
  if (mission.gameType === 'memory') {
    return (
      <div className="saluve-card rounded-[2rem] p-6 sm:p-8 max-w-2xl mx-auto space-y-6 animate-soft-pop">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <ArticulatedMascot
              mascotId={species}
              name={petName}
              mood={companionMood}
              accessory={accessory}
              sizeClass="w-14 h-14"
              calmMode={calmMode}
              interactive={false}
              showShadow={false}
            />
            <div>
              <p className="text-xs font-semibold text-[#506575]">{mission.title}</p>
              <h3 className="font-display text-xl font-bold text-[#152836]">
                Encontre os {pairCount} pares
              </h3>
            </div>
          </div>
          <button onClick={onCancel} className="text-xs font-semibold text-[#506575] hover:text-[#152836]">
            Sair
          </button>
        </div>

        <div className={`grid gap-3 ${pairCount <= 3 ? 'grid-cols-3' : 'grid-cols-4'}`}>
          {cards.map((card, idx) => {
            const isOpen = card.matched || flipped.includes(idx);
            return (
              <button
                key={card.id}
                disabled={isOpen || flipped.length >= 2}
                onClick={() => setFlipped((prev) => [...prev, idx])}
                className={`h-24 rounded-2xl border-2 text-sm font-display font-bold transition-all ${
                  card.matched
                    ? 'bg-[#EFFAF4] border-[#1F8A5B] text-[#1F8A5B]'
                    : isOpen
                      ? 'bg-[#FFF6DC] border-[#E5A500] text-[#152836]'
                      : 'bg-[#F4F9FD] border-[#DCE8F2] text-[#0B74B8] hover:border-[#0B74B8]'
                }`}
              >
                {isOpen ? card.symbol : '?'}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const currentRound = rounds[roundIdx];
  return (
    <div className="saluve-card rounded-[2rem] p-6 sm:p-10 max-w-2xl mx-auto space-y-6 animate-soft-pop">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <ArticulatedMascot
            mascotId={species}
            name={petName}
            mood={companionMood}
            accessory={accessory}
            sizeClass="w-14 h-14"
            calmMode={calmMode}
            interactive={false}
            showShadow={false}
          />
          <span className="text-xs font-semibold text-[#506575] tabular-nums">
            Desafio {roundIdx + 1} de {rounds.length} · {mission.title}
          </span>
        </div>
        <button onClick={onCancel} className="text-xs font-semibold text-[#506575] hover:text-[#152836]">
          Sair
        </button>
      </div>

      <div className="w-full h-2.5 rounded-full bg-[#DCE8F2] overflow-hidden">
        <div
          className="h-full rounded-full transition-all"
          style={{
            width: `${(roundIdx / rounds.length) * 100}%`,
            backgroundColor: mission.accentColor,
          }}
        />
      </div>

      <h3 className="font-display text-xl sm:text-2xl font-bold text-[#152836] leading-snug">
        {currentRound.prompt}
      </h3>

      {currentRound.visual && (
        <div className="py-6 px-4 rounded-2xl bg-[#F4F9FD] border border-[#DCE8F2] text-center font-display text-3xl font-bold tracking-wider text-[#152836]">
          {currentRound.visual}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {currentRound.options.map((opt, idx) => (
          <button
            key={idx}
            onClick={() => handleOptionClick(opt.isCorrect)}
            className={`saluve-btn-tactile py-5 px-4 rounded-2xl border-2 border-[#DCE8F2] bg-white hover:border-[#0B74B8] hover:bg-[#F2F8FD] font-display font-bold transition-all ${
              mission.gameType === 'attention' ? 'text-4xl' : 'text-base'
            } text-[#152836]`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {feedback && (
        <p className="text-sm font-semibold text-center text-[#1F8A5B] pt-1">{feedback}</p>
      )}
    </div>
  );
}
