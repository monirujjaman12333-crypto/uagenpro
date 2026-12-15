import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';

export type MascotMood = 'idle' | 'email' | 'password' | 'peek' | 'error' | 'success';

interface AuthMascotProps {
  mood: MascotMood;
  emailLength?: number;
}

export default function AuthMascot({ mood, emailLength = 0 }: AuthMascotProps) {
  const [isBlinking, setIsBlinking] = useState(false);

  // Subtle natural blink during idle / email states
  useEffect(() => {
    if (mood !== 'idle' && mood !== 'email') {
      setIsBlinking(false);
      return;
    }
    let timeoutId: ReturnType<typeof setTimeout>;
    const scheduleBlink = () => {
      const delay = 2400 + Math.random() * 2600;
      timeoutId = setTimeout(() => {
        setIsBlinking(true);
        setTimeout(() => {
          setIsBlinking(false);
          scheduleBlink();
        }, 150);
      }, delay);
    };
    scheduleBlink();
    return () => clearTimeout(timeoutId);
  }, [mood]);

  // Pupil tracking: look right toward the form inputs when typing email
  const lookProgress = Math.min(emailLength, 24) / 24;
  const pupilX =
    mood === 'email'
      ? 3.5 + lookProgress * 2.5
      : mood === 'peek'
      ? 4
      : mood === 'error'
      ? -1
      : 0;
  const pupilY =
    mood === 'email'
      ? -1 + lookProgress * 2.5
      : mood === 'peek'
      ? 0.5
      : mood === 'error'
      ? 2
      : 0;

  const isCoveringEyes = mood === 'password';
  const isPeeking = mood === 'peek';
  const isError = mood === 'error';
  const isSuccess = mood === 'success';

  const glowColor = isError
    ? 'rgba(244, 63, 94, 0.28)'
    : isSuccess
    ? 'rgba(16, 185, 129, 0.30)'
    : isCoveringEyes
    ? 'rgba(139, 92, 246, 0.26)'
    : 'rgba(34, 211, 238, 0.22)';

  const statusCaption = isError
    ? 'Oops! Wrong credentials...'
    : isSuccess
    ? 'Welcome aboard!'
    : isCoveringEyes
    ? 'Eyes closed, promise!'
    : isPeeking
    ? 'Just a quick peek...'
    : mood === 'email'
    ? 'Checking who it is...'
    : 'Ready when you are';

  return (
    <div className="flex flex-col items-center justify-center select-none my-4">
      <div className="relative w-44 h-44 flex items-center justify-center">
        {/* Ambient radial aura behind character */}
        <motion.div
          animate={{
            backgroundColor: glowColor,
            scale: isError ? [1, 1.08, 1] : isSuccess ? [1, 1.12, 1] : [1, 1.04, 1],
          }}
          transition={{ duration: isError ? 0.45 : 3, repeat: isError ? 0 : Infinity }}
          className="absolute w-32 h-32 rounded-full blur-2xl pointer-events-none"
        />

        {/* Character Container */}
        <motion.svg
          viewBox="0 0 200 190"
          className="w-44 h-44 relative z-10 overflow-visible"
          animate={
            isError
              ? {
                  x: [0, -9, 9, -7, 7, -3, 3, 0],
                  rotate: [0, -3, 3, -2, 2, 0],
                }
              : isSuccess
              ? {
                  y: [0, -10, 0, -5, 0],
                }
              : {
                  y: [0, -3.5, 0],
                }
          }
          transition={
            isError
              ? { duration: 0.55, ease: 'easeInOut' }
              : isSuccess
              ? { duration: 0.7, ease: 'easeOut' }
              : { duration: 3.6, repeat: Infinity, ease: 'easeInOut' }
          }
        >
          <defs>
            <linearGradient id="mascotBodyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#26335d" />
              <stop offset="100%" stopColor="#161f3d" />
            </linearGradient>
            <linearGradient id="mascotVisorGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#0d1429" />
              <stop offset="100%" stopColor="#131c38" />
            </linearGradient>
            <linearGradient id="mascotAccentGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#22d3ee" />
              <stop offset="100%" stopColor="#a78bfa" />
            </linearGradient>
            <linearGradient id="mascotHandGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#3b4d86" />
              <stop offset="100%" stopColor="#232f58" />
            </linearGradient>
          </defs>

          {/* Cute Top Antenna / Crest */}
          <motion.g
            animate={{
              rotate: isError ? -10 : mood === 'email' ? 6 : 0,
            }}
            style={{ originX: '100px', originY: '36px' }}
            transition={{ type: 'spring', stiffness: 260, damping: 18 }}
          >
            <line
              x1="100"
              y1="36"
              x2="100"
              y2="18"
              stroke={isError ? '#fb7185' : '#22d3ee'}
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <circle
              cx="100"
              cy="15"
              r="5.5"
              fill={isError ? '#f43f5e' : isSuccess ? '#10b981' : '#22d3ee'}
            />
            <circle cx="98.5" cy="13.5" r="1.8" fill="#ffffff" opacity="0.8" />
          </motion.g>

          {/* Side Ears / Headphones */}
          <rect
            x="27"
            y="78"
            width="14"
            height="34"
            rx="7"
            fill="#2c3a67"
            stroke="rgba(255,255,255,0.14)"
            strokeWidth="1.5"
          />
          <rect
            x="30"
            y="85"
            width="4"
            height="20"
            rx="2"
            fill={isError ? '#fb7185' : '#22d3ee'}
            opacity="0.85"
          />
          <rect
            x="159"
            y="78"
            width="14"
            height="34"
            rx="7"
            fill="#2c3a67"
            stroke="rgba(255,255,255,0.14)"
            strokeWidth="1.5"
          />
          <rect
            x="166"
            y="85"
            width="4"
            height="20"
            rx="2"
            fill={isError ? '#fb7185' : '#a78bfa'}
            opacity="0.85"
          />

          {/* Main Rounded Head / Body */}
          <rect
            x="38"
            y="36"
            width="124"
            height="112"
            rx="46"
            fill="url(#mascotBodyGrad)"
            stroke={
              isError
                ? 'rgba(244, 63, 94, 0.55)'
                : isSuccess
                ? 'rgba(16, 185, 129, 0.55)'
                : 'rgba(255, 255, 255, 0.14)'
            }
            strokeWidth="2"
          />

          {/* Soft inner highlight at top of head */}
          <path
            d="M 62 46 Q 100 39 138 46"
            fill="none"
            stroke="rgba(255,255,255,0.16)"
            strokeWidth="3"
            strokeLinecap="round"
          />

          {/* Face Screen / Visor */}
          <rect
            x="50"
            y="56"
            width="100"
            height="76"
            rx="30"
            fill="url(#mascotVisorGrad)"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="1.5"
          />

          {/* Rosy Cheeks */}
          <motion.ellipse
            cx="65"
            cy="108"
            rx="7"
            ry="4"
            fill={isError ? '#f43f5e' : '#ec4899'}
            animate={{ opacity: isError ? 0.55 : isSuccess ? 0.5 : 0.25 }}
          />
          <motion.ellipse
            cx="135"
            cy="108"
            rx="7"
            ry="4"
            fill={isError ? '#f43f5e' : '#ec4899'}
            animate={{ opacity: isError ? 0.55 : isSuccess ? 0.5 : 0.25 }}
          />

          {/* Left Eye */}
          <g transform="translate(76, 88)">
            {isSuccess ? (
              <path
                d="M -10 2 Q 0 -10 10 2"
                fill="none"
                stroke="#34d399"
                strokeWidth="3.8"
                strokeLinecap="round"
              />
            ) : isCoveringEyes || isBlinking ? (
              <path
                d="M -10 0 Q 0 6 10 0"
                fill="none"
                stroke="#a78bfa"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
            ) : isError ? (
              <g>
                <path
                  d="M -7 -6 L 6 6 M 6 -6 L -7 6"
                  stroke="#fb7185"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
              </g>
            ) : (
              <>
                <circle r="12" fill="#f8fafc" />
                <motion.g
                  animate={{ x: pupilX, y: pupilY }}
                  transition={{ type: 'spring', stiffness: 300, damping: 22 }}
                >
                  <circle r="6.2" fill="#0f172a" />
                  <circle cx="-2.2" cy="-2.2" r="2.2" fill="#ffffff" />
                  <circle cx="2" cy="2" r="1" fill="#22d3ee" />
                </motion.g>
              </>
            )}
          </g>

          {/* Right Eye */}
          <g transform="translate(124, 88)">
            {isSuccess ? (
              <path
                d="M -10 2 Q 0 -10 10 2"
                fill="none"
                stroke="#34d399"
                strokeWidth="3.8"
                strokeLinecap="round"
              />
            ) : isCoveringEyes || isBlinking ? (
              <path
                d="M -10 0 Q 0 6 10 0"
                fill="none"
                stroke="#a78bfa"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
            ) : isError ? (
              <g>
                <path
                  d="M -6 -6 L 7 6 M 7 -6 L -6 6"
                  stroke="#fb7185"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
              </g>
            ) : (
              <>
                <circle r="12" fill="#f8fafc" />
                <motion.g
                  animate={{ x: pupilX, y: pupilY }}
                  transition={{ type: 'spring', stiffness: 300, damping: 22 }}
                >
                  <circle r="6.2" fill="#0f172a" />
                  <circle cx="-2.2" cy="-2.2" r="2.2" fill="#ffffff" />
                  <circle cx="2" cy="2" r="1" fill="#22d3ee" />
                </motion.g>
              </>
            )}
          </g>

          {/* Expressive Eyebrows on error or email focus */}
          {isError && (
            <>
              <path
                d="M 65 72 L 84 77"
                stroke="#fb7185"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d="M 135 72 L 116 77"
                stroke="#fb7185"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </>
          )}

          {/* Mouth */}
          <g transform="translate(100, 114)">
            {isError ? (
              <path
                d="M -12 4 Q -6 -2 0 4 Q 6 10 12 4"
                fill="none"
                stroke="#fb7185"
                strokeWidth="3"
                strokeLinecap="round"
              />
            ) : isSuccess ? (
              <path
                d="M -12 -2 Q 0 13 12 -2 Z"
                fill="#34d399"
              />
            ) : isCoveringEyes ? (
              <circle cx="0" cy="2" r="3.5" fill="#a78bfa" />
            ) : isPeeking ? (
              <path
                d="M -7 2 Q 2 7 9 -1"
                fill="none"
                stroke="#22d3ee"
                strokeWidth="3"
                strokeLinecap="round"
              />
            ) : (
              <path
                d="M -9 0 Q 0 8 9 0"
                fill="none"
                stroke="#22d3ee"
                strokeWidth="3"
                strokeLinecap="round"
              />
            )}
          </g>

          {/* Sweat Drop on Error */}
          <AnimatePresence>
            {isError && (
              <motion.path
                initial={{ opacity: 0, y: -4, scale: 0.7 }}
                animate={{ opacity: 1, y: 2, scale: 1 }}
                exit={{ opacity: 0, y: 6 }}
                transition={{ duration: 0.3 }}
                d="M 150 56 C 150 56 156 64 156 68 C 156 71.3 153.3 74 150 74 C 146.7 74 144 71.3 144 68 C 144 64 150 56 150 56 Z"
                fill="#38bdf8"
              />
            )}
          </AnimatePresence>

          {/* Success Sparkles */}
          <AnimatePresence>
            {isSuccess && (
              <motion.g
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
              >
                <path
                  d="M 30 44 L 33 50 L 39 53 L 33 56 L 30 62 L 27 56 L 21 53 L 27 50 Z"
                  fill="#34d399"
                />
                <path
                  d="M 169 40 L 171 45 L 176 47 L 171 49 L 169 54 L 167 49 L 162 47 L 167 45 Z"
                  fill="#22d3ee"
                />
              </motion.g>
            )}
          </AnimatePresence>

          {/* Left Hand / Paw */}
          <motion.g
            initial={false}
            animate={
              isCoveringEyes
                ? { x: 18, y: -56, rotate: 16 }
                : isPeeking
                ? { x: 18, y: -56, rotate: 16 }
                : isError
                ? { x: 4, y: -6, rotate: -14 }
                : isSuccess
                ? { x: -6, y: -22, rotate: -28 }
                : { x: 0, y: 0, rotate: 0 }
            }
            transition={{ type: 'spring', stiffness: 260, damping: 20 }}
            style={{ originX: '54px', originY: '148px' }}
          >
            <rect
              x="40"
              y="130"
              width="34"
              height="26"
              rx="13"
              fill="url(#mascotHandGrad)"
              stroke="rgba(255,255,255,0.18)"
              strokeWidth="1.8"
            />
            <circle cx="51" cy="143" r="2.2" fill="#22d3ee" opacity="0.7" />
            <circle cx="58" cy="143" r="2.2" fill="#22d3ee" opacity="0.7" />
            <circle cx="65" cy="143" r="2.2" fill="#22d3ee" opacity="0.7" />
          </motion.g>

          {/* Right Hand / Paw (Lowers slightly when peeking!) */}
          <motion.g
            initial={false}
            animate={
              isCoveringEyes
                ? { x: -18, y: -56, rotate: -16 }
                : isPeeking
                ? { x: -8, y: -32, rotate: -6 }
                : isError
                ? { x: -4, y: -6, rotate: 14 }
                : isSuccess
                ? { x: 6, y: -22, rotate: 28 }
                : { x: 0, y: 0, rotate: 0 }
            }
            transition={{ type: 'spring', stiffness: 260, damping: 20 }}
            style={{ originX: '146px', originY: '148px' }}
          >
            <rect
              x="126"
              y="130"
              width="34"
              height="26"
              rx="13"
              fill="url(#mascotHandGrad)"
              stroke="rgba(255,255,255,0.18)"
              strokeWidth="1.8"
            />
            <circle cx="135" cy="143" r="2.2" fill="#a78bfa" opacity="0.7" />
            <circle cx="142" cy="143" r="2.2" fill="#a78bfa" opacity="0.7" />
            <circle cx="149" cy="143" r="2.2" fill="#a78bfa" opacity="0.7" />
          </motion.g>
        </motion.svg>
      </div>

      {/* Subtle status caption below mascot */}
      <motion.p
        key={statusCaption}
        initial={{ opacity: 0, y: 3 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className={`text-xs font-medium mt-1 ${
          isError
            ? 'text-rose-400'
            : isSuccess
            ? 'text-emerald-400'
            : 'text-[#9aa5c4]'
        }`}
      >
        {statusCaption}
      </motion.p>
    </div>
  );
}
