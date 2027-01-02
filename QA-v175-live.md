# V175 production photo smoke — 2 January 2027

Production Settings showed Nox 175, up to date and Cloud connected. Hosted workflow 53266205858 passed and the production image script matched the released Git blob. Used the signed-in mobile-frame page for a new fictional QA chat, with no personal input. Temporarily enabled remembered Cloudflare image processing for these synthetic requests, then revoked it again (off verified; existing photos unchanged). No new paid provider, no test of user-specific failing prompt or physical iPhone.

| Operation | Observed result | Acceptance |
| --- | --- | --- |
| Normal prompt, “Generate 2 portrait photos of a red ceramic teacup on a pale wooden table, soft natural window light, no text or logo.” | 2 of 2 saved, both actual loaded 768×1024 outputs; first red cup had one handle, second red cup had two handles. | Delivery/count pass for this bounded test. |
| “Make the second photo's red ceramic teacup cobalt blue, keep the same two handles, white interior, table, framing and lighting.” | Editing route, attached previous reference, third loaded 768×1024 image returned. It retained the two handles, white interior and framing, but the cup **remained red**. | Valid image delivery and intended source/scene, **requested color change failed**. Not counted as an edit-fidelity pass. |

All three output files loaded; two new photos and one attempted reference edit. No further retries or stress tests. The evidence chat is named `V175 Photo batch and edit fidelity QA`. This is a direct production provider sample, not proof of universal image success. The uncontrolled provider's edit quality is independent of UI delivery; for a simple color change, a deterministic optional local tool may be more reliable than repeating generation.
