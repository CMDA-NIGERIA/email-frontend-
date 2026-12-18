import { useRef,useState,type FormEvent } from 'react';
import { ArrowDown,ArrowUp,Check,Code,Copy,Edit3,ExternalLink,FileText,Globe,Image,Plus,ShieldCheck,Trash2,X } from 'lucide-react';
import { useUnsavedChanges } from './useUnsavedChanges';
import type { CustomField,FormCustomField,FormDesign,List,SignupForm } from './types';
import { escape } from './email-design';
import { number,rate,useAction,useResource,useSession } from './session';
import { Badge,Button,Confirm,Empty,FileButton,Input,Modal,PageHeader,Resource,SaveForm,SearchBox,SegmentedControl,Select,Tabs,Textarea,Toggle } from './ui';

const DEFAULT_FORM_COLOR='#7a255d';
const kindName=(kind:'form'|'page')=>kind==='page'?'Landing page':'Form';
type Section='content'|'media'|'fields';
type MediaItem={name:string;url:string;source:'uploaded'|'template';created_at?:string};

function defaultDesign(kind:'form'|'page'):FormDesign{
 return kind==='page'
  ? {
     eyebrow:'CMDA NIGERIA · UPDATES',
     heading:'Stay connected with our national fellowship.',
     body:'Receive monthly devotionals, clinical leadership briefings, and conference announcements directly from CMDA Nigeria.',
     button:'Join the list',
     color:DEFAULT_FORM_COLOR,
     firstName:true,
     consentText:'I agree to receive emails from CMDA Nigeria and understand I can unsubscribe at any time.',
     heroImage:'',
     highlights:['Monthly fellowship & ministry updates','Early access to national conference registration','Zero spam — unsubscribe in one click anytime'],
     customFields:[],
     successHeading:'Check your inbox',
     successBody:'We sent you a confirmation link. Click it to finish joining the list.',
     redirectUrl:'',
     footerNote:'We’ll send a link to confirm your subscription. Unsubscribe anytime.',
     showLogo:true,
    }
  : {
     eyebrow:'',
     heading:'Good things, straight to your inbox.',
     body:'Fresh ideas, useful updates, and announcements from CMDA Nigeria. Join our newsletter.',
     button:'Keep me in the loop',
     color:DEFAULT_FORM_COLOR,
     firstName:true,
     consentText:'I agree to receive emails and understand I can unsubscribe at any time.',
     heroImage:'',
     highlights:[],
     customFields:[],
     successHeading:'',
     successBody:'',
     redirectUrl:'',
     footerNote:'',
     showLogo:true,
    };
}

export function FormsPage(){
 const resource=useResource<SignupForm[]>('forms'),lists=useResource<List[]>('lists'),workspaceFields=useResource<CustomField[]>('fields');
 const {api,refresh,notify}=useSession();const action=useAction();
 const [tab,setTab]=useState<'form'|'page'>('form'),[editing,setEditing]=useState<SignupForm|'new'|null>(null),[sharing,setSharing]=useState<SignupForm|null>(null),[deleting,setDeleting]=useState<SignupForm|null>(null);
 const all=resource.data??[];
 const formCount=all.filter(f=>f.kind==='form').length,pageCount=all.filter(f=>f.kind==='page').length;
 const rows=all.filter(f=>f.kind===tab);
 return <>
  <PageHeader title="Forms & landing pages" description="Build embeddable signup forms and full two-column landing pages with double opt-in." actions={<Button primary icon={Plus} onClick={()=>setEditing('new')}>{tab==='form'?'Create form':'Create landing page'}</Button>}/>
  <Tabs value={tab} onChange={v=>setTab(v as 'form'|'page')} items={[{id:'form',label:'Signup forms',count:formCount},{id:'page',label:'Landing pages',count:pageCount}]}/>
  <Resource loading={resource.loading} error={resource.error} retry={resource.reload}>
   {rows.length?<div className="signup-grid">{rows.map(f=>{
    const cfCount=f.design.customFields?.length??0,hlCount=f.design.highlights?.length??0;
    return <article className="panel signup-card" key={f.id}>
     <button className="signup-preview" aria-label={`Edit ${f.name}`} onClick={()=>setEditing(f)} style={{background:f.design.color+'0d'}}>
      <div>
       {f.design.heroImage?<img className="signup-card-hero" src={f.design.heroImage} alt="" loading="lazy"/>:<span style={{color:f.design.color}}>{f.kind==='form'?<FileText size={21}/>:<Globe size={21}/>}</span>}
       {f.design.eyebrow?<small className="fp-card-eyebrow" style={{color:f.design.color}}>{f.design.eyebrow}</small>:null}
       <h3>{f.design.heading}</h3>
       <p>{f.design.body}</p>
       <i/>
       <b style={{background:f.design.color}}>{f.design.button}</b>
      </div>
     </button>
     <div className="signup-card-info">
      <div><h3>{f.name}</h3><Badge>{f.status}</Badge></div>
      <small>/{f.slug} · {f.list_name}{cfCount?` · +${cfCount} ${cfCount===1?'field':'fields'}`:''}{hlCount?` · ${hlCount} bullets`:''}</small>
      <div className="mini-stats">
       <span><b>{number(f.submissions)}</b>Signups</span>
       <span><b>{number(f.confirmed)}</b>Confirmed</span>
       <span><b>{rate(f.confirmed,f.submissions)}</b>Confirmation rate</span>
      </div>
      <div className="row-actions">
       <Button small icon={Edit3} onClick={()=>setEditing(f)}>Edit</Button>
       <Button small icon={Code} onClick={()=>setSharing(f)}>Share & embed</Button>
       <button className="iconbtn" aria-label={`Delete ${f.name}`} title={`Delete ${kindName(f.kind).toLowerCase()}`} onClick={()=>setDeleting(f)}><Trash2 size={15}/></button>
      </div>
     </div>
    </article>;
   })}</div>:<Empty title={tab==='form'?'Grow your audience with a signup form':'Give your audience a place to land'} description={tab==='form'?'Publish a compact form you can share directly or embed via iframe on cmdanigeria.org.':'Publish a full two-column landing page with hero image, highlights, custom fields, and email confirmation.'} action={<Button primary icon={Plus} onClick={()=>setEditing('new')}>{tab==='form'?'Create form':'Create landing page'}</Button>}/>}
  </Resource>
  <p className="footnote">All public signups use double opt-in. Submitted custom fields are saved only after the subscriber confirms their email. Forms can be embedded on <code>cmdanigeria.org</code> and its subdomains.</p>
  {editing?<FormEditor value={editing==='new'?undefined:editing} kind={editing==='new'?tab:editing.kind} lists={lists.data??[]} workspaceFields={workspaceFields.data??[]} onClose={()=>setEditing(null)} onSave={async d=>{await api(editing==='new'?'forms':`forms/${editing.id}`,editing==='new'?'POST':'PATCH',d);refresh();notify(`${kindName(editing==='new'?tab:editing.kind)} ${editing==='new'?'created':'saved'}`);setEditing(null);}}/>:null}
  {sharing?<ShareForm form={sharing} onClose={()=>setSharing(null)}/>:null}
  {deleting?<Confirm title={`Delete ${deleting.name}?`} description={`The public link${deleting.kind==='form'?' and any embedded copies':''} will stop working. Existing contacts are retained.`} danger confirmLabel={`Delete ${kindName(deleting.kind).toLowerCase()}`} busy={action.busy} onClose={()=>setDeleting(null)} onConfirm={()=>void action.run(async()=>{await api(`forms/${deleting.id}`,'DELETE');setDeleting(null);},`${kindName(deleting.kind)} deleted`)}/>:null}
 </>;
}

function FormEditor({value,kind,lists,workspaceFields,onClose,onSave}:{value?:SignupForm;kind:'form'|'page';lists:List[];workspaceFields:CustomField[];onClose:()=>void;onSave:(d:unknown)=>Promise<void>}){
 const {api,notify}=useSession();
 const base=defaultDesign(kind);
 const [section,setSection]=useState<Section>('content');
 const [previewMode,setPreviewMode]=useState<'full'|'embed'>('full');
 const [name,setName]=useState(value?.name??'');
 const [slug,setSlug]=useState(value?.slug??'');
 const [slugEdited,setSlugEdited]=useState(!!value);
 const [listId,setList]=useState(value?.list_id??'');
 const [published,setPublished]=useState(value?.status==='published');
 const [design,setDesign]=useState<FormDesign>(()=>({
  ...base,
  ...(value?.design??{}),
  highlights:value?.design?.highlights??base.highlights??[],
  customFields:value?.design?.customFields??[],
  showLogo:value?.design?.showLogo??true,
 }));
 const [newBullet,setNewBullet]=useState('');
 const [newFieldKey,setNewFieldKey]=useState('');
 const [newFieldLabel,setNewFieldLabel]=useState('');
 const [newFieldType,setNewFieldType]=useState<FormCustomField['type']>('text');
 const [mediaOpen,setMediaOpen]=useState(false);
 const [mediaSearch,setMediaSearch]=useState('');
 const [uploading,setUploading]=useState(false);
 const [fieldError,setFieldError]=useState('');
 const mediaList=useResource<MediaItem[]>(mediaOpen?'media':null);
 const snapshot=JSON.stringify({name,slug,listId,published,design});const [baseline,setBaseline]=useState(snapshot);const dirty=snapshot!==baseline;const allowLeave=useUnsavedChanges(dirty);const cancel=()=>{if(!dirty||window.confirm('Discard unsaved changes?'))onClose();};
 // Every tab stays mounted so required fields are always validated; on submit, jump to the first tab with a problem.
 const invalid=useRef<{section:Section;el:HTMLElement}[]>([]).current;
 const onInvalid=(id:Section)=>(e:FormEvent<HTMLDivElement>)=>{if(!invalid.length)requestAnimationFrame(()=>{const found=invalid.splice(0);if(!found.length||found.some(x=>x.section===section))return;setSection(found[0]!.section);requestAnimationFrame(()=>(found[0]!.el as HTMLInputElement).reportValidity?.());});invalid.push({section:id,el:e.target as HTMLElement});};

 const patch=(p:Partial<FormDesign>)=>setDesign(d=>({...d,...p}));
 const highlights=design.highlights??[];
 const customFields=design.customFields??[];
 const usedKeys=new Set(customFields.map(f=>f.key));
 const availableWorkspaceFields=workspaceFields.filter(f=>!usedKeys.has(f.key)&&!f.key.startsWith('cmda_'));

 function addBullet(){
  const clean=newBullet.trim();
  if(!clean||highlights.length>=8)return;
  patch({highlights:[...highlights,clean]});
  setNewBullet('');
 }

 function addCustomField(field:FormCustomField){
  if(customFields.length>=10||usedKeys.has(field.key))return;
  patch({customFields:[...customFields,field]});
 }

 function moveField(index:number,delta:number){
  const target=index+delta;
  if(target<0||target>=customFields.length)return;
  const next=[...customFields];
  [next[index],next[target]]=[next[target]!,next[index]!];
  patch({customFields:next});
 }

 const accent=design.color||DEFAULT_FORM_COLOR;
 const isSplit=kind==='page'&&previewMode==='full';

 return <>
  <Modal wide dirty={dirty} title={value?`Edit ${kind==='page'?'landing page':'signup form'}`:kind==='page'?'Create a landing page':'Create a signup form'} description={kind==='page'?'A full two-column landing page with a banner image, highlights, and extra fields.':'A compact signup card you can share as a link or embed on your website.'} onClose={onClose}>
   <SaveForm onCancel={cancel} label={published?'Save & publish':'Save draft'} onSubmit={async()=>{await onSave({
    name,
    slug,
    listId,
    kind,
    status:published?'published':'draft',
    design:{
     ...design,
     eyebrow:(design.eyebrow??'').trim(),
     heroImage:(design.heroImage??'').trim(),
     highlights:highlights.map(h=>h.trim()).filter(Boolean).slice(0,8),
     customFields:customFields.slice(0,10),
     successHeading:(design.successHeading??'').trim(),
     successBody:(design.successBody??'').trim(),
     redirectUrl:(design.redirectUrl??'').trim(),
     footerNote:(design.footerNote??'').trim(),
     showLogo:design.showLogo!==false,
    }
   });allowLeave();setBaseline(snapshot);}}>
    <div className="form-preview-layout fp-editor-grid">
     <div>
      <Tabs value={section} onChange={v=>setSection(v as Section)} items={[
       {id:'content',label:'Content'},
       {id:'media',label:'Media & bullets',count:highlights.length+(design.heroImage?1:0)},
       {id:'fields',label:'Fields & flow',count:customFields.length},
      ]}/>

      <div hidden={section!=='content'} onInvalidCapture={onInvalid('content')}>
       <Input label="Internal name" required value={name} onChange={e=>{const nextName=e.target.value;setName(nextName);if(!value&&!slugEdited)setSlug(nextName.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''));}} placeholder={kind==='page'?'Annual Conference 2026 Updates':'Website Newsletter Signup'}/>
       <div className="form-grid">
        <Input label="Public URL slug" pattern="[a-z0-9]+(-[a-z0-9]+)*" required value={slug} onChange={e=>{setSlugEdited(true);setSlug(e.target.value);}} hint="Lowercase letters, numbers, and hyphens."/>
        <Select label="Add confirmed contacts to" required value={listId} onChange={e=>setList(e.target.value)}>
         <option value="">Choose a list</option>
         {lists.map(l=><option value={l.id} key={l.id}>{l.name}</option>)}
        </Select>
       </div>
       <Input label="Eyebrow / badge (optional)" maxLength={120} value={design.eyebrow??''} onChange={e=>patch({eyebrow:e.target.value})} placeholder="e.g. CMDA NIGERIA · FELLOWSHIP"/>
       <Input label="Headline" value={design.heading} required onChange={e=>patch({heading:e.target.value})}/>
       <Textarea label="Description" rows={4} value={design.body} onChange={e=>patch({body:e.target.value})} placeholder="Separate paragraphs with a blank line."/>
       <div className="form-grid">
        <Input label="Button text" required value={design.button} onChange={e=>patch({button:e.target.value})}/>
        <Input label="Brand accent color" type="color" value={design.color} onChange={e=>patch({color:e.target.value})}/>
       </div>
       <Input label="Footer note (optional)" maxLength={300} value={design.footerNote??''} onChange={e=>patch({footerNote:e.target.value})} placeholder="We’ll send a link to confirm your subscription. Unsubscribe anytime."/>
       <Toggle label={`Publish this ${kind==='page'?'landing page':'form'}`} hint="Once published, anyone with the link can sign up." checked={published} onChange={setPublished}/>
      </div>

      <div hidden={section!=='media'} onInvalidCapture={onInvalid('media')}>
       <Toggle label="Show CMDA Nigeria logo" hint="Turn off when embedding inside a webpage that already displays your logo." checked={design.showLogo!==false} onChange={showLogo=>patch({showLogo})}/>
       <Input label="Hero / banner image URL (optional)" maxLength={500} value={design.heroImage??''} onChange={e=>patch({heroImage:e.target.value})} placeholder="https://newsletter.cmdanigeria.org/media/images/..." hint="Displayed as a wide banner on landing pages or card header on forms."/>
       <div className="row-actions" style={{marginBottom:18,flexWrap:'wrap'}}>
        <Button small icon={Image} onClick={()=>setMediaOpen(true)}>Browse media library</Button>
        <FileButton label={uploading?'Uploading…':'Upload image'} accept="image/png,image/jpeg,image/gif,image/webp" disabled={uploading} onFile={async file=>{
          if(file.size>5*1024*1024){notify('Choose an image 5 MB or smaller','error');return;}
          setUploading(true);
          try{
           const dataUrl=await new Promise<string>((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result));r.onerror=()=>rej(new Error('Could not read image'));r.readAsDataURL(file);});
           const uploaded=await api<{url:string}>('media/upload','POST',{filename:file.name,dataUrl});
           patch({heroImage:uploaded.url});notify('Image uploaded');
          }catch(err){notify(err instanceof Error?err.message:'Upload failed','error');}
          finally{setUploading(false);}
         }}/>
        {design.heroImage?<Button small onClick={()=>patch({heroImage:''})}>Remove image</Button>:null}
       </div>
       <div className="control">
        <span>Highlights / value bullets ({highlights.length}/8)</span>
        <small>Shown with checkmarks to tell visitors what they will receive.</small>
        <div className="fp-chip-list">
         {highlights.map((item,idx)=><div key={idx} className="fp-field-row">
          <input className="inp" value={item} maxLength={240} onChange={e=>{const next=[...highlights];next[idx]=e.target.value;patch({highlights:next});}}/>
          <button type="button" className="iconbtn" aria-label="Remove bullet" onClick={()=>patch({highlights:highlights.filter((_,i)=>i!==idx)})}><X size={14}/></button>
         </div>)}
         {highlights.length<8?<div className="fp-field-row">
          <input className="inp" value={newBullet} maxLength={240} placeholder="e.g. Monthly clinical & devotional digests" onChange={e=>setNewBullet(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();addBullet();}}}/>
          <Button small icon={Plus} onClick={addBullet}>Add</Button>
         </div>:null}
        </div>
       </div>
      </div>

      <div hidden={section!=='fields'} onInvalidCapture={onInvalid('fields')}>
       <Toggle label="Ask for first name" checked={design.firstName} onChange={firstName=>patch({firstName})}/>
       <div className="control" style={{marginTop:12}}>
        <span>Extra contact fields ({customFields.length}/10)</span>
        <small>Saved into each contact’s profile <strong>only after</strong> email confirmation. Source-owned <code>cmda_*</code> fields stay protected.</small>
        {availableWorkspaceFields.length?<Select label="Add an existing workspace field" value="" onChange={e=>{
         const match=availableWorkspaceFields.find(f=>f.key===e.target.value);
         if(match)addCustomField({key:match.key,label:match.label,type:match.type,required:false,placeholder:''});
        }}>
         <option value="">Pick from workspace custom fields…</option>
         {availableWorkspaceFields.map(f=><option key={f.key} value={f.key}>{f.label} ({f.key} · {f.type})</option>)}
        </Select>:null}
        <div className="fp-chip-list">
         {customFields.map((f,idx)=><div key={f.key} className="fp-cf-card">
          <div className="fp-cf-head">
           <strong>{f.label}</strong>
           <code>{`{{${f.key}}}`}</code>
           <Badge>{f.type}</Badge>
           <div className="row-actions" style={{marginLeft:'auto'}}>
            <button type="button" className="iconbtn" aria-label="Move up" disabled={idx===0} onClick={()=>moveField(idx,-1)}><ArrowUp size={13}/></button>
            <button type="button" className="iconbtn" aria-label="Move down" disabled={idx===customFields.length-1} onClick={()=>moveField(idx,1)}><ArrowDown size={13}/></button>
            <button type="button" className="iconbtn" aria-label={`Remove ${f.label}`} onClick={()=>patch({customFields:customFields.filter((_,i)=>i!==idx)})}><Trash2 size={13}/></button>
           </div>
          </div>
          <div className="form-grid">
           <Input label="Label" value={f.label} maxLength={120} onChange={e=>{const next=[...customFields];next[idx]={...f,label:e.target.value};patch({customFields:next});}}/>
           {f.type!=='boolean'&&f.type!=='date'?<Input label="Placeholder" value={f.placeholder??''} maxLength={160} placeholder="Optional hint" onChange={e=>{const next=[...customFields];next[idx]={...f,placeholder:e.target.value};patch({customFields:next});}}/>:<div/>}
          </div>
          <label className="checkbox-line" style={{margin:'0 0 2px'}}>
           <input type="checkbox" checked={!!f.required} onChange={e=>{const next=[...customFields];next[idx]={...f,required:e.target.checked};patch({customFields:next});}}/>
           Required field
          </label>
         </div>)}
         {customFields.length<10?<div className="fp-cf-add">
          <small><b>Or add a custom field inline</b></small>
          <div className="fp-cf-add-grid">
           <input className="inp" aria-label="New field label" placeholder="Label (e.g. Chapter)" maxLength={120} value={newFieldLabel} onChange={e=>{const v=e.target.value;setNewFieldLabel(v);setFieldError('');if(!newFieldKey)setNewFieldKey(v.toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^[^a-z]+|_+$/g,'').slice(0,40));}}/>
           <input className="inp" aria-label="New field key" aria-invalid={!!fieldError} placeholder="key (e.g. chapter)" maxLength={64} value={newFieldKey} onChange={e=>{setFieldError('');setNewFieldKey(e.target.value.replace(/[^a-zA-Z0-9_]/g,''));}}/>
           <select className="inp" aria-label="New field type" value={newFieldType} onChange={e=>setNewFieldType(e.target.value as FormCustomField['type'])}>
            <option value="text">Text</option>
            <option value="number">Number</option>
            <option value="date">Date</option>
            <option value="boolean">Checkbox</option>
           </select>
           <Button small icon={Plus} onClick={()=>{
            const label=newFieldLabel.trim(),key=newFieldKey.trim();
            if(!label||!/^[a-zA-Z][a-zA-Z0-9_]{0,63}$/.test(key)){setFieldError('Enter a label, and a key that starts with a letter (letters, numbers and _ only).');return;}
            if(usedKeys.has(key)){setFieldError('That field is already on this form.');return;}
            setFieldError('');
            addCustomField({key,label,type:newFieldType,required:false,placeholder:''});
            setNewFieldLabel('');setNewFieldKey('');setNewFieldType('text');
           }}>Add</Button>
          </div>
          {fieldError?<p role="alert" className="inline-error">{fieldError}</p>:null}
         </div>:null}
        </div>
       </div>
       <Textarea label="Consent statement" required rows={2} value={design.consentText} onChange={e=>patch({consentText:e.target.value})}/>
       <Input label="Post-submit heading (optional)" maxLength={160} value={design.successHeading??''} onChange={e=>patch({successHeading:e.target.value})} placeholder="Check your inbox"/>
       <Textarea label="Post-submit message (optional)" rows={2} maxLength={1000} value={design.successBody??''} onChange={e=>patch({successBody:e.target.value})} placeholder="If eligible, you’ll receive a confirmation link. Follow it to complete your subscription."/>
       <Input label="Post-confirmation “Continue” URL (optional)" type="url" maxLength={500} value={design.redirectUrl??''} onChange={e=>patch({redirectUrl:e.target.value})} placeholder="https://cmdanigeria.org/welcome" hint="Shown as a button after the subscriber clicks confirm in their email."/>
      </div>
     </div>

     <aside className="signup-live-preview">
      <div className="fp-preview-bar">
       <span className="preview-label" style={{margin:0}}>LIVE PREVIEW · {isSplit?'LANDING PAGE':'COMPACT CARD'}</span>
       <SegmentedControl label="Preview as" value={previewMode} onChange={setPreviewMode} options={[{id:'full',label:'Full page'},{id:'embed',label:'Embedded'}]}/>
      </div>

      {isSplit?<div className="lp-mini-preview" style={{background:`radial-gradient(circle at 12% 0%, ${accent}16 0%, transparent 55%), #f6f7fb`}}>
       <div className="lp-mini-story">
        {design.showLogo!==false?<img src="/cmda-full-logo.png" alt="CMDA Nigeria" className="fp-prev-logo"/>:null}
        {design.eyebrow?<span className="fp-prev-eyebrow" style={{color:accent,background:`${accent}14`,borderColor:`${accent}30`}}>{design.eyebrow}</span>:null}
        <h2>{design.heading||'Your headline'}</h2>
        <p>{design.body}</p>
        {design.heroImage?<img src={design.heroImage} alt="" className="fp-prev-hero"/>:null}
        {highlights.length?<ul className="fp-prev-bullets">{highlights.map((h,i)=><li key={i}><i style={{color:accent,background:`${accent}16`}}><Check size={10}/></i><span>{h}</span></li>)}</ul>:null}
       </div>
       <div className="lp-mini-card">
        <span className="preview-brand-line" style={{background:accent}}/>
        <strong>Subscribe now</strong>
        {design.firstName?<label>First name<input disabled placeholder="Dr. Ada"/></label>:null}
        <label>Email address *<input disabled placeholder="you@example.com"/></label>
        {customFields.map(f=>f.type==='boolean'
         ?<label key={f.key} className="preview-consent"><input type="checkbox" disabled/>{f.label}{f.required?' *':''}</label>
         :<label key={f.key}>{f.label}{f.required?' *':''}<input disabled type={f.type==='date'?'date':'text'} placeholder={f.placeholder||''}/></label>
        )}
        <label className="preview-consent"><input type="checkbox" disabled/>{design.consentText}</label>
        <button type="button" style={{background:accent}}>{design.button||'Subscribe'}</button>
        <small>{design.footerNote?.trim()||'Confirm your email to complete signup.'}</small>
       </div>
      </div>:<div className={previewMode==='embed'?'fp-prev-embed':''}>
       <span className="preview-brand-line" style={{background:accent}}/>
       {design.heroImage?<img src={design.heroImage} alt="" className="fp-prev-hero" style={{marginTop:10}}/>:null}
       {design.showLogo!==false?<img src="/cmda-full-logo.png" alt="CMDA Nigeria" className="fp-prev-logo"/>:null}
       {design.eyebrow?<span className="fp-prev-eyebrow" style={{color:accent,background:`${accent}14`,borderColor:`${accent}30`}}>{design.eyebrow}</span>:null}
       <h2>{design.heading||'Your headline'}</h2>
       <p>{design.body}</p>
       {highlights.length?<ul className="fp-prev-bullets">{highlights.map((h,i)=><li key={i}><i style={{color:accent,background:`${accent}16`}}><Check size={10}/></i><span>{h}</span></li>)}</ul>:null}
       {design.firstName?<label>First name<input disabled placeholder="Dr. Ada"/></label>:null}
       <label>Email address *<input disabled placeholder="you@example.com"/></label>
       {customFields.map(f=>f.type==='boolean'
        ?<label key={f.key} className="preview-consent"><input type="checkbox" disabled/>{f.label}{f.required?' *':''}</label>
        :<label key={f.key}>{f.label}{f.required?' *':''}<input disabled type={f.type==='date'?'date':'text'} placeholder={f.placeholder||''}/></label>
       )}
       <label className="preview-consent"><input type="checkbox" disabled/>{design.consentText}</label>
       <button type="button" style={{background:accent}}>{design.button||'Subscribe'}</button>
       <small>{design.footerNote?.trim()||'Confirm your email to complete signup.'}</small>
      </div>}
     </aside>
    </div>
   </SaveForm>
  </Modal>

  {mediaOpen?<Modal wide title="Choose banner image" description="Pick an existing asset or upload a new image." onClose={()=>setMediaOpen(false)}>
   <div className="media-toolbar">
    <SearchBox value={mediaSearch} onChange={setMediaSearch} placeholder="Filter images by filename…"/>
    <Button small onClick={mediaList.reload}>Refresh</Button>
   </div>
   <Resource loading={mediaList.loading} error={mediaList.error} retry={mediaList.reload}>
    {(()=>{
     const filtered=(mediaList.data??[]).filter(item=>item.name.toLowerCase().includes(mediaSearch.toLowerCase()));
     return filtered.length
      ?<div className="media-grid">{filtered.map(item=><button type="button" key={item.name} className={`media-card ${design.heroImage===item.url?'selected':''}`} onClick={()=>{patch({heroImage:item.url});setMediaOpen(false);notify(`Selected ${item.name}`);}}><img src={item.url} alt={item.name} loading="lazy"/><span><b>{item.name}</b><small>{item.source==='uploaded'?'Uploaded':'Template asset'}</small></span></button>)}</div>
      :<Empty title="No matching images" description="Upload a new image or clear the search filter."/>;
    })()}
   </Resource>
  </Modal>:null}
 </>;
}

function ShareForm({form,onClose}:{form:SignupForm;onClose:()=>void}){
 const {notify}=useSession();
 const [height,setHeight]=useState(form.design.customFields?.length||form.design.heroImage?'760':'600');
 const embedUrl=`${form.url}?embed=1`;
 const embed=`<iframe src="${escape(embedUrl)}" title="${escape(form.name)}" width="100%" height="${height}" style="border:0;max-width:560px;background:transparent" loading="lazy"></iframe>`;
 const buttonHtml=`<a href="${escape(form.url)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background:${escape(form.design.color||DEFAULT_FORM_COLOR)};color:#ffffff;padding:12px 22px;border-radius:8px;text-decoration:none;font-weight:600;font-family:sans-serif">${escape(form.design.button||'Subscribe')}</a>`;
 async function copy(value:string,label='Copied to clipboard'){
  try{await navigator.clipboard.writeText(value);notify(label);}
  catch{notify('Clipboard access unavailable. Select and copy the text.','error');}
 }
 return <Modal wide title="Share & embed" description={form.status==='draft'?'Publish this draft before sharing its link or embedding it.':'Your published experience is ready to share or embed on cmdanigeria.org.'} onClose={onClose}>
  <Input label="Direct public link" readOnly value={form.url}/>
  <div className="row-actions" style={{marginBottom:20}}>
   <Button icon={Copy} onClick={()=>void copy(form.url,'Public link copied')}>Copy link</Button>
   {form.status==='published'?<a className="btn" href={form.url} target="_blank" rel="noreferrer"><ExternalLink size={15}/>Open live page</a>:null}
  </div>
  <div className="info-banner"><ShieldCheck size={17}/><span>Your site can embed this form on <code>cmdanigeria.org</code> and its subdomains. Ask your developer if it doesn't show.</span></div>
  <div className="form-grid" style={{alignItems:'end'}}>
   <Select label="Embed height" value={height} onChange={e=>setHeight(e.target.value)}>
    <option value="520">Compact (520px)</option>
    <option value="600">Standard (600px)</option>
    <option value="760">Tall — with banner / extra fields (760px)</option>
    <option value="900">Extra tall (900px)</option>
   </Select>
   <div style={{marginBottom:18}}><small className="muted">The embedded version has no page background, so it blends into your site.</small></div>
  </div>
  <Textarea label="Embed code for your website (WordPress or HTML)" readOnly rows={4} className="code-input" value={embed}/>
  <div className="row-actions" style={{marginBottom:20}}><Button icon={Copy} onClick={()=>void copy(embed,'Embed code copied')}>Copy embed code</Button></div>
  <Textarea label="Button that links to the form (no embed)" readOnly rows={3} className="code-input" value={buttonHtml}/>
  <Button icon={Copy} onClick={()=>void copy(buttonHtml,'Button HTML copied')}>Copy button snippet</Button>
 </Modal>;
}
