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
  const [phase, setPhase] = useState<'scan' | 'ignition' | 'unfold'>('scan');
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      const quickTimer = window.setTimeout(onComplete, 250);
      return () => window.clearTimeout(quickTimer);
    }

    const ignitionTimer = window.setTimeout(() => {
      setPhase('ignition');
      try {
        void confetti({
          particleCount: 65,
          angle: 60,
          spread: 65,
          origin: { x: 0.06, y: 0.68 },
          colors: ['#2563EB', '#22C55E', '#EF4444', '#FFFFFF'],
        });
        void confetti({
          particleCount: 65,
          angle: 120,
          spread: 65,
          origin: { x: 0.94, y: 0.68 },
          colors: ['#2563EB', '#22C55E', '#EF4444', '#FFFFFF'],
        });
      } catch {
        // Ignore confetti errors in headless contexts
      }
    }, 950);

    const unfoldTimer = window.setTimeout(() => {
      setPhase('unfold');
      try {
        void confetti({
          particleCount: 80,
          spread: 100,
          startVelocity: 42,
          origin: { x: 0.5, y: 0.52 },
          colors: ['#2563EB', '#22C55E', '#EF4444', '#FFFFFF'],
        });
      } catch {
        // Ignore confetti errors
      }
    }, 1500);

    const completeTimer = window.setTimeout(() => {
      onComplete();
    }, 2400);

    return () => {
      window.clearTimeout(ignitionTimer);
      window.clearTimeout(unfoldTimer);
      window.clearTimeout(completeTimer);
    };
  }, [onComplete]);

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden bg-[#06070B] flex items-center justify-center p-6"
      style={{ perspective: 1600 }}
      aria-live="polite"
    >
      {/* Twin 3D Hinged Doors Swinging Open */}
      <motion.div
        initial={{ rotateY: 0, x: '0%' }}
        animate={{
          rotateY: phase === 'unfold' ? -82 : 0,
          x: phase === 'unfold' ? '-15%' : '0%',
          opacity: phase === 'unfold' ? 0.15 : 1,
        }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        style={{ transformOrigin: 'left center' }}
        className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-[#07080D] via-[#10131C] to-[#171B26] border-r border-white/20 shadow-[20px_0_60px_rgba(0,0,0,0.85)]"
      />
      <motion.div
        initial={{ rotateY: 0, x: '0%' }}
        animate={{
          rotateY: phase === 'unfold' ? 82 : 0,
          x: phase === 'unfold' ? '15%' : '0%',
          opacity: phase === 'unfold' ? 0.15 : 1,
        }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        style={{ transformOrigin: 'right center' }}
        className="pointer-events-none absolute inset-y-0 right-0 w-1/2 bg-gradient-to-l from-[#07080D] via-[#10131C] to-[#171B26] border-l border-white/20 shadow-[-20px_0_60px_rgba(0,0,0,0.85)]"
      />

      {/* 3D Shockwave Ring */}
      {phase !== 'scan' && (
        <motion.div
          initial={{ scale: 0.55, opacity: 0.85 }}
          animate={{ scale: 2.35, opacity: 0 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          aria-hidden="true"
          className="pointer-events-none absolute w-72 h-72 rounded-full border-2 border-white/55 shadow-[0_0_50px_rgba(255,255,255,0.28)]"
        />
      )}

      {/* Central 3D Rotating Pass Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.82, y: 30, rotateX: 20, rotateY: -16 }}
        animate={
          phase === 'unfold'
            ? { opacity: 0, scale: 1.25, y: -24, rotateX: -12, rotateY: 10 }
            : phase === 'ignition'
            ? { opacity: 1, scale: 1.06, y: 0, rotateX: 0, rotateY: 6 }
            : { opacity: 1, scale: 1, y: 0, rotateX: 4, rotateY: -6 }
        }
        transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
        className="preserve-3d relative z-10 w-full max-w-md rounded-2xl card-3d-dark p-8 text-center overflow-hidden"
      >
        {/* Crisp White Dual Laser Sweeps */}
        {phase === 'scan' && (
          <>
            <motion.div
              initial={{ y: -30, opacity: 0 }}
              animate={{ y: 340, opacity: [0, 1, 1, 0] }}
              transition={{ duration: 0.85, ease: 'easeInOut' }}
              className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-white to-transparent shadow-[0_0_20px_4px_rgba(255,255,255,0.85)]"
            />
            <motion.div
              initial={{ y: 340, opacity: 0 }}
              animate={{ y: -30, opacity: [0, 1, 1, 0] }}
              transition={{ duration: 0.85, ease: 'easeInOut' }}
              className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-white/80 to-transparent shadow-[0_0_18px_3px_rgba(255,255,255,0.7)]"
            />
          </>
        )}

        {/* 3D Floating Emblem */}
        <div className="relative mx-auto w-28 h-28 flex items-center justify-center mb-6">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
            aria-hidden="true"
            className="absolute inset-0 rounded-full border border-dashed border-white/45"
          />
          <motion.div
            animate={{ rotate: -360 }}
            transition={{ duration: 4.5, repeat: Infinity, ease: 'linear' }}
            aria-hidden="true"
            className="absolute inset-1.5 rounded-full border border-white/25 border-t-white"
          />
          <motion.div
            animate={phase === 'ignition' ? { scale: [1, 1.14, 1] } : { scale: 1 }}
            transition={{ duration: 0.45 }}
            className="relative w-20 h-20 rounded-full overflow-hidden border-2 border-white/60 bg-[#141720] shadow-[0_14px_30px_rgba(0,0,0,0.8)]"
          >
            {!imgFailed ? (
              <img
                src="/src/assets/images/crest_nursing_emblem_1796490452821.jpg"
                alt="Karuna College of Nursing Seal"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center font-serif text-2xl text-white">
                KCN
              </div>
            )}
          </motion.div>
        </div>

        <motion.p
          key={phase}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="text-xs font-semibold uppercase tracking-[0.22em] text-white/80 mb-2"
        >
          {phase === 'scan' ? 'Verifying Farewell Pass' : 'Farewell Invitation Unlocked'}
        </motion.p>

        <motion.h2
          animate={phase === 'ignition' ? { scale: [0.94, 1.07, 1] } : { scale: 1 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="font-serif text-3xl sm:text-4xl font-semibold text-white truncate"
        >
          {guestName}
        </motion.h2>

        <p className="mt-2 text-sm text-white/75">
          {semester} · {event.courseName} · {event.academicYear}
        </p>

        <p className="mt-4 text-xs font-mono text-white/65 tracking-wider">
          {event.collegeName} · {event.eventDate}
        </p>
      </motion.div>

      <button
        type="button"
        onClick={onComplete}
        className="btn-3d-red absolute bottom-8 right-8 z-20 px-4 py-2 rounded-lg text-xs font-semibold text-white"
      >
        Skip Animation
      </button>
    </div>
  );
};
