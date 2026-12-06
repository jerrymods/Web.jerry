import React, { useEffect, useMemo, useRef, useState } from 'react';
import { signInWithPopup, signInWithRedirect, signOut, User } from 'firebase/auth';
import {
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Lock,
  LogOut,
  Palette,
  Plus,
  QrCode,
  ScanLine,
  Search,
  SlidersHorizontal,
  Trash2,
  Users,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { auth, googleProvider } from '../lib/firebase';
import {
  deleteRsvpRecord,
  fetchRsvpsOnce,
  saveInvitation,
  updateRsvpRecord,
} from '../lib/invitationService';
import { downloadSvgQrPoster } from '../lib/posterExport';
import {
  GuestRsvp,
  InvitationEvent,
  RsvpStatus,
  SEMESTER_OPTIONS,
} from '../types/event';
import { QrScannerPanel } from './QrScannerPanel';

const HOST_CREDENTIAL_HASH =
  '073d5fad47bc4141f028c5a1e9464fec555729a8bf65864fa40341099b5a2bdf';

async function sha256Hex(input: string): Promise<string> {
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const encoded = new TextEncoder().encode(input);
    const buffer = await window.crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(buffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return '';
}

interface OrganizerStudioProps {
  user: User | null;
  authReady: boolean;
  initialAuthError?: string;
  inviteId: string;
  event: InvitationEvent;
  existsInCloud: boolean;
  invitationLoaded: boolean;
  onEventUpdated: (updated: InvitationEvent, newInviteId?: string) => void;
  onPreviewGate: () => void;
}

type StudioTab = 'customize' | 'qr' | 'rsvps';
type FilterStatus = 'all' | RsvpStatus | 'checked_in';

export const OrganizerStudio: React.FC<OrganizerStudioProps> = ({
  user,
  authReady,
  initialAuthError = '',
  inviteId,
  event,
  existsInCloud,
  invitationLoaded,
  onEventUpdated,
  onPreviewGate,
}) => {
  const posterQrRef = useRef<SVGSVGElement | null>(null);
  const [hostUnlocked, setHostUnlocked] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return sessionStorage.getItem('kcn_host_unlocked') === '1';
  });
  const [adminUser, setAdminUser] = useState('');
  const [adminPass, setAdminPass] = useState('');
  const [unlockError, setUnlockError] = useState('');

  const [activeTab, setActiveTab] = useState<StudioTab>('rsvps');
  const [authError, setAuthError] = useState(initialAuthError);
  const [signingIn, setSigningIn] = useState(false);

  // Customization Form Draft
  const [draft, setDraft] = useState<InvitationEvent>(event);
  const [newColor, setNewColor] = useState('#C89D4C');
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [saveError, setSaveError] = useState('');

  // QR Share State
  const [copiedLink, setCopiedLink] = useState(false);

  // RSVP Tracker State
  const [rsvps, setRsvps] = useState<GuestRsvp[]>([]);
  const [rsvpsLoading, setRsvpsLoading] = useState(false);
  const [rsvpLoadError, setRsvpLoadError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');
  const [showGateScanner, setShowGateScanner] = useState(false);
  const [manualPassLookup, setManualPassLookup] = useState('');
  const [gateFeedback, setGateFeedback] = useState('');

  useEffect(() => {
    setDraft(event);
  }, [event]);

  useEffect(() => {
    if (initialAuthError) {
      setAuthError(initialAuthError);
    }
  }, [initialAuthError]);

  const isInIframe =
    typeof window !== 'undefined' && window.self !== window.top;

  const fullTabHostUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}?invite=${encodeURIComponent(inviteId)}&host=1`
      : '?host=1';

  const isAdmin = Boolean(
    user?.emailVerified && user.email?.toLowerCase() === 'pawanbhaijod111@gmail.com'
  );
  const canManageCurrent = Boolean(
    hostUnlocked &&
      user &&
      user.emailVerified &&
      (isAdmin || (existsInCloud && event.ownerId === user.uid))
  );

  // Fetch registered students once hostUnlocked + authReady + verified owner/admin
  useEffect(() => {
    if (!hostUnlocked || !authReady || !user || !canManageCurrent) {
      setRsvps([]);
      setRsvpsLoading(false);
      return;
    }

    let active = true;
    setRsvpsLoading(true);
    setRsvpLoadError('');
    void fetchRsvpsOnce(inviteId)
      .then((rows) => {
        if (!active) return;
        setRsvps(rows);
      })
      .catch((err) => {
        if (!active) return;
        setRsvpLoadError(err instanceof Error ? err.message : 'Failed to load registrations.');
      })
      .finally(() => {
        if (!active) return;
        setRsvpsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [hostUnlocked, authReady, user, canManageCurrent, inviteId]);

  // Auto-initialize cloud invitation document once admin connects and cloud check has finished
  useEffect(() => {
    if (!hostUnlocked || !authReady || !invitationLoaded || !user || !canManageCurrent || existsInCloud) {
      return;
    }
    void saveInvitation(inviteId, draft, user.uid, false)
      .then((saved) => {
        onEventUpdated(saved);
      })
      .catch(() => {
        // Ignore auto-init failure; user can save manually
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hostUnlocked, authReady, invitationLoaded, user, canManageCurrent, existsInCloud, inviteId]);

  const handleHostUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setUnlockError('');
    const digest = await sha256Hex(`${adminUser.trim()}:${adminPass}`);
    if (digest === HOST_CREDENTIAL_HASH) {
      sessionStorage.setItem('kcn_host_unlocked', '1');
      setHostUnlocked(true);
      setAdminPass('');
      return;
    }
    setUnlockError('Invalid host username or password.');
  };

  const handleLockHostPanel = async () => {
    sessionStorage.removeItem('kcn_host_unlocked');
    setHostUnlocked(false);
    if (user) {
      await signOut(auth);
    }
    onPreviewGate();
  };

  const formatFirebaseAuthError = (err: unknown): string => {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: string }).code)
        : '';
    const hostname = typeof window !== 'undefined' ? window.location.hostname : '';

    if (code === 'auth/unauthorized-domain') {
      return `Domain "${hostname}" is not authorized in Firebase. Open Firebase Console (peerless-depot-f0h4j) → Authentication → Settings → Authorized domains and add "${hostname}".`;
    }
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/popup-closed-by-user' ||
      code === 'auth/cancelled-popup-request' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      return isInIframe
        ? 'Popup sign-in was blocked or bounced back inside the preview frame. Use "Open in New Tab" below to sign in cleanly.'
        : 'Popup sign-in was blocked or closed by the browser. Use "Direct Redirect Login" below for mobile/browser sign-in.';
    }
    if (code === 'auth/operation-not-allowed') {
      return 'Google Sign-In is disabled in Firebase Console. Enable Google provider under Authentication → Sign-in method.';
    }
    if (code === 'auth/network-request-failed') {
      return 'Network error during Google Sign-In. Please check your internet connection and try again.';
    }
    return err instanceof Error ? err.message : 'Google Sign-In was cancelled or failed.';
  };

  const handleSignIn = async () => {
    setAuthError('');
    setSigningIn(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (cred.user.email?.toLowerCase() !== 'pawanbhaijod111@gmail.com') {
        await signOut(auth);
        setAuthError(
          `Signed in as ${cred.user.email || 'another account'}, but cloud access requires pawanbhaijod111@gmail.com.`
        );
      }
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err));
    } finally {
      setSigningIn(false);
    }
  };

  const handleRedirectSignIn = async () => {
    setAuthError('');
    setSigningIn(true);
    try {
      sessionStorage.setItem('kcn_host_pending_auth', '1');
      await signInWithRedirect(auth, googleProvider);
    } catch (err) {
      sessionStorage.removeItem('kcn_host_pending_auth');
      setAuthError(formatFirebaseAuthError(err));
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const handleSaveInvitation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !canManageCurrent) return;
    setSaving(true);
    setSaveMessage('');
    setSaveError('');
    try {
      const saved = await saveInvitation(inviteId, draft, user.uid, existsInCloud);
      onEventUpdated(saved);
      setSaveMessage('Invitation details published to live QR link.');
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save invitation.');
    } finally {
      setSaving(false);
    }
  };

  const addDressCodeColor = () => {
    if (draft.dressCodeColors.length >= 5) return;
    if (!draft.dressCodeColors.includes(newColor)) {
      setDraft({ ...draft, dressCodeColors: [...draft.dressCodeColors, newColor] });
    }
  };

  const removeDressCodeColor = (hex: string) => {
    if (draft.dressCodeColors.length <= 1) return;
    setDraft({
      ...draft,
      dressCodeColors: draft.dressCodeColors.filter((c) => c !== hex),
    });
  };

  const updateHighlight = (index: number, value: string) => {
    const next = [...draft.highlights];
    next[index] = value;
    setDraft({ ...draft, highlights: next });
  };

  const addHighlight = () => {
    if (draft.highlights.length >= 6) return;
    setDraft({
      ...draft,
      highlights: [...draft.highlights, `0${draft.highlights.length + 1}. Special Campus Moment`],
    });
  };

  const removeHighlight = (index: number) => {
    if (draft.highlights.length <= 1) return;
    setDraft({
      ...draft,
      highlights: draft.highlights.filter((_, idx) => idx !== index),
    });
  };

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?invite=${encodeURIComponent(inviteId)}`
      : `https://karuna-nursing.app/?invite=${inviteId}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  // RSVP Stats & Filtering
  const stats = useMemo(() => {
    const attending = rsvps.filter((r) => r.status === 'attending').length;
    const maybe = rsvps.filter((r) => r.status === 'maybe').length;
    const checkedIn = rsvps.filter((r) => r.checkedIn).length;
    return { total: rsvps.length, attending, maybe, checkedIn };
  }, [rsvps]);

  const filteredRsvps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rsvps.filter((r) => {
      if (statusFilter === 'checked_in' && !r.checkedIn) return false;
      if (
        statusFilter !== 'all' &&
        statusFilter !== 'checked_in' &&
        r.status !== statusFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        r.guestName.toLowerCase().includes(q) ||
        r.semester.toLowerCase().includes(q) ||
        r.outfitVibe.toLowerCase().includes(q) ||
        r.songRequest.toLowerCase().includes(q) ||
        r.passCode.toLowerCase().includes(q)
      );
    });
  }, [rsvps, searchQuery, statusFilter]);

  const handleRefreshRsvps = async () => {
    if (!canManageCurrent) return;
    setRsvpsLoading(true);
    setRsvpLoadError('');
    try {
      const rows = await fetchRsvpsOnce(inviteId);
      setRsvps(rows);
    } catch (err) {
      setRsvpLoadError(err instanceof Error ? err.message : 'Failed to load registrations.');
    } finally {
      setRsvpsLoading(false);
    }
  };

  const handleToggleCheckIn = async (row: GuestRsvp) => {
    setRsvpLoadError('');
    try {
      const updated = await updateRsvpRecord(inviteId, row.id, { checkedIn: !row.checkedIn });
      setRsvps((prev) => prev.map((item) => (item.id === row.id ? updated : item)));
    } catch (err) {
      setRsvpLoadError(err instanceof Error ? err.message : 'Failed to update check-in status.');
    }
  };

  const handleDeleteRsvp = async (row: GuestRsvp) => {
    setRsvpLoadError('');
    try {
      await deleteRsvpRecord(inviteId, row.id);
      setRsvps((prev) => prev.filter((item) => item.id !== row.id));
    } catch (err) {
      setRsvpLoadError(err instanceof Error ? err.message : 'Failed to delete registration.');
    }
  };

  const verifyAndCheckInPass = async (rawPayload: string) => {
    setGateFeedback('');
    let targetCode = rawPayload.trim();
    try {
      const parsed = JSON.parse(rawPayload) as { passCode?: string };
      if (parsed.passCode) {
        targetCode = parsed.passCode;
      }
    } catch {
      // Treat as raw pass code string
    }

    const match = rsvps.find(
      (r) => r.passCode.toLowerCase() === targetCode.toLowerCase()
    );
    if (!match) {
      setGateFeedback(`No RSVP found matching pass code "${targetCode}".`);
      return;
    }

    try {
      if (!match.checkedIn) {
        const updated = await updateRsvpRecord(inviteId, match.id, { checkedIn: true });
        setRsvps((prev) => prev.map((item) => (item.id === match.id ? updated : item)));
      }
      setGateFeedback(
        `Checked in: ${match.guestName} (${match.semester}) · Pass ${match.passCode}`
      );
      setManualPassLookup('');
    } catch (err) {
      setGateFeedback(err instanceof Error ? err.message : 'Could not verify pass.');
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'Guest Name',
      'Semester',
      'Course',
      'Batch',
      'RSVP Status',
      'Dress Code Outfit',
      'Song Request',
      'Note To Seniors',
      'Pass Code',
      'Checked In',
    ];
    const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
    const rows = rsvps.map((r) => [
      escape(r.guestName),
      escape(r.semester),
      escape(r.course),
      escape(r.batchYear),
      escape(r.status),
      escape(r.outfitVibe),
      escape(r.songRequest),
      escape(r.noteToSeniors),
      escape(r.passCode),
      r.checkedIn ? 'Yes' : 'No',
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${inviteId}-rsvps.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!hostUnlocked) {
    return (
      <section className="max-w-md mx-auto px-4 sm:px-6 py-16">
        <div className="border border-[#C89D4C]/30 bg-[#12100E] rounded-2xl p-8">
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#C89D4C] mb-3">
            <Lock className="w-3.5 h-3.5" />
            Private Host Login
          </div>
          <h1 className="font-serif text-3xl font-semibold text-[#F8F4EC] mb-2">
            Host Verification
          </h1>
          <p className="text-xs text-[#9E9589] leading-relaxed mb-6">
            Restricted to Pawan Kumar. Enter your host username and password to manage the invitation and RSVPs.
          </p>

          <form onSubmit={handleHostUnlock} className="space-y-4">
            <div>
              <label
                htmlFor="host-username"
                className="block text-xs uppercase tracking-[0.14em] text-[#C89D4C] mb-1.5"
              >
                Username
              </label>
              <input
                id="host-username"
                type="text"
                autoFocus
                required
                value={adminUser}
                onChange={(e) => setAdminUser(e.target.value)}
                placeholder="Enter username"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#090807] border border-[#2E2821] text-sm text-[#F8F4EC] placeholder-[#6E665C] focus:outline-none focus:border-[#C89D4C]"
              />
            </div>

            <div>
              <label
                htmlFor="host-password"
                className="block text-xs uppercase tracking-[0.14em] text-[#C89D4C] mb-1.5"
              >
                Password
              </label>
              <input
                id="host-password"
                type="password"
                required
                value={adminPass}
                onChange={(e) => setAdminPass(e.target.value)}
                placeholder="Enter password"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#090807] border border-[#2E2821] text-sm text-[#F8F4EC] placeholder-[#6E665C] focus:outline-none focus:border-[#C89D4C]"
              />
            </div>

            {unlockError && (
              <p className="text-xs text-[#F2B8B5]" role="alert">
                {unlockError}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="submit"
                className="flex-1 px-5 py-3 rounded-xl bg-[#C89D4C] text-[#0C0B0A] text-xs font-semibold hover:bg-[#DBB162] transition-colors whitespace-nowrap"
              >
                Unlock Host Panel
              </button>
              <button
                type="button"
                onClick={onPreviewGate}
                className="px-4 py-3 rounded-xl border border-[#2E2821] text-xs text-[#D8D0C5] hover:border-[#C89D4C]/50 transition-colors whitespace-nowrap"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </section>
    );
  }

  if (!authReady) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-20 text-center text-sm text-[#B8B0A4]">
        Loading host session...
      </div>
    );
  }

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-10 pb-24">
      {/* Studio Workspace Header */}
      <div className="flex flex-wrap items-center justify-between gap-6 border-b border-[#241F1A] pb-6 mb-8">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#C89D4C] mb-1.5">
            Host Control Panel · {inviteId}
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#F8F4EC]">
            {event.collegeName}
          </h1>
          <p className="mt-1 text-xs text-[#9E9589]">
            {user
              ? `Cloud connected: ${user.displayName || user.email}`
              : 'Host unlocked · Connect your Google account below for live cloud RSVPs'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onPreviewGate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#2E2821] text-xs font-medium text-[#D8D0C5] hover:border-[#C89D4C]/60 transition-colors whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Preview Invite
          </button>
          {user && (
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#2E2821] text-xs font-medium text-[#B8B0A4] hover:text-[#F8F4EC] transition-colors whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              Disconnect Cloud
            </button>
          )}
          <button
            type="button"
            onClick={() => void handleLockHostPanel()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#7A1E2E] bg-[#7A1E2E]/20 text-xs font-medium text-[#F5EFE6] hover:bg-[#7A1E2E]/35 transition-colors whitespace-nowrap"
          >
            <Lock className="w-3.5 h-3.5" />
            Lock &amp; Exit
          </button>
        </div>
      </div>

      {/* Cloud Sync Prompt when host has unlocked locally but hasn't connected Google account */}
      {!canManageCurrent && (
        <div className="mb-8 border border-[#C89D4C]/40 bg-[#18140F] rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-xl">
              <p className="text-sm font-semibold text-[#F8F4EC]">
                {user
                  ? `Signed in as ${user.email} — only pawanbhaijod111@gmail.com can manage cloud RSVPs.`
                  : 'Connect your host Google account for live RSVP tracking & cloud publishing.'}
              </p>
              <p className="mt-1 text-xs text-[#B8B0A4]">
                Sign in with <span className="text-[#E2BE74]">pawanbhaijod111@gmail.com</span> to unlock student registrations and edit event details.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleSignIn}
                disabled={signingIn}
                className="px-5 py-2.5 rounded-lg bg-[#C89D4C] text-[#0C0B0A] text-xs font-semibold hover:bg-[#DBB162] transition-colors disabled:opacity-60 whitespace-nowrap"
              >
                {signingIn ? 'Connecting...' : 'Connect Host Google Account'}
              </button>
              {!isInIframe && (
                <button
                  type="button"
                  onClick={() => void handleRedirectSignIn()}
                  disabled={signingIn}
                  className="px-4 py-2.5 rounded-lg border border-[#C89D4C]/40 text-xs font-medium text-[#E2BE74] hover:border-[#C89D4C] transition-colors disabled:opacity-60 whitespace-nowrap"
                >
                  Direct Redirect Login
                </button>
              )}
              {isInIframe && (
                <a
                  href={fullTabHostUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#C89D4C]/40 text-xs font-medium text-[#E2BE74] hover:border-[#C89D4C] transition-colors whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Open in New Tab
                </a>
              )}
            </div>
          </div>

          {authError && (
            <div
              role="alert"
              className="rounded-lg border border-[#7A1E2E] bg-[#241013] px-4 py-3 text-xs text-[#F2B8B5] leading-relaxed"
            >
              {authError}
            </div>
          )}
        </div>
      )}

      {/* Segmented Studio Navigation Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#141210] border border-[#2A241E] rounded-xl mb-8">
        <button
          type="button"
          onClick={() => setActiveTab('customize')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
            activeTab === 'customize'
              ? 'bg-[#C89D4C] text-[#0C0B0A] font-semibold'
              : 'text-[#B8B0A4] hover:text-[#F8F4EC]'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          Customize Details &amp; Dress Code
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('qr')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
            activeTab === 'qr'
              ? 'bg-[#C89D4C] text-[#0C0B0A] font-semibold'
              : 'text-[#B8B0A4] hover:text-[#F8F4EC]'
          }`}
        >
          <QrCode className="w-3.5 h-3.5" />
          QR Code &amp; Reel Poster
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('rsvps')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
            activeTab === 'rsvps'
              ? 'bg-[#C89D4C] text-[#0C0B0A] font-semibold'
              : 'text-[#B8B0A4] hover:text-[#F8F4EC]'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          RSVP Tracker ({rsvps.length})
        </button>
      </div>

      {/* TAB 1: CUSTOMIZER */}
      {activeTab === 'customize' && (
        <form onSubmit={handleSaveInvitation} className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Host & College Info */}
            <div className="border border-[#26211B] bg-[#12100E] rounded-2xl p-6 sm:p-8 space-y-5">
              <h2 className="font-serif text-2xl font-semibold text-[#F8F4EC] border-b border-[#241F1A] pb-3">
                Host, College &amp; Course Details
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-[0.12em] text-[#C89D4C] mb-1.5">
                    Your Name (Host Name)
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={draft.hostName}
                    onChange={(e) => setDraft({ ...draft, hostName: e.target.value })}
                    placeholder="e.g., Pawan & Senior Batch"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#090807] border border-[#2E2821] text-sm text-[#F8F4EC] focus:outline-none focus:border-[#C89D4C]"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-[0.12em] text-[#C89D4C] mb-1.5">
                    Host Title / Role
                  </label>
                  <input
                    type="text"
                    maxLength={100}
                    value={draft.hostRole}
                    onChange={(e) => setDraft({ ...draft, hostRole: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#090807] border border-[#2E2821] text-sm text-[#F8F4EC] focus:outline-none focus:border-[#C89D4C]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs uppercase tracking-[0.12em] text-[#C89D4C] mb-1.5">
                  College Name
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={draft.collegeName}
                  onChange={(e) => setDraft({ ...draft, collegeName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#090807] border border-[#2E2821] text-sm text-[#F8F4EC] focus:outline-none focus:border-[#C89D4C]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-[0.12em] text-[#C89D4C] mb-1.5">
                    Course
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={draft.courseName}
                    onChange={(e) => setDraft({ ...draft, courseName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#090807] border border-[#2E2821] text-sm text-[#F8F4EC] focus:outline-none focus:border-[#C89D4C]"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-[0.12em] text-[#C89D4C] mb-1.5">
                    Batch Year
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={30}
                    value={draft.academicYear}
                    onChange={(e) => setDraft({ ...draft, academicYear: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#090807] border border-[#2E2821] text-sm text-[#F8F4EC] focus:outline-none focus:border-[#C89D4C]"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-[0.12em] text-[#C89D4C] mb-1.5">
                    Auto-Selected Sem
                  </label>
                  <select
                    value={draft.defaultSemester}
                    onChange={(e) => setDraft({ ...draft, defaultSemester: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#090807] border border-[#2E2821] text-sm text-[#F8F4EC] focus:outline-none focus:border-[#C89D4C]"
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
                <label className="block text-xs uppercase tracking-[0.12em] text-[#C89D4C] mb-1.5">
                  Event Headline
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={draft.eventTitle}
                  onChange={(e) => setDraft({ ...draft, eventTitle: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#090807] border border-[#2E2821] text-sm text-[#F8F4EC] focus:outline-none focus:border-[#C89D4C]"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-[0.12em] text-[#C89D4C] mb-1.5">
                  Subtitle / Tagline
                </label>
                <input
                  type="text"
                  maxLength={180}
                  value={draft.eventSubtitle}
                  onChange={(e) => setDraft({ ...draft, eventSubtitle: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#090807] border border-[#2E2821] text-sm text-[#F8F4EC] focus:outline-none focus:border-[#C89D4C]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-[0.12em] text-[#C89D4C] mb-1.5">
                    Party Date
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={60}
                    value={draft.eventDate}
                    onChange={(e) => setDraft({ ...draft, eventDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#090807] border border-[#2E2821] text-sm text-[#F8F4EC] focus:outline-none focus:border-[#C89D4C]"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-[0.12em] text-[#C89D4C] mb-1.5">
                    Start Time
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={60}
                    value={draft.eventTime}
                    onChange={(e) => setDraft({ ...draft, eventTime: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#090807] border border-[#2E2821] text-sm text-[#F8F4EC] focus:outline-none focus:border-[#C89D4C]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-[0.12em] text-[#C89D4C] mb-1.5">
                    Venue
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={140}
                    value={draft.venue}
                    onChange={(e) => setDraft({ ...draft, venue: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#090807] border border-[#2E2821] text-sm text-[#F8F4EC] focus:outline-none focus:border-[#C89D4C]"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-[0.12em] text-[#C89D4C] mb-1.5">
                    RSVP Deadline
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    value={draft.rsvpDeadline}
                    onChange={(e) => setDraft({ ...draft, rsvpDeadline: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#090807] border border-[#2E2821] text-sm text-[#F8F4EC] focus:outline-none focus:border-[#C89D4C]"
                  />
                </div>
              </div>
            </div>

            {/* Dress Code, Welcome Note & Highlights */}
            <div className="border border-[#26211B] bg-[#12100E] rounded-2xl p-6 sm:p-8 space-y-5">
              <h2 className="font-serif text-2xl font-semibold text-[#F8F4EC] border-b border-[#241F1A] pb-3">
                Dress Code Party &amp; Program
              </h2>

              <div>
                <label className="block text-xs uppercase tracking-[0.12em] text-[#C89D4C] mb-1.5">
                  Personal Welcome Message
                </label>
                <textarea
                  rows={3}
                  maxLength={600}
                  value={draft.welcomeMessage}
                  onChange={(e) => setDraft({ ...draft, welcomeMessage: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#090807] border border-[#2E2821] text-sm text-[#F8F4EC] focus:outline-none focus:border-[#C89D4C]"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-[0.12em] text-[#C89D4C] mb-1.5">
                  Dress Code Theme Title
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={draft.dressCodeTitle}
                  onChange={(e) => setDraft({ ...draft, dressCodeTitle: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#090807] border border-[#2E2821] text-sm text-[#F8F4EC] focus:outline-none focus:border-[#C89D4C]"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-[0.12em] text-[#C89D4C] mb-1.5">
                  Dress Code Styling Guidance
                </label>
                <textarea
                  rows={3}
                  maxLength={400}
                  value={draft.dressCodeDescription}
                  onChange={(e) =>
                    setDraft({ ...draft, dressCodeDescription: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#090807] border border-[#2E2821] text-sm text-[#F8F4EC] focus:outline-none focus:border-[#C89D4C]"
                />
              </div>

              {/* Color Swatches Editor */}
              <div>
                <span className="flex items-center gap-2 text-xs uppercase tracking-[0.12em] text-[#C89D4C] mb-2">
                  <Palette className="w-3.5 h-3.5" />
                  Dress Code Color Palette (up to 5)
                </span>
                <div className="flex flex-wrap items-center gap-2.5 mb-3">
                  {draft.dressCodeColors.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => removeDressCodeColor(hex)}
                      title="Click to remove swatch"
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#2E2821] bg-[#090807] text-xs font-mono text-[#E8E1D6] hover:border-[#7A1E2E]"
                    >
                      <span
                        className="w-3.5 h-3.5 rounded"
                        style={{ backgroundColor: hex }}
                      />
                      {hex}
                    </button>
                  ))}
                </div>
                {draft.dressCodeColors.length < 5 && (
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={newColor}
                      onChange={(e) => setNewColor(e.target.value)}
                      className="w-9 h-9 rounded border border-[#2E2821] bg-[#090807] cursor-pointer"
                    />
                    <button
                      type="button"
                      onClick={addDressCodeColor}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#2E2821] text-xs text-[#D8D0C5] hover:border-[#C89D4C]"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Color Swatch
                    </button>
                  </div>
                )}
              </div>

              {/* Highlights Editor */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs uppercase tracking-[0.12em] text-[#C89D4C]">
                    Evening Program Highlights
                  </span>
                  {draft.highlights.length < 6 && (
                    <button
                      type="button"
                      onClick={addHighlight}
                      className="text-xs text-[#E2BE74] hover:underline"
                    >
                      + Add Item
                    </button>
                  )}
                </div>
                <div className="space-y-2">
                  {draft.highlights.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        maxLength={140}
                        value={item}
                        onChange={(e) => updateHighlight(idx, e.target.value)}
                        className="flex-1 px-3 py-2 rounded-lg bg-[#090807] border border-[#2E2821] text-xs text-[#F8F4EC] focus:outline-none focus:border-[#C89D4C]"
                      />
                      {draft.highlights.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeHighlight(idx)}
                          aria-label="Remove highlight"
                          className="p-2 text-[#9E9589] hover:text-[#F2B8B5]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#241F1A] pt-6">
            <div>
              {saveMessage && (
                <p className="text-xs text-[#E2BE74] font-medium" role="status">
                  {saveMessage}
                </p>
              )}
              {saveError && (
                <p className="text-xs text-[#F2B8B5]" role="alert">
                  {saveError}
                </p>
              )}
            </div>
            <button
              type="submit"
              disabled={saving || !canManageCurrent}
              className="px-7 py-3.5 rounded-xl bg-[#C89D4C] text-[#0C0B0A] text-sm font-semibold hover:bg-[#DBB162] transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              {saving
                ? 'Saving Changes...'
                : existsInCloud
                ? 'Save & Publish Changes'
                : 'Publish Invitation to Cloud'}
            </button>
          </div>
        </form>
      )}

      {/* TAB 2: QR POSTER & REEL SHARE */}
      {activeTab === 'qr' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 border border-[#C89D4C]/35 bg-[#090807] rounded-2xl p-8 text-center">
            <p className="text-xs uppercase tracking-[0.2em] text-[#C89D4C] mb-2">
              {event.collegeName}
            </p>
            <h2 className="font-serif text-2xl font-semibold text-[#F8F4EC] mb-1">
              {event.eventTitle}
            </h2>
            <p className="text-xs text-[#9E9589] mb-6">
              {event.courseName} · Batch {event.academicYear} · {event.eventDate}
            </p>

            <div className="inline-block p-5 rounded-2xl bg-[#F8F4EC] border border-[#C89D4C]/50">
              <QRCodeSVG
                ref={posterQrRef}
                value={shareUrl}
                size={210}
                bgColor="#F8F4EC"
                fgColor="#111010"
                level="M"
              />
            </div>

            <p className="mt-5 text-sm font-serif italic text-[#E2BE74]">
              Scan to Enter Your Name &amp; Unlock Your Invitation
            </p>
            <p className="mt-1 text-xs text-[#9E9589]">Hosted by {event.hostName}</p>
          </div>

          <div className="lg:col-span-7 border border-[#26211B] bg-[#12100E] rounded-2xl p-8 space-y-6">
            <div>
              <h3 className="font-serif text-2xl font-semibold text-[#F8F4EC] mb-2">
                Shareable Reel &amp; Poster QR Kit
              </h3>
              <p className="text-sm text-[#B8B0A4] leading-relaxed">
                Print this QR poster for notice boards or embed it in your Instagram reel. When juniors scan it, they land directly on the Name + Sem 1 auto-selected gate, watch the reveal animation, and RSVP.
              </p>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-[0.14em] text-[#C89D4C] mb-2">
                Direct Invitation URL
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={shareUrl}
                  className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#090807] border border-[#2E2821] text-xs font-mono text-[#D8D0C5]"
                />
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#C89D4C]/40 bg-[#1B1815] text-xs font-medium text-[#F8F4EC] hover:border-[#C89D4C] whitespace-nowrap"
                >
                  <Copy className="w-3.5 h-3.5 text-[#C89D4C]" />
                  {copiedLink ? 'Copied' : 'Copy Link'}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() =>
                  downloadSvgQrPoster(
                    posterQrRef.current,
                    event,
                    `${inviteId}-qr-poster.png`
                  )
                }
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#C89D4C] text-[#0C0B0A] text-xs font-semibold hover:bg-[#DBB162] transition-colors whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                Download QR Poster (PNG)
              </button>

              <button
                type="button"
                onClick={onPreviewGate}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[#2E2821] text-xs font-medium text-[#D8D0C5] hover:border-[#C89D4C]/60 whitespace-nowrap"
              >
                Test Scan-to-Invite Flow
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: RSVP TRACKER & GATE CHECK-IN */}
      {activeTab === 'rsvps' && (
        <div className="space-y-8">
          {/* 4-Column Tabular KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="border border-[#26211B] bg-[#12100E] rounded-xl p-5">
              <p className="text-xs uppercase tracking-[0.14em] text-[#9E9589]">Total RSVPs</p>
              <p className="mt-2 font-mono text-3xl font-semibold text-[#F8F4EC] tabular-nums">
                {stats.total}
              </p>
            </div>
            <div className="border border-[#26211B] bg-[#12100E] rounded-xl p-5">
              <p className="text-xs uppercase tracking-[0.14em] text-[#9E9589]">Attending</p>
              <p className="mt-2 font-mono text-3xl font-semibold text-[#E2BE74] tabular-nums">
                {stats.attending}
              </p>
            </div>
            <div className="border border-[#26211B] bg-[#12100E] rounded-xl p-5">
              <p className="text-xs uppercase tracking-[0.14em] text-[#9E9589]">Maybe</p>
              <p className="mt-2 font-mono text-3xl font-semibold text-[#D8D0C5] tabular-nums">
                {stats.maybe}
              </p>
            </div>
            <div className="border border-[#26211B] bg-[#12100E] rounded-xl p-5">
              <p className="text-xs uppercase tracking-[0.14em] text-[#9E9589]">
                Checked In at Gate
              </p>
              <p className="mt-2 font-mono text-3xl font-semibold text-[#86EFAC] tabular-nums">
                {stats.checkedIn}
              </p>
            </div>
          </div>

          {/* Gate Check-In Controls */}
          <div className="border border-[#26211B] bg-[#12100E] rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="font-serif text-xl font-semibold text-[#F8F4EC]">
                  Party Gate Pass Verification
                </h3>
                <p className="text-xs text-[#9E9589]">
                  Scan a junior&apos;s VIP QR pass at the entrance or enter their pass code manually.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGateScanner((prev) => !prev)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#C89D4C] text-[#0C0B0A] text-xs font-semibold hover:bg-[#DBB162] whitespace-nowrap"
              >
                <ScanLine className="w-4 h-4" />
                {showGateScanner ? 'Hide Gate Scanner' : 'Open Gate QR Scanner'}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <input
                type="text"
                value={manualPassLookup}
                onChange={(e) => setManualPassLookup(e.target.value)}
                placeholder="Enter pass code (e.g., KCN26-AS-9F2A)"
                className="flex-1 min-w-[220px] px-3.5 py-2.5 rounded-lg bg-[#090807] border border-[#2E2821] text-xs font-mono text-[#F8F4EC] placeholder-[#6E665C] focus:outline-none focus:border-[#C89D4C]"
              />
              <button
                type="button"
                onClick={() => void verifyAndCheckInPass(manualPassLookup)}
                disabled={!manualPassLookup.trim()}
                className="px-4 py-2.5 rounded-lg border border-[#C89D4C]/40 text-xs font-medium text-[#E2BE74] hover:border-[#C89D4C] disabled:opacity-40 whitespace-nowrap"
              >
                Verify &amp; Check In
              </button>
            </div>

            {gateFeedback && (
              <p className="text-xs text-[#E2BE74] font-medium" role="status">
                {gateFeedback}
              </p>
            )}

            {showGateScanner && (
              <div className="pt-2">
                <QrScannerPanel
                  mode="checkin"
                  sampleValue={rsvps[0]?.passCode || 'KCN26-DEMO'}
                  onScanSuccess={(code) => void verifyAndCheckInPass(code)}
                />
              </div>
            )}
          </div>

          {/* Search, Filter & CSV Export Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-[#8E8579] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name, outfit, song, or code..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#12100E] border border-[#2A241E] text-xs text-[#F8F4EC] placeholder-[#6E665C] focus:outline-none focus:border-[#C89D4C]"
                />
              </div>

              <div className="inline-flex items-center gap-1 p-1 bg-[#12100E] border border-[#2A241E] rounded-lg">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'attending', label: 'Attending' },
                    { id: 'maybe', label: 'Maybe' },
                    { id: 'declined', label: 'Declined' },
                    { id: 'checked_in', label: 'Checked In' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setStatusFilter(f.id)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                      statusFilter === f.id
                        ? 'bg-[#C89D4C] text-[#0C0B0A]'
                        : 'text-[#B8B0A4] hover:text-[#F8F4EC]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleRefreshRsvps()}
                disabled={!canManageCurrent || rsvpsLoading}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#2E2821] bg-[#12100E] text-xs font-medium text-[#D8D0C5] hover:border-[#C89D4C]/60 disabled:opacity-40 whitespace-nowrap"
              >
                Refresh
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                disabled={rsvps.length === 0}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#2E2821] bg-[#12100E] text-xs font-medium text-[#D8D0C5] hover:border-[#C89D4C]/60 disabled:opacity-40 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-[#C89D4C]" />
                Export CSV
              </button>
            </div>
          </div>

          {rsvpLoadError && (
            <p className="text-xs text-[#F2B8B5]" role="alert">
              {rsvpLoadError}
            </p>
          )}

          {/* Tabular Registered Students & RSVP List */}
          <div className="border border-[#26211B] bg-[#12100E] rounded-2xl overflow-hidden">
            {!canManageCurrent ? (
              <div className="p-10 text-center">
                <p className="font-serif text-2xl text-[#F8F4EC] mb-2">
                  Connect Google Account to View Registered Students
                </p>
                <p className="text-xs text-[#9E9589] max-w-md mx-auto mb-5">
                  Sign in with <span className="text-[#E2BE74]">pawanbhaijod111@gmail.com</span> so the database can securely load every student&apos;s name, semester, and pass code.
                </p>
                <button
                  type="button"
                  onClick={handleSignIn}
                  disabled={signingIn}
                  className="px-6 py-2.5 rounded-lg bg-[#C89D4C] text-[#0C0B0A] text-xs font-semibold hover:bg-[#DBB162] disabled:opacity-50"
                >
                  {signingIn ? 'Connecting...' : 'Connect Host Google Account'}
                </button>
              </div>
            ) : rsvpsLoading ? (
              <div className="p-8 space-y-3">
                <div className="h-10 rounded bg-[#1B1815]" />
                <div className="h-10 rounded bg-[#1B1815]" />
                <div className="h-10 rounded bg-[#1B1815]" />
              </div>
            ) : filteredRsvps.length === 0 ? (
              <div className="p-12 text-center">
                <p className="font-serif text-2xl text-[#F8F4EC] mb-2">
                  No Student Registrations Yet
                </p>
                <p className="text-xs text-[#9E9589] max-w-md mx-auto mb-5">
                  As soon as any junior enters their name &amp; semester and clicks Next on your invitation link, their name and semester will appear here live.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('qr')}
                  className="px-5 py-2.5 rounded-lg bg-[#C89D4C] text-[#0C0B0A] text-xs font-semibold"
                >
                  Open QR Poster
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#241F1A] text-[11px] uppercase tracking-[0.14em] text-[#9E9589]">
                      <th className="py-3.5 px-5 font-medium">Student Name</th>
                      <th className="py-3.5 px-4 font-medium">Semester</th>
                      <th className="py-3.5 px-4 font-medium">Status</th>
                      <th className="py-3.5 px-4 font-medium">Registered At</th>
                      <th className="py-3.5 px-4 font-medium">Pass Code</th>
                      <th className="py-3.5 px-5 font-medium text-right">Gate Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#201C17] text-xs">
                    {filteredRsvps.map((row) => (
                      <tr key={row.id} className="hover:bg-[#181512] transition-colors">
                        <td className="py-3.5 px-5">
                          <p className="font-medium text-[#F8F4EC]">{row.guestName}</p>
                          <p className="text-[11px] text-[#9E9589] mt-0.5">
                            {row.course} · {row.batchYear}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-[#E2BE74] font-medium whitespace-nowrap">
                          {row.semester}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={
                              row.status === 'attending'
                                ? 'text-[#E2BE74] font-medium'
                                : row.status === 'maybe'
                                ? 'text-[#D8D0C5]'
                                : 'text-[#F2B8B5]'
                            }
                          >
                            {row.status === 'attending'
                              ? 'Attending'
                              : row.status === 'maybe'
                              ? 'Maybe'
                              : 'Declined'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-[#B8B0A4] tabular-nums whitespace-nowrap">
                          {row.createdAtMillis
                            ? new Date(row.createdAtMillis).toLocaleString([], {
                                day: '2-digit',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : 'Just now'}
                        </td>
                        <td className="py-3.5 px-4 font-mono tabular-nums text-[#C8C0B4] whitespace-nowrap">
                          {row.passCode}
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void handleToggleCheckIn(row)}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-[11px] font-medium transition-colors ${
                                row.checkedIn
                                  ? 'border-[#86EFAC]/40 bg-[#86EFAC]/10 text-[#86EFAC]'
                                  : 'border-[#2E2821] bg-[#090807] text-[#D8D0C5] hover:border-[#C89D4C]'
                              }`}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {row.checkedIn ? 'Checked In' : 'Check In'}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteRsvp(row)}
                              aria-label={`Delete RSVP for ${row.guestName}`}
                              className="p-1.5 rounded-md text-[#8E8579] hover:text-[#F2B8B5] transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
