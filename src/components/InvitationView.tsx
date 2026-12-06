import React, { useMemo, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import confetti from 'canvas-confetti';
import {
  Calendar,
  Check,
  Clock,
  Download,
  MapPin,
  RotateCcw,
  Sparkles,
  User,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { GuestRsvp, InvitationEvent, RsvpStatus, SEMESTER_OPTIONS } from '../types/event';
import { clearLocalPass, submitGuestRsvp } from '../lib/invitationService';
import { downloadVipPassPng } from '../lib/posterExport';

interface InvitationViewProps {
  event: InvitationEvent;
  inviteId: string;
  guestName: string;
  semester: string;
  existingPass: GuestRsvp | null;
  onPassCreated: (rsvp: GuestRsvp | null) => void;
  onReplayGate: () => void;
}

export const InvitationView: React.FC<InvitationViewProps> = ({
  event,
  inviteId,
  guestName,
  semester,
  existingPass,
  onPassCreated,
  onReplayGate,
}) => {
  const passQrRef = useRef<SVGSVGElement | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [dressImgFailed, setDressImgFailed] = useState(false);
  const [sealImgFailed, setSealImgFailed] = useState(false);

  // RSVP Form State
  const [rsvpName, setRsvpName] = useState(guestName);
  const [rsvpSemester, setRsvpSemester] = useState(semester || event.defaultSemester || 'Sem 1');
  const [rsvpStatus, setRsvpStatus] = useState<RsvpStatus>('attending');
  const [outfitVibe, setOutfitVibe] = useState('');
  const [songRequest, setSongRequest] = useState('');
  const [noteToSeniors, setNoteToSeniors] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [selectedSwatch, setSelectedSwatch] = useState<string | null>(null);

  // 3D Interactive Card Tilt
  const cardX = useMotionValue(0);
  const cardY = useMotionValue(0);
  const springX = useSpring(cardX, { stiffness: 160, damping: 22 });
  const springY = useSpring(cardY, { stiffness: 160, damping: 22 });
  const rotateX = useTransform(springY, [-0.5, 0.5], [5, -5]);
  const rotateY = useTransform(springX, [-0.5, 0.5], [-6, 6]);

  const handleCardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    cardX.set(px);
    cardY.set(py);
  };

  const handleCardPointerLeave = () => {
    cardX.set(0);
    cardY.set(0);
  };

  // Dynamic Countdown to Dec 14
  const countdownText = useMemo(() => {
    const parsed = Date.parse(event.eventDate);
    const target = Number.isNaN(parsed) ? new Date('2026-12-14T17:30:00').getTime() : parsed;
    const diffMs = target - Date.now();
    if (diffMs <= 0) return 'Celebration Day';
    const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    return `${days} ${days === 1 ? 'Day' : 'Days'} Away`;
  }, [event.eventDate]);

  const handleSelectSwatch = (hex: string) => {
    setSelectedSwatch(hex);
    if (!outfitVibe) {
      setOutfitVibe(`Styled around ${hex} palette`);
    }
  };

  const handleRsvpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = rsvpName.trim();
    if (!cleanedName) {
      setSubmitError('Please enter your name before submitting your RSVP.');
      return;
    }
    setSubmitError('');
    setSubmitting(true);
    try {
      const saved = await submitGuestRsvp(inviteId, {
        guestName: cleanedName,
        semester: rsvpSemester,
        course: event.courseName,
        batchYear: event.academicYear,
        status: rsvpStatus,
        outfitVibe,
        songRequest,
        noteToSeniors,
      });
      onPassCreated(saved);
      try {
        void confetti({
          particleCount: 70,
          spread: 75,
          origin: { y: 0.7 },
          colors: ['#C89D4C', '#F8F4EC', '#7A1E2E', '#E2BE74'],
        });
      } catch {
        // Ignore confetti errors
      }
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Could not save your RSVP right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleNewRsvp = () => {
    clearLocalPass(inviteId);
    onPassCreated(null);
  };

  const vipQrPayload = existingPass
    ? JSON.stringify({
        inviteId,
        passCode: existingPass.passCode,
        guestName: existingPass.guestName,
        semester: existingPass.semester,
      })
    : '';

  return (
    <div className="pb-24">
      {/* Hero Section with 3D Interactive Invitation Card */}
      <section className="relative overflow-hidden border-b border-[#241F1A]">
        <div className="absolute inset-0">
          {!heroImgFailed ? (
            <img
              src="/src/assets/images/hero_gala_backdrop_1796490453026.jpg"
              alt="Karuna College of Nursing Gala Banquet Hall"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="w-full h-full object-cover opacity-35"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#1B1410] via-[#0C0B0A] to-[#170C0F]" />
          )}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-[#0C0B0A]/80 via-[#0C0B0A]/65 to-[#0C0B0A]"
          />
        </div>

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 pt-12 pb-16">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
            style={{ perspective: 1200 }}
            onPointerMove={handleCardPointerMove}
            onPointerLeave={handleCardPointerLeave}
          >
            <motion.div
              style={{ rotateX, rotateY }}
              className="mx-auto max-w-4xl rounded-2xl border border-[#C89D4C]/45 bg-[#F8F4EC] text-[#1A1715] p-8 sm:p-12 lg:p-14 shadow-[0_32px_90px_rgba(0,0,0,0.75)]"
            >
              {/* Top Institutional Line (Zero-Pill Metadata) */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1A1715]/15 pb-5">
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-[#7A1E2E]">
                  <span>{event.collegeName}</span>
                  <span aria-hidden="true">·</span>
                  <span>{event.courseName}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{event.academicYear}</span>
                </div>
                <span className="font-mono text-xs tabular-nums text-[#6E6458]">
                  {event.eventDate}
                </span>
              </div>

              {/* Personal Guest Salutation */}
              <div className="py-8 sm:py-10 text-center">
                <p className="text-xs uppercase tracking-[0.24em] text-[#8F6A22] font-semibold mb-3">
                  Cordially Invited · {semester}
                </p>
                <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-semibold text-[#1A1715] leading-[1.08] text-balance">
                  Dear {guestName},
                </h1>
                <h2 className="mt-4 font-serif italic text-2xl sm:text-3xl text-[#7A1E2E] text-balance">
                  {event.eventTitle}
                </h2>
                <p className="mt-4 max-w-xl mx-auto text-sm sm:text-base text-[#4A433B] leading-relaxed">
                  {event.eventSubtitle}
                </p>
              </div>

              {/* Signature & Primary Action */}
              <div className="border-t border-[#1A1715]/15 pt-6 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-full overflow-hidden border border-[#8F6A22]/40 shrink-0 bg-[#141210]">
                    {!sealImgFailed ? (
                      <img
                        src="/src/assets/images/crest_nursing_emblem_1796490452821.jpg"
                        alt="Nursing Gala Wax Seal"
                        referrerPolicy="no-referrer"
                        onError={() => setSealImgFailed(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs font-serif text-[#C89D4C]">
                        KCN
                      </div>
                    )}
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-[0.14em] text-[#6E6458]">
                      Hosted &amp; Designed By
                    </p>
                    <p className="text-sm font-semibold text-[#1A1715]">{event.hostName}</p>
                    {event.hostRole && (
                      <p className="text-xs text-[#6E6458]">{event.hostRole}</p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={onReplayGate}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#1A1715]/20 text-xs font-medium text-[#4A433B] hover:border-[#1A1715]/50 hover:text-[#1A1715] transition-colors whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Change Name
                  </button>
                  <a
                    href="#rsvp"
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#7A1E2E] text-[#F8F4EC] text-xs font-semibold hover:bg-[#912437] transition-colors whitespace-nowrap"
                  >
                    {existingPass ? 'View VIP QR Pass' : 'RSVP Now'}
                  </a>
                </div>
              </div>
            </motion.div>
          </motion.div>

          {/* 4-Column Event Logistics Strip (Full Width Below Hero Card) */}
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 max-w-5xl mx-auto">
            <div className="border border-[#2A241E] bg-[#12100E] rounded-xl p-5">
              <div className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#C89D4C] mb-1.5">
                <Calendar className="w-3.5 h-3.5" />
                Date
              </div>
              <p className="text-base font-semibold text-[#F8F4EC] tabular-nums">
                {event.eventDate}
              </p>
              <p className="mt-1 text-xs text-[#9E9589] tabular-nums">{countdownText}</p>
            </div>

            <div className="border border-[#2A241E] bg-[#12100E] rounded-xl p-5">
              <div className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#C89D4C] mb-1.5">
                <Clock className="w-3.5 h-3.5" />
                Time
              </div>
              <p className="text-base font-semibold text-[#F8F4EC] tabular-nums">
                {event.eventTime}
              </p>
              <p className="mt-1 text-xs text-[#9E9589]">Red carpet opens 30 mins prior</p>
            </div>

            <div className="border border-[#2A241E] bg-[#12100E] rounded-xl p-5">
              <div className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#C89D4C] mb-1.5">
                <MapPin className="w-3.5 h-3.5" />
                Venue
              </div>
              <p className="text-base font-semibold text-[#F8F4EC] line-clamp-2">{event.venue}</p>
            </div>

            <div className="border border-[#2A241E] bg-[#12100E] rounded-xl p-5">
              <div className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#C89D4C] mb-1.5">
                <User className="w-3.5 h-3.5" />
                Hosts
              </div>
              <p className="text-base font-semibold text-[#F8F4EC] truncate">{event.hostName}</p>
              <p className="mt-1 text-xs text-[#9E9589] truncate">{event.hostRole}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Host Welcome Editorial Letter */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-10 py-16 border-b border-[#241F1A]">
        <p className="text-xs uppercase tracking-[0.22em] text-[#C89D4C] mb-3">
          Welcome Note From Seniors
        </p>
        <p className="font-serif text-xl sm:text-2xl text-[#F5EFE6] leading-[1.65] first-letter:text-5xl first-letter:font-semibold first-letter:text-[#C89D4C] first-letter:float-left first-letter:mr-3 first-letter:leading-none">
          {event.welcomeMessage}
        </p>
        <p className="mt-6 text-sm text-[#A89F92]">
          Warmly, <span className="text-[#F8F4EC] font-medium">{event.hostName}</span> ·{' '}
          {event.hostRole}
        </p>
      </section>

      {/* Dress Code & Evening Itinerary Spotlight */}
      <section id="dress-code" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-16 border-b border-[#241F1A]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-5">
            <div className="h-full min-h-[380px] rounded-2xl overflow-hidden border border-[#2C261F] bg-[#141210]">
              {!dressImgFailed ? (
                <img
                  src="/src/assets/images/dress_code_couture_1796490453036.jpg"
                  alt="Dress code evening couture inspiration"
                  referrerPolicy="no-referrer"
                  onError={() => setDressImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#1D1814] to-[#0C0B0A]">
                  <Sparkles className="w-8 h-8 text-[#C89D4C] mb-3" />
                  <p className="font-serif text-2xl text-[#F8F4EC]">{event.dressCodeTitle}</p>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col justify-between space-y-8">
            <div>
              <p className="text-xs uppercase tracking-[0.22em] text-[#C89D4C] mb-2">
                Dress Code Party Theme
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#F8F4EC] text-balance">
                {event.dressCodeTitle}
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#B8B0A4] leading-relaxed">
                {event.dressCodeDescription}
              </p>

              {/* Interactive Dress Code Color Swatches */}
              <div className="mt-6">
                <p className="text-xs text-[#9E9589] mb-3">
                  Select a palette tone to inspire your RSVP outfit note:
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  {event.dressCodeColors.map((hex) => {
                    const isSelected = selectedSwatch === hex;
                    return (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => handleSelectSwatch(hex)}
                        className={`flex items-center gap-2.5 px-3 py-2 rounded-lg border text-xs font-mono transition-colors ${
                          isSelected
                            ? 'border-[#C89D4C] bg-[#1E1A15] text-[#F8F4EC]'
                            : 'border-[#2A241E] bg-[#12100E] text-[#B8B0A4] hover:border-[#C89D4C]/50'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded border border-white/20 shrink-0"
                          style={{ backgroundColor: hex }}
                        />
                        {hex.toUpperCase()}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Evening Program Highlights */}
            <div className="border-t border-[#241F1A] pt-7">
              <p className="text-xs uppercase tracking-[0.22em] text-[#C89D4C] mb-4">
                Evening Program
              </p>
              <ul className="divide-y divide-[#221D18]">
                {event.highlights.map((item, idx) => (
                  <li
                    key={`${item}-${idx}`}
                    className="py-3 text-sm text-[#E8E1D6] flex items-center justify-between gap-4"
                  >
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* RSVP & Instant VIP Entry Pass */}
      <section id="rsvp" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-10 pt-16">
        {existingPass ? (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="border border-[#C89D4C]/40 bg-[#12100E] rounded-2xl p-8 sm:p-10"
          >
            <div className="flex flex-wrap items-start justify-between gap-6 border-b border-[#241F1A] pb-6">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-[#C89D4C] mb-2">
                  RSVP Confirmed · Official Gate Pass
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#F8F4EC]">
                  {existingPass.guestName}
                </h2>
                <p className="mt-1.5 text-sm text-[#B8B0A4]">
                  {existingPass.semester} · {existingPass.course} · Batch {existingPass.batchYear}
                </p>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-xs uppercase tracking-[0.16em] text-[#9E9589]">Pass Code</p>
                <p className="mt-1 font-mono text-lg font-semibold text-[#E2BE74] tabular-nums">
                  {existingPass.passCode}
                </p>
              </div>
            </div>

            <div className="py-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
              <div className="md:col-span-5 flex justify-center">
                <div className="p-4 rounded-xl bg-[#F8F4EC] border border-[#C89D4C]/40">
                  <QRCodeSVG
                    ref={passQrRef}
                    value={vipQrPayload}
                    size={184}
                    bgColor="#F8F4EC"
                    fgColor="#111010"
                    level="M"
                  />
                </div>
              </div>

              <div className="md:col-span-7 space-y-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.14em] text-[#9E9589]">Status</p>
                  <p className="text-base font-semibold text-[#F8F4EC] capitalize">
                    {existingPass.status === 'attending'
                      ? 'Confirmed Attending'
                      : existingPass.status === 'maybe'
                      ? 'Tentative (Maybe)'
                      : 'Unable to Attend'}
                  </p>
                </div>

                {existingPass.outfitVibe && (
                  <div>
                    <p className="text-xs uppercase tracking-[0.14em] text-[#9E9589]">
                      Dress Code Look
                    </p>
                    <p className="text-sm text-[#E8E1D6]">{existingPass.outfitVibe}</p>
                  </div>
                )}

                {existingPass.songRequest && (
                  <div>
                    <p className="text-xs uppercase tracking-[0.14em] text-[#9E9589]">
                      DJ Track Request
                    </p>
                    <p className="text-sm text-[#E8E1D6]">{existingPass.songRequest}</p>
                  </div>
                )}

                <p className="text-xs text-[#9E9589] leading-relaxed pt-2">
                  Present this QR pass at the {event.venue} entrance on {event.eventDate}.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => downloadVipPassPng(passQrRef.current, event, existingPass)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#C89D4C] text-[#0C0B0A] text-xs font-semibold hover:bg-[#D9B063] transition-colors whitespace-nowrap"
                  >
                    <Download className="w-4 h-4" />
                    Download VIP Pass
                  </button>
                  <button
                    type="button"
                    onClick={handleNewRsvp}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#2C261F] text-xs font-medium text-[#C8C0B4] hover:border-[#C89D4C]/60 hover:text-[#F8F4EC] transition-colors whitespace-nowrap"
                  >
                    Submit Another Response
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          <div className="border border-[#2A241E] bg-[#12100E] rounded-2xl p-8 sm:p-10">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#241F1A] pb-6 mb-8">
              <div>
                <p className="text-xs uppercase tracking-[0.22em] text-[#C89D4C] mb-2">
                  Guest Confirmation
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#F8F4EC]">
                  Reserve Your Gala Pass
                </h2>
              </div>
              {event.rsvpDeadline && (
                <p className="text-xs text-[#9E9589]">
                  Kindly confirm by {event.rsvpDeadline}
                </p>
              )}
            </div>

            <form onSubmit={handleRsvpSubmit} className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="rsvp-name"
                    className="block text-xs font-medium uppercase tracking-[0.14em] text-[#C89D4C] mb-2"
                  >
                    Student Name
                  </label>
                  <input
                    id="rsvp-name"
                    type="text"
                    required
                    maxLength={80}
                    value={rsvpName}
                    onChange={(e) => setRsvpName(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-[#090807] border border-[#2E2821] text-[#F8F4EC] text-sm focus:outline-none focus:border-[#C89D4C]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="rsvp-semester"
                    className="block text-xs font-medium uppercase tracking-[0.14em] text-[#C89D4C] mb-2"
                  >
                    Semester
                  </label>
                  <select
                    id="rsvp-semester"
                    value={rsvpSemester}
                    onChange={(e) => setRsvpSemester(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-[#090807] border border-[#2E2821] text-[#F8F4EC] text-sm focus:outline-none focus:border-[#C89D4C]"
                  >
                    {SEMESTER_OPTIONS.map((sem) => (
                      <option key={sem} value={sem}>
                        {sem}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium uppercase tracking-[0.14em] text-[#C89D4C] mb-2.5">
                  Attendance Response
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(
                    [
                      { id: 'attending', label: "Yes, I'll Be There" },
                      { id: 'maybe', label: 'Maybe / Confirming Soon' },
                      { id: 'declined', label: "Can't Make It" },
                    ] as const
                  ).map((opt) => {
                    const active = rsvpStatus === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setRsvpStatus(opt.id)}
                        className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl border text-xs font-medium transition-colors ${
                          active
                            ? 'bg-[#C89D4C] text-[#0C0B0A] border-[#C89D4C] font-semibold'
                            : 'bg-[#090807] text-[#C8C0B4] border-[#2E2821] hover:border-[#C89D4C]/50'
                        }`}
                      >
                        {active && <Check className="w-3.5 h-3.5" />}
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="rsvp-outfit"
                    className="block text-xs font-medium uppercase tracking-[0.14em] text-[#C89D4C] mb-2"
                  >
                    Planned Dress Code Outfit (Optional)
                  </label>
                  <input
                    id="rsvp-outfit"
                    type="text"
                    maxLength={120}
                    value={outfitVibe}
                    onChange={(e) => setOutfitVibe(e.target.value)}
                    placeholder="e.g., Black velvet blazer or champagne saree"
                    className="w-full px-4 py-3 rounded-xl bg-[#090807] border border-[#2E2821] text-[#F8F4EC] placeholder-[#6E665C] text-sm focus:outline-none focus:border-[#C89D4C]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="rsvp-song"
                    className="block text-xs font-medium uppercase tracking-[0.14em] text-[#C89D4C] mb-2"
                  >
                    Song Request for DJ (Optional)
                  </label>
                  <input
                    id="rsvp-song"
                    type="text"
                    maxLength={120}
                    value={songRequest}
                    onChange={(e) => setSongRequest(e.target.value)}
                    placeholder="Track name or artist"
                    className="w-full px-4 py-3 rounded-xl bg-[#090807] border border-[#2E2821] text-[#F8F4EC] placeholder-[#6E665C] text-sm focus:outline-none focus:border-[#C89D4C]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="rsvp-note"
                  className="block text-xs font-medium uppercase tracking-[0.14em] text-[#C89D4C] mb-2"
                >
                  Message for Your Seniors (Optional)
                </label>
                <textarea
                  id="rsvp-note"
                  rows={2}
                  maxLength={300}
                  value={noteToSeniors}
                  onChange={(e) => setNoteToSeniors(e.target.value)}
                  placeholder="Excited for December 14!"
                  className="w-full px-4 py-3 rounded-xl bg-[#090807] border border-[#2E2821] text-[#F8F4EC] placeholder-[#6E665C] text-sm focus:outline-none focus:border-[#C89D4C]"
                />
              </div>

              {submitError && (
                <p className="text-xs text-[#F2B8B5]" role="alert">
                  {submitError}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <p className="text-xs text-[#9E9589]">
                  Submitting generates your personal QR gate pass for {event.eventDate}.
                </p>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-7 py-3.5 rounded-xl bg-[#C89D4C] text-[#0C0B0A] text-sm font-semibold hover:bg-[#DBB162] transition-colors disabled:opacity-60 whitespace-nowrap"
                >
                  {submitting ? 'Generating Pass...' : 'Confirm RSVP & Get QR Pass'}
                </button>
              </div>
            </form>
          </div>
        )}
      </section>
    </div>
  );
};
