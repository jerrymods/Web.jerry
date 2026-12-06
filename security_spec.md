# Security Specification & Payload-First TDD

## 1. Data Invariants
1. An `InvitationEvent` at `/invitations/{inviteId}` contains strictly non-sensitive event details (no emails or private credentials) and is owned by `ownerId == request.auth.uid`.
2. Any `GuestRsvp` at `/invitations/{inviteId}/rsvps/{rsvpId}` must bind `inviteId` to the parent `{inviteId}`, initialize `checkedIn: false`, and use `request.time` for `createdAt`.
3. Public guests may `get` an invitation and `create` a validated RSVP, but may NEVER `list`, `get`, `update`, or `delete` other students' RSVPs.
4. Only the authenticated, email-verified event owner (`isEventOwner(inviteId)`) or bootstrapped admin (`isAdmin()`) may `list`, `get`, `update` (`checkedIn` / `status`), or `delete` RSVPs.

## 2. Dirty Dozen Adversarial Payloads
1. **Unauthenticated Invitation Tampering**: Unauthenticated `update` on `/invitations/karuna-nursing-2026` -> `PERMISSION_DENIED`.
2. **Owner Hijack**: Authenticated non-owner attempts `update` changing `ownerId` -> `PERMISSION_DENIED`.
3. **Shadow Field Injection on RSVP**: Guest `create` RSVP with extra key `isAdmin: true` -> `PERMISSION_DENIED`.
4. **Pre-Checked-In Spoofing**: Guest `create` RSVP with `checkedIn: true` -> `PERMISSION_DENIED`.
5. **Cross-Event Parent Mismatch**: Guest `create` under `/invitations/karuna-nursing-2026/rsvps/r1` with `inviteId: "other-event"` -> `PERMISSION_DENIED`.
6. **Public RSVP Scraping**: Unauthenticated `list` on `/invitations/karuna-nursing-2026/rsvps` -> `PERMISSION_DENIED`.
7. **Non-Owner RSVP Listing**: Signed-in non-owner user attempts `list` on `/invitations/karuna-nursing-2026/rsvps` -> `PERMISSION_DENIED`.
8. **Timestamp Forgery**: Client attempts `create` RSVP with backdated `createdAt` instead of server `request.time` -> `PERMISSION_DENIED`.
9. **Resource Exhaustion / Oversized String**: Client attempts `create` RSVP with `guestName` of 5,000 chars or `inviteId` of 500 chars -> `PERMISSION_DENIED`.
10. **Array Flood on Dress Code Colors**: Owner attempts `update` with `dressCodeColors` list of 20 items -> `PERMISSION_DENIED`.
11. **Unverified Email Spoofing**: Signed-in user with `email_verified: false` claiming admin email attempts `list` -> `PERMISSION_DENIED`.
12. **Status Enumeration Bypass**: Guest attempts `create` RSVP with invalid `status: "vip_hacked"` -> `PERMISSION_DENIED`.
