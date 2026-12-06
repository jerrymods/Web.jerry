import React, { useMemo, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import confetti from 'canvas-confetti';
import {
  Award,
  Calendar,
  Check,
  Clock,
  Download,
  MapPin,
  RotateCcw,
  Shirt,
  User,
  Utensils,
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
  registeringPass?: boolean;
  registrationError?: string;
  onPassCreated: (rsvp: GuestRsvp | null) => void;
  onReplayGate: () => void;
}

export const InvitationView: React.FC<InvitationViewProps> = ({
  event,
  inviteId,
  guestName,
  semester,
  existingPass,
  registeringPass = false,
  registrationError,
  onPassCreated,
  onReplayGate,
}) => {
  const passQrRef = useRef<SVGSVGElement | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [sealImgFailed, setSealImgFailed] = useState(false);

  // Quick Zero-Login RSVP State
  const [rsvpName, setRsvpName] = useState(guestName);
  const [rsvpSemester, setRsvpSemester] = useState(semester || event.defaultSemester || 'Sem 1');
  const [rsvpStatus, setRsvpStatus] = useState<RsvpStatus>('attending');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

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
    const target = Number.isNaN(parsed) ? new Date('2026-12-14T09:00:00').getTime() : parsed;
    const diffMs = target - Date.now();
    if (diffMs <= 0) return 'Celebration Day';
    const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    return `${days} ${days === 1 ? 'Day' : 'Days'} Remaining`;
  }, [event.eventDate]);

  const handleRsvpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = rsvpName.trim();
    if (!cleanedName) {
      setSubmitError('Please enter your name before confirming.');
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
        outfitVibe: 'Any Dress of Choice',
        songRequest: '',
        noteToSeniors: '',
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
    <div className="pb-20">
      {/* Main Front Invitation Card (Always starts at top of viewport) */}
      <section className="relative overflow-hidden border-b border-[#241F1A]">
        <div className="absolute inset-0">
          {!heroImgFailed ? (
            <img
              src="/src/assets/images/hero_gala_backdrop_1796490453026.jpg"
              alt="Karuna College of Nursing Celebration Hall"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="w-full h-full object-cover opacity-30"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#1B1410] via-[#0C0B0A] to-[#170C0F]" />
          )}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-[#0C0B0A]/80 via-[#0C0B0A]/65 to-[#0C0B0A]"
          />
        </div>

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 pt-8 sm:pt-12 pb-14">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            style={{ perspective: 1200 }}
            onPointerMove={handleCardPointerMove}
            onPointerLeave={handleCardPointerLeave}
          >
            <motion.div
              style={{ rotateX, rotateY }}
              className="mx-auto max-w-4xl rounded-2xl border border-[#C89D4C]/55 bg-gradient-to-b from-[#FCF9F2] to-[#F2EAD9] text-[#1A1715] p-4 sm:p-6 shadow-[0_32px_100px_rgba(0,0,0,0.8)]"
            >
              {/* Inner Double-Line Gold Frame */}
              <div className="relative rounded-xl border border-[#A67C2E]/35 p-6 sm:p-10 lg:p-12">
                {/* Top Institutional Line (Zero-Pill Metadata) */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1A1715]/15 pb-5">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#7A1E2E]">
                    <span>{event.collegeName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{event.courseName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{event.academicYear}</span>
                  </div>
                  <span className="font-mono text-xs font-medium tabular-nums text-[#5E5449]">
                    {event.eventDate} · {event.eventTime}
                  </span>
                </div>

                {/* Personal Guest Salutation */}
                <div className="py-8 sm:py-10 text-center">
                  <p className="text-xs uppercase tracking-[0.26em] text-[#8F6A22] font-semibold mb-3">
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
                    <div className="w-12 h-12 rounded-full overflow-hidden border border-[#8F6A22]/45 shrink-0 bg-[#141210]">
                      {!sealImgFailed ? (
                        <img
                          src="/src/assets/images/crest_nursing_emblem_1796490452821.jpg"
                          alt="Karuna College of Nursing Wax Seal"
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
                      <p className="text-[11px] uppercase tracking-[0.16em] text-[#6E6458]">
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
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#7A1E2E] text-[#F8F4EC] text-xs font-semibold hover:bg-[#912437] transition-colors whitespace-nowrap shadow-sm"
                    >
                      {existingPass || registeringPass ? 'View VIP QR Pass' : 'Confirm Attendance'}
                    </a>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>

          {/* 4-Column Event Logistics Strip Below Front Card */}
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
              <p className="mt-1 text-xs text-[#9E9589]">Morning arrival by 8:30 AM</p>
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

      {/* Clean Invitation Essentials: Dress Freedom, Participation Guide & Food */}
      <section id="dress-code" className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 py-14 border-b border-[#241F1A]">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* 01. Wear Any Dress */}
          <div className="border border-[#2A241E] bg-[#12100E] rounded-2xl p-6 sm:p-7">
            <div className="flex items-center gap-2.5 text-xs uppercase tracking-[0.18em] text-[#C89D4C] mb-3">
              <Shirt className="w-4 h-4" />
              01 · Dress Code
            </div>
            <h3 className="font-serif text-2xl font-semibold text-[#F8F4EC] mb-2.5">
              {event.dressCodeTitle}
            </h3>
            <p className="text-sm text-[#C8C0B4] leading-relaxed">
              {event.dressCodeDescription}
            </p>
          </div>

          {/* 02. Participate Guide */}
          <div className="border border-[#2A241E] bg-[#12100E] rounded-2xl p-6 sm:p-7">
            <div className="flex items-center gap-2.5 text-xs uppercase tracking-[0.18em] text-[#C89D4C] mb-3">
              <Award className="w-4 h-4" />
              02 · Participation Guide
            </div>
            <h3 className="font-serif text-2xl font-semibold text-[#F8F4EC] mb-2.5">
              Come &amp; Participate
            </h3>
            <p className="text-sm text-[#C8C0B4] leading-relaxed">
              Every B.Sc. Nursing Sem 1 junior is encouraged to participate! Join the ramp walk, stage performances, talent rounds, fun games, and Mr. &amp; Ms. Fresher celebration.
            </p>
          </div>

          {/* 03. Food & Refreshments */}
          <div className="border border-[#2A241E] bg-[#12100E] rounded-2xl p-6 sm:p-7">
            <div className="flex items-center gap-2.5 text-xs uppercase tracking-[0.18em] text-[#C89D4C] mb-3">
              <Utensils className="w-4 h-4" />
              03 · Food &amp; Refreshments
            </div>
            <h3 className="font-serif text-2xl font-semibold text-[#F8F4EC] mb-2.5">
              Snacks &amp; Feast Included
            </h3>
            <p className="text-sm text-[#C8C0B4] leading-relaxed">
              Party mein khane-peene ka poora intezam rahega — delicious morning snacks, refreshments, and lunch feast will be served for all students.
            </p>
          </div>
        </div>
      </section>

      {/* Quick Zero-Login RSVP & Instant VIP Entry Pass */}
      <section id="rsvp" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-10 pt-14">
        {existingPass ? (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="border border-[#C89D4C]/40 bg-[#12100E] rounded-2xl p-8 sm:p-10"
          >
            <div className="flex flex-wrap items-start justify-between gap-6 border-b border-[#241F1A] pb-6">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-[#C89D4C] mb-2">
                  RSVP Confirmed · Official Entry Pass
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
                  <p className="text-base font-semibold text-[#F8F4EC]">
                    {existingPass.status === 'attending'
                      ? 'Confirmed Attending'
                      : existingPass.status === 'maybe'
                      ? 'Tentative (Maybe)'
                      : 'Unable to Attend'}
                  </p>
                </div>

                <p className="text-xs text-[#9E9589] leading-relaxed">
                  Present this QR pass at {event.venue} on {event.eventDate} ({event.eventTime}). No account or Google login is needed.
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
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#241F1A] pb-6 mb-7">
              <div>
                <p className="text-xs uppercase tracking-[0.22em] text-[#C89D4C] mb-2">
                  Quick RSVP · No Login Required
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#F8F4EC]">
                  Confirm Your Attendance
                </h2>
              </div>
              {event.rsvpDeadline && (
                <p className="text-xs text-[#9E9589]">
                  Confirm by {event.rsvpDeadline}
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
                    placeholder="e.g., Sourav Verma"
                    className="w-full px-4 py-3 rounded-xl bg-[#090807] border border-[#2E2821] text-[#F8F4EC] placeholder-[#6E665C] text-sm focus:outline-none focus:border-[#C89D4C]"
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
                  Will You Join Us?
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(
                    [
                      { id: 'attending', label: "Yes, I'll Be There" },
                      { id: 'maybe', label: 'Maybe' },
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

              {(submitError || registrationError) && (
                <p className="text-xs text-[#F2B8B5]" role="alert">
                  {submitError || registrationError}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <p className="text-xs text-[#9E9589]">
                  Instant QR gate pass — no login or signup required.
                </p>
                <button
                  type="submit"
                  disabled={submitting || registeringPass}
                  className="px-7 py-3.5 rounded-xl bg-[#C89D4C] text-[#0C0B0A] text-sm font-semibold hover:bg-[#DBB162] transition-colors disabled:opacity-60 whitespace-nowrap"
                >
                  {submitting || registeringPass ? 'Generating Pass...' : 'Confirm RSVP & Get Pass'}
                </button>
              </div>
            </form>
          </div>
        )}
      </section>
    </div>
  );
};
