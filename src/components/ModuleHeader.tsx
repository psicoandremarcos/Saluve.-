import type { ComponentType, ReactNode } from 'react';

export type ModuleTheme = 'blue' | 'green' | 'yellow' | 'orange' | 'teal' | 'navy';

const THEME_ACCENTS: Record<
  ModuleTheme,
  {
    iconBg: string;
    iconText: string;
    iconBorder: string;
    dot: string;
    eyebrow: string;
  }
> = {
  blue: {
    iconBg: 'bg-[#EFF6FF]',
    iconText: 'text-[#0B74B8]',
    iconBorder: 'border-[#BFDBFE]',
    dot: 'bg-[#0B74B8]',
    eyebrow: 'text-[#0B74B8]',
  },
  green: {
    iconBg: 'bg-[#ECFDF5]',
    iconText: 'text-[#158055]',
    iconBorder: 'border-[#A7F3D0]',
    dot: 'bg-[#158055]',
    eyebrow: 'text-[#158055]',
  },
  yellow: {
    iconBg: 'bg-[#FEFCE8]',
    iconText: 'text-[#B45309]',
    iconBorder: 'border-[#FDE68A]',
    dot: 'bg-[#D97706]',
    eyebrow: 'text-[#B45309]',
  },
  orange: {
    iconBg: 'bg-[#FFF7ED]',
    iconText: 'text-[#C95B12]',
    iconBorder: 'border-[#FED7AA]',
    dot: 'bg-[#C95B12]',
    eyebrow: 'text-[#C95B12]',
  },
  teal: {
    iconBg: 'bg-[#F0FDFA]',
    iconText: 'text-[#0F766E]',
    iconBorder: 'border-[#99F6E4]',
    dot: 'bg-[#0F766E]',
    eyebrow: 'text-[#0F766E]',
  },
  navy: {
    iconBg: 'bg-[#F1F5F9]',
    iconText: 'text-[#1E3A5F]',
    iconBorder: 'border-[#CBD5E1]',
    dot: 'bg-[#1E3A5F]',
    eyebrow: 'text-[#334155]',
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
  const accent = THEME_ACCENTS[theme];

  return (
    <section className="relative overflow-hidden rounded-2xl bg-white border border-[#E2E8F0] p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_24px_-20px_rgba(15,23,42,0.14)] no-print">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-4 min-w-0">
          <div
            className={`w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 ${accent.iconBg} ${accent.iconText} ${accent.iconBorder}`}
          >
            <Icon className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            {eyebrow && (
              <p
                className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider mb-1 ${accent.eyebrow}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${accent.dot}`} aria-hidden="true" />
                <span>{eyebrow}</span>
              </p>
            )}
            <h1 className="font-display text-2xl sm:text-[1.75rem] font-bold text-[#0F172A] leading-tight">
              {title}
            </h1>
            <p className="text-xs sm:text-sm text-[#475569] mt-1 max-w-2xl leading-relaxed">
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
        <div className="mt-4 pt-3.5 border-t border-[#F1F5F9] flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#475569]">
          {meta}
        </div>
      )}
    </section>
  );
}
