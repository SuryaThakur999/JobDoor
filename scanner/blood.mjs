// Blood Browser driver: one warm local page service, many concurrent renders.
import { spawn } from 'node:child_process';
import { once } from 'node:events';

const DEFAULT_PORT = 9417;

export class BloodService {
  constructor({ port = DEFAULT_PORT, workers = 2, inFlight = 8, bin = null, log = () => {} } = {}) {
    this.port = port; this.workers = workers; this.inFlight = inFlight;
    this.bin = bin; this.log = log; this.child = null; this.startedAt = 0; this.requests = 0;
  }
  get base() { return `http://127.0.0.1:${this.port}`; }
  async start() {
    if (await this.healthy()) return this;
    const args = this.bin
      ? [this.bin, 'serve', '--port', String(this.port), '--workers', String(this.workers), '--in-flight', String(this.inFlight)]
      : ['-y', '@context-dot-dev/blood-browser@latest', 'serve', '--port', String(this.port), '--workers', String(this.workers), '--in-flight', String(this.inFlight)];
    this.child = spawn(this.bin ? 'sh' : 'npx', this.bin ? ['-c', args.join(' ')] : args, { stdio: ['ignore', 'pipe', 'pipe'] });
    this.child.stderr.on('data', d => this.log(String(d).trim().slice(0, 300)));
    const deadline = Date.now() + 45_000;
    while (Date.now() < deadline) {
      if (await this.healthy()) { this.startedAt = Date.now(); return this; }
      await new Promise(r => setTimeout(r, 400));
    }
    throw new Error('blood_service_unavailable');
  }
  async healthy() {
    try {
      const r = await fetch(`${this.base}/health`, { signal: AbortSignal.timeout(1500) });
      return r.ok && (await r.json()).ok === true;
    } catch { return false; }
  }
  async stop() {
    if (!this.child) return;
    this.child.kill('SIGTERM');
    try { await once(this.child, 'exit'); } catch {}
    this.child = null;
  }
  async call(kind, page) {
    const r = await fetch(`${this.base}/v1/${kind}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(page), signal: AbortSignal.timeout((page.timeout_ms ?? 25_000) + 15_000),
    });
    this.requests++;
    const body = await r.json().catch(() => null);
    if (!r.ok || !body) throw Object.assign(new Error('render_failed'), { status: r.status, body });
    if (body.status && body.status >= 400) throw Object.assign(new Error(`http_${body.status}`), { status: body.status });
    return body;
  }
  links(url, opts = {}) { return this.call('links', { url, json: true, timeout_ms: 25_000, ...opts }); }
  text(url, opts = {}) { return this.call('text', { url, json: true, timeout_ms: 25_000, ...opts }); }
}

export async function withBlood(options, fn) {
  const service = new BloodService(options);
  await service.start();
  try { return await fn(service); } finally { await service.stop(); }
}

// Bounded parallelism that keeps a stable shape for callers.
export async function pool(items, limit, worker) {
  const out = new Array(items.length); let next = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    for (;;) {
      const i = next++; if (i >= items.length) return;
      try { out[i] = await worker(items[i], i); }
      catch (e) { out[i] = { error: String(e.message || e) }; }
    }
  });
  await Promise.all(runners);
  return out;
}
