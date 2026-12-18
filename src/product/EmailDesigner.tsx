import { useEffect,useRef,useState } from 'react';
import type { ClipboardEvent as ReactClipboardEvent,KeyboardEvent as ReactKeyboardEvent } from 'react';
import { AlertTriangle,AlignLeft,Bold,Italic,Link2,List,ArrowDown,ArrowUp,Code,Columns,Copy,Eye,Heading,Image,Minus,Monitor,MousePointer2,PanelBottom,Plus,Redo2,RotateCcw,Smartphone,Trash2,Type,Undo2 } from 'lucide-react';
import type { Block,CustomField,Design } from './types';
import { block,blockHtml,renderEmail,starterDesign,tidyHtml } from './email-design';
import { useResource,useSession } from './session';
import { htmlToMarkup,normalisePlain } from './rich-paste';
import { Button,Empty,FileButton,Input,Modal,Resource,SearchBox,SegmentedControl,Select,Textarea } from './ui';

const library:{type:Block['type'];label:string;icon:typeof Type}[]=[
 {type:'heading',label:'Heading',icon:Heading},
 {type:'text',label:'Text',icon:AlignLeft},
 {type:'image',label:'Image',icon:Image},
 {type:'button',label:'Button',icon:MousePointer2},
 {type:'divider',label:'Divider',icon:Minus},
 {type:'columns',label:'Two columns',icon:Columns},
 {type:'footer',label:'Footer',icon:PanelBottom},
 {type:'html',label:'Custom HTML',icon:Code}
];
const blockName=(type:Block['type'])=>library.find(b=>b.type===type)?.label??type;
/** Which inspector controls each block type actually uses when rendered (see blockHtml). */
const SUPPORTS:Record<Block['type'],{text:boolean;color:boolean;align:boolean;size:boolean;radius:boolean}>={
 heading:{text:true,color:true,align:true,size:true,radius:false},
 text:{text:true,color:true,align:true,size:true,radius:false},
 image:{text:true,color:false,align:true,size:false,radius:true},
 button:{text:true,color:true,align:true,size:true,radius:true},
 divider:{text:false,color:false,align:false,size:false,radius:false},
 columns:{text:true,color:true,align:true,size:true,radius:false},
 footer:{text:true,color:true,align:true,size:true,radius:false},
 html:{text:true,color:true,align:true,size:false,radius:false},
};
const BUILT_IN_TAGS:{key:string;label:string}[]=[{key:'first_name',label:'First name'},{key:'email',label:'Email'},{key:'company',label:'Organisation name'},{key:'postal_address',label:'Postal address'},{key:'unsubscribe_url',label:'Unsubscribe link'}];

/** A block preview that grows to fit its content, so long text with several paragraphs is never cut off. */
function AutoFrame({title,srcDoc,estimate}:{title:string;srcDoc:string;estimate:number}){
 const ref=useRef<HTMLIFrameElement>(null);const [height,setHeight]=useState(Math.round(estimate));
 useEffect(()=>{const frame=ref.current;if(!frame)return;const measure=()=>{const body=frame.contentDocument?.body;if(body&&body.childElementCount)setHeight(Math.max(24,Math.ceil(body.getBoundingClientRect().height)));};frame.addEventListener('load',measure);const observer=new ResizeObserver(measure);observer.observe(frame);measure();return()=>{frame.removeEventListener('load',measure);observer.disconnect();};},[srcDoc]);
 // allow-same-origin (without allow-scripts) only lets this page measure the preview; nothing in it can run.
 return <iframe ref={ref} title={title} sandbox="allow-same-origin" tabIndex={-1} srcDoc={srcDoc} style={{height}}/>;
}

type Edit={value:string;start:number;end:number};
/** Wraps the selection in a mark such as ** or *, or removes it if it is already there. */
function toggleMark(value:string,start:number,end:number,mark:string,placeholder:string):Edit{
 const n=mark.length,sel=value.slice(start,end);
 if(sel.length>=2*n&&sel.startsWith(mark)&&sel.endsWith(mark)&&!(mark==='*'&&sel.startsWith('**')&&sel.endsWith('**')))return {value:value.slice(0,start)+sel.slice(n,-n)+value.slice(end),start,end:end-2*n};
 const before=value.slice(start-n,start),after=value.slice(end,end+n);
 const doubled=mark==='*'&&(value[start-n-1]==='*'||value[end+n]==='*')&&!(value.slice(start-3,start)==='***');
 if(before===mark&&after===mark&&!doubled)return {value:value.slice(0,start-n)+sel+value.slice(end+n),start:start-n,end:end-n};
 if(!sel){const text=placeholder;return {value:value.slice(0,start)+mark+text+mark+value.slice(end),start:start+n,end:start+n+text.length};}
 const lead=sel.length-sel.trimStart().length,trail=sel.length-sel.trimEnd().length,core=sel.trim();
 const wrapped=core.split('\n').map(line=>line.trim()?mark+line+mark:line).join('\n');
 const next=value.slice(0,start)+sel.slice(0,lead)+wrapped+sel.slice(sel.length-trail)+value.slice(end);
 return {value:next,start:start+lead,end:start+lead+wrapped.length};
}
function makeLink(value:string,start:number,end:number):Edit{
 const sel=value.slice(start,end).trim()||'link text',insert=`[${sel.replace(/[[\]]/g,'')}](https://)`,urlStart=start+insert.length-9;
 return {value:value.slice(0,start)+insert+value.slice(end),start:urlStart,end:urlStart+8};
}
function toggleList(value:string,start:number,end:number):Edit{
 const lineStart=value.lastIndexOf('\n',start-1)+1,lineEndIdx=value.indexOf('\n',Math.max(end-1,start)),lineEnd=lineEndIdx<0?value.length:lineEndIdx;
 const lines=value.slice(lineStart,lineEnd).split('\n'),all=lines.filter(l=>l.trim()).every(l=>/^[ \t]*[-*•][ \t]+/.test(l));
 const next=lines.map(l=>!l.trim()?l:all?l.replace(/^[ \t]*[-*•][ \t]+/,''):'- '+l).join('\n');
 return {value:value.slice(0,lineStart)+next+value.slice(lineEnd),start:lineStart,end:lineStart+next.length};
}
const isTyping=(el:EventTarget|null)=>el instanceof HTMLElement&&(el.isContentEditable||['INPUT','TEXTAREA','SELECT'].includes(el.tagName));

const brandAssets=[
 {label:'CMDA Full Logo (PNG)',url:'https://newsletter.cmdanigeria.org/media/images/cmda_nigeria_full_logo.png'},
 {label:'CMDA Hi-Res Banner (JPG)',url:'https://newsletter.cmdanigeria.org/media/images/cmda_logo_for_mautic_.jpg'},
 {label:'CMDA Emblem Mark (PNG)',url:'https://newsletter.cmdanigeria.org/media/images/cmda_nigeria_mark.png'},
];

function simulateMergeTags(source: string): string {
 const samples: Record<string, string> = {
  first_name: 'Dr. Adaeze',
  email: 'adaeze.okafor@cmdanigeria.org',
  company: 'CMDA Nigeria',
  postal_address: 'National Secretariat, Plot 452 Garki, Abuja, Nigeria',
  unsubscribe_url: '#preview-unsubscribe',
  chapter: 'Lagos Chapter',
  cadre: 'Doctor',
 };
 let out = source;
 for (const [k, v] of Object.entries(samples)) {
  out = out.replace(new RegExp(`{{\\s*${k}\\s*}}`, 'gi'), v);
 }
 return out;
}

type Snapshot={design:Design;html:string};
type MediaItem={name:string;url:string;source:'uploaded'|'template';created_at?:string};
export default function EmailDesigner({design,html,onChange}:{design:Design;html:string;onChange:(design:Design,html:string)=>void}){
 const [selected,setSelected]=useState<string|null>(null);
 const [viewport,setViewport]=useState<'desktop'|'mobile'>('desktop');
 const [mode,setMode]=useState<'visual'|'html'|'preview'>(design.blocks?.length?'visual':'html');
 const [dragged,setDragged]=useState<{type?:Block['type'];id?:string}|null>(null);
 const [uploading,setUploading]=useState(false);
 const [mediaOpen,setMediaOpen]=useState(false);
 const [mediaSearch,setMediaSearch]=useState('');
 const [imgHeights,setImgHeights]=useState<Record<string,number>>({});
 const [undoCount,setUndoCount]=useState(0);
 const [redoCount,setRedoCount]=useState(0);
 const [savedVisual,setSavedVisual]=useState<Design|null>(()=>(design.blocks?.length?design:null));
 const pastRef=useRef<Snapshot[]>([]);
 const futureRef=useRef<Snapshot[]>([]);
 const lastPushRef=useRef<{ts:number;key:string}>({ts:0,key:''});
 const contentRef=useRef<HTMLTextAreaElement|null>(null);
 const cursorRef=useRef<{start:number;end:number}|null>(null);
 const {api,notify}=useSession();
 const mediaList=useResource<MediaItem[]>(mediaOpen?'media':null);
 const customFields=useResource<CustomField[]>('fields');
 const [tagFilter,setTagFilter]=useState('');
 const mergeTags=[...BUILT_IN_TAGS,...(customFields.data??[]).filter(f=>!BUILT_IN_TAGS.some(t=>t.key===f.key)).map(f=>({key:f.key,label:f.label}))];
 const shownTags=mergeTags.filter(t=>`${t.key} ${t.label}`.toLowerCase().includes(tagFilter.toLowerCase()));
 const history=useRef({undo:()=>{},redo:()=>{}});const rootRef=useRef<HTMLDivElement|null>(null);

 const blocks=design.blocks??[];
 const current=blocks.find(b=>b.id===selected);
 const compiledHtml=blocks.length?renderEmail(design):html;

 useEffect(()=>{if(design.blocks?.length)setSavedVisual(design);},[design]);
 useEffect(()=>{
  const urls=Array.from(new Set(blocks.filter(b=>b.type==='image'&&b.url.trim()).map(b=>b.url.trim())));
  let cancelled=false;
  for(const url of urls){
   if(imgHeights[url]!==undefined)continue;
   const probe=new window.Image();
   probe.onload=()=>{
    if(cancelled||!probe.naturalWidth||!probe.naturalHeight)return;
    const desktopHeight=Math.max(120,Math.min(640,Math.round((probe.naturalHeight/probe.naturalWidth)*540)));
    setImgHeights(prev=>(prev[url]===desktopHeight?prev:{...prev,[url]:desktopHeight}));
   };
   probe.src=url;
  }
  return()=>{cancelled=true;};
 },[blocks,imgHeights]);

 function commitChange(nextDesign:Design,nextHtml:string,coalesceKey?:string){
  const now=Date.now();
  const shouldCoalesce=!!coalesceKey&&lastPushRef.current.key===coalesceKey&&now-lastPushRef.current.ts<700&&pastRef.current.length>0;
  if(!shouldCoalesce){
   pastRef.current=[...pastRef.current.slice(-29),{design,html}];
   lastPushRef.current={ts:now,key:coalesceKey??''};
  }else{
   lastPushRef.current.ts=now;
  }
  futureRef.current=[];
  setUndoCount(pastRef.current.length);
  setRedoCount(0);
  onChange(nextDesign,nextHtml);
 }

 function undo(){
  const prev=pastRef.current.pop();
  if(!prev)return;
  futureRef.current.push({design,html});
  setUndoCount(pastRef.current.length);
  setRedoCount(futureRef.current.length);
  onChange(prev.design,prev.html);
 }

 function redo(){
  const next=futureRef.current.pop();
  if(!next)return;
  pastRef.current.push({design,html});
  setUndoCount(pastRef.current.length);
  setRedoCount(futureRef.current.length);
  onChange(next.design,next.html);
 }

 history.current={undo,redo};
 useEffect(()=>{const handler=(e:KeyboardEvent)=>{if(!(e.ctrlKey||e.metaKey)||e.altKey||isTyping(e.target))return;const dialogs=document.querySelectorAll('dialog[open]'),top=dialogs[dialogs.length-1];if(top&&!top.contains(rootRef.current))return;const key=e.key.toLowerCase();if(key==='z'&&!e.shiftKey){e.preventDefault();history.current.undo();}else if((key==='z'&&e.shiftKey)||key==='y'){e.preventDefault();history.current.redo();}};document.addEventListener('keydown',handler);return()=>document.removeEventListener('keydown',handler);},[]);

 function update(next:Block[],coalesceKey?:string){const d={...design,blocks:next};commitChange(d,renderEmail(d),coalesceKey);}
 function patch(patch:Partial<Block>,coalesceKey?:string){update(blocks.map(b=>b.id===selected?{...b,...patch}:b),coalesceKey);}
 function add(type:Block['type'],index=blocks.length){const b=block(type);const next=[...blocks];next.splice(index,0,b);update(next);setSelected(b.id);}
 function move(id:string,offset:number){const index=blocks.findIndex(b=>b.id===id);const target=index+offset;if(target<0||target>=blocks.length)return;const next=[...blocks];[next[index],next[target]]=[next[target],next[index]];update(next);}
 function drop(index:number){if(dragged?.type)add(dragged.type,index);else if(dragged?.id){const from=blocks.findIndex(b=>b.id===dragged.id);if(from<0)return;const next=blocks.filter(b=>b.id!==dragged.id);next.splice(index>from?index-1:index,0,blocks[from]);update(next);}setDragged(null);}

 function insertMergeTag(tag:string){
  const token=`{{${tag}}}`;
  if(!current||current.type==='divider'||current.type==='image'){
   navigator.clipboard?.writeText(token).then(()=>notify(`Copied ${token} — select a text block to insert`),()=>notify(`Use ${token} inside any text block`));
   return;
  }
  const el=contentRef.current;
  const start=el&&document.activeElement===el?el.selectionStart:(cursorRef.current?.start??current.text.length);
  const end=el&&document.activeElement===el?el.selectionEnd:(cursorRef.current?.end??start);
  const nextText=current.text.slice(0,start)+token+current.text.slice(end);
  const nextPos=start+token.length;
  cursorRef.current={start:nextPos,end:nextPos};
  patch({text:nextText});
  requestAnimationFrame(()=>{if(contentRef.current){contentRef.current.focus();contentRef.current.setSelectionRange(nextPos,nextPos);}});
 }

 function editField(el:HTMLTextAreaElement|null,field:'text'|'secondary',change:(value:string,start:number,end:number)=>Edit){
  if(!current)return;
  const value=current[field],focused=!!el&&document.activeElement===el;
  const start=focused?el!.selectionStart:field==='text'?(cursorRef.current?.start??value.length):value.length;
  const end=focused?el!.selectionEnd:field==='text'?(cursorRef.current?.end??start):start;
  const r=change(value,start,end);
  if(field==='text')cursorRef.current={start:r.start,end:r.end};
  patch(field==='text'?{text:r.value}:{secondary:r.value});
  requestAnimationFrame(()=>{if(el){el.focus();el.setSelectionRange(r.start,r.end);}});
 }
 const formatKeys=(field:'text'|'secondary')=>(e:ReactKeyboardEvent<HTMLTextAreaElement>)=>{
  if(!(e.ctrlKey||e.metaKey)||e.altKey||e.shiftKey)return;
  const k=e.key.toLowerCase(),el=e.currentTarget;
  if(k==='b'){e.preventDefault();editField(el,field,(v,s,n)=>toggleMark(v,s,n,'**','bold text'));}
  else if(k==='i'){e.preventDefault();editField(el,field,(v,s,n)=>toggleMark(v,s,n,'*','italic text'));}
  else if(k==='k'){e.preventDefault();editField(el,field,makeLink);}
 };
 const formatPaste=(field:'text'|'secondary')=>(e:ReactClipboardEvent<HTMLTextAreaElement>)=>{
  const html=e.clipboardData.getData('text/html'),markup=html?htmlToMarkup(html):normalisePlain(e.clipboardData.getData('text/plain'));
  if(!markup)return;
  e.preventDefault();
  editField(e.currentTarget,field,(v,s,n)=>({value:v.slice(0,s)+markup+v.slice(n),start:s+markup.length,end:s+markup.length}));
 };

 function restoreVisualBlocks(){
  if(!savedVisual?.blocks?.length)return;
  commitChange(savedVisual,renderEmail(savedVisual));
  setMode('visual');
  notify('Visual block layout restored');
 }

 return <div className="email-designer" ref={rootRef}>
  <div className="designer-toolbar">
   <SegmentedControl label="Editor mode" value={mode} onChange={setMode} options={[{id:'visual',label:'Visual builder'},{id:'html',label:'HTML code',icon:Code},{id:'preview',label:'Live preview',icon:Eye}]}/>
   <div className="designer-actions">
    <button type="button" className="iconbtn" aria-label="Undo edit" title="Undo (Ctrl+Z)" disabled={!undoCount} onClick={undo}><Undo2 size={15}/></button>
    <button type="button" className="iconbtn" aria-label="Redo edit" title="Redo (Ctrl+Shift+Z)" disabled={!redoCount} onClick={redo}><Redo2 size={15}/></button>
   </div>
   {mode!=='visual'||blocks.length?<SegmentedControl label="Preview width" value={viewport} onChange={setViewport} options={[{id:'desktop',label:'Desktop (600px)',icon:Monitor},{id:'mobile',label:'Mobile (375px)',icon:Smartphone}]}/>:<span/>}
  </div>

  {mode==='preview'?(
   <div className="designer-preview-pane">
    <div className="preview-top-bar">
     <span className="preview-badge"><Eye size={13} style={{marginRight:5,verticalAlign:'middle'}}/>Recipient inbox view</span>
     <span className="preview-info">Simulated recipient: <b>Dr. Adaeze Okafor &lt;adaeze.okafor@cmdanigeria.org&gt;</b></span>
    </div>
    <div className={`preview-stage ${viewport}`}>
     <div className={`preview-device-frame ${viewport}`}>
      <iframe title="Rendered recipient email preview" sandbox="" srcDoc={simulateMergeTags(compiledHtml)}/>
     </div>
    </div>
   </div>
  ):mode==='html'?(
   <div className="html-mode-shell">
    {blocks.length?<div className="html-warning-bar"><AlertTriangle size={15}/><span>Editing raw HTML switches away from drag-and-drop blocks. You can undo or restore your visual blocks anytime.</span></div>:savedVisual?.blocks?.length?<div className="html-warning-bar"><span>Custom HTML mode active.</span><Button small icon={RotateCcw} onClick={restoreVisualBlocks}>Restore visual blocks</Button></div>:null}
    <div className="html-workspace">
     <div className="html-code-pane"><div className="html-code-toolbar"><span>Email HTML</span>{!blocks.length?<Button small icon={Code} onClick={()=>commitChange({},tidyHtml(html),'raw-html')} title="Put each block tag on its own line. You can undo this.">Tidy HTML</Button>:null}</div><textarea aria-label="Email HTML" className="inp code-input" spellCheck={false} wrap="off" value={html} onChange={e=>commitChange({},e.target.value,'raw-html')}/></div>
     <iframe title="HTML email preview" sandbox="" srcDoc={simulateMergeTags(html)} style={viewport==='mobile'?{maxWidth:375,justifySelf:'center'}:undefined}/>
    </div>
   </div>
  ):!blocks.length?(
   <div className="empty-view">
    <Code size={28}/>
    <h3>This email uses custom HTML</h3>
    <p>Keep editing the HTML, {savedVisual?.blocks?.length?'restore your previous block layout, ':' '}or start a fresh block layout.</p>
    <div className="row-actions">
     {savedVisual?.blocks?.length?<Button primary icon={RotateCcw} onClick={restoreVisualBlocks}>Restore previous blocks</Button>:null}
     <Button onClick={()=>{const d=starterDesign();commitChange(d,renderEmail(d));}}>Start a fresh block layout</Button>
    </div>
   </div>
  ):(
   <div className="designer-workspace">
    <aside className="block-library">
     <h3>Content blocks</h3>
     <p>Drag a block onto your email.</p>
     <div className="block-library-grid">
      {library.map(b=><button key={b.type} draggable type="button" onDragStart={()=>setDragged({type:b.type})} onDragEnd={()=>setDragged(null)} onClick={()=>add(b.type)}>
       <b.icon size={21}/>{b.label}<Plus size={12}/>
      </button>)}
     </div>
     <h3>Merge tags</h3>
     {mergeTags.length>8?<input className="inp tag-filter-input" type="search" aria-label="Filter merge tags" value={tagFilter} onChange={e=>setTagFilter(e.target.value)} placeholder="Filter merge tags…"/>:null}
     {shownTags.map(t=><button className="merge-tag" type="button" key={t.key} title={`${t.label}: ${current&&current.type!=='divider'&&current.type!=='image'?'insert at cursor':'click to copy'}`} onClick={()=>insertMergeTag(t.key)}>{`{{${t.key}}}`}</button>)}
     {!shownTags.length?<small className="muted">No merge tags match.</small>:null}
    </aside>

    <div className="email-canvas" style={{background:design.background??'#f4f4f6'}}>
     <div className={`email-document ${viewport}`}>
      <div className={`drop-slot ${dragged?'drag-active':''}`} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();drop(0);}}>Drop a block here</div>
      {blocks.map((b,index)=><div key={b.id}>
       <div className={`editable-block ${selected===b.id?'selected':''}`} draggable onDragStart={e=>{e.stopPropagation();setDragged({id:b.id});}} onDragEnd={()=>setDragged(null)} onClick={()=>{cursorRef.current=null;setSelected(b.id);}} tabIndex={0} role="button" aria-label={`Edit ${blockName(b.type)} block ${index+1}`} onKeyDown={e=>{if(e.key==='Enter'){cursorRef.current=null;setSelected(b.id);}}}>
        <AutoFrame title={`${blockName(b.type)} block ${index+1}`} srcDoc={`<!doctype html><html><body style="margin:0;display:flow-root"><table style="width:100%;border-collapse:collapse">${blockHtml(b)}</table></body></html>`} estimate={b.type==='divider'?b.padding*2+8:b.type==='image'?(imgHeights[b.url.trim()]?Math.round(imgHeights[b.url.trim()]!*(viewport==='mobile'?0.62:1))+b.padding*2+(b.text?28:0):230):b.type==='heading'?b.padding*2+Math.max(70,b.text.length/18*b.size):b.type==='footer'?Math.max(130,b.text.split('\n').length*22+b.padding*2):b.type==='button'?b.padding*2+54:b.type==='columns'?Math.min(380,Math.max(180,Math.max(b.text.length,b.secondary.length)/24*24+b.padding*2)):b.type==='html'?Math.min(520,Math.max(180,b.text.split('\n').length*22)):Math.min(340,Math.max(100,b.text.split('\n').length*26+b.text.length/46*24+b.padding*2))}/>
        <span className="block-type-label">{blockName(b.type)}</span>
        {selected===b.id?<div className="block-actions">
         <button type="button" aria-label="Move block up" onClick={e=>{e.stopPropagation();move(b.id,-1);}}><ArrowUp size={13}/></button>
         <button type="button" aria-label="Move block down" onClick={e=>{e.stopPropagation();move(b.id,1);}}><ArrowDown size={13}/></button>
         <button type="button" aria-label="Duplicate block" onClick={e=>{e.stopPropagation();const next=[...blocks];next.splice(index+1,0,{...b,id:crypto.randomUUID()});update(next);}}><Copy size={13}/></button>
         <button type="button" aria-label="Delete block" onClick={e=>{e.stopPropagation();update(blocks.filter(item=>item.id!==b.id));setSelected(null);}}><Trash2 size={13}/></button>
        </div>:null}
       </div>
       <div className={`drop-slot ${dragged?'drag-active':''}`} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();drop(index+1);}}>Drop here</div>
      </div>)}
     </div>
    </div>

    <aside className="block-inspector">
     <h3>{current?`${blockName(current.type)} settings`:'Email settings'}</h3>
     {current?<>{SUPPORTS[current.type].text?<div className="content-field">{current.type==='text'||current.type==='columns'?<div className="format-bar" role="toolbar" aria-label="Text formatting"><button type="button" title="Bold (Ctrl+B)" aria-label="Bold" onMouseDown={e=>e.preventDefault()} onClick={()=>editField(contentRef.current,'text',(v,s,n)=>toggleMark(v,s,n,'**','bold text'))}><Bold size={15}/></button><button type="button" title="Italic (Ctrl+I)" aria-label="Italic" onMouseDown={e=>e.preventDefault()} onClick={()=>editField(contentRef.current,'text',(v,s,n)=>toggleMark(v,s,n,'*','italic text'))}><Italic size={15}/></button><button type="button" title="Link (Ctrl+K)" aria-label="Link" onMouseDown={e=>e.preventDefault()} onClick={()=>editField(contentRef.current,'text',makeLink)}><Link2 size={15}/></button><button type="button" title="Bulleted list" aria-label="Bulleted list" onMouseDown={e=>e.preventDefault()} onClick={()=>editField(contentRef.current,'text',toggleList)}><List size={15}/></button></div>:null}<Textarea onKeyDown={current.type==='text'||current.type==='columns'?formatKeys('text'):undefined} onPaste={current.type==='text'||current.type==='columns'?formatPaste('text'):undefined} textareaRef={contentRef} label={current.type==='image'?'Image alt text':current.type==='html'?'HTML content':'Content'} rows={current.type==='html'?10:current.type==='text'?9:5} value={current.text} onSelect={e=>{cursorRef.current={start:e.currentTarget.selectionStart,end:e.currentTarget.selectionEnd};}} onBlur={e=>{cursorRef.current={start:e.currentTarget.selectionStart,end:e.currentTarget.selectionEnd};}} onChange={e=>patch({text:e.target.value},`text:${current.id}`)}/>{current.type==='text'||current.type==='columns'?<p className="format-hint">Select text and press <b>B</b> for bold. A blank line starts a new paragraph. Pasting from Word or Google Docs keeps bold, italics, links and bullets.</p>:null}</div>:null}{current.type==='columns'?<Textarea label="Second column" rows={4} onKeyDown={formatKeys('secondary')} onPaste={formatPaste('secondary')} value={current.secondary} onChange={e=>patch({secondary:e.target.value},`col2:${current.id}`)}/>:null}{['button','image'].includes(current.type)?<Input label={current.type==='image'?'Image URL':'Destination URL'} value={current.url} placeholder="https://…" onChange={e=>patch({url:e.target.value},`url:${current.id}`)}/>:null}{current.type==='image'?<><Select label="CMDA Brand Assets" value={brandAssets.some(a=>a.url===current.url)?current.url:''} onChange={e=>{if(e.target.value)patch({url:e.target.value});}}><option value="">Choose official CMDA logo…</option>{brandAssets.map(a=><option key={a.url} value={a.url}>{a.label}</option>)}</Select><div className="image-asset-actions"><Button small icon={Image} onClick={()=>setMediaOpen(true)}>Browse media library</Button><FileButton label={uploading?'Uploading…':'Upload image'} accept="image/png,image/jpeg,image/gif,image/webp" disabled={uploading} onFile={async file=>{if(file.size>5*1024*1024){notify('Choose an image 5 MB or smaller','error');return;}setUploading(true);try{const dataUrl=await new Promise<string>((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result));r.onerror=()=>rej(new Error('Could not read image'));r.readAsDataURL(file);});const uploaded=await api<{url:string}>('media/upload','POST',{filename:file.name,dataUrl});patch({url:uploaded.url});notify('Image uploaded');}catch(err){notify(err instanceof Error?err.message:'Upload failed','error');}finally{setUploading(false);}}}/></div></>:null}<div className="color-controls">{SUPPORTS[current.type].color?<Input label="Text color" type="color" value={current.color} onChange={e=>patch({color:e.target.value},`color:${current.id}`)}/>:null}<Input label={current.type==='button'?'Button color':'Background'} type="color" value={current.background} onChange={e=>patch({background:e.target.value},`bg:${current.id}`)}/></div>{SUPPORTS[current.type].align?<Select label="Alignment" value={current.align} onChange={e=>patch({align:e.target.value as Block['align']})}><option value="left">Left</option><option value="center">Center</option><option value="right">Right</option></Select>:null}{SUPPORTS[current.type].size?<Input label="Text size" type="number" min={10} max={64} value={current.size} onChange={e=>patch({size:Math.min(64,Math.max(10,Number(e.target.value)))},`size:${current.id}`)}/>:null}<Input label={`Padding (${current.padding}px)`} type="range" min={0} max={60} value={current.padding} onChange={e=>patch({padding:Number(e.target.value)},`pad:${current.id}`)}/>{SUPPORTS[current.type].radius?<Input label={`Corner radius (${current.radius}px)`} type="range" min={0} max={30} value={current.radius} onChange={e=>patch({radius:Number(e.target.value)},`rad:${current.id}`)}/>:null}</>:<><p className="muted">Select a block to edit its content and styling.</p><Input label="Canvas background" type="color" value={design.background??'#f4f4f6'} onChange={e=>{const d={...design,background:e.target.value};commitChange(d,renderEmail(d),'canvas-bg');}}/></>}
    </aside>
   </div>
  )}
  {mediaOpen&&current?<Modal wide title="Media library" description="Choose an uploaded or template image hosted on newsletter.cmdanigeria.org." onClose={()=>setMediaOpen(false)}>
   <div className="media-toolbar"><SearchBox value={mediaSearch} onChange={setMediaSearch} placeholder="Filter images by filename…"/><Button small onClick={mediaList.reload}>Refresh</Button></div>
   <Resource loading={mediaList.loading} error={mediaList.error} retry={mediaList.reload}>
    {(()=>{const filtered=(mediaList.data??[]).filter(item=>item.name.toLowerCase().includes(mediaSearch.toLowerCase()));return filtered.length?<div className="media-grid">{filtered.map(item=><button type="button" key={item.name} className={`media-card ${current.url===item.url?'selected':''}`} onClick={()=>{patch({url:item.url});setMediaOpen(false);notify(`Selected ${item.name}`);}}><img src={item.url} alt={item.name} loading="lazy"/><span><b>{item.name}</b><small>{item.source==='uploaded'?'Uploaded':'Template asset'}</small></span></button>)}</div>:<Empty title="No matching images" description="Upload a new image or clear the search filter."/>;})()}
   </Resource>
  </Modal>:null}
 </div>;
}
