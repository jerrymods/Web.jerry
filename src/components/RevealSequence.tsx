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
          colors: ['#2563EB', '#22C55E', '#EF4444', '#60A5FA', '#4ADE80', '#F8FAFC'],
        });
        void confetti({
          particleCount: 65,
          angle: 120,
          spread: 65,
          origin: { x: 0.94, y: 0.68 },
          colors: ['#2563EB', '#22C55E', '#EF4444', '#60A5FA', '#4ADE80', '#F8FAFC'],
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
          colors: ['#2563EB', '#22C55E', '#EF4444', '#F8FAFC'],
        });
      } catch {
        // Ignore confetti errors
      }
    }, 1480);

    const completeTimer = window.setTimeout(() => {
      onComplete();
    }, 2350);

    return () => {
      window.clearTimeout(ignitionTimer);
      window.clearTimeout(unfoldTimer);
      window.clearTimeout(completeTimer);
    };
  }, [onComplete]);

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden bg-[#060911] flex items-center justify-center p-6"
      style={{ perspective: 1400 }}
      aria-live="polite"
    >
      {/* Twin 3D Split Curtain Panels (Blue left border · Red right border) */}
      <motion.div
        initial={{ x: '0%', rotateY: 0 }}
        animate={{
          x: phase === 'unfold' ? '-106%' : '0%',
          rotateY: phase === 'unfold' ? -18 : 0,
        }}
        transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-[#060911] via-[#0B1222] to-[#0F172A] border-r-2 border-[#3B82F6]/45 shadow-[12px_0_40px_rgba(37,99,235,0.2)]"
      />
      <motion.div
        initial={{ x: '0%', rotateY: 0 }}
        animate={{
          x: phase === 'unfold' ? '106%' : '0%',
          rotateY: phase === 'unfold' ? 18 : 0,
        }}
        transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none absolute inset-y-0 right-0 w-1/2 bg-gradient-to-l from-[#060911] via-[#0D1322] to-[#131424] border-l-2 border-[#EF4444]/45 shadow-[-12px_0_40px_rgba(239,68,68,0.2)]"
      />

      {/* Tri-Color Ignition Shockwave Ring */}
      {phase !== 'scan' && (
        <motion.div
          initial={{ scale: 0.55, opacity: 0.85 }}
          animate={{ scale: 2.35, opacity: 0 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          aria-hidden="true"
          className="pointer-events-none absolute w-72 h-72 rounded-full border-2 border-[#4ADE80]/70 shadow-[0_0_50px_rgba(34,197,94,0.45)]"
        />
      )}

      {/* Central Verification Seal & Dual Laser Beam */}
      <motion.div
        initial={{ opacity: 0, scale: 0.84, y: 26, rotateX: 14 }}
        animate={
          phase === 'unfold'
            ? { opacity: 0, scale: 1.24, y: -24, rotateX: -6 }
            : phase === 'ignition'
            ? { opacity: 1, scale: 1.05, y: 0, rotateX: 0 }
            : { opacity: 1, scale: 1, y: 0, rotateX: 0 }
        }
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-md rounded-2xl border border-[#3B82F6]/50 bg-[#0D131F] p-8 text-center shadow-[0_28px_90px_rgba(37,99,235,0.3)] overflow-hidden"
      >
        {/* Top Blue · Green · Red Trim */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#2563EB] via-[#22C55E] to-[#EF4444]"
        />

        {/* Dual Opposing Laser Sweeps */}
        {phase === 'scan' && (
          <>
            <motion.div
              initial={{ y: -30, opacity: 0 }}
              animate={{ y: 340, opacity: [0, 1, 1, 0] }}
              transition={{ duration: 0.85, ease: 'easeInOut' }}
              className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-[#3B82F6] to-transparent shadow-[0_0_22px_5px_rgba(59,130,246,0.9)]"
            />
            <motion.div
              initial={{ y: 340, opacity: 0 }}
              animate={{ y: -30, opacity: [0, 1, 1, 0] }}
              transition={{ duration: 0.85, ease: 'easeInOut' }}
              className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-[#22C55E] to-transparent shadow-[0_0_22px_5px_rgba(34,197,94,0.85)]"
            />
          </>
        )}

        {/* Emblem with Counter-Rotating Blue / Green / Red Rings */}
        <div className="relative mx-auto w-28 h-28 flex items-center justify-center mb-6">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
            aria-hidden="true"
            className="absolute inset-0 rounded-full border-2 border-dashed border-[#3B82F6]/70"
          />
          <motion.div
            animate={{ rotate: -360 }}
            transition={{ duration: 4.5, repeat: Infinity, ease: 'linear' }}
            aria-hidden="true"
            className="absolute inset-1.5 rounded-full border border-[#EF4444]/65 border-t-[#22C55E]"
          />
          <motion.div
            animate={phase === 'ignition' ? { scale: [1, 1.12, 1] } : { scale: 1 }}
            transition={{ duration: 0.45 }}
            className="relative w-20 h-20 rounded-full overflow-hidden border-2 border-[#4ADE80]/80 bg-[#111827] shadow-[0_0_28px_rgba(34,197,94,0.35)]"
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
              <div className="w-full h-full flex items-center justify-center font-serif text-2xl text-[#60A5FA]">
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
          className={`text-xs font-semibold uppercase tracking-[0.22em] mb-2 ${
            phase === 'scan' ? 'text-[#60A5FA]' : 'text-[#4ADE80]'
          }`}
        >
          {phase === 'scan' ? 'Verifying Fresher Pass' : 'VIP Invitation Unlocked'}
        </motion.p>

        <motion.h2
          animate={phase === 'ignition' ? { scale: [0.94, 1.07, 1] } : { scale: 1 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="font-serif text-3xl sm:text-4xl font-semibold text-[#F8FAFC] truncate"
        >
          {guestName}
        </motion.h2>

        <p className="mt-2 text-sm text-[#CBD5E1]">
          <span className="text-[#F87171] font-semibold">{semester}</span> · {event.courseName} ·{' '}
          <span className="text-[#4ADE80]">{event.academicYear}</span>
        </p>

        <p className="mt-4 text-xs font-mono text-[#93C5FD] tracking-wider">
          {event.collegeName} · {event.eventDate}
        </p>
      </motion.div>

      <button
        type="button"
        onClick={onComplete}
        className="absolute bottom-8 right-8 z-20 px-4 py-2 rounded-lg border border-[#3B82F6]/50 bg-[#0D131F]/90 text-xs font-medium text-[#93C5FD] hover:border-[#EF4444] hover:text-white transition-colors"
      >
        Skip Animation
      </button>
    </div>
  );
};
