# Nox.AI

[v51 mobile and collaboration guide](QA-v51.md)

[v50 review and remaining work](QA-v50.md)

**An AI assistant platform in active development by Aayush Barot.**

Nox combines browser-local AI conversations, document retrieval, research and productivity tools in a unified workspace. This is an experimental development snapshot, not a production-ready replacement for hosted AI platforms.

[Live preview (access may be restricted)](https://nox.devs.surf)

## Earlier v26 snapshot — 29 December 2026

- Browser-based chat with local model downloads, model presets and response-length controls.
- Dot assistant with workspace-scoped conversations and local task management.
- File retrieval, persistent knowledge, memory, Canvas and research tools.
- Optional Python companion for local accounts, snapshots, scheduled prompts, connector workflows and model providers.
- Document, spreadsheet and presentation export tools; Android and Windows build scaffolding.

Several integrations require separate provider configuration. Continuous cloud synchronization, autonomous external actions, native binaries, live model quality and production security are not fully verified.

## Technology

HTML, CSS, JavaScript, browser storage, Python 3.11+, SQLite, optional Ollama and Office libraries.

## Local setup

From the project root, run:

```bash
python server.py
```

Open http://127.0.0.1:8765/. Optional Office dependencies: `python -m pip install -r requirements-office.txt`. Keep the local companion on loopback; do not expose it directly to the internet. The static browser frontend is in `dist/`.

## Testing

Run individual `tests/*.cjs` files with Node.js and `python tests/server_test.py` with the optional Office dependencies installed. Browser tests require Playwright and Chromium; use a local authorized browser. Provider inference and native builds require additional setup.

## Performance update — v27

- Short (160-token) default for new sessions; longer responses remain selectable.
- Reuses a warm Qwen model in automatic mode rather than reloading a second model for routine prompts.
- Batches streaming DOM updates and avoids scanning complete chat text when the sidebar search is empty.
- Browser-local WASM inference still depends on device performance; multi-threaded WASM is used only in a cross-origin-isolated environment. First-use model downloads remain necessary. No measured latency improvement is claimed until browser benchmarks are run.

## V28 — optional cloud text chat

Hosted deployment at https://nox.devs.surf supports a server-side streaming endpoint with Groq GPT-OSS, Gemini Flash-Lite and the OpenRouter free router. Configure production-only secrets `GROQ_API_KEY`, `GEMINI_API_KEY`, `OPENROUTER_API_KEY` and a strong random `NOX_ACCESS_CODE` (at least 16 characters); redeploy after adding secrets. Cloud mode fails closed without the access code. Keep Groq and Gemini accounts on free plans with billing disabled; OpenRouter uses only its zero-price router. The provider's own quotas apply, and the per-instance request limit is best-effort, not a distributed quota ledger. No paid fallback is configured. V30 replaces the inline setup panel with a separate first-use sign-in dialog. The server issues a signed HttpOnly, Secure, SameSite=Strict cookie valid for up to 30 days. The access code is not stored in browser storage or sent with chat messages. Reloads use the existing session; selecting Local AI clears the session. Rotating NOX_ACCESS_CODE invalidates old sessions. Login throttling is best-effort per instance. No separate cloud preflight request is made on every chat. Failed cloud requests preserve the draft and show an in-page error rather than prompting to download a local model. Recent text messages can be processed by external providers; private files, saved-memory profiles, temporary chat, and Business mode remain local in this release. Cloud failure before streaming can offer local fallback; partial responses are preserved and not silently retried. Cloud output limits range from 256 to 3000 tokens. This is text chat, not full cloud multimodal/tool execution or unlimited usage. Test with real account quotas before relying on it.

## V31 — language matching

Auto mode follows the latest user message rather than earlier assistant replies; the reply language preference is respected unless the user requests another language. Plain English greetings have a deterministic fast path, respecting the selected reply language. Cloud provider labels are hidden from the normal chat transcript while retained in message metadata. General multilingual model accuracy still requires real conversation testing.

## V32 — cloud image generation

Generate new images in regular cloud-enabled chats with `/image your description`, the Image button, or supported natural-language requests. An animated blue-dot grid shows estimated (not provider-reported) progress. Generated JPEGs are stored in this browser's IndexedDB; chat messages retain image references. Download, regenerate and edit-prompt controls are included. The signed cloud session protects the endpoint. Configure `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` (production secrets) using a Cloudflare Workers AI **Free** account, with Workers AI Read/Edit permissions; do not upgrade or enable paid usage. The FLUX.1 schnell model uses the provider's free daily allocation; no paid image fallback is configured. The endpoint fails closed without credentials. The free quota and live output must be verified with the configured account. Images are not included in the existing text-only export/backup; download them separately. Image editing and cloud vision are not part of this release.

## V33 — chat code presentation

Blue user-message bubbles, language-labeled scrollable code cards, local syntax coloring, Copy and Edit controls, and on-demand isolated HTML/CSS/JavaScript preview or the existing Python runner. Model text is rendered through text nodes, not inserted as executable HTML; only the explicit preview action runs code in a sandboxed frame. External assets are restricted. Syntax coloring is heuristic. Browser interaction and mobile layout still require live testing.

V33.1 fixes inline-script HTML tokenization that could prevent the composer and chat from initializing. Blue bubbles and code cards are retained.

## V34 — Work-style home and Image Studio

New chat opens in the Work-style layout by default. Chat/Work switches are remembered locally; the Work home offers real shortcuts to projects, file upload, plugins, and drafting prompts. It is a workspace UI, not a separate autonomous computer-use agent. The Images sidebar item and composer icon open a dedicated Image Studio with prompt examples and a live provider readiness check. `https://nox.devs.surf/?images=1` opens it directly. Generation remains disabled until the Cloudflare credentials are configured. Existing code cards, blue message bubbles, and cloud sign-in are retained.

## V35 — in-chat image workflows

The separate Image Studio is removed. Image prompts and optional attached reference photos are handled in the regular composer. FLUX.2 Klein 4B supports generation, reference edits, AI merging, variations (up to three), and approximate reference-based outpainting once Cloudflare Workers AI Free credentials are configured. Cloud image processing requires explicit first-use consent; no paid fallback. Local browser tools provide simple border-color background removal, PNG transparency, canvas expansion, collage, interpolation resizing up to 4096 px, and a camera-zoom animated GIF. These are not neural segmentation, super-resolution, masked inpainting or AI video. Results and references use IndexedDB; chat metadata is saved locally. No cloud image provider can be tested without credentials. Image understanding/OCR and pixel-precise mask editing are not implemented in this new pipeline.

## Roadmap

- Real-device and model evaluation, mobile layout and accessibility.
- Account isolation, provider permissions and security review.
- Reliable deployment, custom domain and native application builds.

## Author and copyright

Developed by [Aayush Barot](https://github.com/ayush-barot).

Copyright © 2026 Aayush Barot. All rights reserved for original project material. Public visibility does not grant permission for commercial use, redistribution or derivative works, except as permitted by applicable law or GitHub's terms. Third-party components and assets retain their respective rights and licenses. See [COPYRIGHT.md](COPYRIGHT.md).

### Model profiles (v53)

Open the composer model selector, choose a Nox preset, then choose **Model features & tools**. The profiles organize existing tools and response routing, rather than pretending that each preset is a separately trained model.

- **Stormbreaker** — advanced coding, research, documents, CSV, app previews, images, video inspection, voice and bounded background jobs. Deep cloud route by default.
- **Default** — automatic routing with manual Fast / Deep selection.
- **Mjolnir Fast** — quick answers, translation and short summaries. Fast cloud route.
- **Iron Man** — engineering, debugging, canvas, Python and private previews. Deep route by default.
- **Doctor Strange** — reasoning, source-based research, evidence and comparisons. Deep route by default.
- **Captain America** — plans, tasks, bounded jobs and shared projects. Adaptive cloud route.
- **Black Widow** — brief summaries, rewrites and translations. Fast route.
- **Hawkeye** — local file excerpts only; no generative chat model.

Cloud Fast/Deep selects the existing configured provider routes; local presets continue to use Qwen 2.5 or SmolLM2. Provider availability and fallback remain unchanged. Cloud/image capabilities depend on the configured service and existing free limits. No OpenAI Astra API, native video generation, or multi-day persistent agent was added. Model tool buttons prepare a draft or open an existing tool; they do not submit work automatically.

QA: `CHROMIUM=/path/to/chromium python tests/model-profiles60.py` covers phone-size and desktop profile menus, local file evidence, draft safety, app preview navigation and synthetic streamed Fast/Deep routing. Physical iPhone and actual provider quality/speed are separate checks.

### Direct work actions (v54)
Ask Nox in ordinary chat to “build a responsive website for a sneaker store” or “website bana do for a cafe”. A complete generated HTML document opens as an isolated interactive preview automatically; incomplete code remains a normal response. On desktop the preview sits on the right while chat stays accessible, and on mobile it opens full-screen. The preview provides code and HTML download; follow-up design revisions create a new preview without publishing the site. Say “open side panel” to reopen the newest artifact in this chat or show the work hub.

Direct requests for a Word/PDF/spreadsheet/presentation draft open the existing artifact view with file download controls; clear research requests use the existing source research workflow when signed in and available. Natural-language open commands can launch Library, Canvas, voice, video, model manager and existing workspace tools. Opening a permission-gated tool does not start recording or a job. No arbitrary desktop control, external publishing, credentials, or unrestricted network are granted to generated code. Existing cloud provider quotas and local model constraints remain. Actual video generation and a general external computer agent are not implemented.

QA: `CHROMIUM=/path/to/chromium python tests/work-actions61.py` covers real sandboxed HTML interaction, downloads, mobile and desktop layout, natural preview commands and revision, Word artifact, malformed output and explanatory-query behavior against a synthetic streamed provider.

Model profiles also surface a compact set of contextual quick actions in the composer’s + menu. These are direct chat starters or existing tool controls, not a second model backend. The current model receives a truthful description of Nox's work actions and its own focus, while all normal tools remain accessible.

### Space and Plugins (v55)
Open Space from the sidebar for a new welcome experience and workspace dashboard. Continue opens your existing projects, local files, chats, knowledge, canvas and shared-workspace tools. Plugins provides a searchable directory, Plugins/Skills tabs and a Manage view for account-local pinned tools. It distinguishes built-in Nox features from configured connector integrations and clearly labels unavailable connectors; no new third-party OAuth integrations were added.

Both views occupy the main content area on desktop and open full-screen on phones. QA: `CHROMIUM=/path/to/chromium python tests/workspace62.py` and `tests/sidebar59.py` exercise navigation, search, persistence, disabled unavailable connectors and responsive layouts.

### Mobile navigation and parity roadmap (v56)
Nox now has a mobile Home, Dot and More navigation bar. More exposes existing projects, Space, plugins, Library and tool routes; pin two shortcuts, replace/unpin them, or switch back to the classic sidebar. Preferences remain local to the signed-in account/workspace. The bar hides when the actual visual viewport keyboard is open; the existing desktop layout is unchanged. The document-intent regression suite also works in the Node test fixture again.

See [the v55 parity audit](QA-v55.md) for a prioritized, bounded comparison against the current documented ChatGPT experience. It is a backlog, not a claim of equivalent model weights, service integrations, billing, or real iPhone testing.

### Attachment reliability (v56.1)
PowerPoint (.pptx) text can be read in slide order, along with existing text and office formats. Drag a supported file onto the composer or paste a file from the clipboard. Selecting an unsupported, empty, oversized or unreadable file no longer clears an existing valid attachment before extraction succeeds. Limits: up to 8 files, 10 MB each and 30 MB per selection; up to 4 images, and at most 40 megapixels per image. Office content remains text/excerpts only, not a visual presentation editor. `tests/attachments64.py` checks both 402 and 1280-pixel viewports using synthetic files.

### Search and usage visibility (v57)
The sidebar search offers All, Chats, Projects, Files, Images, Archived and Pinned filters, using existing account-scoped browser records. Settings → Usage & limits shows the real request attempts recorded on that device for the previous 24 hours and seven days, recent statuses, and session availability. It never invents token balances, billing information or reset times. The optional local log holds at most 500 metadata-only attempts, excludes temporary chat, and can be cleared without deleting conversations. Provider quotas remain authoritative. `tests/usage65.py` checks filters, usage UI, and temporary exclusion; `tests/work-actions61.py` verifies actual request-count recording against a synthetic provider.

### Space Pages (v58)
Space now opens a real local page workspace with searchable titles/text, favorites, templates, editable Markdown, nested child pages, safe text preview, version history, export, and Trash/restore. It has explicit save and conflict handling; unsaved edits are not silently discarded. Ask "Create a Space page about ..." or use /page to generate a draft and open it as an editable saved local page; the prior chat response remains available. “Use in chat” prepares a draft for review and does not send automatically. Pages are saved only in the current browser/account and are not a shared collaborative document service. Temporary chats cannot save pages. `tests/pages66.py` exercises real local editing at both viewport sizes, and `tests/work-actions61.py` exercises the synthetic model-to-page flow.

### Chat drafts and branches (v59)

Regular text drafts recover per chat (and per new-chat context) in the same browser tab, including reloads. They remain account- and workspace-scoped, are not synced or included in backups, and temporary-chat text is never written to draft storage. Attachments remain session-only and navigation warns before detaching them. Branching a saved conversation preserves the original, gives the copied prefix its own chat ID, and retains separate drafts. Deleting a chat removes its tab draft. Device-to-device deletion synchronization still stops on known conflicts instead of propagating deletions automatically; reconnecting without a known shared base is not a tombstone guarantee. Full native-device and cross-device private-storage tests remain pending.

**v59.1:** Backup & restore now includes saved Space pages as an independent category, preserving parent/child links, all retained revisions, favorites and Trash state. Import validates the graph and rejects divergent duplicate page IDs rather than replacing existing pages. It remains a private, unencrypted JSON download / explicit merge, not cloud synchronization. Unsaved page-editor text and temporary chats are excluded.

### Private sync profile (v60)

Private cloud sync offers an explicit, optional **Space Pages** profile. Both devices must use the new profile and the same passphrase/passkey. It derives a separate encrypted snapshot identity so older clients cannot accidentally overwrite the page-aware snapshot. This includes saved page hierarchy, revisions, favorites and Trash; it excludes drafts, temporary chats and original attachments. Existing v1 snapshots stay unchanged. The existing two-way sync checks page edits against the shared base and stops on conflicts. A device-local hashed identity checkpoint also pauses automatic sync after a restart if a previously synchronized item is now missing on only one side. This does not provide global deletion tombstones or real-time collaboration: a device without that checkpoint can still restore old items. Use manual Backup & restore to review conflicts. The new two-device tests use synthetic encrypted storage; an actual multi-user hosted test and signed native iPhone test are still pending.

### Local data overview (v61)

Settings → Privacy & Data Controls → Local data overview displays allowlisted, account/workspace-scoped saved-data counts and UTF-8 text size estimates, plus current-tab draft counts and current cloud/memory eligibility. It does not inspect provider balances, other accounts, credential keys, original uploads, or browser-wide quota. A downloadable JSON report contains only these counts and status metadata, not chat/page content. Users can clear regular unsent text drafts from the current tab only after confirmation, without deleting saved conversations or pages. Backups and memory controls remain separately accessible.

### Saved conversation branches (v62)

When branching a saved conversation with a copied message prefix, Nox keeps the parent chat ID and fork point. Each side surfaces direct links to the original/children and a local comparison of matching text-prefix counts and the two latest assistant replies, with an optional plain-text download. Drafts remain separate and are recovered when navigating. Missing originals are labeled unavailable; branches are never silently deleted with a parent. Attachments and images are not compared. Old branches created before this release and edits of the first message may lack lineage; temporary branches remain unsaved. No provider request is used for comparison.

### Performance dashboard (v63)

Settings → Performance dashboard (also Model manager) records observed regular model-request timings, including actual cloud provider/model identity when returned, first text, total time, and response headers/worker readiness. It shows local and cloud completion counts and median latencies for up to 100 local metadata-only attempts over seven days. Temporary chats are excluded; prompts, responses and credentials are never part of the timing log. It does not claim to measure model quality or compare against ChatGPT. Negated website-edit requests and short marketing-copy prompts now avoid an unwanted site preview; explicit positive site requests still work.

**v63.1:** The artifact router examines the first requested object so "make a short alternative tagline for the website" stays a text task, while "make a website with a short tagline" still creates a site. The exact live-discovered prompt is covered by the streamed-response regression.

### Research evidence workspace (v64)

Wikipedia, Crossref and OpenAlex results are merged deterministically by DOI, retaining the strongest available retrieved excerpt instead of whichever provider responds first. OpenAlex abstracts are reconstructed from the returned inverted index when available. Metadata-only results are explicitly labelled; select all or only sources with excerpts, download a digest, attach evidence, or draft a cited report. Citation headers are preserved within the prompt budget; missing or out-of-range numbered citations are flagged, not presented as verified facts. Public topics only, no credentials or paid research API. The sources are not full-text access or an independent claim verifier.

### Public repository source browser (v65)

Connected apps → Browse public source code resolves the default branch to one commit and browses directories at that revision. Preview UTF-8 text files up to 64 KB; select up to four files and draft a bounded, line-numbered analysis request with pinned GitHub links. Obvious secret filenames and binary files are excluded; always inspect the excerpt before sending it to a model. Public unauthenticated GitHub API only, with its rate limits; no repository writes, code execution or private repository access. Research and connected apps now open fullscreen on narrow screens.

### Project-scoped saved context (v66)

Saved memories, Library text and Persistent Knowledge now use the current saved chat's project or the selected project for a new chat. General workspace items and project items are not automatically included in one another's memory selection, file listing or retrieval. Previously saved records without project metadata remain general; they cannot be retrospectively assigned safely. Temporary chats cannot read these saved records. Opt-in cloud recall sends only matching memories in the current scope, and first-turn branches retain the original project's scope. Explicit chat moves carry the conversation and saved excerpts (not the project's saved memory/files), require confirmation, and clear current attachments. Project knowledge exports preserve their scope and reject wrong-project imports. This is local project context isolation, not server-side shared-project authorization or verified multi-device sync.

### Premium website visuals and Humanize writing (v67)

The direct website generation prompt now demands intentional editorial layout, accessible real interactions, coherent responsive typography and color, and descriptive photographic image slots rather than generic illustration or unreliable remote URLs. The private preview remains network-isolated. Its Photos panel lets the user select individual slots, generate original photographs through the existing Cloudflare Workers AI provider or upload a personal JPG/PNG/WebP. For new prompts explicitly requesting photos, the first slot is generated automatically only when prior cloud-image consent is enabled; free-provider failures leave an honestly labelled placeholder. Photos are resized, saved locally with that website reply, restored on reopening, and embedded into downloaded HTML. Existing remote image tags can become editable slots without downloading third-party assets. Remaining photo slots can be generated individually; no fake imagery or automatic external publication. Humanize writing in the work panel rewrites text naturally while preserving supplied facts, without promising AI-detector evasion.

v67.1: internal fragment links scroll within the isolated preview instead of navigating to the parent origin. Compact mobile controls and Full view expose the actual website without the tool chrome. Polish design drafts a reviewable revision request, preserves unchanged photo slots by exact description/aspect, and improves mobile-first visual hierarchy. Real Mitti & Chai photo generation and bag interaction were verified against the hosted v67 service; the navigation defect was discovered during that live test.

v67.2: the isolated website and HTML export repair one explicit or unambiguous hamburger/mobile-nav pair with a default-closed, keyboard-accessible toggle and outside-click / Escape dismissal. Other custom navigation remains untouched. Website Checks flags missing internal section targets, heading count, image alternative text, and unnamed buttons. These are bounded static checks, not a guarantee of all generated behavior.

### Design studio and device viewport (v68)

Open Design studio from a website preview, work panel or `/design`. Pick Editorial craft, Quiet luxury, Bold launch, Product-led or Control room, each with a distinct art-direction brief, illustrative layout wireframe and palette. Enter a new website brief or optional revision requirements; Nox prepares an editable generation prompt, not an automatic website or a fake output preview. The latest saved website can be refined while keeping unchanged photo slots and functions. Earlier revisions remain intact; review or branch from an older version before refining it. The preview now supports Fit, Phone 390px, Tablet 768px and Desktop 1280px actual iframe CSS viewport widths, scaled down to fit narrower containers. Changing device width retains the preview's interactive state. Desktop full view and a visible Close button improve navigation; device simulation is not physical-device certification.

### Connection permission review (v69)

Connected Apps now separates requested OAuth scopes, provider-reported scopes, missing scope reports, local expiry and setup-required status. Metadata is fetched only after the user selects View metadata; results remain in the panel, are cleared on close/disconnect, and are not injected into chat. A reported grant lacking requested scopes is rejected. GitHub OAuth requests no additional scope and only uses its public-repository metadata endpoint, filtering private records defensively; the public source browser remains separate. The browser-local encrypted session expires within an hour; Disconnect local session clears that cookie, not the upstream authorization grant. Revoke the grant in the provider's account settings if desired. Tests cover synthetic authorization flows across all four providers and the actual mobile/desktop permissions UI. Production providers require their own credentials; this release does not add or authorize any external account.

### Local reminder management (v70)

Tasks & prompt queue now supports once, daily and weekly reminders, editing, pausing/resuming, status filters, reopening completed one-time tasks and confirmed deletion. Recurring occurrences advance only after completion, coalescing missed occurrences and retaining the device's local wall-clock time. Dot's `/today` omits paused reminders and `/done N` references the specific occurrence, so repeated completion cannot accidentally advance the next recurrence. Existing reminder backups remain compatible. These are local, app-open reminders, not background server execution or push notifications; the existing optional local companion model scheduler is separate.

### Companion scheduler controls (v71)

The optional local Python companion's persistent model jobs can now be edited, paused before execution, resumed at a reviewed time, cancelled, or deleted when finished. SQLite job revisions prevent stale schedule edits, account/workspace mismatches, and editing/running races. Updates preserve prior attempt counts and cap total attempted plus remaining runs at 30. Recovery of interrupted jobs does not retry automatically. Existing databases migrate by adding a revision column. The mobile/desktop jobs UI is verified against an actual local HTTP listener and temporary SQLite account database; inference was not invoked in the UI test. To use the new scheduler, run the updated optional companion checkout with the model configured. The hosted site does not falsely advertise unattended model scheduling or external actions.

### Compare AI answers (v72)

Open Compare AI answers from the work panel or `/compare models`. With an explicit confirmation, Nox sends the same standalone question through Fast and Deep cloud routing (two provider requests), displaying the actual reported provider and model, answer text, time to first text, and total time. The optional expected short answer is compared locally for normalized exact equality only; it is never sent. No chat history, memory or files are included. Copy an answer or explicitly insert one into the chat draft; neither answer is automatically saved or submitted. Stop cancels remaining work. This is a bounded per-question comparison, not a general benchmark or evidence of superiority over another product.

### Model quality check (v73)

Use Model quality check from the Work panel or /quality test. Choose up to three of six fixed synthetic questions and Fast, Deep or both routes (maximum six explicit model requests). Each result records the actual reported provider/model, timings and exact or structural JSON match to a local expected answer. Report planned, attempted, completed and matched counts separately. A provider/session limit halts remaining requests without retries. Download a JSON report; no user chat/memory/files or expected answers are sent. This is a small repeatable smoke test, not a general intelligence or product superiority benchmark. See [QA-v73.md](QA-v73.md) for the evidence-based delta to the original 138-row audit.
