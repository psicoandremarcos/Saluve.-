import type { ComponentType, ReactNode } from 'react';

export type ModuleTheme =
  | 'blue'
  | 'green'
  | 'yellow'
  | 'orange'
  | 'teal'
  | 'navy'
  | 'violet'
  | 'coral'
  | 'lime'
  | 'sky'
  | 'gold'
  | 'petrol';

const THEME_STYLES: Record<
  ModuleTheme,
  {
    bg: string;
    iconBg: string;
    orbA: string;
    orbB: string;
    eyebrow: string;
    title: string;
    subtext: string;
    divider: string;
    metaText: string;
    ring: string;
  }
> = {
  // Azul vivo (Pacientes, Pareceres)
  blue: {
    bg: 'bg-gradient-to-br from-[#123F46] via-[#2158BA] to-[#3978F6]',
    iconBg: 'bg-white text-[#255ED1] shadow-[0_10px_22px_-10px_rgba(18,63,70,0.45)]',
    orbA: 'bg-[#55C5E8]/45',
    orbB: 'bg-[#FFD34E]/30',
    eyebrow: 'text-[#BCE8FF]',
    title: 'text-white',
    subtext: 'text-white/90',
    divider: 'border-white/20',
    metaText: 'text-white/90',
    ring: 'border-white/30',
  },
  // Turquesa / Verde profundo (Anamnese, Financeiro)
  green: {
    bg: 'bg-gradient-to-br from-[#123F46] via-[#155B52] to-[#21B8A8]',
    iconBg: 'bg-white text-[#155B52] shadow-[0_10px_22px_-10px_rgba(18,63,70,0.45)]',
    orbA: 'bg-[#A8D94D]/40',
    orbB: 'bg-[#55C5E8]/35',
    eyebrow: 'text-[#C6F7E8]',
    title: 'text-white',
    subtext: 'text-white/90',
    divider: 'border-white/20',
    metaText: 'text-white/90',
    ring: 'border-white/30',
  },
  // Violeta vibrante (Avaliações)
  violet: {
    bg: 'bg-gradient-to-br from-[#2B1F54] via-[#6641BC] to-[#9670E8]',
    iconBg: 'bg-white text-[#6641BC] shadow-[0_10px_22px_-10px_rgba(43,31,84,0.48)]',
    orbA: 'bg-[#55C5E8]/38',
    orbB: 'bg-[#FF9848]/32',
    eyebrow: 'text-[#E3D6FF]',
    title: 'text-white',
    subtext: 'text-white/90',
    divider: 'border-white/20',
    metaText: 'text-white/90',
    ring: 'border-white/30',
  },
  // Amarelo / Biblioteca (alto contraste WCAG AA)
  yellow: {
    bg: 'bg-gradient-to-br from-[#123F46] via-[#1F6A62] to-[#21B8A8]',
    iconBg: 'bg-[#FFD34E] text-[#123F46] shadow-[0_10px_22px_-10px_rgba(18,63,70,0.45)]',
    orbA: 'bg-[#FFD34E]/45',
    orbB: 'bg-[#FF9848]/32',
    eyebrow: 'text-[#FFE99E]',
    title: 'text-white',
    subtext: 'text-white/90',
    divider: 'border-white/20',
    metaText: 'text-white/90',
    ring: 'border-[#FFD34E]/45',
  },
  // Biblioteca dourada ensolarada
  gold: {
    bg: 'bg-gradient-to-br from-[#7A4A00] via-[#B87708] to-[#E5A91C]',
    iconBg: 'bg-white text-[#8C5600] shadow-[0_10px_22px_-10px_rgba(90,52,0,0.45)]',
    orbA: 'bg-[#FFE788]/50',
    orbB: 'bg-[#FF6F61]/28',
    eyebrow: 'text-[#FFF2BE]',
    title: 'text-white',
    subtext: 'text-white/92',
    divider: 'border-white/22',
    metaText: 'text-white/92',
    ring: 'border-white/30',
  },
  // Coral / Laranja vibrante (Saluve Play, Agenda)
  orange: {
    bg: 'bg-gradient-to-br from-[#D94D43] via-[#FF6F61] to-[#FF9848]',
    iconBg: 'bg-white text-[#D94D43] shadow-[0_10px_22px_-10px_rgba(120,30,24,0.42)]',
    orbA: 'bg-[#FFD34E]/50',
    orbB: 'bg-[#9670E8]/28',
    eyebrow: 'text-[#FFF0D1]',
    title: 'text-white',
    subtext: 'text-white/92',
    divider: 'border-white/25',
    metaText: 'text-white/92',
    ring: 'border-white/35',
  },
  // Coral (Rastreamento)
  coral: {
    bg: 'bg-gradient-to-br from-[#7B232B] via-[#D84D44] to-[#FF6F61]',
    iconBg: 'bg-white text-[#C43A32] shadow-[0_10px_22px_-10px_rgba(100,20,25,0.45)]',
    orbA: 'bg-[#FFD34E]/40',
    orbB: 'bg-[#FF9848]/38',
    eyebrow: 'text-[#FFD8D2]',
    title: 'text-white',
    subtext: 'text-white/92',
    divider: 'border-white/22',
    metaText: 'text-white/92',
    ring: 'border-white/30',
  },
  // Verde-limão & Profundo (Intervenções e metas)
  lime: {
    bg: 'bg-gradient-to-br from-[#155B52] via-[#278254] to-[#68AA2D]',
    iconBg: 'bg-[#A8D94D] text-[#123F46] shadow-[0_10px_22px_-10px_rgba(18,63,70,0.45)]',
    orbA: 'bg-[#FFD34E]/38',
    orbB: 'bg-[#A8D94D]/42',
    eyebrow: 'text-[#E3F7B5]',
    title: 'text-white',
    subtext: 'text-white/92',
    divider: 'border-white/22',
    metaText: 'text-white/92',
    ring: 'border-[#A8D94D]/45',
  },
  // Turquesa & Azul-claro (Evoluções, Pareceres)
  teal: {
    bg: 'bg-gradient-to-br from-[#123F46] via-[#127C82] to-[#21B8A8]',
    iconBg: 'bg-white text-[#127C82] shadow-[0_10px_22px_-10px_rgba(18,63,70,0.45)]',
    orbA: 'bg-[#55C5E8]/48',
    orbB: 'bg-[#FFD34E]/28',
    eyebrow: 'text-[#CCF6F8]',
    title: 'text-white',
    subtext: 'text-white/90',
    divider: 'border-white/20',
    metaText: 'text-white/90',
    ring: 'border-white/30',
  },
  // Azul-claro (ABA)
  sky: {
    bg: 'bg-gradient-to-br from-[#123F46] via-[#19729E] to-[#3978F6]',
    iconBg: 'bg-[#55C5E8] text-[#123F46] shadow-[0_10px_22px_-10px_rgba(18,63,70,0.45)]',
    orbA: 'bg-[#55C5E8]/50',
    orbB: 'bg-[#A8D94D]/30',
    eyebrow: 'text-[#C6EEFF]',
    title: 'text-white',
    subtext: 'text-white/92',
    divider: 'border-white/22',
    metaText: 'text-white/92',
    ring: 'border-[#55C5E8]/45',
  },
  // Verde-petróleo estrutural (Administração, Configurações)
  navy: {
    bg: 'bg-gradient-to-br from-[#0D2E33] via-[#123F46] to-[#155B52]',
    iconBg: 'bg-[#21B8A8] text-[#0D2E33] shadow-[0_10px_22px_-10px_rgba(0,0,0,0.45)]',
    orbA: 'bg-[#21B8A8]/35',
    orbB: 'bg-[#55C5E8]/26',
    eyebrow: 'text-[#9EE8DF]',
    title: 'text-white',
    subtext: 'text-white/88',
    divider: 'border-white/18',
    metaText: 'text-white/88',
    ring: 'border-white/25',
  },
  petrol: {
    bg: 'bg-gradient-to-br from-[#0D2E33] via-[#123F46] to-[#1F7068]',
    iconBg: 'bg-[#FFD34E] text-[#123F46] shadow-[0_10px_22px_-10px_rgba(0,0,0,0.45)]',
    orbA: 'bg-[#21B8A8]/36',
    orbB: 'bg-[#9670E8]/28',
    eyebrow: 'text-[#B2F0E8]',
    title: 'text-white',
    subtext: 'text-white/88',
    divider: 'border-white/18',
    metaText: 'text-white/88',
    ring: 'border-white/25',
  },
};

export function ModuleHeader({
  theme,
  icon: Icon,
  eyebrow,
  title,
  description,
  actions,
  meta,
}: {
  theme: ModuleTheme;
  icon: ComponentType<{ className?: string }>;
  eyebrow?: string;
  title: string;
  description: string;
  actions?: ReactNode;
  meta?: ReactNode;
}) {
  const st = THEME_STYLES[theme] || THEME_STYLES.teal;

  return (
    <section
      className={`saluve-module-header relative overflow-hidden rounded-[1.6rem] ${st.bg} p-5 sm:p-7 text-white no-print`}
    >
      {/* Formas orgânicas e círculos gráficos da identidade Saluve 2.0 */}
      <div
        className={`pointer-events-none absolute -right-12 -top-14 h-52 w-52 rounded-full ${st.orbA} blur-2xl`}
        aria-hidden="true"
      />
      <div
        className={`pointer-events-none absolute right-24 -bottom-16 h-40 w-40 rounded-full ${st.orbB} blur-2xl`}
        aria-hidden="true"
      />
      <div
        className={`pointer-events-none absolute right-6 top-6 h-24 w-24 rounded-full border-2 ${st.ring} opacity-60 hidden sm:block`}
        aria-hidden="true"
      />
      <div
        className={`pointer-events-none absolute -left-8 -bottom-10 h-28 w-28 rounded-full border ${st.ring} opacity-45`}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 saluve-dots"
        aria-hidden="true"
      />

      <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-4 min-w-0">
          <div
            className={`w-13 h-13 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center shrink-0 ${st.iconBg}`}
          >
            <Icon className="w-6.5 h-6.5 sm:w-7 sm:h-7" />
          </div>
          <div className="min-w-0">
            {eyebrow && (
              <p className={`text-[11px] font-bold tracking-wider uppercase mb-0.5 ${st.eyebrow}`}>
                {eyebrow}
              </p>
            )}
            <h1 className={`font-display text-2xl sm:text-[2rem] font-bold leading-tight tracking-tight ${st.title}`}>
              {title}
            </h1>
            <p className={`text-xs sm:text-sm mt-1 max-w-2xl leading-relaxed ${st.subtext}`}>
              {description}
            </p>
          </div>
        </div>

        {actions && (
          <div className="flex flex-wrap items-center gap-2 shrink-0 md:justify-end">
            {actions}
          </div>
        )}
      </div>

      {meta && (
        <div className={`relative mt-4 pt-4 border-t ${st.divider} flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium ${st.metaText}`}>
          {meta}
        </div>
      )}
    </section>
  );
}
