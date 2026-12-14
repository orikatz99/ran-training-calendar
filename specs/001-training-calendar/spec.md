# Feature Specification: Team Training Calendar

**Feature Branch**: `001-training-calendar`
**Created**: 2026-12-14
**Status**: Draft
**Input**: User description: "Build a training calendar for the girls' basketball team that Ran coaches. Players open a shared WhatsApp link to view the schedule without signing in. Hebrew, right-to-left, phones and desktop. Public month calendar with marked training days and per-day session lists; coach sign-in ("כניסת מאמן") for Ran's single pre-created account to add, edit, and delete sessions; only Ran's account may write, enforced by the database."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Player views the schedule without signing in (Priority: P1)

A player taps the calendar link shared in the team's WhatsApp group. The page opens
straight to the current month, in Hebrew and right-to-left, with training days marked.
She taps a marked day and a day window (modal) opens over the calendar, which stays
visible behind a dimmed, blurred backdrop. The window shows the selected date and that
day's sessions, earliest first, each showing start time, venue, and training type
(plus end time and note when Ran entered them). She closes it with the X button, by
tapping the backdrop, or with Escape, and is back on the same month. She can move to
the next or previous month to see what's coming or what happened.

**Why this priority**: This is the reason the calendar exists. Even with sessions
entered by hand into storage, a readable public calendar already replaces scattered
WhatsApp messages.

**Independent Test**: With sample sessions already stored, open the link in a private
browser window on a phone and on a desktop. Without signing in, confirm the current
month shows, training days are marked, and tapping a day opens the day modal with its
sessions listed correctly.

**Acceptance Scenarios**:

1. **Given** a visitor who is not signed in and has never visited before, **When** she
   opens the shared link, **Then** the calendar shows the current month (in Israel
   time), in Hebrew and right-to-left, with no sign-in prompt blocking the view.
2. **Given** the current month has sessions on the 3rd and 17th, **When** the calendar
   loads, **Then** the 3rd and 17th are visibly marked and other days are not.
3. **Given** the calendar is showing December, **When** the visitor goes to the next
   month and then back twice, **Then** she sees January, then December, then November,
   each with its own training days marked.
4. **Given** a date has three sessions starting at 18:30, 16:00, and 17:15, **When**
   the visitor selects that date, **Then** a day modal opens over the calendar showing
   the selected date and all three sessions in the order 16:00, 17:15, 18:30, each
   with its start time, venue, and training type.
5. **Given** a session with an end time and a note, and another without either,
   **When** the visitor views their date, **Then** the first shows its end time and
   note, and the second shows only the required fields with no empty placeholders.
6. **Given** a date with no sessions, **When** the visitor selects it, **Then** the day
   modal opens showing the selected date and the message "אין אימונים בתאריך הזה".
7. **Given** the visitor's device is set to a time zone other than Israel's, **When**
   she views a session stored for 18:00 Israel time, **Then** it is shown as 18:00 on
   the same Israeli calendar date.
8. **Given** the day modal is open on a phone or a desktop, **When** the visitor looks
   behind it, **Then** the month calendar is still visible behind a dimmed, blurred
   backdrop.
9. **Given** the visitor has navigated to March and opened the day modal for 10 March,
   **When** she closes it by (a) the X button, (b) clicking or tapping the backdrop,
   or (c) pressing Escape, **Then** the modal closes in each case and the calendar
   still shows March.

---

### User Story 2 - Ran signs in and manages sessions (Priority: P2)

Ran taps "כניסת מאמן" at the top of the page and signs in with the account prepared for
him. While signed in he sees editing controls inside the day modal: he selects a date
and adds a session,
typing the venue and training type freely (e.g., "אימון כדורסל", "אימון כושר",
"אימון קליעות"). He can open an existing session to change any of its details or
delete it. When he saves, the change appears on the public calendar at the same link.

**Why this priority**: Without it Ran cannot keep the calendar current, but the public
view (P1) can be demonstrated and tested first with pre-loaded sessions.

**Independent Test**: Sign in as Ran, add a session, edit it, and delete another; after
each step, open the link in a separate signed-out window and confirm the public view
matches.

**Acceptance Scenarios**:

1. **Given** a signed-out visitor, **When** she looks at the top of the page, **Then**
   she sees a "כניסת מאמן" button and no add, edit, or delete controls.
2. **Given** Ran is on the sign-in screen, **When** he enters his correct credentials,
   **Then** he is signed in, and the day modal shows the add, edit, and delete controls
   whenever he opens a date.
3. **Given** Ran enters wrong credentials, **When** he submits, **Then** he stays signed
   out and sees a Hebrew error message; no sign-up option is offered anywhere.
4. **Given** Ran is signed in and has opened the day modal for 20 December, **When** he
   adds a session with start time 17:00, venue "אולם בית ספר", and training type
   "אימון קליעות" and saves, **Then** the session appears in the day modal's list and
   20 December is marked on the calendar.
5. **Given** Ran is signed in and a session on 20 December has venue "אולם בית ספר",
   **When** he edits the venue to "אולם העירוני", changes the start time to 18:00, and
   saves, **Then** the updated session is shown in place of the old one, re-ordered by
   its new start time, and a signed-out visitor opening the shared link sees the same
   updated details.
6. **Given** Ran is signed in, **When** he tries to save a session with no start time,
   venue, or training type, or with an end time that is not after the start time,
   **Then** the save is refused with a Hebrew message naming the problem and nothing
   is stored.
7. **Given** Ran is signed in and a date has one session, **When** he deletes it and
   confirms, **Then** it disappears from the day modal's list, the modal shows
   "אין אימונים בתאריך הזה", and the date is no longer marked on the calendar.
8. **Given** Ran is signed in, **When** he signs out, **Then** the editing controls
   disappear and the "כניסת מאמן" button returns.

---

### User Story 3 - Only Ran's account can change the schedule (Priority: P1)

The calendar link is shared widely, so the schedule must not be changeable by anyone
other than Ran, even by someone who bypasses the page and sends requests directly to
the data store.

**Why this priority**: A schedule anyone can tamper with is worse than no schedule.
This protection is a constitutional requirement (Principle II) and ships with v1.

**Independent Test**: Using direct requests to the data store (not the page), attempt
to create, update, and delete sessions as a signed-out visitor and as a signed-in
account that is not Ran's; confirm every attempt is rejected and the stored sessions
are unchanged. Repeat as Ran and confirm the same operations succeed.

**Acceptance Scenarios**:

1. **Given** a signed-out visitor, **When** she sends a request directly to the data
   store to create a session, **Then** the request is rejected and no session is added.
2. **Given** a signed-out visitor, **When** she sends direct requests to update or
   delete an existing session, **Then** both are rejected and the session is unchanged.
3. **Given** a signed-in account that is not Ran's, **When** it sends requests to
   create, update, or delete a session, **Then** each request is rejected and the
   stored sessions are unchanged.
4. **Given** a signed-out visitor or a non-Ran account, **When** it reads sessions,
   **Then** the read succeeds (reading is public).
5. **Given** Ran is signed in, **When** he sends the same create, update, and delete
   requests, **Then** they succeed.

---

### Edge Cases

- A session late in the evening Israel time (e.g., 23:30) must stay on its Israeli date
  for viewers in any device time zone.
- Months spanning a daylight-saving change must still show the times Ran entered.
- A day with many sessions must remain readable on a phone screen (the list scrolls
  inside the day modal, the X button stays reachable, and the page behind does not
  scroll).
- Pressing Escape or clicking the backdrop while Ran's add/edit form is open closes
  only the topmost window, never silently discarding a save in progress.
- Long free-text venue, training type, or note values must wrap within the screen
  width and not break the layout.
- If sessions cannot be loaded (e.g., no connection), the visitor sees a Hebrew error
  message instead of an empty calendar that looks like "no training".
- If Ran's sign-in session expires while editing, a save is refused with a Hebrew
  message asking him to sign in again; nothing is half-saved.
- Mixed Hebrew and Latin/digit text in free-text fields (e.g., "אולם 2B") displays in
  the correct reading order.

## Requirements *(mandatory)*

### Functional Requirements

**Public calendar**

- **FR-001**: The entire interface, including messages and button labels, MUST be in
  Hebrew and laid out right-to-left.
- **FR-002**: The interface MUST be usable on phone screens (from 360px wide) and on
  desktop screens, for viewing and for Ran's editing controls.
- **FR-003**: Anyone with the link MUST be able to view the calendar and all sessions
  without signing in or registering.
- **FR-004**: The calendar MUST open on the current month, determined in Israel time
  (Asia/Jerusalem), and MUST let users move to the previous and next months.
- **FR-005**: Days that have at least one session MUST be visibly marked in the month
  view.
- **FR-006**: Selecting a date MUST open a day modal over the calendar, on both phones
  and desktop, showing the selected date and all sessions on that date ordered by
  start time (earliest first). A date with no sessions MUST show
  "אין אימונים בתאריך הזה".
- **FR-006a**: While the day modal is open, the calendar MUST stay visible behind a
  dimmed, blurred backdrop.
- **FR-006b**: The day modal MUST close via an X button, a click/tap on the backdrop,
  or the Escape key. Closing MUST leave the calendar on the same month.
- **FR-007**: Each session displayed MUST show start time, venue, and training type,
  and MUST show end time and note when present.
- **FR-008**: All dates and times MUST be stored and displayed in Israel time
  (Asia/Jerusalem), regardless of the viewer's device time zone.
- **FR-009**: Saved changes MUST be visible at the same shared link the next time the
  page is opened or refreshed.

**Coach access**

- **FR-010**: A "כניסת מאמן" button MUST appear at the top of the page for signed-out
  users. The exact label, in logical (typing) order, is the letters
  כ־נ־י־ס־ת, a space, then מ־א־מ־ן (U+05DB U+05E0 U+05D9 U+05E1 U+05EA U+0020
  U+05DE U+05D0 U+05DE U+05DF). Some terminals draw Hebrew left-to-right, so it may
  look reversed there; the browser renders it correctly under `dir="rtl"`.
- **FR-011**: The system MUST support exactly one coach account (Ran's), created in
  advance outside the app; there MUST be no public registration.
- **FR-012**: Signed in as Ran, the user MUST be able to add a session to the date
  shown in the day modal, edit any field of an existing session (including its date), and delete a
  session after confirming.
- **FR-013**: Venue and training type MUST be free-text fields; start time, venue, and
  training type MUST be required; end time and note MUST be optional; if an end time is
  given it MUST be later than the start time on the same date.
- **FR-014**: Ran MUST be able to sign out, after which editing controls are hidden.
- **FR-015**: Editing controls MUST NOT be shown to signed-out visitors.

**Write protection**

- **FR-016**: The data store itself MUST enforce that only Ran's account can create,
  update, or delete sessions; requests from signed-out visitors or any other account
  MUST be rejected even when sent directly, bypassing the interface.
- **FR-017**: Reading sessions MUST be allowed for everyone, signed in or not.

### Key Entities

- **Training Session**: One scheduled practice. Attributes: date (Israel calendar
  date), start time (required), end time (optional, after start time), venue (required
  free text), training type (required free text), note (optional free text).
- **Coach Account**: Ran's single pre-created account; the only identity allowed to
  create, update, or delete training sessions.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A player opening the shared link on a phone sees the current month's
  schedule within 3 seconds on a typical mobile connection, without any sign-in step.
- **SC-002**: A player can see the sessions for any day in the current or next month
  in 2 taps or fewer after opening the link, and get back to the calendar in 1 action
  (X, backdrop, or Escape).
- **SC-003**: Ran can add a new session in under 1 minute from the signed-in calendar.
- **SC-004**: 100% of direct create, update, and delete attempts by signed-out visitors
  or non-Ran accounts are rejected, with the stored schedule unchanged.
- **SC-005**: A change Ran saves is visible to a signed-out visitor on the shared link
  after a page refresh, with no other action required.
- **SC-006**: All screens pass a visual check at 360px and at desktop width in
  right-to-left layout, with no horizontally overflowing or overlapping content.

## Assumptions

- Ran signs in with an email and password set up for him in advance; password reset
  is handled by the project maintainer, not by the app, in v1.
- Weeks in the month view start on Sunday, as is standard in Israel.
- On first load today's date (Israel time) is highlighted in the calendar, but no day
  modal opens until the visitor selects a date.
- Ran's add/edit form opens on top of the day modal. Closing the form returns him to
  the day modal for the same date.
- Past sessions remain visible; there is no automatic deletion.
- Sessions do not cross midnight; each belongs to a single date.
- Recurring sessions, player accounts, attendance, notifications, multiple teams, and
  live auto-refresh without reloading are out of scope for v1 (per the constitution's
  small-scope principle).
- The team's schedule is not sensitive: making all session details publicly readable
  via the link is acceptable.
