import type { KitchenItemKey } from '../../lib/petWorldEngine';

/**
 * Ilustrações SVG originais para alimentos, cuidados, banheiro, quarto e laboratório.
 * Zero emojis — estilo vibrante Saluve 2.0 com leitura clara em toque e mouse.
 */
export function KitchenFoodSvg({ item, className = 'w-12 h-12' }: { item: KitchenItemKey; className?: string }) {
  switch (item) {
    case 'apple':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M32 16 C33 8, 39 6, 42 7 C40 13, 35 16, 32 16 Z" fill="#21B8A8" />
          <path d="M32 17 L32 10" stroke="#6E4427" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M32 18 C20 14, 10 24, 12 38 C14 52, 24 58, 32 54 C40 58, 50 52, 52 38 C54 24, 44 14, 32 18 Z" fill="#FF4D5A" stroke="#9F1239" strokeWidth="2.5" />
          <ellipse cx="22" cy="28" rx="4.5" ry="8" transform="rotate(-18 22 28)" fill="#FFA8B0" opacity="0.7" />
        </svg>
      );
    case 'banana':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M16 46 C22 52, 46 49, 52 24 C53 20, 48 14, 44 16 C43 26, 34 38, 17 40 C13 40, 13 44, 16 46 Z" fill="#FFD34E" stroke="#A16207" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M44 15 L48 11" stroke="#6E4427" strokeWidth="4" strokeLinecap="round" />
          <path d="M23 43 C31 44, 41 38, 46 25" stroke="#FFF4B8" strokeWidth="3" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'strawberry':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M16 24 C16 14, 48 14, 48 24 C48 40, 38 56, 32 56 C26 56, 16 40, 16 24 Z" fill="#FF4D6D" stroke="#9F1239" strokeWidth="2.5" />
          <path d="M17 20 C21 12, 27 17, 32 13 C37 17, 43 12, 47 20 C41 24, 23 24, 17 20 Z" fill="#21B8A8" stroke="#123F46" strokeWidth="2" />
          {[
            [24, 30], [32, 32], [40, 30], [27, 40], [37, 40], [32, 48],
          ].map(([cx, cy]) => (
            <ellipse key={`${cx}-${cy}`} cx={cx} cy={cy} rx="1.8" ry="2.6" fill="#FFD34E" />
          ))}
        </svg>
      );
    case 'pear':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M32 15 L32 8" stroke="#6E4427" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M32 14 C37 9, 44 10, 45 14 C40 17, 35 16, 32 14 Z" fill="#21B8A8" />
          <path d="M25 22 C25 14, 39 14, 39 22 C39 29, 50 36, 48 47 C46 56, 18 56, 16 47 C14 36, 25 29, 25 22 Z" fill="#A8D94D" stroke="#3F6212" strokeWidth="2.5" />
          <ellipse cx="25" cy="41" rx="3.5" ry="7" transform="rotate(-12 25 41)" fill="#E4F9A6" opacity="0.7" />
        </svg>
      );
    case 'carrot':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M40 18 C43 9, 50 8, 52 12 C48 16, 44 19, 40 18 Z" fill="#21B8A8" stroke="#123F46" strokeWidth="1.5" />
          <path d="M43 22 C52 20, 56 26, 52 29 C48 28, 44 25, 43 22 Z" fill="#A8D94D" stroke="#123F46" strokeWidth="1.5" />
          <path d="M36 18 C44 18, 48 25, 44 32 L18 54 C14 57, 10 53, 13 49 Z" fill="#FF8533" stroke="#9A3412" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M28 31 L34 36 M22 39 L27 43" stroke="#FFD34E" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'melon':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M8 32 A24 24 0 0 0 56 32 Z" fill="#155B52" stroke="#123F46" strokeWidth="2.5" />
          <path d="M12 32 A20 20 0 0 0 52 32 Z" fill="#A8D94D" />
          <path d="M16 32 A16 16 0 0 0 48 32 Z" fill="#FF6F61" />
          <circle cx="25" cy="39" r="2" fill="#123F46" />
          <circle cx="32" cy="42" r="2" fill="#123F46" />
          <circle cx="39" cy="39" r="2" fill="#123F46" />
        </svg>
      );
    case 'salad':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M18 34 C14 20, 26 16, 32 24 C38 14, 52 19, 46 34 Z" fill="#A8D94D" stroke="#365314" strokeWidth="2.2" />
          <circle cx="24" cy="28" r="5" fill="#FF6F61" stroke="#9F1239" strokeWidth="1.5" />
          <circle cx="40" cy="27" r="4.5" fill="#FFD34E" stroke="#A16207" strokeWidth="1.5" />
          <path d="M10 34 H54 L47 52 H17 Z" fill="#3978F6" stroke="#123F46" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M15 41 H49" stroke="#55C5E8" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'water':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M17 16 H47 L43 54 H21 Z" fill="#E0F7FF" stroke="#123F46" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M20 29 C26 26, 38 32, 44 28 L42 51 H22 Z" fill="#55C5E8" />
          <path d="M23 36 C28 33, 35 38, 41 35" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          <ellipse cx="27" cy="22" rx="2.5" ry="6" fill="#FFFFFF" opacity="0.8" />
        </svg>
      );
    case 'juice':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M35 8 L45 14 L38 28" stroke="#FF6F61" strokeWidth="4" strokeLinecap="round" fill="none" />
          <path d="M18 19 H46 L42 54 H22 Z" fill="#FFF3C7" stroke="#123F46" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M20 28 H44 L41 51 H23 Z" fill="#FF9848" />
          <circle cx="46" cy="20" r="8" fill="#FFD34E" stroke="#C2410C" strokeWidth="2" />
        </svg>
      );
    case 'seed':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="15" y="14" width="34" height="40" rx="8" fill="#55C5E8" stroke="#123F46" strokeWidth="2.5" />
          <ellipse cx="32" cy="34" rx="11" ry="12" fill="#FFF9E6" />
          <ellipse cx="28" cy="32" rx="3" ry="5" transform="rotate(-20 28 32)" fill="#123F46" />
          <ellipse cx="36" cy="32" rx="3" ry="5" transform="rotate(20 36 32)" fill="#123F46" />
          <ellipse cx="32" cy="39" rx="3" ry="4" fill="#FF9848" />
        </svg>
      );
    case 'soup':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M24 14 Q21 9 25 6 M32 13 Q29 8 33 5 M40 14 Q37 9 41 6" stroke="#FF9848" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          <path d="M10 29 H54 A22 22 0 0 1 10 29 Z" fill="#FF6F61" stroke="#123F46" strokeWidth="2.5" />
          <ellipse cx="32" cy="29" rx="20" ry="6" fill="#FFD34E" stroke="#B45309" strokeWidth="2" />
          <circle cx="26" cy="28" r="2.6" fill="#A8D94D" />
          <circle cx="36" cy="29" r="2.6" fill="#FF8533" />
          <rect x="20" y="51" width="24" height="4" rx="2" fill="#123F46" />
        </svg>
      );
    case 'sandwich':
    default:
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M12 29 L52 18 L54 27 L10 37 Z" fill="#FFD34E" stroke="#92400E" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M10 37 L54 27 L52 33 L12 43 Z" fill="#A8D94D" />
          <path d="M12 42 L52 33 L52 38 L12 47 Z" fill="#FF6F61" />
          <path d="M12 45 L52 37 L52 46 L12 52 Z" fill="#FDE68A" stroke="#92400E" strokeWidth="2.2" strokeLinejoin="round" />
        </svg>
      );
  }
}

/**
 * Manchas SVG progressivas sobre o corpo do mascote (estágio 0 = limpo, 3 = precisa banho).
 */
export function DirtOverlaySvg({
  stage,
  soapCoverage,
}: {
  stage: 0 | 1 | 2 | 3;
  soapCoverage: number;
}) {
  if (stage === 0) return null;
  const fade = Math.max(0, 1 - soapCoverage / 100);
  if (fade <= 0.04) return null;
  return (
    <svg
      viewBox="0 0 200 200"
      className="pointer-events-none absolute inset-0 h-full w-full"
      style={{ opacity: fade, transition: 'opacity 180ms linear' }}
      aria-hidden="true"
    >
      {/* Levemente sujo */}
      <ellipse cx="76" cy="148" rx="13" ry="8" fill="#6E4B2E" opacity="0.58" />
      <ellipse cx="128" cy="142" rx="11" ry="7" fill="#7D5636" opacity="0.52" />
      <circle cx="96" cy="126" r="5" fill="#6E4B2E" opacity="0.45" />
      {/* Sujo */}
      {stage >= 2 && (
        <>
          <ellipse cx="112" cy="112" rx="15" ry="9" transform="rotate(-14 112 112)" fill="#5C3D24" opacity="0.62" />
          <ellipse cx="72" cy="108" rx="10" ry="7" fill="#6E4B2E" opacity="0.58" />
          <circle cx="136" cy="100" r="6" fill="#5C3D24" opacity="0.5" />
          <path d="M84 156 Q98 164 112 154" stroke="#5C3D24" strokeWidth="7" strokeLinecap="round" opacity="0.5" />
        </>
      )}
      {/* Precisando muito de banho */}
      {stage >= 3 && (
        <>
          <ellipse cx="95" cy="78" rx="12" ry="8" transform="rotate(8 95 78)" fill="#5C3D24" opacity="0.6" />
          <circle cx="64" cy="128" r="8" fill="#4E331D" opacity="0.58" />
          <circle cx="144" cy="124" r="9" fill="#4E331D" opacity="0.56" />
          <circle cx="118" cy="74" r="5.5" fill="#6E4B2E" opacity="0.5" />
        </>
      )}
    </svg>
  );
}

export function SoapFoamSvg({ coverage, rinse }: { coverage: number; rinse: number }) {
  const visible = Math.max(0, (coverage - rinse * 1.05) / 100);
  if (visible <= 0.05) return null;
  const bubbles = [
    [68, 86, 12], [88, 72, 16], [116, 76, 14], [134, 96, 11],
    [76, 118, 17], [104, 112, 19], [126, 122, 15], [88, 144, 14],
    [116, 144, 15], [64, 142, 10], [138, 140, 10], [100, 92, 13],
  ];
  const count = Math.max(2, Math.round(bubbles.length * Math.min(1, visible * 1.15)));
  return (
    <svg
      viewBox="0 0 200 200"
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      {bubbles.slice(0, count).map(([cx, cy, r], i) => (
        <g key={`${cx}-${cy}-${i}`} opacity={Math.min(0.95, 0.45 + visible * 0.6)}>
          <circle cx={cx} cy={cy} r={r} fill="#FFFFFF" stroke="#55C5E8" strokeWidth="1.8" />
          <circle cx={cx - r * 0.3} cy={cy - r * 0.3} r={r * 0.25} fill="#E0F7FF" />
        </g>
      ))}
    </svg>
  );
}

export function SoapSpongeSvg({ className = 'w-14 h-14' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect x="8" y="20" width="48" height="28" rx="10" fill="#FFD34E" stroke="#123F46" strokeWidth="2.8" />
      <rect x="10" y="22" width="44" height="12" rx="7" fill="#FFF3BF" opacity="0.7" />
      <circle cx="20" cy="34" r="3" fill="#E09F1F" />
      <circle cx="34" cy="40" r="3.5" fill="#E09F1F" />
      <circle cx="45" cy="33" r="2.5" fill="#E09F1F" />
      <circle cx="28" cy="18" r="6" fill="#FFFFFF" stroke="#55C5E8" strokeWidth="2" />
      <circle cx="38" cy="14" r="4.5" fill="#FFFFFF" stroke="#55C5E8" strokeWidth="2" />
    </svg>
  );
}

export function ShowerHeadSvg({ className = 'w-14 h-14', spraying = false }: { className?: string; spraying?: boolean }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path d="M12 10 H28 C36 10, 42 16, 42 24" stroke="#123F46" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M28 24 H56 L50 36 H34 Z" fill="#55C5E8" stroke="#123F46" strokeWidth="2.6" strokeLinejoin="round" />
      <rect x="34" y="34" width="16" height="4" rx="2" fill="#FFFFFF" />
      {spraying && (
        <g stroke="#21B8A8" strokeWidth="2.8" strokeLinecap="round">
          <line x1="36" y1="42" x2="32" y2="58" />
          <line x1="42" y1="42" x2="42" y2="60" />
          <line x1="48" y1="42" x2="52" y2="58" />
        </g>
      )}
    </svg>
  );
}

/** Objeto estilizado e gentil (sem realismo) para a mecânica educativa de recolher com a pá */
export function StylizedMessSvg({ className = 'w-12 h-12' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <ellipse cx="32" cy="50" rx="22" ry="7" fill="#123F46" opacity="0.2" />
      <path d="M18 46 C14 38, 22 32, 32 32 C42 32, 50 38, 46 46 C42 50, 22 50, 18 46 Z" fill="#8B5A3C" stroke="#4E331D" strokeWidth="2.4" />
      <path d="M22 34 C20 26, 26 22, 32 22 C38 22, 44 26, 42 34 C38 36, 26 36, 22 34 Z" fill="#9B6B4A" stroke="#4E331D" strokeWidth="2.4" />
      <path d="M28 24 C28 16, 36 14, 34 10 C39 14, 40 20, 36 24 Z" fill="#AC7D5A" stroke="#4E331D" strokeWidth="2" />
      <circle cx="27" cy="39" r="2" fill="#FFFFFF" opacity="0.45" />
    </svg>
  );
}

export function ShovelSvg({ className = 'w-14 h-14' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <line x1="16" y1="50" x2="40" y2="16" stroke="#123F46" strokeWidth="5" strokeLinecap="round" />
      <circle cx="44" cy="12" r="5" fill="#FF6F61" stroke="#123F46" strokeWidth="2.2" />
      <path d="M10 42 L26 54 C20 60, 10 56, 8 48 Z" fill="#21B8A8" stroke="#123F46" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M14 48 L20 52" stroke="#E0F7FF" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function ThermometerSvg({ hot, className = 'w-10 h-20' }: { hot: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 40 80" className={className} aria-hidden="true">
      <rect x="13" y="8" width="14" height="48" rx="7" fill="#FFFFFF" stroke="#123F46" strokeWidth="2.8" />
      <circle cx="20" cy="60" r="11" fill={hot ? '#FF6F61' : '#21B8A8'} stroke="#123F46" strokeWidth="2.8" />
      <rect x="17" y={hot ? '18' : '36'} width="6" height={hot ? '38' : '20'} rx="3" fill={hot ? '#FF6F61' : '#21B8A8'} />
      <line x1="27" y1="18" x2="32" y2="18" stroke="#123F46" strokeWidth="2" strokeLinecap="round" />
      <line x1="27" y1="28" x2="32" y2="28" stroke="#123F46" strokeWidth="2" strokeLinecap="round" />
      <line x1="27" y1="38" x2="32" y2="38" stroke="#123F46" strokeWidth="2" strokeLinecap="round" />
      <circle cx="17" cy="57" r="3" fill="#FFFFFF" opacity="0.65" />
    </svg>
  );
}

export function PotionBottleSvg({ color, liquid, className = 'w-12 h-12' }: { color: string; liquid: string; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect x="26" y="7" width="12" height="9" rx="3" fill="#A87544" stroke="#123F46" strokeWidth="2.2" />
      <rect x="23" y="15" width="18" height="6" rx="3" fill="#E0F7FF" stroke="#123F46" strokeWidth="2.2" />
      <path d="M24 21 L14 44 C12 52, 18 57, 32 57 C46 57, 52 52, 50 44 L40 21 Z" fill="#FFFFFF" stroke="#123F46" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M18 39 H46 L48 45 C49 50, 44 54, 32 54 C20 54, 15 50, 16 45 Z" fill={liquid} />
      <circle cx="28" cy="46" r="2.6" fill="#FFFFFF" opacity="0.8" />
      <circle cx="38" cy="43" r="2" fill={color} opacity="0.8" />
      <path d="M21 30 L19 36" stroke={color} strokeWidth="2.5" strokeLinecap="round" opacity="0.6" />
    </svg>
  );
}

export function CompressSvg({ className = 'w-14 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 72 44" className={className} aria-hidden="true">
      <rect x="4" y="6" width="64" height="32" rx="14" fill="#55C5E8" stroke="#123F46" strokeWidth="2.8" />
      <rect x="10" y="12" width="52" height="8" rx="4" fill="#FFFFFF" opacity="0.65" />
      <path d="M22 28 H50" stroke="#123F46" strokeWidth="2.2" strokeLinecap="round" opacity="0.35" />
    </svg>
  );
}

export function PillowSvg({ className = 'w-16 h-12' }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 50" className={className} aria-hidden="true">
      <rect x="6" y="8" width="68" height="34" rx="16" fill="#FFFFFF" stroke="#123F46" strokeWidth="2.8" />
      <rect x="14" y="14" width="52" height="10" rx="5" fill="#E0F7FF" />
      <path d="M20 34 Q40 28 60 34" stroke="#9670E8" strokeWidth="2.4" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function BlanketSvg({ className = 'w-20 h-14' }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 60" className={className} aria-hidden="true">
      <rect x="6" y="10" width="84" height="42" rx="14" fill="#3978F6" stroke="#123F46" strokeWidth="3" />
      <path d="M6 22 H90 V32 H6 Z" fill="#55C5E8" opacity="0.7" />
      <path d="M6 40 H90 V45 H6 Z" fill="#FFD34E" opacity="0.8" />
      <circle cx="24" cy="18" r="3" fill="#FFFFFF" opacity="0.8" />
      <circle cx="48" cy="18" r="3" fill="#FFFFFF" opacity="0.8" />
      <circle cx="72" cy="18" r="3" fill="#FFFFFF" opacity="0.8" />
    </svg>
  );
}

export function BowlSvg({ filled = false, className = 'w-20 h-12' }: { filled?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 96 56" className={className} aria-hidden="true">
      <path d="M12 22 H84 L76 48 H20 Z" fill="#FF6F61" stroke="#123F46" strokeWidth="3" strokeLinejoin="round" />
      <ellipse cx="48" cy="22" rx="36" ry="9" fill={filled ? '#FFD34E' : '#FFFFFF'} stroke="#123F46" strokeWidth="3" />
      {filled && (
        <>
          <circle cx="38" cy="21" r="4" fill="#A8D94D" />
          <circle cx="52" cy="20" r="4.5" fill="#FF9848" />
          <circle cx="46" cy="24" r="3.5" fill="#E11D48" />
        </>
      )}
      <path d="M26 36 H70" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.55" />
    </svg>
  );
}

export function BallSvg({ className = 'w-14 h-14' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="26" fill="#FFD34E" stroke="#123F46" strokeWidth="3" />
      <path d="M12 18 Q32 34 52 18" stroke="#FF6F61" strokeWidth="7" fill="none" strokeLinecap="round" />
      <path d="M12 46 Q32 30 52 46" stroke="#3978F6" strokeWidth="7" fill="none" strokeLinecap="round" />
      <circle cx="23" cy="22" r="5" fill="#FFFFFF" opacity="0.7" />
    </svg>
  );
}

export function ToyBallSvg({ variant = 'classic', className = 'w-12 h-12' }: { variant?: 'classic' | 'big' | 'mini'; className?: string }) {
  const palette =
    variant === 'big'
      ? { base: '#3978F6', stripeA: '#55C5E8', stripeB: '#FFD34E' }
      : variant === 'mini'
        ? { base: '#FF6F61', stripeA: '#FFD34E', stripeB: '#FFFFFF' }
        : { base: '#FFD34E', stripeA: '#FF6F61', stripeB: '#21B8A8' };
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="26" fill={palette.base} stroke="#123F46" strokeWidth="3" />
      <path d="M10 22 Q32 38 54 22" stroke={palette.stripeA} strokeWidth="7" fill="none" strokeLinecap="round" />
      <path d="M12 46 Q32 30 52 46" stroke={palette.stripeB} strokeWidth="6" fill="none" strokeLinecap="round" />
      <circle cx="22" cy="20" r="5" fill="#FFFFFF" opacity="0.75" />
    </svg>
  );
}

export function RopeSvg({ className = 'w-16 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 48" className={className} aria-hidden="true">
      <path d="M14 24 C28 12, 42 36, 56 24 C70 12, 78 30, 84 24" stroke="#FF9848" strokeWidth="9" strokeLinecap="round" fill="none" />
      <path d="M14 24 C28 12, 42 36, 56 24 C70 12, 78 30, 84 24" stroke="#123F46" strokeWidth="2" strokeDasharray="5 5" strokeLinecap="round" fill="none" />
      <circle cx="14" cy="24" r="9" fill="#FF6F61" stroke="#123F46" strokeWidth="2.6" />
      <circle cx="84" cy="24" r="9" fill="#21B8A8" stroke="#123F46" strokeWidth="2.6" />
    </svg>
  );
}

export function BlockSvg({ color = '#3978F6', label = 'A', className = 'w-11 h-11' }: { color?: string; label?: string; className?: string }) {
  return (
    <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
      <rect x="6" y="6" width="44" height="44" rx="10" fill={color} stroke="#123F46" strokeWidth="3" />
      <rect x="11" y="11" width="34" height="10" rx="5" fill="#FFFFFF" opacity="0.3" />
      <text x="28" y="37" textAnchor="middle" fontSize="22" fontWeight="800" fill="#FFFFFF" fontFamily="Fredoka, sans-serif">
        {label}
      </text>
    </svg>
  );
}

export function SqueakyToySvg({ className = 'w-12 h-12' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <ellipse cx="32" cy="36" rx="20" ry="18" fill="#FFD34E" stroke="#123F46" strokeWidth="3" />
      <circle cx="24" cy="32" r="3" fill="#123F46" />
      <circle cx="40" cy="32" r="3" fill="#123F46" />
      <path d="M26 42 Q32 47 38 42" stroke="#123F46" strokeWidth="2.8" fill="none" strokeLinecap="round" />
      <path d="M32 18 C36 8, 48 10, 44 18" fill="#FF6F61" stroke="#123F46" strokeWidth="2.4" />
      <circle cx="20" cy="24" r="3.5" fill="#FFFFFF" opacity="0.7" />
    </svg>
  );
}

export function ButterflySvg({ className = 'w-12 h-12' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <ellipse cx="20" cy="24" rx="14" ry="11" transform="rotate(-20 20 24)" fill="#FF6F61" stroke="#123F46" strokeWidth="2.4" />
      <ellipse cx="44" cy="24" rx="14" ry="11" transform="rotate(20 44 24)" fill="#FF6F61" stroke="#123F46" strokeWidth="2.4" />
      <ellipse cx="22" cy="40" rx="10" ry="9" fill="#FFD34E" stroke="#123F46" strokeWidth="2.4" />
      <ellipse cx="42" cy="40" rx="10" ry="9" fill="#FFD34E" stroke="#123F46" strokeWidth="2.4" />
      <rect x="29" y="16" width="6" height="30" rx="3" fill="#123F46" />
      <path d="M30 16 Q25 8 21 10 M34 16 Q39 8 43 10" stroke="#123F46" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function MysteryBoxSvg({ opened = false, className = 'w-14 h-14' }: { opened?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect x="10" y="26" width="44" height="30" rx="6" fill="#9670E8" stroke="#123F46" strokeWidth="3" />
      <rect x="28" y="26" width="8" height="30" fill="#FFD34E" />
      <g transform={opened ? 'translate(0,-10) rotate(-14 32 22)' : undefined}>
        <rect x="7" y="16" width="50" height="12" rx="4" fill="#7E54DB" stroke="#123F46" strokeWidth="3" />
        <rect x="28" y="16" width="8" height="12" fill="#FFD34E" />
        <circle cx="26" cy="12" r="5" fill="#FF6F61" stroke="#123F46" strokeWidth="2" />
        <circle cx="38" cy="12" r="5" fill="#FF6F61" stroke="#123F46" strokeWidth="2" />
      </g>
      {opened && <circle cx="32" cy="18" r="5" fill="#FFD34E" />}
    </svg>
  );
}

export function BasketSvg({ hasBall = false, className = 'w-20 h-14' }: { hasBall?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 92 60" className={className} aria-hidden="true">
      {hasBall && <circle cx="46" cy="20" r="14" fill="#FFD34E" stroke="#123F46" strokeWidth="2.6" />}
      <path d="M12 24 H80 L72 52 H20 Z" fill="#FF9848" stroke="#123F46" strokeWidth="3" strokeLinejoin="round" />
      <line x1="20" y1="34" x2="72" y2="34" stroke="#123F46" strokeWidth="2" opacity="0.35" />
      <line x1="23" y1="43" x2="69" y2="43" stroke="#123F46" strokeWidth="2" opacity="0.35" />
      <rect x="8" y="19" width="76" height="9" rx="4.5" fill="#FFD34E" stroke="#123F46" strokeWidth="2.8" />
    </svg>
  );
}

export function SofaSvg({ className = 'w-28 h-16' }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 68" className={className} aria-hidden="true">
      <rect x="12" y="10" width="96" height="32" rx="12" fill="#FF6F61" stroke="#123F46" strokeWidth="3" />
      <rect x="6" y="28" width="108" height="24" rx="10" fill="#FF897D" stroke="#123F46" strokeWidth="3" />
      <rect x="4" y="22" width="16" height="30" rx="8" fill="#E25144" stroke="#123F46" strokeWidth="3" />
      <rect x="100" y="22" width="16" height="30" rx="8" fill="#E25144" stroke="#123F46" strokeWidth="3" />
      <rect x="14" y="52" width="8" height="10" rx="3" fill="#123F46" />
      <rect x="98" y="52" width="8" height="10" rx="3" fill="#123F46" />
    </svg>
  );
}

export function RugSvg({ className = 'w-32 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 140 44" className={className} aria-hidden="true">
      <ellipse cx="70" cy="22" rx="64" ry="17" fill="#FFD34E" stroke="#123F46" strokeWidth="3" />
      <ellipse cx="70" cy="22" rx="46" ry="11" fill="#21B8A8" opacity="0.8" />
      <ellipse cx="70" cy="22" rx="22" ry="6" fill="#FFFFFF" opacity="0.65" />
    </svg>
  );
}

export function ForestItemSvg({ item, className = 'w-12 h-12' }: { item: 'leaf' | 'flower' | 'stone' | 'mushroom'; className?: string }) {
  if (item === 'leaf') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <path d="M12 46 C14 18, 38 10, 52 14 C50 38, 30 54, 12 46 Z" fill="#A8D94D" stroke="#123F46" strokeWidth="2.8" strokeLinejoin="round" />
        <path d="M14 46 L46 18" stroke="#155B52" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (item === 'flower') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <line x1="32" y1="34" x2="32" y2="56" stroke="#155B52" strokeWidth="4" strokeLinecap="round" />
        {[0, 60, 120, 180, 240, 300].map((deg) => (
          <ellipse key={deg} cx="32" cy="18" rx="7" ry="10" transform={`rotate(${deg} 32 30)`} fill="#FF6F61" stroke="#123F46" strokeWidth="1.8" />
        ))}
        <circle cx="32" cy="30" r="8" fill="#FFD34E" stroke="#123F46" strokeWidth="2" />
      </svg>
    );
  }
  if (item === 'stone') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <path d="M12 44 C10 26, 22 18, 38 20 C52 22, 56 34, 52 46 C46 52, 18 52, 12 44 Z" fill="#8EA7AB" stroke="#123F46" strokeWidth="2.8" />
        <ellipse cx="28" cy="29" rx="9" ry="5" fill="#DCE8E6" opacity="0.7" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect x="24" y="34" width="16" height="20" rx="6" fill="#FFF8DC" stroke="#123F46" strokeWidth="2.6" />
      <path d="M10 36 C10 14, 54 14, 54 36 Z" fill="#9670E8" stroke="#123F46" strokeWidth="2.8" strokeLinejoin="round" />
      <circle cx="24" cy="26" r="4" fill="#FFD34E" />
      <circle cx="38" cy="23" r="4.5" fill="#FFD34E" />
      <circle cx="32" cy="31" r="2.8" fill="#FFFFFF" />
    </svg>
  );
}

export function ForestLakeSvg({ splashing = false, className = 'w-full h-full' }: { splashing?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 240 100" className={className} aria-hidden="true">
      <ellipse cx="120" cy="54" rx="108" ry="38" fill="#1B57C7" stroke="#123F46" strokeWidth="3.5" opacity="0.9" />
      <ellipse cx="120" cy="52" rx="94" ry="30" fill="#3978F6" />
      <ellipse cx="115" cy="48" rx="68" ry="20" fill="#55C5E8" opacity="0.75" />
      <path d="M62 46 Q92 38 118 46" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.7" />
      <path d="M128 58 Q154 52 178 58" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" fill="none" opacity="0.6" />
      {splashing && (
        <g stroke="#FFFFFF" strokeWidth="3.2" fill="none" strokeLinecap="round">
          <ellipse cx="120" cy="52" rx="34" ry="12" opacity="0.9" />
          <ellipse cx="120" cy="52" rx="58" ry="20" opacity="0.65" />
          <path d="M100 40 L92 18 M120 36 L120 12 M140 40 L148 18" />
        </g>
      )}
    </svg>
  );
}

/**
 * Camadas SVG combináveis de roupas/acessórios do Closet diretamente sobre o mascote oficial.
 * Nunca altera a espécie nem esconde a expressão principal.
 */
export function MascotOutfitOverlay({
  hat,
  glasses,
  neck,
  outfit,
  shoes,
}: {
  hat: string;
  glasses: string;
  neck: string;
  outfit: string;
  shoes: string;
}) {
  return (
    <svg viewBox="0 0 200 200" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
      {/* OUTFIT / ROUPA / FANTASIA */}
      {outfit === 'cape_forest' && (
        <path d="M52 126 Q100 108 148 126 L160 174 Q100 186 40 174 Z" fill="#155B52" opacity="0.88" stroke="#123F46" strokeWidth="3" />
      )}
      {outfit === 'vest_cozy' && (
        <path d="M62 122 L138 122 L144 168 L56 168 Z" fill="#FF9848" opacity="0.86" stroke="#123F46" strokeWidth="3" strokeLinejoin="round" />
      )}
      {outfit === 'poncho_sky' && (
        <path d="M46 126 L100 112 L154 126 L164 158 Q100 174 36 158 Z" fill="#3978F6" opacity="0.86" stroke="#123F46" strokeWidth="3" />
      )}
      {outfit === 'tutu_stars' && (
        <g opacity="0.9">
          <path d="M50 144 Q100 128 150 144 L158 164 Q100 178 42 164 Z" fill="#9670E8" stroke="#123F46" strokeWidth="2.8" />
          <circle cx="80" cy="156" r="4" fill="#FFD34E" />
          <circle cx="100" cy="158" r="4.5" fill="#FFD34E" />
          <circle cx="120" cy="156" r="4" fill="#FFD34E" />
        </g>
      )}

      {/* SHOES / CALÇADOS */}
      {shoes === 'boots_teal' && (
        <g>
          <rect x="64" y="170" width="26" height="16" rx="7" fill="#21B8A8" stroke="#123F46" strokeWidth="3" />
          <rect x="110" y="170" width="26" height="16" rx="7" fill="#21B8A8" stroke="#123F46" strokeWidth="3" />
        </g>
      )}
      {shoes === 'sneakers_coral' && (
        <g>
          <rect x="64" y="170" width="26" height="15" rx="7" fill="#FF6F61" stroke="#123F46" strokeWidth="3" />
          <rect x="110" y="170" width="26" height="15" rx="7" fill="#FF6F61" stroke="#123F46" strokeWidth="3" />
          <line x1="68" y1="181" x2="86" y2="181" stroke="#FFFFFF" strokeWidth="2.5" />
          <line x1="114" y1="181" x2="132" y2="181" stroke="#FFFFFF" strokeWidth="2.5" />
        </g>
      )}

      {/* NECK / ACESSÓRIOS DE PESCOÇO */}
      {neck === 'scarf_leaf' && (
        <g>
          <path d="M62 122 Q100 136 138 122" stroke="#21B8A8" strokeWidth="13" strokeLinecap="round" fill="none" />
          <path d="M116 124 L128 152 L110 150 Z" fill="#A8D94D" stroke="#123F46" strokeWidth="2.2" />
        </g>
      )}
      {neck === 'scarf_coral' && (
        <g>
          <path d="M62 122 Q100 136 138 122" stroke="#FF6F61" strokeWidth="13" strokeLinecap="round" fill="none" />
          <path d="M74 126 L68 154 L84 150 Z" fill="#FFD34E" stroke="#123F46" strokeWidth="2.2" />
        </g>
      )}
      {neck === 'bow_blue' && (
        <g transform="translate(100 128)">
          <path d="M0 0 L-18 -10 L-18 10 Z" fill="#3978F6" stroke="#123F46" strokeWidth="2.2" />
          <path d="M0 0 L18 -10 L18 10 Z" fill="#3978F6" stroke="#123F46" strokeWidth="2.2" />
          <circle cx="0" cy="0" r="5" fill="#FFD34E" stroke="#123F46" strokeWidth="2" />
        </g>
      )}
      {neck === 'medal' && (
        <g>
          <path d="M78 120 L100 144 L122 120" stroke="#3978F6" strokeWidth="4" fill="none" />
          <circle cx="100" cy="148" r="10" fill="#FFD34E" stroke="#123F46" strokeWidth="2.6" />
        </g>
      )}

      {/* GLASSES / ÓCULOS */}
      {glasses === 'round' && (
        <g stroke="#123F46" strokeWidth="3.5" fill="#55C5E8" fillOpacity="0.24">
          <circle cx="81" cy="76" r="14" />
          <circle cx="119" cy="76" r="14" />
          <line x1="95" y1="76" x2="105" y2="76" />
        </g>
      )}
      {glasses === 'sun' && (
        <g stroke="#123F46" strokeWidth="3" fill="#123F46" fillOpacity="0.82">
          <rect x="66" y="66" width="28" height="19" rx="7" />
          <rect x="106" y="66" width="28" height="19" rx="7" />
          <line x1="94" y1="74" x2="106" y2="74" />
        </g>
      )}
      {glasses === 'star' && (
        <g stroke="#123F46" strokeWidth="2.8" fill="#FFD34E" fillOpacity="0.4">
          <polygon points="81,61 85,71 96,71 87,78 90,89 81,82 72,89 75,78 66,71 77,71" />
          <polygon points="119,61 123,71 134,71 125,78 128,89 119,82 110,89 113,78 104,71 115,71" />
          <line x1="92" y1="74" x2="108" y2="74" />
        </g>
      )}

      {/* HATS / CHAPÉUS */}
      {hat === 'explorer' && (
        <g>
          <ellipse cx="100" cy="40" rx="44" ry="10" fill="#FF9848" stroke="#123F46" strokeWidth="3" />
          <path d="M70 40 Q100 10 130 40 Z" fill="#FFD34E" stroke="#123F46" strokeWidth="3" />
          <rect x="74" y="32" width="52" height="6" rx="3" fill="#155B52" />
        </g>
      )}
      {hat === 'crown' && (
        <path d="M70 44 L76 18 L92 32 L100 12 L108 32 L124 18 L130 44 Z" fill="#FFD34E" stroke="#123F46" strokeWidth="3" strokeLinejoin="round" />
      )}
      {hat === 'cap' && (
        <g>
          <path d="M68 42 Q100 12 132 42 Z" fill="#3978F6" stroke="#123F46" strokeWidth="3" />
          <ellipse cx="124" cy="42" rx="22" ry="7" fill="#FF6F61" stroke="#123F46" strokeWidth="2.8" />
        </g>
      )}
      {hat === 'flower_crown' && (
        <g>
          <path d="M66 40 Q100 28 134 40" stroke="#21B8A8" strokeWidth="6" fill="none" strokeLinecap="round" />
          {[74, 92, 108, 126].map((cx, i) => (
            <circle key={cx} cx={cx} cy={i === 1 || i === 2 ? 32 : 37} r="7" fill={i % 2 === 0 ? '#FF6F61' : '#FFD34E'} stroke="#123F46" strokeWidth="2" />
          ))}
        </g>
      )}
      {hat === 'wizard' && (
        <g>
          <ellipse cx="100" cy="42" rx="40" ry="8" fill="#5B35B5" stroke="#123F46" strokeWidth="3" />
          <path d="M72 42 L100 4 L128 42 Z" fill="#9670E8" stroke="#123F46" strokeWidth="3" strokeLinejoin="round" />
          <circle cx="96" cy="24" r="4" fill="#FFD34E" />
        </g>
      )}
    </svg>
  );
}

export function RoomWallpaperOverlay({ wallpaper, roomDecor }: { wallpaper: string; roomDecor: string }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
      {wallpaper === 'stars' && (
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage: 'radial-gradient(circle, #FFD34E 2px, transparent 2.5px)',
            backgroundSize: '36px 36px',
          }}
        />
      )}
      {wallpaper === 'leaves' && (
        <div
          className="absolute inset-0 opacity-24"
          style={{
            backgroundImage: 'radial-gradient(ellipse 6px 10px at 50% 50%, #A8D94D 60%, transparent 62%)',
            backgroundSize: '42px 42px',
          }}
        />
      )}
      {wallpaper === 'rainbow' && (
        <div className="absolute inset-0 opacity-24 bg-gradient-to-r from-[#FF6F61] via-[#FFD34E] to-[#55C5E8]" />
      )}
      {wallpaper === 'waves' && (
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: 'repeating-linear-gradient(135deg, #FFFFFF 0 6px, transparent 6px 26px)',
          }}
        />
      )}
      {roomDecor === 'banners' && (
        <div className="absolute inset-x-0 top-0 flex justify-around px-6">
          {['#FF6F61', '#FFD34E', '#21B8A8', '#9670E8', '#A8D94D', '#3978F6'].map((c, i) => (
            <span
              key={i}
              className="block h-5 w-7 rounded-b-full opacity-90 shadow-xs"
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
      )}
      {roomDecor === 'lanterns' && (
        <div className="absolute inset-x-8 top-3 flex justify-between">
          {['#FFD34E', '#FF9848', '#55C5E8'].map((c, i) => (
            <span
              key={i}
              className="h-6 w-5 rounded-lg border-2 border-[#123F46]/40 shadow-lg"
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
      )}
      {roomDecor === 'plants' && (
        <div className="absolute bottom-[32%] left-4 right-4 flex justify-between opacity-75">
          <span className="h-10 w-6 rounded-t-full bg-[#155B52]" />
          <span className="h-12 w-7 rounded-t-full bg-[#A8D94D]" />
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * ETAPA 1 — BRINQUEDOS EXPANDIDOS (Saluve 2.0 SVGs, zero emojis)
 * ============================================================================ */

export function PlushSvg({ hugging = false, className = 'w-14 h-14' }: { hugging?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      {/* Ears */}
      <ellipse cx="22" cy="15" rx="7" ry="11" transform="rotate(-14 22 15)" fill="#21B8A8" stroke="#123F46" strokeWidth="2.8" />
      <ellipse cx="42" cy="15" rx="7" ry="11" transform="rotate(14 42 15)" fill="#21B8A8" stroke="#123F46" strokeWidth="2.8" />
      <ellipse cx="22" cy="16" rx="3.2" ry="6" transform="rotate(-14 22 16)" fill="#55C5E8" />
      <ellipse cx="42" cy="16" rx="3.2" ry="6" transform="rotate(14 42 16)" fill="#55C5E8" />
      {/* Body/head */}
      <rect x="13" y="21" width="38" height="33" rx="16" fill="#21B8A8" stroke="#123F46" strokeWidth="3" />
      {/* Arms */}
      <ellipse cx="12" cy="39" rx="6" ry="9" transform={hugging ? 'rotate(-26 12 39)' : 'rotate(12 12 39)'} fill="#21B8A8" stroke="#123F46" strokeWidth="2.6" />
      <ellipse cx="52" cy="39" rx="6" ry="9" transform={hugging ? 'rotate(26 52 39)' : 'rotate(-12 52 39)'} fill="#21B8A8" stroke="#123F46" strokeWidth="2.6" />
      {/* Belly patch */}
      <ellipse cx="32" cy="43" rx="11" ry="8" fill="#FFFFFF" opacity="0.92" />
      {/* Stitched heart patch */}
      <path d="M32 47 C27 43, 25 39, 28.5 38 C30.4 37.5, 32 39.4, 32 39.4 C32 39.4, 33.6 37.5, 35.5 38 C39 39, 37 43, 32 47 Z" fill="#FF6F61" stroke="#123F46" strokeWidth="1.4" />
      {/* Face */}
      <circle cx="25" cy="31" r="2.6" fill="#123F46" />
      <circle cx="39" cy="31" r="2.6" fill="#123F46" />
      <path d="M29 34 Q32 37 35 34" stroke="#123F46" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      {hugging && (
        <g fill="#FF6F61" opacity="0.9">
          <path d="M12 18 C9 15, 7 12, 9.6 11 C11 10.6, 12 12, 12 12 C12 12, 13 10.6, 14.4 11 C17 12, 15 15, 12 18 Z" />
          <path d="M52 16 C49.5 13.5, 48 11, 50.1 10.2 C51.2 9.8, 52 11, 52 11 C52 11, 52.8 9.8, 53.9 10.2 C56 11, 54.5 13.5, 52 16 Z" />
        </g>
      )}
    </svg>
  );
}

export function DiscSvg({ spinning = false, className = 'w-14 h-9' }: { spinning?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 80 42" className={className} aria-hidden="true">
      <ellipse cx="40" cy="24" rx="34" ry="13" fill="#3978F6" stroke="#123F46" strokeWidth="3" />
      <ellipse cx="40" cy="19" rx="31" ry="10.5" fill="#55C5E8" stroke="#123F46" strokeWidth="2.5" />
      <ellipse cx="40" cy="18" rx="20" ry="6.5" fill="#FFD34E" stroke="#123F46" strokeWidth="2" />
      <ellipse cx="40" cy="17.5" rx="9" ry="3.2" fill="#FF6F61" />
      {spinning && (
        <>
          <path d="M6 19 Q12 10 22 9" stroke="#FFFFFF" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.85" />
          <path d="M58 29 Q68 28 74 20" stroke="#FFFFFF" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.85" />
        </>
      )}
    </svg>
  );
}

export function RattleSvg({ shaking = false, className = 'w-12 h-14' }: { shaking?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      {shaking && (
        <g stroke="#21B8A8" strokeWidth="2.8" fill="none" strokeLinecap="round" opacity="0.9">
          <path d="M10 18 Q5 24 10 30" />
          <path d="M54 18 Q59 24 54 30" />
          <path d="M4 14 Q-1 24 4 34" opacity="0.6" />
          <path d="M60 14 Q65 24 60 34" opacity="0.6" />
        </g>
      )}
      <rect x="27" y="34" width="10" height="22" rx="5" fill="#FF9848" stroke="#123F46" strokeWidth="2.8" />
      <circle cx="32" cy="56" r="5" fill="#FFD34E" stroke="#123F46" strokeWidth="2.6" />
      <circle cx="32" cy="23" r="16" fill="#FF6F61" stroke="#123F46" strokeWidth="3" />
      <path d="M17 23 Q32 30 47 23" stroke="#FFD34E" strokeWidth="5.5" fill="none" strokeLinecap="round" />
      <circle cx="25" cy="17" r="2.8" fill="#FFFFFF" opacity="0.8" />
      <circle cx="39" cy="19" r="2.2" fill="#21B8A8" />
      <circle cx="31" cy="29" r="2.2" fill="#55C5E8" />
    </svg>
  );
}

export type SorterShape = 'circle' | 'triangle' | 'square';

export function SorterPieceSvg({ shape, className = 'w-11 h-11' }: { shape: SorterShape; className?: string }) {
  return (
    <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
      {shape === 'circle' && (
        <>
          <circle cx="28" cy="28" r="21" fill="#FF6F61" stroke="#123F46" strokeWidth="3.2" />
          <circle cx="21" cy="21" r="5" fill="#FFFFFF" opacity="0.55" />
        </>
      )}
      {shape === 'triangle' && (
        <>
          <polygon points="28,7 50,47 6,47" fill="#FFD34E" stroke="#123F46" strokeWidth="3.2" strokeLinejoin="round" />
          <line x1="28" y1="15" x2="21" y2="30" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" opacity="0.65" />
        </>
      )}
      {shape === 'square' && (
        <>
          <rect x="8" y="8" width="40" height="40" rx="8" fill="#3978F6" stroke="#123F46" strokeWidth="3.2" />
          <rect x="13" y="13" width="30" height="9" rx="4" fill="#FFFFFF" opacity="0.4" />
        </>
      )}
    </svg>
  );
}

export function ShapeSorterSvg({
  filled = { circle: false, triangle: false, square: false },
  className = 'w-44 h-16',
}: {
  filled?: Record<SorterShape, boolean>;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 180 64" className={className} aria-hidden="true">
      <rect x="4" y="6" width="172" height="52" rx="14" fill="#155B52" stroke="#123F46" strokeWidth="3.2" />
      <rect x="10" y="12" width="160" height="40" rx="10" fill="#21B8A8" />
      {/* Circle slot */}
      <circle cx="42" cy="32" r="15" fill={filled.circle ? '#FF6F61' : '#123F46'} opacity={filled.circle ? 1 : 0.45} stroke="#123F46" strokeWidth="2.4" />
      {/* Triangle slot */}
      <polygon points="90,17 107,46 73,46" fill={filled.triangle ? '#FFD34E' : '#123F46'} opacity={filled.triangle ? 1 : 0.45} stroke="#123F46" strokeWidth="2.4" strokeLinejoin="round" />
      {/* Square slot */}
      <rect x="123" y="18" width="28" height="28" rx="6" fill={filled.square ? '#3978F6' : '#123F46'} opacity={filled.square ? 1 : 0.45} stroke="#123F46" strokeWidth="2.4" />
    </svg>
  );
}

export function BubbleWandSvg({ className = 'w-12 h-12' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <line x1="22" y1="54" x2="36" y2="32" stroke="#9670E8" strokeWidth="6" strokeLinecap="round" />
      <line x1="22" y1="54" x2="36" y2="32" stroke="#123F46" strokeWidth="2" strokeLinecap="round" />
      <circle cx="42" cy="22" r="12" fill="#55C5E8" fillOpacity="0.35" stroke="#123F46" strokeWidth="3" />
      <circle cx="42" cy="22" r="8" fill="none" stroke="#FFFFFF" strokeWidth="2" opacity="0.85" />
      <circle cx="18" cy="18" r="6" fill="#55C5E8" fillOpacity="0.45" stroke="#123F46" strokeWidth="2" />
      <circle cx="16" cy="16" r="2" fill="#FFFFFF" />
    </svg>
  );
}

export function BubbleSvg({ tint = '#55C5E8', className = 'w-11 h-11' }: { tint?: string; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <circle cx="24" cy="24" r="20" fill={tint} fillOpacity="0.32" stroke="#123F46" strokeWidth="2" strokeOpacity="0.6" />
      <circle cx="24" cy="24" r="17" fill="none" stroke="#FFFFFF" strokeWidth="2.4" opacity="0.7" />
      <ellipse cx="16" cy="15" rx="5.5" ry="3.2" transform="rotate(-32 16 15)" fill="#FFFFFF" opacity="0.9" />
      <circle cx="32" cy="33" r="2.2" fill="#FFFFFF" opacity="0.75" />
    </svg>
  );
}

export function SensorySpinnerSvg({ className = 'w-12 h-12' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="26" fill="#123F46" />
      <path d="M32 32 L32 8 A24 24 0 0 1 56 32 Z" fill="#FF6F61" />
      <path d="M32 32 L56 32 A24 24 0 0 1 32 56 Z" fill="#FFD34E" />
      <path d="M32 32 L32 56 A24 24 0 0 1 8 32 Z" fill="#21B8A8" />
      <path d="M32 32 L8 32 A24 24 0 0 1 32 8 Z" fill="#9670E8" />
      <circle cx="32" cy="32" r="9" fill="#FFFFFF" stroke="#123F46" strokeWidth="2.8" />
      <circle cx="32" cy="32" r="4" fill="#3978F6" />
    </svg>
  );
}

export function ToyPreviewSvg({ toyId, className = 'w-9 h-9' }: { toyId: string; className?: string }) {
  switch (toyId) {
    case 'ball_classic':
      return <ToyBallSvg variant="classic" className={className} />;
    case 'ball_big':
      return <ToyBallSvg variant="big" className={className} />;
    case 'ball_mini':
      return <ToyBallSvg variant="mini" className={className} />;
    case 'rope':
      return <RopeSvg className={className} />;
    case 'plush':
      return <PlushSvg className={className} />;
    case 'disc':
      return <DiscSvg className={className} />;
    case 'rattle':
      return <RattleSvg className={className} />;
    case 'sorter':
      return <ShapeSorterSvg className={className} />;
    case 'bubbles':
      return <BubbleWandSvg className={className} />;
    case 'sensory':
      return <SensorySpinnerSvg className={className} />;
    case 'blocks':
      return <BlockSvg color="#3978F6" label="A" className={className} />;
    case 'squeaky':
      return <SqueakyToySvg className={className} />;
    case 'butterfly':
      return <ButterflySvg className={className} />;
    case 'mystery_box':
      return <MysteryBoxSvg className={className} />;
    case 'pillow':
      return <PillowSvg className={className} />;
    case 'basket':
      return <BasketSvg className={className} />;
    default:
      return <ToyBallSvg variant="classic" className={className} />;
  }
}


