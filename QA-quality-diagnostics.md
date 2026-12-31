# Model quality diagnostics

The existing `/quality test` dialog now has Basic, Reasoning, Code reasoning, and Evidence-grounding presets (up to three cases per route; Fast/Deep or both, at most six explicitly confirmed requests). Twelve fixed fictional cases include multi-step arithmetic, Python state and branch tracing, latest-record selection, missing-evidence abstention, and unresolved evidence conflicts. Existing free-provider routes and request limits are unchanged. The dialog grades only completed responses against local answer keys. It never sends previous chats, personal memory, attachments, expected answers or scoring criteria to the provider.

Structured JSON diagnostics report malformed JSON, duplicate member names (including escaped equivalents), exact keys and their presence, nested type/value equality, and ordered array length and contents. Incomplete responses are not scored. Diagnostic details and reports contain the fictional prompt, expected result, exact local checks, and provider/model as stated by the server response. This does not execute model-generated code, browse sources, verify real-world facts, or establish general AI quality or superiority. Provider/model origin is not established by an interceptable browser test.

## Verification

- `node --check dist/quality81.js` passed.
- `CHROMIUM=/tmp/chromium python tests/quality81.py` passed at 390px and 1280px (original bounds, expected keys stay local, match counts, report and provider rate-limit guard).
- `CHROMIUM=/tmp/chromium python tests/quality-diagnostics125.py` passed at 390px and 1280px (code and evidence presets; wrong type/array length, unwanted or missing key, duplicate members including escaped keys, exact nested values and valid conflict abstention; report fixture-origin caveat; no extra model requests; no chat history transmission; manual selection reset).
- Browser requests were intercepted with deterministic fixture responses; no external model call, billing, provider configuration change, or live release testing occurred in this isolated work.
