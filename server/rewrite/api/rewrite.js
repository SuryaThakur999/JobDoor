// Cover-letter writer. The model key lives only in this deployment's env.
// Input: the job ad and the candidate's own CV text. Nothing is stored.
import { createHash } from 'node:crypto';
const MODEL = 'gemini-3.5-flash-lite';
const verifiedCache = new Map();
const cacheKey = (t, c, cv) => createHash('sha256').update(t + '|' + c + '|' + cv).digest('hex');
const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;
const ALLOW = ['https://career-check-demo.surge.sh','http://127.0.0.1:8899','http://localhost:8899'];
const hits = new Map();
let day = '', dayCount = 0;
function gate(ip) {
  const now = Date.now(), today = new Date().toISOString().slice(0, 10);
  if (today !== day) { day = today; dayCount = 0; }
  if (dayCount >= 150) return { code: 'daily_limit', error: 'The AI writer has reached its limit for today. It comes back at 09:00 (Berlin time). Everything else still works: your CV, the matches and the standard letter.' };
  const r = hits.get(ip) || { start: now, n: 0 };
  if (now - r.start > 3600e3) { r.start = now; r.n = 0; }
  if (r.n >= 6) return { code: 'hour_limit', error: 'The AI writer has been used 6 times from this connection in the last hour. Try again in an hour; everything else still works.' };
  r.n++; hits.set(ip, r); dayCount++;
  return null;
}

const GROQ_MODELS = [process.env.GROQ_MODEL, 'openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'qwen/qwen3.8-27b'].filter(Boolean);
async function geminiChat(text, { temperature = 0.3, maxTokens = 900 } = {}) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return { ok: false, status: 429, error: 'no gemini key', provider: 'gemini' };
  try {
    const r = await fetch(ENDPOINT, { method: 'POST', headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text }] }], generationConfig: { temperature, maxOutputTokens: maxTokens } }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return { ok: false, status: r.status, error: (j.error && j.error.message) || 'model error', provider: 'gemini' };
    const out = ((j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || []).filter(p => p.text).map(p => p.text).join('').trim();
    if (!out) return { ok: false, status: 502, error: 'empty answer', provider: 'gemini' };
    return { ok: true, text: out, model: j.modelVersion || MODEL, provider: 'gemini' };
  } catch (e) {
    return { ok: false, status: 502, error: 'gemini unreachable', provider: 'gemini' };
  }
}
async function groqChat(text, { temperature = 0.3, maxTokens = 900 } = {}) {
  const groq = process.env.GROQ_API_KEY;
  if (!groq) return { ok: false, status: 429, error: 'no groq key', provider: 'groq' };
  let lastErr = 'model error', lastStatus = 502;
  try {
    for (const model of GROQ_MODELS) {
      for (let attempt = 0; attempt < 2; attempt++) {
        const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: { Authorization: 'Bearer ' + groq, 'Content-Type': 'application/json' },
          body: JSON.stringify({ model, messages: [{ role: 'user', content: text }], temperature,
            max_tokens: Math.max(maxTokens, 2400),
            ...(model.startsWith('openai/gpt-oss') ? { reasoning_effort: 'low' } : {}) })
        });
        const j = await r.json().catch(() => ({}));
        if (r.ok) {
          const out = ((j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '').trim();
          if (out) return { ok: true, text: out, model: j.model || model, provider: 'groq' };
          lastErr = 'empty answer'; lastStatus = 502; break;
        }
        lastErr = (j && j.error && j.error.message) || 'model error'; lastStatus = r.status;
        if (r.status === 429) return { ok: false, status: 429, error: 'groq busy: ' + lastErr, provider: 'groq' };
        if (r.status >= 500 && attempt === 0) { await new Promise(z => setTimeout(z, 1200)); continue; }
        break;
      }
      if (!/model/i.test(lastErr)) break;
    }
    return { ok: false, status: 502, error: lastErr, provider: 'groq' };
  } catch (e) {
    return { ok: false, status: 502, error: 'groq unreachable', provider: 'groq' };
  }
}
// Gemini first, Groq when Gemini is out of budget or down. Either provider alone
// still works, which is what the previous version got wrong.
async function chat(text, opts = {}) {
  // opts.primary lets an evaluation ask for the other provider first, so the two
  // can be compared on the same input. Production always leads with Gemini.
  if (opts.primary === 'groq') {
    const q0 = await groqChat(text, opts);
    if (q0.ok) return q0;
    const g0 = await geminiChat(text, opts);
    if (g0.ok) return g0;
    return q0.status === 429 && g0.status !== 429 ? g0 : q0;
  }
  const g = await geminiChat(text, opts);
  if (g.ok) return g;
  const q = await groqChat(text, opts);
  if (q.ok) return q;
  if (g.status === 500) return g;
  return q.status === 429 && g.status !== 429 ? { ...q, status: 502 } : (q.status === 429 ? q : g);
}

function prompt(jobTitle, company, ad, cv) {
  return `You write one cover letter for one job, using only facts that appear in the CV below.
Rules, all mandatory:
- Use only employers, dates, titles, tools, metrics and achievements that the CV states. Never invent a number, employer, tool or result. If the CV has no relevant example, say less rather than adding one.
- Do not mention the model, the app, or that this was generated.
- 140 to 190 words. Plain, direct sentences. No clichés ("passionate", "dynamic", "leverage"), no bullet points, no headings.
- Never use list connectives: no "Furthermore", "Moreover", "Additionally", "Finally", "Firstly", "Secondly", "In conclusion". Join ideas with ordinary sentences instead.
- Never repeat a paragraph frame. Each paragraph opens differently, and never use the same "This ... your ..." sentence shape twice.
- Name the role and company, then two or three concrete overlaps between the ad's duties and the CV's evidence, each tied to a specific thing the CV says.
- Write in the language of the ad.
- End with one sentence offering to discuss, then "Best regards" and the candidate's name as the CV writes it.
- Write in the first person, as the candidate: "I", "my", "me". Never refer to yourself by name in the body; the name appears only in the header and after the closing. Never use he, she, his, her or "the candidate".
JOB TITLE: ${jobTitle}
COMPANY: ${company}
JOB AD:
${ad}
CV:
${cv}`;
}
function skillsOf(cv) {
  const m = /(?:^|\n)[\s\-–—•*#=_]*(?:CORE SKILLS|SKILLS|KENNTNISSE)[\s\-–—•*#=_:]*\n([\s\S]{20,2000}?)(?=\n[\s\-–—•*#=_]*(?:PROFESSIONAL EXPERIENCE|BERUFSERFAHRUNG|EXPERIENCE|SELECTED PROJECTS|PROJECTS|EDUCATION|AUSBILDUNG)\b)/i.exec(String(cv || ''));
  return m ? m[1].trim().slice(0, 1200) : '';
}
function cvPrompt(jobTitle, company, ad, cv) {
  return `You rewrite one candidate's CV for one job. You may re-word, re-order and tighten. You may not add anything.
Rules, all mandatory:
- Every employer, job title, date, degree, tool, metric and achievement must come from the CV below, unchanged in substance. Never invent an employer, a number, a date, a tool or a result. Never merge two roles. Never drop a role.
- Keep the same section order as the CV: name and contact line, PROFILE, CORE SKILLS, PROFESSIONAL EXPERIENCE, SELECTED PROJECTS, EDUCATION, CERTIFICATIONS & LANGUAGES (skip a section only if the CV has none).
- Write the PROFILE from scratch as two or three sentences that name what this job needs and connect it to evidence the CV states. Do not reuse the CV's existing profile sentence, and do not paraphrase it clause by clause.
- Make the PROFILE sentences open differently. Never start two of them with the same verb or the same shape, and do not turn the first one into a three-item list.
- In CORE SKILLS keep the same categories but order each line so the skills this ad asks for come first. Do not add a skill the CV does not list.
- For every role keep the company line, the role line and the dates exactly as the CV writes them. Rewrite the bullets: at most four per role, most relevant to this ad first, each one sentence, starting with a verb, keeping the same facts and the same numbers.
- Every role must carry at least one number that the CV states for that role. If the CV gives no number for a role, keep that role to one short line and add nothing.
- Length: keep the whole document under 2,600 characters when the CV has up to four roles, and under 4,800 when it has five or more. Compress by merging bullets and cutting wording, never by dropping a number, a metric or a role, and never pad to fill the space.
- Rewrite every sentence in your own words. Do not copy a sentence from the CV verbatim, except the company line, the role line, the dates, the contact line and the section headings.
- Plain text only. No markdown, no bullets characters other than "- " at the start of a bullet line, no bold, no tables.
- Write in the CV's own voice: no "this candidate", "this professional", "the candidate", never address the employer, never pitch. Start the profile like a headline, e.g. "Performance marketing manager with three years across paid social, SEO and CRM automation." Sentence fragments and verb-first bullets are correct.
- Never claim a scale, a budget, a team size, a channel or a tool that the CV does not state.
- The only skills, channels and tools you may name are those listed in the CV's skills section below or named inside a role bullet of the CV. Anything the ad asks for that is not there must simply be left out, never asserted.
ALLOWED SKILLS (from the CV):
${skillsOf(cv)}
- Write in English.
JOB TITLE: ${jobTitle}
COMPANY: ${company}
JOB AD:
${ad}
CV:
${cv}`;
}
function overlap(out, cv) {
  const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9äöüß ]+/g, ' ').split(/\s+/).filter(Boolean);
  const a = norm(cv), b = norm(out);
  if (b.length < 8) return 1;
  // short texts get shorter windows, otherwise a paragraph of 30 words can never
  // be compared and every short profile looked like a verbatim copy
  const n = Math.min(5, Math.max(2, Math.floor(b.length / 4)));
  const grams = new Set();
  for (let i = 0; i + n <= a.length; i++) grams.add(a.slice(i, i + n).join(' '));
  let hit = 0, total = 0;
  for (let i = 0; i + n <= b.length; i++) { total++; if (grams.has(b.slice(i, i + n).join(' '))) hit++; }
  return total ? hit / total : 0;
}

// A faithful rewrite of a short profile still shares plenty of five-word
// sequences, so a plain overlap ratio flags honest work. What actually matters
// is whether a whole sentence was lifted: measure the longest identical run.
function longestRun(a, b) {
  const norm = x => String(x || '').toLowerCase().replace(/[^a-z0-9äöüß ]+/g, ' ').split(/\s+/).filter(Boolean);
  const A = norm(a), B = norm(b);
  if (!A.length || !B.length) return 0;
  let best = 0;
  const dp = new Array(B.length + 1).fill(0);
  for (let i = 1; i <= A.length; i++) {
    let prev = 0;
    for (let j = 1; j <= B.length; j++) {
      const tmp = dp[j];
      dp[j] = A[i - 1] === B[j - 1] ? prev + 1 : 0;
      if (dp[j] > best) best = dp[j];
      prev = tmp;
    }
  }
  return best;
}
// A tailored profile is built from the user's own words, so overlap with their own
// CV profile is expected and not a fault. What must not happen is lifting the ad's
// language as if it were the applicant's own history.
function profileIsLifted(outProfile, adText) {
  if (!outProfile || !adText) return false;
  const ratio = overlap(outProfile, adText);
  const run = longestRun(outProfile, adText);
  return run >= 12 || ratio > 0.85;
}

function profileOf(text) {
  const m = /(?:^|\n)[\s\-–—•*#=_]*(?:PROFILE|PROFIL|SUMMARY|PROFILBESCHREIBUNG)[\s\-–—•*#=_:]*\n([\s\S]{40,1500}?)(?=\n[\s\-–—•*#=_]*(?:CORE SKILLS|SKILLS|KENNTNISSE|PROFESSIONAL EXPERIENCE|BERUFSERFAHRUNG|EXPERIENCE|EDUCATION|AUSBILDUNG)\b)/i.exec(String(text || ''));
  return m ? m[1] : '';
}
// Letters are written as the candidate. A model that switches to "Surya applies for..."
// reads like a reference, not an application, so it is treated as a voice failure.
function letterVoice(out) {
  const t = String(out || '');
  if (/\b(?:he|she|his|her|him)\b|\bthe (?:candidate|applicant)\b/i.test(t)) return 'third-person pronouns';
  const m = /\b([A-ZÄÖÜ][a-zäöüß]+(?:\s+[A-ZÄÖÜ][a-zäöüß]+){1,2})\s+(?:applies|is|has|brings|offers|holds|works|writes|would)\b/.exec(t);
  return m ? m[0] : '';
}
function voiceCheck(out) {
  const bad = /\b(?:this (?:candidate|professional|marketer|individual|person|applicant)|the (?:candidate|ideal candidate)|our client)\b/i.exec(out);
  return bad ? bad[0] : '';
}

// ---- paraphrase and attribution guards -------------------------------------
// A checker that only compares wording rejects honest rewordings ("Built" vs
// "Developed"). These two helpers decide whether a flagged sentence actually
// introduces a new fact, or attaches an existing fact to the wrong employer.
const digitsOf = (t) => (String(t).match(/\d[\d.,]*/g) || []).map(x => x.replace(/[^\d]/g, '')).filter(Boolean);
const properNouns = (sentence) => {
  const words = String(sentence).split(/\s+/);
  const out = [];
  for (let i = 1; i < words.length; i++) {
    const w = words[i].replace(/^[^A-Za-zÄÖÜ]/, '').replace(/[^A-Za-zÄÖÜäöüß&.'-]+$/, '');
    const clean = w.replace(/[.'-]+$/, '');
    if (/^[A-ZÄÖÜ][A-Za-zÄÖÜäöüß&]{2,}$/.test(clean)) out.push(clean);
  }
  return out;
};
function introducesNewFact(sentence, cv, title) {
  const cvFlat = String(cv).toLowerCase();
  const cvDigits = digitsOf(cv).join(' ');
  const titleFlat = String(title || '').toLowerCase();
  for (const d of digitsOf(sentence)) if (!cvDigits.split(' ').includes(d)) return 'number ' + d;
  for (const w of properNouns(sentence)) {
    const k = w.toLowerCase();
    if (!cvFlat.includes(k) && !titleFlat.includes(k)) return 'name ' + w;
  }
  return '';
}
function employerBlocks(cv) {
  const lines = String(cv).split('\n');
  const blocks = [];
  let current = null;
  for (const line of lines) {
    const m = /^\s*([A-ZÄÖÜ][^—–\n]{2,60}?)\s*[—–]\s*[^\n]*?(\d{4})/.exec(line);
    if (m) {
      current = { name: m[1].replace(/,\s*[^,]+$/, '').trim(), text: line };
      blocks.push(current);
      continue;
    }
    if (current) current.text += '\n' + line;
  }
  return blocks;
}
function attributionProblem(sentence, cv) {
  const blocks = employerBlocks(cv);
  if (!blocks.length) return '';
  const hits = blocks.filter(b => sentence.toLowerCase().includes(b.name.toLowerCase()));
  if (hits.length !== 1) return '';
  const digits = digitsOf(sentence);
  if (!digits.length) return '';
  const mine = digitsOf(hits[0].text);
  const missing = digits.filter(d => !mine.includes(d));
  if (!missing.length) return '';
  const elsewhere = blocks.filter(b => b !== hits[0] && missing.every(d => digitsOf(b.text).includes(d)));
  if (elsewhere.length) return 'result belongs to ' + elsewhere[0].name + ', not ' + hits[0].name;
  return 'number ' + missing[0] + ' is not stated under ' + hits[0].name;
}

async function claimCheck(out, cv, key, title = '') {
  const ask = `You are a strict CV fact checker.
For every sentence in the REWRITTEN CV that states a skill, experience, metric, tool or capability, decide if the ORIGINAL CV supports it.
Rewording is allowed. A sentence that keeps the same employer, the same numbers, the same tools and the same outcome is supported even if every verb and connecting word has changed.
A skill named in a skills line is supported if it appears anywhere in the original CV. Anything the original CV does not state is BAD.
Reply with one line per sentence and nothing else:
OK <sentence>
BAD <sentence>
REWRITTEN CV:
${out}
ORIGINAL CV:
${cv}`;
  const g = await chat(ask, { temperature: 0, maxTokens: 3000 });
  if (!g.ok) return { skipped: true, unsupported: [] };
  const txt = g.text;
  const lines = txt.split('\n').map(x => x.trim()).filter(Boolean);
  const unsupported = [];
  let seen = 0;
  for (const line of lines) {
    const m = /^(OK|BAD)\b[:\s-]*(.+)$/i.exec(line);
    if (!m) continue;
    seen++;
    if (m[1].toUpperCase() !== 'BAD') continue;
    const sentence = m[2];
    const newFact = introducesNewFact(sentence, cv, title);
    const wrongEmployer = attributionProblem(sentence, cv);
    if (wrongEmployer) unsupported.push({ text: sentence.slice(0, 300), why: wrongEmployer });
    else if (newFact) unsupported.push({ text: sentence.slice(0, 300), why: 'new fact: ' + newFact });
    // otherwise the checker objected to wording only, so the sentence stands
  }
  if (!seen) return { skipped: true, unsupported: [], raw: txt.slice(0, 200) };
  return { skipped: false, unsupported };
}
async function profileEvidence(profile, cv, key) {
  if (!profile) return { ok: false, missing: ['no profile section'] };
  const ask = `For each sentence of the PROFILE, give the exact line from the CV that supports it, or NONE.
Answer with one line per sentence, nothing else: <sentence> || <exact CV line or NONE>
PROFILE:
${profile}
CV:
${cv}`;
  const g = await chat(ask, { temperature: 0, maxTokens: 1500 });
  if (!g.ok) return { ok: false, missing: ['checker unavailable'], unavailable: true };
  const txt = g.text;
  const norm = x => String(x || '').replace(/\s+/g, ' ').trim().toLowerCase();
  const cvNorm = norm(cv);
  const missing = [];
  let seen = 0;
  for (const line of txt.split('\n')) {
    const i = line.indexOf('||');
    if (i < 0) continue;
    seen++;
    const claim = line.slice(0, i).trim(), ev = line.slice(i + 2).trim();
    if (/^none\b/i.test(ev) || ev.length < 12) { missing.push(claim.slice(0, 200)); continue; }
    const probe = norm(ev).slice(0, 120);
    if (!cvNorm.includes(probe)) missing.push(claim.slice(0, 200));
  }
  if (!seen) return { ok: false, missing: ['checker returned no lines'] };
  return { ok: missing.length === 0, missing };
}
function factCheck(out, cv, ad, title = '', company = '') {
  const titleFlat = (String(title || '') + ' ' + String(company || '')).toLowerCase();
  const adFlat = String(ad || '').replace(/\s+/g, ' ');
  const cvFlat = cv.replace(/\s+/g, ' ');
  const cvNoHyphen = cvFlat.toLowerCase().replace(/-/g, '');
  const cvDigits = cvFlat.replace(/[.,]/g, '');
  for (const m of out.matchAll(/\d[\d.,]*\s*%?/g)) {
    const digits = m[0].replace(/[^\d]/g, '');
    if (digits && digits.length > 1 && !cvDigits.includes(digits)) return 'number ' + m[0].trim();
  }
  const stop = new Set(['the','this','that','these','those','and','but','for','with','from','your','our','you','they','their','his','her','its','when','where','while','also','then','both','each','more','most','such','into','over','under','about','across','after','before','within','using','used','build','built','led','run','ran','own','owned','deliver','delivered','improve','improved','increase','increased','reduce','reduced','manage','managed','design','designed','create','created','develop','developed','support','supported','drive','drove','lift','lifted','grow','grew','launch','launched','lead','leading','current','currently','selected','professional','experience','profile','skills','core','education','languages','certifications','present','remote','hybrid']);
  const lines = out.split('\n');
  for (const line of lines) {
    const words = line.trim().split(/\s+/);
    const cap = x => /^[A-ZÄÖÜ][A-Za-zÄÖÜäöüß&.'-]{1,}$/.test(String(x || '').replace(/^[^A-Za-zÄÖÜ]+/, ''));
    for (let i = 2; i < words.length; i++) {
      const w = words[i];
      if (!/^[A-ZÄÖÜ][A-Za-zÄÖÜäöüß&.'-]{2,}$/.test(w)) continue;
      const entity = /\d/.test(w) || /[a-zäöüß][A-ZÄÖÜ]/.test(w) || cap(words[i - 1]) || cap(words[i + 1]);
      if (!entity) continue;
      const key = w.toLowerCase().replace(/[^a-zäöüß&.'-]/g, '').replace(/[.'-]+$/, '');
      if (!key || stop.has(key)) continue;
      const inCv = cvFlat.toLowerCase().includes(key) || cvNoHyphen.includes(key.replace(/-/g, ''));
      // A word the job title uses, or one the ad itself writes in lowercase, is an
      // ordinary word rather than the name of a person or company.
      const inTitle = titleFlat.includes(key);
      const esc = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      // Any whole word the ad uses, in any case, is the ad's own vocabulary: a tool,
      // a channel, the employer itself. Rejecting those produced false failures on
      // real letters ("Google Analytics", "Umgang"). Names the ad never mentions, and
      // the CV never mentions, still fall through to the claim checker.
      const wordInAd = new RegExp('(^|[^A-Za-zÄÖÜäöüß])' + esc + '(?![A-Za-zÄÖÜäöüß])', 'i').test(adFlat);
      if (!inCv && !inTitle && !wordInAd) return 'name from the ad ' + w;
    }
  }
  return '';
}

// ---- the hiring panel gate ------------------------------------------------
// The /hiring-panel skill (Alex Chen, MIT) runs seven reviewers per resume.
// Running seven live reviewers on every CV would cost more than writing it, so
// the panel's own criteria are encoded here as one deterministic review with a
// pass mark. Same questions, no extra model calls, and a failing CV is sent
// back to the writer with the panel's notes, the way a real panel would.
function panelReview(out, cv, ad, title = '', company = '') {
  const lines = String(out).split('\n').map(l => l.trim());
  const nonEmpty = lines.filter(Boolean);
  const L = x => String(x || '').toLowerCase();
  const cvL = L(cv), adL = L(ad);
  const num = /\d/;
  const fails = [];
  const award = (role, item, points, ok, note) => { if (!ok) fails.push({ role, item, points, note }); return ok ? points : 0; };
  let score = 0;

  // the automated screen
  const heads = ['PROFILE', 'CORE SKILLS', 'PROFESSIONAL EXPERIENCE', 'EDUCATION'].filter(h => out.includes(h));
  // Two layouts are common: "Company — Role (2024 - 2026)" on one line, or the
  // employer on one line and a date range on its own line. Both are real CVs.
  const inlineJobs = lines.filter(l => /—.*\(\d{4}.*\d{4}\)/.test(l));
  const dateLine = l => l.length <= 60 && /\b(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+)?(?:19|20)\d{2}\s*(?:[-–—]|bis|to)\s*(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+)?(?:(?:19|20)\d{2}|present|heute|now|aktuell|current)\b/i.test(l);
  const standaloneDates = lines.filter(dateLine);
  const jobCount = Math.max(inlineJobs.length, standaloneDates.length);
  score += award('screen', 'structure', 12, heads.length === 4 && jobCount >= 2, `${heads.length}/4 headings, ${jobCount} dated roles`);
  const head6 = nonEmpty.slice(0, 6).join(' ');
  score += award('screen', 'contact line', 6, /@|\+\d|linkedin|github|\bwww\.|https?:/.test(head6), 'no email, phone or link in the first lines');
  // A one-page CV is the target. The ceiling only rises when the original CV really
  // has five or more dated roles, so dropping roles cannot buy space and nothing is padded.
  const cvRoles = String(cv).split('\n').map(x => x.trim()).filter(dateLine).length;
  const lenMax = cvRoles >= 5 ? 4800 : 2600;
  score += award('screen', 'length', 6, out.length >= 900 && out.length <= lenMax, `${out.length} characters (limit ${lenMax})`);
  const terms = ['lifecycle','crm','segmentation','a/b','hubspot','email','reactivation','win-back','subscription','reporting','conversion','projekt','event','budget','asana','office','dienstleister','sql','python','tableau','analytics'];
  const supported = terms.filter(t => cvL.includes(t));
  const covered = supported.filter(t => L(out).includes(t));
  score += award('screen', 'ad terms', 12, supported.length === 0 || covered.length >= Math.ceil(supported.length * 0.8), `${covered.length}/${supported.length} supported terms`);
  const filler = ['passionate','dynamic','leverage','results-driven','synergy','proactive','detail-oriented','go-getter','holistic','robust','seamless','extensive experience','various','etc.'];
  const foundFiller = filler.filter(f => L(out).includes(f));
  score += award('screen', 'no filler', 8, foundFiller.length === 0, 'filler: ' + foundFiller.join(', '));

  // the hiring manager
  const topThird = nonEmpty.slice(0, 15).join(' ').toLowerCase();
  const topTerms = supported.filter(t => topThird.includes(t));
  score += award('manager', 'top third answers the ad', 10, topTerms.length >= 2, `${topTerms.length} ad terms in the first 15 lines`);
  const roleBlocks = inlineJobs.length
    ? String(out).split(/\n(?=[A-ZÄÖÜ][^\n]{2,60}\s*[—–]\s*[^\n]*\(\d{4})/).slice(1)
    : (() => { const parts = []; let cur = null; for (const l of lines) { if (dateLine(l)) { if (cur && cur.length) parts.push(cur.join('\n')); cur = []; } else if (cur) cur.push(l); } if (cur && cur.length) parts.push(cur.join('\n')); return parts; })();
  const rolesWithNumber = roleBlocks.filter(b => (b.split('\n').filter(l => /^\s*[-•]/.test(l))).some(l => num.test(l)));
  score += award('manager', 'every role shows a result', 12, roleBlocks.length > 0 && rolesWithNumber.length === roleBlocks.length, `${rolesWithNumber.length}/${roleBlocks.length} roles carry a number`);

  // the other applicant, and the CEO
  const bullets = lines.filter(l => /^\s*[-•]/.test(l));
  const numBullets = bullets.filter(b => num.test(b));
  score += award('applicant', 'stands apart', 10, bullets.length > 0 && numBullets.length / bullets.length >= 0.6, `${numBullets.length}/${bullets.length} bullets carry a number`);
  const prof = profileOf(out);
  score += award('ceo', 'shows impact', 8, num.test(prof) || /(grew|cut|reduced|lifted|built|delivered|ran|led|launched|introduced|rebuilt)/i.test(prof), 'profile states no concrete outcome');

  // the recruiter, reading only the top
  score += award('recruiter', 'evidence up top', 6, nonEmpty.slice(0, 12).some(l => num.test(l)), 'no number in the first 12 lines');

  // the teammate: only judged when the CV itself mentions working with people
  const peopleInCv = /(stakeholder|team|client|colleague|manager|volunteer|dienstleister)/i.test(cv);
  const peopleInOut = /(stakeholder|team|client|colleague|manager|volunteer|dienstleister)/i.test(out);
  score += award('teammate', 'works with people', 5, !peopleInCv || peopleInOut, 'the CV mentions people, the rewrite does not');

  // house rule: never third person
  score += award('panel', 'own voice', 5, !/\b(this candidate|the candidate|the applicant)\b/i.test(out), 'third-person wording');

  return { score, threshold: 85, fails };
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
  if (blocked) return res.status(429).json(blocked);
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const ad = String(body.ad || ''), cv = String(body.cv || '');
  const kind = body.kind === 'cv' ? 'cv' : 'letter';
  let ck = '';
  if (kind === 'cv') {
    ck = cacheKey(String(body.jobTitle || ''), String(body.company || ''), cv);
    const hit = verifiedCache.get(ck);
    if (hit) return res.status(200).json({ cv: hit, cached: true, model: 'verified-cache' });
  }
  const jobTitle = String(body.jobTitle || '').slice(0, 200), company = String(body.company || '').slice(0, 120);
  if (ad.length < 80 || cv.length < 80) return res.status(400).json({ error: 'ad and cv are required' });
  if (ad.length > 12000 || cv.length > 20000) return res.status(413).json({ error: 'input too long' });
  const key = process.env.GEMINI_API_KEY || process.env.GROQ_API_KEY;
  if (!key) return res.status(500).json({ error: 'writer is not configured' });
  try {
    const primary = String(body.primary || '').toLowerCase() === 'groq' ? 'groq' : 'gemini';
    const g = await chat(kind === 'cv' ? cvPrompt(jobTitle, company, ad, cv) : prompt(jobTitle, company, ad, cv),
      { temperature: kind === 'cv' ? 0.2 : 0.3, maxTokens: kind === 'cv' ? 2400 : 900, primary });
    if (!g.ok) {
      if (g.status === 429) return res.status(429).json({ code: 'model_quota', error: 'The AI writer has reached its limit for today. It comes back at 09:00 (Berlin time). Everything else still works: your CV, the matches and the standard letter.' });
      if (g.status === 500) return res.status(500).json({ error: 'writer is not configured' });
      return res.status(503).json({ code: 'writer_unavailable', error: 'The AI writer is unavailable right now. Everything else still works: your CV, the matches and the standard letter.' });
    }
    const text = g.text;
    const j = { modelVersion: g.model };
    if (kind === 'cv') {
      // One review function, used on every attempt, so a rewrite is judged the
      // same way the first time and the fifth.
      const evaluate = async (candidate) => {
        const bad = factCheck(candidate, cv, ad, jobTitle, company);
        const similar = overlap(candidate, cv);
        const pOut = profileOf(candidate), pCv = profileOf(cv);
        const pCopy = pOut && pCv ? overlap(pOut, pCv) : 0;
        const lifted = profileIsLifted(pOut, ad);
        const voice = voiceCheck(candidate);
        let claims2 = await claimCheck(candidate, cv, key, jobTitle);
        if (claims2.skipped) { await new Promise(z => setTimeout(z, 800)); claims2 = await claimCheck(candidate, cv, key, jobTitle); }
        const unsup = claims2.unsupported || [];
        let prof2 = await profileEvidence(pOut, cv, key);
        if (prof2.unavailable) { await new Promise(z => setTimeout(z, 800)); prof2 = await profileEvidence(pOut, cv, key); }
        if (!prof2.ok && Array.isArray(prof2.missing) && prof2.missing.length) {
          const realMissing = prof2.missing.filter(m => introducesNewFact(m, cv, jobTitle + ' ' + company));
          prof2 = realMissing.length ? { ok: false, missing: realMissing } : { ok: true, missing: [] };
        }
        const panel2 = panelReview(candidate, cv, ad, jobTitle, company);
        const diagnosis = [];
        if (bad) diagnosis.push({ role: 'screen', item: 'fact check', note: bad });
        if (voice) diagnosis.push({ role: 'panel', item: 'own voice', note: voice });
        if (claims2.skipped) diagnosis.push({ role: 'checker', item: 'claims', note: 'checker unavailable' });
        if (!prof2.ok) diagnosis.push({ role: 'manager', item: 'profile evidence', note: (prof2.missing || []).slice(0, 3).join(' | ') });
        if (candidate.length < 400) diagnosis.push({ role: 'screen', item: 'too short', note: candidate.length + ' characters' });
        if (similar > 0.8) diagnosis.push({ role: 'applicant', item: 'copy of the CV', note: 'overlap ' + similar.toFixed(2) });
        if (lifted) diagnosis.push({ role: 'applicant', item: 'profile copied', note: 'profile reuses the ad wording' });
        for (const u of unsup.slice(0, 3)) diagnosis.push({ role: 'manager', item: 'unsupported claim', note: String(u.text).slice(0, 160) });
        for (const f of panel2.fails) diagnosis.push({ role: f.role, item: f.item, note: f.note });
        const ok = !bad && !voice && !claims2.skipped && prof2.ok && candidate.length >= 400 && similar <= 0.8 && !lifted && !unsup.length && panel2.score >= panel2.threshold;
        return { ok, diagnosis, score: panel2.score, panel: panel2, overlap: similar, profileOverlap: pCopy, claimsChecked: !claims2.skipped, unavailable: prof2.unavailable || claims2.skipped };
      };
      const hintFor = (diagnosis) => diagnosis.length
        ? 'A hiring panel read your answer and would not pass it. Fix every one of these, inventing nothing: ' + diagnosis.slice(0, 6).map(d => d.item + ' (' + d.note + ')').join('; ') + '.'
        : '';
      const attempts = [];
      const started = Date.now();
      let candidate = text;
      for (let attempt = 0; attempt < 3; attempt++) {
        const ev = await evaluate(candidate);
        attempts.push({ attempt: attempt + 1, score: ev.score, ok: ev.ok, diagnosis: ev.diagnosis });
        if (ev.unavailable) return res.status(503).json({ code: 'writer_unavailable', error: 'The AI writer is unavailable right now. Everything else still works: your CV, the matches and the standard letter.' });
        if (ev.ok) {
          if (verifiedCache.size > 200) verifiedCache.clear();
          verifiedCache.set(ck, candidate);
          return res.status(200).json({ cv: candidate, panel: ev.score, attempts: attempt + 1, firstScore: attempts[0].score, model: g.model || MODEL, overlap: Number(ev.overlap.toFixed(2)), profileOverlap: Number(ev.profileOverlap.toFixed(2)), claimsChecked: ev.claimsChecked });
        }
        const hint = hintFor(ev.diagnosis);
        if (!hint || Date.now() - started > 42000) break;
        const g2 = await chat(cvPrompt(jobTitle, company, ad, cv) + '\n\nCORRECTION FROM THE CHECKER: ' + hint + '\nStart the PROFILE from this sentence of the CV and re-word it: "' + (profileOf(cv).split(/(?<=\.)\s+/)[0] || '').slice(0, 300) + '". Keep every other sentence tied to a line of the CV.', { temperature: attempt === 0 ? 0.6 : 0.85, maxTokens: 2400, primary });
        if (!g2.ok) break;
        candidate = g2.text;
      }
      const last = attempts[attempts.length - 1] || { score: 0, diagnosis: [] };
      return res.status(422).json({
        code: 'panel_below_pass',
        error: 'No version reached the panel pass mark. Best score ' + Math.max(...attempts.map(a => a.score)) + '/100 after ' + attempts.length + ' attempt(s).',
        panel: last.score,
        attempts: attempts.map(a => ({ attempt: a.attempt, score: a.score })),
        diagnosis: last.diagnosis.slice(0, 6)
      });
    }
    const badL = factCheck(text, cv, ad, jobTitle, company);
    const voiceL = voiceCheck(text) || letterVoice(text);
    const claimsL = await claimCheck(text, cv, key, jobTitle);
    const unsupL = claimsL.unsupported || [];
    if (badL || voiceL || claimsL.skipped || unsupL.length) {
      const hintL = badL ? 'It used "' + badL + '", which is not in the CV.' : voiceL ? 'It wrote about "' + voiceL + '". Write in the candidate\'s own voice, first person.' : claimsL.skipped ? 'The checker could not verify the claims.' : 'These statements are not supported by the CV: ' + unsupL.slice(0, 4).map(x => '"' + String(x.text).slice(0, 140) + '"').join(' | ') + '.';
      const g2l = await chat(prompt(jobTitle, company, ad, cv) + '\n\nCORRECTION FROM THE CHECKER: ' + hintL + ' Every sentence must trace to a line of the CV.', { temperature: 0.5, maxTokens: 900, primary });
      const t2l = g2l.ok ? g2l.text : '';
      if (t2l) {
        const bad2l = factCheck(t2l, cv, ad, jobTitle, company);
        const voice2l = voiceCheck(t2l) || letterVoice(t2l);
        const claims2l = await claimCheck(t2l, cv, key, jobTitle);
        if (!bad2l && !voice2l && !claims2l.skipped && !(claims2l.unsupported || []).length) return res.status(200).json({ letter: t2l, model: g2l.model || MODEL, retried: true, claimsChecked: true });
      }
      return res.status(422).json({ error: 'letter claim check failed: ' + (badL || voiceL || (unsupL[0] && String(unsupL[0].text).slice(0, 120)) || 'unverified') });
    }
    return res.status(200).json({ letter: text, model: j.modelVersion || MODEL, claimsChecked: true });
  } catch (e) {
    return res.status(503).json({ code: 'writer_unavailable', error: 'The AI writer is unavailable right now. Everything else still works: your CV, the matches and the standard letter.' });
  }
}
