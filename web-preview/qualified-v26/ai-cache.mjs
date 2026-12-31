// Two jobs, both additive: (1) remember what the writer already answered, so the
// same job and CV never cost a second call; (2) when the writer is out of budget,
// say so plainly instead of failing silently.
const ENDPOINT = 'https://rewrite-svc.vercel.app/api/rewrite';
const STORE = 'jd-ai-cache-v1';
const TTL = 14 * 864e5;
const read = () => { try { return JSON.parse(localStorage.getItem(STORE) || '{}'); } catch { return {}; } };
const save = (o) => { try { localStorage.setItem(STORE, JSON.stringify(o)); } catch {} };
const hash = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + '.' + s.length.toString(36); };

let shown = false;
function showLimit(text, heading) {
  if (shown) return; shown = true;
  const bar = document.createElement('div');
  bar.id = 'jd-ai-limit';
  bar.setAttribute('role', 'status');
  bar.setAttribute('aria-live', 'polite');
  const title = document.createElement('strong');
  title.textContent = heading || 'AI writer is at its limit';
  const body = document.createElement('p');
  body.textContent = text;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.textContent = 'Dismiss';
  btn.setAttribute('aria-label', 'Dismiss this notice');
  btn.addEventListener('click', () => bar.remove());
  bar.append(title, body, btn);
  Object.assign(bar.style, {
    position: 'fixed', left: '50%', bottom: '18px', transform: 'translateX(-50%)',
    zIndex: '60', display: 'grid', gridTemplateColumns: 'auto 1fr auto', alignItems: 'center',
    columnGap: '14px', rowGap: '4px', maxWidth: 'min(92vw, 660px)', padding: '14px 16px',
    borderRadius: '14px', background: '#fff', border: '1px solid rgba(10,12,17,.10)',
    boxShadow: '0 18px 40px -18px rgba(10,12,17,.35)', fontSize: '14px', lineHeight: '1.45',
    color: '#0a0c11', textAlign: 'left'
  });
  Object.assign(title.style, { fontWeight: '660', whiteSpace: 'nowrap', fontSize: '14px' });
  Object.assign(body.style, { margin: '0', fontSize: '14px', lineHeight: '1.45', color: '#3b4250' });
  Object.assign(btn.style, { marginLeft: 'auto', border: '1px solid rgba(10,12,17,.14)', background: '#fff',
    borderRadius: '10px', padding: '6px 12px', fontSize: '13px', minHeight: '34px', whiteSpace: 'nowrap', cursor: 'pointer' });
  document.body.appendChild(bar);
}


// The PDF in the kit carries the letter the model wrote, while the box on the
// page is the editable template draft. Show the PDF letter next to it, labelled,
// so nobody reviews one text and downloads another.
const letterByTitle = new Map();
// The writer returns the panel verdict with every CV. Keep it per job so the kit
// can show the score next to the documents instead of losing it in the response.
const panelByTitle = new Map();
function rememberPanel(body, data) {
  if (!data || typeof data.panel !== 'number') return;
  let b = {}; try { b = JSON.parse(body); } catch {}
  const t = String(b.jobTitle || '').trim().toLowerCase();
  if (t) panelByTitle.set(t, { panel: data.panel, attempts: data.attempts, firstScore: data.firstScore });
}
if (typeof window !== 'undefined') window.__jdPanelFor = (title) => panelByTitle.get(String(title || '').trim().toLowerCase()) || null;
function showPdfLetter() {
  const entry = [...letterByTitle.values()][letterByTitle.size - 1];
  if (!entry) return;
  // smallest element that names the cover letter draft and contains a textarea
  let host = null;
  for (const el of document.querySelectorAll('div,section,form')) {
    if (!/Cover letter draft/i.test(el.textContent || '')) continue;
    const ta = el.querySelector('textarea');
    if (!ta) continue;
    if (!host || el.textContent.length < host.textContent.length) host = el;
  }
  if (!host) return;
  const ta = host.querySelector('textarea');
  if (!ta || !ta.parentElement) return;
  let block = host.querySelector('[data-jd-pdf-letter]');
  if (!block) {
    block = document.createElement('div');
    block.setAttribute('data-jd-pdf-letter', '1');
    Object.assign(block.style, { border: '1px solid rgba(10,12,17,.10)', borderRadius: '12px', padding: '12px 14px', margin: '10px 0', background: '#f8fafd', fontSize: '13.5px', lineHeight: '1.55', color: '#3b4250', whiteSpace: 'pre-wrap' });
    const head = document.createElement('p');
    head.textContent = 'This is the letter inside your PDF. The box below is your editable draft and is not the file.';
    Object.assign(head.style, { margin: '0 0 8px', fontWeight: '640', color: '#0a0c11', fontSize: '13px' });
    const body = document.createElement('div');
    body.setAttribute('data-jd-pdf-letter-body', '1');
    block.append(head, body);
    ta.parentElement.insertBefore(block, ta);
  }
  const body = block.querySelector('[data-jd-pdf-letter-body]');
  if (body && body.textContent !== entry) body.textContent = entry;
}
if (typeof document !== 'undefined') {
  new MutationObserver(() => showPdfLetter()).observe(document.documentElement, { childList: true, subtree: true });
}




const original = window.fetch.bind(window);
window.fetch = async function (input, init) {
  const url = typeof input === 'string' ? input : (input && input.url) || '';
  const method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
  if (!url.startsWith(ENDPOINT) || method !== 'POST') return original(input, init);
  const body = String((init && init.body) || '');
  const key = hash(body);
  const store = read();
  const hit = store[key];
  if (hit && hit.at && Date.now() - hit.at < TTL) {
    rememberPanel(body, hit.data);
    return new Response(JSON.stringify(hit.data), { status: 200, headers: { 'Content-Type': 'application/json', 'X-JD-Cache': 'hit' } });
  }
  const res = await original(input, init);
  if (res.status === 429 || res.status >= 500) {
    let payload = {};
    try { payload = await res.clone().json(); } catch {}
    const down = payload.code === 'writer_unavailable' || res.status >= 500;
    showLimit(
      payload.error || (down ? 'The AI writer is unavailable right now. Everything else still works: your CV, the matches and the standard letter.' : 'The AI writer has reached its limit for today. It comes back at 09:00 (Berlin time). Your CV, the matches and the standard letter still work.'),
      down ? 'AI writer is unavailable' : 'AI writer is at its limit'
    );
    return res;
  }
  if (res.ok) {
    try {
      const data = await res.clone().json();
      if (data && (data.letter || data.cv)) {
        store[key] = { at: Date.now(), data }; save(store);
        rememberPanel(body, data);
        
        if (data.letter) { letterByTitle.set(key, data.letter); setTimeout(showPdfLetter, 50); }
      }
    } catch {}
  }
  return res;
};
