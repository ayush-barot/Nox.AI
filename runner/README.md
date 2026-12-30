# Nox local runner

Use a reviewed local plan to inspect a public site or deploy an existing project to a Vercel preview. The worker runs on your computer. Keep the machine awake until it finishes.

## Setup

1. Install Node.js 22 or later. Open a terminal in this runner directory, outside the app you plan to deploy.
2. For browser reviews, run `npm install playwright@1` and `npx playwright install chromium`. Use Playwright 1.48 or later.
3. For previews, install the Vercel CLI, sign in, and run `vercel link` in the project you intend to deploy. Check the linked project, build settings and preview environment first. Use a dedicated preview project without privileged credentials for generated code.
4. In Nox open Settings → Background jobs or send `/jobs`. Choose the type and optional start time and download the JSON plan.

## Review and run

Run one of these commands to display the plan and its approval ID.

```sh
node runner.mjs ~/Downloads/nox-plan.json
node runner.mjs ~/Downloads/nox-plan.json --project=/absolute/path/to/project
```

Check the URL, scope, time and project. For a preview inspect the source, all files and Vercel target before approval. Run the same command again with the printed `--approve=...` flag. Add `--background` for a detached one-shot run. It prints a worker PID and a private log path. The log contains the result directory. Stop a running process using its PID. A deployment already submitted can continue remotely.

Browser review uses a temporary browser with no account cookies, follows relevant same-origin links, limits navigation to five pages, and saves screenshots plus a JSON summary locally. Use only trusted public sites you are authorized to review. Cross-origin requests, form submissions, downloads and WebSockets are restricted. A scheduled job may start up to seven days later. No hosted recurring service is installed.

Preview uploads a reviewed linked directory using the local Vercel CLI. It can use hosting quota and run build scripts on Vercel. No production promotion. The worker checks the resulting URL's HTTP status. Review any access-protected preview in your signed-in browser.

## Hosted private connections

Register OAuth clients using the exact callback `https://nox.devs.surf/api/chat`. Add each provider's client ID and secret as server-only production variables, then redeploy. Keep all secrets out of Git and chat.

| Provider | Environment prefix | Required access |
| --- | --- | --- |
| Google | GOOGLE | Enable Gmail and Drive APIs. Request Gmail metadata or Drive read-only metadata separately. Configure the consent screen and eligible users. |
| LinkedIn | LINKEDIN | Sign In with LinkedIn via OpenID Connect, openid and profile |
| GitHub | GITHUB | GitHub App with read-only metadata on selected repositories. Use user authorization with the installation available to the signed-in account. |

For each prefix use `_CLIENT_ID` and `_CLIENT_SECRET`. Only the signed-in browser's session can use a connection. Each connection lasts at most one hour. Disconnect clears its browser cookie. Revoke the grant in provider settings when needed.

## Sync and media

Passkey sync needs a browser and authenticator supporting WebAuthn PRF. Create one passkey and use the same synced credential on other devices. Trust only personal devices. The trusted-device option caches a non-exportable local key for automatic resume during the current Cloud AI session. Forget the device before handing it to anyone else. If you lose the passkey, the workspace cannot be recovered from the server. Passphrase snapshots remain separate. Device-local media and deletions are excluded.

Video with sound sends 8-second segments to Gemini only after confirmation. Sessions end at two minutes or earlier if hidden, stopped, or too far behind. Use the optional NOX_VIDEO_MODEL production variable to select a compatible model. Camera, microphone and passkey checks need a supported physical device.
