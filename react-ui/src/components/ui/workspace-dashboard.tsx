import {useEffect,useRef,useState} from 'react';
import {Theme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral/built';
import {InternationalizationProvider} from '@astryxdesign/core/i18n';
import deDE from '@astryxdesign/core/locales/de-DE.generated.js';
import {CvPipeline} from '@/components/ui/cv-pipeline';
import {PanelLeft,Sun,Moon,Settings,Menu,FlaskConical,X} from 'lucide-react';

export function WorkspaceDashboard(){
 const [collapsed,setCollapsed]=useState(false),[mobile,setMobile]=useState(false),[dark,setDark]=useState(false);
 const [route,setRoute]=useState(()=>location.hash.slice(1)||'pipeline');
 const [lang,setLang]=useState(document.documentElement.lang);const mobileControl=useRef<HTMLButtonElement>(null);const sidebar=useRef<HTMLElement>(null);
 const closeMenu=(restore=true)=>{setMobile(false);if(restore)requestAnimationFrame(()=>mobileControl.current?.focus());};
 useEffect(()=>{
   const onHash=()=>{const next=location.hash.slice(1)||'pipeline';setRoute(next);setMobile(false);requestAnimationFrame(()=>document.getElementById(next==='pipeline'?'pipeline-main':'main')?.focus({preventScroll:true}));};
   window.addEventListener('hashchange',onHash);
   const locale=new MutationObserver(()=>setLang(document.documentElement.lang));locale.observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
   void import('../../legacy/app.mjs');
   return()=>{window.removeEventListener('hashchange',onHash);locale.disconnect();};
 },[]);
 useEffect(()=>{document.documentElement.classList.toggle('dark',dark);},[dark]);
 useEffect(()=>{if(!mobile)return;const frame=requestAnimationFrame(()=>sidebar.current?.querySelector<HTMLElement>('a[href]')?.focus());
 const keys=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();closeMenu();return;}if(e.key!=='Tab')return;const focusable=[...(sidebar.current?.querySelectorAll<HTMLElement>('a[href],button:not([disabled])')||[])].filter(x=>x.getClientRects().length);const a=focusable[0],z=focusable[focusable.length-1];if(!a||!z)return;if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus();}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus();}};
 window.addEventListener('keydown',keys);return()=>{cancelAnimationFrame(frame);window.removeEventListener('keydown',keys);};},[mobile]);
 const de=lang!=='en';
 const labels:Record<string,string>={pipeline:de?'Passende Stellen':'CV matches',readiness:de?'Stellencheck':'Job check',discover:de?'Beispielanzeigen':'Sample listings',inbox:de?'Merkliste':'Shortlist',studio:de?'Unterlagen':'Application kit',tracker:de?'Bewerbungen':'Tracker',settings:de?'Einstellungen':'Settings'};
 return <InternationalizationProvider locale={de?'de-DE':'en'} messages={{'de-DE':deDE}}><Theme theme={neutralTheme} mode={dark?'dark':'light'}>
  <a className="skip" href={route==='pipeline'?'#pipeline-main':'#main'} onClick={e=>{e.preventDefault();document.getElementById(route==='pipeline'?'pipeline-main':'main')?.focus();}}>{de?'Zum Inhalt':'Skip to content'}</a>
  <div className={`dash-shell${collapsed?' dash-collapsed':''}${mobile?' dash-mobile-open':''}`}>
   <aside className="dash-side" ref={sidebar} id="workspace-navigation" aria-label={de?'Arbeitsbereich':'Workspace'}>
    <a className="dash-brand" href="#pipeline"><img className="dash-mark" src="./jobdoor.svg" alt="" width={35} height={35}/><span className="dash-brand-word">JobDoor</span></a>
    {mobile&&<button type="button" className="dash-icon dash-menu-close" aria-label={de?'Menü schließen':'Close menu'} onClick={()=>closeMenu()}><X size={18}/></button>}
    <div className="dash-side-caption">{de?'ARBEITSBEREICH':'WORKSPACE'}</div>
    <nav id="nav" className="nav" aria-label={de?'Arbeitsbereich':'Workspace'}></nav>
    <div className="dash-side-footer"><div className="dash-theme" aria-label={de?'Farbschema':'Color theme'}>
     <button type="button" aria-pressed={!dark} title={de?'Hell':'Light'} aria-label={de?'Hell':'Light theme'} onClick={()=>setDark(false)}><Sun size={15}/></button>
     <button type="button" aria-pressed={dark} title={de?'Dunkel':'Dark'} aria-label={de?'Dunkel':'Dark theme'} onClick={()=>setDark(true)}><Moon size={15}/></button>
    </div><span className="dash-version">Demo</span></div>
   </aside>
   {mobile&&<button onClick={()=>closeMenu()} className="dash-scrim" tabIndex={-1} aria-hidden="true"/>}
   <section className="dash-content" inert={mobile}>
    <header className="dash-top">
     <button type="button" className="dash-icon dash-desktop-menu" onClick={()=>setCollapsed(x=>!x)} aria-expanded={!collapsed} aria-label={de?'Seitenleiste umschalten':'Toggle sidebar'}><PanelLeft size={17}/></button>
     <button type="button" ref={mobileControl} aria-controls="workspace-navigation" className="dash-icon dash-mobile-menu" onClick={()=>setMobile(x=>!x)} aria-expanded={mobile} aria-label={de?'Menü öffnen':'Open menu'}>{mobile?<X size={20}/>:<Menu size={20}/>}</button>
     <a className="dash-mobile-brand" href="#pipeline" aria-label="JobDoor"><img src="./jobdoor.svg" width={26} height={26} alt=""/></a>
     <div className="dash-crumb"><span>JobDoor</span><span aria-hidden="true">/</span><strong>{labels[route]||labels.readiness}</strong></div>
     <div className="dash-actions"><span className="dash-fixture"><FlaskConical size={13}/><span>{de?'Browser-Sitzung':'Browser session'}</span></span><a href="#settings" className="dash-icon dash-settings" aria-label={labels.settings}><Settings size={17}/></a><button id="toggle-lang" className="language" type="button"/></div>
    </header>
    <div id="hosted-preview-notice" role="note" className="dash-notice"/>
    <div className="dash-frame"><span id="local-label" hidden/><main id="pipeline-main" tabIndex={-1} hidden={route!=='pipeline'}><CvPipeline lang={lang}/></main><main id="main" tabIndex={-1} hidden={route==='pipeline'}><p>{de?'Arbeitsbereich wird geladen …':'Loading workspace…'}</p></main><footer id="footer" className="foot"/></div>
   </section>
  </div><div id="notice" role="status" aria-live="polite"/>
 </Theme></InternationalizationProvider>;
}
