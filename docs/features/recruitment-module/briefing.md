# Recruitment Module — Briefing & Current State

_Last updated: 2026-07-23 · branch `feature/recruitment-platform`_

This is the single context doc for the Recruitment module. It replaces the former
plan / tasks / acceptance files and the ~45 backend-needs / frontend-ticket handoff
notes (all merged or obsolete). Read this to get oriented; the code is the source of
truth for details.

---

## 1. What it is

A full ATS (applicant tracking system) built inside the existing `shyfter-app`
(React + Ant Design v4, react-query, axios, i18next, Chart.js). It lives as a new
**Recruitment** area under the **Team** menu and talks to a **separate backend
service** (not the main v3/v4 API).

**Guiding principle:** simple to use. The board + one candidate drawer is the home of
day-to-day recruiting — nearly every candidate action happens from that drawer without
leaving the board.

---

## 2. Where the code lives

| Area | Path |
|---|---|
| Authed module | `src/pages/app/team/recruitment/` |
| Public (candidate-facing) | `src/pages/public/recruitment/` |
| Shared types | `src/types/recruitment/` |
| HTTP wrapper | `src/api/recruitment.ts` |
| Menu entry | `src/pages/app/menus/MenuTeam.tsx` |

Inside the authed module:

- `api/` — one resource file per domain (`jobs`, `applications`, `pipelines`,
  `interviews`, `scorecards`, `scorecardCriteria`, `offers`*, `capturePoints`,
  `emailTemplates`, `automationRules`, `formFields`, `talentPool`, `candidates`,
  `jobTemplates`, `analytics`; `query.ts` = shared query-key helpers).
- `hooks/` — react-query hooks per resource (`useJobs`, `useApplications`,
  `usePipelines`, `useInterviews`, `useScorecards`, `useEmailTemplates`,
  `useAutomationRules`, `useFormFields`, `useTalentPool`, `useJobTemplates`,
  `useAnalytics`, `useCapturePoints`, `useRecruitmentAccess`, + `useDebouncedValue`).
- `pages/` — `pipeline`, `dashboard`, `candidates`, `jobs`, `interviews`,
  `talent-pool`, `analytics`, and `settings/{pipelines,form-builder,email-templates,
  automation,scorecards,job-templates}`.
- `components/` — `CandidateDrawer` (the hub) + `candidate-drawer/` subparts,
  `AccessGate`, primitives (`StageTag`, `SourceTag`, `ConsentBadge`, `EmptyState`,
  `QrPreview`, `Chip`, `KpiCard`, `Panel`, `RichTextEditor`, …), and the modals
  (`ScorecardModal`, `ReferenceModal`, `HireToDepartmentModal`, `ConfirmDelete`, …).
- `RecruitmentLayout.tsx` — sub-nav rail; `index.tsx` — routing + `AccessGate` mount.

_* offers api/hooks were added during wiring even though offers weren't in the static build._

Public side: `PublicRecruitmentLayout`, `capture/` (QR landing + apply),
`careers/` (public job list/detail/apply wizard), `portal/` (candidate self-service),
`interview/` (candidate-facing interview scheduling form), shared `api.ts` +
`DynamicField.tsx` + `useQueryLanguage.ts`.

---

## 3. Architecture conventions

- **Separate API service.** `src/api/recruitment.ts` wraps fetch against
  `REACT_APP_RECRUITMENT_API_URL`. Same staff bearer auth as the main app; returns
  `{ response, status, headers }` and throws on non-2xx (error carries
  `.response`/`.status`). Public endpoints call the same wrapper with no token.
- **Department is a path segment** (`{departmentId}/…`, id from `useAppState()`),
  never auto-injected.
- **Envelopes:** IDs are strings, datetimes ISO-8601, lists are Laravel-paginated
  (`data/links/meta`), single resources `{ data }`.
- **Error handling:** `401` → session expired; `403` → `forbidden_platform`
  (no-access screen) vs `forbidden_department` (department-switch prompt), both handled
  by `AccessGate`; `422` → field errors mapped onto antd form items.
- **Design tokens:** primary green `#00A651`, dark `#273140`, grey `#7f8894`,
  red `#ED6E5D`. Charts use a single calm green, never a rainbow palette.

---

## 4. Feature map (what's built)

Everything below is **implemented and wired to the real API** unless flagged.

**Jobs** — list (filters, bulk publish/close/delete, copy public link), create/edit
drawer with per-language translations, job detail view with applicants table,
job templates (CRUD + duplicate + create-job-from-template).

**Pipeline & candidates** — kanban board (job-scoped, colored stage columns, counts,
cross-column drag-to-move via react-dnd), candidates table (cross-job, filters),
and the **CandidateDrawer** hub backed by one application-profile aggregate call.
Drawer actions: move stage, reject (reason), notes CRUD, tags attach/detach, rate
skills, references CRUD, send ad-hoc email (+ history), scorecards, offers,
activate-to-staff.

**Interviews** — CSS week/month calendar driven by `useInterviews` (no FullCalendar),
schedule/edit modal, reschedule/cancel, `meta.emailSent` surfaced. Interviewer
assignment wired (main-app users, `fullName`). Public candidate-facing interview
scheduling form, localized to the applicant's language.

**Scorecards** — criteria CRUD + drag-reorder in settings; per-criterion 1–5 ratings
+ overall recommendation (`strong_yes`/`yes`/`maybe`/`no`); aggregation panel in the
drawer.

**Offers & onboarding** — create/edit-draft offer, send + status transitions
(draft→sent→accepted/declined/withdrawn, invalid transitions surface 422),
convert-to-employee ("Activate as staff") — idempotent, gated on **hired stage +
accepted offer + phone present + not already added**, generic failure state.

**Capture points (QR)** — CRUD + toggle, real QR fetch (SVG/PNG blob) with
download/print/copy. Public `capture/{slug}` branded landing + apply (multipart,
dynamic fields, consent, neutral confirmation for knockout auto-rejects).

**Communication** — email templates (base + per-language translations),
automation rules (trigger + ordered actions, reconciled on save).

**Talent pool** — list, add (candidate search), remove, attach-to-job.

**Settings** — pipelines & stages (CRUD + reorder), form-fields builder (CRUD +
reorder + options + per-field translations), tags & skills CRUD, email templates,
automation, scorecards, job templates.

**Careers & portal (public)** — careers list/detail/apply wizard; candidate portal
(request-access → authenticate → status, profile edit, document upload, interview
reschedule/cancel, GDPR export/delete). Uses a candidate-portal token, not the staff
bearer.

**Dashboard & analytics** — recruitment dashboard landing (KPI cards, stage funnel,
applications-over-time, upcoming interviews, recent applications) and a jobs analytics
page (date-range KPIs + applications-per-job chart + per-job table).

---

## 5. Routes

| Route | Screen |
|---|---|
| `/app/team/recruitment` | Dashboard (landing) |
| `…/pipeline` | Pipeline board |
| `…/candidates` | Candidate table |
| `…/jobs`, `…/jobs/:jobId` | Jobs list / detail |
| `…/capture-points` | Capture points + QR |
| `…/interviews` | Interview calendar |
| `…/talent-pool` | Talent pool |
| `…/analytics` | Job analytics |
| `…/settings/*` | Pipelines, form builder, email templates, automation, scorecards, job templates |
| `/capture/:slug` (public) | Branded application form |
| `/careers`, `/careers/:id` (public) | Careers page |
| `/portal/*` (public) | Candidate portal |
| public interview form | Candidate-facing interview scheduling |

---

## 6. Gating & open items

**Recruitment is part of the PRO pack** (since 2026-10). Who holds it, and what each one sees:

- **The account holds the `recruitment` feature**: every PRO customer, plus accounts granted it
  in `/super-admin/accounting/account-options` (feature row on the new pricing, marketplace app
  on the old one). `useRecruitmentEnabled()` is true and the module opens.
- **It does not**: the Team menu still shows "Recruitment", with a lock, and the route renders
  `RecruitmentUpsell`. An administrator on the new pricing gets the plan picker
  (`ModalUpgradePlan`), one on the old pricing a mailto to their sales manager (or
  sales@shyfter.co), anyone else "ask an administrator".
- **Per user**, the `manage_recruitment` access flag still decides who works in it.

The recruitment API enforces the same rule (`DepartmentQuery::entitledToRecruitment()` in
shyfter-recruitment): an effective pack means the feature rows, anything else means the
marketplace app (a downgrade leaves that row behind, so it is ignored on the new pricing). Its
403s carry a `code` that `useRecruitmentAccess` reads: `pack_required` (upsell),
`forbidden_platform` (no flag, "contact your administrator"), `forbidden_department`
(department switch).

To see the upsell locally: `REACT_APP_RECRUITMENT_ENABLED=false` (otherwise development always
opens the module).

Still open:

- **`P7-02` (frontend done, blocked on backend):** Pusher badge counts for new
  applications reuse the existing `badges` broadcast on `private-department-{id}`. The
  frontend reads `recruitment.newApplications`; the badge stays hidden until the backend
  adds that field to the `badges` payload.
- `POST api/v4/collaborators/hire` (V4) checks neither the pack nor the app.

Other known caveats (defensive/temporary, grep the code for the note):

- Some list-derived filter options and dashboard/analytics charts are computed from a
  `perPage:100` snapshot, not full history (no server aggregation/date filter yet).
- Auto-translate endpoints (jobs, email templates) are deferred.
- Capture-point job-title lookup is capped at 100 jobs.

---

## 7. Environment

```
REACT_APP_RECRUITMENT_API_URL=http://localhost:8888/api/v1   # separate service
REACT_APP_RECRUITMENT_ENABLED=true                            # forces the module on (dev, staging)
```

---

## 8. History

Built in phases: 0 (foundations) → 1 (full static UI, all screens with mock fixtures)
→ 2–6 (wiring each domain to the real API) → 7 (productionize gating, in progress).
Recent work has focused on the candidate-drawer redesign and the public/scheduling
interview form (styling, localization, interviewer names). See `git log` on this branch
for the fine-grained trail.
