export const SALUVE_LOGO_URL =
  '/assets/aistudio/file_00000000d9a8820ea1e55162e789f268_b3365468.png';

export function SaluveLogo({
  compact = false,
  size,
  withTagline = false,
}: {
  compact?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  withTagline?: boolean;
}) {
  const resolved = size || (compact ? 'sm' : 'md');
  const dims = {
    sm: 'h-12',
    md: 'h-16',
    lg: 'h-24',
    xl: 'h-32',
  }[resolved];

  return (
    <div className="inline-flex flex-col items-center justify-center select-none shrink-0">
      <img
        src={SALUVE_LOGO_URL}
        alt="Saluve"
        referrerPolicy="no-referrer"
        className={`${dims} w-auto object-contain drop-shadow-[0_6px_12px_rgba(11,64,104,0.20)]`}
      />
      {withTagline && (
        <span className="mt-1 text-[11px] font-semibold tracking-wide text-[#0B74B8] whitespace-nowrap">
          Desenvolvimento &amp; Aprendizagem
        </span>
      )}
    </div>
  );
}
