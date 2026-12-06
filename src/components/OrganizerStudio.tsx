import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Lock,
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
import {
  deleteRsvpRecord,
  fetchRsvpsOnce,
  HostCredentials,
  isSetupMissingError,
  saveInvitation,
  updateRsvpRecord,
  verifyHostLogin,
} from '../lib/invitationService';
import { downloadSvgQrPoster } from '../lib/posterExport';
import { isSupabaseConfigured } from '../lib/supabase';
import { SUPABASE_SETUP_SQL } from '../lib/supabaseSchemaSql';
import {
  GuestRsvp,
  InvitationEvent,
  RsvpStatus,
  SEMESTER_OPTIONS,
} from '../types/event';
import { QrScannerPanel } from './QrScannerPanel';

interface OrganizerStudioProps {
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
  inviteId,
  event,
  existsInCloud,
  invitationLoaded,
  onEventUpdated,
  onPreviewGate,
}) => {
  const posterQrRef = useRef<SVGSVGElement | null>(null);

  // Host credentials kept strictly in React memory (never persisted to browser storage)
  const [hostCreds, setHostCreds] = useState<HostCredentials | null>(null);
  const [adminUser, setAdminUser] = useState('');
  const [adminPass, setAdminPass] = useState('');
  const [unlocking, setUnlocking] = useState(false);
  const [unlockError, setUnlockError] = useState('');
  const [needsSqlSetup, setNeedsSqlSetup] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  const [activeTab, setActiveTab] = useState<StudioTab>('rsvps');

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

  // Fetch registered students once host credentials are verified in memory
  useEffect(() => {
    if (!hostCreds) {
      setRsvps([]);
      setRsvpsLoading(false);
      return;
    }

    let active = true;
    setRsvpsLoading(true);
    setRsvpLoadError('');
    void fetchRsvpsOnce(inviteId, hostCreds)
      .then((rows) => {
        if (!active) return;
        setRsvps(rows);
      })
      .catch((err) => {
        if (!active) return;
        const msg = err instanceof Error ? err.message : 'Failed to load registrations.';
        setRsvpLoadError(msg);
        if (isSetupMissingError(msg)) {
          setNeedsSqlSetup(true);
        }
      })
      .finally(() => {
        if (!active) return;
        setRsvpsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [hostCreds, inviteId]);

  // Auto-initialize invitation row once host unlocks and initial fetch completes
  useEffect(() => {
    if (!hostCreds || !invitationLoaded || existsInCloud) {
      return;
    }
    void saveInvitation(inviteId, draft, hostCreds)
      .then((saved) => {
        onEventUpdated(saved);
      })
      .catch(() => {
        // User can save manually from Customize tab
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hostCreds, invitationLoaded, existsInCloud, inviteId]);

  const handleHostUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setUnlockError('');
    setNeedsSqlSetup(false);
    setUnlocking(true);
    try {
      const creds: HostCredentials = {
        username: adminUser.trim(),
        password: adminPass,
      };
      const ok = await verifyHostLogin(creds);
      if (ok) {
        setHostCreds(creds);
        setAdminPass('');
      } else {
        setUnlockError('Invalid host username or password.');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not verify host credentials.';
      setUnlockError(msg);
      if (isSetupMissingError(msg)) {
        setNeedsSqlSetup(true);
      }
    } finally {
      setUnlocking(false);
    }
  };

  const handleLockHostPanel = () => {
    setHostCreds(null);
    setAdminPass('');
    setRsvps([]);
    onPreviewGate();
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(SUPABASE_SETUP_SQL);
      setCopiedSql(true);
      window.setTimeout(() => setCopiedSql(false), 2500);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleSaveInvitation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hostCreds) return;
    setSaving(true);
    setSaveMessage('');
    setSaveError('');
    try {
      const saved = await saveInvitation(inviteId, draft, hostCreds);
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
      : `https://webjerry.vercel.app/?invite=${inviteId}`;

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
    if (!hostCreds) return;
    setRsvpsLoading(true);
    setRsvpLoadError('');
    try {
      const rows = await fetchRsvpsOnce(inviteId, hostCreds);
      setRsvps(rows);
    } catch (err) {
      setRsvpLoadError(err instanceof Error ? err.message : 'Failed to load registrations.');
    } finally {
      setRsvpsLoading(false);
    }
  };

  const handleToggleCheckIn = async (row: GuestRsvp) => {
    if (!hostCreds) return;
    setRsvpLoadError('');
    try {
      const updated = await updateRsvpRecord(
        inviteId,
        row.id,
        { checkedIn: !row.checkedIn },
        hostCreds
      );
      setRsvps((prev) => prev.map((item) => (item.id === row.id ? updated : item)));
    } catch (err) {
      setRsvpLoadError(err instanceof Error ? err.message : 'Failed to update check-in status.');
    }
  };

  const handleDeleteRsvp = async (row: GuestRsvp) => {
    if (!hostCreds) return;
    setRsvpLoadError('');
    try {
      await deleteRsvpRecord(inviteId, row.id, hostCreds);
      setRsvps((prev) => prev.filter((item) => item.id !== row.id));
    } catch (err) {
      setRsvpLoadError(err instanceof Error ? err.message : 'Failed to delete registration.');
    }
  };

  const verifyAndCheckInPass = async (rawPayload: string) => {
    if (!hostCreds) return;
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
        const updated = await updateRsvpRecord(
          inviteId,
          match.id,
          { checkedIn: true },
          hostCreds
        );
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

  if (!hostCreds) {
    return (
      <section className="max-w-lg mx-auto px-4 sm:px-6 py-16">
        <div className="relative overflow-hidden border border-[#2563EB]/40 bg-[#0D131F] rounded-2xl p-8 shadow-[0_24px_70px_rgba(37,99,235,0.2)]">
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#2563EB] via-[#22C55E] to-[#EF4444]"
          />
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#60A5FA] mb-3">
            <Lock className="w-3.5 h-3.5" />
            Private Host Login
          </div>
          <h1 className="font-serif text-3xl font-semibold text-[#F8FAFC] mb-2">
            Host Verification
          </h1>
          <p className="text-xs text-[#94A3B8] leading-relaxed mb-6">
            Restricted to Pawan Kumar. Enter your host username and password to manage the invitation and view registered students.
          </p>

          <form onSubmit={handleHostUnlock} className="space-y-4">
            <div>
              <label
                htmlFor="host-username"
                className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#60A5FA] mb-1.5"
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
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#080B12] border border-[#1E293B] text-sm text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:border-[#3B82F6]"
              />
            </div>

            <div>
              <label
                htmlFor="host-password"
                className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#4ADE80] mb-1.5"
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
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#080B12] border border-[#1E293B] text-sm text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:border-[#22C55E]"
              />
            </div>

            {unlockError && (
              <p className="text-xs text-[#F87171] font-medium" role="alert">
                {unlockError}
              </p>
            )}

            {!isSupabaseConfigured && (
              <div className="rounded-xl border border-[#2563EB]/40 bg-[#080B12] p-4 space-y-2.5 text-xs text-[#CBD5E1]">
                <p className="font-semibold text-[#60A5FA]">
                  Vercel Environment Variables Missing
                </p>
                <p className="leading-relaxed">
                  Add <span className="font-mono text-[#F8FAFC]">NEXT_PUBLIC_SUPABASE_URL</span> and{' '}
                  <span className="font-mono text-[#F8FAFC]">NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</span> in{' '}
                  <strong>Vercel → Project Settings → Environment Variables</strong>, then click <strong>Redeploy</strong>.
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => void handleCopySql()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#16A34A] text-white text-xs font-semibold hover:bg-[#15803D]"
                  >
                    {copiedSql ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedSql ? 'SQL Copied' : 'Copy Setup SQL'}
                  </button>
                  <a
                    href="https://supabase.com/dashboard/project/tcpsekvdpmckhfyfkzuy/sql/new"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#3B82F6]/50 text-xs text-[#60A5FA] hover:border-[#60A5FA]"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Open Supabase SQL Editor
                  </a>
                </div>
              </div>
            )}

            {needsSqlSetup && (
              <div className="rounded-xl border border-[#2563EB]/40 bg-[#080B12] p-4 space-y-3">
                <p className="text-xs font-semibold text-[#60A5FA]">
                  One-Time Supabase Table Setup Needed
                </p>
                <p className="text-xs text-[#CBD5E1] leading-relaxed">
                  Copy the setup SQL below, open Supabase SQL Editor, paste &amp; click Run once, then sign in here.
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopySql()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#16A34A] text-white text-xs font-semibold hover:bg-[#15803D]"
                  >
                    {copiedSql ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedSql ? 'SQL Copied' : 'Copy Setup SQL'}
                  </button>
                  <a
                    href="https://supabase.com/dashboard/project/tcpsekvdpmckhfyfkzuy/sql/new"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#3B82F6]/50 text-xs text-[#60A5FA] hover:border-[#60A5FA]"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Open Supabase SQL Editor
                  </a>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={unlocking}
                className="flex-1 px-5 py-3 rounded-xl bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#1D4ED8] active:scale-[0.98] transition-all disabled:opacity-60 whitespace-nowrap shadow-[0_8px_22px_rgba(37,99,235,0.35)]"
              >
                {unlocking ? 'Verifying...' : 'Unlock Host Panel'}
              </button>
              <button
                type="button"
                onClick={onPreviewGate}
                className="px-4 py-3 rounded-xl border border-[#EF4444]/45 text-xs font-semibold text-[#FCA5A5] hover:bg-[#DC2626]/15 hover:text-white transition-colors whitespace-nowrap"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-10 pb-24">
      {/* Studio Workspace Header */}
      <div className="flex flex-wrap items-center justify-between gap-6 border-b border-[#1E293B] pb-6 mb-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#60A5FA] mb-1.5">
            Host Control Panel · {inviteId}
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#F8FAFC]">
            {event.collegeName}
          </h1>
          <p className="mt-1 text-xs text-[#4ADE80]">
            Signed in as {hostCreds.username} · Live registrations active
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onPreviewGate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#3B82F6]/50 bg-[#0D131F] text-xs font-semibold text-[#93C5FD] hover:border-[#60A5FA] hover:text-white transition-colors whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Preview Invite
          </button>
          <button
            type="button"
            onClick={handleLockHostPanel}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#DC2626] text-xs font-semibold text-white hover:bg-[#B91C1C] transition-colors whitespace-nowrap shadow-[0_6px_18px_rgba(220,38,38,0.3)]"
          >
            <Lock className="w-3.5 h-3.5" />
            Lock &amp; Exit
          </button>
        </div>
      </div>

      {/* Segmented Studio Navigation Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1.5 p-1 bg-[#0D131F] border border-[#1E293B] rounded-xl mb-8">
        <button
          type="button"
          onClick={() => setActiveTab('customize')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
            activeTab === 'customize'
              ? 'bg-[#2563EB] text-white shadow-[0_6px_16px_rgba(37,99,235,0.4)]'
              : 'text-[#CBD5E1] hover:text-[#60A5FA]'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          Customize Details &amp; Dress Code
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('qr')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
            activeTab === 'qr'
              ? 'bg-[#16A34A] text-white shadow-[0_6px_16px_rgba(22,163,74,0.4)]'
              : 'text-[#CBD5E1] hover:text-[#4ADE80]'
          }`}
        >
          <QrCode className="w-3.5 h-3.5" />
          QR Code &amp; Reel Poster
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('rsvps')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
            activeTab === 'rsvps'
              ? 'bg-[#DC2626] text-white shadow-[0_6px_16px_rgba(220,38,38,0.4)]'
              : 'text-[#CBD5E1] hover:text-[#F87171]'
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
                    placeholder="e.g., Pawan Kumar"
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

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#1E293B] pt-6">
            <div>
              {saveMessage && (
                <p className="text-xs text-[#4ADE80] font-semibold" role="status">
                  {saveMessage}
                </p>
              )}
              {saveError && (
                <p className="text-xs text-[#F87171]" role="alert">
                  {saveError}
                </p>
              )}
            </div>
            <button
              type="submit"
              disabled={saving}
              className="px-7 py-3.5 rounded-xl bg-[#16A34A] text-white text-sm font-semibold hover:bg-[#15803D] transition-colors disabled:opacity-50 whitespace-nowrap shadow-[0_8px_24px_rgba(22,163,74,0.35)]"
            >
              {saving ? 'Saving Changes...' : 'Save & Publish Changes'}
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
                Print this QR poster for notice boards or embed it in your Instagram reel. When juniors scan it, they land directly on the Name + Sem 1 auto-selected gate, watch the reveal animation, and register automatically.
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
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shadow-[0_8px_22px_rgba(37,99,235,0.35)]"
              >
                <Download className="w-4 h-4" />
                Download QR Poster (PNG)
              </button>

              <button
                type="button"
                onClick={onPreviewGate}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[#22C55E]/45 text-xs font-semibold text-[#4ADE80] hover:bg-[#16A34A]/15 hover:text-white whitespace-nowrap"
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
            <div className="border border-[#2563EB]/35 bg-[#0D131F] rounded-xl p-5">
              <p className="text-xs uppercase tracking-[0.14em] text-[#60A5FA] font-semibold">Total RSVPs</p>
              <p className="mt-2 font-mono text-3xl font-semibold text-[#F8FAFC] tabular-nums">
                {stats.total}
              </p>
            </div>
            <div className="border border-[#16A34A]/35 bg-[#0D131F] rounded-xl p-5">
              <p className="text-xs uppercase tracking-[0.14em] text-[#4ADE80] font-semibold">Attending</p>
              <p className="mt-2 font-mono text-3xl font-semibold text-[#4ADE80] tabular-nums">
                {stats.attending}
              </p>
            </div>
            <div className="border border-[#DC2626]/35 bg-[#0D131F] rounded-xl p-5">
              <p className="text-xs uppercase tracking-[0.14em] text-[#F87171] font-semibold">Maybe</p>
              <p className="mt-2 font-mono text-3xl font-semibold text-[#FCA5A5] tabular-nums">
                {stats.maybe}
              </p>
            </div>
            <div className="border border-[#2563EB]/35 bg-[#0D131F] rounded-xl p-5">
              <p className="text-xs uppercase tracking-[0.14em] text-[#93C5FD] font-semibold">
                Checked In at Gate
              </p>
              <p className="mt-2 font-mono text-3xl font-semibold text-[#60A5FA] tabular-nums">
                {stats.checkedIn}
              </p>
            </div>
          </div>

          {/* Gate Check-In Controls */}
          <div className="border border-[#1E293B] bg-[#0D131F] rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="font-serif text-xl font-semibold text-[#F8FAFC]">
                  Party Gate Pass Verification
                </h3>
                <p className="text-xs text-[#94A3B8]">
                  Scan a junior&apos;s VIP QR pass at the entrance or enter their pass code manually.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGateScanner((prev) => !prev)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#1D4ED8] whitespace-nowrap shadow-[0_6px_18px_rgba(37,99,235,0.35)]"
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
                placeholder="Enter pass code (e.g., KCN26-SV-9F2A)"
                className="flex-1 min-w-[220px] px-3.5 py-2.5 rounded-lg bg-[#080B12] border border-[#1E293B] text-xs font-mono text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:border-[#3B82F6]"
              />
              <button
                type="button"
                onClick={() => void verifyAndCheckInPass(manualPassLookup)}
                disabled={!manualPassLookup.trim()}
                className="px-4 py-2.5 rounded-lg bg-[#16A34A] text-xs font-semibold text-white hover:bg-[#15803D] disabled:opacity-40 whitespace-nowrap"
              >
                Verify &amp; Check In
              </button>
            </div>

            {gateFeedback && (
              <p className="text-xs text-[#4ADE80] font-semibold" role="status">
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
                <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name, semester, or pass code..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#0D131F] border border-[#1E293B] text-xs text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:border-[#3B82F6]"
                />
              </div>

              <div className="inline-flex items-center gap-1 p-1 bg-[#0D131F] border border-[#1E293B] rounded-lg">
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
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                      statusFilter === f.id
                        ? 'bg-[#2563EB] text-white'
                        : 'text-[#CBD5E1] hover:text-white'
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
                disabled={rsvpsLoading}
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
            {rsvpsLoading ? (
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
                  className="px-5 py-2.5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#1D4ED8]"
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
