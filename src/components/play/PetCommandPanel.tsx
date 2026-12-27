import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Send, Volume2, VolumeX } from 'lucide-react';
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
  | 'play-invite'
  | 'go-bath'
  | 'go-eat'
  | 'go-drink'
  | 'go-forest'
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

const QUICK_CHIPS: { label: string; cmd: PetCommand }[] = [
  { label: 'Pegue a bola', cmd: 'fetch-ball' },
  { label: 'Pule no lago', cmd: 'jump-water' },
  { label: 'Venha aqui', cmd: 'come-here' },
  { label: 'Vamos brincar', cmd: 'play-invite' },
  { label: 'Tome banho', cmd: 'go-bath' },
  { label: 'Coma', cmd: 'go-eat' },
  { label: 'Beba água', cmd: 'go-drink' },
  { label: 'Vá dormir', cmd: 'rest' },
  { label: 'Dance', cmd: 'dance' },
  { label: 'Sente', cmd: 'sit' },
  { label: 'Levante', cmd: 'stand' },
  { label: 'Vamos passear', cmd: 'go-forest' },
];

export function PetCommandPanel({
  species,
  voiceReplyEnabled = false,
  onToggleVoiceReply,
  onCommand,
}: {
  species: PetSpecies;
  voiceReplyEnabled?: boolean;
  onToggleVoiceReply?: () => void;
  onCommand: (command: PetCommand) => void;
}) {
  const [phrase, setPhrase] = useState('');
  const [listening, setListening] = useState(false);
  const [message, setMessage] = useState('Fale, toque em um comando rápido ou escreva para o mascote.');
  const recognitionRef = useRef<RecognitionInstance | null>(null);
  useEffect(() => () => recognitionRef.current?.stop(), []);

  const dispatchCommand = (command: PetCommand) => {
    foxAudio.setSpecies(species);
    const lines: Record<PetCommand, string> = {
      'fetch-ball': 'Indo buscar e trazer a bola!',
      'jump-water': 'Correndo até o lago para pular! Splash!',
      jump: 'Olha meu salto!',
      dance: 'Vamos dançar juntos!',
      rest: 'Indo para o quarto descansar.',
      'come-here': 'Estou chegando pertinho!',
      sit: 'Sentadinho e atento!',
      lie: 'Deitando bem confortável.',
      stand: 'Levantando e pronto!',
      stretch: 'Espreguiçando devagarinho!',
      sniff: 'Farejando novidades!',
      observe: 'Observando tudo ao redor!',
      pet: 'Adorei o carinho!',
      wake: 'Bom dia! Acordei!',
      'play-invite': 'Eba! Vamos brincar juntos!',
      'go-bath': 'Indo ao banheiro esperar o banho com sabonete e chuveiro!',
      'go-eat': 'Indo para a cozinha perto da tigela!',
      'go-drink': 'Indo para a cozinha beber água fresca!',
      'go-forest': 'Vamos passear pela floresta!',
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

  const runCommand = (raw: string) => {
    const text = normalize(raw);
    if (!text) return;
    let command: PetCommand | null = null;
    if (/(beba|beber|agua fresca|tomar agua)/.test(text)) command = 'go-drink';
    else if (/(tome banho|tomar banho|banho|banheiro|sabonete|esponja|xixi|coco)/.test(text)) command = 'go-bath';
    else if (/(coma|comer|fome|lanche|comida|fruta|cozinha)/.test(text)) command = 'go-eat';
    else if (/(pegue a bola|traga a bola|bola|buscar|busque|pegar|jogar)/.test(text)) command = 'fetch-ball';
    else if (/(pule no lago|lago|riacho|mergulh)/.test(text)) command = 'jump-water';
    else if (/(vamos passear|passear|floresta|arvore|mata)/.test(text)) command = 'go-forest';
    else if (/(vamos brincar|brincar|minijogo|jogo)/.test(text)) command = 'play-invite';
    else if (/(va dormir|dormir|dorme|descansa|descansar|sono)/.test(text)) command = 'rest';
    else if (/(saude|laboratorio|pocao|termometro|espirro)/.test(text)) command = 'room-health';
    else if (/(closet|roupa|acessorio|espelho|trocar|chapeu|oculos)/.test(text)) command = 'room-closet';
    else if (/(quarto|cama)/.test(text)) command = 'room-bedroom';
    else if (/(sala)/.test(text)) command = 'room-living';
    else if (/(acorda|acordar)/.test(text)) command = 'wake';
    else if (/(levante|levanta|levantar)/.test(text)) command = 'stand';
    else if (/(deita|deitar)/.test(text)) command = 'lie';
    else if (/(sente|senta|sentar)/.test(text)) command = 'sit';
    else if (/(espreguica|espreguicar|estica)/.test(text)) command = 'stretch';
    else if (/(fareja|farejar|cheira|cheirar)/.test(text)) command = 'sniff';
    else if (/(observa|observar|olha|olhar)/.test(text)) command = 'observe';
    else if (/(carinho|abraco|afago)/.test(text)) command = 'pet';
    else if (/(pule|pular|salte|salta)/.test(text)) command = 'jump';
    else if (/(dance|danca|dancinha)/.test(text)) command = 'dance';
    else if (/(venha aqui|vem|venha|aqui|chegue perto)/.test(text)) command = 'come-here';

    if (!command) {
      setMessage('Tente: "Pegue a bola", "Pule no lago", "Tome banho", "Coma", "Beba água" ou "Dance".');
      return;
    }
    dispatchCommand(command);
  };

  const startListening = () => {
    const w = window as unknown as {
      SpeechRecognition?: RecognitionConstructor;
      webkitSpeechRecognition?: RecognitionConstructor;
    };
    const Constructor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Constructor) {
      setMessage('Voz não disponível neste navegador. Use o campo ou os botões rápidos abaixo.');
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
    <div className="rounded-2xl border-2 border-[#B8DCD6] bg-white p-3 shadow-xs space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <input
          value={phrase}
          onChange={(event) => setPhrase(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') runCommand(phrase);
          }}
          placeholder="Ex.: Pegue a bola, Pule no lago, Tome banho, Vá dormir…"
          aria-label="Comando para o mascote"
          className="min-h-[44px] min-w-0 flex-1 rounded-xl border-2 border-[#CFE0DC] bg-[#F3F6F4] px-3 text-sm font-medium text-[#123F46] focus:border-[#21B8A8] focus:bg-white focus:outline-none"
        />
        <button
          type="button"
          onClick={() => runCommand(phrase)}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#123F46] to-[#21B8A8] px-3.5 text-xs font-bold text-white cursor-pointer"
        >
          <Send className="h-4 w-4" />
          Enviar
        </button>
        <button
          type="button"
          onClick={listening ? () => recognitionRef.current?.stop() : startListening}
          className={
            listening
              ? 'inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#FF6F61] px-3.5 text-xs font-bold text-white cursor-pointer'
              : 'inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#FFD34E] hover:bg-[#ffdc6a] px-3.5 text-xs font-bold text-[#123F46] cursor-pointer'
          }
        >
          {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          {listening ? 'Parar' : 'Falar'}
        </button>
        {onToggleVoiceReply && (
          <button
            type="button"
            onClick={onToggleVoiceReply}
            title={voiceReplyEnabled ? 'Desativar resposta falada' : 'Ativar resposta falada (pt-BR)'}
            aria-label="Alternar resposta falada"
            className={`inline-flex min-h-[44px] items-center gap-1 rounded-xl border-2 px-3 text-xs font-bold cursor-pointer ${
              voiceReplyEnabled
                ? 'border-[#21B8A8] bg-[#E4F8F5] text-[#123F46]'
                : 'border-[#DCE8E6] bg-[#F3F6F4] text-[#5A7679]'
            }`}
          >
            {voiceReplyEnabled ? <Volume2 className="h-4 w-4 text-[#155B52]" /> : <VolumeX className="h-4 w-4" />}
            <span className="hidden sm:inline">Voz</span>
          </button>
        )}
      </div>

      {/* Quick command chips (touch >= 44px) */}
      <div className="flex items-center gap-1.5 overflow-x-auto saluve-scroll-x pb-0.5">
        {QUICK_CHIPS.map((chip) => (
          <button
            key={chip.cmd}
            type="button"
            onClick={() => dispatchCommand(chip.cmd)}
            className="shrink-0 min-h-[38px] rounded-xl border border-[#CFE0DC] bg-[#F3F6F4] hover:border-[#21B8A8] hover:bg-[#E7F9F5] px-2.5 text-[11px] font-bold text-[#123F46] whitespace-nowrap cursor-pointer"
          >
            {chip.label}
          </button>
        ))}
      </div>

      <p aria-live="polite" className="text-xs font-semibold text-[#155B52]">
        {message}
      </p>
    </div>
  );
}
