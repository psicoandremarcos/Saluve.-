import type { ComponentType, ReactNode } from 'react';

export type ModuleTheme = 'blue' | 'green' | 'yellow' | 'orange' | 'teal' | 'navy';

const THEME_STYLES: Record<
  ModuleTheme,
  { bg: string; iconBg: string; accent: string; subtext: string }
> = {
  blue: {
    bg: 'bg-gradient-to-br from-[#EAF2F6] via-[#EEF4F2] to-[#F7F8F1]',
    iconBg: 'bg-white/80 text-[#477A68] border-white/90',
    accent: 'bg-[#D8E8E1]/65',
    subtext: 'text-[#64766A]',
  },
  green: {
    bg: 'bg-gradient-to-br from-[#E8F1E6] via-[#EEF5EA] to-[#F7F8F1]',
    iconBg: 'bg-white/80 text-[#397A55] border-white/90',
    accent: 'bg-[#D7E8D4]/70',
    subtext: 'text-[#64766A]',
  },
  yellow: {
    bg: 'bg-gradient-to-br from-[#F0EDF7] via-[#F4F1F8] to-[#F8F6F2]',
    iconBg: 'bg-white/80 text-[#766A9A] border-white/90',
    accent: 'bg-[#E5DDF1]/70',
    subtext: 'text-[#6D687C]',
  },
  orange: {
    bg: 'bg-gradient-to-br from-[#F7EEE7] via-[#F8F1EB] to-[#F8F6F1]',
    iconBg: 'bg-white/80 text-[#A87556] border-white/90',
    accent: 'bg-[#F0DED1]/70',
    subtext: 'text-[#776B62]',
  },
  teal: {
    bg: 'bg-gradient-to-br from-[#E6F1EF] via-[#EDF4F2] to-[#F7F8F3]',
    iconBg: 'bg-white/80 text-[#477F79] border-white/90',
    accent: 'bg-[#D5E9E5]/70',
    subtext: 'text-[#64766A]',
  },
  navy: {
    bg: 'bg-gradient-to-br from-[#E9EEF3] via-[#F0F3F5] to-[#F7F8F3]',
    iconBg: 'bg-white/80 text-[#526D83] border-white/90',
    accent: 'bg-[#D9E3EB]/70',
    subtext: 'text-[#64717B]',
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

  return (
    <section
      className={`saluve-module-header relative overflow-hidden rounded-[1.5rem] border border-white/75 ${st.bg} p-5 sm:p-7 shadow-[0_14px_34px_-26px_rgba(53,91,63,0.35)] no-print`}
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
