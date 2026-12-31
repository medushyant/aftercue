# Aftercue

[Open the live tracker](https://medushyant.github.io/aftercue/)

A release desk for a small film and music studio. The next premiere gets the big cover. Everything else stays in a compact list with dates, progress and status, or on a monthly calendar.

### Try it in a minute

1. Open **Blue Hour** and copy the handoff. Only the promo clip is missing.
2. Check **Promo clip** and save. The release moves from In review to Scheduled.
3. Switch to **Calendar** and add a release near another time slot to see the conflict warning. Download an iCalendar file to take the schedule with you.

The ten fictional examples start relative to your first visit. Times display in your local zone and export in UTC. An unconfirmed release becomes Overdue when its time passes. Confirm publication manually to mark it Released.

### Run locally

Use Node.js 24 or later and npm.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Run `npm test` for the model tests, then `npm run build` and `npm run preview` to check the production bundle. GitHub Pages serves the contents of `dist/` from the gh-pages branch.

### Scope

This is a single-browser tool. Changes persist in local storage when available. There is no account, server sync or automatic publishing. Calendar downloads are snapshots. The next step would be shared checklists with an owner for each task.

Built with React, TypeScript, Vite, Lucide, DM Sans and Space Grotesk. OpenAI Codex assisted with design, implementation and tests. OpenAI image generation produced the cover artwork.
