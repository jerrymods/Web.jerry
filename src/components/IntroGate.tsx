import React, { useState } from 'react';
import { motion } from 'motion/react';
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
      delayChildren: 0.1,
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
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
        className="relative max-w-6xl w-full grid grid-cols-1 lg:grid-cols-12 items-stretch border border-[#2563EB]/35 bg-[#0D131F] rounded-2xl overflow-hidden shadow-[0_32px_100px_rgba(0,0,0,0.85)]"
      >
        {/* Top Tri-Color Accent Strip (Blue · Green · Red) */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#2563EB] via-[#22C55E] to-[#EF4444] z-20"
        />

        {/* Left Visual Crest Column */}
        <motion.div
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-5 relative bg-[#090D16] p-6 sm:p-8 lg:p-10 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#1E293B]"
        >
          <div className="flex lg:block items-center gap-4">
            <div className="lg:hidden w-16 h-16 rounded-xl overflow-hidden border-2 border-[#3B82F6]/60 bg-[#111827] shrink-0">
              {!sealBrokenImg ? (
                <img
                  src="/src/assets/images/crest_nursing_emblem_1796490452821.jpg"
                  alt="Karuna College of Nursing Seal"
                  referrerPolicy="no-referrer"
                  onError={() => setSealBrokenImg(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center font-serif text-sm text-[#60A5FA]">
                  KCN
                </div>
              )}
            </div>

            <div>
              <p className="text-[11px] sm:text-xs uppercase tracking-[0.22em] text-[#60A5FA] font-semibold mb-1.5 lg:mb-3">
                Official Digital Invitation
              </p>
              <h1 className="font-serif text-2xl sm:text-4xl lg:text-[2.75rem] font-semibold text-[#F8FAFC] leading-[1.1] text-balance">
                {event.collegeName}
              </h1>
              <p className="mt-1.5 lg:mt-3 text-xs sm:text-sm text-[#CBD5E1] leading-relaxed">
                <span className="text-[#4ADE80] font-medium">{event.courseName}</span> · Batch{' '}
                {event.academicYear} · <span className="text-[#F87171] font-medium">{event.eventDate}</span> ·{' '}
                {event.eventTime}
              </p>
            </div>
          </div>

          <div className="hidden lg:flex my-8 items-center justify-center relative">
            {/* Orbital Blue-Green-Red Halo Rings */}
            <div
              aria-hidden="true"
              className="absolute w-72 h-72 rounded-full border border-dashed border-[#3B82F6]/35 animate-orbit-slow pointer-events-none"
            />
            <div
              aria-hidden="true"
              className="absolute w-64 h-64 rounded-full border border-[#22C55E]/30 animate-orbit-reverse pointer-events-none"
            />
            <div
              aria-hidden="true"
              className="absolute w-60 h-60 rounded-full bg-gradient-to-tr from-[#2563EB]/20 via-[#22C55E]/15 to-[#EF4444]/20 blur-2xl pointer-events-none"
            />

            <motion.div
              whileHover={{ scale: 1.04, rotate: 1.5 }}
              transition={{ type: 'spring', stiffness: 220, damping: 18 }}
              className="relative w-56 h-56 rounded-2xl overflow-hidden border-2 border-[#3B82F6]/50 bg-[#111827] shadow-[0_20px_60px_rgba(37,99,235,0.28)]"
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
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#0F172A] to-[#080B12]">
                  <Sparkles className="w-10 h-10 text-[#60A5FA] mb-3" />
                  <span className="font-serif text-xl text-[#F8FAFC]">{event.collegeName}</span>
                </div>
              )}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"
              />
            </motion.div>
          </div>

          <div className="hidden lg:flex border-t border-[#1E293B] pt-5 flex-wrap items-center justify-between gap-2 text-xs text-[#94A3B8]">
            <span>Designed by Pawan Kumar · Semester 3rd</span>
            <span className="font-mono tabular-nums text-[#4ADE80] font-semibold">
              {event.academicYear}
            </span>
          </div>
        </motion.div>

        {/* Right Interactive Name + Sem 1 Auto-Selected Gate */}
        <motion.div
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.65, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-between bg-gradient-to-b from-[#111827] to-[#0B101B]"
        >
          <div>
            {/* Segmented Mode Control with Sliding Spring Highlight */}
            <div className="inline-flex items-center gap-1.5 p-1 bg-[#080B12] border border-[#1E293B] rounded-xl mb-6 sm:mb-8">
              <button
                type="button"
                onClick={() => setActiveTab('checkin')}
                className={`relative inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'checkin'
                    ? 'text-white'
                    : 'text-[#CBD5E1] hover:text-[#60A5FA]'
                }`}
              >
                {activeTab === 'checkin' && (
                  <motion.span
                    layoutId="gate-tab-pill"
                    transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                    className="absolute inset-0 rounded-lg bg-[#2563EB] shadow-[0_6px_18px_rgba(37,99,235,0.45)]"
                  />
                )}
                <UserCheck className="relative z-10 w-3.5 h-3.5" />
                <span className="relative z-10">Enter Guest Pass</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('scanner')}
                className={`relative inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'scanner'
                    ? 'text-white'
                    : 'text-[#CBD5E1] hover:text-[#4ADE80]'
                }`}
              >
                {activeTab === 'scanner' && (
                  <motion.span
                    layoutId="gate-tab-pill"
                    transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                    className="absolute inset-0 rounded-lg bg-[#16A34A] shadow-[0_6px_18px_rgba(22,163,74,0.45)]"
                  />
                )}
                <QrCode className="relative z-10 w-3.5 h-3.5" />
                <span className="relative z-10">Scan Invite QR</span>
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
                  <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#F8FAFC] text-balance">
                    Unlock Your{' '}
                    <span className="text-[#F87171]">Freshers&apos;</span>{' '}
                    <span className="text-[#60A5FA]">Invitation</span>
                  </h2>
                  <p className="mt-2 text-sm text-[#CBD5E1] leading-relaxed">
                    Enter your name below to verify your{' '}
                    <span className="text-[#4ADE80] font-medium">{event.courseName}</span> junior
                    pass and open your personalized invitation.
                  </p>
                </motion.div>

                {/* Guest Name Input */}
                <motion.div variants={formItem}>
                  <label
                    htmlFor="guest-name-input"
                    className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#60A5FA] mb-2"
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
                    className="w-full px-4 py-3.5 rounded-xl bg-[#080B12] border border-[#2563EB]/40 text-[#F8FAFC] placeholder-[#64748B] text-base focus:outline-none focus:border-[#3B82F6] focus:ring-2 focus:ring-[#2563EB]/30 transition-all"
                  />
                  {nameError && (
                    <motion.p
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="mt-2 text-xs text-[#F87171] font-medium"
                      role="alert"
                    >
                      {nameError}
                    </motion.p>
                  )}
                </motion.div>

                {/* Semester Auto-Selected (Crimson Red active accent) */}
                <motion.div variants={formItem}>
                  <div className="flex items-center justify-between gap-4 mb-2">
                    <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#4ADE80]">
                      Semester Selection
                    </span>
                    <span className="text-xs text-[#FCA5A5] font-medium">
                      Sem 1 auto-selected
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {SEMESTER_OPTIONS.map((option) => {
                      const active = semester === option;
                      return (
                        <motion.button
                          key={option}
                          type="button"
                          whileHover={{ scale: 1.04, y: -2 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => setSemester(option)}
                          className={`px-3 py-2.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap truncate ${
                            active
                              ? 'bg-[#DC2626] text-white border-[#EF4444] shadow-[0_8px_22px_rgba(220,38,38,0.4)]'
                              : 'bg-[#0D131F] text-[#CBD5E1] border-[#1E293B] hover:border-[#3B82F6]/60 hover:text-white'
                          }`}
                        >
                          {option}
                        </motion.button>
                      );
                    })}
                  </div>
                </motion.div>

                {/* Course & Batch Confirmation Strip */}
                <motion.div
                  variants={formItem}
                  className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#CBD5E1] border-t border-b border-[#1E293B] py-3.5"
                >
                  <span className="text-[#60A5FA] font-semibold">{event.courseName}</span>
                  <span aria-hidden="true">·</span>
                  <span>Batch {event.academicYear}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#F87171] font-medium">{event.eventDate}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#4ADE80] font-semibold">{event.eventTime}</span>
                </motion.div>

                {/* Primary Next Action with Sweeping Sheen */}
                <motion.div variants={formItem} className="pt-1">
                  <motion.button
                    type="submit"
                    whileHover={{ scale: 1.03, y: -2 }}
                    whileTap={{ scale: 0.97 }}
                    className="group relative overflow-hidden w-full sm:w-auto inline-flex items-center justify-center gap-3 px-9 py-4 rounded-xl bg-gradient-to-r from-[#2563EB] via-[#1D4ED8] to-[#16A34A] text-white text-sm font-semibold transition-shadow whitespace-nowrap shrink-0 shadow-[0_14px_38px_rgba(37,99,235,0.45)] hover:shadow-[0_18px_46px_rgba(22,163,74,0.45)]"
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 w-16 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-sheen-glide"
                    />
                    <span className="relative z-10">Next — Open Invitation</span>
                    <ArrowRight className="relative z-10 w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
                  </motion.button>
                </motion.div>
              </motion.form>
            ) : (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35 }}
              >
                <h2 className="font-serif text-3xl font-semibold text-[#F8FAFC] mb-2">
                  Scan <span className="text-[#4ADE80]">Invitation</span> QR Pass
                </h2>
                <p className="text-sm text-[#CBD5E1] mb-5">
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
        </motion.div>
      </motion.div>
    </section>
  );
};
