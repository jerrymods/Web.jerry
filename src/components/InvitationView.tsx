import React, { useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import { Check, Clock, Download, RotateCcw, Users, Utensils } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { GuestRsvp, InvitationEvent } from '../types/event';
import { downloadInvitationCardPng } from '../lib/posterExport';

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
  registrationError,
  onReplayGate,
}) => {
  const hiddenQrRef = useRef<SVGSVGElement | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [sealImgFailed, setSealImgFailed] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  // 3D Interactive Card Tilt
  const cardX = useMotionValue(0);
  const cardY = useMotionValue(0);
  const springX = useSpring(cardX, { stiffness: 160, damping: 18 });
  const springY = useSpring(cardY, { stiffness: 160, damping: 18 });
  const rotateX = useTransform(springY, [-0.5, 0.5], [8, -8]);
  const rotateY = useTransform(springX, [-0.5, 0.5], [-9, 9]);

  const handleCardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    cardX.set((e.clientX - rect.left) / rect.width - 0.5);
    cardY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleCardPointerLeave = () => {
    cardX.set(0);
    cardY.set(0);
  };

  const vipQrPayload = existingPass
    ? JSON.stringify({
        inviteId,
        passCode: existingPass.passCode,
        guestName: existingPass.guestName,
        semester: existingPass.semester,
      })
    : '';

  const handleDownloadCard = () => {
    downloadInvitationCardPng(
      event,
      guestName,
      semester,
      existingPass ? hiddenQrRef.current : null,
      existingPass?.passCode
    );
    setDownloaded(true);
    window.setTimeout(() => setDownloaded(false), 2200);
  };

  return (
    <div className="pb-14">
      {/* Offscreen QR used solely to embed the student's real entry pass onto the downloaded invitation PNG */}
      {existingPass && (
        <div aria-hidden="true" className="fixed -left-[9999px] top-0 pointer-events-none">
          <QRCodeSVG
            ref={hiddenQrRef}
            value={vipQrPayload}
            size={180}
            bgColor="#FFFFFF"
            fgColor="#090A0F"
            level="M"
          />
        </div>
      )}

      {/* Main Invitation Card Stage */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          {!heroImgFailed ? (
            <img
              src="/src/assets/images/hero_gala_backdrop_1796490453026.jpg"
              alt="Karuna College of Nursing Celebration Hall"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="w-full h-full object-cover opacity-20"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#161923] via-[#090A0F] to-[#12151E]" />
          )}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-[#090A0F]/80 via-[#090A0F]/70 to-[#090A0F]"
          />
        </div>

        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 pt-8 sm:pt-12 pb-8">
          <motion.div
            initial={{ opacity: 0, y: 40, rotateX: 20, scale: 0.93 }}
            animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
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
                {/* Top Institutional Bar */}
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
                    transition={{ delay: 0.2, duration: 0.45 }}
                    className="text-xs uppercase tracking-[0.26em] text-[#475569] font-bold mb-3"
                  >
                    Farewell Party Invitation · {semester}
                  </motion.p>
                  <motion.h1
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.3, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                    className="font-serif text-4xl sm:text-5xl lg:text-6xl font-semibold text-[#0F172A] leading-[1.08] text-balance"
                  >
                    Dear {guestName},
                  </motion.h1>
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ delay: 0.45, duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                    aria-hidden="true"
                    className="mx-auto mt-3 h-[2px] w-28 origin-center bg-[#0F172A]/35"
                  />
                  <h2 className="mt-4 font-serif italic text-2xl sm:text-3xl font-semibold text-[#1E293B] text-balance">
                    {event.eventTitle}
                  </h2>
                  <p className="mt-3 max-w-xl mx-auto text-sm text-[#334155] leading-relaxed">
                    {event.eventSubtitle}
                  </p>

                  {/* Chief / Special Guests Right ON the Card */}
                  <div className="mt-6 pt-5 border-t border-[#0F172A]/10 max-w-2xl mx-auto">
                    <p className="text-[11px] uppercase tracking-[0.2em] text-[#475569] font-bold mb-2">
                      Chief / Special Guests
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

                  {existingPass && (
                    <p className="mt-4 font-mono text-[11px] font-semibold tracking-wider text-[#475569]">
                      Entry Pass: {existingPass.passCode}
                    </p>
                  )}
                </div>

                {/* Signature & 3D Download + Change Name Buttons ON the Card */}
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
                    <button
                      type="button"
                      onClick={handleDownloadCard}
                      className="btn-3d-green inline-flex items-center gap-2 px-6 py-2.5 rounded-lg text-xs font-semibold text-white whitespace-nowrap"
                    >
                      {downloaded ? (
                        <>
                          <Check className="w-4 h-4" />
                          Downloaded
                        </>
                      ) : (
                        <>
                          <Download className="w-4 h-4" />
                          Download Invitation
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>

          {registrationError && (
            <p className="mt-4 text-center text-xs text-white/75" role="status">
              {registrationError}
            </p>
          )}
        </div>
      </section>

      {/* Only 3 Clean, Short Cards Below the Invitation Card */}
      <section
        id="event-details"
        className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-10 pt-2"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* 1. Chief / Special Guests */}
          <div className="card-3d-dark rounded-2xl p-5">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/65 mb-2.5">
              <Users className="w-4 h-4 text-white" />
              Chief Guests
            </div>
            <ul className="space-y-1 text-sm font-semibold text-white">
              {event.specialGuests.map((guest) => (
                <li key={guest}>{guest}</li>
              ))}
            </ul>
          </div>

          {/* 2. Food & Refreshments */}
          <div className="card-3d-dark rounded-2xl p-5">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/65 mb-2.5">
              <Utensils className="w-4 h-4 text-white" />
              Food &amp; Dress
            </div>
            <p className="text-sm font-semibold text-white mb-1">
              Snacks, Refreshments &amp; Lunch
            </p>
            <p className="text-xs text-white/70 leading-relaxed">
              Full food &amp; drinks included. {event.dressCodeTitle}.
            </p>
          </div>

          {/* 3. Date, Time & Venue */}
          <div className="card-3d-dark rounded-2xl p-5">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/65 mb-2.5">
              <Clock className="w-4 h-4 text-white" />
              Time &amp; Venue
            </div>
            <p className="text-sm font-semibold text-white tabular-nums">
              {event.eventDate} · {event.eventTime}
            </p>
            <p className="mt-1 text-xs text-white/70 leading-relaxed">
              {event.venue} (Arrival 10:30 AM)
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
