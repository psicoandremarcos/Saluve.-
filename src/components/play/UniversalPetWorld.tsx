import { useMemo, useState } from 'react';
import { ChefHat, Gamepad2, Heart, Palette, Shirt, Star, Trees, Utensils, Wind } from 'lucide-react';
import { AnimatedMascot, SPECIES_ACTIONS, type MascotMood } from '../AnimatedMascot';
import { FOOD_CATALOG, PET_ACCESSORIES, PET_DECORATIONS, PET_SPECIES_LIST } from '../../lib/missionsCatalog';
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
  return <div className={`absolute inset-0 bg-gradient-to-b ${palettes[room]}`}>
    <div className="absolute inset-x-0 bottom-0 h-[34%] bg-gradient-to-b from-[#8B765A]/10 to-[#66523E]/35" />
    <div className="absolute inset-x-0 bottom-[31%] h-3 bg-white/15 blur-xl" />
    <div className="absolute top-5 left-6 w-24 h-24 rounded-full bg-white/20 blur-2xl" />
  </div>;
}

function RealObject({ kind, label, onClick }: { kind: 'wardrobe' | 'mirror' | 'basket' | 'bowl' | 'ball' | 'tree' | 'stream' | 'bed'; label: string; onClick: () => void }) {
  const object = {
    wardrobe: <div className="relative h-28 w-24 rounded-t-xl border-[5px] border-[#70482F] bg-gradient-to-r from-[#9D6846] via-[#C18A5C] to-[#805137] shadow-xl"><div className="absolute inset-y-2 left-1/2 w-1 bg-[#70482F]" /><div className="absolute top-1/2 left-1/2 w-1.5 h-1.5 rounded-full bg-[#E8C78D]" /><div className="absolute bottom-2 left-2 right-2 h-7 rounded bg-[#70482F]/30" /></div>,
    mirror: <div className="h-28 w-20 rounded-[48%] border-[7px] border-[#B88B53] bg-gradient-to-br from-[#F9FFFF] via-[#C5E2E8] to-[#83B2C0] shadow-xl relative"><div className="absolute inset-2 rounded-[48%] border border-white/80" /></div>,
    basket: <div className="relative h-16 w-24 rounded-b-2xl border-4 border-[#A36B3D] bg-gradient-to-b from-[#D9A56C] to-[#A96D3D] shadow-lg"><div className="absolute -top-5 left-3 right-3 h-8 rounded-t-full border-[5px] border-b-0 border-[#A36B3D]" /><div className="absolute inset-x-1 top-2 h-1 bg-[#E9C18E]" /></div>,
    bowl: <div className="relative h-12 w-24 rounded-b-[50%] border-b-[7px] border-[#8D4F36] bg-gradient-to-b from-[#F7F0E5] via-[#D8B9A0] to-[#A66C51] shadow-lg"><div className="absolute -top-1 inset-x-0 h-3 rounded-[50%] border-2 border-[#A66C51] bg-gradient-to-b from-[#FFFFFF] to-[#C8DDE0]" /></div>,
    ball: <div className="h-16 w-16 rounded-full border-4 border-white/70 bg-[radial-gradient(circle_at_30%_25%,#fff_0%,#F7D36B_18%,#E99A43_58%,#A95431_100%)] shadow-xl" />,
    tree: <div className="relative h-32 w-24"><div className="absolute bottom-0 left-10 h-16 w-7 rounded-b-lg bg-gradient-to-r from-[#704A30] to-[#A8794B]" /><div className="absolute top-0 left-0 h-24 w-24 rounded-[48%] bg-gradient-to-br from-[#B4D28A] via-[#5E965A] to-[#315F3E] shadow-xl" /><div className="absolute top-5 left-5 h-7 w-7 rounded-full bg-white/20 blur-sm" /></div>,
    stream: <div className="h-14 w-28 rounded-[50%] border-4 border-[#789B79] bg-[radial-gradient(ellipse_at_35%_30%,#E5FAFF,#8DCBD7_48%,#438EAA)] shadow-inner"><div className="absolute" /></div>,
    bed: <div className="relative h-16 w-28 rounded-2xl border-4 border-[#8B6249] bg-gradient-to-b from-[#F7E8CF] to-[#CFAE88] shadow-xl"><div className="absolute -top-3 left-2 right-2 h-6 rounded-full bg-gradient-to-b from-white to-[#D8C4AE] shadow" /></div>,
  }[kind];
  return <button type="button" onClick={onClick} className="group flex min-w-24 flex-col items-center gap-2 rounded-2xl p-2 transition hover:-translate-y-1 hover:bg-white/25 focus:outline-none focus:ring-2 focus:ring-white/80" aria-label={label}>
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
  const actions = useMemo(() => SPECIES_ACTIONS[species], [species]);

  const react = (nextMood: MascotMood, line: string) => {
    setMood(nextMood);
    setSpeech(line);
  };

  const feed = async (food: FoodKey) => {
    if (busy) return;
    setBusy(true);
    try {
      await onFeedPet(food);
      react('eating', `Nhac nhac! ${FOOD_CATALOG[food].label} estava uma delícia!`);
      window.setTimeout(() => setMood('happy'), 1400);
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

  const objectAction = (label: string, action: MascotMood, line: string) => {
    setToyCount((n) => n + 1);
    react(action, line || `Interagi com ${label}!`);
  };

  return <section className="space-y-4 pb-5">
    <div className="flex flex-wrap gap-2">
      {ROOMS.map(({ id, label, icon: Icon, color }) => <button key={id} type="button" onClick={() => changeRoom(id)} className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-3 py-2 text-xs font-extrabold transition ${room === id ? 'border-[#174D45] bg-[#174D45] text-white shadow-md' : 'border-[#D5E2DB] bg-white text-[#244A43] hover:bg-[#EEF6F0]'}`}><Icon className="h-4 w-4" />{label}</button>)}
    </div>

    <div className="relative isolate min-h-[420px] overflow-hidden rounded-[2rem] border border-[#8A9C7B]/40 shadow-[0_18px_45px_-25px_rgba(25,55,40,.65)]">
      <RoomBackdrop room={room} />
      <div className="absolute inset-x-0 top-0 flex items-center justify-between p-4">
        <span className="rounded-full border border-white/50 bg-white/75 px-3 py-1.5 text-xs font-extrabold text-[#28463B] shadow-sm">{ROOMS.find((r) => r.id === room)?.label}</span>
        <span className="rounded-full bg-[#173F35]/80 px-3 py-1.5 text-[11px] font-bold text-white">{pet.name} · nível {pet.stage}</span>
      </div>
      <div className="absolute inset-x-0 bottom-0 h-[30%] bg-gradient-to-t from-[#594A39]/35 to-transparent" />
      <div className="absolute inset-x-0 bottom-5 z-10 flex justify-center">
        <div className="w-44 sm:w-52 drop-shadow-[0_18px_12px_rgba(40,35,25,.28)]">
          <AnimatedMascot mascotId={species} image={image} name={pet.name} mood={mood} accessory={selectedAccessory} sizeClass="w-full aspect-square" onTap={() => react('pet', 'Que carinho bom! Obrigado por cuidar de mim.')} />
        </div>
      </div>
      <div className="absolute bottom-4 left-4 z-20 max-w-[52%] rounded-2xl border border-white/70 bg-white/90 px-3 py-2 text-xs font-semibold text-[#29483F] shadow-lg">{speech}</div>
      <div className="absolute bottom-4 right-4 z-20 rounded-xl bg-[#173F35]/80 px-3 py-2 text-[10px] font-bold text-white">Interações: {toyCount}</div>

      {room === 'closet' && <div className="absolute inset-x-0 top-20 z-10 flex justify-around px-3"><RealObject kind="wardrobe" label="Armário" onClick={() => objectAction('armário', 'sniff', 'Vamos experimentar uma peça nova!')} /><RealObject kind="mirror" label="Espelho" onClick={() => objectAction('espelho', 'happy', 'Adorei me ver com esse visual!')} /><RealObject kind="basket" label="Cesto" onClick={() => objectAction('cesto', 'sniff', 'O que será que tem aqui?')} /></div>}
      {room === 'play' && <div className="absolute inset-x-0 top-24 z-10 flex justify-around px-3"><RealObject kind="ball" label="Bola" onClick={() => objectAction('bola', 'play', 'Peguei a bola! Vamos jogar de novo?')} /><RealObject kind="basket" label="Cesto de brinquedos" onClick={() => objectAction('cesto', 'sniff', 'Escolha um brinquedo para mim.')} /><RealObject kind="bed" label="Almofada" onClick={() => objectAction('almofada', 'rest', 'Uma pausa gostosa antes da próxima brincadeira.')} /></div>}
      {room === 'forest' && <div className="absolute inset-x-0 top-20 z-10 flex justify-around px-3"><RealObject kind="tree" label="Árvore" onClick={() => objectAction('árvore', 'sniff', 'Senti o cheirinho da mata!')} /><RealObject kind="stream" label="Riacho" onClick={() => objectAction('riacho', 'happy', 'A água está fresquinha e brilhante.')} /><RealObject kind="basket" label="Folhas" onClick={() => objectAction('folhas', 'sniff', 'Vamos observar as folhas e descobrir suas formas.')} /></div>}
      {room === 'kitchen' && <div className="absolute inset-x-0 top-20 z-10 flex justify-around px-3"><RealObject kind="bowl" label="Tigela" onClick={() => objectAction('tigela', 'sniff', 'A tigela está pronta para o lanche.')} /><RealObject kind="basket" label="Fruteira" onClick={() => objectAction('fruteira', 'sniff', 'Qual fruta vamos escolher?')} /><RealObject kind="bowl" label="Água fresca" onClick={() => objectAction('água', 'happy', 'Glup glup… água fresquinha!')} /></div>}
      {room === 'actions' && <div className="absolute inset-x-0 top-24 z-10 flex justify-center"><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{actions.map((action) => <button key={action.id} type="button" onClick={() => react(action.id as MascotMood, action.speech)} className="rounded-xl border border-white/70 bg-white/85 px-3 py-3 text-xs font-bold text-[#244A43] shadow-md hover:bg-white">{action.label}</button>)}</div></div>}
      {room === 'emotions' && <div className="absolute inset-x-0 top-20 z-10 grid grid-cols-2 gap-2 px-4 sm:grid-cols-3">{EMOTIONS.map((emotion) => <button key={emotion.id} type="button" onClick={() => react(emotion.mood, emotion.speech)} className="rounded-xl border border-white/70 bg-white/85 px-3 py-3 text-xs font-bold text-[#593F4A] shadow-md hover:bg-white">{emotion.label}</button>)}</div>}
    </div>

    {room === 'closet' && <div className="grid gap-3 rounded-2xl border border-[#D9E5DC] bg-white p-4 sm:grid-cols-2">
      <div><h3 className="mb-2 flex items-center gap-2 text-sm font-extrabold text-[#244A43]"><Palette className="h-4 w-4" />Acessórios</h3><div className="flex flex-wrap gap-2">{PET_ACCESSORIES.map((item) => <button key={item.id} type="button" onClick={() => { setSelectedAccessory(item.id); void onCustomize(item.id, decoration); }} className={`rounded-lg border px-3 py-2 text-xs font-bold ${selectedAccessory === item.id ? 'border-[#245D4E] bg-[#E5F3E8] text-[#245D4E]' : 'border-[#D8E3DC] text-[#48635A]'}`}>{item.label}</button>)}</div></div>
      <div><h3 className="mb-2 flex items-center gap-2 text-sm font-extrabold text-[#244A43]"><Star className="h-4 w-4" />Cantinho</h3><div className="flex flex-wrap gap-2">{PET_DECORATIONS.map((item) => <button key={item.id} type="button" onClick={() => { setDecoration(item.id); void onCustomize(selectedAccessory, item.id); }} className={`rounded-lg border px-3 py-2 text-xs font-bold ${decoration === item.id ? 'border-[#245D4E] bg-[#E5F3E8] text-[#245D4E]' : 'border-[#D8E3DC] text-[#48635A]'}`}>{item.label}</button>)}</div></div>
      <div className="sm:col-span-2"><h3 className="mb-2 text-sm font-extrabold text-[#244A43]">Escolher mascote</h3><div className="grid grid-cols-3 gap-2 sm:grid-cols-6">{PET_SPECIES_LIST.map((item) => <button key={item.id} type="button" onClick={() => void onCustomize(selectedAccessory, decoration, item.id)} className={`rounded-xl border p-2 text-center text-[10px] font-bold ${species === item.id ? 'border-[#245D4E] bg-[#E5F3E8] text-[#245D4E]' : 'border-[#D8E3DC] bg-white text-[#48635A]'}`}><img src={item.image} alt="" className="mx-auto mb-1 h-12 w-12 object-contain" />{item.label}</button>)}</div></div>
    </div>}

    {room === 'kitchen' && <div className="rounded-2xl border border-[#E7D7C2] bg-white p-4"><h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-[#6B482D]"><Utensils className="h-4 w-4" />Escolher alimento</h3><div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{(Object.keys(FOOD_CATALOG) as FoodKey[]).map((food) => <button key={food} type="button" disabled={busy || (pet.inventory?.[food] || 0) < 1} onClick={() => void feed(food)} className="flex min-h-12 items-center justify-between rounded-xl border border-[#E8DCCB] bg-[#FFF9EF] px-3 py-2 text-left text-xs font-bold text-[#62472E] disabled:opacity-40"><span>{FOOD_CATALOG[food].label}</span><span className="rounded-full bg-white px-2 py-1">{pet.inventory?.[food] || 0}</span></button>)}</div></div>}

    {room === 'play' && <div className="rounded-2xl border border-[#DDD5EE] bg-white p-4 text-xs text-[#55466F]"><p className="font-extrabold">Brincadeiras com resposta</p><p className="mt-1">A bola rola, o cesto guarda brinquedos e a almofada convida ao descanso. Cada toque provoca uma reação diferente.</p></div>}
    {room === 'forest' && <div className="rounded-2xl border border-[#D6E5D1] bg-white p-4 text-xs text-[#365C3B]"><p className="font-extrabold">Exploração sem pressa</p><p className="mt-1">Observe árvores, água, folhas e sons da floresta. Cada objeto responde ao toque e convida à descoberta.</p></div>}
  </section>;
}
