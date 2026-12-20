import { mkdir,copyFile,writeFile } from 'node:fs/promises';
const here=new URL('.',import.meta.url);
for(const name of ['src/legacy/','public/'])await mkdir(new URL(name,here),{recursive:true});
for(const name of ['app.css','app.mjs','domain.mjs','labels.mjs','readiness.mjs','backup.mjs','handoff.mjs','print-clean.mjs'])await copyFile(new URL(`../public/${name}`,here),new URL(`src/legacy/${name}`,here));
await copyFile(new URL('../discovery.mjs',here),new URL('src/lib/discovery-shared.mjs',here));
await copyFile(new URL('../web-preview/hosted-preview.mjs',here),new URL('src/legacy/hosted-preview.mjs',here));
await writeFile(new URL('public/robots.txt',here),'User-agent: WhatsApp\nUser-agent: facebookexternalhit\nUser-agent: Twitterbot\nDisallow: /\nAllow: /$\nAllow: /social/\n\nUser-agent: *\nDisallow: /\n');
await copyFile(new URL('node_modules/pdfjs-dist/LICENSE',here),new URL('public/PDFJS-LICENSE.txt',here));

await mkdir(new URL('public/licenses/',here),{recursive:true});
for(const name of ['Astryx-MIT.txt','Figtree-OFL.txt','StyleX-MIT.txt','DejaVu-LICENSE.txt','Fontkit-MIT.txt'])await copyFile(new URL(`notices/${name}`,here),new URL(`public/licenses/${name}`,here));
for(const [pkg,name] of [['react','React-MIT.txt'],['react-dom','ReactDOM-MIT.txt'],['tailwindcss','Tailwind-MIT.txt'],['lucide-react','Lucide-ISC.txt']])await copyFile(new URL(`node_modules/${pkg}/LICENSE`,here),new URL(`public/licenses/${name}`,here));
await copyFile(new URL('../public/jobdoor.svg',here),new URL('public/jobdoor.svg',here));
await mkdir(new URL('public/social/',here),{recursive:true});
for(const name of ['jobdoor-share-v1.png','jobdoor-touch.png'])await copyFile(new URL(`social/${name}`,here),new URL(`public/social/${name}`,here));
await copyFile(new URL('node_modules/pdf-lib/LICENSE.md',here),new URL('public/licenses/PDFLib-MIT.txt',here));
await copyFile(new URL('node_modules/fflate/LICENSE',here),new URL('public/licenses/fflate-MIT.txt',here));
