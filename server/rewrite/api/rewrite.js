// Cover-letter writer. The model key lives only in this deployment's env.
// Input: the job ad and the candidate's own CV text. Nothing is stored.
const MODEL = 'gemini-3.5-flash-lite';
const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;
const ALLOW = ['https://career-check-demo.surge.sh','http://127.0.0.1:8899','http://localhost:8899'];
const hits = new Map();
let day = '', dayCount = 0;
function gate(ip) {
  const now = Date.now(), today = new Date().toISOString().slice(0, 10);
  if (today !== day) { day = today; dayCount = 0; }
  if (dayCount >= 400) return 'This writer has reached its daily limit. Try again tomorrow.';
  const r = hits.get(ip) || { start: now, n: 0 };
  if (now - r.start > 3600e3) { r.start = now; r.n = 0; }
  if (r.n >= 8) return 'You have used the writer 8 times this hour. Try again later.';
  r.n++; hits.set(ip, r); dayCount++;
  return '';
}
function prompt(jobTitle, company, ad, cv) {
  return `You write one cover letter for one job, using only facts that appear in the CV below.
Rules, all mandatory:
- Use only employers, dates, titles, tools, metrics and achievements that the CV states. Never invent a number, employer, tool or result. If the CV has no relevant example, say less rather than adding one.
- Do not mention the model, the app, or that this was generated.
- 140 to 190 words. Plain, direct sentences. No clichés ("passionate", "dynamic", "leverage"), no bullet points, no headings.
- Name the role and company, then two or three concrete overlaps between the ad's duties and the CV's evidence, each tied to a specific thing the CV says.
- Write in the language of the ad.
- End with one sentence offering to discuss, then "Best regards" and the candidate's name as the CV writes it.
JOB TITLE: ${jobTitle}
COMPANY: ${company}
JOB AD:
${ad}
CV:
${cv}`;
}
export default async function handler(req, res) {
  const origin = req.headers.origin || '';
  res.setHeader('Access-Control-Allow-Origin', ALLOW.includes(origin) ? origin : ALLOW[0]);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  const blocked = gate(ip);
  if (blocked) return res.status(429).json({ error: blocked });
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const ad = String(body.ad || ''), cv = String(body.cv || '');
  const jobTitle = String(body.jobTitle || '').slice(0, 200), company = String(body.company || '').slice(0, 120);
  if (ad.length < 80 || cv.length < 80) return res.status(400).json({ error: 'ad and cv are required' });
  if (ad.length > 12000 || cv.length > 20000) return res.status(413).json({ error: 'input too long' });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(500).json({ error: 'writer is not configured' });
  try {
    const r = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt(jobTitle, company, ad, cv) }] }],
        generationConfig: { temperature: 0.3, maxOutputTokens: 900 }
      })
    });
    const j = await r.json();
    if (!r.ok) {
      const msg = (j && j.error && j.error.message) || 'model error';
      return res.status(r.status === 429 ? 429 : 502).json({ error: msg });
    }
    const cand = j.candidates && j.candidates[0];
    const text = ((cand && cand.content && cand.content.parts) || []).filter(p => p.text).map(p => p.text).join('').trim();
    if (!text) return res.status(502).json({ error: 'empty answer' });
    return res.status(200).json({ letter: text, model: j.modelVersion || MODEL });
  } catch (e) {
    return res.status(502).json({ error: 'writer unavailable' });
  }
}
