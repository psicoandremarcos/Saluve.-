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
