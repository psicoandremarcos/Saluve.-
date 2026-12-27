import React from 'react';

/**
 * Lumi, personagem infantil virtual original da Saluve: outra criança
 * amigável que conduz a aula. Não é avatar estático nem mascote animal:
 * pisca, acena, balança, reage com expressões e move a boca enquanto o
 * áudio da fala é reproduzido (sincronia aproximada com o TTS).
 */
export type TutorMood = 'idle' | 'speaking' | 'listening' | 'happy' | 'encouraging' | 'surprised' | 'thinking';

interface Props {
  mood: TutorMood;
  speaking?: boolean;
  className?: string;
}

const moodLabel: Record<TutorMood, string> = {
  idle: 'Lumi, a amiga virtual da Saluve, esperando para começar a aula',
  speaking: 'Lumi falando e ensinando',
  listening: 'Lumi escutando com atenção',
  happy: 'Lumi comemorando com alegria',
  encouraging: 'Lumi incentivando a tentar de novo',
  surprised: 'Lumi surpresa',
  thinking: 'Lumi pensando na próxima parte da aula',
};

export const LanguageTutorCharacter: React.FC<Props> = ({ mood, speaking = false, className = '' }) => {
  const mouthOpen = speaking || mood === 'speaking';
  const happy = mood === 'happy';
  const surprised = mood === 'surprised';
  const listening = mood === 'listening';
  return (
    <div className={`relative ${className}`} role="img" aria-label={moodLabel[mood]}>
      <style>{`
        @keyframes lumi-bob { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-6px) } }
        @keyframes lumi-celebrate { 0%,100% { transform: translateY(0) rotate(-1.5deg) } 50% { transform: translateY(-14px) rotate(1.5deg) } }
        @keyframes lumi-talk { 0%,100% { transform: scaleY(.35) } 50% { transform: scaleY(1) } }
        @keyframes lumi-blink { 0%,92%,100% { transform: scaleY(1) } 95% { transform: scaleY(.08) } }
        @keyframes lumi-wave { 0%,100% { transform: rotate(0deg) } 50% { transform: rotate(-24deg) } }
        @keyframes lumi-listen { 0%,100% { transform: rotate(-2deg) } 50% { transform: rotate(2.5deg) } }
        @keyframes lumi-sparkle { 0%,100% { opacity:.15; transform: scale(.7) } 50% { opacity:1; transform: scale(1.15) } }
        .lumi-body { transform-origin: 100px 190px; animation: lumi-bob 2.8s ease-in-out infinite; }
        .lumi-happy { animation: lumi-celebrate .7s ease-in-out infinite; }
        .lumi-listening { animation: lumi-listen 1.6s ease-in-out infinite; }
        .lumi-mouth { transform-origin: 100px 108px; }
        .lumi-talking { animation: lumi-talk .28s ease-in-out infinite; }
        .lumi-eye { transform-origin: center; transform-box: fill-box; animation: lumi-blink 4.2s infinite; }
        .lumi-arm-wave { transform-origin: 142px 138px; animation: lumi-wave 1.1s ease-in-out infinite; }
        .lumi-sparkle { transform-origin: center; transform-box: fill-box; animation: lumi-sparkle 1s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) { .lumi-body,.lumi-happy,.lumi-listening,.lumi-talking,.lumi-eye,.lumi-arm-wave,.lumi-sparkle { animation: none; } }
      `}</style>
      <svg viewBox="0 0 200 220" className="h-full w-full drop-shadow-xl" aria-hidden="true">
        {(happy || mood === 'encouraging') && (
          <g fill="#f59e0b">
            <path className="lumi-sparkle" d="M28 52l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" />
            <path className="lumi-sparkle" style={{ animationDelay: '.3s' }} d="M170 40l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" />
            <circle className="lumi-sparkle" style={{ animationDelay: '.55s' }} cx="178" cy="96" r="5" fill="#14b8a6" />
          </g>
        )}
        <g className={`lumi-body ${happy ? 'lumi-happy' : ''} ${listening ? 'lumi-listening' : ''}`}>
          {/* pernas e tênis */}
          <rect x="78" y="182" width="16" height="24" rx="7" fill="#334155" />
          <rect x="108" y="182" width="16" height="24" rx="7" fill="#334155" />
          <ellipse cx="84" cy="210" rx="15" ry="7" fill="#f97316" />
          <ellipse cx="118" cy="210" rx="15" ry="7" fill="#f97316" />
          {/* braço esquerdo */}
          <path d="M64 140 Q38 158 42 182" stroke="#0d9488" strokeWidth="17" strokeLinecap="round" fill="none" />
          <circle cx="43" cy="184" r="9" fill="#f2c29b" />
          {/* braço direito: acena / comemora */}
          <g className={happy || mood === 'idle' || mood === 'encouraging' ? 'lumi-arm-wave' : ''}>
            <path d="M138 140 Q166 122 168 94" stroke="#0d9488" strokeWidth="17" strokeLinecap="round" fill="none" />
            <circle cx="169" cy="90" r="10" fill="#f2c29b" />
          </g>
          {/* moletom Saluve */}
          <path d="M58 132 Q100 116 142 132 L148 190 Q100 202 52 190 Z" fill="#14b8a6" />
          <path d="M58 132 Q100 116 142 132 L144 148 Q100 134 56 148 Z" fill="#0d9488" />
          <circle cx="100" cy="166" r="17" fill="#ecfeff" />
          <path d="M90 166 q10-13 20 0 q-10 12-20 0" fill="none" stroke="#f97316" strokeWidth="4" strokeLinecap="round" />
          {/* pescoço e rosto */}
          <rect x="90" y="112" width="20" height="20" rx="8" fill="#eab08a" />
          <ellipse cx="100" cy="82" rx="46" ry="48" fill="#f2c29b" />
          <circle cx="55" cy="86" r="9" fill="#f2c29b" />
          <circle cx="145" cy="86" r="9" fill="#f2c29b" />
          {/* cabelo cacheado original */}
          <g fill="#3b2416">
            <circle cx="62" cy="52" r="17" /><circle cx="82" cy="38" r="19" /><circle cx="104" cy="34" r="20" />
            <circle cx="126" cy="40" r="18" /><circle cx="142" cy="56" r="15" /><circle cx="54" cy="72" r="12" /><circle cx="148" cy="74" r="12" />
          </g>
          <path d="M132 30 q14-10 22 2 q-12 8-22-2" fill="#f97316" />
          {/* sobrancelhas conforme a emoção */}
          <path d={surprised ? 'M68 66 q10-8 20-2' : mood === 'thinking' ? 'M68 70 q10-3 20 2' : 'M68 68 q10-6 20-1'} stroke="#3b2416" strokeWidth="4" strokeLinecap="round" fill="none" />
          <path d={surprised ? 'M112 64 q10-6 20 2' : 'M112 67 q10-5 20 1'} stroke="#3b2416" strokeWidth="4" strokeLinecap="round" fill="none" />
          {/* olhos */}
          {happy ? (
            <g stroke="#1f2937" strokeWidth="5" strokeLinecap="round" fill="none">
              <path d="M68 84 q10-10 20 0" /><path d="M112 84 q10-10 20 0" />
            </g>
          ) : (
            <g className="lumi-eye">
              <ellipse cx="78" cy="84" rx={surprised ? 8 : 6.5} ry={surprised ? 10 : 8.5} fill="#1f2937" />
              <ellipse cx="122" cy="84" rx={surprised ? 8 : 6.5} ry={surprised ? 10 : 8.5} fill="#1f2937" />
              <circle cx="80.5" cy="81" r="2.2" fill="#fff" /><circle cx="124.5" cy="81" r="2.2" fill="#fff" />
            </g>
          )}
          <ellipse cx="66" cy="100" rx="9" ry="5.5" fill="#fda4af" opacity=".75" />
          <ellipse cx="134" cy="100" rx="9" ry="5.5" fill="#fda4af" opacity=".75" />
          <path d="M100 88 q4 7-2 10" stroke="#d99a6c" strokeWidth="3.5" strokeLinecap="round" fill="none" />
          {/* boca: move enquanto fala */}
          {mouthOpen ? (
            <g className="lumi-mouth lumi-talking">
              <ellipse cx="100" cy="110" rx="11" ry="9" fill="#7f1d1d" />
              <ellipse cx="100" cy="114" rx="7" ry="4" fill="#f472b6" />
            </g>
          ) : surprised ? (
            <ellipse cx="100" cy="111" rx="7" ry="9" fill="#7f1d1d" />
          ) : (
            <path d={happy || mood === 'encouraging' ? 'M84 106 q16 16 32 0' : 'M88 107 q12 10 24 0'} stroke="#7f1d1d" strokeWidth="4.5" strokeLinecap="round" fill="none" />
          )}
          {listening && (
            <g stroke="#0d9488" strokeWidth="4" strokeLinecap="round" fill="none">
              <path d="M158 74 q10 12 0 26" /><path d="M170 64 q16 22 0 46" opacity=".55" />
            </g>
          )}
        </g>
      </svg>
    </div>
  );
};
