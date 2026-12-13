# ShiftMate

**Plan. Manage. Work Better.**

ShiftMate is a mobile-first workforce scheduling prototype. It is designed to help small teams organise weekly rosters and make shift planning easier.

## Current features
- Responsive landing page and product overview
- Team member creation
- Weekly roster with previous / current / next week navigation
- Shift creation with employee, date, start/end time and role
- Planned-hours summary
- Local device storage for this demo
- Lightweight animations with reduced-motion accessibility support
- Installable web-app manifest and basic offline caching

## Run locally
This is a static web app. Open `index.html` in a browser or serve this folder using any static web server.

## Deploy
The repository can be connected to Vercel as a static site. No build command or framework is required; the project root is the output.

## Important limitations
This is a **prototype**, not yet a production workforce system:
- Roster data is saved only in the current browser/device.
- There are no employee or manager accounts.
- There is no company-level data separation or cloud synchronisation.
- Shift-swap requests, approvals, notifications and payroll integrations are not implemented.
- Do not enter confidential employee information or rely on this prototype for official payroll or compliance records.

Before real companies use ShiftMate, it needs secure authentication, a protected database with company-level access controls, server-side validation, backups, audit logs, privacy terms and appropriate security testing.

## Project files
- `index.html` — page structure
- `styles.css` — responsive styling and animations
- `app.js` — interactive roster demo
- `manifest.webmanifest` — installable app metadata
- `sw.js` — basic offline asset caching
- `assets/shiftmate-logo.svg` — app logo

## Licence
All rights reserved unless a licence is added by the project owner.
