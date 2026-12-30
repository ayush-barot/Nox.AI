# Nox.AI v55 — ChatGPT parity audit
**Baseline:** 30 December 2026 · production v55.0 · main bda6e989268653cec9b26c826d3ae5219952ef25.
## Executive summary
138 individual checkpoints: 13 verified in a bounded test or live UI, 6 present in source, 85 partial, 29 missing, 5 unverified. These are checklist counts, not percentage feature parity. Priorities: 25 P0, 69 P1, 30 P2, 14 P3. P0 includes safeguards/release blockers, so not every P0 is a confirmed bug.
**Scope and method:** Compared official public documentation for current web/mobile experiences, user-provided reference screenshots for Space/Plugins, Nox HTML (174 static button elements plus dynamic menus), JS/API and test suites, and signed-in mobile-frame live UI. This is not a direct walk-through of every ChatGPT account-gated control or a physical iPhone test. Rollout/plan/workspace controls vary. Existing tested functionality must not be regressed.
**Status:** Verified = bounded test or live observation; Present = source implementation but not newly exercised; Partial = narrower implementation or unverified production flow; Missing = no equivalent found in examined source; Unverified = evidence insufficient.
## Immediate backlog
1. P0: Fix named failing older document test (Node harness lacks window) and test backwards compatibility, then data/session isolation, upload caps, deletion/tombstones, error recovery, provider usage limits, consent, security and real iPhone checks. Do not publish destructive UI until corresponding backend works.
2. P1: New iPhone Home/More + pinned shortcut tabs, unified model/effort picker and honest capability matrix, full Space item organization, search and library, project sharing, real plugin lifecycle, supported direct work and editors.
3. P2: Advanced tools (permissioned browser/actions, live voice/video, native install and optional integrations) require separate architecture and approved providers; do not claim exact commercial-model parity.
4. P3: Keep passing behavior stable; re-test releases and record exact commit.
## Test evidence
Fresh suites passed: sidebar59.py, workspace62.py, model-profiles60.py, work-actions61.py, features51.py, social-preview52.py, office_browser.py, workspace50.py, auth52.mjs, projects51.mjs, sync51.mjs, connections-v47.mjs, background-v48.mjs, previews-v49.mjs. Preview-recovery passed at 390 and 1280 after setting its required CHROME executable path. documents52.cjs fails in Node because newly added work routing accesses window in a Node-only harness; the live browser document path passed synthetic fixture tests. This is an observed test-suite regression, not proof that document generation itself fails in browser. Other tested providers use synthetic fixtures. Vercel production v55 endpoint and live mobile Space, Plugins, signed-in session observed.
## Reference sources
- [Latest ChatGPT mobile UI](https://help.openai.com/en/articles/20001723-using-the-new-experience-in-the-chatgpt-mobile-app) and [classic mobile](https://help.openai.com/en/articles/8142208-using-the-chatgpt-mobile-app-classic-experience)
- [Unified Chat and Work](https://help.openai.com/en/articles/20001733-bringing-chat-and-work-together-in-chatgpt) and [model picker](https://help.openai.com/en/articles/20001354-choosing-a-model-in-chatgpt)
- [Capabilities](https://help.openai.com/en/articles/9260256-chatgpt-capabilities-overview), [files](https://help.openai.com/en/articles/8555545-uploading-files-audio-and-videos-to-chatgpt), [voice](https://help.openai.com/en/articles/20001274-chatgpt-voice)
- [Space](https://learn.chatgpt.com/docs/space/getting-started), [Pages](https://learn.chatgpt.com/docs/space/pages), [Sites](https://help.openai.com/en/articles/20001339-creating-and-using-chatgpt-sites)
- [Plugins](https://learn.chatgpt.com/docs/plugins), [apps](https://help.openai.com/en/articles/11487775-connectors-in-chatgpt), [projects](https://help.openai.com/en/articles/10169521-projects-in-chatgpt)
- [Search](https://help.openai.com/en/articles/10056348-finding-your-chats-projects-and-files-in-chatgpt), [locked chats](https://help.openai.com/en/articles/20001411-using-locked-chats-in-chatgpt), [sharing](https://help.openai.com/en/articles/7925741-sharing-conversations-and-scheduled-tasks-in-chatgpt)
- [Memory](https://help.openai.com/en/articles/8590148-memory-in-chatgpt), [data controls](https://help.openai.com/en/articles/7730893-data-controls-in-chatgpt), [temporary chat](https://help.openai.com/en/articles/8914046-temporary-chat-in-chatgpt)
- [Scheduled tasks](https://help.openai.com/en/articles/10291617-scheduled-tasks-in-chatgpt), [cloud browser](https://help.openai.com/en/articles/20001280-using-cloud-browser-in-chatgpt), [agent tools](https://help.openai.com/en/articles/20001275-agentic-tools-in-chatgpt)
- [Nox source commit](https://github.com/ayush-barot/Nox.AI/commit/bda6e989268653cec9b26c826d3ae5219952ef25), [live mobile preview](https://nox.devs.surf/mobile-preview.html)
## Detailed checklist

### Navigation
| # | Control or behavior | Reference | Nox status | Priority | Evidence / acceptance criteria |
|---:|---|---|---|---|---|
| 1 | Open/close sidebar | Web and classic mobile open history without losing draft | Verified | P3 | sidebar59; retest with keyboard and scroll position on iPhone. |
| 2 | New chat | Start empty conversation with default model | Verified | P3 | sidebar59 starts new chat and sends arithmetic; prior draft recovery tested. |
| 3 | Recent chat list | Resume recent conversations by title | Present | P3 | index.html recent list; cross-device verification separate. |
| 4 | Home/More bottom tabs | New iPhone experience has Home and More, with separate tool shortcuts | Missing | P1 | Current Nox mobile sidebar is classic; implement bottom tab bar alongside existing sidebar. |
| 5 | Pin/unpin tools in bottom tab bar | Long press and replace shortcut on modern mobile | Missing | P1 | Nox sidebar customization not equivalent; test long-press, pin, unpin, restore. |
| 6 | Hamburger swipe gestures | Native transition, swipe open and back with state preserved | Unverified | P1 | Nox click works; iPhone swipe, history, scroll restoration and keyboard gesture need real-device test. |
| 7 | Top-level Dot access | Open personal assistant conversation | Verified | P3 | Live Dot screen and sidebar59; separate backend capabilities below. |
| 8 | Search chats, title and messages | Find older chats from sidebar | Verified | P3 | workspace50/legacy search; test punctuation, Unicode, no results. |
| 9 | Search projects and file/image types | Unified search and filtering by type/source | Partial | P1 | Nox local projects and filenames; add scoped filters, generated image/file hits, cloud search. |
| 10 | Locked chats view | PIN-protected history hidden from recents | Missing | P1 | Nox Lock is deletion protection only; implement PIN authentication and hide sensitive contents/previews/search. |
| 11 | Recent chat menu and rename | Rename directly and retain changes | Verified | P3 | sidebar59 mobile rename/back; existing edit handler. |
| 12 | Pin/archive/unarchive | Pin important chats; recover archived ones | Present | P3 | index.html chat actions and archives; re-run persistence tests on native device. |
| 13 | Delete chat and confirm | Explicit destructive action, remove from history | Partial | P0 | Local delete exists; verify cross-device tombstones, attachments and irreversible confirmation. |
| 14 | Move chat to project | Move conversation into project context | Present | P2 | index.html move and project creation; test permissions and references. |
| 15 | Universal deep links / routing | Open specific chat/project/file from link, preserve back history | Partial | P1 | Nox dialogs and some routes; define durable shared URLs, app links and OS back behavior. |
| 16 | Desktop split pane/resizer | Sidebar, chat and artifact visible without blocking | Partial | P1 | work-actions61 desktop side preview; add resizer, responsive independent panes and keyboard focus. |
| 17 | Accessibility keyboard/focus | Accessible controls, keyboard nav, screen reader and reduced motion | Partial | P0 | Buttons/ARIA exist; audit focus traps, labels, contrast, reduced motion, 200% zoom and dynamic announcements. |

### Composer
| # | Control or behavior | Reference | Nox status | Priority | Evidence / acceptance criteria |
|---:|---|---|---|---|---|
| 18 | Multiline input with keyboard send | Enter sends desktop, Shift+Enter line break | Verified | P3 | model-profiles60 at 402/1280 incl single send and no banner. |
| 19 | Mobile send button / soft keyboard | Visible send above native keyboard; no jumping or covering | Partial | P0 | Browser viewport tested; actual iPhone 17 keyboard, orientation, safe area and resize unverified. |
| 20 | Draft save/restore | Unsent text retained when switching chat/reloading | Partial | P0 | workspace50 local behavior; verify per-chat drafts and sync, no silent loss. |
| 21 | Stop generating | Interrupt and keep partial response | Present | P0 | Existing stop/partial recovery; real network mid-stream interruption test. |
| 22 | Retry failed response | Recover from error without losing input or duplication | Partial | P0 | Existing error handling; test provider timeout, 429, truncated SSE and retry idempotency. |
| 23 | + photos and files | File picker and supported attachments | Partial | P1 | Existing upload + Library; cloud multimodal, multiple-file native picker and progress unverified. |
| 24 | Attachment previews and remove | Review thumbnail/name and remove before send | Present | P2 | index.html attachment UI; test multi-select, cancel, oversized file. |
| 25 | Photo camera integration | Capture a photo directly on supported mobile | Missing | P2 | File chooser may open device picker, no dedicated verified capture flow. |
| 26 | Image paste and file drag/drop | Desktop drag/drop, paste clipboard image, validate sizes | Partial | P1 | Check existing file handling; test paste/drop, cross-browser progress and limits. |
| 27 | @ mention plugins/files | Explicit reference and selectable context | Missing | P1 | Plugin directory exists but no verified @ mention resolver. |
| 28 | Composer tools menu | Context-aware quick actions and tool switching | Verified | P3 | model-profiles60 tests profile action menu; current feature coverage narrower below. |
| 29 | Dictate prompt | Review/edit transcription before sending | Partial | P1 | Browser speech input; native mic permissions, live transcription and edit/cancel unverified. |
| 30 | Temporary chat | Label, excluded from history, personalization controls and optional save | Partial | P0 | Nox local temporary mode; verify no persistence/sync, opt-in personalization and save. |
| 31 | Chat/Work unified reasoning | Use general chat plus reasoning/work tools from same composer | Partial | P1 | v54 direct work actions; old Chat/Work home switch and limited tool execution remain. |

### Messages
| # | Control or behavior | Reference | Nox status | Priority | Evidence / acceptance criteria |
|---:|---|---|---|---|---|
| 32 | Markdown/rich text | Code blocks, lists, headings, tables, equations | Partial | P1 | index.html renderer; test complex tables, math, streaming mixed markdown and sanitization. |
| 33 | Copy response/copy code | Copy plain answer or code | Present | P3 | Live controls observed; test clipboard in native webview. |
| 34 | Edit user message | Revise earlier prompt and manage divergent replies | Partial | P1 | Existing Edit; check branch persistence, version navigation and multi-turn context. |
| 35 | Regenerate / retry variant | Regenerate response, choose model, navigate alternatives | Partial | P1 | Nox regenerate/retry paths; full stored variants and model switch need tests. |
| 36 | Thumb up/down and feedback | Feedback feedback flow; optional report | Partial | P2 | Live Helpful/Not helpful toggles; no verified server evaluation/report feedback. |
| 37 | Read aloud | Speak response, pause/resume and speed | Partial | P1 | Browser TTS and controls; physical audio and interruption not verified. |
| 38 | Share individual answer | Create shareable response link with controlled scope | Partial | P1 | Nox copy/share text; hosted link ACL/revocation missing. |
| 39 | Share conversation | Create link with content preview, visibility and revoke | Partial | P1 | Nox copy/Markdown/device share; server link and revocation missing. |
| 40 | Continue in new chat / branch | Create branch without overwriting original conversation | Unverified | P1 | Verify branching rather than regeneration/duplicate. Implement preserved lineage if absent. |
| 41 | Select and quote part of reply | Native selectable text, ask follow-up referring to selection | Partial | P2 | Browser text selection; no verified quote-to-composer action. |
| 42 | Citations & Sources drawer | Click attributable sources without losing answer | Partial | P1 | Nox research/paper results; test citation links, source provenance and source panel. |
| 43 | Progress status and elapsed steps | Observable work, pause and ask/approve when blocked | Partial | P1 | Nox streaming and jobs; persistent structured plan/log and interruption recovery incomplete. |

### Models
| # | Control or behavior | Reference | Nox status | Priority | Evidence / acceptance criteria |
|---:|---|---|---|---|---|
| 44 | Default automatic route | Select suitable model/reasoning automatically | Partial | P1 | Nox Default routes local/cloud; need accuracy and latency eval of routing decisions. |
| 45 | Stormbreaker advanced model | Advanced coding/reasoning/tools analogous workflow | Partial | P1 | Verified preset UI and Deep route; provider GPT-OSS/Gemini not Astra weights; benchmark. |
| 46 | Mjolnir Fast / Black Widow | Quick answers and rewriting optimized for speed | Partial | P2 | Verified feature menus; real provider latency/quality benchmark. |
| 47 | Iron Man / Doctor Strange | Coding and reasoning/source-focused profiles | Partial | P2 | Verified menus; compare actual tasks/code execution/results. |
| 48 | Captain America / Hawkeye | Planning and file evidence respectively | Partial | P2 | Verified menus and Hawkeye local evidence; long planning and grounded citations need measured eval. |
| 49 | Reasoning effort slider | Instant through available effort levels, per model | Partial | P1 | Nox Fast/Deep only; expose supported provider controls instead of fake levels. |
| 50 | Speed selector / model availability | Provider-supported modes, disabled when unavailable | Partial | P1 | Cloud fallback and readiness exist; report exact provider capability, quota and fallback reason. |
| 51 | Older models and per-account restrictions | Show selectable supported models for account/workspace | Partial | P2 | Local preset manager exists; add honest availability/capability matrix and policy. |
| 52 | Higher intelligence setting | Automatic escalation with manual override | Partial | P1 | Auto routing exists; verify override, no unexpected paid calls or false reasoning claims. |
| 53 | Model quota / usage/reset | Per-plan usage and separate feature limits in Settings | Missing | P0 | Provider free limits not unified/synchronized; implement honest per-provider rate/budget ledger. |
| 54 | Model evaluation | Stable task-specific quality, multilingual, latency and refusal handling | Unverified | P0 | No comparable live benchmark of 8 presets; run fixed prompts and report data without identifying private prompts. |

### Files
| # | Control or behavior | Reference | Nox status | Priority | Evidence / acceptance criteria |
|---:|---|---|---|---|---|
| 55 | Library | Reopen saved uploads and generated outputs | Partial | P1 | Library route verified; local browser file list; cloud persistence and large asset sync incomplete. |
| 56 | File search / evidence | Ask from supported documents with source snippets | Partial | P1 | RAG local text/PDF excerpts; cloud multimodal plus OCR/table fidelity not equivalent. |
| 57 | General office attachments | PDF, DOCX, XLSX, PPTX, text and images usable in chat | Partial | P1 | documents52/office_browser extraction; iOS native and cloud provider input support incomplete. |
| 58 | ZIP archives / folders | Inspect archives within data analysis, handle file tree | Missing | P2 | No verified safe unpack flow; implement size limits, traversal and archive bomb safeguards. |
| 59 | Audio / video uploads | Understand audio and image sequence on supported models | Partial | P2 | Nox video inspection, no equivalent semantic audio+video analysis; provider test. |
| 60 | Image recognition/OCR | Describe actual image, read text and answer questions | Partial | P1 | Images generation/edit supported; full semantic visual analysis not established. |
| 61 | File limits and error UX | Clear progress, upload caps and rejection explanation | Partial | P0 | Test device/storage quotas, abort/resume and unsupported extension validation. |
| 62 | Cloud file management | Filter, preview, favorites, download, trash and restore | Partial | P1 | Existing local Library; missing server-side lifecycle, cloud file preview and restore. |

### Creation
| # | Control or behavior | Reference | Nox status | Priority | Evidence / acceptance criteria |
|---:|---|---|---|---|---|
| 63 | Direct website creation | Ask in chat; automatically open usable project preview | Verified | P1 | work-actions61 synthetic stream verifies interactive HTML, revision, download, both widths; real provider generation to test. |
| 64 | HTML code execution sandbox | Interactive preview, limited permissions | Verified | P3 | work-actions61 and preview-recovery; retain isolation/security regression. |
| 65 | Code editor/Canvas revisions | Edit a document or code collaboratively/directly | Partial | P1 | Nox text/HTML Canvas + revisions; advanced editor selection, diff, inline AI, undo and accessibility. |
| 66 | Multi-file application projects | Edit named files, dependencies, logs and persistent state | Partial | P1 | previews49 multi-file private previews; general build/package manager and runtime testing incomplete. |
| 67 | Publish a Site with access controls | Private draft, review then public/share, version rollback | Partial | P1 | Private previews available; production publishing, docs/settings, auth, domain, rollback absent or unverified. |
| 68 | Download artifacts | PDF DOCX CSV/XLSX PPTX generated/downloadable | Partial | P1 | office file export and Word artifact verified using synthetic text; quality/layout fidelity and native downloads need QA. |
| 69 | Live document editor | Structured blocks, selection, tables, version history | Missing | P1 | Nox Canvas plain text and downloads are not full structured documents. |
| 70 | Live spreadsheets | Editable grid, formulas, charts, ranges, XLSX round-trip | Missing | P1 | Local CSV and export do not equal full spreadsheet editor. |
| 71 | Live presentations | Editable slides, templates, elements, comments, speaker notes | Missing | P1 | PPTX export exists; independent slide editor not present. |
| 72 | Data analysis | Analyze tables, chart and run safe Python with downloadable output | Partial | P1 | CSV data, browser Python runner; complex notebooks, multi-file analysis and visible artifacts. |
| 73 | Interactive visual elements | Structured tables, charts, diagrams, tool widgets inline | Partial | P2 | Nox charts/preview paths; unified renderer for supported widgets with accessibility. |

### Research
| # | Control or behavior | Reference | Nox status | Priority | Evidence / acceptance criteria |
|---:|---|---|---|---|---|
| 74 | Web Search current answers | Search broad public web with cited sources | Partial | P1 | Wikipedia/paper search and bounded research existing; broader freshness, source coverage and citation QA. |
| 75 | Deep research | Plan, sources, select domains, stop, report citations and exports | Partial | P1 | Existing research workspace and bounded jobs; robust multi-source plan/log, deep reports and real quality test. |
| 76 | Study and learn | Step-by-step tutoring, exercises and guided interaction | Partial | P2 | Existing study shortcut; evaluate interactive pedagogy rather than prompt template. |
| 77 | Maps/weather/shop widgets | Relevant interactive result on supported services | Partial | P2 | Nox maps/search controls present; real data-provider widget coverage and accuracy not verified. |
| 78 | Cloud browser actions | Read public and signed-in sites, interact with permission | Missing | P2 | Local isolated preview is not general browser use; remote browser + approval boundary + audit logs needed. |
| 79 | Secure sign-in/takeover | Prompt user securely for login or permission at website | Missing | P0 | Only relevant when browser feature built; no credential collection in chat or unauthorised action. |

### Images
| # | Control or behavior | Reference | Nox status | Priority | Evidence / acceptance criteria |
|---:|---|---|---|---|---|
| 80 | Generate from text | Actual generated image, progress, download and retry | Partial | P1 | API readiness live; provider output quality, rate limit and image persistence need live re-test. |
| 81 | Edit existing image | Prompt/reference edits and variations | Partial | P1 | FLUX reference edits configured; verify subject retention, consent, multiple reference and recovery. |
| 82 | Mask selective image editing | Select precise area, edit and undo | Missing | P2 | Prompt-based edit not mask inpainting; provider capability required. |
| 83 | Image gallery/library | History, reusable output, search and cross-device assets | Partial | P1 | IndexedDB gallery exists/no image sync; search/asset lifecycle pending. |
| 84 | High quality output / transparency | Supported formats, ratios, transparent output, download | Partial | P2 | Nox local background removal/collage/resizing; neural quality and format tests not equivalent. |

### Voice
| # | Control or behavior | Reference | Nox status | Priority | Evidence / acceptance criteria |
|---:|---|---|---|---|---|
| 85 | Voice conversation | Start/end, choose voice/language and interact hands-free | Partial | P1 | Turn-based browser voice; not low-latency duplex model; physical microphone test. |
| 86 | Mute/interruption/speed/voice | Change controls during conversation | Verified | P1 | features51 verifies mic UI at phone/desktop; actual permission/audio unverified. |
| 87 | Live camera and screen share | Mixed voice, camera, screen and realtime understanding | Missing | P2 | No general realtime model/streaming; camera permission and privacy controls required. |
| 88 | Background voice on mobile | Keep call while switching supported apps/background | Missing | P2 | Native OS capability and real device tests required. |
| 89 | Voice transcript and privacy settings | Review or retain transcript according to user preference | Partial | P1 | Temporary in-memory transcript/copy; no equivalent server settings or background audio handling. |

### Space
| # | Control or behavior | Reference | Nox status | Priority | Evidence / acceptance criteria |
|---:|---|---|---|---|---|
| 90 | Welcome screen | Intro, continue to main workspace | Verified | P3 | Live v55 and workspace62 desktop/mobile tests. |
| 91 | All / favorites / your items / shared | Unified workspace listing filters, search and sort | Partial | P1 | Dashboard counts/links; build true unified persistent item index and search. |
| 92 | Pages / nested pages | Create rich text pages, hierarchy, templates, mentions | Missing | P1 | Canvas and Library links do not implement pages/files tree and blocks. |
| 93 | Slides / page-linked files | Editable deck and linked data sources | Missing | P1 | Office exports only; Space-based editors and associations pending. |
| 94 | Comments and mentions | Discuss and request AI edits on specific block or slide | Missing | P2 | Shared board notes not document comments; implement anchors, ACL and notifications. |
| 95 | Live collaboration and permissions | Co-edit pages/slides with named invitees, roles and version history | Partial | P1 | Shared-board bearer codes and revisions; not named-user page collaboration. |
| 96 | Share/nested inheritance and trash | Favorites, delete/restore, inheritance, access verification | Missing | P1 | Need item-level ACL, invitation lifecycle, inheritance and audit. |

### Projects
| # | Control or behavior | Reference | Nox status | Priority | Evidence / acceptance criteria |
|---:|---|---|---|---|---|
| 97 | Create/manage project | Project folder, chats, files and instructions | Partial | P1 | Project UI and local context present; test attachment linkage, instructions and cross-device sync. |
| 98 | Project-only memory | Context bounded to project or shared project | Partial | P0 | Existing workspace-scoped context; verify per-project isolation and no private bleed. |
| 99 | Shared projects | Add members, permissions, chats/files and collaboration | Partial | P1 | Board codes / tasks / notes, not full named-user shared chat/file project. |
| 100 | Project branching and file roles | Branch chats, reuse authorized sources | Partial | P2 | Nox move and shared boards; test branching, revocation and file visibility. |

### Plugins
| # | Control or behavior | Reference | Nox status | Priority | Evidence / acceptance criteria |
|---:|---|---|---|---|---|
| 101 | Directory/search/Skills/Manage | Browse categorized plugins, search, view installed | Verified | P3 | Live v55 and workspace62; pins and custom GPT instruction profiles work; registry narrower. |
| 102 | Install/uninstall/enable/disable | Actual per-user plugin installation and tool availability | Partial | P1 | Nox favorites/connection manager are not real installable plugin engine. |
| 103 | Gmail / Drive / GitHub / LinkedIn | Permissioned data/actions in chat | Partial | P1 | Existing read-only metadata, configuration required; full search/content and approved actions needed. |
| 104 | Calendar/Outlook/Teams/Slack etc. | Real connected app workflows and managed permissions | Missing | P1 | Directory cards disabled, not real integrations; prioritize only requested free-capable APIs. |
| 105 | Plugin details / authorization audit | Show scopes, connected identity, permissions, revoke | Missing | P0 | Implement safe OAuth token vault and explicit tool permissions before writes. |
| 106 | Skills editor and marketplace | Reusable skills with files, instructions, manifest, version/import | Partial | P2 | Custom GPT preset text; no full skill package/marketplace or MCP registry. |
| 107 | Custom connector/MCP tool execution | Registered tools, sandboxing, schemas, audit | Missing | P2 | No unrestricted custom plugin execution; per-user egress, schemas and permission model required. |
| 108 | Natural plugin invocation | Agent calls installed tools in conversation based on need | Partial | P1 | v54 direct command routing for internal tools; real authenticated external action planner pending. |

### Dot
| # | Control or behavior | Reference | Nox status | Priority | Evidence / acceptance criteria |
|---:|---|---|---|---|---|
| 109 | Persistent personal assistant thread | Dedicated assistant, memory, ongoing personal tasks | Partial | P1 | Live Nox Dot thread and tasks, local data; persist context/jobs across devices. |
| 110 | Proactive reminders and monitoring | Event/time-aware assistant checks with concise notifications | Partial | P1 | Bounded jobs/local scheduling; always-on reliable cloud monitoring not yet verified. |
| 111 | Notifications/communication channels | Reach user through allowed channel, opt-in | Missing | P2 | Reply banner only; push/email/text require delivery credentials and permissions. |
| 112 | Customize Dot | Identity, preferences, voice, connections, safety choice | Partial | P2 | Nox Dot preferences/model shortcut; no equivalent broad connection/permission system. |

### Tasks
| # | Control or behavior | Reference | Nox status | Priority | Evidence / acceptance criteria |
|---:|---|---|---|---|---|
| 113 | One-time and recurring schedules | Create, edit, pause, resume, delete and show next run | Partial | P1 | Local companion and jobs routes; durable cloud execution, timezone/DST, restart and real notification verification. |
| 114 | Event-triggered tasks | Webhook or connector event condition runs task | Missing | P2 | Need signed webhook validation, dedupe and explicit tool permissions. |
| 115 | Work continuing after close | Durable task state, checkpoints, cancellation, progress | Partial | P1 | Bounded cloud jobs and companion only; long-running persistent execution unverified. |
| 116 | Approval before external action | Ask user before send/changes with preview, revoke | Partial | P0 | No general action engine. Require permissions and confirmation before adding write integrations. |

### Account
| # | Control or behavior | Reference | Nox status | Priority | Evidence / acceptance criteria |
|---:|---|---|---|---|---|
| 117 | Google sign-in | Real login and return to original flow | Verified | P3 | v52.5.2 tested actual Google and live signed-in mobile refresh; preserve session. |
| 118 | Email/password and recovery | Register/login, reset, verify email, expiry | Unverified | P0 | Hosted/local account flows present; real reset, email verification, lockout and session expiry need QA. |
| 119 | Apple sign-in | Supported iOS and web sign-in with actual provider | Partial | P1 | Apple readiness false in production API; requires proper credentials, not fake button. |
| 120 | Account/workspace switch | Correct account identity, distinct data and settings | Partial | P0 | scope52/sync tests; real two-user and Personal/Business isolation on hosted storage not established. |
| 121 | Profile/account settings | Edit name/avatar/email where supported | Partial | P1 | Edit local display name; cross-device profile, identity updates and avatar lifecycle pending. |
| 122 | Usage/plan/subscription | Real entitlements and remaining limits; restore native purchase | Missing | P2 | No actual billing desired; honest free/provider limits P0 above; avoid fake upgrade or payment. |

### Settings
| # | Control or behavior | Reference | Nox status | Priority | Evidence / acceptance criteria |
|---:|---|---|---|---|---|
| 123 | General appearance/system theme | Light/dark/system, UI preferences | Partial | P2 | Light/dark existing; system theme, accent and OS changes test. |
| 124 | Custom instructions and memory | Independent switches, saved facts, delete and sources | Partial | P0 | Local memory/preferences; cloud policy, memory provenance and delete all test. |
| 125 | Data controls/export/download | Manage data, export accounts, shared links, archiving | Partial | P0 | Local backup/export+archives; production data export/delete all, files and shared links pending. |
| 126 | Account deletion / server erasure | Authenticated, explicit confirmation and verified deletion | Missing | P0 | Do not add cosmetic button until complete account/asset deletion workflow. |
| 127 | Security / sessions / MFA | Manage sessions, login security and second factor | Missing | P0 | Managed auth may support some; user-facing security/session controls and verification required. |
| 128 | Privacy settings and consent | Training/data provider choices and clear permissions | Partial | P0 | Nox Cloud consent and local-only work; transparent per-provider policies, retention, revocation and controls. |
| 129 | Push/email notifications | Real notification delivery with permission | Missing | P1 | Existing reply ready banner only, no push. |
| 130 | Language and haptics | Language, voice and OS haptic preferences | Partial | P2 | Nox text/voice language; actual app locale, native haptics and low-power behavior unverified. |
| 131 | Connected apps and permission review | Manage app connections and revoke | Partial | P0 | Read-only connector controls; provider token revocation and scoped access need end-to-end testing. |
| 132 | Help, feedback, release/about | Support contact, version, release notes and diagnostics | Partial | P2 | Nox About, model manager, help; contextual help and support/report workflow incomplete. |

### Mobile
| # | Control or behavior | Reference | Nox status | Priority | Evidence / acceptance criteria |
|---:|---|---|---|---|---|
| 133 | Physical iPhone 17 testing | Native keyboard, safe-area, gestures, permissions, background | Unverified | P0 | Phone-frame Chromium is not iOS Safari/WKWebView; run actual real-device test. |
| 134 | Native iOS install/signed release | App Store/TestFlight build, update, deep link | Missing | P1 | Private Swift source exists separately; no signed IPA/tested release in repo. |
| 135 | Android native install | Native permissions and signed app distribution | Partial | P1 | Android wrapper scaffold compiled previously, no signed APK, actual device test pending. |
| 136 | Responsive/performance | Quick startup, scroll smoothness, accessible touch and low RAM | Partial | P0 | 402×874/390×800 and 1280+ smoke tests; measure cold/warm, memory, network 3G and 60 fps. |
| 137 | Cross-device sync/history/files | A synchronized account state including attachments/deletion | Partial | P0 | Passphrase text sync plus manual merge; actual multi-user cloud verification and image/file sync pending. |
| 138 | Offline behavior / reconnect | Recover drafts/cache; show what works offline | Partial | P1 | Local AI and shell exist; weights downloads, offline sync and reconnect need real-device QA. |
