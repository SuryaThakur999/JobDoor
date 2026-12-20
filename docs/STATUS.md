# Preview status | 20 December 2026

This is original development source and synthetic fixtures. The upstream career-ops repository was used as a behavioral reference and is not bundled. The temporary working name is not a trademark or launch claim.

## Browser demo

The JobDoor browser beta starts in English, with a German toggle. The main path reads a PDF/TXT CV in the tab, queries the public Arbeitnow first page independently of the CV, automatically ranks up to three matches and builds a local CV and cover letter for each. Three A4 templates are available. Apply downloads a ZIP and opens the source listing; the user attaches and submits on the employer site. An unreadable PDF opens instructions and a text box; no-match results show an unranked list. The Tracker opens the exact saved draft. Work stays in this tab until reload. There are no accounts, registrations, AI calls or applications sent. The separate Sample listings page is fictional. The React app is separate from the Node local preview.

The synthetic CV flow, failure/recovery branches, filters, and exact tracker reopen were tested with Chromium and WebKit. Each browser also completed the public-feed path. The seven routes were audited in English and German. Chromium generated the reviewed sample CV and letter PDFs as single A4 pages without app controls or placeholders. This is not physical-device validation or proof of market-wide coverage or job availability. The personal CV previously used in private testing is not in this package or the browser bundle.

## Local preview

Verified on Linux with Node 22.24.0 and Chromium: 42 core tests (16 separate CV intake and kit tests in the React project), including a normal in-memory preview that restarts clean, and 11 browser checkpoint groups for both languages, quote-first readiness, the discovery fixture, comparison, evidence-based preparation, manually reviewed BYO-AI text preview, A4 CV PDF, a disposable test database, CSV export, encrypted backup and restore, sandbox send rehearsal, narrow-phone layout, and explicit workspace clear. The isolated run made no external browser requests. A separate read-only check of the documented public Arbeitnow endpoint validated 50 normalized first-page rows, not current application availability. Local discovery remains Europe-wide; select a location filter.

The readiness engine was independently checked against 20 employer or ATS pages. The third rerun found zero unsupported hard labels across three input types; bounded-role and full-page inputs surfaced 74/74 reconciled required field pairs. That is pair-level coverage, not complete clause recall or a claim about all listings. Real participant validation is pending.

Remaining release gates: platform-specific native installation tests and real OS keychain verification (the included prototype is not wired into the browser or web server), direct model OAuth and eligible/no-overage verification, local model sidecar verification, participant pilot, and separate authority for any live submission. Keep real data out of the Node QA and sample-fixture workflows. No money was spent on the browser demo.
