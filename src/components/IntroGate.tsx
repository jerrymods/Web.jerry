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
      <div className="relative max-w-6xl w-full grid grid-cols-1 lg:grid-cols-12 items-stretch border border-[#C89D4C]/30 bg-[#12100E] rounded-2xl overflow-hidden shadow-[0_32px_100px_rgba(0,0,0,0.75)]">
        {/* Left Visual Crest Column (Compact on mobile so Name + Next stay above the fold) */}
        <motion.div
          initial={{ opacity: 0, x: -18 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-5 relative bg-[#090807] p-6 sm:p-8 lg:p-10 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#C89D4C]/20"
        >
          <div className="flex lg:block items-center gap-4">
            <div className="lg:hidden w-16 h-16 rounded-xl overflow-hidden border border-[#C89D4C]/40 bg-[#141210] shrink-0">
              {!sealBrokenImg ? (
                <img
                  src="/src/assets/images/crest_nursing_emblem_1796490452821.jpg"
                  alt="Karuna College of Nursing Seal"
                  referrerPolicy="no-referrer"
                  onError={() => setSealBrokenImg(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center font-serif text-sm text-[#C89D4C]">
                  KCN
                </div>
              )}
            </div>

            <div>
              <p className="text-[11px] sm:text-xs uppercase tracking-[0.22em] text-[#C89D4C] font-medium mb-1.5 lg:mb-3">
                Official Digital Invitation
              </p>
              <h1 className="font-serif text-2xl sm:text-4xl lg:text-[2.75rem] font-semibold text-[#F8F4EC] leading-[1.1] text-balance">
                {event.collegeName}
              </h1>
              <p className="mt-1.5 lg:mt-3 text-xs sm:text-sm text-[#B8B0A4] leading-relaxed">
                {event.courseName} · Batch {event.academicYear} · {event.eventDate} ·{' '}
                {event.eventTime}
              </p>
            </div>
          </div>

          <div className="hidden lg:flex my-8 items-center justify-center relative">
            <div
              aria-hidden="true"
              className="absolute w-64 h-64 rounded-full bg-[#C89D4C]/10 blur-3xl pointer-events-none"
            />
            <div className="relative w-60 h-60 rounded-2xl overflow-hidden border border-[#C89D4C]/35 bg-[#141210] shadow-[0_20px_60px_rgba(0,0,0,0.65)]">
              {!sealBrokenImg ? (
                <img
                  src="/src/assets/images/crest_nursing_emblem_1796490452821.jpg"
                  alt="Karuna College of Nursing embossed gold wax seal"
                  referrerPolicy="no-referrer"
                  onError={() => setSealBrokenImg(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#1C1814] to-[#0C0B0A]">
                  <Sparkles className="w-10 h-10 text-[#C89D4C] mb-3" />
                  <span className="font-serif text-xl text-[#F8F4EC]">{event.collegeName}</span>
                </div>
              )}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"
              />
            </div>
          </div>

          <div className="hidden lg:flex border-t border-[#2A241E] pt-5 flex-wrap items-center justify-between gap-2 text-xs text-[#9E9589]">
            <span>Designed by Pawan Kumar · Semester 3rd</span>
            <span className="font-mono tabular-nums text-[#C89D4C]">{event.academicYear}</span>
          </div>
        </motion.div>

        {/* Right Interactive Name + Sem 1 Auto-Selected Gate */}
        <motion.div
          initial={{ opacity: 0, x: 18 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-between bg-gradient-to-b from-[#141210] to-[#0F0D0B]"
        >
          <div>
            {/* Segmented Mode Control */}
            <div className="inline-flex items-center gap-1 p-1 bg-[#1B1815] border border-[#2C261F] rounded-lg mb-6 sm:mb-8">
              <button
                type="button"
                onClick={() => setActiveTab('checkin')}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'checkin'
                    ? 'bg-[#C89D4C] text-[#0C0B0A] font-semibold'
                    : 'text-[#B8B0A4] hover:text-[#F8F4EC]'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                Enter Guest Pass
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('scanner')}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'scanner'
                    ? 'bg-[#C89D4C] text-[#0C0B0A] font-semibold'
                    : 'text-[#B8B0A4] hover:text-[#F8F4EC]'
                }`}
              >
                <QrCode className="w-3.5 h-3.5" />
                Scan Invite QR
              </button>
            </div>

            {activeTab === 'checkin' ? (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#F8F4EC] text-balance">
                    Unlock Your Freshers&apos; Invitation
                  </h2>
                  <p className="mt-2 text-sm text-[#B8B0A4] leading-relaxed">
                    Enter your name below to verify your {event.courseName} junior pass and open your personalized invitation.
                  </p>
                </div>

                {/* Guest Name Input */}
                <div>
                  <label
                    htmlFor="guest-name-input"
                    className="block text-xs font-medium uppercase tracking-[0.14em] text-[#C89D4C] mb-2"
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
                    className="w-full px-4 py-3.5 rounded-xl bg-[#090807] border border-[#322B23] text-[#F8F4EC] placeholder-[#6E665C] text-base focus:outline-none focus:border-[#C89D4C] transition-colors"
                  />
                  {nameError && (
                    <p className="mt-2 text-xs text-[#F2B8B5]" role="alert">
                      {nameError}
                    </p>
                  )}
                </div>

                {/* Semester Auto-Selected (Sem 1 highlighted by default) */}
                <div>
                  <div className="flex items-center justify-between gap-4 mb-2">
                    <span className="text-xs font-medium uppercase tracking-[0.14em] text-[#C89D4C]">
                      Semester Selection
                    </span>
                    <span className="text-xs text-[#9E9589]">
                      Sem 1 auto-selected
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {SEMESTER_OPTIONS.map((option) => {
                      const active = semester === option;
                      return (
                        <button
                          key={option}
                          type="button"
                          onClick={() => setSemester(option)}
                          className={`px-3 py-2.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap truncate ${
                            active
                              ? 'bg-[#C89D4C] text-[#0C0B0A] border-[#C89D4C] font-semibold'
                              : 'bg-[#171411] text-[#C8C0B4] border-[#2C261F] hover:border-[#C89D4C]/50'
                          }`}
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Course & Batch Confirmation Strip */}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#A89F92] border-t border-b border-[#241F1A] py-3.5">
                  <span className="text-[#F8F4EC] font-medium">{event.courseName}</span>
                  <span aria-hidden="true">·</span>
                  <span>Batch {event.academicYear}</span>
                  <span aria-hidden="true">·</span>
                  <span>{event.eventDate}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#E2BE74]">{event.eventTime}</span>
                </div>

                {/* Primary Next Action */}
                <div className="pt-1">
                  <button
                    type="submit"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-9 py-4 rounded-xl bg-[#C89D4C] text-[#0C0B0A] text-sm font-semibold hover:bg-[#DBB162] active:scale-[0.99] transition-all whitespace-nowrap shrink-0 shadow-[0_12px_34px_rgba(200,157,76,0.3)]"
                  >
                    Next — Open Invitation
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            ) : (
              <div>
                <h2 className="font-serif text-3xl font-semibold text-[#F8F4EC] mb-2">
                  Scan Invitation QR Pass
                </h2>
                <p className="text-sm text-[#B8B0A4] mb-5">
                  Verify the invitation QR code from your college poster or reel to unlock your personalized check-in.
                </p>
                <QrScannerPanel
                  mode="invite"
                  sampleValue={shareUrl}
                  onScanSuccess={handleQrDecoded}
                />
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
};
