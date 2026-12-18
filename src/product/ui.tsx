import { useEffect,useId,useRef,useState,type ButtonHTMLAttributes,type ReactNode,type FormEvent,type InputHTMLAttributes,type Ref,type SelectHTMLAttributes,type TextareaHTMLAttributes } from 'react';
import { ArrowRight,Check,ChevronLeft,ChevronRight,Eye,EyeOff,Inbox,Loader2,Plus,RefreshCw,Search,Upload,X } from 'lucide-react';
import { useOptionalSession } from './session';
export function CmdaLogo({size=32,variant='mark'}:{size?:number;variant?:'mark'|'full'}){
 if(variant==='full')return <img src="/cmda-full-logo.png" alt="Christian Medical and Dental Association of Nigeria (CMDA Nigeria)" style={{height:size,width:'auto',display:'block',flex:'none'}}/>;
 const h=Math.round(size*1.6);
 return <img src="/cmda-mark.png" alt="CMDA Nigeria" width={size} height={h} style={{height:h,width:size,objectFit:'contain',background:'#fff',borderRadius:3,padding:1,display:'block',flex:'none'}}/>;
}
export function Button({children,primary=false,danger=false,small=false,allowReadOnly=false,mutates=false,icon:Icon,...props}:ButtonHTMLAttributes<HTMLButtonElement>&{primary?:boolean;danger?:boolean;small?:boolean;allowReadOnly?:boolean;/** Changes data: disabled for read-only accounts even when not primary. */mutates?:boolean;icon?:typeof Plus}){const actor=useOptionalSession()?.actor;const denied=(primary||danger||mutates)&&actor?.role==='analyst'&&!allowReadOnly;return <button type="button" {...props} disabled={props.disabled||denied} title={denied?'Your account has read-only access':props.title} className={`btn ${primary?'primary':''} ${danger?'danger':''} ${small?'sm':''} ${props.className??''}`}>{Icon?<Icon size={16}/>:null}{children}</button>;}
export function PageHeader({title,description,actions,back}:{title:string;description:string;actions?:ReactNode;back?:()=>void}){return <div className="page-heading"><div>{back?<button className="back-link" onClick={back}><ChevronLeft size={15}/>Back</button>:null}<h1>{title}</h1><p>{description}</p></div><div className="heading-actions">{actions}</div></div>;}
export function Input({label,hint,type,allowTogglePassword=true,...props}:InputHTMLAttributes<HTMLInputElement>&{label:string;hint?:string;allowTogglePassword?:boolean}){
 const [showPassword,setShowPassword]=useState(false);
 const isPassword=type==='password';
 const actualType=isPassword?(showPassword?'text':'password'):type;
 return (
  <label className="field control">
   <span>{label}{props.required?<em className="req" aria-hidden="true"> *</em>:null}</span>
   <div className="input-wrap">
    <input {...props} type={actualType} className={`inp ${props.className??''}`} style={isPassword&&allowTogglePassword?{paddingRight:38}:undefined}/>
    {isPassword&&allowTogglePassword?(
     <button
      type="button"
      className="iconbtn password-toggle"
      aria-label={showPassword?'Hide password':'Show password'}
      title={showPassword?'Hide password':'Show password'}
      onClick={()=>setShowPassword(!showPassword)}
      
     >
      {showPassword?<EyeOff size={16}/>:<Eye size={16}/>}
     </button>
    ):null}
   </div>
   {hint?<small>{hint}</small>:null}
  </label>
 );
}
export function Select({label,children,...props}:SelectHTMLAttributes<HTMLSelectElement>&{label:string;children:ReactNode}){return <label className="field control"><span>{label}</span><select aria-label={label} {...props} className="inp">{children}</select></label>;}
export function Textarea({label,textareaRef,...props}:TextareaHTMLAttributes<HTMLTextAreaElement>&{label:string;textareaRef?:Ref<HTMLTextAreaElement>}){return <label className="field control"><span>{label}</span><textarea ref={textareaRef} {...props} className={`inp ${props.className??''}`}/></label>;}
export function Toggle({label,checked,onChange,hint}:{label:string;checked:boolean;onChange:(v:boolean)=>void;hint?:string}){return <label className="toggle-row"><div><strong>{label}</strong>{hint?<small>{hint}</small>:null}</div><input type="checkbox" checked={checked} onChange={e=>onChange(e.target.checked)}/></label>;}
export type Tone='success'|'info'|'warning'|'danger'|'neutral';
const TONE_CLASS:Record<Tone,string>={success:'green',info:'blue',warning:'amber',danger:'red',neutral:'gray'};
/** The one place that decides how a status reads and what colour it gets. */
export const STATUS:Record<string,{label:string;tone:Tone;help?:string}>={
 sent:{label:'Sent',tone:'success',help:'Accepted by Amazon SES for delivery.'},
 delivered:{label:'Delivered',tone:'success'},delivery:{label:'Delivered',tone:'success'},
 completed:{label:'Completed',tone:'success'},active:{label:'Active',tone:'success'},published:{label:'Published',tone:'success'},
 subscribed:{label:'Subscribed',tone:'success'},ready:{label:'Ready',tone:'success'},configured:{label:'Configured',tone:'success'},
 success:{label:'Success',tone:'success'},'Sync received':{label:'Sync received',tone:'success'},verified:{label:'Verified',tone:'success'},
 queued:{label:'Queued',tone:'info',help:'Waiting its turn. Emails go out at up to 14 per second.'},
 sending:{label:'Sending',tone:'info',help:'Being handed to Amazon SES right now.'},
 scheduled:{label:'Scheduled',tone:'info'},draft:{label:'Draft',tone:'neutral'},
 dry_run:{label:'Dry run',tone:'info',help:'Recorded only. Dry-run mode never sends real email.'},'dry-run':{label:'Dry run',tone:'info'},
 pending:{label:'Pending',tone:'warning'},'pending verification':{label:'Pending verification',tone:'warning'},'Awaiting first sync':{label:'Awaiting first sync',tone:'warning'},
 paused:{label:'Paused',tone:'warning'},invited:{label:'Invited',tone:'warning'},
 unknown:{label:'Needs check',tone:'warning',help:'We could not confirm with Amazon SES whether this email went out. Review it in Delivery operations before sending again, or the person may get it twice.'},
 failed:{label:'Failed',tone:'danger',help:'Not sent. Amazon SES rejected it or it could not be prepared.'},
 bounce:{label:'Bounced',tone:'danger'},bounced:{label:'Bounced',tone:'danger'},complaint:{label:'Complaint',tone:'danger'},
 disabled:{label:'Disabled',tone:'danger'},Disabled:{label:'Disabled',tone:'danger'},revoked:{label:'Revoked',tone:'danger'},'Stale members':{label:'Stale members',tone:'danger'},
 suppressed:{label:'Skipped',tone:'neutral',help:'Not sent on purpose: the contact opted out, is on the suppression list, or the send was cancelled.'},
 cancelled:{label:'Cancelled',tone:'neutral'},unsubscribed:{label:'Unsubscribed',tone:'neutral'},archived:{label:'Archived',tone:'neutral'},
 opt_in:{label:'Double opt-in',tone:'neutral'},list_join:{label:'List join',tone:'neutral'},tag_added:{label:'Tag added',tone:'neutral'},form_submitted:{label:'Form confirmed',tone:'neutral'},
 ses:{label:'Live sending',tone:'success'},transactional:{label:'Transactional',tone:'neutral'},campaign:{label:'Campaign',tone:'neutral'},automation:{label:'Automation',tone:'neutral'},test:{label:'Test send',tone:'neutral'},
};
const LEGACY_TONE:Record<string,Tone>={alert:'danger',error:'danger',active:'success',green:'success',red:'danger',blue:'info',gray:'neutral',amber:'warning'};
const sentence=(s:string)=>{const v=s.replaceAll('_',' ');return v.charAt(0).toUpperCase()+v.slice(1);};
export function statusLabel(value:string){return STATUS[value]?.label??(/^[a-z_-]+$/.test(value)?sentence(value):value);}
export function Badge({children,tone,title}:{children:ReactNode;tone?:Tone|string;title?:string}){const raw=typeof children==='string'?children:'';const entry=STATUS[raw];const resolved:Tone=tone?((['success','info','warning','danger','neutral'] as string[]).includes(tone)?tone as Tone:LEGACY_TONE[tone]??STATUS[tone]?.tone??'neutral'):entry?.tone??'neutral';const label=raw?statusLabel(raw):children;return <span className={`status-badge ${TONE_CLASS[resolved]}`} title={title??entry?.help}><i/>{label}</span>;}
export function Empty({title,description,action}:{title:string;description?:string;action?:ReactNode}){return <div className="empty-view"><span className="empty-icon"><Inbox size={25}/></span><h3>{title}</h3>{description?<p>{description}</p>:null}{action}</div>;}
export function Loading({label='Loading…'}:{label?:string}){return <div className="loading-view" role="status" aria-live="polite"><Loader2 size={22} className="spin" aria-hidden="true"/><span>{label}</span></div>;}
export function ErrorState({message,retry,title='This couldn’t load'}:{message:string;retry:()=>void;title?:string}){return <div className="error-view" role="alert"><h3>{title}</h3><p>{message}</p><Button icon={RefreshCw} onClick={retry}>Try again</Button></div>;}
export function Resource({loading,error,retry,children,label}:{loading:boolean;error:string;retry:()=>void;children:ReactNode;label?:string}){return error?<ErrorState message={error} retry={retry}/>:loading?<Loading label={label}/>:<>{children}</>;}
/** Empty state for a list that has data but nothing matches the current search or filters. */
export function NoResults({what='results',onClear}:{what?:string;onClear?:()=>void}){return <Empty title={`No matching ${what}`} description="Try another search or clear the filters." action={onClear?<Button small onClick={onClear}>Clear filters</Button>:undefined}/>;}
/** A keyboard-reachable upload button (a hidden file input cannot take focus). */
export function FileButton({label='Upload file',accept,onFile,disabled,small=true,icon=Upload}:{label?:string;accept?:string;onFile:(file:File)=>void;disabled?:boolean;small?:boolean;icon?:typeof Plus}){const input=useRef<HTMLInputElement>(null);return <><Button small={small} mutates icon={icon} disabled={disabled} onClick={()=>input.current?.click()}>{label}</Button><input ref={input} type="file" accept={accept} hidden tabIndex={-1} onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)onFile(file);}}/></>;}
export function Modal({title,description,children,onClose,wide=false,drawer=false,dirty=false}:{title:string;description?:string;children:ReactNode;onClose:()=>void;wide?:boolean;drawer?:boolean;/** Unsaved changes: closing asks first. */dirty?:boolean}){
 const ref=useRef<HTMLDialogElement>(null);const guarded=()=>{if(!dirty||window.confirm('Discard unsaved changes?'))onClose();};const close=useRef(guarded);close.current=guarded;const dirtyRef=useRef(dirty);dirtyRef.current=dirty;const closeNow=useRef(onClose);closeNow.current=onClose;
 const titleId=useId(),descriptionId=useId();
 useEffect(()=>{const previous=document.activeElement as HTMLElement|null;const dialog=ref.current;let unmounting=false;dialog?.showModal();const handler=(e:Event)=>{if(!e.cancelable)return;e.preventDefault();close.current();};const closed=()=>{if(unmounting)return;if(dirtyRef.current&&!window.confirm('Discard unsaved changes?'))dialog?.showModal();else closeNow.current();};dialog?.addEventListener('cancel',handler);dialog?.addEventListener('close',closed);return()=>{unmounting=true;dialog?.removeEventListener('cancel',handler);dialog?.removeEventListener('close',closed);dialog?.close();previous?.focus();};},[]);
 return <dialog ref={ref} aria-labelledby={titleId} aria-describedby={description?descriptionId:undefined} className={`product-modal ${wide?'wide':''} ${drawer?'sheet':''}`} onClick={e=>{
  if(e.target!==e.currentTarget)return;
  const {left,right,top,bottom}=e.currentTarget.getBoundingClientRect();
  if(!wide&&!drawer&&(e.clientX<left||e.clientX>right||e.clientY<top||e.clientY>bottom))guarded();
 }}><div className="modal-heading"><div><h2 id={titleId}>{title}</h2>{description?<p id={descriptionId}>{description}</p>:null}</div><button className="iconbtn" type="button" aria-label="Close dialog" onClick={guarded}><X size={18}/></button></div><div className="modal-body">{children}</div></dialog>;
}
export function Confirm({title,description,onConfirm,onClose,danger=false,busy=false,confirmLabel='Confirm',cancelLabel='Cancel'}:{title:string;description:ReactNode;onConfirm:()=>void;onClose:()=>void;danger?:boolean;busy?:boolean;/** Say the action: "Delete list", "Send 12,430 emails". */confirmLabel?:string;cancelLabel?:string}){return <Modal title={title} onClose={onClose}><div className="confirm-description">{description}</div><div className="form-actions"><Button disabled={busy} onClick={onClose}>{cancelLabel}</Button><Button primary={!danger} danger={danger} disabled={busy} onClick={onConfirm}>{busy?'Working…':confirmLabel}</Button></div></Modal>;}
export function SaveForm({children,onSubmit,label='Save changes',onCancel,cancelLabel='Cancel',allowReadOnly=false,disabled=false}:{children:ReactNode;onSubmit:()=>Promise<unknown>;label?:string;onCancel?:()=>void;cancelLabel?:string;allowReadOnly?:boolean;disabled?:boolean}){const [busy,setBusy]=useState(false);const [error,setError]=useState('');const actor=useOptionalSession()?.actor;async function submit(e:FormEvent){e.preventDefault();if(disabled||(actor?.role==='analyst'&&!allowReadOnly)){setError('Your account has read-only access');return;}setBusy(true);setError('');try{await onSubmit();}catch(e){setError(e instanceof Error?e.message:'Unable to save');}finally{setBusy(false);}}return <form onSubmit={submit}>{children}{error?<p role="alert" className="inline-error">{error}</p>:null}<div className="form-actions">{onCancel?<Button onClick={onCancel} disabled={busy}>{cancelLabel}</Button>:null}<Button primary allowReadOnly={allowReadOnly} type="submit" disabled={busy||disabled} icon={busy?Loader2:Check}>{busy?'Saving…':label}</Button></div></form>;}
export function Pagination({page,total,pageSize,onChange}:{page:number;total:number;pageSize:number;onChange:(p:number)=>void}){return <div className="pagination"><span>{total?`${(page-1)*pageSize+1}–${Math.min(page*pageSize,total)} of ${total}`:'0 results'}</span><div><Button small disabled={page<=1} onClick={()=>onChange(page-1)} icon={ChevronLeft}>Previous</Button><Button small disabled={page*pageSize>=total} onClick={()=>onChange(page+1)}>Next<ChevronRight size={15}/></Button></div></div>;}
export function SearchBox({value,onChange,placeholder='Search…'}:{value:string;onChange:(v:string)=>void;placeholder?:string}){return <label className="filter-search"><Search size={17}/><input value={value} aria-label={placeholder} placeholder={placeholder} onChange={e=>onChange(e.target.value)}/></label>;}
export function Tabs({items,value,onChange}:{items:{id:string;label:string;count?:number}[];value:string;onChange:(v:string)=>void}){
 const selectedIndex=Math.max(0,items.findIndex(item=>item.id===value));
 return <div className="product-tabs" role="tablist" onKeyDown={event=>{
  const tabs=Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
  const index=tabs.indexOf(event.target as HTMLButtonElement);
  if(index<0)return;
  let next:number;
  switch(event.key){
   case 'ArrowRight':next=(index+1)%items.length;break;
   case 'ArrowLeft':next=(index+items.length-1)%items.length;break;
   case 'Home':next=0;break;
   case 'End':next=items.length-1;break;
   default:return;
  }
  event.preventDefault();
  tabs[next].focus();
  onChange(items[next].id);
 }}>{items.map((item,index)=><button type="button" role="tab" tabIndex={index===selectedIndex?0:-1} aria-selected={value===item.id} className={value===item.id?'selected':''} key={item.id} onClick={()=>onChange(item.id)}>{item.label}{item.count!==undefined?<span>{item.count}</span>:null}</button>)}</div>;
}
export function SegmentedControl<T extends string>({options,value,onChange,label}:{options:{id:T;label:string;icon?:typeof Plus}[];value:T;onChange:(v:T)=>void;label:string}){return <div className="seg" role="group" aria-label={label}>{options.map(o=><button key={o.id} type="button" className={value===o.id?'on':''} aria-pressed={value===o.id} onClick={()=>onChange(o.id)}>{o.icon?<o.icon size={14}/>:null}{o.label}</button>)}</div>;}
export function Stat({label,value,detail,icon:Icon,href}:{label:string;value:ReactNode;detail?:string;icon:typeof Plus;href?:string}){const Tag=(href?'a':'div') as 'a';return <Tag className="metric" href={href}><div><span>{label}</span><Icon size={17}/></div><strong>{value}</strong>{detail?<small>{detail}</small>:null}</Tag>;}
export function SectionHeader({title,description,action}:{title:string;description?:string;action?:ReactNode}){return <div className="section-heading"><div><h2>{title}</h2>{description?<p>{description}</p>:null}</div>{action}</div>;}
export function LinkButton({href,children}:{href:string;children:ReactNode}){return <a className="text-link" href={href}>{children}<ArrowRight size={14}/></a>;}

/** Campaign statuses as people read them (a queued campaign is one that is sending). */
const CAMPAIGN_STATUS:Record<string,{label:string;tone:Tone;help?:string}>={draft:{label:'Draft',tone:'neutral'},scheduled:{label:'Scheduled',tone:'info'},queued:{label:'Sending',tone:'info',help:'Emails are going out now.'},paused:{label:'Paused',tone:'warning',help:'No more emails go out until you resume.'},completed:{label:'Sent',tone:'success'},cancelled:{label:'Cancelled',tone:'neutral',help:'Stopped before every email went out.'}};
export function CampaignStatus({status}:{status:string}){const s=CAMPAIGN_STATUS[status];return s?<Badge tone={s.tone} title={s.help}>{s.label}</Badge>:<Badge>{status}</Badge>;}
/** Message statuses in one order, shared by every filter. */
export const MESSAGE_STATUSES=['queued','sending','sent','dry_run','unknown','failed','suppressed'];
