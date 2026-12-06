import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { DEFAULT_INVITATION, GuestRsvp, InvitationEvent, RsvpStatus } from '../types/event';

function clip(value: string, max: number): string {
  return value.trim().slice(0, max);
}

export function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  return cleaned || 'karuna-nursing-2026';
}

export function generatePassCode(guestName: string): string {
  const initials = guestName
    .trim()
    .split(/\s+/)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
    .replace(/[^A-Z]/g, '')
    .slice(0, 3) || 'KCN';
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `KCN26-${initials}-${rand}`;
}

export async function fetchInvitation(inviteId: string): Promise<{
  event: InvitationEvent;
  existsInCloud: boolean;
}> {
  const safeId = sanitizeId(inviteId);
  const path = `invitations/${safeId}`;
  try {
    const snap = await getDoc(doc(db, 'invitations', safeId));
    if (!snap.exists()) {
      return {
        event: { ...DEFAULT_INVITATION },
        existsInCloud: false,
      };
    }
    const data = snap.data() as Partial<InvitationEvent>;
    return {
      event: {
        ...DEFAULT_INVITATION,
        ...data,
        dressCodeColors:
          Array.isArray(data.dressCodeColors) && data.dressCodeColors.length > 0
            ? data.dressCodeColors.slice(0, 5)
            : DEFAULT_INVITATION.dressCodeColors,
        highlights:
          Array.isArray(data.highlights) && data.highlights.length > 0
            ? data.highlights.slice(0, 6)
            : DEFAULT_INVITATION.highlights,
      },
      existsInCloud: true,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveInvitation(
  inviteId: string,
  event: InvitationEvent,
  uid: string,
  existsInCloud: boolean
): Promise<InvitationEvent> {
  const safeId = sanitizeId(inviteId);
  const path = `invitations/${safeId}`;

  const colors = event.dressCodeColors
    .map((c) => clip(c, 20))
    .filter(Boolean)
    .slice(0, 5);
  const highlights = event.highlights
    .map((h) => clip(h, 140))
    .filter(Boolean)
    .slice(0, 6);

  const payload = {
    ownerId: existsInCloud && event.ownerId ? event.ownerId : uid,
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
    dressCodeColors: colors.length > 0 ? colors : DEFAULT_INVITATION.dressCodeColors,
    highlights: highlights.length > 0 ? highlights : DEFAULT_INVITATION.highlights,
    rsvpDeadline: clip(event.rsvpDeadline || '', 60),
    updatedAt: serverTimestamp(),
  };

  try {
    if (existsInCloud) {
      await updateDoc(doc(db, 'invitations', safeId), {
        collegeName: payload.collegeName,
        eventTitle: payload.eventTitle,
        eventSubtitle: payload.eventSubtitle,
        courseName: payload.courseName,
        academicYear: payload.academicYear,
        defaultSemester: payload.defaultSemester,
        eventDate: payload.eventDate,
        eventTime: payload.eventTime,
        venue: payload.venue,
        hostName: payload.hostName,
        hostRole: payload.hostRole,
        welcomeMessage: payload.welcomeMessage,
        dressCodeTitle: payload.dressCodeTitle,
        dressCodeDescription: payload.dressCodeDescription,
        dressCodeColors: payload.dressCodeColors,
        highlights: payload.highlights,
        rsvpDeadline: payload.rsvpDeadline,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'invitations', safeId), payload);
    }
    return {
      ...payload,
    };
  } catch (error) {
    handleFirestoreError(error, existsInCloud ? OperationType.UPDATE : OperationType.CREATE, path);
  }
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
  const rsvpId = `rsvp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `invitations/${safeInviteId}/rsvps/${rsvpId}`;
  const passCode = generatePassCode(input.guestName);

  const docPayload = {
    inviteId: safeInviteId,
    guestName: clip(input.guestName, 80),
    semester: clip(input.semester, 30) || 'Sem 1',
    course: clip(input.course, 60) || 'B.Sc. Nursing',
    batchYear: clip(input.batchYear, 30) || '2026–27',
    status: input.status,
    outfitVibe: clip(input.outfitVibe || '', 120),
    songRequest: clip(input.songRequest || '', 120),
    noteToSeniors: clip(input.noteToSeniors || '', 300),
    checkedIn: false,
    passCode: clip(passCode, 40),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'invitations', safeInviteId, 'rsvps', rsvpId), docPayload);
    const saved: GuestRsvp = {
      id: rsvpId,
      ...docPayload,
      createdAtMillis: Date.now(),
    };
    saveLocalPass(safeInviteId, saved);
    return saved;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeRsvps(
  inviteId: string,
  onData: (rsvps: GuestRsvp[]) => void,
  onError: (error: Error) => void
): () => void {
  const safeInviteId = sanitizeId(inviteId);
  const path = `invitations/${safeInviteId}/rsvps`;
  const q = query(
    collection(db, 'invitations', safeInviteId, 'rsvps'),
    orderBy('createdAt', 'desc'),
    limit(250)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const rows: GuestRsvp[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        const ts = d.createdAt as Timestamp | undefined;
        return {
          id: docSnap.id,
          inviteId: String(d.inviteId ?? safeInviteId),
          guestName: String(d.guestName ?? ''),
          semester: String(d.semester ?? 'Sem 1'),
          course: String(d.course ?? 'B.Sc. Nursing'),
          batchYear: String(d.batchYear ?? '2026–27'),
          status: (d.status as RsvpStatus) ?? 'attending',
          outfitVibe: String(d.outfitVibe ?? ''),
          songRequest: String(d.songRequest ?? ''),
          noteToSeniors: String(d.noteToSeniors ?? ''),
          checkedIn: Boolean(d.checkedIn),
          passCode: String(d.passCode ?? ''),
          createdAtMillis: ts?.toMillis ? ts.toMillis() : Date.now(),
        };
      });
      onData(rows);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function fetchRsvpsOnce(inviteId: string): Promise<GuestRsvp[]> {
  const safeInviteId = sanitizeId(inviteId);
  const path = `invitations/${safeInviteId}/rsvps`;
  try {
    const q = query(
      collection(db, 'invitations', safeInviteId, 'rsvps'),
      orderBy('createdAt', 'desc'),
      limit(250)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((docSnap) => {
      const d = docSnap.data();
      const ts = d.createdAt as Timestamp | undefined;
      return {
        id: docSnap.id,
        inviteId: String(d.inviteId ?? safeInviteId),
        guestName: String(d.guestName ?? ''),
        semester: String(d.semester ?? 'Sem 1'),
        course: String(d.course ?? 'B.Sc. Nursing'),
        batchYear: String(d.batchYear ?? '2026–27'),
        status: (d.status as RsvpStatus) ?? 'attending',
        outfitVibe: String(d.outfitVibe ?? ''),
        songRequest: String(d.songRequest ?? ''),
        noteToSeniors: String(d.noteToSeniors ?? ''),
        checkedIn: Boolean(d.checkedIn),
        passCode: String(d.passCode ?? ''),
        createdAtMillis: ts?.toMillis ? ts.toMillis() : Date.now(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateRsvpRecord(
  inviteId: string,
  rsvpId: string,
  updates: { checkedIn?: boolean; status?: RsvpStatus }
): Promise<void> {
  const safeInviteId = sanitizeId(inviteId);
  const path = `invitations/${safeInviteId}/rsvps/${rsvpId}`;
  try {
    await updateDoc(doc(db, 'invitations', safeInviteId, 'rsvps', rsvpId), updates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteRsvpRecord(inviteId: string, rsvpId: string): Promise<void> {
  const safeInviteId = sanitizeId(inviteId);
  const path = `invitations/${safeInviteId}/rsvps/${rsvpId}`;
  try {
    await deleteDoc(doc(db, 'invitations', safeInviteId, 'rsvps', rsvpId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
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
