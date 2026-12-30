# Nox v50 review · 30 December 2026

Source starts at main 30f784a and includes preview recovery 3926285. This is a bounded regression review. Counts refer to reproducible cases or source findings in the reviewed paths.

## Findings addressed since main

1. Failed private preview loads had no retry action.
2. Preview saves misreported non-conflict errors as conflicts.
3. Preview JSON size checks used characters instead of UTF-8 bytes.
4. Late deployment completion could take over a reopened dialog.
5. Model routing could run before the deep query classifier loaded on draft restoration.
6. The offline shell omitted the previews script.
7. The offline shell missed the versioned image script URL.
8. Service worker registration was localhost-only and could throw synchronously in restricted contexts.
9. Image batch cancellation could discard the prompt after a partial result.
10. New chat, chat navigation and temporary mode could silently discard a draft from the reviewed controls.
11. Android targeted the old Site instead of the current web application.
12. iOS discarded streamed partial responses on interruption.
13. iOS showed truncated streams as completed responses.
14. iOS image-only turns did not reliably scroll into view.

Four original suite failures (image harness, cache inventory, model picker and browser navigation) overlapped with these paths. They are not four additional product bugs. The model manager is now exposed from the model menu. The chat and embedding workers prefer a same-origin runtime prepared with SHA-256 checks. Running node dist/prepare-runtime.mjs --required requires curl and HTTPS access. A missing distribution falls back to the CDN. Model weights still download separately.

## Comparison and remaining work

| Workflow | Web and Android viewer | iPhone source |
|---|---|---|
| Search and organization | Workspace search across saved text, archives, project names and Library filenames. Local browser records. | Session search, pin, archive, rename and delete. No persistence across restarts. |
| Drafts and recovery | Stop and retry, model diagnostics and draft restoration. | Stop, partial recovery and regenerate in a new chat. |
| Images and attachments | Existing image workflows need configured providers. Android adds document picker support. | Photo selection, gallery and edits. General document chat is pending. |
| Voice | Browser support varies. Android wrapper denies native permissions. | Read aloud. Hands-free duplex voice is pending. |
| Data, projects and tools | Local CSV, projects, Canvas, research and companion tools have narrower integration and collaboration support. | No native equivalents for full data analysis, project collaboration or scheduled tasks. |
| Sync and accounts | Existing optional sync is not verified across physical devices. | Session only. Private provider authentication still needs device testing. |

[ChatGPT capabilities](https://help.openai.com/en/articles/9260256) · [Finding chats and files](https://help.openai.com/en/articles/10056348) · [Mobile experience](https://help.openai.com/en/articles/20001723)

## Verification

23 Node suites, Python server suite (8 cases), six Playwright scripts including workspace50.py. Browser tests use local synthetic data, with simulated faults and provider operations where indicated. Android Java compiled against Android 15 framework classes using ECJ. No signed APK or IPA. Swift syntax was parsed separately. The private iOS source is delivered separately. No guarantee of full model accuracy, device parity or general offline operation.

Mini worker smoke test with local model weights, single-threaded Chromium and external browser requests blocked returned Paris in 5.39 s cold and identified France in 3.55 s warm. This excludes the initial download. The second reply used a sentence despite the one-word instruction.
