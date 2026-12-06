import { and, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { invitations, rsvps } from './schema.ts';
import { DEFAULT_INVITATION } from '../types/event.ts';
import type { GuestRsvp, InvitationEvent, RsvpStatus } from '../types/event.ts';

function clip(value: string, max: number): string {
  return value.trim().slice(0, max);
}

export function sanitizeInviteId(raw: string): string {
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

export async function getInvitationById(inviteId: string): Promise<{
  event: InvitationEvent;
  existsInCloud: boolean;
}> {
  const safeId = sanitizeInviteId(inviteId);
  try {
    const rows = await db
      .select()
      .from(invitations)
      .where(eq(invitations.id, safeId))
      .limit(1);

    if (rows.length === 0) {
      return {
        event: { ...DEFAULT_INVITATION },
        existsInCloud: false,
      };
    }

    const row = rows[0];
    return {
      event: {
        ownerId: row.ownerId,
        collegeName: row.collegeName,
        eventTitle: row.eventTitle,
        eventSubtitle: row.eventSubtitle,
        courseName: row.courseName,
        academicYear: row.academicYear,
        defaultSemester: row.defaultSemester,
        eventDate: row.eventDate,
        eventTime: row.eventTime,
        venue: row.venue,
        hostName: row.hostName,
        hostRole: row.hostRole,
        welcomeMessage: row.welcomeMessage,
        dressCodeTitle: row.dressCodeTitle,
        dressCodeDescription: row.dressCodeDescription,
        dressCodeColors:
          Array.isArray(row.dressCodeColors) && row.dressCodeColors.length > 0
            ? row.dressCodeColors.slice(0, 5)
            : DEFAULT_INVITATION.dressCodeColors,
        highlights:
          Array.isArray(row.highlights) && row.highlights.length > 0
            ? row.highlights.slice(0, 6)
            : DEFAULT_INVITATION.highlights,
        rsvpDeadline: row.rsvpDeadline,
      },
      existsInCloud: true,
    };
  } catch (error) {
    console.error('Database error fetching invitation:', error);
    throw new Error('Failed to load invitation details.', { cause: error });
  }
}

export async function upsertInvitation(
  inviteId: string,
  event: Partial<InvitationEvent>,
  ownerUid: string
): Promise<InvitationEvent> {
  const safeId = sanitizeInviteId(inviteId);

  const colors = Array.isArray(event.dressCodeColors)
    ? event.dressCodeColors
        .map((c) => clip(String(c), 20))
        .filter(Boolean)
        .slice(0, 5)
    : DEFAULT_INVITATION.dressCodeColors;

  const highlights = Array.isArray(event.highlights)
    ? event.highlights
        .map((h) => clip(String(h), 140))
        .filter(Boolean)
        .slice(0, 6)
    : DEFAULT_INVITATION.highlights;

  const values = {
    id: safeId,
    ownerId: ownerUid,
    collegeName: clip(event.collegeName || DEFAULT_INVITATION.collegeName, 120),
    eventTitle: clip(event.eventTitle || DEFAULT_INVITATION.eventTitle, 120),
    eventSubtitle: clip(event.eventSubtitle ?? '', 180),
    courseName: clip(event.courseName || DEFAULT_INVITATION.courseName, 80),
    academicYear: clip(event.academicYear || DEFAULT_INVITATION.academicYear, 30),
    defaultSemester: clip(event.defaultSemester || DEFAULT_INVITATION.defaultSemester, 30),
    eventDate: clip(event.eventDate || DEFAULT_INVITATION.eventDate, 60),
    eventTime: clip(event.eventTime || DEFAULT_INVITATION.eventTime, 60),
    venue: clip(event.venue || DEFAULT_INVITATION.venue, 140),
    hostName: clip(event.hostName || DEFAULT_INVITATION.hostName, 100),
    hostRole: clip(event.hostRole ?? '', 100),
    welcomeMessage: clip(event.welcomeMessage ?? '', 600),
    dressCodeTitle: clip(event.dressCodeTitle || DEFAULT_INVITATION.dressCodeTitle, 100),
    dressCodeDescription: clip(event.dressCodeDescription ?? '', 400),
    dressCodeColors: colors.length > 0 ? colors : DEFAULT_INVITATION.dressCodeColors,
    highlights: highlights.length > 0 ? highlights : DEFAULT_INVITATION.highlights,
    rsvpDeadline: clip(event.rsvpDeadline ?? '', 60),
    updatedAt: new Date(),
  };

  try {
    const [saved] = await db
      .insert(invitations)
      .values(values)
      .onConflictDoUpdate({
        target: invitations.id,
        set: {
          collegeName: values.collegeName,
          eventTitle: values.eventTitle,
          eventSubtitle: values.eventSubtitle,
          courseName: values.courseName,
          academicYear: values.academicYear,
          defaultSemester: values.defaultSemester,
          eventDate: values.eventDate,
          eventTime: values.eventTime,
          venue: values.venue,
          hostName: values.hostName,
          hostRole: values.hostRole,
          welcomeMessage: values.welcomeMessage,
          dressCodeTitle: values.dressCodeTitle,
          dressCodeDescription: values.dressCodeDescription,
          dressCodeColors: values.dressCodeColors,
          highlights: values.highlights,
          rsvpDeadline: values.rsvpDeadline,
          updatedAt: values.updatedAt,
        },
      })
      .returning();

    return {
      ownerId: saved.ownerId,
      collegeName: saved.collegeName,
      eventTitle: saved.eventTitle,
      eventSubtitle: saved.eventSubtitle,
      courseName: saved.courseName,
      academicYear: saved.academicYear,
      defaultSemester: saved.defaultSemester,
      eventDate: saved.eventDate,
      eventTime: saved.eventTime,
      venue: saved.venue,
      hostName: saved.hostName,
      hostRole: saved.hostRole,
      welcomeMessage: saved.welcomeMessage,
      dressCodeTitle: saved.dressCodeTitle,
      dressCodeDescription: saved.dressCodeDescription,
      dressCodeColors: saved.dressCodeColors,
      highlights: saved.highlights,
      rsvpDeadline: saved.rsvpDeadline,
    };
  } catch (error) {
    console.error('Database error saving invitation:', error);
    throw new Error('Failed to save invitation details.', { cause: error });
  }
}

export async function createGuestRsvp(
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
  const safeInviteId = sanitizeInviteId(inviteId);
  const rsvpId = `rsvp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  const guestName = clip(input.guestName, 80);
  if (!guestName) {
    throw new Error('Student name is required.');
  }

  const validStatuses: RsvpStatus[] = ['attending', 'maybe', 'declined'];
  const status: RsvpStatus = validStatuses.includes(input.status) ? input.status : 'attending';
  const passCode = clip(generatePassCode(guestName), 40);

  try {
    const [inserted] = await db
      .insert(rsvps)
      .values({
        id: rsvpId,
        inviteId: safeInviteId,
        guestName,
        semester: clip(input.semester, 30) || 'Sem 1',
        course: clip(input.course, 60) || 'B.Sc. Nursing',
        batchYear: clip(input.batchYear, 30) || '2026–27',
        status,
        outfitVibe: clip(input.outfitVibe || '', 120),
        songRequest: clip(input.songRequest || '', 120),
        noteToSeniors: clip(input.noteToSeniors || '', 300),
        checkedIn: false,
        passCode,
      })
      .returning();

    return {
      id: inserted.id,
      inviteId: inserted.inviteId,
      guestName: inserted.guestName,
      semester: inserted.semester,
      course: inserted.course,
      batchYear: inserted.batchYear,
      status: inserted.status as RsvpStatus,
      outfitVibe: inserted.outfitVibe,
      songRequest: inserted.songRequest,
      noteToSeniors: inserted.noteToSeniors,
      checkedIn: inserted.checkedIn,
      passCode: inserted.passCode,
      createdAtMillis: inserted.createdAt.getTime(),
    };
  } catch (error) {
    console.error('Database error creating RSVP:', error);
    throw new Error('Could not save student registration.', { cause: error });
  }
}

export async function listRsvpsByInviteId(inviteId: string): Promise<GuestRsvp[]> {
  const safeInviteId = sanitizeInviteId(inviteId);
  try {
    const rows = await db
      .select()
      .from(rsvps)
      .where(eq(rsvps.inviteId, safeInviteId))
      .orderBy(desc(rsvps.createdAt))
      .limit(250);

    return rows.map((row) => ({
      id: row.id,
      inviteId: row.inviteId,
      guestName: row.guestName,
      semester: row.semester,
      course: row.course,
      batchYear: row.batchYear,
      status: row.status as RsvpStatus,
      outfitVibe: row.outfitVibe,
      songRequest: row.songRequest,
      noteToSeniors: row.noteToSeniors,
      checkedIn: row.checkedIn,
      passCode: row.passCode,
      createdAtMillis: row.createdAt.getTime(),
    }));
  } catch (error) {
    console.error('Database error listing RSVPs:', error);
    throw new Error('Failed to load student registrations.', { cause: error });
  }
}

export async function updateRsvpById(
  inviteId: string,
  rsvpId: string,
  updates: { checkedIn?: boolean; status?: RsvpStatus }
): Promise<GuestRsvp | null> {
  const safeInviteId = sanitizeInviteId(inviteId);
  const safeRsvpId = sanitizeInviteId(rsvpId);

  const patch: { checkedIn?: boolean; status?: RsvpStatus } = {};
  if (typeof updates.checkedIn === 'boolean') {
    patch.checkedIn = updates.checkedIn;
  }
  if (updates.status && ['attending', 'maybe', 'declined'].includes(updates.status)) {
    patch.status = updates.status;
  }

  try {
    const updatedRows = await db
      .update(rsvps)
      .set(patch)
      .where(and(eq(rsvps.id, safeRsvpId), eq(rsvps.inviteId, safeInviteId)))
      .returning();

    if (updatedRows.length === 0) {
      return null;
    }

    const row = updatedRows[0];
    return {
      id: row.id,
      inviteId: row.inviteId,
      guestName: row.guestName,
      semester: row.semester,
      course: row.course,
      batchYear: row.batchYear,
      status: row.status as RsvpStatus,
      outfitVibe: row.outfitVibe,
      songRequest: row.songRequest,
      noteToSeniors: row.noteToSeniors,
      checkedIn: row.checkedIn,
      passCode: row.passCode,
      createdAtMillis: row.createdAt.getTime(),
    };
  } catch (error) {
    console.error('Database error updating RSVP:', error);
    throw new Error('Failed to update registration.', { cause: error });
  }
}

export async function deleteRsvpById(inviteId: string, rsvpId: string): Promise<boolean> {
  const safeInviteId = sanitizeInviteId(inviteId);
  const safeRsvpId = sanitizeInviteId(rsvpId);
  try {
    const deleted = await db
      .delete(rsvps)
      .where(and(eq(rsvps.id, safeRsvpId), eq(rsvps.inviteId, safeInviteId)))
      .returning({ id: rsvps.id });
    return deleted.length > 0;
  } catch (error) {
    console.error('Database error deleting RSVP:', error);
    throw new Error('Failed to delete registration.', { cause: error });
  }
}
