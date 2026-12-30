# life27

A year planner and tracker: daily plan with check-offs, month calendar, work go-lives, budget and savings goals.
One codebase (Expo / React Native) runs as a website, a home-screen web app, and on iOS/Android.

**Live:** https://shimsdebims.github.io/life27/

## Run it on your laptop

```bash
git clone https://github.com/shimsdebims/life27
cd life27
npm install
npm run web        # opens http://localhost:8081 in the browser
code .             # open in VS Code
```

Edit any file and the browser reloads. Push to `main` and GitHub Actions rebuilds the live site (about 2 minutes).

## Where your data lives

Nothing personal is in this repo (it's public). Your plan and logs live in **your own Google Sheet**:

1. Blank Google Sheet → Extensions → Apps Script → paste `apps-script/Code.gs` (or your private copy with your plan already in it).
2. Set `TOKEN`, run `setup()` once, then Deploy → New deployment → Web app (Execute as: Me, Who has access: Anyone).
3. In the app, paste the `/exec` URL and the token. Do this once per device.

The app works offline and syncs when it can. Tabs in the Sheet: Days, Records, Projects, Config, Deleted.

## Code map

```
App.js                      shell: tabs, view switcher (All/Work/Projects/Health/Personal), sidebar on wide screens
src/core/config.js          TEMPLATE config + mergeConfig. Your real plan comes from the Sheet's Config tab.
src/core/plan.js            pure logic: budgets, planned items per day, streaks, fund targets, phases
src/core/store.js           offline-first state (AsyncStorage) + sync queue to the Sheet
src/core/ui.js              theme + small components
src/features/today|calendar|budget|money|connect|plan   one folder per screen
apps-script/Code.gs         the Sheet backend
scripts/pwa.js              adds the home-screen manifest to the web build
```

To add a feature: add a folder in `src/features/`, add a tab in `App.js`. To change the plan (categories, funds, recurring items, hobbies), edit the Config row in the Sheet or use the Money screen.

## Install on your phone

Open the live URL in Safari → Share → Add to Home Screen. It opens full screen like an app.
