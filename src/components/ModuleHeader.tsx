import type { ComponentType, ReactNode } from 'react';

export type ModuleTheme = 'blue' | 'green' | 'yellow' | 'orange' | 'teal' | 'navy';

const THEME_STYLES: Record<
  ModuleTheme,
  { bg: string; iconBg: string; accent: string; subtext: string }
> = {
  blue: {
    bg: 'bg-gradient-to-br from-[#E4F1F8] via-[#EAF5F2] to-[#F8F1D8]',
    iconBg: 'bg-white/75 text-[#397A55] border-white/90',
    accent: 'bg-[#FFC938]/25',
    subtext: 'text-[#64766A]',
  },
  green: {
    bg: 'bg-gradient-to-br from-[#E5F2E6] via-[#EDF6E9] to-[#F7F3DD]',
    iconBg: 'bg-white/20 text-white border-white/30',
    accent: 'bg-[#FFC938]/25',
    subtext: 'text-white/90',
  },
  yellow: {
    bg: 'bg-gradient-to-br from-[#FFF1C7] via-[#F9F1D9] to-[#F6E9D8]',
    iconBg: 'bg-white/80 text-[#A36D14] border-white/90',
    accent: 'bg-white/25',
    subtext: 'text-[#77694F]',
  },
  orange: {
    bg: 'bg-gradient-to-br from-[#FBE9D9] via-[#F8EEE2] to-[#F5E7D8]',
    iconBg: 'bg-white/20 text-white border-white/30',
    accent: 'bg-[#FFE066]/30',
    subtext: 'text-white/90',
  },
  teal: {
    bg: 'bg-gradient-to-br from-[#DFF0F1] via-[#E6F2F4] to-[#EAF1F6]',
    iconBg: 'bg-white/20 text-white border-white/30',
    accent: 'bg-[#7CE8D8]/25',
    subtext: 'text-white/90',
  },
  navy: {
    bg: 'bg-gradient-to-br from-[#E4EBF4] via-[#EAF0F5] to-[#EAF3ED]',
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
      className={`saluve-module-header relative overflow-hidden rounded-[1.75rem] ${st.bg} p-5 sm:p-7 shadow-[0_6px_0_rgba(21,40,54,0.08),0_18px_36px_-18px_rgba(11,116,184,0.16)] no-print`}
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
                  'text-[#78866F]'
                }`}
              >
                {eyebrow}
              </p>
            )}
            <h1
              className={`font-display text-2xl sm:text-3xl font-bold leading-tight ${
                'text-[#294F38]'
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
