# v16 incremental security review (not a comprehensive audit)

- Notebook endpoints bind user to authenticated session and Personal/Business workspace; SQLite compare-and-swap transaction prevents stale writes. Two-account negative checks passed. Notebook contents are unencrypted; no claim of encrypted cloud sync. Old browser profile data is not migrated.
- Model plans must match strict text grammar, selected tool allowlist, arithmetic validator and list-only connector operations. The existing workflow requires separate user review. Model-generated output never directly executes commands.
- Spoken camera session has explicit consent, limited turns/time, stop and hidden-tab/close handlers. Browser speech services may process speech online. In-flight provider work may finish after UI cancellation. Actual media behavior remains untested.
- DOI verification sends only identifier to fixed Crossref endpoint, no credentials; validates returned identifier and title, not facts. Live request untested.
- HTTP handler denies directory listing and transfer encoding, adds socket timeout; retains loopback binding and existing Origin/Host/session protections. No comprehensive penetration test, dependency audit or public-hosting approval.
- Model benchmark uses synthetic prompts, not private history. Provider metrics use reported counts/load duration where available; no model accuracy or performance claim.
- Browser navigation is blocked by administrator policy in this environment. No production deployment, real device testing, Windows executable or Android APK verified. No access to original private Site source connector. Do not publish this companion directly.
