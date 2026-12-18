import { useEffect,useRef,useState,type ReactNode } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  Code,
  Contact,
  FileInput,
  Filter,
  History,
  LayoutDashboard,
  LayoutTemplate,
  List,
  LogOut,
  MailCheck,
  Megaphone,
  Menu,
  Moon,
  Plug,
  Settings,
  Sun,
  User,
  UserCog,
  UserX,
  Workflow,
  X,
} from 'lucide-react';
import { date,go,useResource,useSession } from './session';
import { Badge,CmdaLogo,Empty,Modal,Resource } from './ui';
export const navigation=[
 {id:'overview',label:'Dashboard',icon:LayoutDashboard,group:'WORKSPACE'},
 {id:'contacts',label:'Contacts',icon:Contact,group:'AUDIENCE'},
 {id:'lists',label:'Lists',icon:List,group:'AUDIENCE'},
 {id:'segments',label:'Segments & tags',icon:Filter,group:'AUDIENCE'},
 {id:'suppressions',label:'Suppression list',icon:UserX,group:'AUDIENCE'},
 {id:'campaigns',label:'Campaigns',icon:Megaphone,group:'EMAIL'},
 {id:'templates',label:'Email templates',icon:LayoutTemplate,group:'EMAIL'},
 {id:'automations',label:'Automations',icon:Workflow,group:'EMAIL'},
 {id:'transactional',label:'Transactional email',icon:MailCheck,group:'EMAIL'},
 {id:'forms',label:'Forms & landing pages',icon:FileInput,group:'GROWTH'},
 {id:'reports',label:'Reports',icon:BarChart3,group:'GROWTH'},
 {id:'developer',label:'Developer API',icon:Code,group:'DEVELOPERS'},
 {id:'integrations',label:'CMDA connection',icon:Plug,group:'ADMIN'},
 {id:'operations',label:'Delivery operations',icon:Activity,group:'ADMIN'},
 {id:'team',label:'Team & access',icon:UserCog,group:'ADMIN'},
 {id:'audit',label:'Audit history',icon:History,group:'ADMIN'},
 {id:'settings',label:'Settings',icon:Settings,group:'ADMIN'},
];
export function ProductShell({page,mode,workspaceName,children}:{page:string;mode?:string;workspaceName?:string;children:ReactNode}){
 const [open,setOpen]=useState(false),[activity,setActivity]=useState(false),[profile,setProfile]=useState(false),[dark,setDark]=useState(()=>localStorage.getItem('dispatch-theme')==='dark');
 const profileRef=useRef<HTMLDivElement>(null);
 const {disconnect,actor}=useSession();const items=navigation.filter(item=>!['team','audit'].includes(item.id)||actor?.role==='owner');const events=useResource<{type:string;email?:string;subject?:string;created_at:string}[]>(activity?'activity':null);
 useEffect(()=>{document.documentElement.dataset.theme=dark?'dark':'light';localStorage.setItem('dispatch-theme',dark?'dark':'light');},[dark]);
 useEffect(()=>{const desktop=matchMedia('(min-width:901px)'),wide=()=>{if(desktop.matches)setOpen(false);};desktop.addEventListener('change',wide);return()=>desktop.removeEventListener('change',wide);},[]);
 useEffect(()=>{const close=()=>{setOpen(false);setProfile(false);};addEventListener('hashchange',close);const escape=(e:KeyboardEvent)=>{if(e.key==='Escape'){setOpen(false);setProfile(false);}};const outside=(e:MouseEvent)=>{if(profileRef.current&&!profileRef.current.contains(e.target as Node))setProfile(false);};addEventListener('keydown',escape);addEventListener('mousedown',outside);return()=>{removeEventListener('hashchange',close);removeEventListener('keydown',escape);removeEventListener('mousedown',outside);};},[]);
 return <div className={`app product-app ${open?'menu-open':''}`}>{open?<button className="sidebar-scrim" aria-label="Close navigation" onClick={()=>setOpen(false)}/>:null}<aside className="side"><a className="brand" href="#/overview"><CmdaLogo size={30}/><div className="brand-copy"><b>CMDA NIGERIA</b><small>Caring for the whole man…</small></div></a><div className="stripe"/><nav className="nav" aria-label="Main navigation">{items.map((item,index)=><div key={item.id}>{index===0||items[index-1].group!==item.group?<small className="nav-group">{item.group}</small>:null}<a className={page===item.id||(page==='editor'&&item.id==='templates')?'on':''} href={`#/${item.id}`} aria-current={page===item.id||(page==='editor'&&item.id==='templates')?'page':undefined}><item.icon size={17}/>{item.label}</a></div>)}</nav></aside><main className="main" inert={open?true:undefined}><header className="top"><button className="iconbtn mobile-menu" aria-label="Toggle navigation" aria-expanded={open} onClick={()=>setOpen(!open)}>{open?<X size={18}/>:<Menu size={18}/>}</button><div className="header-brand-title"><h2>CMDA Nigeria</h2><span>Communications & Newsletter</span></div><div className="sp"/><span className="header-workspace">{workspaceName||'CMDA Nigeria'}</span>{mode?<span className="mode-pill"><Badge tone={mode==='ses'?'success':'warning'} title={mode==='ses'?'Emails are sent for real through Amazon SES.':'Dry-run mode: emails are recorded but never sent. Change this in your server settings.'}>{mode==='ses'?'Live sending':'Dry run · no real email'}</Badge></span>:null}<button className="iconbtn" aria-label={dark?'Switch to light theme':'Switch to dark theme'} title={dark?'Switch to light theme':'Switch to dark theme'} onClick={()=>setDark(!dark)}>{dark?<Sun size={17}/>:<Moon size={17}/>}</button><button className="iconbtn notification-button" aria-label="View recent activity" title="Recent activity feed" onClick={()=>setActivity(true)}><Bell size={17}/></button><div className="profile-wrap" ref={profileRef}><button className="avatar profile-button" aria-label="Workspace menu" aria-expanded={profile} onClick={()=>setProfile(!profile)}>{(actor?.name||workspaceName||'CM').slice(0,2).toUpperCase()}</button>{profile?<div className="profile-menu"><b>{actor?.name||workspaceName||'CMDA Nigeria'} · {actor?.role??'owner'}</b><button onClick={()=>{setProfile(false);go('account');}}><User size={15}/>Your account</button><button onClick={()=>{setProfile(false);go('settings');}}><Settings size={15}/>Workspace settings</button><button onClick={()=>{setProfile(false);disconnect();}}><LogOut size={15}/>{actor?.id==='workspace-key'?'Disconnect':'Sign out'}</button></div>:null}</div></header><div className="content">{children}</div></main>{activity?<Modal title="Recent activity" description="Latest email activity across your workspace" wide onClose={()=>setActivity(false)}><Resource loading={events.loading} error={events.error} retry={events.reload}>{events.data?.length?<ol className="activity-feed">{events.data.map((event,i)=><li key={i}><span className={`activity-symbol ${event.type}`}><Activity size={15}/></span><div><p><strong>{event.email||'Recipient'}</strong><span>{({delivery:'Email delivered',open:'Opened an email',click:'Clicked a link',bounce:'Email bounced',complaint:'Spam complaint',unsubscribe:'Unsubscribed'} as Record<string,string>)[event.type]??event.type.replaceAll('_',' ')}{event.subject?` · ${event.subject}`:''}</span></p><small>{date(event.created_at)}</small></div></li>)}</ol>:<Empty title="You’re all caught up" description="Recipient events (deliveries, opens, clicks, unsubscribes) will appear here in real-time."/>}</Resource></Modal>:null}</div>;
}
