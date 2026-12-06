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

const cardGridVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const cardItemVariants = {
  hidden: { opacity: 0, y: 24, scale: 0.96 },
  visible: {
    opacity: 1,
    y: 0,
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
  const springX = useSpring(cardX, { stiffness: 170, damping: 20 });
  const springY = useSpring(cardY, { stiffness: 170, damping: 20 });
  const rotateX = useTransform(springY, [-0.5, 0.5], [7, -7]);
  const rotateY = useTransform(springX, [-0.5, 0.5], [-8, 8]);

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
          particleCount: 85,
          spread: 85,
          origin: { y: 0.7 },
          colors: ['#2563EB', '#22C55E', '#EF4444', '#60A5FA', '#4ADE80', '#F8FAFC'],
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
      {/* Main Front Invitation Card */}
      <section className="relative overflow-hidden border-b border-[#1E293B]">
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
            <div className="w-full h-full bg-gradient-to-br from-[#0B1426] via-[#080B12] to-[#1A0D12]" />
          )}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-[#080B12]/80 via-[#080B12]/65 to-[#080B12]"
          />
        </div>

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 pt-8 sm:pt-12 pb-14">
          <motion.div
            initial={{ opacity: 0, y: 38, rotateX: 16, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
            transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
            style={{ perspective: 1300 }}
            onPointerMove={handleCardPointerMove}
            onPointerLeave={handleCardPointerLeave}
          >
            <motion.div
              style={{ rotateX, rotateY }}
              className="relative overflow-hidden mx-auto max-w-4xl rounded-2xl border-2 border-[#2563EB]/45 bg-gradient-to-br from-[#FFFFFF] via-[#F4F8FF] to-[#EEF6F2] text-[#0F172A] p-4 sm:p-6 shadow-[0_36px_110px_rgba(37,99,235,0.28)]"
            >
              {/* Animated Diagonal Light Sheen */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 w-28 bg-gradient-to-r from-transparent via-white/55 to-transparent animate-sheen-glide"
              />

              {/* Inner Double-Line Tri-Color Frame */}
              <div className="relative rounded-xl border border-[#1D4ED8]/25 p-6 sm:p-10 lg:p-12">
                {/* Top Institutional Line (Zero-Pill Metadata) */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#0F172A]/12 pb-5">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#1D4ED8]">
                    <span>{event.collegeName}</span>
                    <span aria-hidden="true" className="text-[#DC2626]">
                      ·
                    </span>
                    <span className="text-[#15803D]">{event.courseName}</span>
                    <span aria-hidden="true" className="text-[#DC2626]">
                      ·
                    </span>
                    <span className="tabular-nums text-[#B91C1C]">{event.academicYear}</span>
                  </div>
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#15803D]">
                    {event.eventDate} · {event.eventTime}
                  </span>
                </div>

                {/* Personal Guest Salutation */}
                <div className="py-8 sm:py-10 text-center">
                  <motion.p
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.25, duration: 0.5 }}
                    className="text-xs uppercase tracking-[0.26em] text-[#B91C1C] font-bold mb-3"
                  >
                    Cordially Invited · {semester}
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
                    transition={{ delay: 0.5, duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                    aria-hidden="true"
                    className="mx-auto mt-3 h-[2px] w-32 origin-center bg-gradient-to-r from-[#2563EB] via-[#16A34A] to-[#DC2626]"
                  />
                  <h2 className="mt-4 font-serif italic text-2xl sm:text-3xl font-semibold text-[#1D4ED8] text-balance">
                    {event.eventTitle}
                  </h2>
                  <p className="mt-4 max-w-xl mx-auto text-sm sm:text-base text-[#334155] leading-relaxed">
                    {event.eventSubtitle}
                  </p>
                </div>

                {/* Signature & Primary Action */}
                <div className="border-t border-[#0F172A]/12 pt-6 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-[#2563EB]/50 shrink-0 bg-[#0F172A]">
                      {!sealImgFailed ? (
                        <img
                          src="/src/assets/images/crest_nursing_emblem_1796490452821.jpg"
                          alt="Karuna College of Nursing Seal"
                          referrerPolicy="no-referrer"
                          onError={() => setSealImgFailed(true)}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-xs font-serif text-[#60A5FA]">
                          KCN
                        </div>
                      )}
                    </div>
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.16em] text-[#475569] font-semibold">
                        Hosted &amp; Designed By
                      </p>
                      <p className="text-sm font-bold text-[#0F172A]">{event.hostName}</p>
                      {event.hostRole && (
                        <p className="text-xs font-medium text-[#15803D]">{event.hostRole}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.04 }}
                      whileTap={{ scale: 0.96 }}
                      onClick={onReplayGate}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#2563EB]/45 bg-[#EFF6FF] text-xs font-semibold text-[#1D4ED8] hover:bg-[#DBEAFE] transition-colors whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Change Name
                    </motion.button>
                    <motion.a
                      href="#rsvp"
                      whileHover={{ scale: 1.05, y: -1 }}
                      whileTap={{ scale: 0.96 }}
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#DC2626] text-white text-xs font-semibold hover:bg-[#B91C1C] transition-colors whitespace-nowrap shadow-[0_8px_24px_rgba(220,38,38,0.35)]"
                    >
                      {existingPass || registeringPass ? 'View VIP QR Pass' : 'Confirm Attendance'}
                    </motion.a>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>

          {/* 4-Column Event Logistics Strip Below Front Card */}
          <motion.div
            variants={cardGridVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 max-w-5xl mx-auto"
          >
            <motion.div
              variants={cardItemVariants}
              whileHover={{ y: -4, scale: 1.015 }}
              className="border border-[#2563EB]/35 bg-[#0D131F] rounded-xl p-5 transition-colors hover:border-[#3B82F6]"
            >
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#60A5FA] mb-1.5">
                <Calendar className="w-3.5 h-3.5" />
                Date
              </div>
              <p className="text-base font-semibold text-[#F8FAFC] tabular-nums">
                {event.eventDate}
              </p>
              <p className="mt-1 text-xs text-[#93C5FD] tabular-nums">{countdownText}</p>
            </motion.div>

            <motion.div
              variants={cardItemVariants}
              whileHover={{ y: -4, scale: 1.015 }}
              className="border border-[#16A34A]/35 bg-[#0D131F] rounded-xl p-5 transition-colors hover:border-[#22C55E]"
            >
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#4ADE80] mb-1.5">
                <Clock className="w-3.5 h-3.5" />
                Time
              </div>
              <p className="text-base font-semibold text-[#F8FAFC] tabular-nums">
                {event.eventTime}
              </p>
              <p className="mt-1 text-xs text-[#86EFAC]">Morning arrival by 8:30 AM</p>
            </motion.div>

            <motion.div
              variants={cardItemVariants}
              whileHover={{ y: -4, scale: 1.015 }}
              className="border border-[#DC2626]/35 bg-[#0D131F] rounded-xl p-5 transition-colors hover:border-[#EF4444]"
            >
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#F87171] mb-1.5">
                <MapPin className="w-3.5 h-3.5" />
                Venue
              </div>
              <p className="text-base font-semibold text-[#F8FAFC] line-clamp-2">{event.venue}</p>
            </motion.div>

            <motion.div
              variants={cardItemVariants}
              whileHover={{ y: -4, scale: 1.015 }}
              className="border border-[#2563EB]/35 bg-[#0D131F] rounded-xl p-5 transition-colors hover:border-[#3B82F6]"
            >
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#60A5FA] mb-1.5">
                <User className="w-3.5 h-3.5" />
                Hosts
              </div>
              <p className="text-base font-semibold text-[#F8FAFC] truncate">{event.hostName}</p>
              <p className="mt-1 text-xs text-[#4ADE80] truncate">{event.hostRole}</p>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Clean Invitation Essentials: Dress Freedom (Blue), Participation (Red), Food (Green) */}
      <section
        id="dress-code"
        className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 py-14 border-b border-[#1E293B]"
      >
        <motion.div
          variants={cardGridVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6"
        >
          {/* 01. Wear Any Dress (Blue) */}
          <motion.div
            variants={cardItemVariants}
            whileHover={{ y: -6, scale: 1.015 }}
            className="border border-[#2563EB]/35 bg-[#0D131F] rounded-2xl p-6 sm:p-7 transition-colors hover:border-[#3B82F6]"
          >
            <div className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#60A5FA] mb-3">
              <Shirt className="w-4 h-4" />
              01 · Dress Code
            </div>
            <h3 className="font-serif text-2xl font-semibold text-[#F8FAFC] mb-2.5">
              {event.dressCodeTitle}
            </h3>
            <p className="text-sm text-[#CBD5E1] leading-relaxed">
              {event.dressCodeDescription}
            </p>
          </motion.div>

          {/* 02. Participate Guide (Red) */}
          <motion.div
            variants={cardItemVariants}
            whileHover={{ y: -6, scale: 1.015 }}
            className="border border-[#DC2626]/35 bg-[#0D131F] rounded-2xl p-6 sm:p-7 transition-colors hover:border-[#EF4444]"
          >
            <div className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#F87171] mb-3">
              <Award className="w-4 h-4" />
              02 · Participation Guide
            </div>
            <h3 className="font-serif text-2xl font-semibold text-[#F8FAFC] mb-2.5">
              Come &amp; Participate
            </h3>
            <p className="text-sm text-[#CBD5E1] leading-relaxed">
              Every B.Sc. Nursing Sem 1 junior is encouraged to participate! Join the ramp walk, stage performances, talent rounds, fun games, and Mr. &amp; Ms. Fresher celebration.
            </p>
          </motion.div>

          {/* 03. Food & Refreshments (Green) */}
          <motion.div
            variants={cardItemVariants}
            whileHover={{ y: -6, scale: 1.015 }}
            className="border border-[#16A34A]/35 bg-[#0D131F] rounded-2xl p-6 sm:p-7 transition-colors hover:border-[#22C55E]"
          >
            <div className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80] mb-3">
              <Utensils className="w-4 h-4" />
              03 · Food &amp; Refreshments
            </div>
            <h3 className="font-serif text-2xl font-semibold text-[#F8FAFC] mb-2.5">
              Snacks &amp; Feast Included
            </h3>
            <p className="text-sm text-[#CBD5E1] leading-relaxed">
              Party mein khane-peene ka poora intezam rahega — delicious morning snacks, refreshments, and lunch feast will be served for all students.
            </p>
          </motion.div>
        </motion.div>
      </section>

      {/* Quick Zero-Login RSVP & Instant VIP Entry Pass */}
      <section id="rsvp" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-10 pt-14">
        {existingPass ? (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="relative overflow-hidden border border-[#22C55E]/45 bg-[#0D131F] rounded-2xl p-8 sm:p-10 shadow-[0_24px_80px_rgba(22,163,74,0.2)]"
          >
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#2563EB] via-[#22C55E] to-[#EF4444]"
            />

            <div className="flex flex-wrap items-start justify-between gap-6 border-b border-[#1E293B] pb-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4ADE80] mb-2">
                  RSVP Confirmed · Official Entry Pass
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#F8FAFC]">
                  {existingPass.guestName}
                </h2>
                <p className="mt-1.5 text-sm text-[#CBD5E1]">
                  <span className="text-[#F87171] font-medium">{existingPass.semester}</span> ·{' '}
                  {existingPass.course} · Batch {existingPass.batchYear}
                </p>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-xs uppercase tracking-[0.16em] text-[#94A3B8]">Pass Code</p>
                <p className="mt-1 font-mono text-lg font-bold text-[#60A5FA] tabular-nums">
                  {existingPass.passCode}
                </p>
              </div>
            </div>

            <div className="py-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
              <div className="md:col-span-5 flex justify-center">
                <motion.div
                  whileHover={{ scale: 1.04 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                  className="p-4 rounded-xl bg-[#F8FAFC] border-2 border-[#2563EB]/50 shadow-[0_12px_36px_rgba(37,99,235,0.28)]"
                >
                  <QRCodeSVG
                    ref={passQrRef}
                    value={vipQrPayload}
                    size={184}
                    bgColor="#F8FAFC"
                    fgColor="#0F172A"
                    level="M"
                  />
                </motion.div>
              </div>

              <div className="md:col-span-7 space-y-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.14em] text-[#94A3B8]">Status</p>
                  <p
                    className={`text-base font-semibold ${
                      existingPass.status === 'attending'
                        ? 'text-[#4ADE80]'
                        : existingPass.status === 'maybe'
                        ? 'text-[#60A5FA]'
                        : 'text-[#F87171]'
                    }`}
                  >
                    {existingPass.status === 'attending'
                      ? 'Confirmed Attending'
                      : existingPass.status === 'maybe'
                      ? 'Tentative (Maybe)'
                      : 'Unable to Attend'}
                  </p>
                </div>

                <p className="text-xs text-[#CBD5E1] leading-relaxed">
                  Present this QR pass at {event.venue} on {event.eventDate} ({event.eventTime}). No account or Google login is needed.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => downloadVipPassPng(passQrRef.current, event, existingPass)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shadow-[0_8px_22px_rgba(37,99,235,0.35)]"
                  >
                    <Download className="w-4 h-4" />
                    Download VIP Pass
                  </motion.button>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={handleNewRsvp}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#EF4444]/45 text-xs font-semibold text-[#FCA5A5] hover:bg-[#DC2626]/15 hover:text-white transition-colors whitespace-nowrap"
                  >
                    Submit Another Response
                  </motion.button>
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.55 }}
            className="relative overflow-hidden border border-[#2563EB]/35 bg-[#0D131F] rounded-2xl p-8 sm:p-10"
          >
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#2563EB] via-[#22C55E] to-[#EF4444]"
            />

            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#1E293B] pb-6 mb-7">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#4ADE80] mb-2">
                  Quick RSVP · No Login Required
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#F8FAFC]">
                  Confirm Your <span className="text-[#60A5FA]">Attendance</span>
                </h2>
              </div>
              {event.rsvpDeadline && (
                <p className="text-xs text-[#FCA5A5] font-medium">
                  Confirm by {event.rsvpDeadline}
                </p>
              )}
            </div>

            <form onSubmit={handleRsvpSubmit} className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="rsvp-name"
                    className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#60A5FA] mb-2"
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
                    className="w-full px-4 py-3 rounded-xl bg-[#080B12] border border-[#1E293B] text-[#F8FAFC] placeholder-[#64748B] text-sm focus:outline-none focus:border-[#3B82F6]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="rsvp-semester"
                    className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#4ADE80] mb-2"
                  >
                    Semester
                  </label>
                  <select
                    id="rsvp-semester"
                    value={rsvpSemester}
                    onChange={(e) => setRsvpSemester(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-[#080B12] border border-[#1E293B] text-[#F8FAFC] text-sm focus:outline-none focus:border-[#22C55E]"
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
                <span className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#F87171] mb-2.5">
                  Will You Join Us?
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(
                    [
                      {
                        id: 'attending',
                        label: "Yes, I'll Be There",
                        activeClass:
                          'bg-[#16A34A] text-white border-[#22C55E] font-semibold shadow-[0_8px_22px_rgba(22,163,74,0.38)]',
                        hoverClass: 'hover:border-[#22C55E]/60',
                      },
                      {
                        id: 'maybe',
                        label: 'Maybe',
                        activeClass:
                          'bg-[#2563EB] text-white border-[#3B82F6] font-semibold shadow-[0_8px_22px_rgba(37,99,235,0.38)]',
                        hoverClass: 'hover:border-[#3B82F6]/60',
                      },
                      {
                        id: 'declined',
                        label: "Can't Make It",
                        activeClass:
                          'bg-[#DC2626] text-white border-[#EF4444] font-semibold shadow-[0_8px_22px_rgba(220,38,38,0.38)]',
                        hoverClass: 'hover:border-[#EF4444]/60',
                      },
                    ] as const
                  ).map((opt) => {
                    const active = rsvpStatus === opt.id;
                    return (
                      <motion.button
                        key={opt.id}
                        type="button"
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.96 }}
                        onClick={() => setRsvpStatus(opt.id)}
                        className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl border text-xs font-medium transition-colors ${
                          active
                            ? opt.activeClass
                            : `bg-[#080B12] text-[#CBD5E1] border-[#1E293B] ${opt.hoverClass}`
                        }`}
                      >
                        {active && <Check className="w-3.5 h-3.5" />}
                        {opt.label}
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              {(submitError || registrationError) && (
                <p className="text-xs text-[#F87171] font-medium" role="alert">
                  {submitError || registrationError}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <p className="text-xs text-[#94A3B8]">
                  Instant QR gate pass — no login or signup required.
                </p>
                <motion.button
                  type="submit"
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  disabled={submitting || registeringPass}
                  className="px-7 py-3.5 rounded-xl bg-gradient-to-r from-[#16A34A] to-[#2563EB] text-white text-sm font-semibold hover:brightness-110 transition-all disabled:opacity-60 whitespace-nowrap shadow-[0_10px_28px_rgba(22,163,74,0.35)]"
                >
                  {submitting || registeringPass ? 'Generating Pass...' : 'Confirm RSVP & Get Pass'}
                </motion.button>
              </div>
            </form>
          </motion.div>
        )}
      </section>
    </div>
  );
};
