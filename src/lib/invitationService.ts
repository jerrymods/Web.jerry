import { auth } from './firebase';
import { DEFAULT_INVITATION, GuestRsvp, InvitationEvent, RsvpStatus } from '../types/event';

function clip(value: string, max: number): string {
  return value.trim().slice(0, max);
}

export function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  return cleaned || 'karuna-nursing-2026';
}

export function generatePassCode(guestName: string): string {
  const initials =
    guestName
      .trim()
      .split(/\s+/)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('')
      .replace(/[^A-Z]/g, '')
      .slice(0, 3) || 'KCN';
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `KCN26-${initials}-${rand}`;
}

async function getAuthHeaders(): Promise<HeadersInit> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Please connect your host Google account first.');
  }
  const token = await currentUser.getIdToken();
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function fetchInvitation(inviteId: string): Promise<{
  event: InvitationEvent;
  existsInCloud: boolean;
}> {
  const safeId = sanitizeId(inviteId);
  const res = await fetch(`/api/invitations/${encodeURIComponent(safeId)}`);
  const data = await parseJsonResponse<{
    event?: InvitationEvent;
    existsInCloud?: boolean;
  }>(res);
  return {
    event: data.event ?? { ...DEFAULT_INVITATION },
    existsInCloud: Boolean(data.existsInCloud),
  };
}

export async function saveInvitation(
  inviteId: string,
  event: InvitationEvent,
  _uid: string,
  _existsInCloud: boolean
): Promise<InvitationEvent> {
  const safeId = sanitizeId(inviteId);
  const headers = await getAuthHeaders();
  const payload = {
    collegeName: clip(event.collegeName || DEFAULT_INVITATION.collegeName, 120),
    eventTitle: clip(event.eventTitle || DEFAULT_INVITATION.eventTitle, 120),
    eventSubtitle: clip(event.eventSubtitle || '', 180),
    courseName: clip(event.courseName || DEFAULT_INVITATION.courseName, 80),
    academicYear: clip(event.academicYear || DEFAULT_INVITATION.academicYear, 30),
    defaultSemester: clip(event.defaultSemester || DEFAULT_INVITATION.defaultSemester, 30),
    eventDate: clip(event.eventDate || DEFAULT_INVITATION.eventDate, 60),
    eventTime: clip(event.eventTime || DEFAULT_INVITATION.eventTime, 60),
    venue: clip(event.venue || DEFAULT_INVITATION.venue, 140),
    hostName: clip(event.hostName || DEFAULT_INVITATION.hostName, 100),
    hostRole: clip(event.hostRole || '', 100),
    welcomeMessage: clip(event.welcomeMessage || '', 600),
    dressCodeTitle: clip(event.dressCodeTitle || DEFAULT_INVITATION.dressCodeTitle, 100),
    dressCodeDescription: clip(event.dressCodeDescription || '', 400),
    dressCodeColors: event.dressCodeColors
      .map((c) => clip(c, 20))
      .filter(Boolean)
      .slice(0, 5),
    highlights: event.highlights
      .map((h) => clip(h, 140))
      .filter(Boolean)
      .slice(0, 6),
    rsvpDeadline: clip(event.rsvpDeadline || '', 60),
  };

  const res = await fetch(`/api/invitations/${encodeURIComponent(safeId)}`, {
    method: 'PUT',
    headers,
    body: JSON.stringify(payload),
  });
  const data = await parseJsonResponse<{ event: InvitationEvent }>(res);
  return data.event;
}

export async function submitGuestRsvp(
  inviteId: string,
  input: {
    guestName: string;
    semester: string;
    course: string;
    batchYear: string;
    status: RsvpStatus;
    outfitVibe: string;
    songRequest: string;
    noteToSeniors: string;
  }
): Promise<GuestRsvp> {
  const safeInviteId = sanitizeId(inviteId);
  const res = await fetch(`/api/invitations/${encodeURIComponent(safeInviteId)}/rsvps`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      guestName: clip(input.guestName, 80),
      semester: clip(input.semester, 30) || 'Sem 1',
      course: clip(input.course, 60) || 'B.Sc. Nursing',
      batchYear: clip(input.batchYear, 30) || '2026–27',
      status: input.status,
      outfitVibe: clip(input.outfitVibe || '', 120),
      songRequest: clip(input.songRequest || '', 120),
      noteToSeniors: clip(input.noteToSeniors || '', 300),
    }),
  });
  const data = await parseJsonResponse<{ rsvp: GuestRsvp }>(res);
  saveLocalPass(safeInviteId, data.rsvp);
  return data.rsvp;
}

export async function fetchRsvpsOnce(inviteId: string): Promise<GuestRsvp[]> {
  const safeInviteId = sanitizeId(inviteId);
  const headers = await getAuthHeaders();
  const res = await fetch(`/api/invitations/${encodeURIComponent(safeInviteId)}/rsvps`, {
    headers,
  });
  const data = await parseJsonResponse<{ rsvps: GuestRsvp[] }>(res);
  return data.rsvps ?? [];
}

export async function updateRsvpRecord(
  inviteId: string,
  rsvpId: string,
  updates: { checkedIn?: boolean; status?: RsvpStatus }
): Promise<GuestRsvp> {
  const safeInviteId = sanitizeId(inviteId);
  const safeRsvpId = sanitizeId(rsvpId);
  const headers = await getAuthHeaders();
  const res = await fetch(
    `/api/invitations/${encodeURIComponent(safeInviteId)}/rsvps/${encodeURIComponent(safeRsvpId)}`,
    {
      method: 'PATCH',
      headers,
      body: JSON.stringify(updates),
    }
  );
  const data = await parseJsonResponse<{ rsvp: GuestRsvp }>(res);
  return data.rsvp;
}

export async function deleteRsvpRecord(inviteId: string, rsvpId: string): Promise<void> {
  const safeInviteId = sanitizeId(inviteId);
  const safeRsvpId = sanitizeId(rsvpId);
  const headers = await getAuthHeaders();
  const res = await fetch(
    `/api/invitations/${encodeURIComponent(safeInviteId)}/rsvps/${encodeURIComponent(safeRsvpId)}`,
    {
      method: 'DELETE',
      headers,
    }
  );
  await parseJsonResponse<{ ok: boolean }>(res);
}

export function saveLocalPass(inviteId: string, rsvp: GuestRsvp): void {
  try {
    localStorage.setItem(`kcn_rsvp_pass_${inviteId}`, JSON.stringify(rsvp));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLocalPass(inviteId: string): GuestRsvp | null {
  try {
    const raw = localStorage.getItem(`kcn_rsvp_pass_${inviteId}`);
    if (!raw) return null;
    return JSON.parse(raw) as GuestRsvp;
  } catch {
    return null;
  }
}

export function clearLocalPass(inviteId: string): void {
  try {
    localStorage.removeItem(`kcn_rsvp_pass_${inviteId}`);
  } catch {
    // Ignore
  }
}
