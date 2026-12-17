import { supabase } from './supabase';
import {
  DEFAULT_INVITATION,
  GuestRsvp,
  InvitationEvent,
  RsvpStatus,
  SPECIAL_GUESTS_DEFAULT,
} from '../types/event';

export interface HostCredentials {
  username: string;
  password: string;
}

interface InvitationRow {
  id: string;
  college_name: string;
  event_title: string;
  event_subtitle: string;
  course_name: string;
  academic_year: string;
  default_semester: string;
  event_date: string;
  event_time: string;
  venue: string;
  host_name: string;
  host_role: string;
  welcome_message: string;
  dress_code_title: string;
  dress_code_description: string;
  dress_code_colors: string[];
  highlights: string[];
  rsvp_deadline: string;
}

interface RsvpRow {
  id: string;
  invite_id: string;
  guest_name: string;
  semester: string;
  course: string;
  batch_year: string;
  status: string;
  outfit_vibe: string;
  song_request: string;
  note_to_seniors: string;
  checked_in: boolean;
  pass_code: string;
  created_at: string;
}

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

function requireSupabase() {
  if (!supabase) {
    throw new Error('Supabase URL and publishable key are not configured.');
  }
  return supabase;
}

export function isSetupMissingError(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes('could not find the function') ||
    lower.includes('does not exist') ||
    lower.includes('schema cache') ||
    lower.includes('pgrst202') ||
    lower.includes('42p01')
  );
}

function mapInvitationRow(row: InvitationRow): InvitationEvent {
  const isLegacyFresherTitle =
    !row.event_title || row.event_title.toLowerCase().includes('fresher');
  const isLegacyFresherSub =
    !row.event_subtitle || row.event_subtitle.toLowerCase().includes('welcoming the incoming');
  const isLegacyWelcome =
    !row.welcome_message || row.welcome_message.toLowerCase().includes('freshers');
  const isLegacyHost =
    !row.host_name || row.host_name.trim() === 'Pawan Kumar';
  const isLegacyDate =
    !row.event_date || row.event_date.includes('14 December');
  const isLegacyTime =
    !row.event_time || row.event_time.includes('9:00 AM');
  const isLegacyDeadline =
    !row.rsvp_deadline || row.rsvp_deadline.includes('10 December');

  return {
    ownerId: 'host',
    collegeName: row.college_name || DEFAULT_INVITATION.collegeName,
    eventTitle: isLegacyFresherTitle ? DEFAULT_INVITATION.eventTitle : row.event_title,
    eventSubtitle: isLegacyFresherSub ? DEFAULT_INVITATION.eventSubtitle : row.event_subtitle,
    courseName: row.course_name || DEFAULT_INVITATION.courseName,
    academicYear: row.academic_year || DEFAULT_INVITATION.academicYear,
    defaultSemester: row.default_semester || DEFAULT_INVITATION.defaultSemester,
    eventDate: isLegacyDate ? DEFAULT_INVITATION.eventDate : row.event_date,
    eventTime: isLegacyTime ? DEFAULT_INVITATION.eventTime : row.event_time,
    venue: row.venue || DEFAULT_INVITATION.venue,
    hostName: isLegacyHost ? DEFAULT_INVITATION.hostName : row.host_name,
    hostRole:
      !row.host_role || row.host_role.includes('Designer · Semester 3rd')
        ? DEFAULT_INVITATION.hostRole
        : row.host_role,
    organisedBy: DEFAULT_INVITATION.organisedBy,
    specialGuests: SPECIAL_GUESTS_DEFAULT,
    welcomeMessage: isLegacyWelcome ? DEFAULT_INVITATION.welcomeMessage : row.welcome_message,
    dressCodeTitle: row.dress_code_title || DEFAULT_INVITATION.dressCodeTitle,
    dressCodeDescription: row.dress_code_description ?? DEFAULT_INVITATION.dressCodeDescription,
    dressCodeColors:
      Array.isArray(row.dress_code_colors) && row.dress_code_colors.length > 0
        ? row.dress_code_colors.slice(0, 5)
        : DEFAULT_INVITATION.dressCodeColors,
    highlights:
      Array.isArray(row.highlights) && row.highlights.length > 0
        ? row.highlights.slice(0, 6)
        : DEFAULT_INVITATION.highlights,
    rsvpDeadline: isLegacyDeadline ? DEFAULT_INVITATION.rsvpDeadline : row.rsvp_deadline,
  };
}

function mapRsvpRow(row: RsvpRow): GuestRsvp {
  const parsedTime = Date.parse(row.created_at);
  return {
    id: row.id,
    inviteId: row.invite_id,
    guestName: row.guest_name,
    semester: row.semester || 'Sem 1',
    course: row.course || 'B.Sc. Nursing',
    batchYear: row.batch_year || '2026–27',
    status:
      row.status === 'maybe' || row.status === 'declined' ? row.status : 'attending',
    outfitVibe: row.outfit_vibe ?? '',
    songRequest: row.song_request ?? '',
    noteToSeniors: row.note_to_seniors ?? '',
    checkedIn: Boolean(row.checked_in),
    passCode: row.pass_code,
    createdAtMillis: Number.isNaN(parsedTime) ? Date.now() : parsedTime,
  };
}

export async function verifyHostLogin(creds: HostCredentials): Promise<boolean> {
  const client = requireSupabase();
  const { data, error } = await client.rpc('host_verify_login', {
    p_user: creds.username.trim(),
    p_pass: creds.password,
  });
  if (error) {
    throw new Error(error.message);
  }
  return Boolean(data);
}

export async function fetchInvitation(inviteId: string): Promise<{
  event: InvitationEvent;
  existsInCloud: boolean;
}> {
  const safeId = sanitizeId(inviteId);
  if (!supabase) {
    return { event: { ...DEFAULT_INVITATION }, existsInCloud: false };
  }

  const { data, error } = await supabase
    .from('invitations')
    .select('*')
    .eq('id', safeId)
    .maybeSingle();

  if (error) {
    return { event: { ...DEFAULT_INVITATION }, existsInCloud: false };
  }

  if (!data) {
    return { event: { ...DEFAULT_INVITATION }, existsInCloud: false };
  }

  return {
    event: mapInvitationRow(data as InvitationRow),
    existsInCloud: true,
  };
}

export async function saveInvitation(
  inviteId: string,
  event: InvitationEvent,
  creds: HostCredentials
): Promise<InvitationEvent> {
  const client = requireSupabase();
  const safeId = sanitizeId(inviteId);

  const colors = event.dressCodeColors
    .map((c) => clip(c, 20))
    .filter(Boolean)
    .slice(0, 5);
  const highlights = event.highlights
    .map((h) => clip(h, 140))
    .filter(Boolean)
    .slice(0, 6);

  const { data, error } = await client.rpc('host_upsert_invitation', {
    p_id: safeId,
    p_college_name: clip(event.collegeName || DEFAULT_INVITATION.collegeName, 120),
    p_event_title: clip(event.eventTitle || DEFAULT_INVITATION.eventTitle, 120),
    p_event_subtitle: clip(event.eventSubtitle || '', 180),
    p_course_name: clip(event.courseName || DEFAULT_INVITATION.courseName, 80),
    p_academic_year: clip(event.academicYear || DEFAULT_INVITATION.academicYear, 30),
    p_default_semester: clip(event.defaultSemester || DEFAULT_INVITATION.defaultSemester, 30),
    p_event_date: clip(event.eventDate || DEFAULT_INVITATION.eventDate, 60),
    p_event_time: clip(event.eventTime || DEFAULT_INVITATION.eventTime, 60),
    p_venue: clip(event.venue || DEFAULT_INVITATION.venue, 140),
    p_host_name: clip(event.hostName || DEFAULT_INVITATION.hostName, 100),
    p_host_role: clip(event.hostRole || '', 100),
    p_welcome_message: clip(event.welcomeMessage || '', 600),
    p_dress_code_title: clip(event.dressCodeTitle || DEFAULT_INVITATION.dressCodeTitle, 100),
    p_dress_code_description: clip(event.dressCodeDescription || '', 400),
    p_dress_code_colors: colors.length > 0 ? colors : DEFAULT_INVITATION.dressCodeColors,
    p_highlights: highlights.length > 0 ? highlights : DEFAULT_INVITATION.highlights,
    p_rsvp_deadline: clip(event.rsvpDeadline || '', 60),
    p_user: creds.username.trim(),
    p_pass: creds.password,
  });

  if (error) {
    throw new Error(error.message);
  }

  return mapInvitationRow(data as InvitationRow);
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
  const client = requireSupabase();
  const safeInviteId = sanitizeId(inviteId);
  const rsvpId = `rsvp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  const guestName = clip(input.guestName, 80);
  if (!guestName) {
    throw new Error('Student name is required.');
  }

  const passCode = clip(generatePassCode(guestName), 40);
  const semester = clip(input.semester, 30) || 'Sem 1';
  const course = clip(input.course, 60) || 'B.Sc. Nursing';
  const batchYear = clip(input.batchYear, 30) || '2026–27';
  const status: RsvpStatus =
    input.status === 'maybe' || input.status === 'declined' ? input.status : 'attending';

  const rowPayload = {
    id: rsvpId,
    invite_id: safeInviteId,
    guest_name: guestName,
    semester,
    course,
    batch_year: batchYear,
    status,
    outfit_vibe: clip(input.outfitVibe || '', 120),
    song_request: clip(input.songRequest || '', 120),
    note_to_seniors: clip(input.noteToSeniors || '', 300),
    checked_in: false,
    pass_code: passCode,
  };

  // Important: insert without .select() so anon INSERT policy works without exposing SELECT to anon
  const { error } = await client.from('rsvps').insert(rowPayload);
  if (error) {
    throw new Error(error.message);
  }

  const saved: GuestRsvp = {
    id: rsvpId,
    inviteId: safeInviteId,
    guestName,
    semester,
    course,
    batchYear,
    status,
    outfitVibe: rowPayload.outfit_vibe,
    songRequest: rowPayload.song_request,
    noteToSeniors: rowPayload.note_to_seniors,
    checkedIn: false,
    passCode,
    createdAtMillis: Date.now(),
  };

  saveLocalPass(safeInviteId, saved);
  return saved;
}

export async function fetchRsvpsOnce(
  inviteId: string,
  creds: HostCredentials
): Promise<GuestRsvp[]> {
  const client = requireSupabase();
  const safeInviteId = sanitizeId(inviteId);
  const { data, error } = await client.rpc('host_list_rsvps', {
    p_invite_id: safeInviteId,
    p_user: creds.username.trim(),
    p_pass: creds.password,
  });

  if (error) {
    throw new Error(error.message);
  }

  const rows = Array.isArray(data) ? (data as RsvpRow[]) : [];
  return rows.map(mapRsvpRow);
}

export async function updateRsvpRecord(
  inviteId: string,
  rsvpId: string,
  updates: { checkedIn?: boolean; status?: RsvpStatus },
  creds: HostCredentials
): Promise<GuestRsvp> {
  const client = requireSupabase();
  const { data, error } = await client.rpc('host_update_rsvp', {
    p_invite_id: sanitizeId(inviteId),
    p_rsvp_id: sanitizeId(rsvpId),
    p_checked_in: typeof updates.checkedIn === 'boolean' ? updates.checkedIn : null,
    p_status: updates.status ?? null,
    p_user: creds.username.trim(),
    p_pass: creds.password,
  });

  if (error) {
    throw new Error(error.message);
  }

  return mapRsvpRow(data as RsvpRow);
}

export async function deleteRsvpRecord(
  inviteId: string,
  rsvpId: string,
  creds: HostCredentials
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.rpc('host_delete_rsvp', {
    p_invite_id: sanitizeId(inviteId),
    p_rsvp_id: sanitizeId(rsvpId),
    p_user: creds.username.trim(),
    p_pass: creds.password,
  });

  if (error) {
    throw new Error(error.message);
  }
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
