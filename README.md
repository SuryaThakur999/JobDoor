<p align="center"><img src="assets/jobdoor-home.webp" alt="JobDoor's start screen: choose a CV to match jobs and prepare application documents" width="100%"></p>
<h1 align="center">JobDoor</h1>
<p align="center"><em>Find jobs in Germany. See why they match your CV.</em></p>
<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-0ea47a?style=flat" alt="MIT license"></a>
  <img src="https://img.shields.io/badge/browser-EN%20%2F%20DE-5b5bd6?style=flat" alt="English and German">
  <img src="https://img.shields.io/badge/CV-local%20processing-372b64?style=flat" alt="CV processed on your device">
  <img src="https://img.shields.io/badge/listings-19%20employer%20boards-52637a?style=flat" alt="Reads 19 employer boards">
</p>
<p align="center"><a href="https://career-check-demo.surge.sh/">Try the browser preview</a> · <a href="#quick-start">Run locally</a> · <a href="#how-it-works">See the walkthrough</a> · <a href="#fast-listings">Fast listings</a></p>

Choose your CV once. JobDoor reads open roles from the employer boards below, shows what in your CV earned each match, and prepares a tailored CV and cover letter. Your CV stays in the browser, and you decide what to send.

## Quick start

Open the [browser preview](https://career-check-demo.surge.sh/) and select **Try a sample CV**. No account, no CV upload to a server.

To run the browser app from this repository, use Node.js 22.24 or newer:

```sh
cd react-ui
npm ci
npm run dev
```

Open the local address Vite prints. The app starts in English; use **DE** to switch to German. `npm test` at the repository root runs the local unit tests.

## How it works

### 1. Start with your CV

Choose a searchable PDF or TXT (up to 10 MB), or paste the text. JobDoor reads it in your tab and matches it against the roles it found, showing the CV terms behind each match. This is evidence overlap, not a prediction about hiring or eligibility.

![JobDoor shows a shortlist with the matching skills, ready documents, three CV template choices, and an Apply button per role](assets/jobdoor-shortlist.webp)

### 2. Pick a CV template

JobDoor prepares two documents per match: a tailored A4 CV and an editable cover letter. It highlights relevant wording from your CV without inventing experience. **Continental** has serif headings and aligned dates; **Academic Classic** is a conservative single-column design; **Modern Professional** uses simple accent rules. Open **Preview documents** to see the actual PDF or edit the draft.

![Continental CV exported by JobDoor](assets/jobdoor-cv-continental.webp)

[Academic Classic preview](assets/jobdoor-cv-classic.webp) · [Modern Professional preview](assets/jobdoor-cv-modern.webp)

### 3. Apply on the listing

**Apply** downloads the CV and cover letter together in a ZIP and opens the employer's posting in a new tab. Unzip the files and attach them on the employer's application site if applications are open. You submit there; JobDoor sends nothing. You can download each PDF separately, or save a draft in the Tracker to reopen its exact text and the evidence behind it.

The screenshots use a fictional CV and fictional jobs in the real app. They do not show applications sent or results obtained.

## Fast listings

The boards are read by `scanner/`, a local scan engine that reads the documented listing feeds of Greenhouse, Lever, Ashby, Personio and SmartRecruiters, plus pages that only exist after JavaScript runs, through [blood-browser](https://github.com/context-dot-dev/blood-browser).

```sh
npm run scan -- --markets leipzig,berlin,frankfurt --out listings.json
```

- 19 boards, about 1,800 listings, 375 in the German markets, in roughly 10 seconds cold and 5 seconds warm; ad text is cached so a repeat scan only reads what is new.
- Every rendered host is checked against its `robots.txt` first, one request per page, no login, and no CV or profile data leaves the machine.

The app shows a published snapshot first (50-230 ms instead of 1.3-1.6 s for a live read) and reads the boards live behind it. `.github/workflows/refresh-listings.yml` rebuilds the snapshots every three hours and commits them to the `snapshots` branch as a single commit. Snapshots older than six hours are ignored, so the app falls back to live reads rather than ever showing stale data as current. The engine, its measurements and its limits are documented in [scanner/README.md](scanner/README.md) and [scanner/BLOOD-BROWSER-REA.md](scanner/BLOOD-BROWSER-REA.md).

## What this preview does not do

- It does not submit applications, create accounts or connect to a model provider.
- Snapshots can be up to three hours old; press **check again** for a live read, and confirm the role is still open on the original site.
- Some employers sit behind bot protection and are not in the catalogue.
- Image-only, locked or unreadable PDFs may need pasted text. Check the exported text and layout before attaching your CV.
- Refresh clears the hosted workspace. The Tracker CSV keeps role and status data, not letters or CV excerpts.

Prefer to check a specific ad? Open **Job check**, paste the posting, and review the quotes without using a CV.

## Repository

- `react-ui/`: browser app, English/German UI, local PDF reading, match review and Tracker.
- `web-preview/`: the released build and its scan and match modules (`open-boards.mjs`, `fit-local.mjs`).
- `scanner/`: the local listing scan engine and its measurements.
- `public/`: shared job-ad checker, draft editor, export and print views.
- `server.mjs`: separate Node-based local preview. Run `npm start` in the repository root, then open the loopback address it prints. Use fictional data for that development path.
- `scripts/`: snapshot generation for the scheduled refresh.
- [Release notes and limits](docs/STATUS.md) · [CV layout benchmark](docs/CV-LAYOUT-BENCHMARK.md) · [Production checklist](docs/RELEASE-GATES.md)

## License

[MIT](LICENSE) © 2026 Surya Thakur. Third-party dependencies and fonts retain their own licenses; see [Third-party notices](THIRD_PARTY_NOTICES.md). The job listings are separate from the source code.
