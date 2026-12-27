import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Keyboard, Loader2, Mic, MicOff, RotateCcw, Send, Square, Volume2, VolumeX } from 'lucide-react';
import {
  sendLanguageTutorTurn,
  type LanguageTutorMessage,
} from '../../lib/languageTutorService';
import type { LanguageCode } from '../../lib/languagesCurriculum';

interface LanguageConversationTutorProps {
  language: LanguageCode;
  age: number | null;
  mascotName: string;
  onBack: () => void;
}

function getRecognitionConstructor(): any {
  if (typeof window === 'undefined') return null;
  const w = window as any;
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function LanguageConversationTutor({
  language,
  age,
  mascotName,
  onBack,
}: LanguageConversationTutorProps) {
  const isEnglish = language === 'en';
  const locale = isEnglish ? 'en-US' : 'es-ES';
  const [messages, setMessages] = useState<LanguageTutorMessage[]>([
    {
      role: 'assistant',
      content: isEnglish
        ? `Hi! I'm ${mascotName}. Let's talk in English! What do you like to play?`
        : `¡Hola! Soy ${mascotName}. ¡Vamos a hablar en español! ¿A qué te gusta jugar?`,
    },
  ]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [speaking, setSpeaking] = useState(true);
  const [micConsent, setMicConsent] = useState(false);
  const [listening, setListening] = useState(false);
  const [inputMode, setInputMode] = useState<'text' | 'voice'>('text');
  const [voicePlaying, setVoicePlaying] = useState(false);
  const [error, setError] = useState('');
  const listRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, busy]);

  useEffect(() => () => {
    recognitionRef.current?.stop?.();
    if (typeof window !== 'undefined') window.speechSynthesis?.cancel();
  }, []);

  const speak = (text: string) => {
    if (!speaking || typeof window === 'undefined' || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = locale;
    utterance.rate = age !== null && age <= 6 ? 0.72 : age !== null && age <= 9 ? 0.8 : 0.9;
    utterance.onstart = () => setVoicePlaying(true);
    utterance.onend = () => setVoicePlaying(false);
    utterance.onerror = () => setVoicePlaying(false);
    window.speechSynthesis.speak(utterance);
  };

  const send = async (value = draft) => {
    const text = value.trim();
    if (!text || busy) return;
    const next = [...messages, { role: 'user' as const, content: text }];
    setMessages(next);
    setDraft('');
    setError('');
    setBusy(true);
    try {
      const reply = await sendLanguageTutorTurn(language, age, next);
      setMessages([...next, { role: 'assistant', content: reply }]);
      speak(reply);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível enviar sua mensagem.');
    } finally {
      setBusy(false);
    }
  };

  const stopSpeaking = () => { window.speechSynthesis?.cancel(); setVoicePlaying(false); };
  const lastAssistantMessage = [...messages].reverse().find((m) => m.role === 'assistant')?.content;

  const startListening = () => {
    const Recognition = getRecognitionConstructor();
    if (!micConsent) {
      setError('Peça autorização ao responsável antes de usar o microfone.');
      return;
    }
    if (!Recognition) {
      setError('O reconhecimento de voz não está disponível neste navegador. Você pode digitar sua resposta.');
      return;
    }
    recognitionRef.current?.stop?.();
    const recognition = new Recognition();
    recognition.lang = locale;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim();
      if (transcript) {
        setDraft(transcript);
        setError('');
      }
    };
    recognition.onerror = () => {
      setError('Não consegui reconhecer a fala. Tente novamente ou digite sua resposta.');
      setListening(false);
    };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    setListening(true);
    setError('');
    try {
      recognition.start();
    } catch {
      setListening(false);
      setError('O microfone não pôde ser iniciado. Verifique a permissão do navegador.');
    }
  };

  return (
    <section className="overflow-hidden rounded-3xl border border-[#CFE0DC] bg-white shadow-sm">
      <header className="flex items-center justify-between gap-3 bg-[#123F46] p-4 text-white">
        <div className="flex min-w-0 items-center gap-3">
          <button type="button" onClick={onBack} aria-label="Voltar" className="rounded-xl p-2 hover:bg-white/10">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#8DE1D5]">
              {isEnglish ? 'English conversation' : 'Conversación en español'}
            </p>
            <h3 className="truncate text-lg font-bold">Tutor de idiomas com {mascotName}</h3>
            <p className="text-xs text-white/70">Conversa aberta, com correções gentis e ajuda em português</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setSpeaking((v) => !v);
            if (speaking) stopSpeaking();
          }}
          aria-label={speaking ? 'Desativar voz' : 'Ativar voz'}
          className="rounded-xl bg-white/10 p-2"
        >
          {speaking ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
        </button>
        <button type="button" disabled={!lastAssistantMessage} onClick={() => lastAssistantMessage && speak(lastAssistantMessage)} aria-label="Ouvir a última resposta de novo" title="Ouvir de novo" className="rounded-xl bg-white/10 p-2 disabled:opacity-40"><RotateCcw className="h-5 w-5" /></button>
        {voicePlaying && (<button type="button" onClick={stopSpeaking} aria-label="Interromper a voz" title="Interromper a voz" className="rounded-xl bg-white/20 p-2"><Square className="h-5 w-5" /></button>)}
      </header>

      <div ref={listRef} className="h-[min(52vh,460px)] space-y-3 overflow-y-auto bg-[#F7FBFA] p-4">
        {messages.map((message, index) => (
          <div key={index} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed ${
              message.role === 'user'
                ? 'rounded-br-md bg-[#DDF4EF] text-[#123F46]'
                : 'rounded-bl-md border border-[#DCE9E5] bg-white text-[#203C3E]'
            }`}>
              {message.content}
              {message.role === 'assistant' && (
                <button
                  type="button"
                  onClick={() => speak(message.content)}
                  aria-label="Ouvir resposta"
                  className="ml-2 inline-flex align-middle text-[#3978F6]"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        ))}
        {busy && (
          <div className="flex items-center gap-2 text-xs font-semibold text-[#527174]">
            <Loader2 className="h-4 w-4 animate-spin" /> O tutor está pensando...
          </div>
        )}
      </div>

      <div className="space-y-3 p-4">
        <label className="flex items-start gap-2 rounded-xl border border-[#E0EAE7] bg-[#F7FBFA] p-3 text-[11px] leading-relaxed text-[#456064]">
          <input
            type="checkbox"
            checked={micConsent}
            onChange={(event) => setMicConsent(event.target.checked)}
            className="mt-0.5"
          />
          <span>Sou responsável e autorizo o uso do microfone nesta sessão. O reconhecimento de fala é fornecido pelo navegador e pode processar o áudio fora do Saluve; o Saluve envia ao tutor somente o texto reconhecido e não salva gravações.</span>
        </label>

        <div className="mb-2 flex gap-2" role="group" aria-label="Modo de resposta">
          <button type="button" aria-pressed={inputMode === 'text'} onClick={() => setInputMode('text')} className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold ${inputMode === 'text' ? 'bg-[#3978F6] text-white' : 'bg-white text-[#3978F6] border border-[#B9D2F7]'}`}><Keyboard className="h-4 w-4" /> Digitar</button>
          <button type="button" aria-pressed={inputMode === 'voice'} onClick={() => setInputMode('voice')} className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold ${inputMode === 'voice' ? 'bg-[#3978F6] text-white' : 'bg-white text-[#3978F6] border border-[#B9D2F7]'}`}><Mic className="h-4 w-4" /> Falar</button>
          {voicePlaying && <span className="self-center text-xs font-bold text-[#3978F6]">Ouvindo o tutor…</span>}
        </div>
        <div className="flex items-end gap-2">
          <button
            type="button"
            onClick={startListening}
            disabled={listening || busy || !micConsent}
            aria-label={listening ? 'Ouvindo' : 'Falar'}
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white disabled:opacity-40 ${listening ? 'bg-[#D97706] animate-pulse' : 'bg-[#3978F6]'} ${inputMode === 'voice' ? 'ring-4 ring-[#B9D2F7]' : ''}`}
          >
            {listening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
          </button>
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                void send();
              }
            }}
            rows={2}
            maxLength={800}
            placeholder={isEnglish ? 'Write or say something in English...' : 'Escreva ou fale em espanhol...'}
            className="min-h-11 max-h-28 min-w-0 flex-1 resize-y rounded-xl border border-[#CFE0DC] px-3 py-2 text-sm text-[#123F46] outline-none focus:border-[#21B8A8]"
          />
          <button
            type="button"
            onClick={() => void send()}
            disabled={!draft.trim() || busy}
            aria-label="Enviar mensagem"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#123F46] text-white disabled:opacity-40"
          >
            <Send className="h-5 w-5" />
          </button>
        </div>
        {error && <p role="alert" className="text-xs font-semibold text-[#B45309]">{error}</p>}
        <p className="text-[10px] leading-relaxed text-[#71888A]">
          A conversa não é salva no histórico do Saluve. Evite informar dados pessoais. A voz sintetizada é opcional.
        </p>
      </div>
    </section>
  );
}
