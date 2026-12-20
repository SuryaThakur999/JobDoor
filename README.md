<p align="center"><img src="assets/jobdoor-home.webp" alt="JobDoor's start screen: choose a CV, review matches, then save a draft" width="100%"></p>
<h1 align="center">JobDoor</h1>
<p align="center"><em>Find jobs in Germany. See why they match your CV.</em></p>
<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-0ea47a?style=flat" alt="MIT license"></a>
  <img src="https://img.shields.io/badge/browser-EN%20%2F%20DE-5b5bd6?style=flat" alt="English and German">
  <img src="https://img.shields.io/badge/CV-local%20processing-372b64?style=flat" alt="CV processed on your device">
  <img src="https://img.shields.io/badge/status-browser%20preview-52637a?style=flat" alt="Browser preview">
</p>
<p align="center"><a href="https://career-check-demo.surge.sh/">Try the browser preview</a> · <a href="#quick-start">Run locally</a> · <a href="#how-it-works">See the walkthrough</a></p>

Job boards give you a list. JobDoor puts a line from the job ad next to the line from your CV that explains why the role is on the list. You can check whether the ad asks for German, edit a cover letter draft, and put it in your tracker. Nothing is sent to an employer.

## Quick start

Open the [browser preview](https://career-check-demo.surge.sh/) and select **Try a sample CV**. No account or download needed. The sample uses a fictional CV with the public job feed.

To run the browser app from this repository, use Node.js 22.24 or newer:

```sh
cd react-ui
npm ci
npm run dev
```

Open the local address Vite prints. The app starts in English; use **DE** to switch to German. You can also run `npm test` at the repository root for the local unit tests, or in `react-ui/` for the browser app's matching tests.

## How it works

### 1. Start with your CV

Choose a PDF with selectable text or a TXT file, up to 10 MB. You can also paste the text. JobDoor reads it in your tab and fetches the first page of Arbeitnow's public listings separately. Your CV and filters are not sent in that request.

### 2. Check the reason, not a score

A match is a skill term JobDoor found in both the ad and your CV. Open a role to see the two quotes and the language, education or work-authorization wording we could find. An unstated requirement is still unknown. The employer's original wording stays in its original language.

![JobDoor compares the quoted Excel and HubSpot text from a fictional posting with excerpts from a fictional student CV](assets/jobdoor-matches.webp)

### 3. Edit the draft and keep your place

JobDoor makes a starting draft from the evidence you supplied. Add why you want the job and read it back before applying. Save it to the Tracker, change its stage, or use **Open saved draft** to get the same text and supporting quotes back in the Application kit. You can print the letter or save it as an A4 PDF.

![JobDoor Tracker shows a role at Draft and an Open saved draft button](assets/jobdoor-tracker.webp)

![Application kit shows the saved letter and the job-ad and CV excerpts beside it](assets/jobdoor-kit.webp)

The walkthrough uses a fictional CV and postings in the real app. It does not show applications sent or interviews won.

## What this preview does not do

- It does not search the whole market or verify that every listing is still open. Check the original posting before applying.
- It does not read image-only or locked PDFs. Paste the text if you can select it elsewhere.
- Refresh clears the hosted workspace. The Tracker CSV keeps role and status data, not letters or CV excerpts.
- It has no account, model connection or live submission. Any sending rehearsal uses fictional data and sends nothing.

Prefer to check a specific ad? Open **Job check**, paste the posting, and review the quotes without using a CV.

## Repository

- `react-ui/`: browser app, English/German UI, local PDF reading, match review and Tracker.
- `public/`: shared job-ad checker, draft editor, export and print views.
- `server.mjs`: separate Node-based local preview. Run `npm start` in the repository root, then open the loopback address it prints. Use fictional data for that development path.
- [Release notes and limits](docs/STATUS.md) · [Production checklist](docs/RELEASE-GATES.md)

## License

[MIT](LICENSE) © 2026 Surya Thakur. Third-party dependencies and fonts retain their own licenses; see [Third-party notices](THIRD_PARTY_NOTICES.md). The job listings are separate from the source code. See [Arbeitnow's API documentation](https://www.arbeitnow.com/blog/job-board-api) before using the feed commercially.
