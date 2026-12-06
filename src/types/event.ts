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
  eventTitle: "Luminary '26: Freshers' & Dress Code Gala",
  eventSubtitle: 'An evening of tailored elegance, music, and new beginnings for the incoming batch.',
  courseName: 'B.Sc. Nursing',
  academicYear: '2026–27',
  defaultSemester: 'Sem 1',
  eventDate: '14 December 2026',
  eventTime: '5:30 PM Onwards',
  venue: 'Grand Auditorium, Karuna College of Nursing',
  hostName: 'Pawan Kumar',
  hostRole: 'Designer · Semester 3rd · B.Sc. Nursing',
  welcomeMessage:
    'Welcome to Karuna College of Nursing. Before clinical rotations and lecture halls take over, join your seniors for one unforgettable night celebrating the incoming Class of 2026–27. Dress to the theme, step onto the red carpet, and claim your evening.',
  dressCodeTitle: 'Midnight Noir, Wine Velvet & Champagne Gold',
  dressCodeDescription:
    'Formal gala attire. Gentlemen in black or charcoal blazers, tailored trousers, or classic bandhgalas. Ladies in midnight black, deep burgundy, or champagne gold evening gowns and sarees.',
  dressCodeColors: ['#111010', '#7A1E2E', '#C89D4C', '#F4EFE6'],
  highlights: [
    '01. Red Carpet Arrival & Polaroid Entry',
    '02. Dress Code Ramp Walk & Style Spotlight',
    '03. Junior Talent Showcase & Acoustic Set',
    '04. Mr. & Ms. Fresher 2026–27 Crowning',
    '05. Royal Dinner Banquet & DJ Afterparty',
  ],
  rsvpDeadline: '10 December 2026',
};

export const SEMESTER_OPTIONS = ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4', 'Senior / Guest'];
