import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { IntroGate } from './components/IntroGate';
import { InvitationView } from './components/InvitationView';
import { OrganizerStudio } from './components/OrganizerStudio';
import { RevealSequence } from './components/RevealSequence';
import {
  fetchInvitation,
  loadLocalPass,
  sanitizeId,
  submitGuestRsvp,
} from './lib/invitationService';
import { DEFAULT_INVITATION, DEFAULT_INVITE_ID, GuestRsvp, InvitationEvent } from './types/event';

type AppStage = 'gate' | 'revealing' | 'invitation' | 'studio';

export default function App() {
  const [inviteId, setInviteId] = useState<string>(() => {
    if (typeof window === 'undefined') return DEFAULT_INVITE_ID;
    const param = new URLSearchParams(window.location.search).get('invite');
    return param ? sanitizeId(param) : DEFAULT_INVITE_ID;
  });

  const [initialGateTab, setInitialGateTab] = useState<'checkin' | 'scanner'>(() => {
    if (typeof window === 'undefined') return 'checkin';
    return new URLSearchParams(window.location.search).get('scan') === '1'
      ? 'scanner'
      : 'checkin';
  });

  const [stage, setStage] = useState<AppStage>(() => {
    if (typeof window === 'undefined') return 'gate';
    return new URLSearchParams(window.location.search).get('host') === '1'
      ? 'studio'
      : 'gate';
  });

  const [event, setEvent] = useState<InvitationEvent>(DEFAULT_INVITATION);
  const [existsInCloud, setExistsInCloud] = useState(false);
  const [invitationLoaded, setInvitationLoaded] = useState(false);

  const [guestName, setGuestName] = useState('');
  const [semester, setSemester] = useState('Sem 1');
  const [existingPass, setExistingPass] = useState<GuestRsvp | null>(null);
  const [registeringPass, setRegisteringPass] = useState(false);
  const [registrationError, setRegistrationError] = useState('');
  const [secretTapCount, setSecretTapCount] = useState(0);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [stage]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'h') {
        e.preventDefault();
        setStage('studio');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSecretFooterTap = () => {
    const next = secretTapCount + 1;
    if (next >= 3) {
      setSecretTapCount(0);
      setStage('studio');
      return;
    }
    setSecretTapCount(next);
    window.setTimeout(() => {
      setSecretTapCount(0);
    }, 1500);
  };

  useEffect(() => {
    let active = true;
    setInvitationLoaded(false);
    void fetchInvitation(inviteId)
      .then((res) => {
        if (!active) return;
        setEvent(res.event);
        setExistsInCloud(res.existsInCloud);
        setSemester(res.event.defaultSemester || 'Sem 1');
        setInvitationLoaded(true);
      })
      .catch(() => {
        if (!active) return;
        setInvitationLoaded(true);
      });

    return () => {
      active = false;
    };
  }, [inviteId]);

  const handleProceedFromGate = (enteredName: string, selectedSem: string) => {
    setGuestName(enteredName);
    setSemester(selectedSem);
    setRegistrationError('');

    const cached = loadLocalPass(inviteId);
    const sameStudent =
      cached &&
      cached.guestName.trim().toLowerCase() === enteredName.trim().toLowerCase() &&
      cached.semester === selectedSem;

    if (sameStudent) {
      setExistingPass(cached);
      setRegisteringPass(false);
    } else {
      setExistingPass(null);
      setRegisteringPass(true);
      void submitGuestRsvp(inviteId, {
        guestName: enteredName,
        semester: selectedSem,
        course: event.courseName,
        batchYear: event.academicYear,
        status: 'attending',
        outfitVibe: 'Any Dress of Choice',
        songRequest: '',
        noteToSeniors: '',
      })
        .then((saved) => {
          setExistingPass(saved);
        })
        .catch((err) => {
          setRegistrationError(
            err instanceof Error
              ? err.message
              : 'Could not save registration automatically. Please confirm RSVP below.'
          );
        })
        .finally(() => {
          setRegisteringPass(false);
        });
    }

    setStage('revealing');
  };

  const handleRevealComplete = () => {
    setStage('invitation');
  };

  const handleScannedInviteId = (decodedId: string) => {
    const cleaned = sanitizeId(decodedId);
    if (cleaned !== inviteId) {
      setInviteId(cleaned);
    }
    setInitialGateTab('checkin');
  };

  const handleEventUpdated = (updated: InvitationEvent, newInviteId?: string) => {
    setEvent(updated);
    setExistsInCloud(true);
    if (newInviteId) {
      setInviteId(newInviteId);
      if (typeof window !== 'undefined') {
        const nextUrl = `${window.location.pathname}?invite=${encodeURIComponent(newInviteId)}`;
        window.history.replaceState({}, '', nextUrl);
      }
    }
  };

  const jumpToSection = (sectionId: string) => {
    if (stage === 'invitation') {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (guestName.trim()) {
      setStage('invitation');
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 150);
    } else {
      setStage('gate');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      window.setTimeout(() => {
        document.getElementById('guest-name-input')?.focus();
      }, 150);
    }
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[#090A0F] text-white flex flex-col">
        {/* Strict 3-Zone Top Bar Contract */}
        <header className="sticky top-0 z-40 border-b border-white/10 bg-[#090A0F]/90 backdrop-blur-md">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
            {/* Zone 1: Single-line brand wordmark */}
            <button
              type="button"
              onClick={() => setStage(guestName.trim() ? 'invitation' : 'gate')}
              className="font-serif text-lg sm:text-xl font-semibold tracking-tight text-white hover:opacity-80 transition-opacity whitespace-nowrap shrink-0 text-left"
            >
              Karuna College of Nursing
            </button>

            {/* Zone 2: Concise single-line navigation links */}
            <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-white/80">
              <button
                type="button"
                onClick={() => {
                  setInitialGateTab('checkin');
                  setStage('gate');
                }}
                className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Check-In
              </button>
              <button
                type="button"
                onClick={() => {
                  setInitialGateTab('scanner');
                  setStage('gate');
                }}
                className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                QR Scanner
              </button>
              <button
                type="button"
                onClick={() => jumpToSection('event-details')}
                className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Guests &amp; Food
              </button>
            </nav>

            {/* Zone 3: Single Student Primary 3D Action (Host access hidden from student UI) */}
            <div className="shrink-0">
              {stage === 'studio' ? (
                <button
                  type="button"
                  onClick={() => setStage(guestName.trim() ? 'invitation' : 'gate')}
                  className="btn-3d-blue px-4 py-2 rounded-lg text-xs font-semibold text-white whitespace-nowrap shrink-0"
                >
                  Back to Invite
                </button>
              ) : stage === 'invitation' ? (
                <button
                  type="button"
                  onClick={() => jumpToSection('event-details')}
                  className="btn-3d-green px-4 py-2 rounded-lg text-xs font-semibold text-white whitespace-nowrap shrink-0"
                >
                  Guests &amp; Food
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => jumpToSection('event-details')}
                  className="btn-3d-green px-4 py-2 rounded-lg text-xs font-semibold text-white whitespace-nowrap shrink-0"
                >
                  Enter Name
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Main View */}
        <main className="flex-1" style={{ perspective: 1400 }}>
          <AnimatePresence mode="wait">
            {stage === 'gate' && (
              <motion.div
                key={`gate-${initialGateTab}`}
                initial={{ opacity: 0, y: 18, rotateX: 8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
                exit={{ opacity: 0, y: -14, rotateX: -6, scale: 0.97 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              >
                <IntroGate
                  event={event}
                  inviteId={inviteId}
                  initialName={guestName}
                  initialSemester={semester}
                  initialTab={initialGateTab}
                  onProceed={handleProceedFromGate}
                  onScannedInviteId={handleScannedInviteId}
                  onOpenStudio={() => setStage('studio')}
                />
              </motion.div>
            )}

            {stage === 'invitation' && (
              <motion.div
                key="invitation"
                initial={{ opacity: 0, y: 20, rotateX: 8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              >
                <InvitationView
                  event={event}
                  inviteId={inviteId}
                  guestName={guestName || 'Guest'}
                  semester={semester}
                  existingPass={existingPass}
                  registeringPass={registeringPass}
                  registrationError={registrationError}
                  onPassCreated={(pass) => {
                    setExistingPass(pass);
                    if (pass) setRegistrationError('');
                  }}
                  onReplayGate={() => {
                    setInitialGateTab('checkin');
                    setStage('gate');
                  }}
                />
              </motion.div>
            )}

            {stage === 'studio' && (
              <motion.div
                key="studio"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
              >
                <OrganizerStudio
                  inviteId={inviteId}
                  event={event}
                  existsInCloud={existsInCloud}
                  invitationLoaded={invitationLoaded}
                  onEventUpdated={handleEventUpdated}
                  onPreviewGate={() => {
                    setInitialGateTab('checkin');
                    setStage('gate');
                  }}
                />
              </motion.div>
            )}
          </AnimatePresence>

          {stage === 'revealing' && (
            <RevealSequence
              guestName={guestName}
              semester={semester}
              event={event}
              onComplete={handleRevealComplete}
            />
          )}
        </main>

        {/* Quiet Editorial Footer */}
        <footer className="border-t border-white/10 py-6 px-4 sm:px-6 lg:px-10">
          <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-white/65">
            <span>
              {event.collegeName} · {event.courseName} ({event.academicYear}) · {event.eventDate} · {event.eventTime}
            </span>
            <span
              onClick={handleSecretFooterTap}
              className="text-white/90 hover:text-white transition-colors select-none cursor-pointer"
            >
              Design by <strong className="font-semibold text-white">XIT JERRY</strong> (Pawan Kumar · B.Sc. Nursing 3rd Sem · Code Developer: C, C++, Python, Java) · Idea by <strong className="font-semibold text-white">Ravindra Singh Shekhawat</strong>
            </span>
          </div>
        </footer>
      </div>
    </ErrorBoundary>
  );
}
