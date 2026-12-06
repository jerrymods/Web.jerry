import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import confetti from 'canvas-confetti';
import { InvitationEvent } from '../types/event';

interface RevealSequenceProps {
  guestName: string;
  semester: string;
  event: InvitationEvent;
  onComplete: () => void;
}

export const RevealSequence: React.FC<RevealSequenceProps> = ({
  guestName,
  semester,
  event,
  onComplete,
}) => {
  const [phase, setPhase] = useState<'scan' | 'unfold'>('scan');
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      const quickTimer = window.setTimeout(onComplete, 250);
      return () => window.clearTimeout(quickTimer);
    }

    const unfoldTimer = window.setTimeout(() => {
      setPhase('unfold');
      try {
        void confetti({
          particleCount: 55,
          angle: 60,
          spread: 58,
          origin: { x: 0.08, y: 0.65 },
          colors: ['#C89D4C', '#F8F4EC', '#7A1E2E', '#E2BE74'],
        });
        void confetti({
          particleCount: 55,
          angle: 120,
          spread: 58,
          origin: { x: 0.92, y: 0.65 },
          colors: ['#C89D4C', '#F8F4EC', '#7A1E2E', '#E2BE74'],
        });
      } catch {
        // Ignore confetti errors in headless contexts
      }
    }, 950);

    const completeTimer = window.setTimeout(() => {
      onComplete();
    }, 2050);

    return () => {
      window.clearTimeout(unfoldTimer);
      window.clearTimeout(completeTimer);
    };
  }, [onComplete]);

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden bg-[#080706] flex items-center justify-center p-6"
      aria-live="polite"
    >
      {/* Twin Velvet Curtain Panels */}
      <motion.div
        initial={{ x: '0%' }}
        animate={{ x: phase === 'unfold' ? '-100%' : '0%' }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-[#080706] via-[#120F0D] to-[#171310] border-r border-[#C89D4C]/25"
      />
      <motion.div
        initial={{ x: '0%' }}
        animate={{ x: phase === 'unfold' ? '100%' : '0%' }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none absolute inset-y-0 right-0 w-1/2 bg-gradient-to-l from-[#080706] via-[#120F0D] to-[#171310] border-l border-[#C89D4C]/25"
      />

      {/* Central Verification Seal & Laser Beam */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 18 }}
        animate={
          phase === 'unfold'
            ? { opacity: 0, scale: 1.18, y: -20 }
            : { opacity: 1, scale: 1, y: 0 }
        }
        transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-md rounded-2xl border border-[#C89D4C]/45 bg-[#12100E] p-8 text-center shadow-[0_24px_80px_rgba(200,157,76,0.2)] overflow-hidden"
      >
        {/* Vertical Laser Sweep */}
        {phase === 'scan' && (
          <motion.div
            initial={{ y: -40, opacity: 0 }}
            animate={{ y: 340, opacity: [0, 1, 1, 0] }}
            transition={{ duration: 0.9, ease: 'easeInOut' }}
            className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-[#E2BE74] to-transparent shadow-[0_0_20px_4px_rgba(226,190,116,0.8)]"
          />
        )}

        <div className="mx-auto w-24 h-24 rounded-full overflow-hidden border-2 border-[#C89D4C]/60 mb-6 bg-[#1C1814]">
          {!imgFailed ? (
            <img
              src="/src/assets/images/crest_nursing_emblem_1796490452821.jpg"
              alt="Karuna College of Nursing Seal"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center font-serif text-2xl text-[#C89D4C]">
              KCN
            </div>
          )}
        </div>

        <p className="text-xs uppercase tracking-[0.22em] text-[#C89D4C] mb-2">
          {phase === 'scan' ? 'Verifying Fresher Pass' : 'Invitation Unlocked'}
        </p>
        <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#F8F4EC] truncate">
          {guestName}
        </h2>
        <p className="mt-2 text-sm text-[#B8B0A4]">
          {semester} · {event.courseName} · {event.academicYear}
        </p>
        <p className="mt-4 text-xs font-mono text-[#E2BE74] tracking-wider">
          {event.collegeName} · {event.eventDate}
        </p>
      </motion.div>

      <button
        type="button"
        onClick={onComplete}
        className="absolute bottom-8 right-8 z-20 px-4 py-2 rounded-lg border border-[#2C261F] bg-[#141210]/80 text-xs text-[#B8B0A4] hover:text-[#F8F4EC] transition-colors"
      >
        Skip Animation
      </button>
    </div>
  );
};
