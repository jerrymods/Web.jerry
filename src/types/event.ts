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
  organisedBy: string;
  specialGuests: string[];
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

export const SPECIAL_GUESTS_DEFAULT = [
  'Dr. S.P. Gupta Sir',
  "Dr. Karuna Gupta Ma'am",
  'Dr. Rishabh Gupta Sir',
];

export const DEFAULT_INVITATION: InvitationEvent = {
  ownerId: '',
  collegeName: 'Karuna College of Nursing',
  eventTitle: 'Farewell Party 2026',
  eventSubtitle: 'Honouring our beloved seniors with music, memories, and warm wishes.',
  courseName: 'B.Sc. Nursing',
  academicYear: '2026–27',
  defaultSemester: 'Sem 1',
  eventDate: '24 December 2026',
  eventTime: '11:00 AM – 3:00 PM',
  venue: 'Karuna College of Nursing Auditorium',
  hostName: 'All Staff & Students',
  hostRole: 'Organised by All Staff & Students',
  organisedBy: 'All Staff & Students',
  specialGuests: SPECIAL_GUESTS_DEFAULT,
  welcomeMessage:
    'Join us for our Farewell Party with Special Guests, music, stage fun, snacks & lunch.',
  dressCodeTitle: 'Wear Any Dress of Choice',
  dressCodeDescription: 'Come dressed in any outfit you love — no strict dress code.',
  dressCodeColors: ['#111010', '#2563EB', '#16A34A', '#DC2626'],
  highlights: [
    '01. Wear Any Dress You Love — Zero Outfit Rules',
    '02. Ramp Walk, Stage Performances & Farewell Titles',
    '03. Snacks, Refreshments & Lunch Feast Included',
  ],
  rsvpDeadline: '22 December 2026',
};

export const SEMESTER_OPTIONS = [
  'Sem 1',
  'Sem 2',
  'Sem 3',
  'Sem 4',
  'Sem 5',
  'Sem 6',
  'Sem 7',
  'Sem 8',
  'Guest',
];
