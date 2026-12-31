# Voice turn review and browser fallback

- Voice conversation now defaults to explicit review/edit of finalized recognized text. A session-specific automatic-send preference can be enabled before listening, and resets on ending or closing.
- Final recognition releases the microphone before preparing the chat turn. Stale recognition or playback callbacks cannot auto-submit or restart a microphone. Mute, explicit retry, interrupt, pause and hands-free mode remain available. After an explicit mute/unmute, the microphone does not reopen without another user action.
- Typed turns use the same AI chat conversation when browser speech recognition is unavailable or microphone permission is denied. When speech playback is unavailable, the reply stays onscreen. The normal voice controls continue when supported.
- Existing draft/attachments/chat tool selections are guarded: no voice send occurs with them present. Unsent typed/recognized text remains within the current dialog until closed. End stops the microphone/playback, not an already-sent model request.
- Fixed a race in which the form's asynchronous routing could finish setting busy after voice prematurely ended. Voice now checks the form's terminal completion rather than immediately after requestSubmit.

## Evidence
- `CHROMIUM=/tmp/chromium python tests/voice-turn125.py` PASS at 390 px and 1280 px. Deterministic speech recognition/synthesis and AI stream fixtures, actual voice dialog controls, four intercepted model requests per profile including initial chat, no real microphone or external provider use. Review/edit, explicit send, auto-send opt-in/reset, stale result blocking, playback interrupt, mute, draft preservation, denial and unsupported typed/text reply fallback.
- `CHROMIUM=/tmp/chromium python tests/cloud-stream101.py` PASS all 8 cases (completed, truncated, missing, malformed, empty, timeout and stop).
- `CHROMIUM=/tmp/chromium python tests/mobile-keyboard113.py` PASS at 390 and 402 px (synthetic keyboard geometry and Chromium touch gestures).

Actual device microphone permissions, supported OS speech engines, playback latency, and native iPhone remain unverified. This is browser turn-taking, not full-duplex realtime audio or a native voice model; native video generation and actual multi-user collaborative editing need independent provider/backend integrations and real device/account tests.
