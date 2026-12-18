import { useDeferredValue,useState } from 'react';
import { useUnsavedChanges } from './useUnsavedChanges';
import { ContactDataTools } from './DataTools';
import { Archive,Check,Download,Filter,Plus,Tag as TagIcon,Upload,Users,X } from 'lucide-react';
import { useAction,useResource,useSession,date,dateOnly,go,number } from './session';
import type { Contact,CustomField,List,PageResult,Segment,Tag } from './types';
import { Badge,Button,Confirm,Empty,Input,Modal,NoResults,PageHeader,Pagination,Resource,SaveForm,SearchBox,Select,Textarea,Toggle } from './ui';

const DEFAULT_TAG_COLOR='#7A255D';
export function ContactsPage({initialSearch='',listFilter='',tagFilter='',segmentFilter=''}:{initialSearch?:string;listFilter?:string;tagFilter?:string;segmentFilter?:string}){
 const {api,refresh,notify}=useSession();const action=useAction();
 const [search,setSearch]=useState(initialSearch),[status,setStatus]=useState('all'),[listId,setListId]=useState(listFilter),[tagId,setTagId]=useState(tagFilter),[sort,setSort]=useState('newest'),[pageSize,setPageSize]=useState(25),[page,setPage]=useState(1);
 const [editor,setEditor]=useState<Contact|'new'|null>(null),[importing,setImporting]=useState(false),[selected,setSelected]=useState<string[]>([]),[allMatching,setAllMatching]=useState(false),[bulk,setBulk]=useState(''),[archive,setArchive]=useState(false);
 const deferred=useDeferredValue(search);const params=new URLSearchParams({search:deferred,status,sort,page:String(page),pageSize:String(pageSize),...(listId?{listId}:{}),...(tagId?{tagId}:{}),...(segmentFilter?{segmentId:segmentFilter}:{})});
 const result=useResource<PageResult<Contact>>(`contacts?${params}`);const lists=useResource<List[]>('lists');const tags=useResource<Tag[]>('tags');const fields=useResource<CustomField[]>('fields');const segments=useResource<Segment[]>(segmentFilter?'segments':null);
 const activeSegment=segmentFilter?segments.data?.find(s=>s.id===segmentFilter):undefined;
 const changeFilter=(fn:()=>void)=>{fn();setPage(1);setSelected([]);setAllMatching(false);};
 const filtering=!!(search||status!=='all'||listId||tagId||segmentFilter);const clearFilters=()=>{changeFilter(()=>{setSearch('');setStatus('all');setListId('');setTagId('');});if(segmentFilter)go('contacts');};const archiveCount=allMatching?(result.data?.total??selected.length):selected.length;
 const bulkPayload=(kind:string,targetId?:string)=>allMatching?{selectAllMatching:true,filter:{search:deferred,status,...(listId?{listId}:{}),...(tagId?{tagId}:{}),...(segmentFilter?{segmentId:segmentFilter}:{})},action:kind,...(targetId?{targetId}:{})}:{ids:selected,action:kind,...(targetId?{targetId}:{})};
 async function bulkApply(){if(!bulk)return;const [kind,targetId]=bulk.split(':');await action.run(async()=>{const res=await api<{count:number}>('contacts/bulk','POST',bulkPayload(kind,targetId));setSelected([]);setAllMatching(false);setBulk('');return res;},allMatching?'Updated all matching contacts':'Contacts updated');}
 return <><PageHeader title="Contacts" description="Build relationships with the right people." actions={<><ContactDataTools/><Button icon={Upload} onClick={()=>setImporting(true)}>Import contacts</Button><Button primary icon={Plus} onClick={()=>setEditor('new')}>Add contact</Button></>}/>
 {segmentFilter?<div className="info-banner" style={{justifyContent:'space-between'}}><span><Filter size={15}/>Showing segment: <b>{activeSegment?.name??'Filtered segment'}</b></span><Button small onClick={()=>go('contacts')}>Clear filter</Button></div>:null}
 <div className="panel"><div className="filter-bar"><SearchBox value={search} onChange={v=>changeFilter(()=>setSearch(v))} placeholder="Search by name or email…"/><select aria-label="Contact status" value={status} onChange={e=>changeFilter(()=>setStatus(e.target.value))}><option value="all">All statuses</option><option value="subscribed">Subscribed</option><option value="unsubscribed">Unsubscribed</option></select><select aria-label="Audience list" value={listId} onChange={e=>changeFilter(()=>setListId(e.target.value))}><option value="">All lists</option>{lists.data?.map(l=><option key={l.id} value={l.id}>{l.name}</option>)}</select><select aria-label="Contact tag" value={tagId} onChange={e=>changeFilter(()=>setTagId(e.target.value))}><option value="">All tags</option>{tags.data?.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select><select aria-label="Sort contacts" value={sort} onChange={e=>changeFilter(()=>setSort(e.target.value))}><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="score_desc">Highest score</option><option value="score_asc">Lowest score</option><option value="name">Name (A–Z)</option></select><select aria-label="Rows per page" value={pageSize} onChange={e=>changeFilter(()=>setPageSize(Number(e.target.value)))}><option value={25}>25 / page</option><option value={50}>50 / page</option><option value={100}>100 / page</option></select></div>
 {selected.length?<div className="selection-bar"><strong>{allMatching?`All ${number(result.data?.total??selected.length)} matching selected`:`${selected.length} selected`}</strong>{result.data&&result.data.total>result.data.items.length&&result.data.items.every(c=>selected.includes(c.id))?<button type="button" className="text-link" onClick={()=>setAllMatching(!allMatching)}>{allMatching?'Select current page only':`Select all ${number(result.data.total)} matching contacts`}</button>:null}<select aria-label="Bulk action" value={bulk} onChange={e=>setBulk(e.target.value)}><option value="">Choose action</option><optgroup label="Add to list">{lists.data?.map(l=><option key={l.id} value={`list:${l.id}`}>{l.name}</option>)}</optgroup><optgroup label="Remove from list">{lists.data?.map(l=><option key={l.id} value={`remove_list:${l.id}`}>{l.name}</option>)}</optgroup><optgroup label="Add tag">{tags.data?.map(t=><option key={t.id} value={`tag:${t.id}`}>{t.name}</option>)}</optgroup><optgroup label="Remove tag">{tags.data?.map(t=><option key={t.id} value={`remove_tag:${t.id}`}>{t.name}</option>)}</optgroup><optgroup label="Subscription"><option value="subscribe">Mark as subscribed</option><option value="unsubscribe">Mark as unsubscribed</option></optgroup></select><Button small mutates disabled={!bulk||action.busy} onClick={()=>void bulkApply()}>Apply</Button><Button small danger icon={Archive} onClick={()=>setArchive(true)}>Archive</Button><button className="iconbtn" aria-label="Clear selection" onClick={()=>{setSelected([]);setAllMatching(false);}}><X size={16}/></button></div>:null}
 <Resource loading={result.loading} error={result.error} retry={result.reload}>{result.data?.items.length?<div className="table-scroll"><table className="product-table"><thead><tr><th className="check-cell"><input type="checkbox" aria-label="Select page" checked={!!result.data.items.length&&result.data.items.every(c=>selected.includes(c.id))} onChange={e=>{setSelected(e.target.checked?result.data!.items.map(c=>c.id):[]);if(!e.target.checked)setAllMatching(false);}}/></th><th>Contact</th><th>Status</th><th>Tags</th><th>Score</th><th>Added</th></tr></thead><tbody>{result.data.items.map(c=><tr key={c.id}><td><input type="checkbox" aria-label={`Select ${c.email}`} checked={selected.includes(c.id)} onChange={e=>{setSelected(e.target.checked?[...selected,c.id]:selected.filter(i=>i!==c.id));if(!e.target.checked)setAllMatching(false);}}/></td><td><button className="contact-cell" onClick={()=>setEditor(c)}><span className="contact-avatar">{(c.first_name||c.email).slice(0,2).toUpperCase()}</span><span><b>{c.first_name||c.email.split('@')[0]}</b><small>{c.email}</small></span></button></td><td><Badge>{c.status}</Badge></td><td><div className="tag-wrap">{c.tags.map(t=><button type="button" className={`contact-tag clickable ${tagId===t.id?'active':''}`} style={{color:t.color,backgroundColor:`${t.color}16`,borderColor:`${t.color}40`}} title={`Filter by ${t.name}`} onClick={()=>changeFilter(()=>setTagId(tagId===t.id?'':t.id))} key={t.id}><TagIcon size={11}/>{t.name}</button>)}</div></td><td><span className="score">{c.score}</span></td><td className="muted">{dateOnly(c.created_at)}</td></tr>)}</tbody></table></div>:filtering?<NoResults what="contacts" onClear={clearFilters}/>:<Empty title="No contacts yet" description="Add an opted-in contact or import your existing audience." action={<Button primary onClick={()=>setEditor('new')} icon={Plus}>Add contact</Button>}/>}</Resource>
 <Pagination page={page} pageSize={pageSize} total={result.data?.total??0} onChange={p=>{setPage(p);setSelected([]);setAllMatching(false);}}/></div>
 <p className="footnote"><Users size={14}/>Only subscribed contacts outside the suppression list are eligible for marketing campaigns.</p>
 {editor?<ContactEditor contact={editor==='new'?undefined:editor} lists={lists.data??[]} tags={tags.data??[]} fields={fields.data??[]} onClose={()=>setEditor(null)} onSave={async body=>{await api(editor==='new'?'contacts':`contacts/${editor.id}`,editor==='new'?'POST':'PATCH',body);setEditor(null);refresh();notify(editor==='new'?'Contact added':'Contact saved');}}/>:null}
 {importing?<ImportContacts lists={lists.data??[]} onClose={()=>setImporting(false)}/>:null}
 {archive?<Confirm title={allMatching?`Archive all ${number(archiveCount)} matching contacts?`:`Archive ${number(archiveCount)} selected ${archiveCount===1?'contact':'contacts'}?`} description="They’ll leave the active audience. Delivery history and suppression records are retained. You can restore them from Archived." danger confirmLabel={`Archive ${number(archiveCount)} ${archiveCount===1?'contact':'contacts'}`} busy={action.busy} onClose={()=>setArchive(false)} onConfirm={()=>void action.run(async()=>{await api('contacts/bulk','POST',bulkPayload('archive'));setSelected([]);setAllMatching(false);setArchive(false);},'Contacts archived')}/>:null}
 </>;
}
function ContactEditor({contact,lists,tags,fields,onSave,onClose}:{contact?:Contact;lists:List[];tags:Tag[];fields:CustomField[];onSave:(body:unknown)=>Promise<void>;onClose:()=>void}){
 const {api,refresh,notify}=useSession();const action=useAction();const [firstName,setName]=useState(contact?.first_name??''),[email,setEmail]=useState(contact?.email??''),[consentSource,setSource]=useState(contact?.consent_source??''),[score,setScore]=useState(contact?.score??0),[values,setValues]=useState(contact?.fields??{}),[listIds,setLists]=useState(contact?.list_ids??[]),[tagIds,setTags]=useState(contact?.tags.map(t=>t.id)??[]),[unsub,setUnsub]=useState(false);
 const [tagSearch,setTagSearch]=useState(''),[newTagName,setNewTagName]=useState(''),[newTagColor,setNewTagColor]=useState(DEFAULT_TAG_COLOR),[tagBusy,setTagBusy]=useState(false),[localTags,setLocalTags]=useState<Tag[]>([]);
 const allTags=[...tags,...localTags.filter(lt=>!tags.some(t=>t.id===lt.id))];
 const filteredTags=allTags.filter(t=>t.name.toLowerCase().includes(tagSearch.toLowerCase()));
 const toggle=(items:string[],id:string)=>items.includes(id)?items.filter(i=>i!==id):[...items,id];
 const snapshot=JSON.stringify({firstName,email,consentSource,score,values,listIds,tagIds});const [baseline,setBaseline]=useState(snapshot);const dirty=snapshot!==baseline;const allowLeave=useUnsavedChanges(dirty);const cancel=()=>{if(!dirty||window.confirm('Discard unsaved changes?'))onClose();};
 const activity=useResource<{type:string;created_at:string;email:string}[]>(contact?`activity?contactId=${contact.id}`:null);
 async function createInlineTag(){const trimmed=newTagName.trim();if(!trimmed)return;setTagBusy(true);try{const created=await api<Tag>('tags','POST',{name:trimmed,color:newTagColor});setLocalTags(prev=>[...prev,{...created,contacts:0}]);setTags(prev=>prev.includes(created.id)?prev:[...prev,created.id]);setNewTagName('');refresh();notify(`Tag created: ${created.name}`);}catch(e){notify(e instanceof Error?e.message:'Could not create tag','error');}finally{setTagBusy(false);}}
 return <Modal drawer dirty={dirty} title={contact?'Contact details':'Add a contact'} description={contact?`Added ${date(contact.created_at)}`:'Record consent before adding someone to your audience.'} onClose={onClose}><SaveForm onCancel={cancel} label={contact?'Save changes':'Add contact'} onSubmit={async()=>{await onSave({email,firstName,consentSource,fields:values,score,listIds,tagIds});allowLeave();setBaseline(snapshot);}}>{contact?.fields.cmda_member_id?<div className="info-banner">This profile is synchronized from CMDA. Edit member details there; local tags and scoring remain available here.</div>:null}<div className="form-grid"><Input label="First name" readOnly={!!contact?.fields.cmda_member_id} value={firstName} onChange={e=>setName(e.target.value)}/><Input label="Email address" type="email" required readOnly={!!contact} value={email} onChange={e=>setEmail(e.target.value)}/></div><Input label="Consent source" required readOnly={!!contact?.fields.cmda_member_id} value={consentSource} onChange={e=>setSource(e.target.value)} placeholder="e.g. Newsletter signup, October 2026"/><Input label="Lead score" type="number" min={-100000} max={100000} value={score} onChange={e=>setScore(Number(e.target.value))}/>{contact?<div className="detail-pair"><span>Subscription status</span><Badge>{contact.status}</Badge></div>:null}{contact?<h3 className="form-section-title">Recent activity</h3>:null}{contact?(activity.loading?<p className="muted">Loading activity…</p>:activity.error?<p className="muted">Activity could not be loaded.</p>:activity.data?.length?activity.data.map((a,i)=><div className="detail-pair" key={i}><span>{({delivery:'Email delivered',open:'Opened an email',click:'Clicked a link',bounce:'Email bounced',complaint:'Spam complaint',unsubscribe:'Unsubscribed'} as Record<string,string>)[a.type]??a.type.replaceAll('_',' ')}</span><small className="muted">{date(a.created_at)}</small></div>):<p className="muted">No email activity for this contact yet.</p>):null}<fieldset className="choice-set"><legend>Lists</legend>{lists.length?lists.map(l=><label key={l.id}><input type="checkbox" checked={listIds.includes(l.id)} disabled={!!contact?.fields.cmda_member_id&&l.integration==='cmda'} onChange={()=>setLists(toggle(listIds,l.id))}/>{l.name}</label>):<p className="muted">Create a list to organize this contact.</p>}</fieldset><fieldset className="choice-set tags-drawer-box"><legend>Tags ({tagIds.length} selected)</legend>{allTags.length>5?<input className="inp tag-filter-input" type="search" value={tagSearch} onChange={e=>setTagSearch(e.target.value)} placeholder="Search tags…"/>:null}<div className="tag-chip-picker">{filteredTags.map(t=>{const on=tagIds.includes(t.id);return <button type="button" key={t.id} className={`tag-chip ${on?'selected':''}`} style={on?{backgroundColor:t.color,borderColor:t.color,color:'#fff'}:{color:t.color,backgroundColor:`${t.color}12`,borderColor:`${t.color}40`}} onClick={()=>setTags(toggle(tagIds,t.id))}>{on?<Check size={12}/>:<TagIcon size={12}/>}{t.name}</button>;})}{!filteredTags.length?<p className="muted" style={{margin:0}}>{tagSearch?'No tags match search.':'No tags yet. Create one below.'}</p>:null}</div><div className="inline-tag-create"><input className="inp" type="text" value={newTagName} onChange={e=>setNewTagName(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();void createInlineTag();}}} aria-label="New tag name" placeholder="New tag name…"/><input className="swatch-custom" type="color" aria-label="New tag color" value={newTagColor} onChange={e=>setNewTagColor(e.target.value)}/><Button small mutates icon={Plus} type="button" disabled={tagBusy||!newTagName.trim()} title="Saves the tag to your workspace right away and selects it for this contact" onClick={()=>void createInlineTag()}>{tagBusy?'Creating…':'Create tag now'}</Button></div></fieldset>{fields.length?<h3 className="form-section-title">Custom fields</h3>:null}{fields.map(f=>f.type==='boolean'?<label className="checkbox-line" key={f.id}><input type="checkbox" disabled={!!contact?.fields.cmda_member_id&&f.key.startsWith('cmda_')} checked={values[f.key]===true} onChange={e=>setValues({...values,[f.key]:e.target.checked})}/>{f.label}</label>:<Input key={f.id} label={f.label} readOnly={!!contact?.fields.cmda_member_id&&f.key.startsWith('cmda_')} type={f.type==='number'?'number':f.type==='date'?'date':'text'} value={String(values[f.key]??'')} onChange={e=>setValues({...values,[f.key]:f.type==='number'?(e.target.value===''?null:Number(e.target.value)):e.target.value})}/>)}</SaveForm>{contact?.status==='subscribed'?<div className="danger-zone"><p>Honor an opt-out immediately.</p><Button small danger onClick={()=>setUnsub(true)}>Unsubscribe contact</Button></div>:null}{unsub&&contact?<Confirm title="Unsubscribe this contact?" description="Future marketing sends will exclude this address. Resubscribing requires a confirmed signup." danger confirmLabel="Unsubscribe contact" busy={action.busy} onClose={()=>setUnsub(false)} onConfirm={()=>void action.run(async()=>{await api(`contacts/${contact.id}/unsubscribe`,'POST',{});setUnsub(false);allowLeave();onClose();},'Contact unsubscribed')}/>:null}</Modal>;
}
type ImportResult={total:number;valid:number;imported:number;errors:{row:number;message:string}[];preview?:{email:string;firstName:string;status?:string;tags?:string[]}[]};
function ImportContacts({lists,onClose}:{lists:List[];onClose:()=>void}){
 const {api,refresh,notify}=useSession();
 const [csv,setCsv]=useState(''),[source,setSource]=useState(''),[listId,setList]=useState(''),[result,setResult]=useState<ImportResult|null>(null),[done,setDone]=useState(false),[columns,setColumns]=useState<string[]>([]),[mapping,setMapping]=useState<Record<string,string>>({}),[restoreArchived,setRestore]=useState(false),[triggerWorkflows,setTriggers]=useState(false),[autoSubscribe,setAutoSubscribe]=useState(true);
 const [delimiter,setDelimiter]=useState<string>(''),[sampleRows,setSampleRows]=useState<Record<string,string>[]>([]);

 async function submit(dryRun:boolean){
  const r=await api<ImportResult>('contacts/import','POST',{csv,consentSource:source,...(listId?{listId}:{}),dryRun,mapping,restoreArchived,triggerWorkflows,autoSubscribe});
  setResult(r);
  if(!dryRun){setDone(true);refresh();}
 }

 const mappingFields:Record<string,string>={
  email:'Email address (required)',
  firstName:'First name',
  lastName:'Last name / Surname',
  fullName:'Full name (title and name are split for you)',
  phone:'Phone / WhatsApp / Mobile',
  status:'Subscription status / opt-out',
  tags:'Tags / Chapter / Cadre (comma/semicolon separated)',
  score:'Lead score'
 };

 return <Modal title="Import contacts" description="Upload a CSV file. We’ll match your columns to contact details for you to check." wide onClose={onClose}>
  <div className="import-guide">
   <Upload size={24}/>
   <div>
    <b>Up to 5,000 rows · 1.5 MB per import</b>
    <p>Works with comma, semicolon, or tab separated files. We match email, name, phone, and chapter columns for you to check.</p>
    <button className="text-link" onClick={()=>{
     const blob=new Blob(['Email,Full Name,Phone,Chapter\nada@cmdanigeria.org,Dr. Adaeze Okafor,+2348012345678,Lagos\n'],{type:'text/csv'});
     const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='contacts-template.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
    }}><Download size={14}/>Download example CSV</button>
   </div>
  </div>
  <SaveForm label={done?'Done':result?'Import valid contacts':'Preview import'} onCancel={done?undefined:onClose} onSubmit={async()=>{if(done){onClose();return;}await submit(!result);}}>
   <Input label="CSV file" hint="Saving from Excel? Use File → Save As → CSV." type="file" accept=".csv,text/csv,text/tab-separated-values" disabled={done} required={!csv} onChange={async e=>{
    const f=e.target.files?.[0];
    if(f){
     setCsv('');setResult(null);setColumns([]);setMapping({});setSampleRows([]);
     if(f.size>1500000){notify('Choose a file smaller than 1.5 MB','error');return;}
     try{
      const content=await f.text();
      setCsv(content);
      const inspection=await api<{columns:string[];suggested:Record<string,string>;delimiter?:string;sample?:Record<string,string>[]}>('contacts/import/inspect','POST',{csv:content});
      setColumns(inspection.columns);
      setMapping(inspection.suggested);
      if(inspection.delimiter)setDelimiter(inspection.delimiter);
      if(inspection.sample)setSampleRows(inspection.sample);
      setResult(null);
     }catch(err){notify(err instanceof Error?err.message:'The file could not be read','error');}
    }
   }}/>
   {delimiter?<small className="muted" style={{display:'block',marginTop:-8,marginBottom:12}}>Detected format: <b>{delimiter}</b> · {columns.length} columns identified</small>:null}
   <div className="form-grid">
    <Input label="Consent source" value={source} required disabled={done} placeholder="e.g. 2026 Annual Conference, Member Portal" onChange={e=>{setSource(e.target.value);setResult(null);}}/>
    <Select label="Add to list" value={listId} disabled={done} onChange={e=>{setList(e.target.value);setResult(null);}}>
     <option value="">No list (general contacts)</option>
     {lists.map(l=><option key={l.id} value={l.id}>{l.name}</option>)}
    </Select>
   </div>
   {columns.length?<div className="import-mapping">
    <h3>Match your columns</h3>
    <p>We matched your file’s columns below. Change any that look wrong. Columns you don’t match are kept as custom fields.</p>
    <div className="form-grid">
     {Object.entries(mappingFields).map(([field,label])=><Select key={field} label={label} required={field==='email'} disabled={done} value={mapping[field]??''} onChange={e=>{setMapping({...mapping,[field]:e.target.value});setResult(null);}}>
      <option value="">{field==='email'?'Choose an email column':'Do not map'}</option>
      {columns.map(column=><option key={column} value={column}>{column}</option>)}
     </Select>)}
    </div>
    {sampleRows.length?<div style={{marginTop:16}}>
     <h4 style={{margin:'0 0 8px',fontSize:13}}>Raw file preview (first {sampleRows.length} rows)</h4>
     <div className="table-scroll" style={{maxHeight:140}}>
      <table className="product-table" style={{fontSize:12}}>
       <thead><tr>{columns.map(c=><th key={c}>{c}</th>)}</tr></thead>
       <tbody>{sampleRows.map((r,i)=><tr key={i}>{columns.map(c=><td key={c}>{r[c]||'—'}</td>)}</tr>)}</tbody>
      </table>
     </div>
    </div>:null}
    <div style={{marginTop:12}}>
     <Toggle label="Automatically subscribe imported emails" checked={autoSubscribe} onChange={v=>{setAutoSubscribe(v);setResult(null);}} hint="All new emails and non-suppressed active records default to subscribed."/>
     <Toggle label="Restore archived contacts found in this import" checked={restoreArchived} onChange={v=>{setRestore(v);setResult(null);}} hint="Subscription and suppression records are still preserved."/>
     <Toggle label="Trigger matching automations" checked={triggerWorkflows} onChange={v=>{setTriggers(v);setResult(null);}} hint="Off by default for bulk migrations. Turning this on can enroll newly imported contacts into live workflows."/>
    </div>
   </div>:null}
   {result?<div className="import-results">
    <h3>{done?'Import complete':'Preview ready'}</h3>
    <div className="mini-stats">
     <span><b>{result.total}</b>Rows</span>
     <span><b>{result.valid}</b>Valid</span>
     <span><b>{result.errors.length}</b>Skipped</span>
     {done?<span><b>{result.imported}</b>Imported / updated</span>:null}
    </div>
    {result.preview?.map((r,i)=><div className="list-row" key={i}><span>{r.email}{r.tags?.length?<span style={{display:'inline-flex',gap:4,marginLeft:8,flexWrap:'wrap'}}>{r.tags.map(t=><span className="contact-tag" key={t}>{t}</span>)}</span>:null}</span><span style={{display:'flex',gap:8,alignItems:'center'}}>{r.firstName||'(no first name)'}{r.status?<Badge>{r.status}</Badge>:null}</span></div>)}
    {result.errors.length?<details><summary>View row errors ({result.errors.length})</summary>{result.errors.map(e=><p className="inline-error" key={e.row}>Row {e.row}: {e.message}</p>)}</details>:null}
   </div>:null}
  </SaveForm>
 </Modal>;
}
