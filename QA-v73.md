# Nox.AI v73 — evidence-based parity inventory update

Delta to the [v55 baseline](QA-v55.md), not a percentage of ChatGPT parity or fresh audit of all 138 controls. The release tests support updated rows below; other rows retain their **v55 baseline only** status until separately tested. Bounded verified means a specific fixture or live behavior passed, not full equivalent commercial service. Live observations, simulated provider responses, local server/SQLite and physical devices are distinguished. No current ChatGPT feature re-survey was performed.

## Current release focus

- V72 verified hosted model comparison: one arithmetic prompt, Fast 20B and Deep 120B via Groq each returned 703; one sample cannot establish general superiority.
- V73 fixed synthetic quality suite: choose up to three cases, one or two routes (maximum six opt-in requests), distinguish completed/matched/failed/unattempted, measure reported model and time, export local report. Test quality81.py validates synthetic streamed providers and rate-limit stop, not generalization.
- Preserve actual existing workflows. No paid provider, new account authorization or physical-device claims.

## Remaining high-priority barriers

1. Production account security: real independent hosted accounts and email recovery, account/server deletion, session revocation and MFA. Avoid cosmetic destructive controls.
2. Cloud data and collaboration: attachment sync, durable deletion conflicts/tombstones, named-member ACL and live collaborative Pages/Slides/Sheets.
3. Real service connectors and durable hosted schedules: provider credentials/consent, isolation, notifications; no fake unavailable integrations or unattended external actions.
4. Native mobile: iPhone keyboard/permissions/background, signed distributions, live duplex voice/video and physical device performance. Browser frames are not physical devices.
5. Model quality: controlled evaluation across coding, language, retrieval and artifact execution, not one timing or exact-match score.

## Updated checklist

| # | Control / behavior | v55 status | v73 evidence status | Baseline priority | Evidence / limitation |
|---:|---|---|---|---|---|
| 1 | Open/close sidebar | Verified | Verified (v55 baseline only) | P3 | Not reverified in this delta; see QA-v55.md. |
| 2 | New chat | Verified | Verified (v55 baseline only) | P3 | Not reverified in this delta; see QA-v55.md. |
| 3 | Recent chat list | Present | Present (v55 baseline only) | P3 | Not reverified in this delta; see QA-v55.md. |
| 4 | Home/More bottom tabs | Missing | Bounded verified | P1 | v56 mobile63.py: Home/More/Dot bar, browser viewport; native unverified. |
| 5 | Pin/unpin tools in bottom tab bar | Missing | Bounded verified | P1 | v56 mobile63.py: pin/replace/unpin shortcuts and classic option, local account. |
| 6 | Hamburger swipe gestures | Unverified | Unverified (v55 baseline only) | P1 | Not reverified in this delta; see QA-v55.md. |
| 7 | Top-level Dot access | Verified | Verified (v55 baseline only) | P3 | Not reverified in this delta; see QA-v55.md. |
| 8 | Search chats, title and messages | Verified | Verified (v55 baseline only) | P3 | Not reverified in this delta; see QA-v55.md. |
| 9 | Search projects and file/image types | Partial | Partial | P1 | v57 usage65.py filters chats/projects/files/images/archived/pinned; not cloud indexed. |
| 10 | Locked chats view | Missing | Missing (v55 baseline only) | P1 | Not reverified in this delta; see QA-v55.md. |
| 11 | Recent chat menu and rename | Verified | Verified (v55 baseline only) | P3 | Not reverified in this delta; see QA-v55.md. |
| 12 | Pin/archive/unarchive | Present | Present (v55 baseline only) | P3 | Not reverified in this delta; see QA-v55.md. |
| 13 | Delete chat and confirm | Partial | Partial (v55 baseline only) | P0 | Not reverified in this delta; see QA-v55.md. |
| 14 | Move chat to project | Present | Present (v55 baseline only) | P2 | Not reverified in this delta; see QA-v55.md. |
| 15 | Universal deep links / routing | Partial | Partial (v55 baseline only) | P1 | Not reverified in this delta; see QA-v55.md. |
| 16 | Desktop split pane/resizer | Partial | Partial | P1 | v68 site-assets75.py fixed-width website viewport and full view; not draggable native split-pane. |
| 17 | Accessibility keyboard/focus | Partial | Partial (v55 baseline only) | P0 | Not reverified in this delta; see QA-v55.md. |
| 18 | Multiline input with keyboard send | Verified | Verified (v55 baseline only) | P3 | Not reverified in this delta; see QA-v55.md. |
| 19 | Mobile send button / soft keyboard | Partial | Partial | P0 | v56 keyboard-aware viewport and phone tests; physical iPhone unverified. |
| 20 | Draft save/restore | Partial | Bounded verified | P0 | v59 drafts67.py same-tab reload and account/workspace isolation; not device sync. |
| 21 | Stop generating | Present | Present (v55 baseline only) | P0 | Not reverified in this delta; see QA-v55.md. |
| 22 | Retry failed response | Partial | Partial (v55 baseline only) | P0 | Not reverified in this delta; see QA-v55.md. |
| 23 | + photos and files | Partial | Partial | P1 | v56.1 attachments64.py multi-file uptake and previous attachment preservation; lower limits than reference. |
| 24 | Attachment previews and remove | Present | Present (v55 baseline only) | P2 | Not reverified in this delta; see QA-v55.md. |
| 25 | Photo camera integration | Missing | Missing (v55 baseline only) | P2 | Not reverified in this delta; see QA-v55.md. |
| 26 | Image paste and file drag/drop | Partial | Bounded verified | P1 | v56.1 attachments64.py file drop and paste in browser fixture. |
| 27 | @ mention plugins/files | Missing | Missing (v55 baseline only) | P1 | Not reverified in this delta; see QA-v55.md. |
| 28 | Composer tools menu | Verified | Verified (v55 baseline only) | P3 | Not reverified in this delta; see QA-v55.md. |
| 29 | Dictate prompt | Partial | Partial (v55 baseline only) | P1 | Not reverified in this delta; see QA-v55.md. |
| 30 | Temporary chat | Partial | Partial | P0 | v59 drafts67.py and privacy69.py temporary drafts excluded; no broad provider-retention guarantee. |
| 31 | Chat/Work unified reasoning | Partial | Partial (v55 baseline only) | P1 | Not reverified in this delta; see QA-v55.md. |
| 32 | Markdown/rich text | Partial | Partial (v55 baseline only) | P1 | Not reverified in this delta; see QA-v55.md. |
| 33 | Copy response/copy code | Present | Present (v55 baseline only) | P3 | Not reverified in this delta; see QA-v55.md. |
| 34 | Edit user message | Partial | Partial (v55 baseline only) | P1 | Not reverified in this delta; see QA-v55.md. |
| 35 | Regenerate / retry variant | Partial | Partial (v55 baseline only) | P1 | Not reverified in this delta; see QA-v55.md. |
| 36 | Thumb up/down and feedback | Partial | Partial (v55 baseline only) | P2 | Not reverified in this delta; see QA-v55.md. |
| 37 | Read aloud | Partial | Partial (v55 baseline only) | P1 | Not reverified in this delta; see QA-v55.md. |
| 38 | Share individual answer | Partial | Partial (v55 baseline only) | P1 | Not reverified in this delta; see QA-v55.md. |
| 39 | Share conversation | Partial | Partial (v55 baseline only) | P1 | Not reverified in this delta; see QA-v55.md. |
| 40 | Continue in new chat / branch | Unverified | Bounded verified | P1 | v62 branches70.py lineage, text compare, separate draft, missing parent; older branches may lack metadata. |
| 41 | Select and quote part of reply | Partial | Partial (v55 baseline only) | P2 | Not reverified in this delta; see QA-v55.md. |
| 42 | Citations & Sources drawer | Partial | Partial | P1 | v64 research72.py preserved citation headers/source links and warnings; not factual verification. |
| 43 | Progress status and elapsed steps | Partial | Partial | P1 | v63 performance71.py observed timing and model; no full reasoning traces. |
| 44 | Default automatic route | Partial | Partial | P1 | v63 performance71.py and v72 compare80.py actual route identity/timing. |
| 45 | Stormbreaker advanced model | Partial | Partial | P1 | v72 live Deep gpt-oss-120b; not unique proprietary weights or equivalent capability. |
| 46 | Mjolnir Fast / Black Widow | Partial | Partial | P2 | v72 live Fast gpt-oss-20b; not unique branded model weights. |
| 47 | Iron Man / Doctor Strange | Partial | Partial | P2 | v68 direct design and viewport tests; model routes shared. |
| 48 | Captain America / Hawkeye | Partial | Partial (v55 baseline only) | P2 | Not reverified in this delta; see QA-v55.md. |
| 49 | Reasoning effort slider | Partial | Partial (v55 baseline only) | P1 | Not reverified in this delta; see QA-v55.md. |
| 50 | Speed selector / model availability | Partial | Partial (v55 baseline only) | P1 | Not reverified in this delta; see QA-v55.md. |
| 51 | Older models and per-account restrictions | Partial | Partial (v55 baseline only) | P2 | Not reverified in this delta; see QA-v55.md. |
| 52 | Higher intelligence setting | Partial | Partial (v55 baseline only) | P1 | Not reverified in this delta; see QA-v55.md. |
| 53 | Model quota / usage/reset | Missing | Partial | P0 | v57 usage65.py local request attempts; provider quotas/reset times not inferred. |
| 54 | Model evaluation | Unverified | Bounded verified | P0 | v72 live arithmetic comparison; v73 quality81.py bounded synthetic suite and local scoring; not general benchmark. |
| 55 | Library | Partial | Partial | P1 | v66 project74.py scoped saved library, not full cloud file manager. |
| 56 | File search / evidence | Partial | Partial | P1 | v66 project74.py scoped knowledge context; metadata/extracted evidence only. |
| 57 | General office attachments | Partial | Partial | P1 | v56.1 attachments64.py PPTX text; not layout or full office editing. |
| 58 | ZIP archives / folders | Missing | Missing (v55 baseline only) | P2 | Not reverified in this delta; see QA-v55.md. |
| 59 | Audio / video uploads | Partial | Partial (v55 baseline only) | P2 | Not reverified in this delta; see QA-v55.md. |
| 60 | Image recognition/OCR | Partial | Partial (v55 baseline only) | P1 | Not reverified in this delta; see QA-v55.md. |
| 61 | File limits and error UX | Partial | Partial | P0 | v56.1 attachments64.py validates capped file count/size; no reference-scale upload claim. |
| 62 | Cloud file management | Partial | Partial | P1 | v60 encrypted Pages sync; cross-device file sync unavailable. |
| 63 | Direct website creation | Verified | Bounded verified | P1 | v67–68 site-assets75.py and live chai site/photo, photo preservation, mobile menu, design direction and actual widths. |
| 64 | HTML code execution sandbox | Verified | Bounded verified | P3 | v67.1 internal links inside preview; v67.2 bounded navigation adapter, live site tested. |
| 65 | Code editor/Canvas revisions | Partial | Partial | P1 | v67.1–68 reviewable Polish/Design Studio; not a general IDE. |
| 66 | Multi-file application projects | Partial | Partial (v55 baseline only) | P1 | Not reverified in this delta; see QA-v55.md. |
| 67 | Publish a Site with access controls | Partial | Partial (v55 baseline only) | P1 | Not reverified in this delta; see QA-v55.md. |
| 68 | Download artifacts | Partial | Partial | P1 | v67 site-assets75.py self-contained HTML with photos; other formats narrower. |
| 69 | Live document editor | Missing | Partial | P1 | v58 pages66.py local Markdown editing/history; not live full-featured document editor. |
| 70 | Live spreadsheets | Missing | Missing (v55 baseline only) | P1 | Not reverified in this delta; see QA-v55.md. |
| 71 | Live presentations | Missing | Missing (v55 baseline only) | P1 | Not reverified in this delta; see QA-v55.md. |
| 72 | Data analysis | Partial | Partial (v55 baseline only) | P1 | Not reverified in this delta; see QA-v55.md. |
| 73 | Interactive visual elements | Partial | Partial (v55 baseline only) | P2 | Not reverified in this delta; see QA-v55.md. |
| 74 | Web Search current answers | Partial | Partial | P1 | v64 three public sources; no general web agent or freshness guarantee. |
| 75 | Deep research | Partial | Partial | P1 | v64 research72.py selection, DOI dedup, excerpts, actual public API/UI; no comprehensive agent orchestration. |
| 76 | Study and learn | Partial | Partial (v55 baseline only) | P2 | Not reverified in this delta; see QA-v55.md. |
| 77 | Maps/weather/shop widgets | Partial | Partial (v55 baseline only) | P2 | Not reverified in this delta; see QA-v55.md. |
| 78 | Cloud browser actions | Missing | Missing (v55 baseline only) | P2 | Not reverified in this delta; see QA-v55.md. |
| 79 | Secure sign-in/takeover | Missing | Missing (v55 baseline only) | P0 | Not reverified in this delta; see QA-v55.md. |
| 80 | Generate from text | Partial | Partial | P1 | v67 live Cloudflare original chai photo, saved website generation/upload. |
| 81 | Edit existing image | Partial | Partial (v55 baseline only) | P1 | Not reverified in this delta; see QA-v55.md. |
| 82 | Mask selective image editing | Missing | Missing (v55 baseline only) | P2 | Not reverified in this delta; see QA-v55.md. |
| 83 | Image gallery/library | Partial | Partial | P1 | v67 site-assets75.py local website photo assets; not cross-device library. |
| 84 | High quality output / transparency | Partial | Partial | P2 | v67 one live original photo; no universal aesthetic/transparent-output guarantee. |
| 85 | Voice conversation | Partial | Partial (v55 baseline only) | P1 | Not reverified in this delta; see QA-v55.md. |
| 86 | Mute/interruption/speed/voice | Verified | Verified (v55 baseline only) | P1 | Not reverified in this delta; see QA-v55.md. |
| 87 | Live camera and screen share | Missing | Missing (v55 baseline only) | P2 | Not reverified in this delta; see QA-v55.md. |
| 88 | Background voice on mobile | Missing | Missing (v55 baseline only) | P2 | Not reverified in this delta; see QA-v55.md. |
| 89 | Voice transcript and privacy settings | Partial | Partial (v55 baseline only) | P1 | Not reverified in this delta; see QA-v55.md. |
| 90 | Welcome screen | Verified | Verified (v55 baseline only) | P3 | Not reverified in this delta; see QA-v55.md. |
| 91 | All / favorites / your items / shared | Partial | Partial | P1 | v58 local Pages search and favorites; not unified collaborative index. |
| 92 | Pages / nested pages | Missing | Partial | P1 | v58 pages66.py local hierarchy, templates, Markdown edits, history; no co-edit/mentions. |
| 93 | Slides / page-linked files | Missing | Missing (v55 baseline only) | P1 | Not reverified in this delta; see QA-v55.md. |
| 94 | Comments and mentions | Missing | Missing (v55 baseline only) | P2 | Not reverified in this delta; see QA-v55.md. |
| 95 | Live collaboration and permissions | Partial | Partial (v55 baseline only) | P1 | Not reverified in this delta; see QA-v55.md. |
| 96 | Share/nested inheritance and trash | Missing | Partial | P1 | v58–60 Trash/restore, graph/opt-in encrypted backup/sync; no shared inheritance ACL. |
| 97 | Create/manage project | Partial | Partial | P1 | v66 project74.py scoped memory/library/knowledge and branches. |
| 98 | Project-only memory | Partial | Bounded verified | P0 | v66 project74.py synthetic outbound payload isolation for project/General; not server ACL. |
| 99 | Shared projects | Partial | Partial (v55 baseline only) | P1 | Not reverified in this delta; see QA-v55.md. |
| 100 | Project branching and file roles | Partial | Partial | P2 | v66 project74.py first-turn branch scope and explicit move; shared ACL remains. |
| 101 | Directory/search/Skills/Manage | Verified | Verified (v55 baseline only) | P3 | Not reverified in this delta; see QA-v55.md. |
| 102 | Install/uninstall/enable/disable | Partial | Partial (v55 baseline only) | P1 | Not reverified in this delta; see QA-v55.md. |
| 103 | Gmail / Drive / GitHub / LinkedIn | Partial | Partial | P1 | v65 public repo explorer real; v69 synthetic OAuth scopes, production setup required. |
| 104 | Calendar/Outlook/Teams/Slack etc. | Missing | Missing (v55 baseline only) | P1 | Not reverified in this delta; see QA-v55.md. |
| 105 | Plugin details / authorization audit | Missing | Partial | P0 | v69 permissions77.py and connections-v47.mjs requested/reported scopes, expiry, disconnect; no provider revocation. |
| 106 | Skills editor and marketplace | Partial | Partial (v55 baseline only) | P2 | Not reverified in this delta; see QA-v55.md. |
| 107 | Custom connector/MCP tool execution | Missing | Missing (v55 baseline only) | P2 | Not reverified in this delta; see QA-v55.md. |
| 108 | Natural plugin invocation | Partial | Partial (v55 baseline only) | P1 | Not reverified in this delta; see QA-v55.md. |
| 109 | Persistent personal assistant thread | Partial | Partial | P1 | v70 Dot recurring task occurrence safety; local only. |
| 110 | Proactive reminders and monitoring | Partial | Partial | P1 | v70 app-open reminders; v71 optional companion, no unattended hosted monitoring. |
| 111 | Notifications/communication channels | Missing | Missing (v55 baseline only) | P2 | Not reverified in this delta; see QA-v55.md. |
| 112 | Customize Dot | Partial | Partial (v55 baseline only) | P2 | Not reverified in this delta; see QA-v55.md. |
| 113 | One-time and recurring schedules | Partial | Partial | P1 | v70 local edit/pause/recurrence, v71 local SQLite/HTTP scheduler and revision guards; not hosted automation. |
| 114 | Event-triggered tasks | Missing | Missing (v55 baseline only) | P2 | Not reverified in this delta; see QA-v55.md. |
| 115 | Work continuing after close | Partial | Partial | P1 | v71 optional local companion server; not continuous cloud execution. |
| 116 | Approval before external action | Partial | Partial (v55 baseline only) | P0 | Not reverified in this delta; see QA-v55.md. |
| 117 | Google sign-in | Verified | Verified (v55 baseline only) | P3 | Not reverified in this delta; see QA-v55.md. |
| 118 | Email/password and recovery | Unverified | Unverified (v55 baseline only) | P0 | Not reverified in this delta; see QA-v55.md. |
| 119 | Apple sign-in | Partial | Partial (v55 baseline only) | P1 | Not reverified in this delta; see QA-v55.md. |
| 120 | Account/workspace switch | Partial | Partial | P0 | v59 drafts67.py same-ID synthetic account separation; real independent hosted users unverified. |
| 121 | Profile/account settings | Partial | Partial (v55 baseline only) | P1 | Not reverified in this delta; see QA-v55.md. |
| 122 | Usage/plan/subscription | Missing | Missing (v55 baseline only) | P2 | Not reverified in this delta; see QA-v55.md. |
| 123 | General appearance/system theme | Partial | Partial (v55 baseline only) | P2 | Not reverified in this delta; see QA-v55.md. |
| 124 | Custom instructions and memory | Partial | Partial | P0 | v66 project74.py scoped memory/cloud recall fixture. |
| 125 | Data controls/export/download | Partial | Partial | P0 | v59.1 Pages backup, v61 privacy69.py local metadata export/draft clear; server erasure pending. |
| 126 | Account deletion / server erasure | Missing | Missing (v55 baseline only) | P0 | Not reverified in this delta; see QA-v55.md. |
| 127 | Security / sessions / MFA | Missing | Missing (v55 baseline only) | P0 | Not reverified in this delta; see QA-v55.md. |
| 128 | Privacy settings and consent | Partial | Partial | P0 | v61 local data overview; v69 actual scope review synthetic; provider-retention controls pending. |
| 129 | Push/email notifications | Missing | Missing (v55 baseline only) | P1 | Not reverified in this delta; see QA-v55.md. |
| 130 | Language and haptics | Partial | Partial (v55 baseline only) | P2 | Not reverified in this delta; see QA-v55.md. |
| 131 | Connected apps and permission review | Partial | Partial | P0 | v69 permission UI and synthetic provider exchange, production OAuth setup required. |
| 132 | Help, feedback, release/about | Partial | Partial (v55 baseline only) | P2 | Not reverified in this delta; see QA-v55.md. |
| 133 | Physical iPhone 17 testing | Unverified | Unverified (v55 baseline only) | P0 | Not reverified in this delta; see QA-v55.md. |
| 134 | Native iOS install/signed release | Missing | Missing (v55 baseline only) | P1 | Not reverified in this delta; see QA-v55.md. |
| 135 | Android native install | Partial | Partial (v55 baseline only) | P1 | Not reverified in this delta; see QA-v55.md. |
| 136 | Responsive/performance | Partial | Partial | P0 | v63 timing and v68 actual viewport reflow; no physical iOS benchmark. |
| 137 | Cross-device sync/history/files | Partial | Partial | P0 | v60 separate encrypted Pages profile, revision-conflict/deletion checks; no actual multi-user/attachment sync or global tombstones. |
| 138 | Offline behavior / reconnect | Partial | Partial (v55 baseline only) | P1 | Not reverified in this delta; see QA-v55.md. |

## Live v73 smoke check (30 December 2026)

Default Fast route, three fixed synthetic prompts, actual reported provider/model Groq / openai/gpt-oss-20b: arithmetic 782 (0.64 s), logic blue (0.49 s), structured JSON with exactly the expected keys/values (0.57 s). Three attempted, three completed, three matched; median total 0.57 s for this browser session. This is one narrow run, not a comparative intelligence benchmark. A visible mobile card overflow was observed and fixed in v73.1; width/layout regression exercises both phone and desktop.
