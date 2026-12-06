import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  createGuestRsvp,
  deleteRsvpById,
  getInvitationById,
  listRsvpsByInviteId,
  updateRsvpById,
  upsertInvitation,
} from './src/db/invitations.ts';
import { requireAdmin, requireAuth } from './src/middleware/auth.ts';
import type { AuthRequest } from './src/middleware/auth.ts';
import type { RsvpStatus } from './src/types/event.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '256kb' }));

  app.use((_req, res, next) => {
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Public student route: read invitation details
  app.get('/api/invitations/:inviteId', async (req, res) => {
    try {
      const result = await getInvitationById(String(req.params.inviteId || ''));
      res.json(result);
    } catch (error) {
      console.error('GET /api/invitations error:', error);
      res.status(500).json({ error: 'Failed to load invitation details.' });
    }
  });

  // Public student route: submit registration / RSVP without login
  app.post('/api/invitations/:inviteId/rsvps', async (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const guestName = typeof body.guestName === 'string' ? body.guestName.trim() : '';
      if (!guestName) {
        res.status(400).json({ error: 'Student name is required.' });
        return;
      }

      const rawStatus = typeof body.status === 'string' ? body.status : 'attending';
      const status: RsvpStatus =
        rawStatus === 'maybe' || rawStatus === 'declined' ? rawStatus : 'attending';

      const rsvp = await createGuestRsvp(String(req.params.inviteId || ''), {
        guestName,
        semester: typeof body.semester === 'string' ? body.semester : 'Sem 1',
        course: typeof body.course === 'string' ? body.course : 'B.Sc. Nursing',
        batchYear: typeof body.batchYear === 'string' ? body.batchYear : '2026–27',
        status,
        outfitVibe: typeof body.outfitVibe === 'string' ? body.outfitVibe : '',
        songRequest: typeof body.songRequest === 'string' ? body.songRequest : '',
        noteToSeniors: typeof body.noteToSeniors === 'string' ? body.noteToSeniors : '',
      });

      res.status(201).json({ rsvp });
    } catch (error) {
      console.error('POST /api/invitations/:inviteId/rsvps error:', error);
      res.status(500).json({ error: 'Could not save student registration.' });
    }
  });

  // Protected host route: publish or update invitation details
  app.put(
    '/api/invitations/:inviteId',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const body = (req.body ?? {}) as Record<string, unknown>;
        const event = await upsertInvitation(
          String(req.params.inviteId || ''),
          body,
          req.user!.uid
        );
        res.json({ event });
      } catch (error) {
        console.error('PUT /api/invitations error:', error);
        res.status(500).json({ error: 'Failed to save invitation details.' });
      }
    }
  );

  // Protected host route: list registered students & RSVPs
  app.get(
    '/api/invitations/:inviteId/rsvps',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const rows = await listRsvpsByInviteId(String(req.params.inviteId || ''));
        res.json({ rsvps: rows });
      } catch (error) {
        console.error('GET /api/invitations/:inviteId/rsvps error:', error);
        res.status(500).json({ error: 'Failed to load student registrations.' });
      }
    }
  );

  // Protected host route: update student check-in or RSVP status
  app.patch(
    '/api/invitations/:inviteId/rsvps/:rsvpId',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const body = (req.body ?? {}) as Record<string, unknown>;
        const updates: { checkedIn?: boolean; status?: RsvpStatus } = {};
        if (typeof body.checkedIn === 'boolean') {
          updates.checkedIn = body.checkedIn;
        }
        if (
          body.status === 'attending' ||
          body.status === 'maybe' ||
          body.status === 'declined'
        ) {
          updates.status = body.status;
        }

        const updated = await updateRsvpById(
          String(req.params.inviteId || ''),
          String(req.params.rsvpId || ''),
          updates
        );

        if (!updated) {
          res.status(404).json({ error: 'Registration not found.' });
          return;
        }
        res.json({ rsvp: updated });
      } catch (error) {
        console.error('PATCH /api/invitations/:inviteId/rsvps/:rsvpId error:', error);
        res.status(500).json({ error: 'Failed to update registration.' });
      }
    }
  );

  // Protected host route: delete student registration
  app.delete(
    '/api/invitations/:inviteId/rsvps/:rsvpId',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const removed = await deleteRsvpById(
          String(req.params.inviteId || ''),
          String(req.params.rsvpId || '')
        );
        if (!removed) {
          res.status(404).json({ error: 'Registration not found.' });
          return;
        }
        res.json({ ok: true });
      } catch (error) {
        console.error('DELETE /api/invitations/:inviteId/rsvps/:rsvpId error:', error);
        res.status(500).json({ error: 'Failed to delete registration.' });
      }
    }
  );

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
