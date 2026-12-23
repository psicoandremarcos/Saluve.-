import { motion, type Transition } from 'framer-motion';
import type { PetSpecies } from '../../types/saluve';

export type MascotAction =
  | 'idle'
  | 'walk'
  | 'sniff'
  | 'pet'
  | 'eating'
  | 'celebrate'
  | 'rest'
  | 'sleep'
  | 'tail_wag'
  | 'shell_hide'
  | 'shell_peek'
  | 'fly'
  | 'sing'
  | 'wing_flap'
  | 'lie'
  | 'stand'
  | 'curl'
  | 'uncurl'
  | 'jump'
  | 'ear_play'
  | 'play';

export interface MascotRigProps {
  species: PetSpecies;
  action: MascotAction;
  accessory?: string;
  reducedMotion: boolean;
}

const EASE_SOFT = [0.42, 0, 0.58, 1] as const;

/**
 * Garante que todas as articulações SVG girem exatamente em torno do eixo local (0, 0)
 * definido pelo `<g transform="translate(x, y)">` pai em todos os navegadores e WebViews.
 */
const PIVOT = {
  transformOrigin: '0px 0px',
  transformBox: 'view-box',
} as const;

function repeatInf(duration: number, ease: readonly [number, number, number, number] = EASE_SOFT): Transition {
  return { duration, repeat: Infinity, ease };
}

function getEyeState(action: MascotAction): 'open' | 'happy' | 'closed' {
  if (action === 'sleep' || action === 'rest') return 'closed';
  if (action === 'pet' || action === 'celebrate' || action === 'eating' || action === 'sing' || action === 'stand') {
    return 'happy';
  }
  return 'open';
}

/* -------------------------------------------------------------------------- */
/* Reusable Facial Features (glossy storybook eyes, blink, happy crescent)    */
/* -------------------------------------------------------------------------- */

function StorybookEye({
  x,
  y,
  rx = 6.2,
  ry = 6.8,
  state,
  strokeColor = '#3A2112',
  reducedMotion,
  delay = 0,
}: {
  x: number;
  y: number;
  rx?: number;
  ry?: number;
  state: 'open' | 'happy' | 'closed';
  strokeColor?: string;
  reducedMotion: boolean;
  delay?: number;
}) {
  if (state === 'closed') {
    return (
      <g transform={`translate(${x}, ${y})`}>
        <path
          d={`M ${-rx} 1 Q 0 ${ry * 0.85} ${rx} 1`}
          fill="none"
          stroke={strokeColor}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      </g>
    );
  }
  if (state === 'happy') {
    return (
      <g transform={`translate(${x}, ${y})`}>
        <path
          d={`M ${-rx * 0.95} ${ry * 0.25} Q 0 ${-ry * 0.95} ${rx * 0.95} ${ry * 0.25}`}
          fill="none"
          stroke={strokeColor}
          strokeWidth="3"
          strokeLinecap="round"
        />
      </g>
    );
  }
  return (
    <g transform={`translate(${x}, ${y})`}>
      <motion.g
        style={PIVOT}
        animate={
          reducedMotion
            ? { scaleY: 1 }
            : { scaleY: [1, 1, 1, 0.08, 1, 1, 1, 1, 0.08, 1] }
        }
        transition={
          reducedMotion
            ? undefined
            : {
                duration: 5.2,
                repeat: Infinity,
                times: [0, 0.36, 0.39, 0.415, 0.44, 0.78, 0.82, 0.85, 0.875, 0.9],
                delay,
              }
        }
      >
        <ellipse cx="0" cy="0" rx={rx} ry={ry} fill="#2A1A12" />
        <ellipse cx={-rx * 0.28} cy={-ry * 0.32} rx={rx * 0.36} ry={ry * 0.34} fill="#FFFFFF" />
        <circle cx={rx * 0.28} cy={ry * 0.26} r={rx * 0.16} fill="#FFF3E0" opacity="0.9" />
      </motion.g>
    </g>
  );
}

/* -------------------------------------------------------------------------- */
/* Wearable Accessories attached directly to anatomical joints                */
/* -------------------------------------------------------------------------- */

function AccessoryNeck({
  accessory,
  x,
  y,
  scale = 1,
  reducedMotion,
  action,
}: {
  accessory?: string;
  x: number;
  y: number;
  scale?: number;
  reducedMotion: boolean;
  action: MascotAction;
}) {
  if (accessory === 'scarf_leaf') {
    const active = action === 'walk' || action === 'fly' || action === 'jump' || action === 'celebrate' || action === 'play';
    return (
      <g transform={`translate(${x}, ${y}) scale(${scale})`}>
        {/* Flowing tail end hinged at knot */}
        <g transform="translate(4, 5)">
          <motion.path
            style={PIVOT}
            d="M 4 -1 Q 20 9 22 25 Q 12 27 4 19 Q 0 11 -2 1 Z"
            fill="#2AA66C"
            stroke="#145A38"
            strokeWidth="2.4"
            strokeLinejoin="round"
            animate={
              reducedMotion
                ? { rotate: 0 }
                : active
                  ? { rotate: [-14, 18, -14] }
                  : { rotate: [-4, 6, -4] }
            }
            transition={repeatInf(active ? 0.55 : 2.8)}
          />
        </g>
        {/* Collar band */}
        <path
          d="M -26 -2 Q 0 11 26 -2 Q 28 7 22 10 Q 0 19 -22 10 Q -28 7 -26 -2 Z"
          fill="#1F8A5B"
          stroke="#145A38"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path
          d="M -18 2 Q 0 10 18 2"
          fill="none"
          stroke="#6EE7B7"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        {/* Knot leaf */}
        <circle cx="0" cy="7" r="4.8" fill="#34D399" stroke="#145A38" strokeWidth="2" />
      </g>
    );
  }
  if (accessory === 'gold_star') {
    return (
      <g transform={`translate(${x}, ${y + 10}) scale(${scale * 0.92})`}>
        <motion.g
          style={PIVOT}
          animate={reducedMotion ? undefined : { rotate: [-5, 5, -5], scale: [1, 1.09, 1] }}
          transition={repeatInf(2.6)}
        >
          <path
            d="M 0 -13 L 3.8 -4.4 L 13 -3.5 L 6 2.8 L 8.1 12 L 0 7.2 L -8.1 12 L -6 2.8 L -13 -3.5 L -3.8 -4.4 Z"
            fill="#FFD23F"
            stroke="#9A5B00"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="-2.2" cy="-2.5" r="2.2" fill="#FFFBEB" opacity="0.9" />
        </motion.g>
      </g>
    );
  }
  return null;
}

function AccessoryHead({
  accessory,
  x,
  y,
  scale = 1,
  rotation = 0,
}: {
  accessory?: string;
  x: number;
  y: number;
  scale?: number;
  rotation?: number;
}) {
  if (accessory === 'sun_hat') {
    return (
      <g transform={`translate(${x}, ${y}) rotate(${rotation}) scale(${scale})`}>
        <ellipse cx="0" cy="6" rx="34" ry="8.5" fill="#E8B44C" stroke="#7A4F0C" strokeWidth="2.4" />
        <path
          d="M -20 5 Q -19 -20 0 -22 Q 19 -20 20 5 Z"
          fill="#F6CB63"
          stroke="#7A4F0C"
          strokeWidth="2.4"
        />
        <path d="M -20 0 Q 0 6 20 0 L 20 6 Q 0 11 -20 6 Z" fill="#1F8A5B" stroke="#145A38" strokeWidth="1.6" />
        <path
          d="M -10 -14 Q -2 -18 8 -14"
          fill="none"
          stroke="#FFF5CC"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.85"
        />
      </g>
    );
  }
  if (accessory === 'blue_ribbon') {
    return (
      <g transform={`translate(${x + 12}, ${y + 2}) rotate(${rotation + 14}) scale(${scale * 0.9})`}>
        <path
          d="M 0 0 Q -14 -12 -18 -1 Q -19 9 -4 4 Z"
          fill="#259BE0"
          stroke="#134E73"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M 0 0 Q 14 -12 18 -1 Q 19 9 4 4 Z"
          fill="#38BDF8"
          stroke="#134E73"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path d="M -3 4 L -10 17 L -2 13 L 0 4" fill="#0B74B8" stroke="#134E73" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M 3 4 L 10 17 L 2 13 L 0 4" fill="#259BE0" stroke="#134E73" strokeWidth="1.8" strokeLinejoin="round" />
        <circle cx="0" cy="1" r="4.8" fill="#BAE6FD" stroke="#134E73" strokeWidth="2.2" />
      </g>
    );
  }
  return null;
}

/* -------------------------------------------------------------------------- */
/* Ground Dust / Scent Ripples (SVG vector accents anchored to rig)           */
/* -------------------------------------------------------------------------- */

function SniffLines({ x, y, show }: { x: number; y: number; show: boolean }) {
  if (!show) return null;
  return (
    <g transform={`translate(${x}, ${y})`}>
      {[0, 0.25].map((delay, i) => (
        <motion.path
          key={i}
          d={i === 0 ? 'M 0 -4 Q 8 -9 14 -3' : 'M 4 5 Q 11 1 17 7'}
          fill="none"
          stroke="#8C5A3C"
          strokeWidth="2.2"
          strokeLinecap="round"
          initial={{ opacity: 0, x: -2 }}
          animate={{ opacity: [0, 0.9, 0], x: [0, 8, 13] }}
          transition={{ duration: 0.95, repeat: Infinity, delay }}
        />
      ))}
    </g>
  );
}

function StepDust({ show, y = 200 }: { show: boolean; y?: number }) {
  if (!show) return null;
  return (
    <g>
      {[-34, 34].map((offset, i) => (
        <motion.circle
          key={i}
          cx={120 + offset}
          cy={y}
          r="5"
          fill="#E6D5BE"
          style={{ transformOrigin: `${120 + offset}px ${y}px`, transformBox: 'view-box' }}
          animate={{ opacity: [0, 0.65, 0], scale: [0.5, 1.35, 1.8], x: [0, offset > 0 ? 12 : -12] }}
          transition={{ duration: 0.7, repeat: Infinity, delay: i * 0.35 }}
        />
      ))}
    </g>
  );
}

/* ========================================================================== */
/* 1. RAPOSA EXPLORADORA (articulated tail, ears, sniff, walk, pet, chew)     */
/* ========================================================================== */

function FoxRig({ action, accessory, reducedMotion }: Omit<MascotRigProps, 'species'>) {
  const eyeState = getEyeState(action);
  const walking = action === 'walk';
  const sniffing = action === 'sniff';
  const wagging = action === 'tail_wag' || action === 'pet' || action === 'celebrate' || action === 'play';
  const eating = action === 'eating';
  const sleepy = action === 'sleep' || action === 'rest';

  return (
    <svg viewBox="0 0 240 240" className="w-full h-full overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id="foxFur" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFA240" />
          <stop offset="60%" stopColor="#EE7A20" />
          <stop offset="100%" stopColor="#CF5B12" />
        </linearGradient>
        <linearGradient id="foxBelly" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFF8EE" />
          <stop offset="100%" stopColor="#F2DFC4" />
        </linearGradient>
      </defs>

      <StepDust show={!reducedMotion && walking} y={201} />

      <g transform="translate(120, 198)">
        <motion.g
          style={PIVOT}
          animate={
            reducedMotion
              ? undefined
              : action === 'celebrate'
                ? { y: [0, -18, 0, -12, 0] }
                : action === 'walk'
                  ? { x: [-12, 12, -12], y: [0, -6, 0, -6, 0] }
                  : action === 'pet'
                    ? { scaleY: [1, 0.94, 1.03, 1], scaleX: [1, 1.04, 0.98, 1] }
                    : sleepy
                      ? { y: action === 'sleep' ? 10 : 5, scaleY: 0.93 }
                      : { y: [0, -2.5, 0] }
          }
          transition={
            action === 'celebrate'
              ? repeatInf(0.9)
              : action === 'walk'
                ? repeatInf(1.5)
                : action === 'pet'
                  ? repeatInf(0.85)
                  : sleepy
                    ? { duration: 0.6, ease: EASE_SOFT }
                    : repeatInf(3.2)
          }
        >
          <g transform="translate(-120, -198)">
            {/* ARTICULATED BUSHY TAIL */}
            <g transform="translate(86, 166)">
              <motion.g
                style={PIVOT}
                animate={
                  reducedMotion
                    ? { rotate: 0 }
                    : wagging
                      ? { rotate: [-28, 22, -28] }
                      : walking
                        ? { rotate: [-14, 10, -14] }
                        : sleepy
                          ? { rotate: 18 }
                          : { rotate: [-8, 6, -8] }
                }
                transition={
                  wagging
                    ? repeatInf(0.32)
                    : walking
                      ? repeatInf(0.65)
                      : sleepy
                        ? { duration: 0.5 }
                        : repeatInf(2.6)
                }
              >
                <path
                  d="M 2 6 C -22 10 -46 -6 -50 -32 C -52 -46 -40 -58 -24 -52 C -12 -46 -2 -26 6 -6 Z"
                  fill="url(#foxFur)"
                  stroke="#5A2C0F"
                  strokeWidth="3.2"
                  strokeLinejoin="round"
                />
                <path
                  d="M -46 -22 C -52 -36 -44 -56 -28 -52 C -21 -44 -20 -34 -26 -24 C -32 -18 -40 -17 -46 -22 Z"
                  fill="url(#foxBelly)"
                  stroke="#5A2C0F"
                  strokeWidth="2.8"
                  strokeLinejoin="round"
                />
                <path d="M -32 -40 Q -26 -35 -23 -28" fill="none" stroke="#E5CEAE" strokeWidth="2" strokeLinecap="round" />
              </motion.g>
            </g>

            {/* BACK LEGS */}
            <g transform="translate(96, 174)">
              <motion.g
                style={PIVOT}
                animate={
                  reducedMotion
                    ? undefined
                    : walking
                      ? { rotate: [22, -22, 22] }
                      : sleepy
                        ? { rotate: 55, y: -4 }
                        : action === 'celebrate'
                          ? { rotate: [0, -14, 0] }
                          : { rotate: 0 }
                }
                transition={walking ? repeatInf(0.6) : { duration: 0.45 }}
              >
                <rect x="-8" y="-2" width="17" height="28" rx="8.5" fill="#D96514" stroke="#5A2C0F" strokeWidth="3" />
                <ellipse cx="3" cy="24" rx="10" ry="6.5" fill="#5A2C0F" />
              </motion.g>
            </g>
            <g transform="translate(148, 174)">
              <motion.g
                style={PIVOT}
                animate={
                  reducedMotion
                    ? undefined
                    : walking
                      ? { rotate: [-22, 22, -22] }
                      : sleepy
                        ? { rotate: 50, y: -4 }
                        : action === 'celebrate'
                          ? { rotate: [0, 14, 0] }
                          : { rotate: 0 }
                }
                transition={walking ? repeatInf(0.6) : { duration: 0.45 }}
              >
                <rect x="-8" y="-2" width="17" height="28" rx="8.5" fill="#E36F1A" stroke="#5A2C0F" strokeWidth="3" />
                <ellipse cx="3" cy="24" rx="10" ry="6.5" fill="#5A2C0F" />
              </motion.g>
            </g>

            {/* TORSO (breathing) */}
            <g transform="translate(122, 160)">
              <motion.g
                style={PIVOT}
                animate={reducedMotion ? undefined : { scaleY: [1, 1.045, 1], scaleX: [1, 0.98, 1] }}
                transition={repeatInf(sleepy ? 3.8 : 2.6)}
              >
                <ellipse cx="0" cy="0" rx="40" ry="30" fill="url(#foxFur)" stroke="#5A2C0F" strokeWidth="3.2" />
                <path
                  d="M -18 -20 C -2 -26 24 -20 30 2 C 26 24 0 28 -14 20 C -24 12 -26 -8 -18 -20 Z"
                  fill="url(#foxBelly)"
                />
              </motion.g>
            </g>

            {/* FRONT LEGS */}
            <g transform="translate(116, 176)">
              <motion.g
                style={PIVOT}
                animate={
                  reducedMotion
                    ? undefined
                    : walking
                      ? { rotate: [-24, 24, -24] }
                      : sleepy
                        ? { rotate: -55, x: -4, y: -4 }
                        : action === 'celebrate'
                          ? { rotate: [0, -18, 0] }
                          : { rotate: 0 }
                }
                transition={walking ? repeatInf(0.6) : { duration: 0.45 }}
              >
                <rect x="-8" y="-2" width="16" height="29" rx="8" fill="url(#foxFur)" stroke="#5A2C0F" strokeWidth="3" />
                <ellipse cx="2" cy="24" rx="9.5" ry="6" fill="#5A2C0F" />
              </motion.g>
            </g>
            <g transform="translate(138, 176)">
              <motion.g
                style={PIVOT}
                animate={
                  reducedMotion
                    ? undefined
                    : walking
                      ? { rotate: [24, -24, 24] }
                      : sleepy
                        ? { rotate: -48, x: -2, y: -4 }
                        : action === 'pet'
                          ? { rotate: [0, -24, 0] }
                          : { rotate: 0 }
                }
                transition={walking ? repeatInf(0.6) : action === 'pet' ? repeatInf(0.6) : { duration: 0.45 }}
              >
                <rect x="-8" y="-2" width="16" height="29" rx="8" fill="url(#foxFur)" stroke="#5A2C0F" strokeWidth="3" />
                <ellipse cx="2" cy="24" rx="9.5" ry="6" fill="#5A2C0F" />
              </motion.g>
            </g>

            {/* Neck Accessory */}
            <AccessoryNeck
              accessory={accessory}
              x={128}
              y={136}
              scale={1}
              reducedMotion={reducedMotion}
              action={action}
            />

            {/* ARTICULATED HEAD + EARS + SNIFF + CHEW */}
            <g transform="translate(128, 126)">
              <motion.g
                style={PIVOT}
                animate={
                  reducedMotion
                    ? undefined
                    : sniffing
                      ? { rotate: [8, 16, 7, 17, 8], y: [4, 12, 6, 13, 4], x: [2, 8, 4, 8, 2] }
                      : action === 'pet'
                        ? { rotate: [-9, 9, -9], y: [0, 3, 0] }
                        : action === 'eating'
                          ? { rotate: [-3, 5, -3], y: [0, 3, 0] }
                          : sleepy
                            ? { rotate: 14, y: 12 }
                            : walking
                              ? { rotate: [-3, 3, -3], y: [0, -2, 0] }
                              : { rotate: [-3, 4, -3] }
                }
                transition={
                  sniffing
                    ? repeatInf(0.95)
                    : action === 'pet'
                      ? repeatInf(0.75)
                      : action === 'eating'
                        ? repeatInf(0.36)
                        : sleepy
                          ? { duration: 0.6 }
                          : repeatInf(3.4)
                }
              >
                {/* LEFT EAR */}
                <g transform="translate(-26, -34)">
                  <motion.g
                    style={PIVOT}
                    animate={
                      reducedMotion
                        ? undefined
                        : sniffing
                          ? { rotate: [-14, -2, -14] }
                          : action === 'pet' || action === 'celebrate'
                            ? { rotate: [-18, 6, -18] }
                            : { rotate: [-2, -2, -16, -2, -2] }
                    }
                    transition={
                      sniffing
                        ? repeatInf(0.55)
                        : action === 'pet' || action === 'celebrate'
                          ? repeatInf(0.45)
                          : repeatInf(3.8)
                    }
                  >
                    <path
                      d="M -10 8 L -18 -34 Q -14 -40 -4 -30 L 14 2 Z"
                      fill="url(#foxFur)"
                      stroke="#5A2C0F"
                      strokeWidth="3.2"
                      strokeLinejoin="round"
                    />
                    <path d="M -8 -2 L -12 -26 Q -9 -29 -3 -22 L 7 -3 Z" fill="#5A2C0F" />
                    <path d="M -5 -4 L -8 -18 L 2 -4 Z" fill="#FFF3E1" />
                  </motion.g>
                </g>

                {/* RIGHT EAR */}
                <g transform="translate(22, -36)">
                  <motion.g
                    style={PIVOT}
                    animate={
                      reducedMotion
                        ? undefined
                        : sniffing
                          ? { rotate: [14, 2, 14] }
                          : action === 'pet' || action === 'celebrate'
                            ? { rotate: [16, -8, 16] }
                            : { rotate: [2, 18, 2, 2, 2] }
                    }
                    transition={
                      sniffing
                        ? repeatInf(0.48)
                        : action === 'pet' || action === 'celebrate'
                          ? repeatInf(0.42)
                          : repeatInf(4.4)
                    }
                  >
                    <path
                      d="M -12 4 L 6 -32 Q 14 -38 18 -26 L 12 10 Z"
                      fill="url(#foxFur)"
                      stroke="#5A2C0F"
                      strokeWidth="3.2"
                      strokeLinejoin="round"
                    />
                    <path d="M -6 0 L 6 -25 Q 11 -28 12 -20 L 7 4 Z" fill="#5A2C0F" />
                    <path d="M -2 0 L 6 -16 L 6 2 Z" fill="#FFF3E1" />
                  </motion.g>
                </g>

                {/* HEAD BASE */}
                <path
                  d="M -42 -12 C -46 -38 -20 -52 2 -52 C 26 -52 46 -36 44 -10 C 48 2 38 14 26 16 C 14 20 -10 22 -24 16 C -38 12 -46 2 -42 -12 Z"
                  fill="url(#foxFur)"
                  stroke="#5A2C0F"
                  strokeWidth="3.2"
                  strokeLinejoin="round"
                />
                {/* Cheek tufts */}
                <path
                  d="M -42 -6 C -48 6 -34 18 -14 18 C -2 18 4 10 0 2 C -14 4 -28 0 -42 -6 Z"
                  fill="url(#foxBelly)"
                />
                <path
                  d="M 44 -4 C 48 8 34 18 14 18 C 4 18 -2 10 2 2 C 16 4 30 0 44 -4 Z"
                  fill="url(#foxBelly)"
                />
                {/* Forehead highlight */}
                <path d="M -14 -40 Q 2 -46 16 -38" fill="none" stroke="#FFC478" strokeWidth="3" strokeLinecap="round" opacity="0.7" />

                {/* Snout */}
                <ellipse cx="6" cy="4" rx="18" ry="12" fill="url(#foxBelly)" stroke="#5A2C0F" strokeWidth="2.2" />

                {/* Rosy Cheeks */}
                <ellipse cx="-24" cy="1" rx="8" ry="5" fill="#F4978E" opacity="0.55" />
                <ellipse cx="32" cy="1" rx="7.5" ry="4.8" fill="#F4978E" opacity="0.55" />

                {/* Eyes */}
                <StorybookEye x={-16} y={-16} rx={6.4} ry={7} state={eyeState} strokeColor="#5A2C0F" reducedMotion={reducedMotion} />
                <StorybookEye x={20} y={-16} rx={6.2} ry={6.8} state={eyeState} strokeColor="#5A2C0F" reducedMotion={reducedMotion} delay={0.05} />

                {/* Eyebrows */}
                <path d="M -25 -29 Q -16 -34 -9 -30" fill="none" stroke="#5A2C0F" strokeWidth="2.6" strokeLinecap="round" />
                <path d="M 11 -30 Q 19 -34 28 -28" fill="none" stroke="#5A2C0F" strokeWidth="2.6" strokeLinecap="round" />

                {/* Hinged Mouth / Chewing */}
                <g transform="translate(8, 8)">
                  <motion.g
                    style={PIVOT}
                    animate={eating && !reducedMotion ? { scaleY: [0.5, 1.35, 0.5] } : { scaleY: 1 }}
                    transition={eating ? repeatInf(0.28) : undefined}
                  >
                    {eating ? (
                      <ellipse cx="0" cy="2" rx="6.5" ry="5" fill="#8C2D2D" stroke="#5A2C0F" strokeWidth="2" />
                    ) : action === 'celebrate' || action === 'pet' ? (
                      <path d="M -8 -2 Q 0 10 8 -2 Z" fill="#E06D6D" stroke="#5A2C0F" strokeWidth="2.2" strokeLinejoin="round" />
                    ) : (
                      <path
                        d="M -8 -1 Q -3 5 0 1 Q 3 5 8 -1"
                        fill="none"
                        stroke="#5A2C0F"
                        strokeWidth="2.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    )}
                  </motion.g>
                </g>

                {/* Nose (twitches when sniffing) */}
                <g transform="translate(9, -2)">
                  <motion.g
                    style={PIVOT}
                    animate={
                      sniffing && !reducedMotion
                        ? { y: [0, -3.5, 0, -3, 0], scale: [1, 1.18, 1] }
                        : undefined
                    }
                    transition={sniffing ? repeatInf(0.32) : undefined}
                  >
                    <ellipse cx="0" cy="0" rx="7" ry="5" fill="#3E2010" />
                    <ellipse cx="-2" cy="-1.5" rx="2.2" ry="1.2" fill="#FFFFFF" opacity="0.55" />
                  </motion.g>
                </g>

                <SniffLines x={20} y={-2} show={!reducedMotion && sniffing} />

                {/* Head Accessory */}
                <AccessoryHead accessory={accessory} x={-2} y={-50} scale={0.95} rotation={-4} />
              </motion.g>
            </g>
          </g>
        </motion.g>
      </g>
    </svg>
  );
}

/* ========================================================================== */
/* 2. TARTARUGA GUARDIÃ (head retracts into shell, moving legs, slow walk)    */
/* ========================================================================== */

function TurtleRig({ action, accessory, reducedMotion }: Omit<MascotRigProps, 'species'>) {
  const eyeState = getEyeState(action);
  const hiding = action === 'shell_hide';
  const peeking = action === 'shell_peek';
  const walking = action === 'walk';
  const eating = action === 'eating';
  const sleepy = action === 'sleep' || action === 'rest';

  return (
    <svg viewBox="0 0 240 240" className="w-full h-full overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id="turtleShell" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F5C353" />
          <stop offset="65%" stopColor="#DC8942" />
          <stop offset="100%" stopColor="#A95C29" />
        </linearGradient>
        <linearGradient id="turtleSkin" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#B8D49D" />
          <stop offset="100%" stopColor="#89AE6D" />
        </linearGradient>
        <clipPath id="turtleHeadClip">
          <rect x="138" y="34" width="110" height="160" />
        </clipPath>
      </defs>

      <StepDust show={!reducedMotion && walking} y={196} />

      <g transform="translate(115, 194)">
        <motion.g
          style={PIVOT}
          animate={
            reducedMotion
              ? undefined
              : walking
                ? { x: [-10, 10, -10], rotate: [-1.8, 1.8, -1.8] }
                : action === 'celebrate'
                  ? { y: [0, -12, 0, -8, 0] }
                  : hiding
                    ? { y: [0, 8, 6], scaleY: [1, 0.94, 0.97] }
                    : action === 'pet'
                      ? { scaleY: [1, 0.95, 1.02, 1] }
                      : sleepy
                        ? { y: 6 }
                        : { y: [0, -1.8, 0] }
          }
          transition={
            walking
              ? repeatInf(2.6)
              : action === 'celebrate'
                ? repeatInf(1.1)
                : hiding
                  ? { duration: 0.65, ease: EASE_SOFT }
                  : action === 'pet'
                    ? repeatInf(1.1)
                    : sleepy
                      ? { duration: 0.6 }
                      : repeatInf(4.2)
          }
        >
          <g transform="translate(-115, -194)">
            {/* TINY TAIL */}
            <g transform="translate(56, 166)">
              <motion.path
                style={PIVOT}
                d="M 4 -4 Q -16 0 -22 8 Q -10 12 6 6 Z"
                fill="url(#turtleSkin)"
                stroke="#3F5137"
                strokeWidth="3"
                strokeLinejoin="round"
                animate={reducedMotion || hiding ? { rotate: 0 } : { rotate: [-10, 10, -10] }}
                transition={repeatInf(action === 'celebrate' ? 0.5 : 2.2)}
              />
            </g>

            {/* BACK LEGS */}
            <g transform="translate(76, 168)">
              <motion.g
                style={PIVOT}
                animate={
                  reducedMotion
                    ? undefined
                    : hiding
                      ? { x: 10, y: -12, scale: 0.72 }
                      : walking
                        ? { rotate: [20, -20, 20] }
                        : sleepy
                          ? { y: -4, rotate: 8 }
                          : { rotate: 0 }
                }
                transition={walking ? repeatInf(1.1) : { duration: 0.5 }}
              >
                <ellipse cx="0" cy="14" rx="14" ry="18" fill="#7D9F64" stroke="#3F5137" strokeWidth="3" />
                <circle cx="-6" cy="28" r="3" fill="#DDEAC8" />
                <circle cx="2" cy="29" r="3" fill="#DDEAC8" />
              </motion.g>
            </g>
            <g transform="translate(132, 168)">
              <motion.g
                style={PIVOT}
                animate={
                  reducedMotion
                    ? undefined
                    : hiding
                      ? { x: -10, y: -12, scale: 0.72 }
                      : walking
                        ? { rotate: [-20, 20, -20] }
                        : sleepy
                          ? { y: -4, rotate: -8 }
                          : { rotate: 0 }
                }
                transition={walking ? repeatInf(1.1) : { duration: 0.5 }}
              >
                <ellipse cx="0" cy="14" rx="14" ry="18" fill="#8FB173" stroke="#3F5137" strokeWidth="3" />
                <circle cx="0" cy="29" r="3" fill="#DDEAC8" />
                <circle cx="8" cy="28" r="3" fill="#DDEAC8" />
              </motion.g>
            </g>

            {/* SHELL DARK RECESS (head disappears INSIDE here!) */}
            <ellipse cx="144" cy="148" rx="14" ry="16" fill="#3B2E1E" stroke="#3F5137" strokeWidth="2.5" />

            {/* ARTICULATED HEAD + NECK (clipped neatly to the shell opening!) */}
            <g clipPath="url(#turtleHeadClip)">
              <g transform="translate(154, 144)">
                <motion.g
                  style={PIVOT}
                  animate={
                    reducedMotion
                      ? undefined
                      : hiding
                        ? { x: -64, y: 8, scale: 0.72 }
                        : peeking
                          ? { x: [-22, -4, -10, -2, -22], y: [2, -6, 0, -4, 2], rotate: [-8, 10, -6, 6, -8] }
                          : action === 'eating'
                            ? { x: 4, y: [0, 6, 0], rotate: [0, 8, 0] }
                            : action === 'celebrate'
                              ? { x: 8, y: [-6, -16, -6], rotate: [-6, 6, -6] }
                              : action === 'pet'
                                ? { x: 4, rotate: [-10, 10, -10] }
                                : sleepy
                                  ? { x: -24, y: 6, rotate: 12 }
                                  : { x: [0, 4, 0], y: [0, -3, 0] }
                  }
                  transition={
                    hiding
                      ? { duration: 0.6, ease: EASE_SOFT }
                      : peeking
                        ? repeatInf(2.2)
                        : action === 'eating'
                          ? repeatInf(0.35)
                          : action === 'celebrate'
                            ? repeatInf(0.65)
                            : action === 'pet'
                              ? repeatInf(0.9)
                              : sleepy
                                ? { duration: 0.65 }
                                : repeatInf(3.8)
                  }
                >
                  {/* Neck */}
                  <path
                    d="M -24 14 Q -8 6 4 -18 L 24 -10 Q 14 20 -18 26 Z"
                    fill="url(#turtleSkin)"
                    stroke="#3F5137"
                    strokeWidth="3"
                    strokeLinejoin="round"
                  />
                  {/* Head */}
                  <g transform="translate(22, -24)">
                    <ellipse cx="0" cy="0" rx="26" ry="23" fill="url(#turtleSkin)" stroke="#3F5137" strokeWidth="3.2" />
                    <ellipse cx="2" cy="-10" rx="14" ry="6" fill="#D5E8BF" opacity="0.55" />
                    <ellipse cx="14" cy="6" rx="6.5" ry="4.2" fill="#F4A298" opacity="0.55" />
                    <StorybookEye x={-4} y={-4} rx={5.2} ry={5.8} state={eyeState} strokeColor="#3F5137" reducedMotion={reducedMotion} />
                    <StorybookEye x={16} y={-4} rx={4.9} ry={5.5} state={eyeState} strokeColor="#3F5137" reducedMotion={reducedMotion} delay={0.06} />
                    <g transform="translate(10, 10)">
                      <motion.g
                        style={PIVOT}
                        animate={eating && !reducedMotion ? { scaleY: [0.5, 1.4, 0.5] } : { scaleY: 1 }}
                        transition={eating ? repeatInf(0.3) : undefined}
                      >
                        {eating ? (
                          <ellipse cx="0" cy="0" rx="5.5" ry="4.5" fill="#8C3B3B" stroke="#3F5137" strokeWidth="1.8" />
                        ) : (
                          <path
                            d="M -7 -1 Q 1 6 9 -1"
                            fill="none"
                            stroke="#3F5137"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                          />
                        )}
                      </motion.g>
                    </g>
                    <AccessoryHead accessory={accessory} x={-2} y={-24} scale={0.72} rotation={4} />
                  </g>
                </motion.g>
              </g>
            </g>

            {/* FRONT LEGS */}
            <g transform="translate(88, 174)">
              <motion.g
                style={PIVOT}
                animate={
                  reducedMotion
                    ? undefined
                    : hiding
                      ? { x: 14, y: -14, scale: 0.65 }
                      : walking
                        ? { rotate: [-24, 24, -24] }
                        : sleepy
                          ? { y: -4, rotate: 16 }
                          : { rotate: 0 }
                }
                transition={walking ? repeatInf(1.1) : { duration: 0.5 }}
              >
                <ellipse cx="0" cy="12" rx="14.5" ry="17" fill="url(#turtleSkin)" stroke="#3F5137" strokeWidth="3" />
                <circle cx="-5" cy="25" r="3" fill="#EEF5E0" />
                <circle cx="4" cy="26" r="3" fill="#EEF5E0" />
              </motion.g>
            </g>
            <g transform="translate(142, 174)">
              <motion.g
                style={PIVOT}
                animate={
                  reducedMotion
                    ? undefined
                    : hiding
                      ? { x: -16, y: -14, scale: 0.65 }
                      : walking
                        ? { rotate: [24, -24, 24] }
                        : action === 'celebrate'
                          ? { rotate: [0, -18, 0] }
                          : sleepy
                            ? { y: -4, rotate: -14 }
                            : { rotate: 0 }
                }
                transition={walking ? repeatInf(1.1) : action === 'celebrate' ? repeatInf(0.65) : { duration: 0.5 }}
              >
                <ellipse cx="0" cy="12" rx="14.5" ry="17" fill="url(#turtleSkin)" stroke="#3F5137" strokeWidth="3" />
                <circle cx="-3" cy="26" r="3" fill="#EEF5E0" />
                <circle cx="6" cy="25" r="3" fill="#EEF5E0" />
              </motion.g>
            </g>

            {/* STORYBOOK DOME SHELL */}
            <g transform="translate(110, 146)">
              <motion.g
                style={PIVOT}
                animate={reducedMotion ? undefined : { scaleY: [1, 1.028, 1] }}
                transition={repeatInf(sleepy ? 4.2 : 3.2)}
              >
                <path
                  d="M -52 14 Q 0 32 48 14 L 44 26 Q 0 40 -46 24 Z"
                  fill="#F1D9A8"
                  stroke="#3F5137"
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
                <path
                  d="M -56 16 C -58 -40 -26 -64 4 -64 C 34 -64 56 -38 52 16 Z"
                  fill="url(#turtleShell)"
                  stroke="#3F5137"
                  strokeWidth="3.4"
                  strokeLinejoin="round"
                />
                <path
                  d="M -18 -26 L 2 -40 L 22 -26 L 16 -4 L -12 -4 Z"
                  fill="#FFD166"
                  stroke="#7A4820"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                />
                <path
                  d="M -46 -4 L -24 -18 L -16 -2 L -28 14 L -48 14 Z"
                  fill="#5A9A6B"
                  stroke="#3F5137"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
                <path
                  d="M 26 -18 L 46 -2 L 46 14 L 22 14 L 19 -2 Z"
                  fill="#5A9A6B"
                  stroke="#3F5137"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
                <path
                  d="M -60 15 Q -2 24 56 15 Q 58 24 48 25 Q -2 33 -52 25 Q -62 23 -60 15 Z"
                  fill="#4E8A60"
                  stroke="#3F5137"
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
                <path d="M -22 -48 Q -4 -57 16 -49" fill="none" stroke="#FFF4CC" strokeWidth="3.2" strokeLinecap="round" opacity="0.7" />
              </motion.g>
            </g>

            {/* Neck/Shell Accessories */}
            <AccessoryNeck
              accessory={accessory}
              x={accessory === 'gold_star' ? 112 : 148}
              y={accessory === 'gold_star' ? 114 : 154}
              scale={accessory === 'gold_star' ? 1.15 : 0.78}
              reducedMotion={reducedMotion}
              action={action}
            />
          </g>
        </motion.g>
      </g>
    </svg>
  );
}

/* ========================================================================== */
/* 3. BEM-TE-VI DA ILHA (flapping wings, short flight, landing, hinged beak)  */
/* ========================================================================== */

function BirdRig({ action, accessory, reducedMotion }: Omit<MascotRigProps, 'species'>) {
  const eyeState = getEyeState(action);
  const flying = action === 'fly';
  const flapping = flying || action === 'wing_flap' || action === 'celebrate';
  const singing = action === 'sing';
  const eating = action === 'eating';
  const sleepy = action === 'sleep' || action === 'rest';

  return (
    <svg viewBox="0 0 240 240" className="w-full h-full overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id="birdBody" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFE15C" />
          <stop offset="100%" stopColor="#F5B718" />
        </linearGradient>
        <linearGradient id="birdWing" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#42A7D9" />
          <stop offset="100%" stopColor="#1D6894" />
        </linearGradient>
      </defs>

      <g transform="translate(122, 150)">
        <motion.g
          style={PIVOT}
          animate={
            reducedMotion
              ? undefined
              : flying
                ? {
                    x: [0, 26, 4, -24, 0],
                    y: [0, -34, -46, -24, 0],
                    rotate: [0, -9, 3, 10, 0],
                  }
                : singing
                  ? { y: [0, -5, 0, -4, 0], rotate: [-2, 3, -2] }
                  : action === 'celebrate'
                    ? { y: [0, -24, 0, -18, 0] }
                    : action === 'pet'
                      ? { rotate: [-6, 6, -6], y: [0, -3, 0] }
                      : sleepy
                        ? { y: 12 }
                        : { y: [0, -3, 0] }
          }
          transition={
            flying
              ? repeatInf(2.2)
              : singing
                ? repeatInf(0.9)
                : action === 'celebrate'
                  ? repeatInf(0.95)
                  : action === 'pet'
                    ? repeatInf(0.7)
                    : sleepy
                      ? { duration: 0.6 }
                      : repeatInf(2.9)
          }
        >
          <g transform="translate(-122, -150)">
            {/* FAN TAIL */}
            <g transform="translate(86, 152)">
              <motion.g
                style={PIVOT}
                animate={
                  reducedMotion
                    ? undefined
                    : flying
                      ? { rotate: [-14, 16, -14] }
                      : singing
                        ? { rotate: [-10, 12, -10] }
                        : { rotate: [-4, 5, -4] }
                }
                transition={repeatInf(flying ? 0.35 : singing ? 0.45 : 2.6)}
              >
                <path d="M 4 0 L -36 -10 Q -40 -2 -34 6 L 2 10 Z" fill="#2B5B78" stroke="#1B4965" strokeWidth="2.8" strokeLinejoin="round" />
                <path d="M 4 4 L -32 8 Q -34 16 -26 20 L 4 12 Z" fill="#3B82A8" stroke="#1B4965" strokeWidth="2.8" strokeLinejoin="round" />
              </motion.g>
            </g>

            {/* BACK WING */}
            <g transform="translate(108, 124)">
              <motion.g
                style={PIVOT}
                animate={
                  reducedMotion
                    ? undefined
                    : flapping
                      ? { rotate: [-52, 42, -52] }
                      : singing
                        ? { rotate: [-14, 6, -14] }
                        : { rotate: -6 }
                }
                transition={flapping ? repeatInf(flying ? 0.24 : 0.34) : singing ? repeatInf(0.55) : { duration: 0.5 }}
              >
                <path
                  d="M 4 0 C -18 -20 -46 -18 -56 -2 C -46 14 -20 18 6 12 Z"
                  fill="#1E6B96"
                  stroke="#1B4965"
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
              </motion.g>
            </g>

            {/* SLENDER ARTICULATED LEGS */}
            <g transform="translate(114, 174)">
              <motion.g
                style={PIVOT}
                animate={
                  reducedMotion
                    ? undefined
                    : flying
                      ? { y: -14, rotate: 48, scaleY: 0.65 }
                      : action === 'celebrate'
                        ? { y: [0, -6, 0] }
                        : { y: 0, rotate: 0, scaleY: 1 }
                }
                transition={{ duration: 0.35 }}
              >
                <line x1="0" y1="0" x2="0" y2="25" stroke="#5A3921" strokeWidth="3.6" strokeLinecap="round" />
                <path d="M -9 27 L 0 24 L 11 27" fill="none" stroke="#5A3921" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
              </motion.g>
            </g>
            <g transform="translate(136, 174)">
              <motion.g
                style={PIVOT}
                animate={
                  reducedMotion
                    ? undefined
                    : flying
                      ? { y: -14, rotate: 42, scaleY: 0.65 }
                      : { y: 0, rotate: 0, scaleY: 1 }
                }
                transition={{ duration: 0.35 }}
              >
                <line x1="0" y1="0" x2="0" y2="25" stroke="#5A3921" strokeWidth="3.6" strokeLinecap="round" />
                <path d="M -8 27 L 0 24 L 12 27" fill="none" stroke="#5A3921" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
              </motion.g>
            </g>

            {/* PLUMP YELLOW BELLY */}
            <g transform="translate(122, 146)">
              <motion.g
                style={PIVOT}
                animate={reducedMotion ? undefined : { scaleY: [1, 1.05, 1], scaleX: [1, 0.97, 1] }}
                transition={repeatInf(singing ? 0.5 : 2.8)}
              >
                <ellipse cx="0" cy="0" rx="36" ry="34" fill="url(#birdBody)" stroke="#1B4965" strokeWidth="3.2" />
                <ellipse cx="8" cy="6" rx="22" ry="20" fill="#FFF2A8" opacity="0.7" />
              </motion.g>
            </g>

            {/* Neck Accessory */}
            <AccessoryNeck accessory={accessory} x={126} y={120} scale={0.92} reducedMotion={reducedMotion} action={action} />

            {/* ARTICULATED HEAD + CREST + HINGED BEAK */}
            <g transform="translate(124, 108)">
              <motion.g
                style={PIVOT}
                animate={
                  reducedMotion
                    ? undefined
                    : singing
                      ? { rotate: [-14, -4, -14], y: [0, -4, 0] }
                      : action === 'pet'
                        ? { rotate: [-12, 12, -12] }
                        : sleepy
                          ? { rotate: 16, y: 8 }
                          : { rotate: [-4, 5, -4] }
                }
                transition={singing ? repeatInf(0.6) : action === 'pet' ? repeatInf(0.75) : sleepy ? { duration: 0.6 } : repeatInf(3.0)}
              >
                {/* Yellow pop-up crest tuft */}
                <g transform="translate(-4, -36)">
                  <motion.g
                    style={PIVOT}
                    animate={
                      reducedMotion
                        ? undefined
                        : singing || action === 'celebrate' || action === 'pet'
                          ? { scaleY: [1, 1.38, 1], rotate: [-8, 12, -8] }
                          : { rotate: [-3, 3, -3] }
                    }
                    transition={repeatInf(singing ? 0.4 : 2.8)}
                  >
                    <path d="M -8 4 L -2 -16 L 6 -2 L 10 -12 L 12 4 Z" fill="#FFD23F" stroke="#1B4965" strokeWidth="2.6" strokeLinejoin="round" />
                  </motion.g>
                </g>

                <circle cx="0" cy="-4" r="34" fill="#3FA7DA" stroke="#1B4965" strokeWidth="3.2" />
                <path d="M -31 -14 C -28 -40 28 -40 31 -14 Q 0 -22 -31 -14 Z" fill="#1F4E6A" />
                <path d="M -31 -10 Q 0 -20 31 -10 Q 33 -1 28 3 Q 0 -7 -28 3 Z" fill="#FFFFFF" />
                <path d="M -28 6 C -20 26 20 26 28 6 Q 0 12 -28 6 Z" fill="#FFFFFF" />
                <ellipse cx="-14" cy="8" rx="6" ry="3.8" fill="#F4978E" opacity="0.55" />
                <ellipse cx="22" cy="8" rx="5.5" ry="3.6" fill="#F4978E" opacity="0.55" />

                <StorybookEye x={-10} y={-2} rx={6} ry={6.4} state={eyeState} strokeColor="#1B4965" reducedMotion={reducedMotion} />
                <StorybookEye x={18} y={-2} rx={5.6} ry={6} state={eyeState} strokeColor="#1B4965" reducedMotion={reducedMotion} delay={0.05} />

                {/* HINGED UPPER & LOWER BEAK */}
                <g transform="translate(26, 2)">
                  <motion.path
                    style={PIVOT}
                    d="M -4 -5 L 24 0 L -4 3 Z"
                    fill="#2E3F4D"
                    stroke="#1B4965"
                    strokeWidth="2.4"
                    strokeLinejoin="round"
                    animate={
                      reducedMotion
                        ? undefined
                        : singing
                          ? { rotate: [-28, -4, -28] }
                          : eating
                            ? { rotate: [-20, 0, -20] }
                            : { rotate: 0 }
                    }
                    transition={singing ? repeatInf(0.32) : eating ? repeatInf(0.24) : { duration: 0.3 }}
                  />
                  <motion.path
                    style={PIVOT}
                    d="M -4 1 L 20 3 L -4 9 Z"
                    fill="#475C6E"
                    stroke="#1B4965"
                    strokeWidth="2.4"
                    strokeLinejoin="round"
                    animate={
                      reducedMotion
                        ? undefined
                        : singing
                          ? { rotate: [26, 2, 26] }
                          : eating
                            ? { rotate: [18, 0, 18] }
                            : { rotate: 0 }
                    }
                    transition={singing ? repeatInf(0.32) : eating ? repeatInf(0.24) : { duration: 0.3 }}
                  />
                </g>

                {!reducedMotion && singing && (
                  <g transform="translate(54, -4)">
                    {[0, 0.25].map((delay, i) => (
                      <motion.path
                        key={i}
                        d={i === 0 ? 'M 0 -8 Q 8 0 0 8' : 'M 10 -14 Q 20 0 10 14'}
                        fill="none"
                        stroke="#0B74B8"
                        strokeWidth="2.6"
                        strokeLinecap="round"
                        animate={{ opacity: [0, 1, 0], x: [0, 8, 16] }}
                        transition={{ duration: 0.9, repeat: Infinity, delay }}
                      />
                    ))}
                  </g>
                )}

                <AccessoryHead accessory={accessory} x={-2} y={-38} scale={0.86} rotation={-4} />
              </motion.g>
            </g>

            {/* FRONT ARTICULATED WING */}
            <g transform="translate(106, 134)">
              <motion.g
                style={PIVOT}
                animate={
                  reducedMotion
                    ? undefined
                    : flapping
                      ? { rotate: [-62, 34, -62] }
                      : singing
                        ? { rotate: [-20, 8, -20] }
                        : action === 'pet'
                          ? { rotate: [-14, 4, -14] }
                          : sleepy
                            ? { rotate: 8 }
                            : { rotate: [-4, 6, -4] }
                }
                transition={
                  flapping
                    ? repeatInf(flying ? 0.24 : 0.34)
                    : singing
                      ? repeatInf(0.55)
                      : action === 'pet'
                        ? repeatInf(0.6)
                        : repeatInf(3.1)
                }
              >
                <path
                  d="M 4 -2 C -14 -2 -40 8 -46 28 C -28 36 -2 28 12 10 Z"
                  fill="url(#birdWing)"
                  stroke="#1B4965"
                  strokeWidth="3.2"
                  strokeLinejoin="round"
                />
                <path d="M -6 8 Q -22 14 -34 22" fill="none" stroke="#8AD3F4" strokeWidth="2.4" strokeLinecap="round" />
                <path d="M -2 2 Q -16 6 -28 12" fill="none" stroke="#BAE6FD" strokeWidth="2" strokeLinecap="round" />
              </motion.g>
            </g>
          </g>
        </motion.g>
      </g>
    </svg>
  );
}

/* ========================================================================== */
/* 4. CAPIVARA ACOLHEDORA (walk, deep breath, head cuddle, lie down & stand)  */
/* ========================================================================== */

function CapybaraRig({ action, accessory, reducedMotion }: Omit<MascotRigProps, 'species'>) {
  const eyeState = getEyeState(action);
  const lying = action === 'lie' || action === 'sleep' || action === 'rest';
  const walking = action === 'walk';
  const eating = action === 'eating';

  return (
    <svg viewBox="0 0 240 240" className="w-full h-full overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id="capyFur" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#CC8C58" />
          <stop offset="65%" stopColor="#B07240" />
          <stop offset="100%" stopColor="#8F5528" />
        </linearGradient>
        <linearGradient id="capySnout" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#945B32" />
          <stop offset="100%" stopColor="#724221" />
        </linearGradient>
      </defs>

      <StepDust show={!reducedMotion && walking} y={200} />

      <g transform="translate(118, 198)">
        <motion.g
          style={PIVOT}
          animate={
            reducedMotion
              ? { y: lying ? 24 : 0 }
              : lying
                ? { y: 24, x: 0 }
                : action === 'stand'
                  ? { y: [18, -8, 0], scaleY: [0.92, 1.06, 1] }
                  : walking
                    ? { x: [-12, 12, -12], y: [0, -4, 0, -4, 0] }
                    : action === 'celebrate'
                      ? { y: [0, -14, 0, -10, 0] }
                      : action === 'pet'
                        ? { scaleY: [1, 0.95, 1.02, 1] }
                        : { y: [0, -1.8, 0] }
          }
          transition={
            lying
              ? { duration: 0.75, ease: EASE_SOFT }
              : action === 'stand'
                ? { duration: 0.7, ease: EASE_SOFT }
                : walking
                  ? repeatInf(2.2)
                  : action === 'celebrate'
                    ? repeatInf(1.0)
                    : action === 'pet'
                      ? repeatInf(1.05)
                      : repeatInf(3.8)
          }
        >
          <g transform="translate(-118, -198)">
            {/* BACK LEGS */}
            <g transform="translate(80, 166)">
              <motion.g
                style={PIVOT}
                animate={
                  reducedMotion
                    ? { rotate: lying ? 76 : 0 }
                    : lying
                      ? { rotate: 76, y: -10, x: -4 }
                      : walking
                        ? { rotate: [18, -18, 18] }
                        : { rotate: 0, y: 0, x: 0 }
                }
                transition={walking ? repeatInf(0.8) : { duration: 0.65, ease: EASE_SOFT }}
              >
                <rect x="-11" y="0" width="22" height="32" rx="11" fill="#8D562D" stroke="#4D2D17" strokeWidth="3" />
              </motion.g>
            </g>
            <g transform="translate(148, 166)">
              <motion.g
                style={PIVOT}
                animate={
                  reducedMotion
                    ? { rotate: lying ? -76 : 0 }
                    : lying
                      ? { rotate: -76, y: -10, x: 4 }
                      : walking
                        ? { rotate: [-18, 18, -18] }
                        : { rotate: 0, y: 0, x: 0 }
                }
                transition={walking ? repeatInf(0.8) : { duration: 0.65, ease: EASE_SOFT }}
              >
                <rect x="-11" y="0" width="22" height="32" rx="11" fill="#9E6235" stroke="#4D2D17" strokeWidth="3" />
              </motion.g>
            </g>

            {/* COZY ROUNDED BODY */}
            <g transform="translate(114, 152)">
              <motion.g
                style={PIVOT}
                animate={reducedMotion ? undefined : { scaleY: [1, 1.055, 1], scaleX: [1, 1.025, 1] }}
                transition={repeatInf(lying ? 3.8 : 2.9)}
              >
                <ellipse cx="0" cy="0" rx="58" ry="38" fill="url(#capyFur)" stroke="#4D2D17" strokeWidth="3.4" />
                <ellipse cx="0" cy="14" rx="40" ry="18" fill="#E6BE94" opacity="0.5" />
                <path d="M -28 -24 Q 0 -32 28 -22" fill="none" stroke="#E2AA79" strokeWidth="3" strokeLinecap="round" opacity="0.65" />
              </motion.g>
            </g>

            {/* FRONT LEGS */}
            <g transform="translate(94, 170)">
              <motion.g
                style={PIVOT}
                animate={
                  reducedMotion
                    ? { rotate: lying ? 78 : 0 }
                    : lying
                      ? { rotate: 78, y: -14, x: -6 }
                      : walking
                        ? { rotate: [-18, 18, -18] }
                        : { rotate: 0, y: 0, x: 0 }
                }
                transition={walking ? repeatInf(0.8) : { duration: 0.65, ease: EASE_SOFT }}
              >
                <rect x="-11" y="0" width="22" height="31" rx="11" fill="url(#capyFur)" stroke="#4D2D17" strokeWidth="3" />
              </motion.g>
            </g>
            <g transform="translate(136, 170)">
              <motion.g
                style={PIVOT}
                animate={
                  reducedMotion
                    ? { rotate: lying ? -78 : 0 }
                    : lying
                      ? { rotate: -78, y: -14, x: 6 }
                      : walking
                        ? { rotate: [18, -18, 18] }
                        : { rotate: 0, y: 0, x: 0 }
                }
                transition={walking ? repeatInf(0.8) : { duration: 0.65, ease: EASE_SOFT }}
              >
                <rect x="-11" y="0" width="22" height="31" rx="11" fill="url(#capyFur)" stroke="#4D2D17" strokeWidth="3" />
              </motion.g>
            </g>

            {/* Neck Accessory */}
            <AccessoryNeck
              accessory={accessory}
              x={142}
              y={132}
              scale={0.96}
              reducedMotion={reducedMotion}
              action={action}
            />

            {/* ARTICULATED CAPYBARA HEAD */}
            <g transform="translate(152, 118)">
              <motion.g
                style={PIVOT}
                animate={
                  reducedMotion
                    ? undefined
                    : action === 'pet'
                      ? { rotate: [-7, 9, -7], y: [0, 4, 0] }
                      : lying
                        ? { rotate: 10, y: 12 }
                        : eating
                          ? { rotate: [-2, 6, -2], y: [0, 3, 0] }
                          : action === 'stand'
                            ? { rotate: [-8, 0], y: [-6, 0] }
                            : { rotate: [-3, 3, -3], y: [0, -2, 0] }
                }
                transition={
                  action === 'pet'
                    ? repeatInf(0.95)
                    : lying
                      ? { duration: 0.7 }
                      : eating
                        ? repeatInf(0.36)
                        : repeatInf(3.6)
                }
              >
                {/* EARS */}
                <g transform="translate(-28, -28)">
                  <motion.g style={PIVOT} animate={reducedMotion ? undefined : { rotate: [-4, 10, -4] }} transition={repeatInf(action === 'pet' ? 0.65 : 3.2)}>
                    <ellipse cx="0" cy="-4" rx="9" ry="10" fill="#9A5F34" stroke="#4D2D17" strokeWidth="3" />
                    <ellipse cx="0" cy="-3" rx="4.2" ry="5" fill="#703F1E" />
                  </motion.g>
                </g>
                <g transform="translate(-2, -32)">
                  <motion.g style={PIVOT} animate={reducedMotion ? undefined : { rotate: [4, -10, 4] }} transition={repeatInf(action === 'pet' ? 0.7 : 3.7)}>
                    <ellipse cx="0" cy="-4" rx="9" ry="10" fill="#B07240" stroke="#4D2D17" strokeWidth="3" />
                    <ellipse cx="0" cy="-3" rx="4.2" ry="5" fill="#703F1E" />
                  </motion.g>
                </g>

                <path
                  d="M -36 -16 C -38 -36 -12 -40 16 -32 C 36 -26 42 -6 38 14 C 34 26 8 30 -18 24 C -36 18 -38 2 -36 -16 Z"
                  fill="url(#capyFur)"
                  stroke="#4D2D17"
                  strokeWidth="3.2"
                  strokeLinejoin="round"
                />
                <path
                  d="M 8 -14 C 24 -16 40 -8 39 10 C 37 22 22 26 8 22 C -2 18 0 -8 8 -14 Z"
                  fill="url(#capySnout)"
                  stroke="#4D2D17"
                  strokeWidth="2.8"
                />
                <ellipse cx="26" cy="2" rx="2.6" ry="3.8" fill="#3B2110" transform="rotate(-14 26 2)" />
                <ellipse cx="34" cy="2" rx="2.2" ry="3.4" fill="#3B2110" transform="rotate(12 34 2)" />
                <ellipse cx="-10" cy="6" rx="7" ry="4.5" fill="#F29E92" opacity="0.52" />

                <StorybookEye x={-14} y={-8} rx={5.2} ry={5.4} state={eyeState} strokeColor="#4D2D17" reducedMotion={reducedMotion} />
                <StorybookEye x={6} y={-10} rx={4.8} ry={5} state={eyeState} strokeColor="#4D2D17" reducedMotion={reducedMotion} delay={0.07} />

                <g transform="translate(22, 14)">
                  <motion.g
                    style={PIVOT}
                    animate={eating && !reducedMotion ? { scaleY: [0.5, 1.4, 0.5] } : { scaleY: 1 }}
                    transition={eating ? repeatInf(0.32) : undefined}
                  >
                    {eating ? (
                      <ellipse cx="0" cy="0" rx="6" ry="4.8" fill="#632626" stroke="#4D2D17" strokeWidth="1.8" />
                    ) : (
                      <path
                        d="M -8 -1 Q -2 5 3 1 Q 7 4 11 -1"
                        fill="none"
                        stroke="#3B2110"
                        strokeWidth="2.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    )}
                  </motion.g>
                </g>

                <AccessoryHead accessory={accessory} x={-14} y={-34} scale={0.88} rotation={-8} />
              </motion.g>
            </g>
          </g>
        </motion.g>
      </g>
    </svg>
  );
}

/* ========================================================================== */
/* 5. OURIÇO ATENTO (true curl into ball & uncurl, twitching snout, curious)  */
/* ========================================================================== */

function HedgehogRig({ action, accessory, reducedMotion }: Omit<MascotRigProps, 'species'>) {
  const eyeState = getEyeState(action);
  const curled = action === 'curl';
  const uncurling = action === 'uncurl';
  const sniffing = action === 'sniff';
  const eating = action === 'eating';
  const sleepy = action === 'sleep' || action === 'rest';

  return (
    <svg viewBox="0 0 240 240" className="w-full h-full overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id="hedgeQuills" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#9C6639" />
          <stop offset="100%" stopColor="#663E1E" />
        </linearGradient>
        <linearGradient id="hedgeFace" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FCF0DA" />
          <stop offset="100%" stopColor="#ECD2AA" />
        </linearGradient>
      </defs>

      {/* CURLED COZY BALL STATE */}
      <g transform="translate(120, 152)">
        <motion.g
          style={PIVOT}
          animate={
            curled
              ? reducedMotion
                ? { opacity: 1, scale: 1, rotate: 0 }
                : { opacity: 1, scale: [0.7, 1.06, 1], rotate: [-14, 14, -14] }
              : { opacity: 0, scale: 0.65, rotate: 0 }
          }
          transition={
            curled && !reducedMotion
              ? {
                  opacity: { duration: 0.3 },
                  scale: { duration: 0.45, ease: EASE_SOFT },
                  rotate: { duration: 1.5, repeat: Infinity, ease: EASE_SOFT },
                }
              : { duration: 0.25 }
          }
        >
          <path
            d="M -52 0 C -58 -24 -44 -50 -20 -56 C -8 -66 12 -66 24 -56 C 48 -50 60 -24 52 4 C 48 34 26 52 0 52 C -26 52 -46 34 -52 0 Z"
            fill="url(#hedgeQuills)"
            stroke="#4A2B14"
            strokeWidth="3.4"
            strokeLinejoin="round"
          />
          <path d="M -38 -16 Q -18 -40 14 -36 Q 36 -28 38 -2" fill="none" stroke="#BA8452" strokeWidth="4" strokeLinecap="round" />
          <path d="M -34 10 Q -8 -18 22 -8 Q 36 4 28 24" fill="none" stroke="#533219" strokeWidth="3.6" strokeLinecap="round" />
          <path d="M -22 28 Q 0 12 18 26" fill="none" stroke="#BA8452" strokeWidth="3.4" strokeLinecap="round" />
          <ellipse cx="0" cy="24" rx="20" ry="16" fill="url(#hedgeFace)" stroke="#4A2B14" strokeWidth="2.8" />
          <circle cx="0" cy="22" r="4.5" fill="#3B2314" />
          <path d="M -10 14 Q -6 17 -2 14" fill="none" stroke="#4A2B14" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M 2 14 Q 6 17 10 14" fill="none" stroke="#4A2B14" strokeWidth="2.2" strokeLinecap="round" />
        </motion.g>
      </g>

      {/* UNCURLED / ACTIVE HEDGEHOG */}
      <g transform="translate(120, 194)">
        <motion.g
          style={PIVOT}
          animate={
            curled
              ? { opacity: 0, scale: 0.62, y: 12 }
              : uncurling && !reducedMotion
                ? { opacity: 1, scale: [0.68, 1.08, 1], y: [12, -8, 0] }
                : action === 'celebrate' && !reducedMotion
                  ? { opacity: 1, scale: 1, y: [0, -16, 0, -10, 0] }
                  : action === 'pet' && !reducedMotion
                    ? { opacity: 1, scaleY: [1, 0.94, 1.04, 1], scaleX: [1, 1.05, 0.97, 1] }
                    : sleepy
                      ? { opacity: 1, scale: 0.96, y: 6 }
                      : reducedMotion
                        ? { opacity: 1, scale: 1, y: 0 }
                        : { opacity: 1, scale: 1, y: [0, -2.5, 0] }
          }
          transition={
            curled
              ? { duration: 0.35, ease: EASE_SOFT }
              : uncurling
                ? { duration: 0.65, ease: EASE_SOFT }
                : action === 'celebrate'
                  ? repeatInf(0.95)
                  : action === 'pet'
                    ? repeatInf(0.9)
                    : sleepy
                      ? { duration: 0.6 }
                      : repeatInf(3.0)
          }
        >
          <g transform="translate(-120, -194)">
            {/* BACK QUILL DOME */}
            <g transform="translate(116, 134)">
              <motion.g
                style={PIVOT}
                animate={
                  reducedMotion
                    ? undefined
                    : action === 'pet' || action === 'celebrate'
                      ? { scale: [1, 1.045, 1] }
                      : { scale: [1, 1.02, 1] }
                }
                transition={repeatInf(action === 'pet' ? 0.6 : 2.8)}
              >
                <path
                  d="M -60 22 C -68 2 -66 -18 -52 -24 C -54 -40 -36 -54 -22 -48 C -16 -64 6 -68 18 -54 C 34 -60 52 -46 46 -28 C 62 -20 64 2 52 24 C 36 46 -38 46 -60 22 Z"
                  fill="url(#hedgeQuills)"
                  stroke="#4A2B14"
                  strokeWidth="3.4"
                  strokeLinejoin="round"
                />
                <path d="M -38 -22 Q -22 -38 -4 -26" fill="none" stroke="#C08956" strokeWidth="3.2" strokeLinecap="round" opacity="0.8" />
                <path d="M 4 -34 Q 20 -42 32 -24" fill="none" stroke="#C08956" strokeWidth="3.2" strokeLinecap="round" opacity="0.8" />
                <path d="M -44 6 Q -32 -12 -18 0" fill="none" stroke="#523118" strokeWidth="2.8" strokeLinecap="round" opacity="0.7" />
              </motion.g>
            </g>

            {/* FEET */}
            <ellipse cx="92" cy="196" rx="14" ry="8.5" fill="#D5AB7E" stroke="#4A2B14" strokeWidth="2.8" />
            <ellipse cx="148" cy="196" rx="14" ry="8.5" fill="#D5AB7E" stroke="#4A2B14" strokeWidth="2.8" />

            {/* ROUND CREAM BELLY */}
            <ellipse cx="120" cy="164" rx="40" ry="30" fill="url(#hedgeFace)" stroke="#4A2B14" strokeWidth="3.2" />

            {/* WAVING LITTLE PAWS */}
            <g transform="translate(94, 166)">
              <motion.g
                style={PIVOT}
                animate={
                  reducedMotion
                    ? undefined
                    : action === 'celebrate' || uncurling
                      ? { rotate: [-28, 18, -28] }
                      : { rotate: [-6, 6, -6] }
                }
                transition={repeatInf(action === 'celebrate' ? 0.45 : 2.6)}
              >
                <ellipse cx="-8" cy="4" rx="11" ry="8" fill="#E3BA8D" stroke="#4A2B14" strokeWidth="2.8" />
              </motion.g>
            </g>
            <g transform="translate(146, 166)">
              <motion.g
                style={PIVOT}
                animate={
                  reducedMotion
                    ? undefined
                    : action === 'celebrate' || uncurling
                      ? { rotate: [28, -18, 28] }
                      : { rotate: [6, -6, 6] }
                }
                transition={repeatInf(action === 'celebrate' ? 0.45 : 2.6)}
              >
                <ellipse cx="8" cy="4" rx="11" ry="8" fill="#E3BA8D" stroke="#4A2B14" strokeWidth="2.8" />
              </motion.g>
            </g>

            {/* Neck Accessory */}
            <AccessoryNeck accessory={accessory} x={120} y={144} scale={0.94} reducedMotion={reducedMotion} action={action} />

            {/* CURIOUS ARTICULATED HEAD */}
            <g transform="translate(122, 124)">
              <motion.g
                style={PIVOT}
                animate={
                  reducedMotion
                    ? undefined
                    : sniffing
                      ? { rotate: [-6, 10, -4, 10, -6], y: [0, 4, 0] }
                      : action === 'pet'
                        ? { rotate: [-10, 10, -10] }
                        : sleepy
                          ? { rotate: 12, y: 6 }
                          : { rotate: [-4, 5, -4] }
                }
                transition={sniffing ? repeatInf(0.85) : action === 'pet' ? repeatInf(0.8) : sleepy ? { duration: 0.6 } : repeatInf(3.4)}
              >
                <g transform="translate(-28, -22)">
                  <motion.g style={PIVOT} animate={reducedMotion ? undefined : { rotate: [-6, 8, -6] }} transition={repeatInf(2.6)}>
                    <circle cx="0" cy="0" r="10.5" fill="#C9996B" stroke="#4A2B14" strokeWidth="2.8" />
                    <circle cx="0" cy="0" r="5" fill="#F2B8A8" />
                  </motion.g>
                </g>
                <g transform="translate(26, -24)">
                  <motion.g style={PIVOT} animate={reducedMotion ? undefined : { rotate: [6, -8, 6] }} transition={repeatInf(2.9)}>
                    <circle cx="0" cy="0" r="10.5" fill="#C9996B" stroke="#4A2B14" strokeWidth="2.8" />
                    <circle cx="0" cy="0" r="5" fill="#F2B8A8" />
                  </motion.g>
                </g>

                <path
                  d="M -38 2 C -38 -26 -18 -34 2 -34 C 24 -34 40 -22 38 4 C 42 18 28 24 14 26 L -12 26 C -30 24 -42 16 -38 2 Z"
                  fill="url(#hedgeFace)"
                  stroke="#4A2B14"
                  strokeWidth="3.2"
                  strokeLinejoin="round"
                />
                <ellipse cx="-22" cy="10" rx="7" ry="4.5" fill="#F4978E" opacity="0.55" />
                <ellipse cx="26" cy="10" rx="6.5" ry="4.2" fill="#F4978E" opacity="0.55" />

                <StorybookEye x={-12} y={-2} rx={6} ry={6.4} state={eyeState} strokeColor="#4A2B14" reducedMotion={reducedMotion} />
                <StorybookEye x={18} y={-2} rx={5.8} ry={6.2} state={eyeState} strokeColor="#4A2B14" reducedMotion={reducedMotion} delay={0.05} />

                <g transform="translate(4, 10)">
                  <motion.g
                    style={PIVOT}
                    animate={sniffing && !reducedMotion ? { y: [0, -4, 0, -3.5, 0], scale: [1, 1.15, 1] } : undefined}
                    transition={sniffing ? repeatInf(0.32) : undefined}
                  >
                    <ellipse cx="0" cy="0" rx="12" ry="8" fill="#E6C39A" stroke="#4A2B14" strokeWidth="2.2" />
                    <ellipse cx="0" cy="-2" rx="6.4" ry="4.6" fill="#3B2314" />
                    <ellipse cx="-1.8" cy="-3.2" rx="2" ry="1.1" fill="#FFFFFF" opacity="0.6" />
                  </motion.g>
                </g>

                <g transform="translate(4, 21)">
                  <motion.g
                    style={PIVOT}
                    animate={eating && !reducedMotion ? { scaleY: [0.5, 1.35, 0.5] } : { scaleY: 1 }}
                    transition={eating ? repeatInf(0.28) : undefined}
                  >
                    {eating ? (
                      <ellipse cx="0" cy="0" rx="5.5" ry="4.2" fill="#8C3333" stroke="#4A2B14" strokeWidth="1.8" />
                    ) : (
                      <path d="M -7 -2 Q 0 5 7 -2" fill="none" stroke="#4A2B14" strokeWidth="2.4" strokeLinecap="round" />
                    )}
                  </motion.g>
                </g>

                <SniffLines x={18} y={6} show={!reducedMotion && sniffing} />
                <AccessoryHead accessory={accessory} x={-2} y={-34} scale={0.86} rotation={-4} />
              </motion.g>
            </g>
          </g>
        </motion.g>
      </g>
    </svg>
  );
}

/* ========================================================================== */
/* 6. COELHO SALTITANTE (full jump cycle, independent floppy ears, play)      */
/* ========================================================================== */

function RabbitRig({ action, accessory, reducedMotion }: Omit<MascotRigProps, 'species'>) {
  const eyeState = getEyeState(action);
  const jumping = action === 'jump';
  const playing = action === 'play';
  const earPlay = action === 'ear_play';
  const eating = action === 'eating';
  const sleepy = action === 'sleep' || action === 'rest';

  return (
    <svg viewBox="0 0 240 240" className="w-full h-full overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id="rabbitFur" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFF9EE" />
          <stop offset="100%" stopColor="#E9D6BA" />
        </linearGradient>
      </defs>

      <StepDust show={!reducedMotion && (jumping || playing)} y={202} />

      <g transform="translate(120, 200)">
        <motion.g
          style={PIVOT}
          animate={
            reducedMotion
              ? undefined
              : jumping
                ? {
                    y: [0, 8, -48, -54, 6, 0],
                    scaleY: [1, 0.82, 1.18, 1.0, 0.84, 1],
                    scaleX: [1, 1.16, 0.88, 1.02, 1.15, 1],
                  }
                : playing
                  ? {
                      x: [-16, 0, 16, 0, -16],
                      y: [0, -24, 0, -20, 0],
                      rotate: [-4, 4, -4],
                    }
                  : action === 'celebrate'
                    ? { y: [0, -26, 0, -18, 0], scaleY: [1, 1.12, 0.9, 1.08, 1] }
                    : action === 'pet'
                      ? { scaleY: [1, 0.93, 1.04, 1] }
                      : sleepy
                        ? { y: 10, scaleY: 0.94 }
                        : { y: [0, -3, 0] }
          }
          transition={
            jumping
              ? { duration: 1.05, repeat: Infinity, times: [0, 0.16, 0.44, 0.56, 0.82, 1], ease: EASE_SOFT }
              : playing
                ? repeatInf(1.4)
                : action === 'celebrate'
                  ? repeatInf(0.9)
                  : action === 'pet'
                    ? repeatInf(0.85)
                    : sleepy
                      ? { duration: 0.6 }
                      : repeatInf(3.0)
          }
        >
          <g transform="translate(-120, -200)">
            {/* FLUFFY COTTON TAIL */}
            <g transform="translate(88, 174)">
              <motion.g
                style={PIVOT}
                animate={reducedMotion ? undefined : { scale: [1, 1.12, 1], rotate: [-12, 12, -12] }}
                transition={repeatInf(jumping || playing ? 0.35 : 2.2)}
              >
                <circle cx="0" cy="0" r="14" fill="#FFFDF8" stroke="#5C3C24" strokeWidth="3" />
              </motion.g>
            </g>

            {/* POWERFUL HIND FEET */}
            <g transform="translate(96, 184)">
              <motion.g
                style={PIVOT}
                animate={
                  reducedMotion
                    ? undefined
                    : jumping
                      ? { rotate: [0, 12, -32, -16, 8, 0], y: [0, 0, 10, 6, 0, 0] }
                      : playing
                        ? { rotate: [-12, 12, -12] }
                        : { rotate: 0 }
                }
                transition={jumping ? { duration: 1.05, repeat: Infinity, times: [0, 0.16, 0.44, 0.56, 0.82, 1] } : playing ? repeatInf(0.7) : undefined}
              >
                <ellipse cx="0" cy="10" rx="18" ry="10" fill="url(#rabbitFur)" stroke="#5C3C24" strokeWidth="3" />
              </motion.g>
            </g>
            <g transform="translate(142, 184)">
              <motion.g
                style={PIVOT}
                animate={
                  reducedMotion
                    ? undefined
                    : jumping
                      ? { rotate: [0, -12, 32, 16, -8, 0], y: [0, 0, 10, 6, 0, 0] }
                      : playing
                        ? { rotate: [12, -12, 12] }
                        : { rotate: 0 }
                }
                transition={jumping ? { duration: 1.05, repeat: Infinity, times: [0, 0.16, 0.44, 0.56, 0.82, 1] } : playing ? repeatInf(0.7) : undefined}
              >
                <ellipse cx="0" cy="10" rx="18" ry="10" fill="url(#rabbitFur)" stroke="#5C3C24" strokeWidth="3" />
              </motion.g>
            </g>

            {/* PLUMP SOFT BODY */}
            <ellipse cx="120" cy="162" rx="34" ry="32" fill="url(#rabbitFur)" stroke="#5C3C24" strokeWidth="3.2" />
            <ellipse cx="120" cy="166" rx="20" ry="20" fill="#FFFDF8" />

            {/* CUTE FRONT ARMS */}
            <g transform="translate(98, 156)">
              <motion.g
                style={PIVOT}
                animate={
                  reducedMotion
                    ? undefined
                    : jumping || action === 'celebrate'
                      ? { rotate: [-42, 14, -42] }
                      : { rotate: [-8, 8, -8] }
                }
                transition={repeatInf(jumping ? 0.5 : 2.6)}
              >
                <ellipse cx="-10" cy="6" rx="11" ry="8" fill="url(#rabbitFur)" stroke="#5C3C24" strokeWidth="2.8" />
              </motion.g>
            </g>
            <g transform="translate(142, 156)">
              <motion.g
                style={PIVOT}
                animate={
                  reducedMotion
                    ? undefined
                    : jumping || action === 'celebrate'
                      ? { rotate: [42, -14, 42] }
                      : { rotate: [8, -8, 8] }
                }
                transition={repeatInf(jumping ? 0.5 : 2.6)}
              >
                <ellipse cx="10" cy="6" rx="11" ry="8" fill="url(#rabbitFur)" stroke="#5C3C24" strokeWidth="2.8" />
              </motion.g>
            </g>

            {/* Neck Accessory */}
            <AccessoryNeck accessory={accessory} x={120} y={138} scale={0.95} reducedMotion={reducedMotion} action={action} />

            {/* ARTICULATED HEAD + TWO INDEPENDENT FLOPPY EARS */}
            <g transform="translate(120, 118)">
              <motion.g
                style={PIVOT}
                animate={
                  reducedMotion
                    ? undefined
                    : action === 'pet'
                      ? { rotate: [-8, 8, -8] }
                      : eating
                        ? { y: [0, 3, 0], rotate: [-2, 4, -2] }
                        : sleepy
                          ? { rotate: 12, y: 8 }
                          : { rotate: [-3, 3, -3] }
                }
                transition={action === 'pet' ? repeatInf(0.8) : eating ? repeatInf(0.32) : sleepy ? { duration: 0.6 } : repeatInf(3.2)}
              >
                {/* LEFT INDEPENDENT EAR */}
                <g transform="translate(-18, -30)">
                  <motion.g
                    style={PIVOT}
                    animate={
                      reducedMotion
                        ? undefined
                        : earPlay
                          ? { rotate: [-38, 18, -38] }
                          : jumping
                            ? { rotate: [-18, -6, 18, 8, -36, -18] }
                            : action === 'pet' || action === 'celebrate'
                              ? { rotate: [-28, 8, -28] }
                              : sleepy
                                ? { rotate: -48 }
                                : { rotate: [-12, -4, -12] }
                    }
                    transition={
                      earPlay
                        ? repeatInf(0.45)
                        : jumping
                          ? { duration: 1.05, repeat: Infinity, times: [0, 0.16, 0.44, 0.56, 0.82, 1] }
                          : action === 'pet' || action === 'celebrate'
                            ? repeatInf(0.55)
                            : sleepy
                              ? { duration: 0.7 }
                              : repeatInf(3.1)
                    }
                  >
                    <ellipse cx="-2" cy="-32" rx="11.5" ry="34" fill="url(#rabbitFur)" stroke="#5C3C24" strokeWidth="3.2" />
                    <ellipse cx="-2" cy="-30" rx="5.5" ry="23" fill="#F4A7A0" />
                  </motion.g>
                </g>

                {/* RIGHT INDEPENDENT EAR */}
                <g transform="translate(18, -30)">
                  <motion.g
                    style={PIVOT}
                    animate={
                      reducedMotion
                        ? undefined
                        : earPlay
                          ? { rotate: [40, -22, 40] }
                          : jumping
                            ? { rotate: [18, 4, -22, -6, 36, 18] }
                            : action === 'pet' || action === 'celebrate'
                              ? { rotate: [28, -10, 28] }
                              : sleepy
                                ? { rotate: 46 }
                                : { rotate: [10, 22, 10] }
                    }
                    transition={
                      earPlay
                        ? repeatInf(0.58)
                        : jumping
                          ? { duration: 1.05, repeat: Infinity, times: [0, 0.16, 0.44, 0.56, 0.82, 1] }
                          : action === 'pet' || action === 'celebrate'
                            ? repeatInf(0.62)
                            : sleepy
                              ? { duration: 0.7 }
                              : repeatInf(3.6)
                    }
                  >
                    <ellipse cx="2" cy="-32" rx="11.5" ry="34" fill="url(#rabbitFur)" stroke="#5C3C24" strokeWidth="3.2" />
                    <ellipse cx="2" cy="-30" rx="5.5" ry="23" fill="#F4A7A0" />
                  </motion.g>
                </g>

                <ellipse cx="0" cy="-2" rx="38" ry="33" fill="url(#rabbitFur)" stroke="#5C3C24" strokeWidth="3.2" />
                <ellipse cx="0" cy="-14" rx="22" ry="12" fill="#FFFDF8" opacity="0.65" />
                <ellipse cx="-22" cy="8" rx="7.5" ry="4.8" fill="#F4A7A0" opacity="0.62" />
                <ellipse cx="22" cy="8" rx="7.5" ry="4.8" fill="#F4A7A0" opacity="0.62" />

                <StorybookEye x={-14} y={-4} rx={6.2} ry={6.8} state={eyeState} strokeColor="#5C3C24" reducedMotion={reducedMotion} />
                <StorybookEye x={14} y={-4} rx={6.2} ry={6.8} state={eyeState} strokeColor="#5C3C24" reducedMotion={reducedMotion} delay={0.05} />

                <g transform="translate(0, 4)">
                  <motion.path
                    style={PIVOT}
                    d="M -5 0 Q 0 -3 5 0 Q 0 6 -5 0 Z"
                    fill="#E58989"
                    stroke="#5C3C24"
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                    animate={reducedMotion ? undefined : { y: [0, -1.8, 0, -1.4, 0] }}
                    transition={repeatInf(1.4)}
                  />
                </g>

                <g transform="translate(0, 12)">
                  <motion.g
                    style={PIVOT}
                    animate={eating && !reducedMotion ? { scaleY: [0.45, 1.35, 0.45] } : { scaleY: 1 }}
                    transition={eating ? repeatInf(0.22) : undefined}
                  >
                    {eating ? (
                      <ellipse cx="0" cy="1" rx="5.5" ry="4.5" fill="#C44D56" stroke="#5C3C24" strokeWidth="1.8" />
                    ) : (
                      <path
                        d="M -8 -2 Q -4 5 0 0 Q 4 5 8 -2"
                        fill="none"
                        stroke="#5C3C24"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    )}
                  </motion.g>
                </g>

                <AccessoryHead accessory={accessory} x={0} y={-34} scale={0.78} rotation={-2} />
              </motion.g>
            </g>
          </g>
        </motion.g>
      </g>
    </svg>
  );
}

/* ========================================================================== */
/* Unified Rig Dispatcher                                                     */
/* ========================================================================== */

export function MascotRig({ species, action, accessory, reducedMotion }: MascotRigProps) {
  switch (species) {
    case 'fox':
      return <FoxRig action={action} accessory={accessory} reducedMotion={reducedMotion} />;
    case 'turtle':
      return <TurtleRig action={action} accessory={accessory} reducedMotion={reducedMotion} />;
    case 'bird':
      return <BirdRig action={action} accessory={accessory} reducedMotion={reducedMotion} />;
    case 'capybara':
      return <CapybaraRig action={action} accessory={accessory} reducedMotion={reducedMotion} />;
    case 'hedgehog':
      return <HedgehogRig action={action} accessory={accessory} reducedMotion={reducedMotion} />;
    case 'rabbit':
    default:
      return <RabbitRig action={action} accessory={accessory} reducedMotion={reducedMotion} />;
  }
}
