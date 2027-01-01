# V151 live Groq responsive repair acceptance
Date: 1 January 2027, production nox.devs.surf, signed-in browser phone-frame (not a physical iPhone). Only the existing synthetic Clay & Chai QA project was used, no user photos, private portfolio, real checkout or new provider authorization.

- In the previously repaired fictional four-file app, added a deliberately unsaved `.cta{width:650px}` to the working copy. Measured index.html at phone 390px: 283px horizontal overflow; tablet 768px: 0px. Selected only the measured phone finding, reviewed all four exact source files and drafted/sent once.
- Actual response was labeled Groq · Cloud. It returned the four file contents and CSS with `.cta{text-decoration:none;max-width:100%;width:auto}`, but the outer JSON closing delimiter was `}` instead of `]`. V150 correctly rejected the invalid wrapper. The original artifact was restored using the app UI without saving the synthetic edit.
- After V151 deployed, reloaded the same saved raw model response: four-file app card appeared with clear recovery notice. No second model call, source-string edit or fabricated content. Exact sent/returned **measured layout comparison** on the live phone-frame:
  - index.html, 390px: **283px → 0px** horizontal overflow.
  - index.html, 768px: 0px → 0px.
  - index.html, 1280px: 0px → 0px.
- Exact static diagnostic comparison: one intentional issue before and after, no new listed issue. On the interactive returned app, selected 390px, clicked Menu, reached menu.html and Masala chai heading; Add changed Bag 0→1. Switched to 1280px, count remained 1; Add changed it to 2. Closed preview. No publication or persistent application checkout.
- This is one controlled actual model reply with safe JSON wrapper recovery, measured responsive improvement, and two exercised interactions; not a broad model benchmark, native device test, full runtime certification, or proof of internet-connected backend. The original saved fictional artifact remains intact; the separate synthetic QA result remains in its existing QA chat.

