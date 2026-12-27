import { useState } from 'react';
import {
  Award,
  Check,
  Coins,
  Lock,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import {
  ACHIEVEMENTS_CATALOG,
  SHOP_CATALOG,
  type DifficultyLevel,
  type PetWorldState,
  type ShopCategory,
  type ShopItemDef,
  type TherapistSettings,
} from '../../lib/petWorldEngine';
import {
  KitchenFoodSvg,
  ToyBallSvg,
  BlockSvg,
  ButterflySvg,
  PotionBottleSvg,
} from './PetArtAssets';

const SHOP_TABS: { id: ShopCategory; label: string }[] = [
  { id: 'food', label: 'Alimentos' },
  { id: 'toy', label: 'Brinquedos' },
  { id: 'accessory', label: 'Acessórios' },
  { id: 'outfit', label: 'Roupas' },
  { id: 'decor', label: 'Decorações' },
  { id: 'special', label: 'Especiais' },
];

export function PetShopPanel({
  world,
  level,
  onBuy,
  onEquip,
}: {
  world: PetWorldState;
  level: number;
  onBuy: (item: ShopItemDef) => void;
  onEquip: (item: ShopItemDef) => void;
}) {
  const [tab, setTab] = useState<ShopCategory>('food');
  const [view, setView] = useState<'shop' | 'achievements' | 'coins'>('shop');

  const items = SHOP_CATALOG.filter((i) => i.category === tab);

  return (
    <div className="rounded-2xl border-2 border-[#B8DCD6] bg-white p-3.5 space-y-3 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {[
            { id: 'shop' as const, label: 'Loja', icon: ShoppingBag },
            { id: 'achievements' as const, label: `Conquistas (${world.unlockedAchievements.length})`, icon: Award },
            { id: 'coins' as const, label: 'Histórico moedas', icon: Coins },
          ].map((v) => {
            const Icon = v.icon;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => setView(v.id)}
                className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-xl px-3 text-xs font-bold cursor-pointer ${
                  view === v.id
                    ? 'bg-[#123F46] text-[#FFD34E]'
                    : 'bg-[#F3F6F4] text-[#123F46] border border-[#CFE0DC]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{v.label}</span>
              </button>
            );
          })}
        </div>
        <span className="inline-flex items-center gap-1 rounded-xl bg-[#FFF6D6] border border-[#FFD34E] px-2.5 py-1 text-xs font-extrabold text-[#123F46] tabular-nums">
          <Coins className="w-3.5 h-3.5 text-[#E09F1F]" />
          {world.coins} moedas
        </span>
      </div>

      {view === 'shop' && (
        <>
          <div className="flex items-center gap-1.5 overflow-x-auto saluve-scroll-x pb-0.5">
            {SHOP_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`shrink-0 min-h-[36px] rounded-xl px-3 text-[11px] font-bold whitespace-nowrap cursor-pointer ${
                  tab === t.id
                    ? 'bg-[#FF6F61] text-white'
                    : 'bg-[#F7FAF9] text-[#123F46] border border-[#DCE8E6]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {items.map((item) => {
              const isConsumable = item.category === 'food' || item.category === 'special';
              const owned = !isConsumable && world.ownedShopIds.includes(item.id);
              const locked = level < item.requiredLevel;
              const canAfford = world.coins >= item.price;

              return (
                <div
                  key={item.id}
                  className="rounded-2xl border-2 border-[#DCE8E6] bg-[#F7FAF9] p-2.5 flex flex-col justify-between gap-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="w-11 h-11 rounded-xl bg-white border border-[#DCE8E6] flex items-center justify-center shrink-0">
                      {item.firestoreFoodKey && <KitchenFoodSvg item={item.firestoreFoodKey} className="w-9 h-9" />}
                      {item.toyId === 'ball_big' && <ToyBallSvg variant="big" className="w-9 h-9" />}
                      {item.toyId === 'ball_mini' && <ToyBallSvg variant="mini" className="w-8 h-8" />}
                      {item.toyId === 'blocks' && <BlockSvg color="#9670E8" label="A" className="w-8 h-8" />}
                      {item.toyId === 'butterfly' && <ButterflySvg className="w-9 h-9" />}
                      {item.specialEffect && <PotionBottleSvg color={item.accent} liquid={item.accent} className="w-9 h-9" />}
                      {!item.firestoreFoodKey && !item.toyId && !item.specialEffect && (
                        <Sparkles className="w-5 h-5" style={{ color: item.accent }} />
                      )}
                    </div>
                    <span className="rounded-lg bg-white border border-[#DCE8E6] px-1.5 py-0.5 text-[9px] font-bold text-[#123F46]">
                      Nív. {item.requiredLevel}
                    </span>
                  </div>

                  <div>
                    <p className="font-display font-bold text-xs text-[#123F46] leading-tight">{item.label}</p>
                    <p className="text-[10px] text-[#4B6B6E] mt-0.5 leading-snug">{item.description}</p>
                  </div>

                  {owned ? (
                    <button
                      type="button"
                      onClick={() => onEquip(item)}
                      className="min-h-[40px] w-full rounded-xl bg-[#21B8A8] text-white text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Usar
                    </button>
                  ) : locked ? (
                    <div className="min-h-[40px] w-full rounded-xl bg-[#E3ECE9] text-[#5A7679] text-[11px] font-bold inline-flex items-center justify-center gap-1">
                      <Lock className="w-3.5 h-3.5" />
                      Nível {item.requiredLevel}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onBuy(item)}
                      className={`min-h-[40px] w-full rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
                        canAfford
                          ? 'bg-[#123F46] text-[#FFD34E] hover:bg-[#155B52]'
                          : 'bg-[#FFF0EB] text-[#9F1239] border border-[#FF6F61]/40'
                      }`}
                    >
                      <Coins className="w-3.5 h-3.5" />
                      {item.price}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          <p className="text-[10px] font-semibold text-[#5A7679]">
            Somente moedas do jogo — zero compras reais, anúncios ou apostas.
          </p>
        </>
      )}

      {view === 'achievements' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {ACHIEVEMENTS_CATALOG.map((ach) => {
            const done = world.unlockedAchievements.includes(ach.id);
            return (
              <div
                key={ach.id}
                className={`rounded-2xl border-2 p-2.5 flex items-center gap-2.5 ${
                  done ? 'border-[#A8D94D] bg-[#F4FCE3]' : 'border-[#E3ECE9] bg-[#F7FAF9] opacity-75'
                }`}
              >
                <span
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
                  style={{ backgroundColor: done ? ach.accent : '#9DB3B5' }}
                >
                  <Award className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-display font-bold text-xs text-[#123F46] truncate">{ach.title}</p>
                  <p className="text-[10px] text-[#4B6B6E]">{ach.description}</p>
                  <p className="text-[10px] font-bold text-[#155B52] mt-0.5">
                    +{ach.rewardCoins} moedas · +{ach.rewardXp} XP {done ? '· Conquistado!' : ''}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {view === 'coins' && (
        <ul className="max-h-48 overflow-y-auto space-y-1 text-xs">
          {world.coinLedger.map((entry) => (
            <li
              key={entry.id}
              className="flex items-center justify-between gap-2 border-b border-[#EEF4F2] pb-1"
            >
              <span className="text-[#123F46] font-medium truncate">{entry.reason}</span>
              <span
                className={`font-extrabold tabular-nums shrink-0 ${
                  entry.delta >= 0 ? 'text-[#155B52]' : 'text-[#FF6F61]'
                }`}
              >
                {entry.delta >= 0 ? `+${entry.delta}` : entry.delta}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function GuardianCarePanel({
  world,
  level,
  onUpdateSettings,
  onUpdateVolume,
  onClose,
}: {
  world: PetWorldState;
  level: number;
  onUpdateSettings: (partial: Partial<TherapistSettings>) => void;
  onUpdateVolume: (vol: number) => void;
  onClose: () => void;
}) {
  const s = world.therapistSettings;
  const totalWins = Object.values(world.minigameStats).reduce((acc, g) => acc + g.wins, 0);

  return (
    <div className="rounded-2xl border-2 border-[#123F46] bg-white p-4 shadow-lg space-y-3">
      <div className="flex items-center justify-between gap-2 border-b border-[#E3ECE9] pb-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#155B52]" />
          <h3 className="font-display font-bold text-sm text-[#123F46]">
            Painel do Responsável e Terapeuta
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar painel"
          className="min-h-[36px] min-w-[36px] rounded-lg bg-[#F3F6F4] flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4 text-[#123F46]" />
        </button>
      </div>

      {/* Sensory & Accessibility Toggles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {(
          [
            { key: 'reduceSounds', label: 'Reduzir sons', desc: 'Volume mais suave em todas ações' },
            { key: 'reduceAnimations', label: 'Reduzir animações', desc: 'Movimentos mais calmos' },
            { key: 'lowStimulus', label: 'Menos estímulos', desc: 'Reduz partículas e brilho extra' },
            { key: 'shortInstructions', label: 'Instruções curtas', desc: 'Frases diretas e objetivas' },
          ] as const
        ).map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => onUpdateSettings({ [item.key]: !s[item.key] })}
            className={`min-h-[48px] rounded-xl border-2 px-3 py-2 text-left flex items-center justify-between gap-2 cursor-pointer ${
              s[item.key] ? 'border-[#21B8A8] bg-[#E4F8F5]' : 'border-[#DCE8E6] bg-[#F7FAF9]'
            }`}
          >
            <div>
              <p className="text-xs font-bold text-[#123F46]">{item.label}</p>
              <p className="text-[10px] text-[#4B6B6E]">{item.desc}</p>
            </div>
            <span className={`text-[10px] font-extrabold ${s[item.key] ? 'text-[#155B52]' : 'text-[#769092]'}`}>
              {s[item.key] ? 'ON' : 'OFF'}
            </span>
          </button>
        ))}
      </div>

      {/* Volume & Difficulty */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        <label className="space-y-1 text-xs font-bold text-[#123F46]">
          <span className="inline-flex items-center gap-1.5">
            <Volume2 className="w-3.5 h-3.5" />
            Volume ({Math.round(world.soundVolume * 100)}%)
          </span>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(world.soundVolume * 100)}
            onChange={(e) => onUpdateVolume(Number(e.target.value) / 100)}
            className="w-full accent-[#21B8A8]"
          />
        </label>

        <div className="space-y-1">
          <span className="text-xs font-bold text-[#123F46]">Dificuldade dos minijogos</span>
          <div className="flex flex-wrap gap-1">
            {(['auto', 'facil', 'medio', 'desafiador'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() =>
                  onUpdateSettings({
                    difficultyMode: m,
                    ...(m !== 'auto' ? { manualDifficulty: m as DifficultyLevel } : {}),
                  })
                }
                className={`min-h-[34px] rounded-lg px-2.5 text-[10px] font-bold cursor-pointer ${
                  s.difficultyMode === m
                    ? 'bg-[#123F46] text-[#FFD34E]'
                    : 'bg-[#F3F6F4] text-[#385558] border border-[#CFE0DC]'
                }`}
              >
                {m === 'auto' ? 'Adaptativo' : m === 'facil' ? 'Fácil' : m === 'medio' ? 'Médio' : 'Desafiador'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Summary without exposing personal data */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 border-t border-[#E3ECE9] pt-2.5 text-center">
        <div className="rounded-xl bg-[#F7FAF9] p-2">
          <p className="text-[10px] font-semibold text-[#4B6B6E]">Nível</p>
          <p className="font-display font-bold text-sm text-[#123F46]">{level}</p>
        </div>
        <div className="rounded-xl bg-[#F7FAF9] p-2">
          <p className="text-[10px] font-semibold text-[#4B6B6E]">Cuidados</p>
          <p className="font-display font-bold text-sm text-[#123F46]">{world.feedCount + world.bathCount}</p>
        </div>
        <div className="rounded-xl bg-[#F7FAF9] p-2">
          <p className="text-[10px] font-semibold text-[#4B6B6E]">Minijogos</p>
          <p className="font-display font-bold text-sm text-[#123F46]">{totalWins}</p>
        </div>
        <div className="rounded-xl bg-[#F7FAF9] p-2">
          <p className="text-[10px] font-semibold text-[#4B6B6E]">Conquistas</p>
          <p className="font-display font-bold text-sm text-[#123F46]">{world.unlockedAchievements.length}</p>
        </div>
      </div>

      <p className="text-[10px] font-semibold text-[#5A7679]">
        Ambiente protegido: sem chat aberto, sem anúncios e sem exposição de dados pessoais novos.
      </p>
    </div>
  );
}
