export type RsvpStatus = 'attending' | 'maybe' | 'declined';

export interface InvitationEvent {
  ownerId: string;
  collegeName: string;
  eventTitle: string;
  eventSubtitle: string;
  courseName: string;
  academicYear: string;
  defaultSemester: string;
  eventDate: string;
  eventTime: string;
  venue: string;
  hostName: string;
  hostRole: string;
  welcomeMessage: string;
  dressCodeTitle: string;
  dressCodeDescription: string;
  dressCodeColors: string[];
  highlights: string[];
  rsvpDeadline: string;
  updatedAt?: unknown;
}

export interface GuestRsvp {
  id: string;
  inviteId: string;
  guestName: string;
  semester: string;
  course: string;
  batchYear: string;
  status: RsvpStatus;
  outfitVibe: string;
  songRequest: string;
  noteToSeniors: string;
  checkedIn: boolean;
  passCode: string;
  createdAt?: unknown;
  createdAtMillis?: number;
}

export const DEFAULT_INVITE_ID = 'karuna-nursing-2026';

export const DEFAULT_INVITATION: InvitationEvent = {
  ownerId: '',
  collegeName: 'Karuna College of Nursing',
  eventTitle: "Freshers' Party & Dress Code Celebration",
  eventSubtitle: 'Welcoming the incoming B.Sc. Nursing Batch 2026–27 with music, performances, and unforgettable campus memories.',
  courseName: 'B.Sc. Nursing',
  academicYear: '2026–27',
  defaultSemester: 'Sem 1',
  eventDate: '14 December 2026',
  eventTime: '9:00 AM Onwards',
  venue: 'Karuna College of Nursing Auditorium',
  hostName: 'Pawan Kumar',
  hostRole: 'Designer · Semester 3rd · B.Sc. Nursing',
  welcomeMessage:
    'Welcome to Karuna College of Nursing! Join us on 14th December at 9:00 AM for a joyful Freshers’ celebration. Wear any dress of your choice, participate actively in stage games and performances, and enjoy snacks, lunch, and refreshments with your batchmates and seniors.',
  dressCodeTitle: 'Wear Any Dress of Your Choice',
  dressCodeDescription:
    'Apni koi bhi dress pehen ke aa sakte ho — no strict outfit restriction. Come dressed in whatever outfit makes you feel confident, festive, and party-ready!',
  dressCodeColors: ['#111010', '#7A1E2E', '#C89D4C', '#F4EFE6'],
  highlights: [
    '01. Wear Any Dress You Love — Zero Strict Outfit Rules',
    '02. Participate in Ramp Walk, Stage Games & Talent Rounds',
    '03. Morning Snacks, Refreshments & Feast Included',
  ],
  rsvpDeadline: '10 December 2026',
};

export const SEMESTER_OPTIONS = ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4', 'Senior / Guest'];
