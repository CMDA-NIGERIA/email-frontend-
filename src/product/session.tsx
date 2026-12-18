import { mayNavigate } from './useUnsavedChanges';
import { createContext,useCallback,useContext,useEffect,useMemo,useRef,useState,type ReactNode } from 'react';
import { X } from 'lucide-react';
type Method='GET'|'POST'|'PATCH'|'DELETE';
type Api=<T>(path:string,method?:Method,body?:unknown,signal?:AbortSignal)=>Promise<T>;
export type Actor={id:string;name:string;email:string;role:'owner'|'editor'|'analyst';mustChangePassword:boolean};
let csrfToken='';
export function clearSessionToken(){csrfToken='';}
export async function authRequest<T>(path:string,method:Method='GET',body?:unknown):Promise<T>{const response=await fetch(`/api/auth/${path}`,{method,credentials:'same-origin',headers:{...(body===undefined?{}:{'Content-Type':'application/json'}),...(csrfToken?{'X-Dispatch-CSRF':csrfToken}:{})},body:body===undefined?undefined:JSON.stringify(body),cache:'no-store'});const data=await response.json().catch(()=>({message:'Account service unavailable'}));if(!response.ok)throw new Error(typeof data.message==='string'?data.message:'Account request failed');if(data.csrfToken)csrfToken=data.csrfToken;return data as T;}
type Session={api:Api;version:number;actor:Actor|null;setActor:(actor:Actor)=>void;refresh:()=>void;notify:(message:string,kind?:'success'|'error')=>void;download:(path:string,name:string)=>Promise<void>;disconnect:()=>void};
const Context=createContext<Session|null>(null);
export async function fetchApi<T>(key:string,path:string,method:Method='GET',body?:unknown,signal?:AbortSignal):Promise<T>{
 const response=await fetch(`/api/v1/manage/${path}`,{method,credentials:'same-origin',headers:{...(key?{'X-API-Key':key}:{}),...(csrfToken?{'X-Dispatch-CSRF':csrfToken}:{}),...(body===undefined?{}:{'Content-Type':'application/json'})},body:body===undefined?undefined:JSON.stringify(body),signal});
 const data=await response.json().catch(()=>({message:'The server returned an unreadable response.'}));
 if(response.status===401)window.dispatchEvent(new Event('dispatch-session-expired'));
 if(!response.ok)throw new Error(typeof data.message==='string'?data.message:Array.isArray(data.message)?data.message.map((v:unknown)=>typeof v==='string'?v:JSON.stringify(v)).join('; '):`Request failed (${response.status})`);
 return data as T;
}
export function SessionProvider({apiKey,disconnect,children,initialActor=null}:{apiKey:string;disconnect:()=>void;children:ReactNode;initialActor?:Actor|null}){
 const [actor,setActor]=useState<Actor|null>(initialActor);
 const [version,setVersion]=useState(0);const [toast,setToast]=useState<{message:string;kind:string}|null>(null);
 const notify=useCallback((message:string,kind='success')=>setToast({message,kind}),[]);
 useEffect(()=>{if(!toast||toast.kind==='error')return;const timer=setTimeout(()=>setToast(null),6000);return()=>clearTimeout(timer);},[toast]);
 const api=useCallback<Api>((path,method,body,signal)=>fetchApi(apiKey,path,method,body,signal),[apiKey]);
 const refresh=useCallback(()=>setVersion(v=>v+1),[]);
 const download=useCallback(async(path:string,name:string)=>{const response=await fetch(`/api/v1/manage/${path}`,{credentials:'same-origin',headers:apiKey?{'X-API-Key':apiKey}:{}});if(!response.ok)throw new Error('Export failed');const url=URL.createObjectURL(await response.blob());const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);},[apiKey]);
 const context=useMemo(()=>({api,version,actor,setActor,refresh,notify,download,disconnect}),[api,version,actor,refresh,notify,download,disconnect]);
 return <Context.Provider value={context}>{children}{toast?<div className={`notice-toast ${toast.kind}`} role={toast.kind==='error'?'alert':'status'}><span>{toast.message}</span><button aria-label="Dismiss notification" onClick={()=>setToast(null)}><X size={15}/></button></div>:null}</Context.Provider>;
}
export function useSession(){const context=useContext(Context);if(!context)throw new Error('SessionProvider missing');return context;}
export function useOptionalSession(){return useContext(Context);}
export function useResource<T>(path:string|null){
 const {api,version}=useSession();const [data,setData]=useState<T|null>(null);const [loading,setLoading]=useState(true);const [error,setError]=useState('');const [revision,setRevision]=useState(0);const [refreshing,setRefreshing]=useState(false);const hasData=useRef(false);const lastPath=useRef<string|null>(null);
 const reload=useCallback(()=>setRevision(v=>v+1),[]);
 useEffect(()=>{if(path===null){hasData.current=false;setData(null);setError('');setLoading(false);return;}const controller=new AbortController();const pathChanged=lastPath.current!==path;lastPath.current=path;if(hasData.current)setRefreshing(true);else{setLoading(true);setError('');}api<T>(path,'GET',undefined,controller.signal).then(value=>{if(!controller.signal.aborted){hasData.current=true;setData(value);setError('');}}).catch(error=>{if(!controller.signal.aborted&&(!hasData.current||pathChanged))setError(error instanceof Error?error.message:'Unable to load this page');}).finally(()=>{if(!controller.signal.aborted){setLoading(false);setRefreshing(false);}});return()=>controller.abort();},[api,path,version,revision]);
 return {data,loading,refreshing,error,reload};
}
/** Re-runs `reload` every `ms` while `active`, paused while the browser tab is hidden and run once when it comes back. */
export function usePolling(reload:()=>void,ms:number,active=true){const fn=useRef(reload);fn.current=reload;useEffect(()=>{if(!active)return;let timer:ReturnType<typeof setInterval>|undefined;const start=()=>{if(!timer)timer=setInterval(()=>fn.current(),ms);};const stop=()=>{if(timer){clearInterval(timer);timer=undefined;}};const visibility=()=>{if(document.hidden)stop();else{fn.current();start();}};if(!document.hidden)start();document.addEventListener('visibilitychange',visibility);return()=>{stop();document.removeEventListener('visibilitychange',visibility);};},[ms,active]);}
/** "Updated 14:05:09" in workspace time. */
export const clockTime=(at:Date)=>at.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',second:'2-digit',timeZone:workspaceTimezone});
export function useAction(){const {notify,refresh}=useSession();const [busy,setBusy]=useState(false);const run=async(fn:()=>Promise<unknown>,message='Changes saved')=>{setBusy(true);try{const result=await fn();refresh();notify(message);return result;}catch(error){notify(error instanceof Error?error.message:'The action could not be completed','error');return undefined;}finally{setBusy(false);}};return {busy,run};}
export function useRoute(){const read=()=>{const [path,query]=location.hash.replace(/^#\/?/,'').split('?');const [page='overview',id,action]=path.split('/');return {page:page||'overview',id,action,query:new URLSearchParams(query)};};const [route,setRoute]=useState(read);useEffect(()=>{const handler=()=>setRoute(read());addEventListener('hashchange',handler);return()=>removeEventListener('hashchange',handler);},[]);return route;}
export const go=(path:string)=>{if(mayNavigate())location.hash='/'+path;};
// Dates show in the workspace timezone (Settings → Workspace timezone), not the timezone of the viewer's computer.
let workspaceTimezone='Africa/Lagos';
export function setWorkspaceTimezone(tz:string|undefined){if(!tz)return;try{new Intl.DateTimeFormat('en-GB',{timeZone:tz});workspaceTimezone=tz;}catch{/* keep the previous valid zone */}}
export const getWorkspaceTimezone=()=>workspaceTimezone;
export const date=(value:string|null|undefined)=>value?new Date(value).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:workspaceTimezone}):'—';
export const dateOnly=(value:string|null|undefined)=>value?new Date(value).toLocaleDateString('en-GB',{dateStyle:'medium',timeZone:workspaceTimezone}):'—';
/** Short zone name for labels, e.g. "WAT" or "GMT+1". */
export function zoneLabel(tz=workspaceTimezone,at=new Date()){const part=new Intl.DateTimeFormat('en-GB',{timeZone:tz,timeZoneName:'short'}).formatToParts(at).find(p=>p.type==='timeZoneName')?.value??tz;return tz==='Africa/Lagos'&&/GMT\+1|UTC\+1/.test(part)?'WAT':part;}
function zoneOffsetMs(tz:string,at:Date){const parts=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:tz,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'}).formatToParts(at).map(p=>[p.type,p.value]));return Date.UTC(+parts.year,+parts.month-1,+parts.day,+parts.hour,+parts.minute,+parts.second)-Math.floor(at.getTime()/1000)*1000;}
/** "2026-12-18T09:00" typed as workspace time → ISO instant. */
export function zonedInputToIso(value:string,tz=workspaceTimezone){const [d,tm='00:00']=value.split('T');const [y,mo,da]=d.split('-').map(Number),[h,mi]=tm.split(':').map(Number);const guess=Date.UTC(y,mo-1,da,h,mi);let at=guess-zoneOffsetMs(tz,new Date(guess));at=guess-zoneOffsetMs(tz,new Date(at));return new Date(at).toISOString();}
/** ISO instant → "2026-12-18T09:00" in workspace time, for datetime-local inputs. */
export function isoToZonedInput(iso:string,tz=workspaceTimezone){const at=new Date(iso),local=new Date(at.getTime()+zoneOffsetMs(tz,at));return local.toISOString().slice(0,16);}
export const number=(value:number)=>new Intl.NumberFormat('en-GB').format(value);
/** 1440 → "1 day", 150 → "2 h 30 min". */
export function duration(minutes:number){if(!Number.isFinite(minutes)||minutes<=0)return '0 min';const d=Math.floor(minutes/1440),h=Math.floor(minutes%1440/60),m=Math.round(minutes%60);return [d?`${d} day${d>1?'s':''}`:'',h?`${h} h`:'',m?`${m} min`:''].filter(Boolean).join(' ');}
/** Rough time left to send `count` emails at `perSecond`. */
export function sendEta(count:number,perSecond:number){if(count<=0)return 'finishing';const s=Math.ceil(count/Math.max(1,perSecond));return s<60?'under a minute':`about ${duration(Math.ceil(s/60))}`;}
export const rate=(part:number,total:number)=>total?`${(part/total*100).toFixed(1)}%`:'—';
