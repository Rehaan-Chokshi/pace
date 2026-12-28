# Pace Calendar • local setup

1. Back up any changes under app/dashboard. Extract this package into your existing Pace project. It preserves the previous login and loading files.
2. Open calendar.sql, copy the SQL and run it once in the Supabase SQL Editor. The new table has no browser grants. The authenticated Next.js server uses a privileged Supabase key for this table only.
3. Google Auth Platform → Clients → your existing web client. Keep the Supabase redirect. Add http://localhost:3000/api/calendar/callback as another authorized redirect URI. Save.
4. Append the following to .env.local, replacing the sample values. Keep existing NEXT_PUBLIC_SUPABASE settings.

    PACE_ORIGIN=http://localhost:3000
    GOOGLE_CLIENT_ID=your-web-client-id
    GOOGLE_CLIENT_SECRET=your-web-client-secret
    SUPABASE_SERVICE_ROLE_KEY=your-server-only-supabase-secret

Use the server secret from Supabase Project Settings → API Keys (sb_secret_... or legacy service_role). Never use a publishable key here. Never add NEXT_PUBLIC_ to these variables. Keep .env.local out of Git and screenshots.

5. Run once from the project root to make your encryption key without printing it.

    grep -q '^PACE_TOKEN_KEY=' .env.local || echo "PACE_TOKEN_KEY=$(openssl rand -hex 32)" >> .env.local

Keep that key safe and consistent across deployments using the same database. Losing it requires reconnection. For multiple deployments use separate databases or the same OAuth client and encryption key.
6. Run node test-calendar.mjs then npm run dev. Use http://localhost:3000/dashboard and press Connect Google Calendar. Use the same account when renewing consent. For a different account disconnect first. The Google user may need to be an external test user. Grant both requested permissions.
7. Check Google Calendar for Pace · CAT 2027. Today's upcoming events get popup reminders ten minutes before start. Enable device notifications. Open the dashboard and create a busy event on your primary calendar overlapping a future study slot. Press Sync now. Check that the study block moves, then sync again and verify no duplicate. All-day busy events can block the whole day.

## Scope

Pace uses IST and your existing gym, college and IMS defaults. It reads only primary free/busy intervals. It publishes future slots today only. It doesn't convert past times to future slots. Refresh on open, after dashboard changes and every five minutes while active. No unattended jobs yet. Complete tasks in Pace. Future Pace-generated events can be updated or removed during sync. The connection is per Pace user. For a shared computer sign out after use.
Disconnect removes the saved credential and stops future syncs. Existing events stay. To remove Google authorization use https://myaccount.google.com/connections (this can also affect sign-in). Reconnecting after disconnect creates a new calendar, so remove old Pace calendars if needed.
For Vercel add the server variables privately, change PACE_ORIGIN to the exact production HTTPS origin without trailing slash and register its /api/calendar/callback redirect with Google. Also allow the production /auth/callback in Supabase for login. Keep localhost entries for testing.
