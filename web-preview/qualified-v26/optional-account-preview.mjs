// Optional cloud sign-in. Guest use is always available and unchanged.
// The Firebase web config below is public by design (it is not a secret); it is
// filled in once the project exists, and sign-in stays off until then.
const FIREBASE_CONFIG = null; // e.g. {apiKey:'...',authDomain:'jobdoor.firebaseapp.com',projectId:'jobdoor',appId:'...'}
const SIGNIN_COPY = {
  en: { signin: 'Continue with Google', configured: '', unconfigured: 'Cloud sign-in is not set up yet. JobDoor works without an account.', signedIn: 'Signed in as', signOut: 'Sign out', failed: 'Sign-in did not complete. You can continue as guest.', save: 'Save my work to my account', restore: 'Restore my work from my account', saved: 'Saved to your account.', restored: 'Restored from your account.', saveFailed: 'Could not save. Try again.', noSaved: 'Nothing saved in this account yet.', needPanel: 'Open "Save or restore locally" once, then try again.' },
  de: { signin: 'Mit Google fortfahren', configured: '', unconfigured: 'Die Cloud-Anmeldung ist noch nicht eingerichtet. JobDoor funktioniert auch ohne Konto.', signedIn: 'Angemeldet als', signOut: 'Abmelden', failed: 'Die Anmeldung wurde nicht abgeschlossen. Du kannst als Gast fortfahren.', save: 'Arbeit im Konto speichern', restore: 'Arbeit aus dem Konto laden', saved: 'Im Konto gespeichert.', restored: 'Aus dem Konto geladen.', saveFailed: 'Speichern fehlgeschlagen. Bitte erneut versuchen.', noSaved: 'In diesem Konto ist noch nichts gespeichert.', needPanel: 'Öffne einmal "Lokal speichern oder laden" und versuche es erneut.' }
};
let firebaseUser = null;
async function cloudSignIn(lang) {
  if (!FIREBASE_CONFIG) return;
  const base = 'https://www.gstatic.com/firebasejs/10.12.2/';
  const { initializeApp } = await import(base + 'firebase-app.js');
  const { getAuth, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, signOut } = await import(base + 'firebase-auth.js');
  const app = initializeApp(FIREBASE_CONFIG);
  const auth = getAuth(app);
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  await signInWithPopup(auth, provider);
  onAuthStateChanged(auth, user => { firebaseUser = user; renderCloud(lang); });
  return auth;
}
async function cloudSaveRestore(user, mode, lang) {
  const t = SIGNIN_COPY[lang] || SIGNIN_COPY.en;
  if (!user || !FIREBASE_CONFIG) return '';
  const token = await user.getIdToken();
  const base = `https://firestore.googleapis.com/v1/projects/${FIREBASE_CONFIG.projectId}/databases/(default)/documents/users/${encodeURIComponent(user.uid)}`;
  if (mode === 'save') {
    const hook = globalThis.__jdIntake;
    if (!hook) return t.needPanel;
    const payload = JSON.stringify(hook.get());
    const body = { fields: { payload: { stringValue: payload }, savedAt: { timestampValue: new Date().toISOString() } } };
    const r = await fetch(base + '?updateMask.fieldPaths=payload&updateMask.fieldPaths=savedAt', { method: 'PATCH', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return r.ok ? t.saved : t.saveFailed;
  }
  const r = await fetch(base, { headers: { Authorization: 'Bearer ' + token } });
  if (!r.ok) return t.noSaved;
  const j = await r.json();
  const raw = j && j.fields && j.fields.payload && j.fields.payload.stringValue;
  if (!raw) return t.noSaved;
  const hook = globalThis.__jdIntake;
  if (!hook) return t.needPanel;
  try { hook.restore(JSON.parse(raw)); return t.restored; } catch (e) { return t.saveFailed; }
}
function renderCloud(lang) {
  const box = document.getElementById('jd-cloud');
  if (!box) return;
  const t = SIGNIN_COPY[lang] || SIGNIN_COPY.en;
  box.textContent = '';
  if (firebaseUser) {
    const p = document.createElement('p');
    p.textContent = t.signedIn + ' ' + (firebaseUser.email || firebaseUser.displayName || '');
    const out = document.createElement('button');
    out.type = 'button'; out.className = 'ld-secondary'; out.textContent = t.signOut;
    out.addEventListener('click', async () => { const { getAuth, signOut } = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js'); await signOut(getAuth()); firebaseUser = null; renderCloud(lang); });
    const sv = document.createElement('button');
    sv.type = 'button'; sv.className = 'ld-secondary'; sv.textContent = t.save;
    sv.addEventListener('click', async () => { const m = await cloudSaveRestore(firebaseUser, 'save', lang); const n = document.createElement('p'); n.className = 'ld-note'; n.textContent = m; box.append(n); });
    const rs = document.createElement('button');
    rs.type = 'button'; rs.className = 'ld-secondary'; rs.textContent = t.restore;
    rs.addEventListener('click', async () => { const m = await cloudSaveRestore(firebaseUser, 'restore', lang); const n = document.createElement('p'); n.className = 'ld-note'; n.textContent = m; box.append(n); });
    box.append(p, sv, rs, out);
    return;
  }
  if (!FIREBASE_CONFIG) { const p = document.createElement('p'); p.className = 'ld-note'; p.textContent = t.unconfigured; box.append(p); return; }
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'ld-secondary'; b.textContent = t.signin;
  b.addEventListener('click', () => { cloudSignIn(lang).catch(() => { const p = document.createElement('p'); p.className = 'ld-note'; p.textContent = (SIGNIN_COPY[lang] || SIGNIN_COPY.en).failed; box.append(p); }); });
  box.append(b);
}
// Private, no-network optional-account design harness. This is not an auth provider.
if ((location.protocol==='http:' && ['127.0.0.1','localhost'].includes(location.hostname)) || location.origin==='https://career-check-demo.surge.sh') {
 const $=x=>document.getElementById('jd-account-'+x),dialog=$('dialog'),form=$('form'),device=dialog.querySelector('.ld-device');
 const root=document.getElementById('root'),launcher=document.createElement('button');
 const fieldNames=['name','email','password','confirm'];
 const copy={
  en:{launch:'Login demo',workspace:'Back to workspace',guest:'Continue as guest',language:'Deutsch',name:'Name',email:'Email',password:'Password',confirm:'Confirm password',forgot:'Forgot password?',login:'Sign in to JobDoor',loginCopy:'Try the sign-in screen with sample details',signup:'Create an account',signupCopy:'See how setup looks. You can use JobDoor without an account.',reset:'Reset your password',resetCopy:'Try the reset screen without sending an email',notice:'Demo only. The fields are read-only. No account is created, no email is sent and nothing is saved online.',submitLogin:'Try sign-in',submitSignup:'Try sign-up',submitReset:'Try password reset',join:'New here?',switchLogin:'Sign up',already:'Already have an account?',switchOther:'Back to sign-in',replay:'Replay animation',fill:'Use sample details',skip:'Skip animation',show:'Show demo password',hide:'Hide demo password',insert:'Select "Use sample details" first',doneLogin:'Demo complete. Your guest work is unchanged.',doneSignup:'Demo complete. No account was created.',doneReset:'Password reset preview complete. No email was sent.'},
  de:{launch:'Login-Demo',workspace:'Zurück zum Arbeitsbereich',guest:'Als Gast fortfahren',language:'English',name:'Name',email:'E-Mail',password:'Passwort',confirm:'Passwort bestätigen',forgot:'Passwort vergessen?',login:'Bei JobDoor anmelden',loginCopy:'Teste die Anmeldung mit Beispieldaten',signup:'Konto erstellen',signupCopy:'Sieh dir die Registrierung an. JobDoor funktioniert auch ohne Konto.',reset:'Passwort zurücksetzen',resetCopy:'Teste das Zurücksetzen, ohne eine E-Mail zu senden',notice:'Nur eine Vorschau. Die Felder sind schreibgeschützt. JobDoor erstellt kein Konto, sendet keine E-Mail und speichert nichts online.',submitLogin:'Anmeldung testen',submitSignup:'Registrierung testen',submitReset:'Zurücksetzen testen',join:'Neu hier?',switchLogin:'Registrieren',already:'Schon registriert?',switchOther:'Zurück zur Anmeldung',replay:'Animation wiederholen',fill:'Beispieldaten einsetzen',skip:'Animation überspringen',show:'Testpasswort anzeigen',hide:'Testpasswort verbergen',insert:'Wähle zuerst "Beispieldaten einsetzen"',doneLogin:'Demo fertig. Deine Arbeit als Gast bleibt unverändert.',doneSignup:'Demo fertig. Es wurde kein Konto erstellt.',doneReset:'Vorschau abgeschlossen. Es wurde keine E-Mail gesendet.'}
 };
 let mode='login',lang='en',shown=false,filled=false,timers=[],native=false,open=false,rootWasInert=false,rootAria=null;
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 const focusTitle=()=>$('title').focus({preventScroll:true});
 const schedule=(fn,delay)=>timers.push(setTimeout(fn,delay));
 function clearMotion(){timers.forEach(clearTimeout);timers=[];device.dataset.phase='idle';device.dataset.tour='false';device.querySelector('.ld-splash')?.remove();}
 function refreshLauncher(){const l=document.documentElement.lang.startsWith('de')?'de':'en'; launcher.textContent=copy[l].launch;}
 function state(s=''){$('state').textContent=s;}
 function refresh(){
  const t=copy[lang];dialog.lang=lang;
  for(const el of dialog.querySelectorAll('[data-ld]'))el.textContent=t[el.dataset.ld];
  $('language').textContent=t.language;$('language').lang=lang==='en'?'de':'en';
  for(const id of fieldNames)$(id).placeholder=t[id];
  $('title').textContent=t[mode];$('copy').textContent=t[mode+'Copy'];
  $('name-row').hidden=mode!=='signup';$('confirm-row').hidden=mode!=='signup';$('password-row').hidden=mode==='reset';$('forgot').hidden=mode!=='login';
  $('submit').textContent=t['submit'+mode[0].toUpperCase()+mode.slice(1)];
  $('switch-label').textContent=mode==='login'?t.join:mode==='signup'?t.already:'';
  $('switch').textContent=mode==='login'?t.switchLogin:t.switchOther;
  device.dataset.mode=mode;
  $('edge').setAttribute('d',mode==='signup'?'M0 31Q0 10 24 6Q49 2 114 4Q214 11 320 1Q372 -3 387 14L390 30V47H0Z':'M0 35Q30 20 103 22Q194 25 273 14Q365 -5 390 2V47H0Z');
  for(const k of ['password','confirm'])$(k).type=shown?'text':'password';
  $('show').setAttribute('aria-label',shown?t.hide:t.show);$('show').setAttribute('aria-pressed',String(shown));
  try{renderCloud(lang);}catch(e){}
 }
 function go(next){
  if(next===mode){focusTitle();return;}
  clearMotion(); state();shown=false;
  if(reduced() || next==='reset' || mode==='reset'){mode=next;refresh();focusTitle();return;}
  const forwards=next==='signup';device.dataset.phase=forwards?'forward':'reverse';
  schedule(()=>{mode=next;refresh();},forwards?172:160);
  schedule(()=>{device.dataset.phase='idle';focusTitle();},forwards?530:550);
 }
 function launch(){
  if(open)return;
  lang=document.documentElement.lang.startsWith('de')?'de':'en';mode='login';shown=false;filled=false;
  for(const k of fieldNames)$(k).value='';state();refresh();open=true;
  if(typeof dialog.showModal==='function'){try{dialog.showModal();native=true;}catch{native=false;}}
  if(!native){dialog.setAttribute('open','');dialog.setAttribute('aria-modal','true');rootWasInert=root.hasAttribute('inert');rootAria=root.getAttribute('aria-hidden');root.setAttribute('inert','');root.setAttribute('aria-hidden','true');}
  document.body.classList.add('jd-account-open');focusTitle();
 }
 function close(){
  if(!open)return;
  open=false;clearMotion();filled=false;shown=false;for(const k of fieldNames)$(k).value='';state();
  if(native){if(dialog.open)dialog.close();} else{dialog.removeAttribute('open');dialog.removeAttribute('aria-modal');if(!rootWasInert)root.removeAttribute('inert');if(rootAria===null)root.removeAttribute('aria-hidden');else root.setAttribute('aria-hidden',rootAria);}
  native=false;document.body.classList.remove('jd-account-open');
  if(new URLSearchParams(location.search).get('account')==='preview'){
   const url=new URL(location.href);url.searchParams.delete('account');history.replaceState(null,'',url);
  }
  launcher.focus();requestAnimationFrame(()=>{if(!open)launcher.focus();});
 }
 dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
 dialog.addEventListener('close',close);
 dialog.addEventListener('keydown',e=>{
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();return;}
  if(!native && e.key==='Tab'){
   const list=[...dialog.querySelectorAll('button,input')].filter(el=>!el.disabled&&el.getClientRects().length);
   if(!list.length)return;const first=list[0],last=list.at(-1);
   if(e.shiftKey&&(document.activeElement===first||document.activeElement===$('title'))){e.preventDefault();last.focus();}
   if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
  }
 });
 launcher.className='jd-account-entry';launcher.type='button';launcher.setAttribute('aria-haspopup','dialog');launcher.setAttribute('aria-controls',dialog.id);launcher.addEventListener('click',launch);
 dialog.querySelectorAll('[data-account-exit]').forEach(el=>el.addEventListener('click',close));
 $('language').addEventListener('click',()=>{lang=lang==='en'?'de':'en';state();refresh();});
 $('switch').addEventListener('click',()=>go(mode==='login'?'signup':'login'));
 $('forgot').addEventListener('click',()=>go('reset'));
 $('show').addEventListener('click',()=>{shown=!shown;refresh();});
 $('fill').addEventListener('click',()=>{filled=true;$('name').value='Taylor Sample';$('email').value='taylor@example.invalid';$('password').value=$('confirm').value='preview-only-2026';state();});
 form.addEventListener('submit',e=>{e.preventDefault();const t=copy[lang];state(filled?t['done'+mode[0].toUpperCase()+mode.slice(1)]:t.insert);});
 $('replay').addEventListener('click',()=>{
  clearMotion();if(reduced()){focusTitle();return;}device.dataset.tour='true';
  const splash=$('splash-template').content.cloneNode(true);const skip=splash.querySelector('button');skip.textContent=copy[lang].skip;
  skip.addEventListener('click',()=>{clearMotion();focusTitle();});device.append(splash);skip.focus();schedule(()=>{clearMotion();focusTitle();},4050);
 });
 refreshLauncher();refresh();
 const attach=()=>{const header=root.querySelector('.dash-actions');if(header && launcher.parentElement!==header){root.classList.add('jd-account-preview');header.prepend(launcher);if(location.protocol==='http:' && new URLSearchParams(location.search).get('account')==='preview')launch();}};
 new MutationObserver(attach).observe(root,{childList:true,subtree:true});
 new MutationObserver(refreshLauncher).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 attach();
}
