# Nox.AI

**An AI assistant platform in active development by Aayush Barot.**

Nox combines browser-local AI conversations, document retrieval, research and productivity tools in a unified workspace. This is an experimental development snapshot, not a production-ready replacement for hosted AI platforms.

[Live preview (access may be restricted)](https://nox.aayush150706.chatgpt.site)

## v26 — 29 December 2026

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

## Roadmap

- Real-device and model evaluation, mobile layout and accessibility.
- Account isolation, provider permissions and security review.
- Reliable deployment, custom domain and native application builds.

## Author and copyright

Developed by [Aayush Barot](https://github.com/ayush-barot).

Copyright © 2026 Aayush Barot. All rights reserved for original project material. Public visibility does not grant permission for commercial use, redistribution or derivative works, except as permitted by applicable law or GitHub's terms. Third-party components and assets retain their respective rights and licenses. See [COPYRIGHT.md](COPYRIGHT.md).
