# Production release gates

## What the browser beta proves

- Local PDF/TXT intake, automatic scan of the German-board subset of a public first page, ranked evidence overlap, quote-first evidence, draft review and tracking work together.
- Chromium desktop and 390/320 px checks exercise the live flow. Separate isolated test uses an existing private CV and frozen public feed input, without transmitting it.
- No raw user documents are published. Provider traffic is a fixed public feed request (no CV, auth, cookie or referrer). No AI or real submissions are enabled.

## Before general release

| Gate | Pass evidence needed |
| --- | --- |
| Ranking | With consent, run redacted examples for several occupations and German/English CV styles. Report shortlist precision, missed competencies, seniority mismatch, and hard-gate quote accuracy. Do not market evidence overlap as eligibility. |
| Feed | Verify permitted sources, liveness, source attribution, region coverage, deduplication, freshness and safe rate caps. Keep the reason for excluded postings, and never mark a stale or unverified URL as open. |
| Document intake | Measure layout extraction across multilingual, multi-column and accessible PDFs. Test rejection of unreadable, encrypted, large and scanned files without silently showing matches from a stale CV. Test Safari/iPhone and Firefox, label unsupported platforms. |
| Data lifecycle | Keep the hosted beta tab-only. Before persistent use, verify actual macOS/Linux/Windows key-store access and downgrade refusal, handling of corrupt/locked stores and migrations, successful delete/reopen, and private exports. Do not claim that the OS sandbox, swap, browser extensions or crash reporting are controlled by this app. |
| Local and optional AI | Keep the zero-cost deterministic path. Only ship a separate provider path with verified no-overage behavior, account/workspace scope, explicit exact-field consent, and no fallbacks. Local model mode must show OS-verified local-only transport. |
| Application effects | Keep everything in review or sandbox until an employer/ATS-authorized submission route is independently verified and the user has approved the exact recipient, documents and answers. No headless application workers or silent retries. |
| Distribution and operations | Set the reviewed brand. Test signed native installers where relevant, staged releases and rollback, serve strict headers, audit dependencies and notices, map the incident/contact route, and confirm keep/delete policy before a public launch. |
