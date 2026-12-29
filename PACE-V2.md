# Pace • daily planning and IMS import

This update targets the existing Next.js Pace project. It uses your existing Supabase tables, service key, Calendar credentials and login. It needs no new SQL or npm packages. Your personal HTML file and secrets are excluded.

## Install on macOS

Download Pace-V2.zip without auto-extracting. Run the following one block at a time. If git status lists local edits, commit or back them up before extracting. Do not commit .env.local.

    cd ~/Desktop/pace
    git status --short
    git pull --ff-only origin main

With a clean working tree and the main branch checked out:

    unzip -o ~/Downloads/Pace-V2.zip
    node test-pace-v2.mjs
    node test-calendar.mjs
    npm run build

Use npm run dev for a local preview. The version on your Mac and production use the same database. Importing a real lesson saves it to your account. You can also retest the original December sample without writing anything by running:

    node test-pace-v2.mjs "/path/to/IMS Vadodara 27CA03 schedule.html"

## Enable automatic scheduling

Generate a fresh secret directly to the Mac clipboard:

    openssl rand -hex 32 | tr -d '\n' | pbcopy

Vercel → pace-cat-planner → Settings → Environment Variables. Add CRON_SECRET for Production, paste the value, and save. Choose Sensitive if offered. Keep PACE_TOKEN_KEY unchanged. Never put the secret in a public variable or share it. Clear the clipboard after saving:

    pbcopy < /dev/null

After a successful build, review git diff and deploy:

    git add app/api/calendar/google.js app/api/calendar/route.js app/api/calendar/run-sync.js app/api/cron/daily app/api/ims app/dashboard/CalendarPanel.jsx app/dashboard/ImportIMS.jsx app/dashboard/Planner.jsx app/dashboard/ims.css app/dashboard/timetable.mjs app/privacy/page.tsx vercel.json test-pace-v2.mjs
    git commit -m "Run daily Calendar planning and preview IMS timetable imports"
    git push origin main

After production deploys, look for /api/cron/daily under Vercel Cron Jobs. A direct browser visit should return Unauthorized. Use Run in the Vercel dashboard if available to test immediately. This is a real run for every linked account. Check the function logs for "Pace daily" with moved, synced, failed, busy and partial. A healthy run has failed 0 and partial false. A busy account was already syncing. Expired Google consent requires the affected user to reconnect. Missing CRON_SECRET will return 401. Environment changes require redeployment.

The cron expression 0 19 * * * is 19:00 UTC daily, normally between 00:30 and 01:30 the next day in India on Hobby. Calendar updates caused by later changes in availability wait for an open dashboard or another run. No precise midnight promise. Google Calendar handles reminders for events already published. Only unfinished flexible personal tasks move to today. Their due dates stay intact. Important tasks retain deadlines. Daily routines reset, and chapter work follows the seven-step sequence. Busy slots can leave a task without a free time. Lessons reserve time in Pace. Only study and task events are written to the separate calendar.

The job is intended for a small rollout. It processes four accounts concurrently, pages through linked accounts and reports partial progress at its time budget. Platform timeouts can still interrupt work. It does not provide a durable retry queue. The existing 1,000-row dashboard limit still applies. Review logs as the number of accounts grows. To pause the schedule, disable it in Vercel or remove its cron entry and redeploy.

## Monthly schedule

Choose IMS → Import monthly timetable. Enter your batch (27CA03 by default). Select a saved HTML file, or paste a public HTTPS timetable URL and click Preview link. Never paste a login/session URL. The browser reads saved files as text. Server downloads are limited to the listed IMS hosts. Other public hosts must allow browser cross-origin access. If a link is blocked, save its HTML and upload that file. Pages rendered solely by JavaScript may require manually entering lessons. The importer reads once per submission, not a permanent subscription.

Review times and room names. The import uses the month and year printed in the header and checks weekday labels. Unknown chapters reserve only class time unless assigned. Same-chapter parts share a single sequence of exercises. Past classes start unchecked. Existing or overlapping times are skipped. Remove a conflicting old lesson before reimporting a corrected version. No existing month is erased. Once lessons are saved in a month, its generic Tue/Thu/Sat placeholders disappear. Import all actual future classes for that month. Do not save an incomplete month without adding the missing dates. The next month defaults resume until that timetable arrives.

The December 2026 file was tested with ten lessons. Seven sessions matched six chapter codes. Vocab Builder 6, Workshop – Think Arithmetically 1 and Grammar Review were left without invented chapter associations. On 29 December only 31 December is still upcoming. In a free evening, its 16:00–18:00 lesson leads to the Triangles I class exercise at 18:30 IST.
