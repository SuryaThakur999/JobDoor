# REA on blood-browser (github.com/context-dot-dev/blood-browser)

Read on 31 Dec 2026 at commit `f0302b6`, run on this machine (2 vCPU, 2 GB, x86-64 with AVX2).
Package `@context-dot-dev/blood-browser` 0.1.13, MIT.

## What it is

One 28 MB native binary that is a command line, an HTTP page service and a browser engine. The
engine is written in Blood, a language where every function names the host services it may use, so
page code cannot open a file or a socket; all I/O goes through a policy layer. No Chromium inside.

Process model, from `docs/ARCHITECTURE.md`: one service process fronting pooled worker processes,
one page per worker, pages that can reach each other (a popup with an opener) share a process. A
worker is reused sequentially, never for two live page groups. Arenas and `u32` indexes instead of
pointers; layout, style and JavaScript are computed only when read.

## What it gives a scanner

- `blood-browser <cmd> URL` for one page: `html`, `markdown`, `text`, `links`, `metadata`, `tables`,
  `extract --spec`, `screenshot`, `pdf`, `eval`, `render --outputs`.
- `serve` exposes the same reads as an HTTP API (`/v1/text`, `/v1/links`, `/v1/extract`, …) with warm
  workers, in-flight limits and a queue. This is the useful shape for a job scan: one process, many
  pages at once, JSON back.
- `serve --cdp` and `serve --webdriver` drive existing Playwright/Puppeteer/Selenium scripts.
- `mcp` for agent tool use. Not used here.

## Measured, not quoted from their README

| Workload | blood-browser | headless Chromium (Playwright 161) |
| --- | --- | --- |
| 36 real job pages, 6 at a time | 15.5 s, 24 pages read, peak RSS 935 MB | 11.5 s, 24 pages read, peak RSS 1,462 MB |
| 18 job pages, 8 vs 4 at a time | 5.2 s, 16 read, 991 MB | 5.9 s, 13 read, 880 MB |
| service start | 0.6–1.0 s | 2.2 s (first launch, warm profile) |

So: on heavy job pages blood-browser is not faster than Chromium. It needs roughly a third less
memory at equal concurrency, starts in about a second, and returns clean JSON without a driver. The
job-scan speed comes from the scan design (one warm service, parallel reads, a cache), not from the
engine beating Chrome.

## Where it does not help

- Cloudflare-protected sites still answer a bot check: SAP listing pages render the links, SAP
  posting pages return "Just a moment…". A browser engine does not get through that.
- Heavy pages cost 1–4 s each regardless of engine; ad text for 36 postings is ~10 s on this box.
- No persistent session by default; cookie jars are per request unless a `session` name is passed.

## Security posture

- Pages get no authority; page text is treated as data by its own agent layer.
- The binary is a released artifact; source is in the repo but a build needs ~20 GB of memory.
- Strings scan: no analytics or telemetry SDK endpoints. Outbound hosts in the binary are the pages
  you ask for, plus LLM/search providers used only in `agent` mode (not used here), `api.github.com`
  for update checks, and `api.context.dev` for agent web search with the user's own key.
- The installer (`install.sh`) downloads a release binary and adds it to `~/.local/bin`; the npm
  package runs the same binary. This scanner uses `npx` without installing anything globally.
