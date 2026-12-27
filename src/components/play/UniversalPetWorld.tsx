import { useEffect, useMemo, useState } from 'react';
import { ChefHat, Gamepad2, Heart, Package, Palette, Shirt, Star, Trees, Utensils, Wind } from 'lucide-react';
import { AnimatedMascot, SPECIES_ACTIONS, type MascotMood } from '../AnimatedMascot';
import { PetCommandPanel, type PetCommand } from './PetCommandPanel';
import { FOOD_CATALOG, PET_ACCESSORIES, PET_DECORATIONS, PET_SPECIES_LIST } from '../../lib/missionsCatalog';
import { foxAudio } from '../../lib/foxAudio';
import type { FoodKey, PetSpecies, SaluvePet } from '../../types/saluve';

type WorldRoom = 'closet' | 'actions' | 'emotions' | 'play' | 'kitchen' | 'forest';

interface Props {
  pet: SaluvePet;
  species: PetSpecies;
  image: string;
  accessory: string;
  onFeedPet: (food: FoodKey) => Promise<void>;
  onCustomize: (accessory: string, decoration: string, nextSpecies?: PetSpecies) => Promise<void>;
}

const ROOMS: { id: WorldRoom; label: string; icon: typeof Shirt; color: string }[] = [
  { id: 'closet', label: 'Closet', icon: Shirt, color: '#9B6B42' },
  { id: 'actions', label: 'Ações', icon: Wind, color: '#367D75' },
  { id: 'emotions', label: 'Emoções', icon: Heart, color: '#D76A72' },
  { id: 'play', label: 'Brincar', icon: Gamepad2, color: '#7A68B5' },
  { id: 'kitchen', label: 'Cozinha', icon: ChefHat, color: '#C77B35' },
  { id: 'forest', label: 'Floresta', icon: Trees, color: '#39764B' },
];

const EMOTIONS: { id: string; label: string; speech: string; mood: MascotMood }[] = [
  { id: 'happy', label: 'Feliz', speech: 'Estou feliz por estar com você!', mood: 'happy' },
  { id: 'sniff', label: 'Curioso', speech: 'O que será que tem ali?', mood: 'sniff' },
  { id: 'calm', label: 'Tranquilo', speech: 'Vamos respirar devagarinho.', mood: 'rest' },
  { id: 'love', label: 'Carinhoso', speech: 'Gosto muito de receber seu carinho.', mood: 'pet' },
  { id: 'surprise', label: 'Surpreso', speech: 'Uau! Que descoberta!', mood: 'celebrate' },
  { id: 'sleepy', label: 'Com sono', speech: 'Acho que está na hora de descansar.', mood: 'sleep' },
];

function RoomBackdrop({ room }: { room: WorldRoom }) {
  const palettes: Record<WorldRoom, string> = {
    closet: 'from-[#F4E5D1] via-[#E9D3B7] to-[#C9A27D]',
    actions: 'from-[#D8ECE5] via-[#B7D9CB] to-[#8EB8A6]',
    emotions: 'from-[#F7E1E2] via-[#EEC9CE] to-[#D99CA7]',
    play: 'from-[#E9E2F7] via-[#D7C9EF] to-[#B7A4DD]',
    kitchen: 'from-[#F6E7CE] via-[#EBD2A8] to-[#CBA77A]',
    forest: 'from-[#DCEBD4] via-[#AFCB9D] to-[#73986D]',
  };
  return <div className={`absolute inset-0 overflow-hidden bg-gradient-to-b ${palettes[room]}`}>
    <div className="absolute -top-10 right-8 h-36 w-36 rounded-full bg-white/25 blur-2xl" />
    <div className="absolute top-8 left-[12%] h-20 w-28 rounded-full bg-white/20 blur-2xl" />
    <div className="absolute inset-x-0 bottom-0 h-[38%] bg-gradient-to-b from-[#8B765A]/5 via-[#80664A]/20 to-[#594631]/40" />
    <div className="absolute inset-x-0 bottom-[34%] h-4 bg-white/20 blur-xl" />
    <div className="absolute inset-x-0 bottom-[32%] h-px bg-white/35" />
    {room === 'forest' && <div className="absolute inset-0 opacity-35" style={{ backgroundImage: 'radial-gradient(ellipse at 12% 25%, #fff 0 1px, transparent 2px), radial-gradient(ellipse at 76% 18%, #fff 0 1px, transparent 2px), radial-gradient(ellipse at 42% 42%, #fff 0 1px, transparent 2px)', backgroundSize: '74px 83px' }} />}
    {room === 'kitchen' && <div className="absolute inset-x-0 top-[42%] h-3 bg-white/20 shadow-[0_3px_10px_rgba(90,60,35,.12)]" />}
    {room === 'closet' && <div className="absolute inset-x-0 top-[45%] h-2 bg-[#8B6249]/15 shadow-md" />}
  </div>;
}

function RealObject({ kind, label, onClick }: { kind: 'wardrobe' | 'mirror' | 'basket' | 'bowl' | 'ball' | 'tree' | 'stream' | 'bed'; label: string; onClick: () => void }) {
  const object = {
    wardrobe: <div className="relative h-28 w-24 overflow-hidden rounded-t-xl border-[5px] border-[#70482F] bg-gradient-to-r from-[#70482F] via-[#C18A5C] to-[#805137] shadow-[inset_5px_0_8px_rgba(255,255,255,.16),inset_-5px_0_8px_rgba(0,0,0,.2),0_12px_16px_rgba(45,30,20,.24)]"><div className="absolute inset-y-0 left-1/2 w-1 bg-[#70482F] shadow-[1px_0_2px_rgba(255,255,255,.25)]" /><div className="absolute top-1/2 left-[43%] h-2 w-2 rounded-full border border-[#8B642F] bg-gradient-to-br from-[#FFF0BD] to-[#A87532] shadow" /><div className="absolute top-1/2 right-[43%] h-2 w-2 rounded-full border border-[#8B642F] bg-gradient-to-br from-[#FFF0BD] to-[#A87532] shadow" /><div className="absolute bottom-2 left-2 right-2 h-7 rounded bg-[#70482F]/35 shadow-inner" /><div className="absolute inset-0 opacity-15" style={{ backgroundImage: 'repeating-linear-gradient(90deg, transparent 0 8px, rgba(255,255,255,.22) 9px, transparent 10px)' }} /></div>,
    mirror: <div className="relative h-28 w-20 rounded-[48%] border-[7px] border-[#B88B53] bg-gradient-to-br from-[#F9FFFF] via-[#C5E2E8] to-[#83B2C0] shadow-[inset_0_0_12px_rgba(255,255,255,.9),0_12px_18px_rgba(45,30,20,.22)]"><div className="absolute inset-2 rounded-[48%] border border-white/80" /><div className="absolute left-3 top-4 h-12 w-3 rotate-12 rounded-full bg-white/45 blur-[2px]" /><div className="absolute bottom-0 left-1/2 h-4 w-10 -translate-x-1/2 rounded-t-md bg-gradient-to-b from-[#D2AC77] to-[#8D663E]" /></div>,
    basket: <div className="relative h-16 w-24 overflow-visible rounded-b-2xl border-4 border-[#A36B3D] bg-[repeating-linear-gradient(0deg,#D9A56C_0_5px,#B77A47_6px_9px)] shadow-[inset_0_-8px_10px_rgba(85,45,20,.22),0_10px_14px_rgba(45,30,20,.2)]"><div className="absolute -top-5 left-3 right-3 h-8 rounded-t-full border-[5px] border-b-0 border-[#A36B3D] shadow-[0_-2px_3px_rgba(255,255,255,.3)]" /><div className="absolute inset-x-1 top-2 h-1 bg-[#E9C18E]/80" /></div>,
    bowl: <div className="relative h-12 w-24 rounded-b-[50%] border-x-2 border-b-[7px] border-[#8D4F36] bg-gradient-to-b from-[#FFFDF8] via-[#D8B9A0] to-[#A66C51] shadow-[inset_0_-7px_9px_rgba(90,45,25,.22),0_9px_12px_rgba(45,30,20,.2)]"><div className="absolute -top-1 inset-x-0 h-3 rounded-[50%] border-2 border-[#A66C51] bg-gradient-to-b from-[#FFFFFF] to-[#C8DDE0] shadow-inner" /><div className="absolute bottom-1 left-5 right-5 h-1 rounded-full bg-white/30" /></div>,
    ball: <div className="relative h-16 w-16 rounded-full border-4 border-white/70 bg-[radial-gradient(circle_at_30%_25%,#fff_0%,#F7D36B_18%,#E99A43_58%,#A95431_100%)] shadow-[inset_-7px_-8px_12px_rgba(90,45,20,.28),0_12px_14px_rgba(45,30,20,.22)] transition-transform duration-300 group-hover:rotate-45 group-hover:scale-110 group-active:scale-75"><div className="absolute left-3 top-2 h-3 w-3 rounded-full bg-white/55 blur-[1px]" /><div className="absolute inset-x-1 top-1/2 h-1 -translate-y-1/2 rotate-45 rounded-full bg-white/30" /></div>,
    tree: <div className="relative h-32 w-24"><div className="absolute bottom-0 left-10 h-16 w-7 rounded-b-lg bg-gradient-to-r from-[#704A30] to-[#A8794B] shadow-[inset_-4px_0_5px_rgba(0,0,0,.2)]" /><div className="absolute top-0 left-0 h-24 w-24 rounded-[48%] bg-[radial-gradient(ellipse_at_30%_25%,#CBE7A0_0%,#83B66C_32%,#5E965A_62%,#315F3E_100%)] shadow-[inset_-9px_-9px_14px_rgba(20,60,30,.25),0_12px_16px_rgba(25,55,30,.22)] transition-transform duration-500 group-hover:-rotate-3" /><div className="absolute top-5 left-5 h-7 w-7 rounded-full bg-white/25 blur-sm" /><div className="absolute top-12 right-4 h-2 w-2 rounded-full bg-[#E7D78D] shadow-[0_0_8px_#FFF0A0]" /></div>,
    stream: <div className="relative h-14 w-28 overflow-hidden rounded-[50%] border-4 border-[#789B79] bg-[radial-gradient(ellipse_at_35%_30%,#E5FAFF,#8DCBD7_48%,#438EAA)] shadow-[inset_0_5px_10px_rgba(255,255,255,.65),inset_0_-6px_10px_rgba(20,70,100,.25),0_9px_12px_rgba(45,30,20,.18)]"><div className="absolute left-3 top-3 h-1 w-12 -rotate-6 rounded-full bg-white/65 blur-[1px] transition-transform duration-700 group-hover:translate-x-8" /><div className="absolute right-4 top-6 h-1 w-5 rounded-full bg-white/45" /></div>,
    bed: <div className="relative h-16 w-28 rounded-2xl border-4 border-[#8B6249] bg-gradient-to-b from-[#F7E8CF] to-[#CFAE88] shadow-[inset_0_-6px_8px_rgba(80,50,30,.2),0_10px_14px_rgba(45,30,20,.2)]"><div className="absolute -top-3 left-2 right-2 h-6 rounded-full bg-gradient-to-b from-white via-[#F0E6D9] to-[#D8C4AE] shadow-[0_3px_5px_rgba(50,35,20,.2)]" /><div className="absolute bottom-2 left-4 right-4 h-px bg-white/50" /></div>,
  }[kind];
  return <button type="button" onClick={onClick} className="group flex min-w-24 flex-col items-center gap-2 rounded-2xl p-2 transition duration-300 hover:-translate-y-1 hover:bg-white/25 active:scale-95 focus:outline-none focus:ring-2 focus:ring-white/80" aria-label={label}>
    <div className="flex h-32 items-end justify-center">{object}</div>
    <span className="rounded-full bg-white/85 px-3 py-1 text-[11px] font-bold text-[#493A2D] shadow">{label}</span>
  </button>;
}

export function UniversalPetWorld({ pet, species, image, accessory, onFeedPet, onCustomize }: Props) {
  const [room, setRoom] = useState<WorldRoom>('play');
  const [mood, setMood] = useState<MascotMood>('idle');
  const [speech, setSpeech] = useState('Escolha um lugar para explorarmos juntos!');
  const [busy, setBusy] = useState(false);
  const [decoration, setDecoration] = useState(pet.decoration || 'meadow');
  const [selectedAccessory, setSelectedAccessory] = useState(accessory);
  const [toyCount, setToyCount] = useState(0);
  const [sceneAction, setSceneAction] = useState<PetCommand | null>(null);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [draggingObject, setDraggingObject] = useState<'ball' | 'basket' | 'pillow' | null>(null);
  const actions = useMemo(() => SPECIES_ACTIONS[species], [species]);

  useEffect(() => {
    setSelectedAccessory(accessory);
  }, [accessory]);

  useEffect(() => {
    if (mood === 'idle' || mood === 'rest' || mood === 'sleep') return;
    const action = actions.find((item) => item.id === mood);
    const duration = action?.durationMs ?? 2800;
    const timer = window.setTimeout(() => setMood('idle'), duration);
    return () => window.clearTimeout(timer);
  }, [mood, actions]);

  const react = (nextMood: MascotMood, line: string) => {
    setMood(nextMood);
    setSpeech(line);
  };

  const customize = async (nextAccessory: string, nextDecoration: string, nextSpecies?: PetSpecies) => {
    try {
      await onCustomize(nextAccessory, nextDecoration, nextSpecies);
      setSelectedAccessory(nextAccessory);
      setDecoration(nextDecoration);
      if (nextSpecies) {
        setMood('idle');
        setSpeech('Seu novo mascote está pronto para explorar o mundo!');
      } else {
        setSpeech('Prontinho! Seu visual foi atualizado.');
      }
    } catch {
      setSpeech('Não consegui salvar essa mudança agora. Tente novamente.');
    }
  };

  const feed = async (food: FoodKey) => {
    if (busy) return;
    setBusy(true);
    try {
      await onFeedPet(food);
      react('eating', `Nhac nhac! ${FOOD_CATALOG[food].label} estava uma delícia!`);
      window.setTimeout(() => setMood('happy'), 1400);
    } catch {
      react('sniff', 'Não consegui pegar esse alimento agora. Vamos tentar novamente?');
    } finally {
      setBusy(false);
    }
  };

  const changeRoom = (next: WorldRoom) => {
    setRoom(next);
    setMood('idle');
    const lines: Record<WorldRoom, string> = {
      closet: 'Vamos escolher um visual confortável para hoje.',
      actions: 'Olhe só o que eu consigo fazer!',
      emotions: 'Toda emoção merece acolhimento. Como você está se sentindo?',
      play: 'Hora de brincar! Toque nos objetos para interagir.',
      kitchen: 'Prepare um lanchinho e ofereça para mim.',
      forest: 'Vamos explorar a floresta com calma e curiosidade.',
    };
    setSpeech(lines[next]);
  };

  const executeCommand = (command: PetCommand) => {
    foxAudio.setSpecies(species);
    if (command === 'fetch-ball') {
      window.setTimeout(() => foxAudio.play('discover'), 1050);
      window.setTimeout(() => foxAudio.play('run'), 2050);
      window.setTimeout(() => foxAudio.play('celebrate'), 3400);
    } else if (command === 'jump-water') {
      window.setTimeout(() => foxAudio.play('water'), 850);
      window.setTimeout(() => foxAudio.play('shake'), 1900);
    } else if (command === 'jump') foxAudio.play('jump');
    else if (command === 'dance') foxAudio.play('celebrate');
    else if (command === 'rest') foxAudio.play('sleep');
    else foxAudio.play('step');
    setToyCount((n) => n + 1);
    if (command === 'fetch-ball') { setRoom('play'); setSceneAction(command); setMood('play'); setSpeech('A bola vai rolar! Estou correndo para buscar e trazer de volta.'); }
    else if (command === 'jump-water') { setRoom('forest'); setSceneAction(command); setMood('jump'); setSpeech('Salto no lago… splash!'); }
    else if (command === 'jump') { setSceneAction(command); setMood('jump'); setSpeech('Olha meu salto!'); }
    else if (command === 'dance') { setSceneAction(command); setMood('celebrate'); setSpeech('Vamos dançar juntos!'); }
    else if (command === 'rest') { setSceneAction(command); setMood('sleep'); setSpeech('Encontrei um cantinho confortável para descansar.'); }
    else { setSceneAction(command); setMood('walk'); setSpeech('Estou chegando até você!'); }
    if (command === 'fetch-ball') {
      window.setTimeout(() => setSpeech('Encontrei a bola! Estou pegando…'), 1050);
      window.setTimeout(() => setSpeech('Agora vou trazer a bola de volta!'), 2050);
      window.setTimeout(() => setSpeech('Prontinho! A bola chegou até você. Vamos outra vez?'), 3400);
    }
    if (command === 'jump-water') {
      window.setTimeout(() => setSpeech('Splash! A água fez ondas ao meu redor!'), 850);
      window.setTimeout(() => setSpeech('Que mergulho divertido!'), 1900);
    }
    window.setTimeout(() => { setSceneAction(null); if (command !== 'rest') setMood('idle'); }, command === 'rest' ? 5000 : command === 'fetch-ball' ? 3900 : 3200);
  };

  const dropObject = () => {
    if (!draggingObject) return;
    const dropped = draggingObject;
    setDraggingObject(null); setInventoryOpen(false);
    if (dropped === 'ball') { executeCommand('fetch-ball'); return; }
    if (dropped === 'pillow') { foxAudio.setSpecies(species); foxAudio.play('sleep'); setRoom('play'); setSceneAction('rest'); setMood('rest'); setSpeech(`${pet.name} vai até o travesseiro, ajeita-o e se deita para descansar.`); window.setTimeout(() => setSceneAction(null), 2600); return; }
    setRoom('play'); setMood('sniff'); setSpeech(`${pet.name} se aproxima do cesto, fareja e procura um brinquedo.`); foxAudio.setSpecies(species); foxAudio.play('discover');
  };

  const objectAction = (label: string, action: MascotMood, line: string) => {
    setToyCount((n) => n + 1);
    react(action, line || `Interagi com ${label}!`);
  };

  return <section className="space-y-4 pb-5">
    <PetCommandPanel species={species} onCommand={executeCommand} />
    <style>{'@keyframes saluve-fetch {0%,100%{transform:translateX(0)}28%{transform:translateX(-82px) scale(1.04)}43%{transform:translateX(-82px) scale(.94)}62%{transform:translateX(-42px) scale(1.02)}84%{transform:translateX(0)}} @keyframes saluve-jump-water {0%,100%{transform:translateY(0)}38%{transform:translateY(-105px) scale(1.05)}65%{transform:translateY(-75px)}} @keyframes saluve-ball {0%{transform:translate(0,0) rotate(0);opacity:1}22%{transform:translate(-18px,18px) rotate(100deg)}38%{transform:translate(28px,52px) rotate(220deg) scale(.82)}48%{transform:translate(28px,52px) rotate(260deg) scale(.72)}70%{transform:translate(58px,72px) rotate(520deg) scale(.72)}88%,100%{transform:translate(58px,72px) rotate(720deg) scale(.9);opacity:1}} .saluve-fetch-run{animation:saluve-fetch 3.6s ease-in-out both}.saluve-jump-motion{animation:saluve-jump-water 2.2s ease-in-out both}.saluve-ball-motion{animation:saluve-ball 3.6s ease-in-out both}'}</style>
    <div className="flex flex-wrap gap-2">
      {ROOMS.map(({ id, label, icon: Icon, color }) => <button key={id} type="button" onClick={() => changeRoom(id)} className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-3 py-2 text-xs font-extrabold transition ${room === id ? 'border-[#174D45] bg-[#174D45] text-white shadow-md' : 'border-[#D5E2DB] bg-white text-[#244A43] hover:bg-[#EEF6F0]'}`}><Icon className="h-4 w-4" />{label}</button>)}
    </div>

    <div onPointerUp={dropObject} className={`relative isolate min-h-[420px] overflow-hidden rounded-[2rem] border border-[#8A9C7B]/40 shadow-[0_18px_45px_-25px_rgba(25,55,40,.65)] ${draggingObject ? "ring-4 ring-[#4C9B78]/50" : ""}`}>
      <RoomBackdrop room={room} />
      <div className="absolute inset-x-0 top-0 flex items-center justify-between p-4">
        <span className="rounded-full border border-white/50 bg-white/75 px-3 py-1.5 text-xs font-extrabold text-[#28463B] shadow-sm">{ROOMS.find((r) => r.id === room)?.label}</span>
        <span className="rounded-full bg-[#173F35]/80 px-3 py-1.5 text-[11px] font-bold text-white">{pet.name} · nível {pet.stage}</span>
      </div>
      <div className="absolute inset-x-0 bottom-0 h-[30%] bg-gradient-to-t from-[#594A39]/35 to-transparent" />
      <div className="absolute inset-x-0 bottom-5 z-10 flex justify-center">
        <div className={`w-44 sm:w-52 drop-shadow-[0_18px_12px_rgba(40,35,25,.28)] ${sceneAction === "fetch-ball" || sceneAction === "come-here" ? "saluve-fetch-run" : sceneAction === "jump-water" || sceneAction === "jump" ? "saluve-jump-motion" : ""}`}>
          <AnimatedMascot mascotId={species} image={image} name={pet.name} mood={mood} accessory={selectedAccessory} sizeClass="w-full aspect-square" onTap={() => react('pet', 'Que carinho bom! Obrigado por cuidar de mim.')} />
        </div>
      </div>
      {sceneAction === "fetch-ball" && <div aria-hidden="true" className="saluve-ball-motion absolute left-[38%] top-[48%] z-20 h-12 w-12 rounded-full border-4 border-white/80 bg-[radial-gradient(circle_at_30%_25%,#fff_0%,#F7D36B_18%,#E99A43_58%,#A95431_100%)] shadow-xl" />}
      {sceneAction === "jump-water" && <div aria-hidden="true" className="absolute bottom-[22%] left-1/2 z-20 h-20 w-32 -translate-x-1/2 rounded-full border-4 border-white/80 bg-[#70C9E8]/75 shadow-[0_0_30px_rgba(75,180,220,.6)] animate-ping" />}
      <div className="absolute bottom-4 left-4 z-20 max-w-[52%] rounded-2xl border border-white/70 bg-white/90 px-3 py-2 text-xs font-semibold text-[#29483F] shadow-lg">{speech}</div>
      <div className="absolute bottom-4 right-4 z-20 flex items-center gap-2"><button type="button" onClick={() => setInventoryOpen((open) => !open)} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-white/95 px-3 py-2 text-xs font-extrabold text-[#244A43] shadow-lg"><Package className="h-4 w-4" />Brinquedos</button><span className="rounded-xl bg-[#173F35]/80 px-3 py-2 text-[10px] font-bold text-white">{toyCount}</span></div>
      {inventoryOpen && room === 'play' && <div className="absolute bottom-16 right-3 z-30 flex max-w-[94%] gap-2 rounded-2xl border border-white/80 bg-white/95 p-2 shadow-xl" onPointerUp={(event) => event.stopPropagation()}>
        <div onPointerDown={() => setDraggingObject('ball')} className="touch-none flex flex-col items-center"><RealObject kind="ball" label="Bola" onClick={() => setDraggingObject('ball')} /><span className="text-[10px] font-semibold text-[#47665C]">Arraste para jogar</span></div>
        <div onPointerDown={() => setDraggingObject('basket')} className="touch-none flex flex-col items-center"><RealObject kind="basket" label="Cesto" onClick={() => setDraggingObject('basket')} /><span className="text-[10px] font-semibold text-[#47665C]">Arraste para explorar</span></div>
        <div onPointerDown={() => setDraggingObject('pillow')} className="touch-none flex flex-col items-center"><RealObject kind="bed" label="Travesseiro" onClick={() => setDraggingObject('pillow')} /><span className="text-[10px] font-semibold text-[#47665C]">Arraste para deitar</span></div>
      </div>}
      {draggingObject && <div className="absolute inset-x-0 bottom-20 z-20 text-center text-xs font-extrabold text-[#174D45]">Solte o objeto no cenário</div>}

      {room === 'closet' && <div className="absolute inset-x-0 top-20 z-10 flex justify-around px-3"><RealObject kind="wardrobe" label="Armário" onClick={() => objectAction('armário', 'sniff', 'Vamos experimentar uma peça nova!')} /><RealObject kind="mirror" label="Espelho" onClick={() => objectAction('espelho', 'happy', 'Adorei me ver com esse visual!')} /><RealObject kind="basket" label="Cesto" onClick={() => objectAction('cesto', 'sniff', 'O que será que tem aqui?')} /></div>}

      {room === 'forest' && <div className="absolute inset-x-0 top-20 z-10 flex justify-around px-3"><RealObject kind="tree" label="Árvore" onClick={() => objectAction('árvore', 'sniff', 'Senti o cheirinho da mata!')} /><RealObject kind="stream" label="Riacho" onClick={() => objectAction('riacho', 'happy', 'A água está fresquinha e brilhante.')} /><RealObject kind="basket" label="Folhas" onClick={() => objectAction('folhas', 'sniff', 'Vamos observar as folhas e descobrir suas formas.')} /></div>}
      {room === 'kitchen' && <div className="absolute inset-x-0 top-20 z-10 flex justify-around px-3"><RealObject kind="bowl" label="Tigela" onClick={() => objectAction('tigela', 'sniff', 'A tigela está pronta para o lanche.')} /><RealObject kind="basket" label="Fruteira" onClick={() => objectAction('fruteira', 'sniff', 'Qual fruta vamos escolher?')} /><RealObject kind="bowl" label="Água fresca" onClick={() => objectAction('água', 'happy', 'Glup glup… água fresquinha!')} /></div>}
      {room === 'actions' && <div className="absolute inset-x-0 top-24 z-10 flex justify-center"><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{actions.map((action) => <button key={action.id} type="button" onClick={() => react(action.id as MascotMood, action.speech)} className="rounded-xl border border-white/70 bg-white/85 px-3 py-3 text-xs font-bold text-[#244A43] shadow-md hover:bg-white">{action.label}</button>)}</div></div>}
      {room === 'emotions' && <div className="absolute inset-x-0 top-20 z-10 grid grid-cols-2 gap-2 px-4 sm:grid-cols-3">{EMOTIONS.map((emotion) => <button key={emotion.id} type="button" onClick={() => react(emotion.mood, emotion.speech)} className="rounded-xl border border-white/70 bg-white/85 px-3 py-3 text-xs font-bold text-[#593F4A] shadow-md hover:bg-white">{emotion.label}</button>)}</div>}
    </div>

    {room === 'closet' && <div className="grid gap-3 rounded-2xl border border-[#D9E5DC] bg-white p-4 sm:grid-cols-2">
      <div><h3 className="mb-2 flex items-center gap-2 text-sm font-extrabold text-[#244A43]"><Palette className="h-4 w-4" />Acessórios</h3><div className="flex flex-wrap gap-2">{PET_ACCESSORIES.map((item) => <button key={item.id} type="button" onClick={() => void customize(item.id, decoration)} className={`rounded-lg border px-3 py-2 text-xs font-bold ${selectedAccessory === item.id ? 'border-[#245D4E] bg-[#E5F3E8] text-[#245D4E]' : 'border-[#D8E3DC] text-[#48635A]'}`}>{item.label}</button>)}</div></div>
      <div><h3 className="mb-2 flex items-center gap-2 text-sm font-extrabold text-[#244A43]"><Star className="h-4 w-4" />Cantinho</h3><div className="flex flex-wrap gap-2">{PET_DECORATIONS.map((item) => <button key={item.id} type="button" onClick={() => void customize(selectedAccessory, item.id)} className={`rounded-lg border px-3 py-2 text-xs font-bold ${decoration === item.id ? 'border-[#245D4E] bg-[#E5F3E8] text-[#245D4E]' : 'border-[#D8E3DC] text-[#48635A]'}`}>{item.label}</button>)}</div></div>
      <div className="sm:col-span-2"><h3 className="mb-2 text-sm font-extrabold text-[#244A43]">Escolher mascote</h3><div className="grid grid-cols-3 gap-2 sm:grid-cols-6">{PET_SPECIES_LIST.map((item) => <button key={item.id} type="button" onClick={() => void customize(selectedAccessory, decoration, item.id)} className={`rounded-xl border p-2 text-center text-[10px] font-bold ${species === item.id ? 'border-[#245D4E] bg-[#E5F3E8] text-[#245D4E]' : 'border-[#D8E3DC] bg-white text-[#48635A]'}`}><img src={item.image} alt="" className="mx-auto mb-1 h-12 w-12 object-contain" />{item.label}</button>)}</div></div>
    </div>}

    {room === 'kitchen' && <div className="rounded-2xl border border-[#E7D7C2] bg-white p-4"><h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-[#6B482D]"><Utensils className="h-4 w-4" />Escolher alimento</h3><div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{(Object.keys(FOOD_CATALOG) as FoodKey[]).map((food) => <button key={food} type="button" disabled={busy || (pet.inventory?.[food] || 0) < 1} onClick={() => void feed(food)} className="flex min-h-12 items-center justify-between rounded-xl border border-[#E8DCCB] bg-[#FFF9EF] px-3 py-2 text-left text-xs font-bold text-[#62472E] disabled:opacity-40"><span>{FOOD_CATALOG[food].label}</span><span className="rounded-full bg-white px-2 py-1">{pet.inventory?.[food] || 0}</span></button>)}</div></div>}

    {room === 'play' && <p className="px-1 text-xs text-[#55466F]">Os brinquedos ficam guardados. Abra “Brinquedos”, arraste um objeto até o cenário e veja o mascote interagir.</p>}
    {room === 'forest' && <div className="rounded-2xl border border-[#D6E5D1] bg-white p-4 text-xs text-[#365C3B]"><p className="font-extrabold">Exploração sem pressa</p><p className="mt-1">Observe árvores, água, folhas e sons da floresta. Cada objeto responde ao toque e convida à descoberta.</p></div>}
  </section>;
}
