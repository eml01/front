# Shyfter - Frontend

The application uses Create React with React version 17.0.1.
Node version 16

## Main libraries/tools

We use React with TypeScript for our frontend codebase.
We use Ant Design as React UI library.
We use Fontello as an icons generator that allow to manage icons easier.
We use React i18next for translations. The translations are located in `public/locales`.
We use i18n Manager for managing the translations.
We use Prettier as code formatter.
We use ESLint for identifying and reporting on patterns found in ECMAScript/JavaScript code.

## Branches

The main branches are:

- dev: Development branch, connected to the staging api (copy of https://staging-v3-app.shyfter.co)
- prod: Production branch, connected to the production api (copy of https://v3-app.shyfter.co)

All other branches are feature branches and should not be used for test purposes!

## How to run it locally?

1. Clone the repository (make sure you have the right access in the repository settings)

### `git clone git@github.com:shyfter-co/frontend.git`

2. Install NodeJS version 16

The best is to use NVM to manage multiple versions of NodeJS on your computer.

### `nvm use 16`

3. Install all node modules (inside the root directory, where the package.json is located)

### `npm install`

6. Run the app in development mode (uses Docker under the hood)

### `npm run dev`

Your local frontend is accessible!
Open http://localhost:3000 to view it in the browser.

## Product analytics (PostHog)

PostHog answers what GA4 structurally cannot: which role does what, what happens inside a screen
when the URL does not change, and how usage splits per customer account. GA4 and GTM are untouched
and keep running in parallel.

### Enabling it locally

Analytics is off unless `REACT_APP_POSTHOG_KEY` is set. Without it the SDK never loads, no request
leaves the browser and every analytics call is a silent no-op, which is the intended state for a
local build. To switch it on, take the key from Doppler (project `web`) and set both variables:

```
REACT_APP_POSTHOG_KEY=phc_...
REACT_APP_POSTHOG_HOST=https://eu.i.posthog.com
```

Staging and production send to the **same** PostHog project, `Shyfter Production` on the EU cloud,
because the plan allows a single one. So every event carries an `environment` property, derived
from the hostname: `production`, `staging`, `local` or `other`. Filter on it before reading any
number, otherwise staging traffic inflates the production figures.

Two things are deliberately off: **session replay**, because it films screens holding our
customers' employee data and needs its own compliance work first, and **any tracking while
impersonating**. The impersonation token is checked before init and again before every event, so a
support session never lands in a customer's data.

### Reading role and account correctly

Break down by the **event** properties `role` and `account_id`, not by the person properties of the
same name.

The same person can be ADMIN on one account, HR on another and plain USER on a third. Person
properties hold a single current value, so the profile only ever shows the last department they
looked at, and a role change silently rewrites what their past looks like. The whole person profile
is really "last department seen": `account_id`, `department_id`, `account_type`, `country_code`,
`clockings_enabled` and `account_created_at` all share that caveat.

The event properties are frozen at the moment of the event, which is what any honest breakdown by
role or by customer needs.

### Adding an event

Everything goes through `src/lib/posthog.ts`. Nothing else imports `posthog-js`, so the kill switch
and the guard rails stay in one place.

```ts
import { track } from '@/lib/posthog';

track('shift_template_applied', { source: 'HEADER' });
```

Conventions, and they matter more than they look:

- Event names in `snake_case`, object then verb in the past participle: `collaborator_tab_viewed`,
  `schedule_view_changed`.
- Enum values are the technical constants in uppercase (`COUNTERS`, `WEEK`). **Never a translated
  label.** The app runs in four languages and a label would split one event into four.
- No personal data. Not the email, the name, the phone, the address, nor the id of the collaborator
  being looked at. If an analysis really needs an attribute, it gets discussed and the record of
  processing activities gets updated.

New route in the app? Add it to the table in `src/lib/screenName.ts` and to the fixtures in
`src/lib/screenName.test.ts`, otherwise the screen lands in the `Autre:` bucket.

```
CI=true npx craco test --testPathPattern screenName
```
