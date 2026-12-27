import Link from 'next/link';
import Brand from './Brand';
import AccountControl from './AccountControl';
import {Home,Users,FolderKanban,Clock3,CalendarDays,Receipt,ChartNoAxesCombined,Settings,HelpCircle,FileText,Layers,Plug,CheckSquare,Briefcase} from 'lucide-react';
import './workspace-navigation.css';

export default function WorkspaceNav({active='agreements'}:{active?:'tasks'|'home'|'agreements'|'settings'|'workspace'|'time'|'scheduling'|'invoices'|'crm'|'reports'|'team'|'resources'|'connections'}){
 const links=[{href:'/workspace',label:'Home overview',key:'home'},{href:'/workspace/clients',label:'Clients & projects',key:'workspace'},{href:'/workspace/tasks',label:'Tasks',key:'tasks'},{href:'/workspace/crm',label:'Opportunities',key:'crm'},{href:'/workspace/time',label:'Time & timesheets',key:'time'},{href:'/workspace/scheduling',label:'Scheduling & intake',key:'scheduling'},{href:'/workspace/invoices',label:'Invoices',key:'invoices'},{href:'/workspace/reports',label:'Reports',key:'reports'},{href:'/workspace/team',label:'Team & access',key:'team'},{href:'/workspace/resources',label:'Resource planning',key:'resources'},{href:'/workspace/connections',label:'Connections & delivery',key:'connections'},{href:'/dashboard',label:'Agreements',key:'agreements'},{href:'/templates',label:'Templates',key:'templates'},{href:'/settings',label:'Settings & billing',key:'settings'},{href:'mailto:admin@microfreelancehub.com',label:'Help & support',key:'help'}];
 const icons:Record<string,typeof Home>={home:Home,workspace:Users,tasks:CheckSquare,crm:FolderKanban,time:Clock3,scheduling:CalendarDays,invoices:Receipt,reports:ChartNoAxesCombined,team:Users,resources:Briefcase,connections:Plug,agreements:FileText,templates:Layers,settings:Settings,help:HelpCircle};
 const current = links.find(link => link.key === active)!;
 const items=links.map(l=>{const Icon=icons[l.key]||FileText;return <Link key={l.key} href={l.href} aria-current={active===l.key?'page':undefined}><Icon size={17} aria-hidden="true"/><span>{l.label}</span></Link>});
 return <>
  <aside className="d4-sidebar">
   <Link className="d4-brand" href="/"><Brand/></Link>
   <p className="d4-workspace-label">YOUR WORKSPACE<br/><span>Current location: {current.label}</span></p>
   <AccountControl/>
   <Link className="suite-navigation-primary" href="/create">New agreement</Link>
   <nav aria-label="Workspace">{items}</nav>
   <div className="d4-sidebar-note"><strong>Keep the next step clear.</strong><p>Your clients, work and records, together. Client payment setup is separate.</p><Link href="/settings">Payment settings →</Link></div>
  </aside>
  <div className="suite-mobile-header">
   <Link className="d4-brand" href="/"><Brand/></Link>
   <details className="suite-workspace-menu">
    <summary aria-label="Workspace menu">Menu <span aria-hidden="true">☰</span></summary>
    <nav aria-label="Mobile workspace">
     <button type="button" className="suite-menu-close" data-workspace-menu-close>Close <span aria-hidden="true">×</span></button>
     {items}
    </nav>
   </details>
   <div className="suite-mobile-context">
    <span className="suite-current-location"><span>Current location</span><strong>{current.label}</strong></span>
    <Link className="suite-navigation-primary" href="/create">New agreement</Link>
   </div>
   <AccountControl/>
  </div>
 </>;
}
