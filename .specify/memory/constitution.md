<!--
Sync Impact Report
- Version change: (template) → 1.0.0
- Principles defined (3, user-specified count; template's 5 slots reduced to 3):
  - I. Hebrew, RTL & Responsive UI
  - II. Public Read, Coach-Only Write (Database-Enforced)
  - III. Small Scope, Spec-Driven Delivery
- Added sections: Scope & Constraints, Development Workflow, Governance
- Removed sections: Principles 4 and 5 template slots (not needed)
- Templates:
  - ✅ .specify/templates/plan-template.md (Constitution Check derives gates from this file; no edit needed)
  - ✅ .specify/templates/spec-template.md (no conflicting constraints)
  - ✅ .specify/templates/tasks-template.md (no principle-driven task types to add/remove)
  - ✅ .specify/templates/commands/*.md (directory not present; nothing to check)
- Deferred TODOs: none
-->

# Ran's Basketball Training Calendar Constitution

## Core Principles

### I. Hebrew, RTL & Responsive UI

- All user-facing text MUST be in Hebrew, and every page MUST render right-to-left
  (`lang="he"`, `dir="rtl"`), including dates, times, forms, and error messages.
- The layout MUST be responsive: the calendar, session details, and coach editing
  controls MUST be fully usable on phone screens (from 360px wide) and on desktop.
- No feature is done until it has been checked in RTL on both a phone-size and a
  desktop-size viewport.

**Rationale**: The team and coach are Hebrew speakers who mostly check the schedule
on their phones; Ran edits from whichever device is at hand.

### II. Public Read, Coach-Only Write (Database-Enforced)

- Anyone with the link MUST be able to view the schedule without signing in.
- Only Ran's account MAY create, update, or delete training sessions.
- These rules MUST be enforced at the database level (e.g., row-level security
  policies), not only by hiding buttons in the UI. A request made directly to the
  database with an anonymous or non-Ran identity MUST be rejected for any write.
- Secrets with elevated privileges (service keys, admin credentials) MUST NOT be
  shipped to the browser.

**Rationale**: The link will be shared freely with players and parents; the
schedule's integrity must not depend on client code behaving correctly.

### III. Small Scope, Spec-Driven Delivery

- The first version MUST be small enough to build in a few hours. Features not
  required by the approved specification are out of scope for v1.
- Work MUST follow the approved specification. Application code MUST NOT be
  written until the plan and the task list have both been explicitly approved.
- Prefer the simplest workable technology and the fewest moving parts; any added
  complexity MUST be justified in the plan's Complexity Tracking table.

**Rationale**: A small, approved scope keeps the project finishable and prevents
building things nobody asked for.

## Scope & Constraints

- v1 covers: viewing training sessions in a calendar, viewing a session's details,
  and Ran creating, editing, and deleting sessions.
- Player accounts, attendance tracking, notifications, and multi-team support are
  out of scope for v1 unless the approved specification says otherwise.

## Development Workflow

1. Specification (`/speckit-specify`) → approved by the user.
2. Plan (`/speckit-plan`) → MUST pass the Constitution Check and be approved.
3. Tasks (`/speckit-tasks`) → approved by the user.
4. Only then implementation (`/speckit-implement`).

Each gate requires explicit user approval before moving on.

## Governance

- This constitution supersedes other project practices. Every plan MUST include a
  Constitution Check against Principles I–III, and any violation MUST be justified
  or removed.
- Amendments are made via `/speckit-constitution`, recorded in the Sync Impact
  Report, and approved by the user.
- Versioning follows semantic versioning: MAJOR for removing or redefining a
  principle, MINOR for adding a principle or section, PATCH for clarifications.

**Version**: 1.0.0 | **Ratified**: 2026-12-14 | **Last Amended**: 2026-12-14
