import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Delete,
  Heart,
  HelpCircle,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { foxAudio, speakPtBr } from '../../../lib/foxAudio';
import {
  cleanWordToken,
  pickEncouragement,
  shuffleArray,
  type GameEngineProps,
} from '../../../lib/activityGameEngine';

/* ============================================================================
 * 1. SEQUÊNCIAS E PADRÕES
 * ============================================================================ */
export function SequencePatternEngine({
  activity,
  species,
  hintSignal,
  callbacks,
}: GameEngineProps) {
  const answer = activity.content?.answer?.trim() || '';
  const items = (activity.content?.items || []).filter(Boolean);
  const isOrderMode = answer.includes(',');

  const expectedOrder = useMemo(
    () => (isOrderMode ? answer.split(',').map((s) => s.trim()).filter(Boolean) : []),
    [answer, isOrderMode]
  );

  const [pool, setPool] = useState<string[]>([]);
  const [picked, setPicked] = useState<string[]>([]);
  const [hintVal, setHintVal] = useState<string | null>(null);
  const doneRef = useRef(false);

  useEffect(() => {
    setPool(shuffleArray(isOrderMode ? expectedOrder : items));
    setPicked([]);
    setHintVal(null);
    doneRef.current = false;
    callbacks.onProgress(0, isOrderMode ? expectedOrder.length : 1);
  }, [activity.id, isOrderMode, expectedOrder.join('|'), items.join('|')]);

  useEffect(() => {
    if (hintSignal <= 0) return;
    const nextHint = isOrderMode ? expectedOrder[picked.length] : answer || items[0];
    if (nextHint) {
      setHintVal(nextHint);
      callbacks.onHintUsed(1, `Dica: o próximo item é "${nextHint}".`);
      window.setTimeout(() => setHintVal(null), 2400);
    }
  }, [hintSignal]);

  if (isOrderMode && expectedOrder.length > 0) {
    return (
      <div className="space-y-4">
        <p className="text-xs sm:text-sm font-semibold text-[#123F46] text-center">
          {activity.content?.prompt || 'Toque nos elementos na ordem certa!'}
        </p>

        {/* Built sequence */}
        <div className="min-h-[64px] bg-[#E4F8F5] border-2 border-dashed border-[#21B8A8] rounded-2xl p-3 flex flex-wrap items-center justify-center gap-2">
          {picked.length === 0 ? (
            <span className="text-xs text-[#385558]">Sua sequência aparecerá aqui</span>
          ) : (
            picked.map((val, i) => (
              <span
                key={`${val}-${i}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#123F46] text-white text-xs font-bold"
              >
                <span>{i + 1}. {val}</span>
                {i < picked.length - 1 && <ArrowRight className="w-3 h-3 opacity-60" />}
              </span>
            ))
          )}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {pool.map((val, idx) => {
            const isHint = hintVal === val;
            return (
              <button
                key={`${val}-${idx}`}
                type="button"
                onClick={() => {
                  if (doneRef.current) return;
                  const target = expectedOrder[picked.length];
                  if (val === target) {
                    foxAudio.play('sorter_fit');
                    const nextPicked = [...picked, val];
                    setPicked(nextPicked);
                    setPool((prev) => prev.filter((_, i) => i !== idx));
                    callbacks.onProgress(nextPicked.length, expectedOrder.length);
                    if (nextPicked.length >= expectedOrder.length) {
                      doneRef.current = true;
                      callbacks.onCorrect('Sequência completa! Excelente raciocínio!');
                      window.setTimeout(
                        () => callbacks.onFinish(expectedOrder.length, expectedOrder.length),
                        500
                      );
                    } else {
                      callbacks.onCorrect(`${pickEncouragement(species)} Ótimo passo!`);
                    }
                  } else {
                    foxAudio.play('retry');
                    callbacks.onMistake('Esse passo vem em outro momento. Vamos tentar o próximo!');
                  }
                }}
                aria-label={`Escolher ${val}`}
                className={`min-h-[48px] px-4 py-2 rounded-2xl border-2 font-bold text-xs sm:text-sm transition-all cursor-pointer ${
                  isHint
                    ? 'bg-[#FFF6D6] border-[#FF9848] ring-4 ring-[#FF9848]/40 text-[#123F46]'
                    : 'bg-white border-[#CFE0DC] text-[#123F46] hover:border-[#21B8A8]'
                }`}
              >
                {val}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // Pattern completion mode
  const options = items.length > 0 ? items : [answer || 'Continuar'];
  return (
    <div className="space-y-4">
      <div className="rounded-3xl bg-[#E4F8F5] border-2 border-[#21B8A8]/40 p-5 text-center">
        <p className="font-display text-base sm:text-xl font-bold text-[#123F46]">
          {activity.content?.prompt || activity.instructions}
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {options.map((opt) => {
          const isHint = hintVal === opt;
          return (
            <button
              key={opt}
              type="button"
              onClick={() => {
                if (doneRef.current) return;
                if (!answer || opt.toLowerCase() === answer.toLowerCase()) {
                  doneRef.current = true;
                  foxAudio.play('celebrate');
                  callbacks.onProgress(1, 1);
                  callbacks.onCorrect(`${pickEncouragement(species)} "${opt}" completa o padrão!`);
                  window.setTimeout(() => callbacks.onFinish(1, 1), 500);
                } else {
                  foxAudio.play('retry');
                  callbacks.onMistake('Observe a ordem que se repete e tente outra opção!');
                }
              }}
              aria-label={`Opção ${opt}`}
              className={`min-h-[56px] px-4 py-3 rounded-2xl border-2 font-bold text-sm transition-all cursor-pointer ${
                isHint
                  ? 'bg-[#FFF6D6] border-[#FF9848] ring-4 ring-[#FF9848]/40 text-[#123F46]'
                  : 'bg-white border-[#CFE0DC] text-[#123F46] hover:border-[#21B8A8]'
              }`}
            >
              {opt}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. ASSOCIAÇÃO (VISUAL / SOM ↔ PALAVRA)
 * ============================================================================ */
export function AssociationEngine({
  activity,
  species,
  voiceEnabled,
  hintSignal,
  callbacks,
}: GameEngineProps) {
  const answer = activity.content?.answer?.trim() || '';
  const items = (activity.content?.items || []).filter(Boolean);
  const pairMode = items.length >= 2 && !answer;

  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [matched, setMatched] = useState<string[]>([]);
  const [rightPool, setRightPool] = useState<string[]>([]);
  const [hintTarget, setHintTarget] = useState<string | null>(null);
  const doneRef = useRef(false);

  useEffect(() => {
    setSelectedLeft(null);
    setMatched([]);
    setHintTarget(null);
    doneRef.current = false;
    setRightPool(shuffleArray(items));
    callbacks.onProgress(0, pairMode ? items.length : 1);
  }, [activity.id, pairMode, items.join('|')]);

  useEffect(() => {
    if (hintSignal <= 0) return;
    if (pairMode) {
      const rem = items.find((i) => !matched.includes(i));
      if (rem) {
        setSelectedLeft(rem);
        setHintTarget(rem);
        callbacks.onHintUsed(1, `Ligue "${rem}" ao seu par correspondente.`);
        window.setTimeout(() => setHintTarget(null), 2200);
      }
    } else if (answer) {
      setHintTarget(answer);
      callbacks.onHintUsed(1, `Preste atenção na opção "${answer}".`);
      window.setTimeout(() => setHintTarget(null), 2200);
    }
  }, [hintSignal]);

  if (!pairMode) {
    return (
      <div className="space-y-4">
        <div className="rounded-3xl bg-[#EFF6FF] border-2 border-[#3978F6]/35 p-5 text-center space-y-2">
          <p className="font-display text-base sm:text-xl font-bold text-[#123F46]">
            {activity.content?.prompt || activity.instructions}
          </p>
          <button
            type="button"
            onClick={() => speakPtBr(activity.content?.prompt || activity.instructions, species, true, 0.85)}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white border border-[#3978F6]/40 text-xs font-bold text-[#2563EB] cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5" /> Ouvir comando
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {items.map((opt) => {
            const isHint = hintTarget === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  if (doneRef.current) return;
                  if (!answer || opt.toLowerCase() === answer.toLowerCase()) {
                    doneRef.current = true;
                    foxAudio.play('celebrate');
                    callbacks.onProgress(1, 1);
                    callbacks.onCorrect(`${pickEncouragement(species)} Combinação perfeita!`);
                    window.setTimeout(() => callbacks.onFinish(1, 1), 500);
                  } else {
                    foxAudio.play('retry');
                    callbacks.onMistake('Quase lá! Releia ou ouça a dica com carinho.');
                  }
                }}
                className={`min-h-[56px] px-4 py-3 rounded-2xl border-2 font-bold text-sm cursor-pointer ${
                  isHint
                    ? 'bg-[#FFF6D6] border-[#FF9848] ring-4 ring-[#FF9848]/40 text-[#123F46]'
                    : 'bg-white border-[#CFE0DC] text-[#123F46] hover:border-[#3978F6]'
                }`}
              >
                {opt}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-xs sm:text-sm font-semibold text-[#123F46] text-center">
        {activity.content?.prompt || 'Toque em um item da esquerda e depois no seu par da direita.'}
      </p>
      <div className="grid grid-cols-2 gap-3 sm:gap-5 max-w-lg mx-auto">
        <div className="space-y-2.5">
          {items.map((val, i) => {
            const isMatched = matched.includes(val);
            const isSel = selectedLeft === val;
            return (
              <button
                key={`L-${val}`}
                type="button"
                disabled={isMatched}
                onClick={() => {
                  foxAudio.play('click');
                  if (voiceEnabled) speakPtBr(val, species, true, 0.8);
                  setSelectedLeft(val);
                }}
                aria-label={`Item ${i + 1}: ${val}`}
                className={`w-full min-h-[52px] px-3 py-2 rounded-2xl border-2 font-bold text-xs sm:text-sm flex items-center justify-between gap-2 cursor-pointer ${
                  isMatched
                    ? 'bg-[#E4F8F5] border-[#21B8A8] text-[#155B52]'
                    : isSel
                      ? 'bg-[#3978F6] border-[#2563EB] text-white'
                      : 'bg-white border-[#CFE0DC] text-[#123F46] hover:border-[#3978F6]'
                }`}
              >
                <span className="truncate">{val}</span>
                {isMatched ? <Check className="w-4 h-4 shrink-0" /> : <Sparkles className="w-3.5 h-3.5 opacity-60 shrink-0" />}
              </button>
            );
          })}
        </div>
        <div className="space-y-2.5">
          {rightPool.map((val) => {
            const isMatched = matched.includes(val);
            const isHint = hintTarget === val;
            return (
              <button
                key={`R-${val}`}
                type="button"
                disabled={isMatched}
                onClick={() => {
                  if (!selectedLeft || doneRef.current) return;
                  if (selectedLeft === val) {
                    foxAudio.play('sorter_fit');
                    const next = [...matched, val];
                    setMatched(next);
                    setSelectedLeft(null);
                    callbacks.onProgress(next.length, items.length);
                    if (next.length >= items.length) {
                      doneRef.current = true;
                      callbacks.onCorrect('Todos os pares associados!');
                      window.setTimeout(() => callbacks.onFinish(items.length, items.length), 500);
                    } else {
                      callbacks.onCorrect(`${pickEncouragement(species)} Par "${val}" unido!`);
                    }
                  } else {
                    foxAudio.play('retry');
                    callbacks.onMistake('Esse par é diferente. Confira o nome e tente de novo!');
                  }
                }}
                aria-label={`Par: ${val}`}
                className={`w-full min-h-[52px] px-3 py-2 rounded-2xl border-2 font-bold text-xs sm:text-sm cursor-pointer ${
                  isMatched
                    ? 'bg-[#E4F8F5] border-[#21B8A8] text-[#155B52]'
                    : isHint
                      ? 'bg-[#FFF6D6] border-[#FF9848] ring-4 ring-[#FF9848]/40 text-[#123F46]'
                      : 'bg-[#F7FBFA] border-[#CFE0DC] text-[#123F46] hover:border-[#21B8A8]'
                }`}
              >
                {val}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. LINGUAGEM E PALAVRAS (MONTAR PALAVRA/SÍLABAS, LETRA-SOM, RIMAS, FRASES)
 * ============================================================================ */
export function LanguagePlayEngine({
  activity,
  species,
  hintSignal,
  callbacks,
}: GameEngineProps) {
  const answer = activity.content?.answer?.trim() || '';
  const items = (activity.content?.items || []).filter(Boolean);
  const isBuild = activity.content?.format === 'build' && answer.length > 0;

  const [tiles, setTiles] = useState<{ id: number; text: string }[]>([]);
  const [built, setBuilt] = useState<{ id: number; text: string }[]>([]);
  const [hintText, setHintText] = useState<string | null>(null);
  const doneRef = useRef(false);

  useEffect(() => {
    const cleanTarget = cleanWordToken(answer);
    const source =
      items.length >= 2
        ? items.map((text, id) => ({ id, text }))
        : cleanTarget.split('').map((text, id) => ({ id, text }));
    setTiles(shuffleArray(source));
    setBuilt([]);
    setHintText(null);
    doneRef.current = false;
    callbacks.onProgress(0, 1);
  }, [activity.id, answer, items.join('|')]);

  useEffect(() => {
    if (hintSignal <= 0) return;
    if (isBuild) {
      const targetClean = cleanWordToken(answer);
      const nextPart = targetClean.slice(0, Math.max(1, built.map((b) => cleanWordToken(b.text)).join('').length + 1));
      setHintText(nextPart);
      callbacks.onHintUsed(1, `A palavra começa assim: "${nextPart}..."`);
    } else if (answer) {
      setHintText(answer);
      callbacks.onHintUsed(1, `Ouça o som inicial e observe: "${answer}".`);
    }
    window.setTimeout(() => setHintText(null), 2600);
  }, [hintSignal]);

  if (isBuild) {
    const builtStr = built.map((b) => b.text).join('');
    const checkMatch = (nextBuilt: { id: number; text: string }[]) => {
      const candidate = cleanWordToken(nextBuilt.map((b) => b.text).join(''));
      const target = cleanWordToken(answer);
      if (candidate === target) {
        doneRef.current = true;
        foxAudio.play('celebrate');
        callbacks.onProgress(1, 1);
        callbacks.onCorrect(`Você montou "${answer.toUpperCase()}"!`);
        window.setTimeout(() => callbacks.onFinish(1, 1), 500);
      } else if (candidate.length >= target.length) {
        foxAudio.play('retry');
        callbacks.onMistake('Quase lá! Reorganize as peças para formar a palavra certa.');
      }
    };

    return (
      <div className="space-y-4">
        <div className="rounded-3xl bg-[#FFF0EB] border-2 border-[#FF6F61]/35 p-4 text-center space-y-2">
          <p className="font-display text-base sm:text-lg font-bold text-[#123F46]">
            {activity.content?.prompt || 'Monte a palavra com as sílabas ou letras!'}
          </p>
          <button
            type="button"
            onClick={() => speakPtBr(activity.instructions, species, true, 0.85)}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white text-xs font-bold text-[#D94A3D] border border-[#FF6F61]/30 cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5" /> Ouvir dica falada
          </button>
        </div>

        {/* Built word slot */}
        <div className="min-h-[68px] bg-white border-2 border-dashed border-[#FF6F61]/60 rounded-2xl p-3 flex flex-wrap items-center justify-center gap-2">
          {built.length === 0 ? (
            <span className="text-xs text-[#5D7B7E]">
              {hintText ? `Dica: ${hintText}...` : 'Toque nas letras/sílabas abaixo'}
            </span>
          ) : (
            built.map((t) => (
              <span
                key={t.id}
                className="px-4 py-2 rounded-xl bg-[#FF6F61] text-white font-display font-bold text-lg shadow-sm"
              >
                {t.text}
              </span>
            ))
          )}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {tiles
            .filter((t) => !built.some((b) => b.id === t.id))
            .map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  if (doneRef.current) return;
                  foxAudio.play('click');
                  speakPtBr(t.text, species, true, 0.75);
                  const next = [...built, t];
                  setBuilt(next);
                  checkMatch(next);
                }}
                aria-label={`Adicionar ${t.text}`}
                className="min-w-[54px] min-h-[54px] px-4 py-2 rounded-2xl bg-white border-2 border-[#CFE0DC] hover:border-[#FF6F61] font-display font-bold text-lg text-[#123F46] shadow-sm cursor-pointer"
              >
                {t.text}
              </button>
            ))}
          {built.length > 0 && (
            <button
              type="button"
              onClick={() => setBuilt((prev) => prev.slice(0, -1))}
              aria-label="Apagar última peça"
              className="min-h-[54px] px-3 py-2 rounded-2xl bg-[#EEF4F2] border border-[#CFE0DC] text-[#385558] hover:text-[#123F46] inline-flex items-center gap-1 text-xs font-bold cursor-pointer"
            >
              <Delete className="w-4 h-4" /> Voltar
            </button>
          )}
        </div>
        {builtStr && <p className="text-[11px] text-center text-[#5D7B7E]">Formado: <strong>{builtStr}</strong></p>}
      </div>
    );
  }

  // Choice / letter-sound / rhyme / sentence mode
  const options = items.length > 0 ? items : [answer || 'Sim'];
  return (
    <div className="space-y-4">
      <div className="rounded-3xl bg-[#FFF0EB] border-2 border-[#FF6F61]/35 p-5 text-center space-y-2">
        <p className="font-display text-base sm:text-xl font-bold text-[#123F46]">
          {activity.content?.prompt || activity.instructions}
        </p>
        <button
          type="button"
          onClick={() => speakPtBr(activity.content?.prompt || activity.instructions, species, true, 0.85)}
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white text-xs font-bold text-[#D94A3D] border border-[#FF6F61]/30 cursor-pointer"
        >
          <Volume2 className="w-3.5 h-3.5" /> Ouvir pergunta
        </button>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {options.map((opt) => {
          const isHint = hintText === opt;
          return (
            <button
              key={opt}
              type="button"
              onClick={() => {
                if (doneRef.current) return;
                if (!answer || opt.toLowerCase() === answer.toLowerCase()) {
                  doneRef.current = true;
                  foxAudio.play('celebrate');
                  callbacks.onProgress(1, 1);
                  callbacks.onCorrect(`${pickEncouragement(species)} "${opt}" está certinho!`);
                  window.setTimeout(() => callbacks.onFinish(1, 1), 500);
                } else {
                  foxAudio.play('retry');
                  callbacks.onMistake('Tente falar a palavra em voz alta e escolha outra opção!');
                }
              }}
              aria-label={`Escolher ${opt}`}
              className={`min-h-[60px] px-4 py-3 rounded-2xl border-2 font-display font-bold text-base transition-all cursor-pointer ${
                isHint
                  ? 'bg-[#FFF6D6] border-[#FF9848] ring-4 ring-[#FF9848]/40 text-[#123F46]'
                  : 'bg-white border-[#CFE0DC] text-[#123F46] hover:border-[#FF6F61]'
              }`}
            >
              {opt}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================================
 * 4. MATEMÁTICA VISUAL (CONTAGEM, ADIÇÃO/SUBTRAÇÃO, SEQUÊNCIAS NUMÉRICAS)
 * ============================================================================ */
export function MathVisualEngine({
  activity,
  species,
  hintSignal,
  callbacks,
}: GameEngineProps) {
  const answer = activity.content?.answer?.trim() || '';
  const options = (activity.content?.items || []).filter(Boolean);
  const [hintVal, setHintVal] = useState<string | null>(null);
  const doneRef = useRef(false);

  // Extract visual count cue from prompt (e.g. "3 + 4" or answer "4")
  const visualGroups = useMemo<number[]>(() => {
    const prompt = activity.content?.prompt || '';
    const addMatch = prompt.match(/(\d+)\s*\+\s*(\d+)/);
    if (addMatch) return [Math.min(10, Number(addMatch[1])), Math.min(10, Number(addMatch[2]))];
    const numAns = Number(answer);
    if (Number.isFinite(numAns) && numAns > 0 && numAns <= 12 && !prompt.includes(',')) {
      return [numAns];
    }
    return [];
  }, [activity.content?.prompt, answer]);

  useEffect(() => {
    setHintVal(null);
    doneRef.current = false;
    callbacks.onProgress(0, 1);
  }, [activity.id]);

  useEffect(() => {
    if (hintSignal <= 0) return;
    if (answer) {
      setHintVal(answer);
      callbacks.onHintUsed(1, `Conte os círculos com calma! A resposta está perto de ${answer}.`);
      window.setTimeout(() => setHintVal(null), 2400);
    }
  }, [hintSignal]);

  return (
    <div className="space-y-4">
      <div className="rounded-3xl bg-[#EFF6FF] border-2 border-[#3978F6]/35 p-5 text-center space-y-3">
        <p className="font-display text-base sm:text-xl font-bold text-[#123F46]">
          {activity.content?.prompt || activity.instructions}
        </p>

        {visualGroups.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-4 pt-1">
            {visualGroups.map((count, gIdx) => (
              <div key={gIdx} className="inline-flex items-center gap-3">
                {gIdx > 0 && (
                  <span className="font-display text-2xl font-bold text-[#2563EB]">+</span>
                )}
                <div className="flex flex-wrap items-center justify-center gap-2 max-w-[180px] p-2.5 rounded-2xl bg-white border border-[#CFE0DC]">
                  {Array.from({ length: count }).map((_, i) => (
                    <span
                      key={i}
                      className="w-6 h-6 rounded-full shadow-xs border-2 border-white"
                      style={{ backgroundColor: gIdx === 0 ? '#FF6F61' : '#21B8A8' }}
                      aria-hidden="true"
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {(options.length > 0 ? options : [answer || '1']).map((opt) => {
          const isHint = hintVal === opt;
          return (
            <button
              key={opt}
              type="button"
              onClick={() => {
                if (doneRef.current) return;
                if (!answer || opt.toLowerCase() === answer.toLowerCase()) {
                  doneRef.current = true;
                  foxAudio.play('celebrate');
                  callbacks.onProgress(1, 1);
                  callbacks.onCorrect(`${pickEncouragement(species)} Resposta certa: ${opt}!`);
                  window.setTimeout(() => callbacks.onFinish(1, 1), 500);
                } else {
                  foxAudio.play('retry');
                  callbacks.onMistake('Conte os pontinhos um a um e tente novamente!');
                }
              }}
              aria-label={`Número ou resposta ${opt}`}
              className={`min-h-[60px] px-4 py-3 rounded-2xl border-2 font-display font-bold text-lg transition-all cursor-pointer ${
                isHint
                  ? 'bg-[#FFF6D6] border-[#FF9848] ring-4 ring-[#FF9848]/40 text-[#123F46]'
                  : 'bg-white border-[#CFE0DC] text-[#123F46] hover:border-[#3978F6]'
              }`}
            >
              {opt}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================================
 * 5. RACIOCÍNIO LÓGICO (CLASSIFICAÇÃO / CAUSA-EFEITO / PROBLEMAS)
 * ============================================================================ */
export function LogicClassifyEngine({
  activity,
  species,
  hintSignal,
  callbacks,
}: GameEngineProps) {
  const answer = activity.content?.answer?.trim() || '';
  const options = (activity.content?.items || []).filter(Boolean);
  const [hintVal, setHintVal] = useState<string | null>(null);
  const doneRef = useRef(false);

  useEffect(() => {
    setHintVal(null);
    doneRef.current = false;
    callbacks.onProgress(0, 1);
  }, [activity.id]);

  useEffect(() => {
    if (hintSignal <= 0) return;
    if (answer) {
      setHintVal(answer);
      callbacks.onHintUsed(1, `Pense na regra lógica: "${answer}" faz mais sentido aqui.`);
      window.setTimeout(() => setHintVal(null), 2400);
    }
  }, [hintSignal]);

  return (
    <div className="space-y-4">
      <div className="rounded-3xl bg-[#E4F8F5] border-2 border-[#21B8A8]/40 p-5 text-center space-y-1.5">
        <HelpCircle className="w-7 h-7 text-[#155B52] mx-auto" />
        <p className="font-display text-base sm:text-xl font-bold text-[#123F46]">
          {activity.content?.prompt || activity.instructions}
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {(options.length > 0 ? options : [answer || 'Confirmar']).map((opt) => {
          const isHint = hintVal === opt;
          return (
            <button
              key={opt}
              type="button"
              onClick={() => {
                if (doneRef.current) return;
                if (!answer || opt.toLowerCase() === answer.toLowerCase()) {
                  doneRef.current = true;
                  foxAudio.play('discover');
                  callbacks.onProgress(1, 1);
                  callbacks.onCorrect(`${pickEncouragement(species)} Excelente lógica!`);
                  window.setTimeout(() => callbacks.onFinish(1, 1), 500);
                } else {
                  foxAudio.play('retry');
                  callbacks.onMistake('Compare as características de cada opção com calma.');
                }
              }}
              aria-label={`Opção lógica: ${opt}`}
              className={`min-h-[58px] px-4 py-3 rounded-2xl border-2 font-bold text-sm text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                isHint
                  ? 'bg-[#FFF6D6] border-[#FF9848] ring-4 ring-[#FF9848]/40 text-[#123F46]'
                  : 'bg-white border-[#CFE0DC] text-[#123F46] hover:border-[#21B8A8]'
              }`}
            >
              <span>{opt}</span>
              <ArrowRight className="w-4 h-4 text-[#21B8A8] shrink-0" />
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================================
 * 6. SOCIOEMOCIONAL (EMOÇÕES EM SVG PURO, DECISÃO, ROTINAS)
 * ============================================================================ */
function EmotionBadgeSvg({ mood }: { mood: 'happy' | 'calm' | 'sad' | 'curious' }) {
  const color =
    mood === 'happy'
      ? '#65A30D'
      : mood === 'calm'
        ? '#21B8A8'
        : mood === 'curious'
          ? '#3978F6'
          : '#9670E8';
  const mouthPath =
    mood === 'happy'
      ? 'M18 31 Q24 38 30 31'
      : mood === 'calm'
        ? 'M19 32 Q24 35 29 32'
        : mood === 'curious'
          ? 'M21 32 Q24 30 27 32'
          : 'M18 34 Q24 29 30 34';
  return (
    <svg viewBox="0 0 48 48" className="w-16 h-16 mx-auto" aria-hidden="true">
      <circle cx="24" cy="24" r="21" fill={color} fillOpacity="0.16" stroke={color} strokeWidth="2.8" />
      <circle cx="17" cy="20" r="2.6" fill={color} />
      <circle cx="31" cy="20" r="2.6" fill={color} />
      <path d={mouthPath} stroke={color} strokeWidth="2.8" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function SocioemotionalEngine({
  activity,
  species,
  hintSignal,
  callbacks,
}: GameEngineProps) {
  const answer = activity.content?.answer?.trim() || '';
  const options = (activity.content?.items || []).filter(Boolean);
  const [hintVal, setHintVal] = useState<string | null>(null);
  const doneRef = useRef(false);

  const mood: 'happy' | 'calm' | 'sad' | 'curious' = activity.skillArea.toLowerCase().includes('conflito')
    ? 'curious'
    : activity.skillArea.toLowerCase().includes('rotina')
      ? 'calm'
      : 'happy';

  useEffect(() => {
    setHintVal(null);
    doneRef.current = false;
    callbacks.onProgress(0, 1);
  }, [activity.id]);

  useEffect(() => {
    if (hintSignal <= 0) return;
    if (answer) {
      setHintVal(answer);
      callbacks.onHintUsed(1, `Pense no que faz todos se sentirem bem e acolhidos.`);
      window.setTimeout(() => setHintVal(null), 2400);
    }
  }, [hintSignal]);

  return (
    <div className="space-y-4">
      <div className="rounded-3xl bg-[#F4FCE3] border-2 border-[#A8D94D] p-5 text-center space-y-2.5">
        <EmotionBadgeSvg mood={mood} />
        <p className="font-display text-base sm:text-xl font-bold text-[#123F46]">
          {activity.content?.prompt || activity.instructions}
        </p>
      </div>
      <div className="grid grid-cols-1 gap-2.5 max-w-lg mx-auto">
        {(options.length > 0 ? options : [answer || 'Conversar com calma']).map((opt) => {
          const isHint = hintVal === opt;
          return (
            <button
              key={opt}
              type="button"
              onClick={() => {
                if (doneRef.current) return;
                if (!answer || opt.toLowerCase() === answer.toLowerCase()) {
                  doneRef.current = true;
                  foxAudio.play('plush_hug');
                  callbacks.onProgress(1, 1);
                  callbacks.onCorrect(`${pickEncouragement(species)} Que escolha gentil!`);
                  window.setTimeout(() => callbacks.onFinish(1, 1), 500);
                } else {
                  foxAudio.play('retry');
                  callbacks.onMistake('Como o amigo se sentiria com essa escolha? Vamos tentar outra!');
                }
              }}
              aria-label={`Escolha socioemocional: ${opt}`}
              className={`min-h-[54px] px-4 py-3 rounded-2xl border-2 font-bold text-sm flex items-center justify-between gap-2 transition-all cursor-pointer ${
                isHint
                  ? 'bg-[#FFF6D6] border-[#FF9848] ring-4 ring-[#FF9848]/40 text-[#123F46]'
                  : 'bg-white border-[#CFE0DC] text-[#123F46] hover:border-[#65A30D]'
              }`}
            >
              <span>{opt}</span>
              <Heart className="w-4 h-4 text-[#65A30D] shrink-0" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
