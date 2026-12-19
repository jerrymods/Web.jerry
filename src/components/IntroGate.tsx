import React, { useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import { ArrowLeft, ArrowRight, QrCode, Sparkles, UserCheck } from 'lucide-react';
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

type FlowStep = 'name' | 'semester';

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
  const [semester, setSemester] = useState(
    SEMESTER_OPTIONS.includes(initialSemester) ? initialSemester : 'Sem 1'
  );
  const [step, setStep] = useState<FlowStep>('name');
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

  const handleNameContinue = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = guestName.trim();
    if (!trimmed) {
      setNameError('Please enter your full name to continue.');
      return;
    }
    setNameError('');
    setStep('semester');
  };

  const handleFinalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = guestName.trim();
    if (!trimmed) {
      setStep('name');
      setNameError('Please enter your full name to continue.');
      return;
    }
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
    setStep('name');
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
                <h1 className="font-serif text-2xl sm:text-4xl lg:text-[2.65rem] font-semibold text-white leading-[1.1] text-balance">
                  {event.collegeName}
                </h1>
                <p className="mt-1.5 lg:mt-3 text-xs sm:text-sm text-white/75 leading-relaxed">
                  {event.courseName} · {event.eventDate} · {event.eventTime}
                </p>
              </div>
            </div>

            {/* Special / Chief Guests on Front Page */}
            <div className="mt-5 lg:mt-6 rounded-xl border border-white/15 bg-white/[0.03] p-4">
              <p className="text-[10px] uppercase tracking-[0.2em] text-white/65 font-semibold mb-2">
                Chief / Special Guests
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
                className="preserve-3d relative w-40 h-40 rounded-2xl overflow-hidden border border-white/25 bg-[#141720] shadow-[0_28px_65px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.28)]"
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

          {/* Right Guided Step-by-Step Flow (Step 1: Name -> Step 2: Sem 1–8 / Guest) */}
          <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-between bg-gradient-to-b from-[#141721] to-[#0E1017]">
            <div>
              {/* 3D Mode Switcher Buttons (Blue & Green) */}
              <div className="flex flex-wrap items-center justify-between gap-3 mb-6 sm:mb-8">
                <div className="inline-flex items-center gap-2 p-1.5 bg-[#090A0F] border border-white/10 rounded-xl">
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
                    Open Invite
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
                    Scan QR
                  </button>
                </div>

                {activeTab === 'checkin' && (
                  <span className="text-xs font-mono font-semibold text-white/65 tabular-nums">
                    Step {step === 'name' ? '1' : '2'} of 2
                  </span>
                )}
              </div>

              {activeTab === 'checkin' ? (
                <div>
                  {/* Clean Progress Bar */}
                  <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden mb-7">
                    <motion.div
                      className="h-full bg-gradient-to-r from-[#2563EB] to-[#22C55E]"
                      initial={false}
                      animate={{ width: step === 'name' ? '50%' : '100%' }}
                      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                    />
                  </div>

                  <AnimatePresence mode="wait">
                    {step === 'name' ? (
                      <motion.form
                        key="step-name"
                        initial={{ opacity: 0, x: -24 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -24 }}
                        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                        onSubmit={handleNameContinue}
                        className="space-y-6"
                      >
                        <div>
                          <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-white text-balance">
                            Enter Your Name
                          </h2>
                          <p className="mt-2 text-sm text-white/75 leading-relaxed">
                            Fill your name and press Continue to choose your semester.
                          </p>
                        </div>

                        <div>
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
                            className="w-full px-4 py-4 rounded-xl bg-[#090A0F] border border-white/20 text-white placeholder-white/40 text-base focus:outline-none focus:border-white/60 transition-colors shadow-[inset_0_2px_6px_rgba(0,0,0,0.6)]"
                          />
                          {nameError && (
                            <p className="mt-2 text-xs text-white/90 underline underline-offset-4" role="alert">
                              {nameError}
                            </p>
                          )}
                        </div>

                        <div className="pt-2">
                          <button
                            type="submit"
                            className="btn-3d-blue group relative overflow-hidden w-full sm:w-auto inline-flex items-center justify-center gap-3 px-10 py-4 rounded-xl text-sm font-semibold text-white whitespace-nowrap shrink-0"
                          >
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-y-0 w-16 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-sheen-glide"
                            />
                            <span className="relative z-10">Continue</span>
                            <ArrowRight className="relative z-10 w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                          </button>
                        </div>
                      </motion.form>
                    ) : (
                      <motion.form
                        key="step-semester"
                        initial={{ opacity: 0, x: 24 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 24 }}
                        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                        onSubmit={handleFinalSubmit}
                        className="space-y-6"
                      >
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/65 mb-1">
                            Step 2 · Semester Selection
                          </p>
                          <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-white text-balance">
                            Hi {guestName.trim()},
                          </h2>
                          <p className="mt-1.5 text-sm text-white/75 leading-relaxed">
                            Select your semester (1 to 8) or Guest at the end.
                          </p>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                          {SEMESTER_OPTIONS.map((option) => {
                            const active = semester === option;
                            const isGuest = option === 'Guest';
                            return (
                              <button
                                key={option}
                                type="button"
                                onClick={() => setSemester(option)}
                                className={`px-3 py-3 rounded-xl text-sm font-semibold whitespace-nowrap ${
                                  isGuest ? 'col-span-2 sm:col-span-4' : ''
                                } ${active ? 'btn-3d-red' : 'btn-3d-slate'}`}
                              >
                                {isGuest ? 'Guest (Chief / Special / External Guest)' : option}
                              </button>
                            );
                          })}
                        </div>

                        <div className="flex flex-wrap items-center gap-3 pt-2">
                          <button
                            type="button"
                            onClick={() => setStep('name')}
                            className="btn-3d-slate inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl text-sm font-semibold text-white whitespace-nowrap shrink-0"
                          >
                            <ArrowLeft className="w-4 h-4" />
                            Back
                          </button>

                          <button
                            type="submit"
                            className="btn-3d-green group relative overflow-hidden flex-1 sm:flex-initial inline-flex items-center justify-center gap-3 px-8 py-3.5 rounded-xl text-sm font-semibold text-white whitespace-nowrap shrink-0"
                          >
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-y-0 w-16 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-sheen-glide"
                            />
                            <span className="relative z-10">Open Invitation</span>
                            <ArrowRight className="relative z-10 w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                          </button>
                        </div>
                      </motion.form>
                    )}
                  </AnimatePresence>
                </div>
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
                    Verify the invitation QR code from your college poster or reel to unlock your check-in.
                  </p>
                  <QrScannerPanel
                    mode="invite"
                    sampleValue={shareUrl}
                    onScanSuccess={handleQrDecoded}
                  />
                </motion.div>
              )}
            </div>

            <div className="mt-8 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/65">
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
