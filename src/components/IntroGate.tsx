import React, { useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import { ArrowRight, QrCode, Sparkles, UserCheck } from 'lucide-react';
import { InvitationEvent, SEMESTER_OPTIONS } from '../types/event';
import { QrScannerPanel } from './QrScannerPanel';

interface IntroGateProps {
  event: InvitationEvent;
  inviteId: string;
  initialName: string;
  initialSemester: string;
  initialTab?: 'checkin' | 'scanner';
  onProceed: (guestName: string, semester: string) => void;
  onScannedInviteId: (decodedInviteId: string) => void;
  onOpenStudio: () => void;
}

const formStagger = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.08,
    },
  },
};

const formItem = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] as const },
  },
};

export const IntroGate: React.FC<IntroGateProps> = ({
  event,
  inviteId,
  initialName,
  initialSemester,
  initialTab = 'checkin',
  onProceed,
  onScannedInviteId,
}) => {
  const [guestName, setGuestName] = useState(initialName);
  const [semester, setSemester] = useState(initialSemester || event.defaultSemester || 'Sem 1');
  const [activeTab, setActiveTab] = useState<'checkin' | 'scanner'>(initialTab);
  const [nameError, setNameError] = useState('');
  const [sealBrokenImg, setSealBrokenImg] = useState(false);

  // Subtle 3D Pointer Parallax on Gate Card
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const springX = useSpring(mouseX, { stiffness: 140, damping: 20 });
  const springY = useSpring(mouseY, { stiffness: 140, damping: 20 });
  const rotateX = useTransform(springY, [-0.5, 0.5], [4, -4]);
  const rotateY = useTransform(springX, [-0.5, 0.5], [-5, 5]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handlePointerLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?invite=${encodeURIComponent(inviteId)}`
      : `https://karuna-nursing.app/?invite=${inviteId}`;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = guestName.trim();
    if (!trimmed) {
      setNameError('Please enter your full name to unlock your invitation.');
      return;
    }
    setNameError('');
    onProceed(trimmed, semester);
  };

  const handleQrDecoded = (decodedText: string) => {
    try {
      const parsed = new URL(decodedText);
      const scannedId = parsed.searchParams.get('invite');
      if (scannedId) {
        onScannedInviteId(scannedId);
      }
    } catch {
      // Keep current inviteId
    }
    setActiveTab('checkin');
  };

  return (
    <section className="min-h-[calc(100vh-65px)] flex items-center justify-center px-4 sm:px-6 lg:px-10 py-6 sm:py-10">
      <div
        className="max-w-6xl w-full"
        style={{ perspective: 1500 }}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        <motion.div
          style={{ rotateX, rotateY }}
          initial={{ opacity: 0, y: 28, rotateX: 12, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="preserve-3d relative w-full grid grid-cols-1 lg:grid-cols-12 items-stretch card-3d-dark rounded-2xl overflow-hidden"
        >
          {/* Left 3D Visual Crest Column */}
          <div className="lg:col-span-5 relative bg-[#0B0D13] p-6 sm:p-8 lg:p-10 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-white/10">
            <div className="flex lg:block items-center gap-4">
              <div className="lg:hidden w-16 h-16 rounded-xl overflow-hidden border border-white/25 bg-[#141720] shrink-0 shadow-[0_10px_25px_rgba(0,0,0,0.65)]">
                {!sealBrokenImg ? (
                  <img
                    src="/src/assets/images/crest_nursing_emblem_1796490452821.jpg"
                    alt="Karuna College of Nursing Seal"
                    referrerPolicy="no-referrer"
                    onError={() => setSealBrokenImg(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center font-serif text-sm text-white">
                    KCN
                  </div>
                )}
              </div>

              <div>
                <p className="text-[11px] sm:text-xs uppercase tracking-[0.22em] text-white/70 font-medium mb-1.5 lg:mb-3">
                  Farewell Party Invitation
                </p>
                <h1 className="font-serif text-2xl sm:text-4xl lg:text-[2.75rem] font-semibold text-white leading-[1.1] text-balance">
                  {event.collegeName}
                </h1>
                <p className="mt-1.5 lg:mt-3 text-xs sm:text-sm text-white/75 leading-relaxed">
                  {event.courseName} · {event.eventDate} · {event.eventTime}
                </p>
              </div>
            </div>

            {/* Special Guests on Front Page */}
            <div className="mt-5 lg:mt-6 rounded-xl border border-white/15 bg-white/[0.03] p-4">
              <p className="text-[10px] uppercase tracking-[0.2em] text-white/65 font-semibold mb-2">
                Special Guests
              </p>
              <ul className="space-y-1 text-xs sm:text-sm font-medium text-white">
                {event.specialGuests.map((guest) => (
                  <li key={guest}>{guest}</li>
                ))}
              </ul>
              <p className="mt-2.5 pt-2 border-t border-white/10 text-[11px] text-white/70">
                Organised by <span className="text-white font-semibold">{event.organisedBy}</span>
              </p>
            </div>

            {/* Floating 3D Crest Showcase */}
            <div className="hidden lg:flex my-6 items-center justify-center relative" style={{ perspective: 900 }}>
              <div
                aria-hidden="true"
                className="absolute -bottom-5 w-40 h-5 rounded-full bg-black/80 blur-xl pointer-events-none"
              />
              <motion.div
                animate={{
                  rotateY: [-7, 7, -7],
                  rotateX: [4, -4, 4],
                  y: [-4, 4, -4],
                }}
                transition={{
                  duration: 7,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                whileHover={{ scale: 1.06 }}
                className="preserve-3d relative w-44 h-44 rounded-2xl overflow-hidden border border-white/25 bg-[#141720] shadow-[0_28px_65px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.28)]"
              >
                {!sealBrokenImg ? (
                  <img
                    src="/src/assets/images/crest_nursing_emblem_1796490452821.jpg"
                    alt="Karuna College of Nursing embossed seal"
                    referrerPolicy="no-referrer"
                    onError={() => setSealBrokenImg(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#1C2130] to-[#0B0D13]">
                    <Sparkles className="w-10 h-10 text-white mb-3" />
                    <span className="font-serif text-xl text-white">{event.collegeName}</span>
                  </div>
                )}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-black/55 via-transparent to-white/15"
                />
              </motion.div>
            </div>

            <div className="hidden lg:flex border-t border-white/10 pt-4 flex-wrap items-center justify-between gap-2 text-xs text-white/65">
              <span>Organised by {event.organisedBy}</span>
              <span className="font-mono tabular-nums text-white font-semibold">
                {event.academicYear}
              </span>
            </div>
          </div>

          {/* Right Interactive Name + Sem 1 Auto-Selected Gate */}
          <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-between bg-gradient-to-b from-[#141721] to-[#0E1017]">
            <div>
              {/* 3D Mode Switcher Buttons (Blue & Green) */}
              <div className="inline-flex items-center gap-2 p-1.5 bg-[#090A0F] border border-white/10 rounded-xl mb-6 sm:mb-8">
                <button
                  type="button"
                  onClick={() => setActiveTab('checkin')}
                  className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 ${
                    activeTab === 'checkin'
                      ? 'btn-3d-blue text-white'
                      : 'text-white/75 hover:text-white transition-colors'
                  }`}
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  Enter Guest Pass
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('scanner')}
                  className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 ${
                    activeTab === 'scanner'
                      ? 'btn-3d-green text-white'
                      : 'text-white/75 hover:text-white transition-colors'
                  }`}
                >
                  <QrCode className="w-3.5 h-3.5" />
                  Scan Invite QR
                </button>
              </div>

              {activeTab === 'checkin' ? (
                <motion.form
                  variants={formStagger}
                  initial="hidden"
                  animate="visible"
                  onSubmit={handleSubmit}
                  className="space-y-6"
                >
                  <motion.div variants={formItem}>
                    <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-white text-balance">
                      Unlock Your Farewell Invitation
                    </h2>
                    <p className="mt-2 text-sm text-white/75 leading-relaxed">
                      Enter your name to open your {event.courseName} Farewell Party invitation &amp; VIP entry pass.
                    </p>
                  </motion.div>

                  {/* Guest Name Input */}
                  <motion.div variants={formItem}>
                    <label
                      htmlFor="guest-name-input"
                      className="block text-xs font-semibold uppercase tracking-[0.14em] text-white/85 mb-2"
                    >
                      Your Full Name
                    </label>
                    <input
                      id="guest-name-input"
                      type="text"
                      autoFocus
                      maxLength={80}
                      value={guestName}
                      onChange={(e) => {
                        setGuestName(e.target.value);
                        if (nameError) setNameError('');
                      }}
                      placeholder="e.g., Sourav Verma"
                      className="w-full px-4 py-3.5 rounded-xl bg-[#090A0F] border border-white/20 text-white placeholder-white/40 text-base focus:outline-none focus:border-white/60 transition-colors shadow-[inset_0_2px_6px_rgba(0,0,0,0.6)]"
                    />
                    {nameError && (
                      <p className="mt-2 text-xs text-white/90 underline underline-offset-4" role="alert">
                        {nameError}
                      </p>
                    )}
                  </motion.div>

                  {/* 3D Semester Buttons (Red Active, 3D Slate Inactive, Crisp White Text) */}
                  <motion.div variants={formItem}>
                    <div className="flex items-center justify-between gap-4 mb-2">
                      <span className="text-xs font-semibold uppercase tracking-[0.14em] text-white/85">
                        Semester Selection
                      </span>
                      <span className="text-xs text-white/60">
                        Sem 1 auto-selected
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                      {SEMESTER_OPTIONS.map((option) => {
                        const active = semester === option;
                        return (
                          <button
                            key={option}
                            type="button"
                            onClick={() => setSemester(option)}
                            className={`px-3 py-2.5 rounded-lg text-xs font-semibold whitespace-nowrap truncate ${
                              active ? 'btn-3d-red' : 'btn-3d-slate'
                            }`}
                          >
                            {option}
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>

                  {/* Course & Batch Confirmation Strip */}
                  <motion.div
                    variants={formItem}
                    className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/75 border-t border-b border-white/10 py-3.5"
                  >
                    <span className="text-white font-semibold">{event.courseName}</span>
                    <span aria-hidden="true">·</span>
                    <span>Batch {event.academicYear}</span>
                    <span aria-hidden="true">·</span>
                    <span>{event.eventDate}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-white font-medium">{event.eventTime}</span>
                  </motion.div>

                  {/* Chunky 3D Primary Next Button */}
                  <motion.div variants={formItem} className="pt-1">
                    <button
                      type="submit"
                      className="btn-3d-blue group relative overflow-hidden w-full sm:w-auto inline-flex items-center justify-center gap-3 px-9 py-4 rounded-xl text-sm font-semibold text-white whitespace-nowrap shrink-0"
                    >
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 w-16 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-sheen-glide"
                      />
                      <span className="relative z-10">Next — Open Invitation</span>
                      <ArrowRight className="relative z-10 w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                    </button>
                  </motion.div>
                </motion.form>
              ) : (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  <h2 className="font-serif text-3xl font-semibold text-white mb-2">
                    Scan Invitation QR Pass
                  </h2>
                  <p className="text-sm text-white/75 mb-5">
                    Verify the invitation QR code from your college poster or reel to unlock your personalized check-in.
                  </p>
                  <QrScannerPanel
                    mode="invite"
                    sampleValue={shareUrl}
                    onScanSuccess={handleQrDecoded}
                  />
                </motion.div>
              )}
            </div>

            <div className="mt-6 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/65">
              <span>
                Design by <strong className="text-white font-semibold">XIT JERRY</strong> (Pawan Kumar · B.Sc. Nursing 3rd Sem · C, C++, Python, Java)
              </span>
              <span>
                Idea by <strong className="text-white font-semibold">Ravindra Singh Shekhawat</strong>
              </span>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
