# Operation Kilimanjaro

A phone-first training, nutrition and progress tracker for a Kilimanjaro climb in May 2028. It's a static web app: no build step, no server, no accounts.

## What's inside

- 72-week program on a fixed week: Mon/Wed/Fri strength (45 min max), Tue/Thu zone 2 for 30 min, Sat ruck, Sun rest, plus deloads, taper and trek week
- Optional daily SweatHouz contrast therapy log (1 hr), counted in the weekly debrief and trends
- Travel mode with hotel bike and room bodyweight sessions
- Meals beside supplements by morning, afternoon and evening
- Weekly check-in (weight, waist, body fat, VO2 max, resting HR, HRV, average sleep score, average stress score)
- End-of-week debrief with load progression suggestions and stagnation signals
- Backup and restore through a file you can save to iCloud Drive

## Files

| Path | Purpose |
| --- | --- |
| `index.html` | App shell |
| `styles.css` | Military HUD theme |
| `app.js` | All app logic |
| `data/program.json` | The 72-week program, nutrition model and checkpoints |
| `tools/generate_program.py` | Regenerates `data/program.json` |
| `sw.js`, `manifest.webmanifest`, `icons/` | Offline support and Home Screen install |
| `.github/workflows/pages.yml` | Deploys to GitHub Pages on every push to `main` |

## Deploy on GitHub Pages

1. Create a new repository on GitHub, for example `kilimanjaro-tracker`.
2. Push this folder to the `main` branch:

   ```bash
   git init
   git add .
   git commit -m "Add Kilimanjaro tracker"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/kilimanjaro-tracker.git
   git push -u origin main
   ```

3. In the repository, open Settings, then Pages, and set Source to GitHub Actions.
   No workflow file? Set Source to Deploy from a branch, choose `main` and `/ (root)` instead. This also works if you upload files in the GitHub web editor on a phone, where hidden folders like `.github` are skipped.
4. Wait for the Deploy to GitHub Pages action to finish. Your app is at `https://YOUR-USERNAME.github.io/kilimanjaro-tracker/`.

Private repositories need a paid GitHub plan to use Pages. Your logs never go to GitHub either way. Only the program file is in the repo.

## Install on your iPhone

1. Open the Pages URL in Safari.
2. Tap Share, then Add to Home Screen.
3. Launch it from the Home Screen icon. It runs full screen and works offline.

## Your data and backups

Logs are stored in your phone's browser storage, on that device only. Back them up weekly:

1. Open the Intel tab and tap Save backup file.
2. In the share sheet, choose Save to Files, then iCloud Drive.
3. To restore, tap Choose backup file to restore and pick the file.

If saving a file is blocked, use Copy backup text and paste it into Notes. The Home Screen app and Safari keep separate storage, so use one of them consistently or restore from a backup when you switch.

## Customize

- Move the schedule: edit `START` in `tools/generate_program.py` (a Monday) and the matching `START` and `TREK` dates near the top of `app.js`, then run:

  ```bash
  python3 tools/generate_program.py
  ```

- Change meals and supplements: edit the `MEALS` and `SUPS` lists in `app.js`.
- Change workouts: edit the `STRENGTH` templates in `tools/generate_program.py`. The script checks that each session stays within 45 minutes, then regenerate.
- Change calories and macros: edit `MULT` and `surplus()` in `tools/generate_program.py`, then regenerate.
- After changing cached files, bump `CACHE` in `sw.js` (for example `kili28-v3`) so phones pick up the update.

## Notes

This is a training plan, not medical advice. Check labs, altitude medication and travel vaccines with your doctor before the trek.
