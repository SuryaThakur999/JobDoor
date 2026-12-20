import {createRoot} from 'react-dom/client';
import {WorkspaceDashboard} from '@/components/ui/workspace-dashboard';
import '@astryxdesign/core/astryx.css';
import '@astryxdesign/theme-neutral/theme.css';
import '@astryxdesign/theme-neutral/fonts.css';
import './legacy/app.css';
import './index.css';
const root=document.getElementById('root');
if(root)createRoot(root).render(<WorkspaceDashboard/>);
