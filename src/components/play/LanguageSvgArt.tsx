import {
  Apple,
  Armchair,
  BedDouble,
  Bird,
  BookOpen,
  Cat,
  Circle,
  CupSoda,
  Ear,
  Eye,
  Fish,
  Footprints,
  Hand,
  Heart,
  Lamp,
  MessageCircle,
  Moon,
  Rabbit,
  Smile,
  Sparkles,
  Star,
  Sun,
  Turtle,
  Waves,
} from 'lucide-react';
import type { LanguageItem } from '../../lib/languagesCurriculum';

interface LanguageSvgArtProps {
  item: LanguageItem;
  sizeClass?: string;
}

/**
 * Ilustrações SVG próprias (zero emojis) para vocabulário e jogos de escuta/associação.
 */
export function LanguageSvgArt({ item, sizeClass = 'w-14 h-14' }: LanguageSvgArtProps) {
  if (item.glyph === 'color_dot') {
    return (
      <svg viewBox="0 0 64 64" className={sizeClass} aria-hidden="true">
        <circle cx="32" cy="32" r="26" fill={item.color} stroke="#FFFFFF" strokeWidth="4" />
        <ellipse cx="24" cy="22" rx="8" ry="5" fill="#FFFFFF" fillOpacity="0.35" transform="rotate(-25 24 22)" />
      </svg>
    );
  }

  if (item.glyph === 'number_dots') {
    const count = Math.min(6, Math.max(1, item.count || 1));
    return (
      <div
        className={`${sizeClass} rounded-2xl bg-white border-2 flex flex-wrap items-center justify-center gap-1 p-1.5`}
        style={{ borderColor: item.color }}
        aria-hidden="true"
      >
        {Array.from({ length: count }).map((_, i) => (
          <span
            key={i}
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: item.color }}
          />
        ))}
      </div>
    );
  }

  if (item.glyph === 'banana') {
    return (
      <svg viewBox="0 0 64 64" className={sizeClass} aria-hidden="true">
        <path
          d="M16 44 C18 22, 38 14, 48 18 C42 28, 36 42, 22 48 Z"
          fill="#F59E0B"
          stroke="#B45309"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <circle cx="47" cy="18" r="2.5" fill="#78350F" />
      </svg>
    );
  }

  if (item.glyph === 'carrot') {
    return (
      <svg viewBox="0 0 64 64" className={sizeClass} aria-hidden="true">
        <path d="M24 20 L40 20 L32 54 Z" fill="#FF9848" stroke="#C2410C" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M32 20 C26 12, 20 10, 18 14 M32 20 C32 8, 34 8, 36 14 M32 20 C38 12, 44 10, 46 14" stroke="#15803D" strokeWidth="3" strokeLinecap="round" fill="none" />
      </svg>
    );
  }

  if (item.glyph === 'bread') {
    return (
      <svg viewBox="0 0 64 64" className={sizeClass} aria-hidden="true">
        <rect x="10" y="24" width="44" height="24" rx="10" fill="#D97706" stroke="#92400E" strokeWidth="2.5" />
        <path d="M20 26 L24 38 M32 26 L36 38 M44 26 L46 36" stroke="#FEF3C7" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (item.glyph === 'ball') {
    return (
      <svg viewBox="0 0 64 64" className={sizeClass} aria-hidden="true">
        <circle cx="32" cy="32" r="24" fill="#FF6F61" stroke="#FFFFFF" strokeWidth="3" />
        <path d="M12 28 Q32 40 52 28" stroke="#FFF0EB" strokeWidth="3.5" fill="none" />
        <path d="M22 10 Q32 32 22 54" stroke="#FFF0EB" strokeWidth="3.5" fill="none" />
      </svg>
    );
  }

  if (item.glyph === 'fox') {
    return (
      <svg viewBox="0 0 64 64" className={sizeClass} aria-hidden="true">
        <polygon points="14,14 26,24 16,32" fill="#FF6F61" stroke="#9A2A1F" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="50,14 38,24 48,32" fill="#FF6F61" stroke="#9A2A1F" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="32" cy="35" r="18" fill="#FF6F61" stroke="#9A2A1F" strokeWidth="2" />
        <path d="M18 38 Q32 54 46 38 Q38 42 32 42 Q26 42 18 38 Z" fill="#FFFFFF" />
        <circle cx="25" cy="33" r="2.6" fill="#123F46" />
        <circle cx="39" cy="33" r="2.6" fill="#123F46" />
        <circle cx="32" cy="40" r="3" fill="#123F46" />
      </svg>
    );
  }

  const iconMap: Record<string, typeof Sun> = {
    turtle: Turtle,
    bird: Bird,
    rabbit: Rabbit,
    cat: Cat,
    fish: Fish,
    apple: Apple,
    water: Waves,
    cup: CupSoda,
    eye: Eye,
    hand: Hand,
    ear: Ear,
    heart: Heart,
    smile: Smile,
    foot: Footprints,
    sun: Sun,
    moon: Moon,
    star: Star,
    bed: BedDouble,
    book: BookOpen,
    chair: Armchair,
    lamp: Lamp,
    chat: MessageCircle,
  };

  const Icon = iconMap[item.glyph] || Circle;
  return (
    <div
      className={`${sizeClass} rounded-2xl flex items-center justify-center border-2 border-white shadow-xs`}
      style={{ backgroundColor: `${item.color}1F`, color: item.color }}
      aria-hidden="true"
    >
      <Icon className="w-[58%] h-[58%]" strokeWidth={2.2} />
      {!iconMap[item.glyph] && <Sparkles className="w-4 h-4" />}
    </div>
  );
}
