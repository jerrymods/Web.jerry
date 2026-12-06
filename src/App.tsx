import React, { useEffect, useState } from 'react';
import { getRedirectResult, onAuthStateChanged, signOut, User } from 'firebase/auth';
import { AnimatePresence, motion } from 'motion/react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { IntroGate } from './components/IntroGate';
import { InvitationView } from './components/InvitationView';
import { OrganizerStudio } from './components/OrganizerStudio';
import { RevealSequence } from './components/RevealSequence';
import { auth } from './lib/firebase';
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
    const params = new URLSearchParams(window.location.search);
    if (params.get('host') === '1' || sessionStorage.getItem('kcn_host_pending_auth') === '1') {
      return 'studio';
    }
    return 'gate';
  });
  const [event, setEvent] = useState<InvitationEvent>(DEFAULT_INVITATION);
  const [existsInCloud, setExistsInCloud] = useState(false);
  const [invitationLoaded, setInvitationLoaded] = useState(false);

  const [guestName, setGuestName] = useState('');
  const [semester, setSemester] = useState('Sem 1');
  const [existingPass, setExistingPass] = useState<GuestRsvp | null>(null);
  const [registeringPass, setRegisteringPass] = useState(false);
  const [registrationError, setRegistrationError] = useState('');

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [redirectAuthError, setRedirectAuthError] = useState('');
  const [secretTapCount, setSecretTapCount] = useState(0);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });

    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('kcn_host_pending_auth');
    }

    void getRedirectResult(auth)
      .then(async (cred) => {
        if (cred?.user && cred.user.email?.toLowerCase() !== 'pawanbhaijod111@gmail.com') {
          await signOut(auth);
          setRedirectAuthError('Please select pawanbhaijod111@gmail.com to unlock cloud access.');
        }
      })
      .catch((err) => {
        setRedirectAuthError(
          err instanceof Error ? err.message : 'Google redirect sign-in could not complete.'
        );
      });

    return unsubscribe;
  }, []);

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
      <div className="min-h-screen bg-[#0C0B0A] text-[#F5EFE6] flex flex-col">
        {/* Strict 3-Zone Top Bar Contract */}
        <header className="sticky top-0 z-40 border-b border-[#221D18] bg-[#0C0B0A]/90 backdrop-blur-md">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
            {/* Zone 1: Single-line brand wordmark */}
            <button
              type="button"
              onClick={() => setStage(guestName.trim() ? 'invitation' : 'gate')}
              className="font-serif text-lg sm:text-xl font-semibold tracking-tight text-[#F8F4EC] hover:text-[#E2BE74] transition-colors whitespace-nowrap shrink-0 text-left"
            >
              Karuna College of Nursing
            </button>

            {/* Zone 2: Concise single-line navigation links */}
            <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-[#B8B0A4]">
              <button
                type="button"
                onClick={() => {
                  setInitialGateTab('checkin');
                  setStage('gate');
                }}
                className="hover:text-[#F8F4EC] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Check-In Gate
              </button>
              <button
                type="button"
                onClick={() => {
                  setInitialGateTab('scanner');
                  setStage('gate');
                }}
                className="hover:text-[#F8F4EC] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                QR Scanner
              </button>
              <button
                type="button"
                onClick={() => jumpToSection('dress-code')}
                className="hover:text-[#F8F4EC] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Event Guide
              </button>
              <button
                type="button"
                onClick={() => jumpToSection('rsvp')}
                className="hover:text-[#F8F4EC] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                RSVP Pass
              </button>
            </nav>

            {/* Zone 3: Single Student Primary Action (Host access hidden from student UI) */}
            <div className="shrink-0">
              {stage === 'studio' ? (
                <button
                  type="button"
                  onClick={() => setStage(guestName.trim() ? 'invitation' : 'gate')}
                  className="px-4 py-2 rounded-lg bg-[#C89D4C] text-[#0C0B0A] text-xs font-semibold hover:bg-[#DBB162] transition-colors whitespace-nowrap shrink-0"
                >
                  Back to Invite
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => jumpToSection('rsvp')}
                  className="px-4 py-2 rounded-lg bg-[#C89D4C] text-[#0C0B0A] text-xs font-semibold hover:bg-[#DBB162] transition-colors whitespace-nowrap shrink-0"
                >
                  RSVP Pass
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Main View */}
        <main className="flex-1">
          <AnimatePresence mode="wait">
            {stage === 'gate' && (
              <motion.div
                key={`gate-${initialGateTab}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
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
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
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
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
              >
                <OrganizerStudio
                  user={user}
                  authReady={authReady}
                  initialAuthError={redirectAuthError}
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
        <footer className="border-t border-[#221D18] py-6 px-4 sm:px-6 lg:px-10">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-[#8E8579]">
            <span>
              {event.collegeName} · {event.courseName} ({event.academicYear}) · {event.eventDate}
            </span>
            <span
              onClick={handleSecretFooterTap}
              className="text-[#C89D4C] select-none"
            >
              Designed by Pawan Kumar · Semester 3rd
            </span>
          </div>
        </footer>
      </div>
    </ErrorBoundary>
  );
}
