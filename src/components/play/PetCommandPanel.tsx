import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Send } from 'lucide-react';
import type { PetSpecies } from '../../types/saluve';
import { foxAudio } from '../../lib/foxAudio';

export type PetCommand =
  | 'fetch-ball'
  | 'jump-water'
  | 'jump'
  | 'dance'
  | 'rest'
  | 'come-here'
  | 'sit'
  | 'lie'
  | 'stand'
  | 'stretch'
  | 'sniff'
  | 'observe'
  | 'pet'
  | 'wake'
  | 'room-kitchen'
  | 'room-bathroom'
  | 'room-bedroom'
  | 'room-health'
  | 'room-closet'
  | 'room-forest'
  | 'room-gameroom'
  | 'room-living';

type RecognitionResult = { results: ArrayLike<ArrayLike<{ transcript: string }>> };
type RecognitionInstance = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: RecognitionResult) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};
type RecognitionConstructor = new () => RecognitionInstance;

function normalize(value: string) {
  return value.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

export function PetCommandPanel({
  species,
  onCommand,
}: {
  species: PetSpecies;
  onCommand: (command: PetCommand) => void;
}) {
  const [phrase, setPhrase] = useState('');
  const [listening, setListening] = useState(false);
  const [message, setMessage] = useState('Fale ou escreva um comando para interagir com o mascote.');
  const recognitionRef = useRef<RecognitionInstance | null>(null);
  useEffect(() => () => recognitionRef.current?.stop(), []);

  const runCommand = (raw: string) => {
    const text = normalize(raw);
    if (!text) return;
    let command: PetCommand | null = null;
    if (/(bola|buscar|busque|pegue|pegar|jogar)/.test(text)) command = 'fetch-ball';
    else if (/(lago|riacho|mergulh)/.test(text)) command = 'jump-water';
    else if (/(cozinha|comer|fome|lanche|comida|fruta|agua)/.test(text)) command = 'room-kitchen';
    else if (/(banheiro|banho|limpar|sabonete|esponja|xixi|coco)/.test(text)) command = 'room-bathroom';
    else if (/(saude|laboratorio|pocao|remedio|medico|doente|espirro|termometro)/.test(text)) command = 'room-health';
    else if (/(quarto|cama)/.test(text)) command = 'room-bedroom';
    else if (/(closet|roupa|acessorio|espelho|trocar)/.test(text)) command = 'room-closet';
    else if (/(floresta|arvore|mata)/.test(text)) command = 'room-forest';
    else if (/(jogo|minijogo|brincar)/.test(text)) command = 'room-gameroom';
    else if (/(sala)/.test(text)) command = 'room-living';
    else if (/(acorda|acordar|levanta|levantar)/.test(text)) command = 'wake';
    else if (/(dorme|dormir|descansa|descansar|sono)/.test(text)) command = 'rest';
    else if (/(deita|deitar)/.test(text)) command = 'lie';
    else if (/(senta|sentar)/.test(text)) command = 'sit';
    else if (/(espreguica|espreguicar|estica)/.test(text)) command = 'stretch';
    else if (/(fareja|farejar|cheira|cheirar)/.test(text)) command = 'sniff';
    else if (/(observa|observar|olha|olhar)/.test(text)) command = 'observe';
    else if (/(carinho|abraco|afago)/.test(text)) command = 'pet';
    else if (/(pule|pular|salte|salta)/.test(text)) command = 'jump';
    else if (/(dance|danca|dancinha)/.test(text)) command = 'dance';
    else if (/(vem|venha|aqui|chegue perto)/.test(text)) command = 'come-here';

    if (!command) {
      setMessage('Não entendi. Tente "pegue a bola", "cozinha", "banho", "dormir" ou "dançar".');
      return;
    }

    foxAudio.setSpecies(species);
    const lines: Record<PetCommand, string> = {
      'fetch-ball': 'Oba! Vou buscar a bola!',
      'jump-water': 'Preparar… splash no riacho!',
      jump: 'Olha meu salto!',
      dance: 'Vamos dançar juntos!',
      rest: 'Vamos para a cama descansar.',
      'come-here': 'Estou chegando pertinho!',
      sit: 'Sentadinho e atento!',
      lie: 'Deitando bem confortável.',
      stand: 'Em pé e pronto!',
      stretch: 'Espreguiçando devagarinho!',
      sniff: 'Farejando novidades!',
      observe: 'Observando tudo ao redor!',
      pet: 'Adorei o carinho!',
      wake: 'Bom dia! Acordei!',
      'room-kitchen': 'Indo para a cozinha!',
      'room-bathroom': 'Indo para o banheiro!',
      'room-bedroom': 'Indo para o quarto!',
      'room-health': 'Indo para o laboratório de saúde!',
      'room-closet': 'Indo para o closet!',
      'room-forest': 'Indo explorar a floresta!',
      'room-gameroom': 'Indo para a sala de jogos!',
      'room-living': 'Voltando para a sala!',
    };
    setMessage(lines[command]);
    setPhrase('');
    onCommand(command);
  };

  const startListening = () => {
    const w = window as unknown as {
      SpeechRecognition?: RecognitionConstructor;
      webkitSpeechRecognition?: RecognitionConstructor;
    };
    const Constructor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Constructor) {
      setMessage('Microfone não disponível neste navegador. Escreva o comando ao lado.');
      return;
    }
    try {
      recognitionRef.current?.stop();
      const recognition = new Constructor();
      recognition.lang = 'pt-BR';
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.onresult = (event) => runCommand(event.results[0]?.[0]?.transcript || '');
      recognition.onerror = () => {
        setListening(false);
        setMessage('Não consegui ouvir. Verifique a permissão do microfone.');
      };
      recognition.onend = () => setListening(false);
      recognitionRef.current = recognition;
      setListening(true);
      setMessage('Estou ouvindo…');
      recognition.start();
    } catch {
      setListening(false);
      setMessage('Não consegui ativar o microfone.');
    }
  };

  return (
    <div className="rounded-2xl border-2 border-[#B8DCD6] bg-white p-3 shadow-xs space-y-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <input
          value={phrase}
          onChange={(event) => setPhrase(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') runCommand(phrase);
          }}
          placeholder="Ex.: cozinha, banho, dormir, pegue a bola, dançar…"
          aria-label="Comando para o mascote"
          className="min-h-[42px] min-w-0 flex-1 rounded-xl border-2 border-[#CFE0DC] bg-[#F3F6F4] px-3 text-sm font-medium text-[#123F46] focus:border-[#21B8A8] focus:bg-white focus:outline-none"
        />
        <button
          type="button"
          onClick={() => runCommand(phrase)}
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#123F46] to-[#21B8A8] px-4 text-xs font-bold text-white cursor-pointer"
        >
          <Send className="h-4 w-4" />
          Enviar
        </button>
        <button
          type="button"
          onClick={listening ? () => recognitionRef.current?.stop() : startListening}
          className={
            listening
              ? 'inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#FF6F61] px-3.5 text-xs font-bold text-white cursor-pointer'
              : 'inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#FFD34E] hover:bg-[#ffdc6a] px-3.5 text-xs font-bold text-[#123F46] cursor-pointer'
          }
        >
          {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          {listening ? 'Parar' : 'Falar'}
        </button>
      </div>
      <p aria-live="polite" className="text-xs font-semibold text-[#155B52]">
        {message}
      </p>
    </div>
  );
}
