import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Send } from 'lucide-react';
import type { PetSpecies } from '../../types/saluve';
import { foxAudio } from '../../lib/foxAudio';

export type PetCommand = 'fetch-ball' | 'jump-water' | 'jump' | 'dance' | 'rest' | 'come-here';
type RecognitionResult = { results: ArrayLike<ArrayLike<{ transcript: string }>> };
type RecognitionInstance = {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((event: RecognitionResult) => void) | null;
  onerror: (() => void) | null; onend: (() => void) | null;
  start: () => void; stop: () => void;
};
type RecognitionConstructor = new () => RecognitionInstance;

function normalize(value: string) {
  return value.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

export function PetCommandPanel({ species, onCommand }: { species: PetSpecies; onCommand: (command: PetCommand) => void }) {
  const [phrase, setPhrase] = useState('');
  const [listening, setListening] = useState(false);
  const [message, setMessage] = useState('Fale ou escreva um comando para brincar comigo.');
  const recognitionRef = useRef<RecognitionInstance | null>(null);
  useEffect(() => () => recognitionRef.current?.stop(), []);

  const runCommand = (raw: string) => {
    const text = normalize(raw);
    let command: PetCommand | null = null;
    if (/(bola|buscar|busque|pegue|pegar|jogar)/.test(text)) command = 'fetch-ball';
    else if (/(lago|riacho|agua|mergulh)/.test(text)) command = 'jump-water';
    else if (/(pule|pular|salte|salta)/.test(text)) command = 'jump';
    else if (/(dance|danca|dancinha)/.test(text)) command = 'dance';
    else if (/(descansa|descansar|dorme|dormir|deita)/.test(text)) command = 'rest';
    else if (/(vem|venha|aqui|chegue perto)/.test(text)) command = 'come-here';
    if (!command) { setMessage('Não entendi. Tente “pegue a bola” ou “pule no lago”.'); return; }

    foxAudio.setSpecies(species === 'rabbit' ? 'rabbit' : 'fox');
    const sounds: Record<PetCommand, 'run' | 'jump' | 'play' | 'sleep' | 'chirp'> = {
      'fetch-ball': 'run', 'jump-water': 'jump', jump: 'jump', dance: 'play', rest: 'sleep', 'come-here': 'chirp'
    };
    foxAudio.play(sounds[command]);
    if (command === 'jump-water') window.setTimeout(() => foxAudio.play('water'), 650);
    const lines: Record<PetCommand, string> = {
      'fetch-ball': 'Oba! Vou buscar a bola e trazer de volta!',
      'jump-water': 'Preparar… vou pular no lago! Splash!',
      jump: 'Olha meu salto!', dance: 'Vamos dançar juntos!',
      rest: 'Vou procurar um cantinho para descansar.',
      'come-here': 'Estou chegando! Aqui estou!'
    };
    setMessage(lines[command]);
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(lines[command]);
      utterance.lang = 'pt-BR'; utterance.rate = 0.94; utterance.pitch = species === 'bird' ? 1.2 : 1.05;
      window.speechSynthesis.cancel(); window.speechSynthesis.speak(utterance);
    }
    setPhrase('');
    onCommand(command);
  };

  const startListening = () => {
    const w = window as unknown as { SpeechRecognition?: RecognitionConstructor; webkitSpeechRecognition?: RecognitionConstructor };
    const Constructor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Constructor) { setMessage('Microfone por voz não disponível neste navegador. Escreva o comando.'); return; }
    try {
      recognitionRef.current?.stop();
      const recognition = new Constructor();
      recognition.lang = 'pt-BR'; recognition.continuous = false; recognition.interimResults = false;
      recognition.onresult = (event) => runCommand(event.results[0]?.[0]?.transcript || '');
      recognition.onerror = () => { setListening(false); setMessage('Não consegui ouvir. Verifique a permissão do microfone.'); };
      recognition.onend = () => setListening(false);
      recognitionRef.current = recognition; setListening(true); setMessage('Estou ouvindo…'); recognition.start();
    } catch { setListening(false); setMessage('Não consegui ativar o microfone.'); }
  };

  return <div className="rounded-2xl border border-[#BFD8D0] bg-white p-3 shadow-sm space-y-2">
    <div className="flex flex-wrap items-center gap-2">
      <input value={phrase} onChange={(event) => setPhrase(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') runCommand(phrase); }} placeholder="Ex.: pegue a bola / pule no lago" aria-label="Comando para o mascote" className="min-h-11 min-w-0 flex-1 rounded-xl border border-[#D5E2DB] px-3 text-sm text-[#244A43]" />
      <button type="button" onClick={() => runCommand(phrase)} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#174D45] px-3 text-xs font-bold text-white"><Send className="h-4 w-4" />Enviar</button>
      <button type="button" onClick={listening ? () => recognitionRef.current?.stop() : startListening} className={listening ? 'inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#B93E49] px-3 text-xs font-bold text-white' : 'inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#E6F4EE] px-3 text-xs font-bold text-[#174D45]'}>{listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}{listening ? 'Parar' : 'Falar'}</button>
    </div>
    <p aria-live="polite" className="text-xs font-medium text-[#47665C]">{message}</p>
    <p className="text-[11px] text-[#71857D]">Comandos: pegar a bola, pular no lago, pular, dançar, descansar e vir até você.</p>
  </div>;
}
