import React, { useMemo, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import confetti from 'canvas-confetti';
import {
  Award,
  Calendar,
  Check,
  Clock,
  Code2,
  Download,
  Lightbulb,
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

const cardGridVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.09,
    },
  },
};

const cardItemVariants = {
  hidden: { opacity: 0, y: 26, rotateX: 12, scale: 0.95 },
  visible: {
    opacity: 1,
    y: 0,
    rotateX: 0,
    scale: 1,
    transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] as const },
  },
};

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
  const springX = useSpring(cardX, { stiffness: 160, damping: 18 });
  const springY = useSpring(cardY, { stiffness: 160, damping: 18 });
  const rotateX = useTransform(springY, [-0.5, 0.5], [9, -9]);
  const rotateY = useTransform(springX, [-0.5, 0.5], [-10, 10]);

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

  // Dynamic Countdown to Dec 24
  const countdownText = useMemo(() => {
    const parsed = Date.parse(event.eventDate);
    const target = Number.isNaN(parsed) ? new Date('2026-12-24T11:00:00').getTime() : parsed;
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
          particleCount: 85,
          spread: 85,
          origin: { y: 0.7 },
          colors: ['#2563EB', '#22C55E', '#EF4444', '#FFFFFF'],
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
      {/* Main Front 3D Invitation Card */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="absolute inset-0">
          {!heroImgFailed ? (
            <img
              src="/src/assets/images/hero_gala_backdrop_1796490453026.jpg"
              alt="Karuna College of Nursing Celebration Hall"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="w-full h-full object-cover opacity-25"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#161923] via-[#090A0F] to-[#12151E]" />
          )}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-[#090A0F]/80 via-[#090A0F]/65 to-[#090A0F]"
          />
        </div>

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 pt-8 sm:pt-12 pb-14">
          <motion.div
            initial={{ opacity: 0, y: 42, rotateX: 22, rotateY: -8, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, rotateX: 0, rotateY: 0, scale: 1 }}
            transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
            style={{ perspective: 1400 }}
            onPointerMove={handleCardPointerMove}
            onPointerLeave={handleCardPointerLeave}
          >
            <motion.div
              style={{ rotateX, rotateY }}
              className="preserve-3d relative overflow-hidden mx-auto max-w-4xl rounded-2xl border border-white/70 bg-gradient-to-b from-[#FFFFFF] via-[#F9FAFB] to-[#ECEFF4] text-[#0F172A] p-4 sm:p-6 shadow-[0_36px_95px_rgba(0,0,0,0.85),0_10px_0_#CBD5E1]"
            >
              {/* Animated Diagonal Light Sheen */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 w-28 bg-gradient-to-r from-transparent via-white/65 to-transparent animate-sheen-glide"
              />

              {/* Inner Double-Line Frame */}
              <div className="relative rounded-xl border border-[#0F172A]/15 p-6 sm:p-10 lg:p-12">
                {/* Top Institutional Line */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#0F172A]/15 pb-5">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#1E293B]">
                    <span>{event.collegeName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{event.courseName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{event.academicYear}</span>
                  </div>
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#334155]">
                    {event.eventDate} · {event.eventTime}
                  </span>
                </div>

                {/* Personal Guest Salutation & Special Guests ON the Card */}
                <div className="py-7 sm:py-9 text-center">
                  <motion.p
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.25, duration: 0.5 }}
                    className="text-xs uppercase tracking-[0.26em] text-[#475569] font-bold mb-3"
                  >
                    Farewell Party Invitation · {semester}
                  </motion.p>
                  <motion.h1
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.35, duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                    className="font-serif text-4xl sm:text-5xl lg:text-6xl font-semibold text-[#0F172A] leading-[1.08] text-balance"
                  >
                    Dear {guestName},
                  </motion.h1>
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ delay: 0.5, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                    aria-hidden="true"
                    className="mx-auto mt-3 h-[2px] w-28 origin-center bg-[#0F172A]/35"
                  />
                  <h2 className="mt-4 font-serif italic text-2xl sm:text-3xl font-semibold text-[#1E293B] text-balance">
                    {event.eventTitle}
                  </h2>
                  <p className="mt-3 max-w-xl mx-auto text-sm text-[#334155] leading-relaxed">
                    {event.eventSubtitle}
                  </p>

                  {/* Special Guests Listed Right ON the Card */}
                  <div className="mt-6 pt-5 border-t border-[#0F172A]/10 max-w-2xl mx-auto">
                    <p className="text-[11px] uppercase tracking-[0.2em] text-[#475569] font-bold mb-2">
                      Special Guests
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm font-semibold text-[#0F172A]">
                      {event.specialGuests.map((guest, idx) => (
                        <React.Fragment key={guest}>
                          {idx > 0 && (
                            <span aria-hidden="true" className="text-[#94A3B8]">
                              ·
                            </span>
                          )}
                          <span>{guest}</span>
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Signature & 3D Action Buttons */}
                <div className="border-t border-[#0F172A]/15 pt-6 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-full overflow-hidden border border-[#0F172A]/25 shrink-0 bg-[#0F172A] shadow-md">
                      {!sealImgFailed ? (
                        <img
                          src="/src/assets/images/crest_nursing_emblem_1796490452821.jpg"
                          alt="Karuna College of Nursing Seal"
                          referrerPolicy="no-referrer"
                          onError={() => setSealImgFailed(true)}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-xs font-serif text-white">
                          KCN
                        </div>
                      )}
                    </div>
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.16em] text-[#475569] font-semibold">
                        Organised By
                      </p>
                      <p className="text-sm font-bold text-[#0F172A]">{event.organisedBy}</p>
                      <p className="text-xs font-medium text-[#475569]">
                        {event.collegeName}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={onReplayGate}
                      className="btn-3d-blue inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold text-white whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Change Name
                    </button>
                    <a
                      href="#rsvp"
                      className="btn-3d-red inline-flex items-center gap-2 px-6 py-2.5 rounded-lg text-xs font-semibold text-white whitespace-nowrap"
                    >
                      {existingPass || registeringPass ? 'View VIP QR Pass' : 'Confirm Attendance'}
                    </a>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>

          {/* 4-Column Quick-Scan Logistics Strip Below Front Card (Short & Crisp) */}
          <motion.div
            variants={cardGridVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            style={{ perspective: 1200 }}
            className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-3.5 max-w-5xl mx-auto"
          >
            <motion.div
              variants={cardItemVariants}
              whileHover={{ y: -6, rotateX: 4, scale: 1.02 }}
              className="card-3d-dark rounded-xl p-4 sm:p-5"
            >
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/65 mb-1">
                <Calendar className="w-3.5 h-3.5 text-white" />
                Date
              </div>
              <p className="text-sm sm:text-base font-semibold text-white tabular-nums">
                {event.eventDate}
              </p>
              <p className="mt-0.5 text-xs text-white/60 tabular-nums">{countdownText}</p>
            </motion.div>

            <motion.div
              variants={cardItemVariants}
              whileHover={{ y: -6, rotateX: 4, scale: 1.02 }}
              className="card-3d-dark rounded-xl p-4 sm:p-5"
            >
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/65 mb-1">
                <Clock className="w-3.5 h-3.5 text-white" />
                Time
              </div>
              <p className="text-sm sm:text-base font-semibold text-white tabular-nums">
                {event.eventTime}
              </p>
              <p className="mt-0.5 text-xs text-white/60">Arrival 10:30 AM</p>
            </motion.div>

            <motion.div
              variants={cardItemVariants}
              whileHover={{ y: -6, rotateX: 4, scale: 1.02 }}
              className="card-3d-dark rounded-xl p-4 sm:p-5"
            >
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/65 mb-1">
                <MapPin className="w-3.5 h-3.5 text-white" />
                Venue
              </div>
              <p className="text-sm sm:text-base font-semibold text-white line-clamp-2">
                {event.venue}
              </p>
            </motion.div>

            <motion.div
              variants={cardItemVariants}
              whileHover={{ y: -6, rotateX: 4, scale: 1.02 }}
              className="card-3d-dark rounded-xl p-4 sm:p-5"
            >
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/65 mb-1">
                <User className="w-3.5 h-3.5 text-white" />
                Organised By
              </div>
              <p className="text-sm sm:text-base font-semibold text-white">
                {event.organisedBy}
              </p>
            </motion.div>
          </motion.div>

          {/* Special Guests Quick Card Below the Invitation Card */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5 }}
            className="mt-4 max-w-5xl mx-auto card-3d-dark rounded-xl p-5"
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/65 mb-3">
              Special Guests
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {event.specialGuests.map((guest, idx) => (
                <div
                  key={guest}
                  className="rounded-lg border border-white/10 bg-white/[0.03] px-4 py-2.5"
                >
                  <p className="text-[10px] uppercase tracking-[0.16em] text-white/55">
                    Guest 0{idx + 1}
                  </p>
                  <p className="text-sm font-semibold text-white mt-0.5">{guest}</p>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Short & Quick-Scan Event Info Below Card */}
      <section
        id="dress-code"
        className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 py-10 border-b border-white/10"
      >
        <motion.div
          variants={cardGridVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          style={{ perspective: 1200 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-4"
        >
          {/* 01. Dress Code (Short) */}
          <motion.div
            variants={cardItemVariants}
            whileHover={{ y: -6, rotateX: 4, scale: 1.02 }}
            className="card-3d-dark rounded-2xl p-5"
          >
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-white/65 mb-2">
              <Shirt className="w-4 h-4 text-white" />
              01 · Dress Code
            </div>
            <h3 className="font-serif text-xl font-semibold text-white mb-1">
              {event.dressCodeTitle}
            </h3>
            <p className="text-xs text-white/75 leading-relaxed">
              {event.dressCodeDescription}
            </p>
          </motion.div>

          {/* 02. Farewell Program (Short) */}
          <motion.div
            variants={cardItemVariants}
            whileHover={{ y: -6, rotateX: 4, scale: 1.02 }}
            className="card-3d-dark rounded-2xl p-5"
          >
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-white/65 mb-2">
              <Award className="w-4 h-4 text-white" />
              02 · Program
            </div>
            <h3 className="font-serif text-xl font-semibold text-white mb-1">
              Ramp Walk &amp; Farewell Titles
            </h3>
            <p className="text-xs text-white/75 leading-relaxed">
              Music, dance, games &amp; Mr. / Ms. Farewell celebration.
            </p>
          </motion.div>

          {/* 03. Food & Refreshments (Short) */}
          <motion.div
            variants={cardItemVariants}
            whileHover={{ y: -6, rotateX: 4, scale: 1.02 }}
            className="card-3d-dark rounded-2xl p-5"
          >
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-white/65 mb-2">
              <Utensils className="w-4 h-4 text-white" />
              03 · Food
            </div>
            <h3 className="font-serif text-xl font-semibold text-white mb-1">
              Snacks &amp; Lunch Feast
            </h3>
            <p className="text-xs text-white/75 leading-relaxed">
              Morning snacks, refreshments &amp; lunch included for all.
            </p>
          </motion.div>
        </motion.div>
      </section>

      {/* Quick Zero-Login RSVP & Instant VIP Entry Pass (White Text + 3D Buttons) */}
      <section id="rsvp" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-10 pt-14" style={{ perspective: 1300 }}>
        {existingPass ? (
          <motion.div
            initial={{ opacity: 0, y: 24, rotateX: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="card-3d-dark rounded-2xl p-8 sm:p-10"
          >
            <div className="flex flex-wrap items-start justify-between gap-6 border-b border-white/10 pb-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/75 mb-2">
                  RSVP Confirmed · Official Entry Pass
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-white">
                  {existingPass.guestName}
                </h2>
                <p className="mt-1.5 text-sm text-white/75">
                  {existingPass.semester} · {existingPass.course} · Batch {existingPass.batchYear}
                </p>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-xs uppercase tracking-[0.16em] text-white/60">Pass Code</p>
                <p className="mt-1 font-mono text-lg font-bold text-white tabular-nums">
                  {existingPass.passCode}
                </p>
              </div>
            </div>

            <div className="py-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
              <div className="md:col-span-5 flex justify-center">
                <motion.div
                  whileHover={{ scale: 1.05, rotateY: 6 }}
                  transition={{ type: 'spring', stiffness: 250, damping: 18 }}
                  className="p-4 rounded-xl bg-white border border-white/30 shadow-[0_18px_40px_rgba(0,0,0,0.7)]"
                >
                  <QRCodeSVG
                    ref={passQrRef}
                    value={vipQrPayload}
                    size={184}
                    bgColor="#FFFFFF"
                    fgColor="#090A0F"
                    level="M"
                  />
                </motion.div>
              </div>

              <div className="md:col-span-7 space-y-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.14em] text-white/60">Status</p>
                  <p className="text-base font-semibold text-white">
                    {existingPass.status === 'attending'
                      ? 'Confirmed Attending'
                      : existingPass.status === 'maybe'
                      ? 'Tentative (Maybe)'
                      : 'Unable to Attend'}
                  </p>
                </div>

                <p className="text-xs text-white/75 leading-relaxed">
                  Present this QR pass at {event.venue} on {event.eventDate} ({event.eventTime}). No account or Google login is needed.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => downloadVipPassPng(passQrRef.current, event, existingPass)}
                    className="btn-3d-blue inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold text-white whitespace-nowrap"
                  >
                    <Download className="w-4 h-4" />
                    Download VIP Pass
                  </button>
                  <button
                    type="button"
                    onClick={handleNewRsvp}
                    className="btn-3d-red inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold text-white whitespace-nowrap"
                  >
                    Submit Another Response
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 24, rotateX: 8 }}
            whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6 }}
            className="card-3d-dark rounded-2xl p-8 sm:p-10"
          >
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6 mb-7">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-white/75 mb-2">
                  Quick RSVP · No Login Required
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-white">
                  Confirm Your Attendance
                </h2>
              </div>
              {event.rsvpDeadline && (
                <p className="text-xs text-white/70 font-medium">
                  Confirm by {event.rsvpDeadline}
                </p>
              )}
            </div>

            <form onSubmit={handleRsvpSubmit} className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="rsvp-name"
                    className="block text-xs font-semibold uppercase tracking-[0.14em] text-white/85 mb-2"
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
                    className="w-full px-4 py-3 rounded-xl bg-[#090A0F] border border-white/20 text-white placeholder-white/40 text-sm focus:outline-none focus:border-white/60"
                  />
                </div>

                <div>
                  <label
                    htmlFor="rsvp-semester"
                    className="block text-xs font-semibold uppercase tracking-[0.14em] text-white/85 mb-2"
                  >
                    Semester
                  </label>
                  <select
                    id="rsvp-semester"
                    value={rsvpSemester}
                    onChange={(e) => setRsvpSemester(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-[#090A0F] border border-white/20 text-white text-sm focus:outline-none focus:border-white/60"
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
                <span className="block text-xs font-semibold uppercase tracking-[0.14em] text-white/85 mb-2.5">
                  Will You Join Us?
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(
                    [
                      {
                        id: 'attending',
                        label: "Yes, I'll Be There",
                        activeClass: 'btn-3d-green',
                      },
                      {
                        id: 'maybe',
                        label: 'Maybe',
                        activeClass: 'btn-3d-blue',
                      },
                      {
                        id: 'declined',
                        label: "Can't Make It",
                        activeClass: 'btn-3d-red',
                      },
                    ] as const
                  ).map((opt) => {
                    const active = rsvpStatus === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setRsvpStatus(opt.id)}
                        className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-semibold ${
                          active ? opt.activeClass : 'btn-3d-slate'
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
                <p className="text-xs text-white/90 underline underline-offset-4" role="alert">
                  {submitError || registrationError}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <p className="text-xs text-white/65">
                  Instant QR gate pass — no login or signup required.
                </p>
                <button
                  type="submit"
                  disabled={submitting || registeringPass}
                  className="btn-3d-green px-7 py-3.5 rounded-xl text-sm font-semibold text-white disabled:opacity-60 whitespace-nowrap"
                >
                  {submitting || registeringPass ? 'Generating Pass...' : 'Confirm RSVP & Get Pass'}
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </section>

      {/* Design & Concept Credits Showcase */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-10 pt-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          className="card-3d-dark rounded-2xl p-6 sm:p-7 grid grid-cols-1 md:grid-cols-12 gap-6 items-center"
        >
          <div className="md:col-span-8 space-y-2">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/65">
              <Code2 className="w-3.5 h-3.5 text-white" />
              Designed &amp; Coded By
            </div>
            <h3 className="font-serif text-2xl font-semibold text-white">
              XIT JERRY <span className="text-base font-sans font-medium text-white/75">· Pawan Kumar</span>
            </h3>
            <p className="text-xs text-white/80">
              B.Sc. Nursing · 3rd Semester · Code Developer
            </p>
            <p className="font-mono text-xs font-semibold tracking-wider text-white pt-1">
              C &nbsp;·&nbsp; C++ &nbsp;·&nbsp; Python &nbsp;·&nbsp; Java
            </p>
          </div>

          <div className="md:col-span-4 md:border-l md:border-white/10 md:pl-6 pt-4 md:pt-0 border-t border-white/10 md:border-t-0 space-y-1.5">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/65">
              <Lightbulb className="w-3.5 h-3.5 text-white" />
              Idea &amp; Concept
            </div>
            <p className="font-serif text-xl font-semibold text-white">
              Ravindra Singh Shekhawat
            </p>
            <p className="text-xs text-white/65">
              Creative Direction
            </p>
          </div>
        </motion.div>
      </section>
    </div>
  );
};
