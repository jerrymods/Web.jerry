import { relations } from 'drizzle-orm';
import { boolean, jsonb, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const invitations = pgTable('invitations', {
  id: text('id').primaryKey(),
  ownerId: text('owner_id').notNull(),
  collegeName: text('college_name').notNull(),
  eventTitle: text('event_title').notNull(),
  eventSubtitle: text('event_subtitle').notNull().default(''),
  courseName: text('course_name').notNull(),
  academicYear: text('academic_year').notNull(),
  defaultSemester: text('default_semester').notNull(),
  eventDate: text('event_date').notNull(),
  eventTime: text('event_time').notNull(),
  venue: text('venue').notNull(),
  hostName: text('host_name').notNull(),
  hostRole: text('host_role').notNull().default(''),
  welcomeMessage: text('welcome_message').notNull().default(''),
  dressCodeTitle: text('dress_code_title').notNull(),
  dressCodeDescription: text('dress_code_description').notNull().default(''),
  dressCodeColors: jsonb('dress_code_colors').$type<string[]>().notNull(),
  highlights: jsonb('highlights').$type<string[]>().notNull(),
  rsvpDeadline: text('rsvp_deadline').notNull().default(''),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const rsvps = pgTable('rsvps', {
  id: text('id').primaryKey(),
  inviteId: text('invite_id').notNull(),
  guestName: text('guest_name').notNull(),
  semester: text('semester').notNull(),
  course: text('course').notNull(),
  batchYear: text('batch_year').notNull(),
  status: text('status').notNull(),
  outfitVibe: text('outfit_vibe').notNull().default(''),
  songRequest: text('song_request').notNull().default(''),
  noteToSeniors: text('note_to_seniors').notNull().default(''),
  checkedIn: boolean('checked_in').notNull().default(false),
  passCode: text('pass_code').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const invitationsRelations = relations(invitations, ({ many }) => ({
  rsvps: many(rsvps),
}));

export const rsvpsRelations = relations(rsvps, ({ one }) => ({
  invitation: one(invitations, {
    fields: [rsvps.inviteId],
    references: [invitations.id],
  }),
}));
