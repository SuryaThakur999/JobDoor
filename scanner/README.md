# Fast scan

Reads open roles from employer boards with a local browser engine
([blood-browser](https://github.com/context-dot-dev/blood-browser)) instead of a browser tab.

The app's feed view reads public ATS feeds from the tab. That path is limited to providers that
send CORS headers, cannot read a page whose listings are built by JavaScript, and stops when the
tab closes. This scanner runs the same reads from Node with a warm page service: parallel, cached,
and able to read rendered boards.

## Run it

```sh
node scanner/cli.mjs --markets leipzig,berlin,frankfurt --out listings.json
node scanner/cli.mjs --markets leipzig --no-details --fresh     # titles and links only
node scanner/serve.mjs --port 4177                              # local service: /health, /listings?markets=leipzig
JOBDOOR_SCAN=1 npm start                                        # the app's feed uses the scanner
```

First run downloads nothing permanent: `npx @context-dot-dev/blood-browser` starts the page service
on a loopback port. Descriptions already read are kept in `.scan-cache.json`, so a repeat scan only
renders what is new.

## What it reads

| Mode | Providers | How |
| --- | --- | --- |
| Feed | Greenhouse, Lever, Ashby, Personio (XML), SmartRecruiters | documented public listing feeds |
| Rendered | Personio job pages, Zalando | page service: `links`, then `text` per posting |

Boards live in `scanner/boards.mjs`. Every rendered host is checked against its `robots.txt` first,
and a board that fails is skipped, never retried in a loop.

## Measured on this machine (2 vCPU, 2 GB, 31 Dec 2026)

| Run | Result |
| --- | --- |
| 19 boards, 3 markets, cold | 375 market listings, 258 with ad text, 36 pages rendered, 10.0 s |
| same, warm cache | 375 listings, 0 pages rendered, ~5 s |
| 36 posting pages, blood-browser, 6 in flight | 15.5 s, peak RSS 935 MB |
| 36 posting pages, headless Chromium (Playwright), 6 tabs | 11.5 s, peak RSS 1,462 MB |

blood-browser is not faster than Chromium on heavy job pages; it needs about a third less memory,
starts in about a second instead of two, and gives one HTTP API for reading pages. The speed win for
JobDoor comes from running the scan in one warm local process in parallel with a cache, and from
reading boards a browser tab cannot reach.

## Known limits

- Cloudflare walls: SAP posting pages render the listing links but answer a bot check on the detail
  page, so they are not in the catalogue.
- Rendered boards give titles and links first; the ad text needs one page read per posting, which is
  what the cache is for.
- Locations on rendered boards are not in the listing links; the app's matcher reads them from the ad
  text.
- Only public listings, one request per page, no login, no CV or profile data leaves the machine.
