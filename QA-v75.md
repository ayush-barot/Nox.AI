# Nox v75 – Account plugin setup

Eight additional real provider adapters, not simulated connections. All metadata is explicitly requested, read-only, never injected into chat/model prompts. Real user grants are not yet verified. Credential values must never be committed or pasted into chat.

## OAuth apps (server owner registers each provider)
Callback for all: https://nox.devs.surf/api/chat. Enter client IDs and secrets only in the Vercel server environment; do not expose them in browser code. Enable appropriate provider APIs and consent. Setup-required cards show official console links and permissions. Gmail, Drive, Calendar share GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET; Outlook Email, Outlook Calendar, Teams share MICROSOFT_CLIENT_ID / MICROSOFT_CLIENT_SECRET. LinkedIn and GitHub read-only OAuth keep their existing variables. Use delegated permissions, not app-wide access. Teams requires work/school account. Provider policies/verification may apply.
- Google Calendar: calendar.events.owned.readonly; next 10 primary calendar titles/start times.
- Outlook Calendar: Calendars.ReadBasic; upcoming seven-day start times and subjects, maximum 10.
- Outlook Mail: Mail.ReadBasic; up to five inbox sender names and subjects.
- Teams: Team.ReadBasic.All; up to 15 joined team names only.
- Existing Gmail/Drive/LinkedIn/GitHub OAuth remain metadata-only. GitHub write is a separate, explicitly reviewed workflow.

## User-scoped access-token plugins
Open Plugins → specific service → Manage, or Connected apps → More account plugins. Use provider's token console and select least privilege. Nox validates one fixed metadata endpoint on connect, discards returned names, and encrypts credential for up to 30 minutes in secure HttpOnly SameSite session cookie. View metadata is separate; max 15 names. Disconnect does not revoke token at provider.
- [Airtable](https://airtable.com/developers/web/api/list-bases): schema.bases:read, choose only intended bases.
- [Dropbox](https://www.dropbox.com/developers/documentation/http/documentation#files-list_folder): files.metadata.read, prefer app-folder scoped token.
- [HubSpot](https://developers.hubspot.com/docs/api-reference/legacy/crm/objects/companies/guide): crm.objects.companies.read, scoped private app.
- [SurveyMonkey](https://developer.surveymonkey.com/api/v3/): surveys_read; draft app may expire and production private apps may require a paid plan. No purchase or upgrade made.

## Verification
tests/plugin83.mjs: four real OAuth adapters and four token API adapters tested with synthetic provider HTTP responses, exact endpoint/permission transport, bounded metadata, strict session isolation, invalid cross-origin and unauthenticated requests, disconnect; no real external account contacted. tests/plugin83.py: 390 and 1280 UI connect/read/disconnect and no localStorage token, no overflow. Existing permissions77, github-write82, workspace62, connections-v47 regressions pass. Marketing and native video generation remain unavailable rather than misrepresented. Credentials, actual authorization and provider billing/access requirements must be verified individually.
