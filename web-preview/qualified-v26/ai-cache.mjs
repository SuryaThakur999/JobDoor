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
function showLimit(text) {
  if (shown) return; shown = true;
  const bar = document.createElement('div');
  bar.id = 'jd-ai-limit';
  bar.setAttribute('role', 'status');
  bar.setAttribute('aria-live', 'polite');
  const title = document.createElement('strong');
  title.textContent = 'AI writer is at its limit';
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
    return new Response(JSON.stringify(hit.data), { status: 200, headers: { 'Content-Type': 'application/json', 'X-JD-Cache': 'hit' } });
  }
  const res = await original(input, init);
  if (res.status === 429) {
    let payload = {};
    try { payload = await res.clone().json(); } catch {}
    showLimit(payload.error || 'The AI writer has reached its limit for today. It comes back at 09:00 (Berlin time). Your CV, the matches and the standard letter still work.');
    return res;
  }
  if (res.ok) {
    try {
      const data = await res.clone().json();
      if (data && (data.letter || data.cv)) { store[key] = { at: Date.now(), data }; save(store); }
    } catch {}
  }
  return res;
};
