import type { ComponentType, ReactNode } from 'react';

export type ModuleTheme = 'blue' | 'green' | 'yellow' | 'orange' | 'teal' | 'navy';

const THEME_STYLES: Record<
  ModuleTheme,
  { bg: string; iconBg: string; accent: string; subtext: string }
> = {
  blue: {
    bg: 'bg-gradient-to-br from-[#0B74B8] via-[#1B8CD4] to-[#34A8E8]',
    iconBg: 'bg-white/20 text-white border-white/30',
    accent: 'bg-[#FFC938]/25',
    subtext: 'text-white/90',
  },
  green: {
    bg: 'bg-gradient-to-br from-[#16794E] via-[#1F8A5B] to-[#36AF73]',
    iconBg: 'bg-white/20 text-white border-white/30',
    accent: 'bg-[#FFC938]/25',
    subtext: 'text-white/90',
  },
  yellow: {
    bg: 'bg-gradient-to-br from-[#C98500] via-[#E5A500] to-[#F5BD28]',
    iconBg: 'bg-white/25 text-[#152836] border-white/40',
    accent: 'bg-white/25',
    subtext: 'text-[#152836]/80',
  },
  orange: {
    bg: 'bg-gradient-to-br from-[#C4550E] via-[#DC6819] to-[#F48B3B]',
    iconBg: 'bg-white/20 text-white border-white/30',
    accent: 'bg-[#FFE066]/30',
    subtext: 'text-white/90',
  },
  teal: {
    bg: 'bg-gradient-to-br from-[#0A5D7A] via-[#0E7A9D] to-[#1D9FBD]',
    iconBg: 'bg-white/20 text-white border-white/30',
    accent: 'bg-[#7CE8D8]/25',
    subtext: 'text-white/90',
  },
  navy: {
    bg: 'bg-gradient-to-br from-[#173D66] via-[#1D5187] to-[#2770B5]',
    iconBg: 'bg-white/20 text-white border-white/30',
    accent: 'bg-[#FFC938]/20',
    subtext: 'text-white/88',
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
  const st = THEME_STYLES[theme];
  const isYellow = theme === 'yellow';

  return (
    <section
      className={`module-header module-header--${theme} relative overflow-hidden rounded-[1.75rem] ${st.bg} p-5 sm:p-7 shadow-[0_6px_0_rgba(21,40,54,0.08),0_18px_36px_-18px_rgba(11,116,184,0.32)] no-print`}
    >
      {/* Subtle organic decoration */}
      <div
        className={`pointer-events-none absolute -right-10 -top-12 h-44 w-44 rounded-full ${st.accent}`}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute right-24 -bottom-16 h-36 w-36 rounded-full bg-white/10"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 saluve-dots opacity-35"
        aria-hidden="true"
      />

      <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-4 min-w-0">
          <div
            className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl border flex items-center justify-center shrink-0 backdrop-blur-sm ${st.iconBg}`}
          >
            <Icon className="w-6 h-6 sm:w-7 sm:h-7" />
          </div>
          <div className="min-w-0">
            {eyebrow && (
              <p
                className={`text-[11px] font-semibold uppercase tracking-wider mb-0.5 ${
                  isYellow ? 'text-[#152836]/75' : 'text-white/80'
                }`}
              >
                {eyebrow}
              </p>
            )}
            <h1
              className={`font-display text-2xl sm:text-3xl font-bold leading-tight ${
                isYellow ? 'text-[#152836]' : 'text-white'
              }`}
            >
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
        <div className="relative mt-4 pt-4 border-t border-white/20 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
          {meta}
        </div>
      )}
    </section>
  );
}
