<p align="center"><img src="assets/jobdoor-home.webp" alt="JobDoor's start screen: choose a CV to match jobs and prepare application documents" width="100%"></p>
<h1 align="center">JobDoor</h1>
<p align="center"><em>Find jobs in Germany. See why they match your CV.</em></p>
<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-0ea47a?style=flat" alt="MIT license"></a>
  <img src="https://img.shields.io/badge/browser-EN%20%2F%20DE-5b5bd6?style=flat" alt="English and German">
  <img src="https://img.shields.io/badge/CV-local%20processing-372b64?style=flat" alt="CV processed on your device">
  <img src="https://img.shields.io/badge/status-browser%20preview-52637a?style=flat" alt="Browser preview">
</p>
<p align="center"><a href="https://career-check-demo.surge.sh/">Try the browser preview</a> · <a href="#quick-start">Run locally</a> · <a href="#how-it-works">See the walkthrough</a></p>

Choose your CV once. JobDoor finds roles in Germany and prepares a tailored CV and cover letter for your top matches. See what from your CV earned each spot. Your CV stays in the browser, and you decide what to send.

## Quick start

Open the [browser preview](https://career-check-demo.surge.sh/) and select **Try a sample CV**. No account or CV upload to a server. The sample uses a fictional CV with the public job feed and will not open an employer site.

To run the browser app from this repository, use Node.js 22.24 or newer:

```sh
cd react-ui
npm ci
npm run dev
```

Open the local address Vite prints. The app starts in English; use **DE** to switch to German. You can also run `npm test` at the repository root for the local unit tests, or in `react-ui/` for the browser app's matching tests.

## How it works

### 1. Start with your CV

Choose a searchable PDF or TXT (up to 10 MB), or paste the text. JobDoor reads it in your tab and fetches the first page of Arbeitnow separately. It ranks up to three top matches for you and shows matching CV terms for each role. This is evidence overlap, not a prediction about hiring or eligibility.

![JobDoor shows a three-role shortlist with the matching skills, ready documents, three CV template choices, and an Apply button per role](assets/jobdoor-shortlist.webp)

### 2. Pick a CV template

JobDoor prepares two documents per top match: a tailored A4 CV and an editable cover letter. It highlights relevant wording from your CV without inventing experience. **Continental** has serif headings and aligned dates; **Academic Classic** is a conservative single-column design; **Modern Professional** uses simple accent rules. Open **Preview documents** to see the actual PDF or edit the draft.

![Continental CV exported by JobDoor, showing a name and contact header, aligned dates, and original evidence beside clear section headings](assets/jobdoor-cv-continental.webp)

[Academic Classic preview](assets/jobdoor-cv-classic.webp) · [Modern Professional preview](assets/jobdoor-cv-modern.webp)

### 3. Apply on the listing

**Apply** downloads the CV and cover letter together in a ZIP and opens the Arbeitnow listing in a new tab. Unzip the files and attach them on the employer’s application site if applications are open. You submit there; JobDoor sends nothing. You can download each PDF separately, or save a draft in the Tracker to reopen its exact text and the evidence behind it.

The screenshots use a fictional CV and fictional jobs in the real app. They do not show applications sent or results obtained.

## What this preview does not do

- It does not search the whole market or verify that every listing is still open. Check the original posting before applying.
- Image-only, locked or unreadable PDFs may need pasted text. Check the exported text and layout before attaching your CV.
- Refresh clears the hosted workspace. The Tracker CSV keeps role and status data, not letters or CV excerpts.
- It has no account, model connection or live submission. Any sending rehearsal uses fictional data and sends nothing.

Prefer to check a specific ad? Open **Job check**, paste the posting, and review the quotes without using a CV.

## Repository

- `react-ui/`: browser app, English/German UI, local PDF reading, match review and Tracker.
- `public/`: shared job-ad checker, draft editor, export and print views.
- `server.mjs`: separate Node-based local preview. Run `npm start` in the repository root, then open the loopback address it prints. Use fictional data for that development path.
- [Release notes and limits](docs/STATUS.md) · [CV layout benchmark](docs/CV-LAYOUT-BENCHMARK.md) · [Production checklist](docs/RELEASE-GATES.md)

## License

[MIT](LICENSE) © 2026 Surya Thakur. Third-party dependencies and fonts retain their own licenses; see [Third-party notices](THIRD_PARTY_NOTICES.md). The job listings are separate from the source code. See [Arbeitnow's API documentation](https://www.arbeitnow.com/blog/job-board-api) before using the feed commercially.
