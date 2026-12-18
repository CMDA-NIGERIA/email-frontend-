import type { Block,Design } from './types';
export const escape=(value:string)=>value.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function safeUrl(value:string){if(value==='{{unsubscribe_url}}'||value.startsWith('/media/images/'))return value;try{const url=new URL(value);return ['http:','https:'].includes(url.protocol)&&!url.username&&!url.password?url.href:'';}catch{return '';}}
export function block(type:Block['type']):Block{return {id:crypto.randomUUID(),type,text:type==='heading'?'Caring for the whole man; spirit, soul and body.':type==='button'?'Read the update':type==='image'?'Christian Medical and Dental Association of Nigeria (CMDA Nigeria)':type==='footer'?'{{company}}\n{{postal_address}}\n“Caring for the whole man; spirit, soul and body” (1 Thess. 5:23)':type==='columns'?'Make it personal.':type==='divider'?'':type==='html'?'<p>Your custom HTML</p>':'Hello {{first_name}},\n\nShare something worth opening. Keep it clear, useful, and human.',secondary:'Tell your story here.',url:type==='image'?'https://newsletter.cmdanigeria.org/media/images/cmda_nigeria_full_logo.png':type==='footer'?'{{unsubscribe_url}}':'https://cmdanigeria.org',color:type==='button'?'#ffffff':type==='footer'?'#64748b':'#1d2758',background:type==='button'?'#7a255d':'#ffffff',align:type==='footer'||type==='image'?'center':'left',size:type==='heading'?30:type==='footer'?12:16,padding:type==='divider'?16:24,radius:6};}
export const starterDesign=():Design=>({background:'#f4f4f6',blocks:[block('image'),{...block('heading'),text:'An update from {{company}}'},block('text'),block('button'),block('divider'),block('footer')]});
export const letterDesign=():Design=>({background:'#ffffff',blocks:[{...block('text'),text:'Dear {{first_name}},\n\nWrite a concise, personal update for our members here. Plain letter layouts with minimal images and 1–2 links are much more likely to land in Gmail’s Primary inbox instead of Promotions.\n\nWarm regards,\n{{company}}',color:'#1e293b',background:'#ffffff',align:'left',size:16,padding:20},{...block('divider'),padding:8},{...block('footer'),text:'{{company}}\n{{postal_address}}',align:'left',size:12,padding:12}]});
export function blockHtml(b:Block){
 const text=escape(b.text).replace(/\n/g,'<br>'),url=escape(safeUrl(b.url)),style=`padding:${b.padding}px;text-align:${b.align};color:${b.color};background:${b.type==='button'?'#ffffff':b.background};font-family:'Tw Cen MT',Arial,sans-serif;`;
 let html='';
 if(b.type==='heading')html=`<h1 style="margin:0;font-size:${b.size}px;line-height:1.25;font-weight:700">${text}</h1>`;
 if(b.type==='text')html=`<div style="font-size:${b.size}px;line-height:1.65">${text}</div>`;
 if(b.type==='image')html=url?`<img src="${url}" alt="${escape(b.text)}" width="552" style="max-width:100%;height:auto;display:inline-block;border-radius:${b.radius}px">`:`<p style="color:#8390a4">Add an image URL in the inspector.</p>`;
 if(b.type==='button')html=`<a href="${url||'#'}" style="display:inline-block;background:${b.background};color:${b.color};border-radius:${b.radius}px;padding:13px 24px;text-decoration:none;font-size:${b.size}px;font-weight:600">${text}</a>`;
 if(b.type==='divider')html='<hr style="border:0;border-top:1px solid #e2e6ee;margin:0">';
 if(b.type==='columns')html=`<table role="presentation" width="100%"><tr><td width="50%" style="vertical-align:top;padding-right:12px;font-size:${b.size}px">${text}</td><td width="50%" style="vertical-align:top;padding-left:12px;font-size:${b.size}px">${escape(b.secondary).replace(/\n/g,'<br>')}</td></tr></table>`;
 if(b.type==='footer'){const footerColor=!b.color||b.color.toLowerCase()==='#1d2758'?'#64748b':b.color;html=`<p style="font-size:${b.size}px;line-height:1.6;color:${escape(footerColor)};margin:0 0 12px">${text}</p><a href="{{unsubscribe_url}}" style="font-size:12px;color:${escape(footerColor)}">Unsubscribe</a>`;}
 if(b.type==='html')html=b.text;
 return `<tr><td style="${style}">${html}</td></tr>`;
}
export function renderEmail(design:Design){
 const bg=design.background??'#f4f4f6';
 const outerPad=bg.toLowerCase()==='#ffffff'?'8px 4px':'24px 8px';
 return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="Content-Type" content="text/html; charset=utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:${outerPad};background:${bg}"><table role="presentation" cellspacing="0" cellpadding="0" width="100%"><tr><td align="center"><table role="presentation" cellspacing="0" cellpadding="0" width="600" style="width:100%;max-width:600px;background:#ffffff;border-collapse:collapse">${(design.blocks??[]).map(blockHtml).join('')}</table></td></tr></table></body></html>`;
}
export function isLocalOrInsecurePublicUrl(url?:string,mode?:string):boolean{
 if(!url)return true;
 try{
  const parsed=new URL(url);
  if(['localhost','127.0.0.1','0.0.0.0','::1','[::1]'].includes(parsed.hostname))return true;
  if(mode==='ses'&&parsed.protocol!=='https:')return true;
  return false;
 }catch{
  return true;
 }
}
export type DeliverabilityHint={ok:boolean;label:string;badge:string};
const PROMO_SUBJECT_RE=/\b(free|buy now|act now|limited time|limited offer|discount|promo|deal|sale|save \d+%|click here|order now|exclusive offer|hurry|winner|cash|guaranteed)\b/i;
export function analyzeDeliverability(input:{subject:string;html:string;replyTo?:string;company?:string;publicUrl?:string;sendMode?:string;trackClicks?:boolean;trackingEnabled?:boolean}):DeliverabilityHint[]{
 const bytes=new TextEncoder().encode(input.html).length;
 const kb=Math.round(bytes/102.4)/10;
 const hasDataImg=/src\s*=\s*["']data:image\//i.test(input.html);
 const imgCount=(input.html.match(/<img\b/gi)??[]).length;
 const externalLinks=[...input.html.matchAll(/<a\b[^>]*href\s*=\s*(["'])(https?:\/\/[^"']+)\1/gi)].length;
 const plainWords=input.html.replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>|<[^>]+>/gi,' ').trim().split(/\s+/).filter(Boolean).length;
 const subject=input.subject.trim();
 const allCapsWords=(subject.match(/\b[A-Z]{4,}\b/g)??[]).filter(w=>!['CMDA','AGM','CME','WHO','NMA','MDCN','ZOOM','LIVE','RSVP','COVID','HIV','AIDS','FMC','LUTH','UCH'].includes(w));
 const promoSubject=PROMO_SUBJECT_RE.test(subject)||/!{2,}/.test(subject)||allCapsWords.length>=2;
 const hints:DeliverabilityHint[]=[];
 hints.push({ok:!hasDataImg&&bytes<=95000,label:hasDataImg?'Inline base64 images detected — upload via Media Library so Gmail does not block or clip the email':`Email HTML size is ${kb} KB${bytes>95000?' (near Gmail’s 102 KB clip limit)':''}`,badge:!hasDataImg&&bytes<=95000?'good':'review'});
 hints.push({ok:!!input.replyTo?.trim(),label:input.replyTo?.trim()?`Reply-To set (${input.replyTo.trim()}) — replies signal Primary inbox trust`:'Add a Reply-To email in Settings so members can reply directly',badge:input.replyTo?.trim()?'good':'tip'});
 hints.push({ok:!promoSubject,label:promoSubject?'Subject looks promotional (promo words, ALL CAPS, or "!!") — conversational subjects land in Primary more often':'Subject tone looks conversational',badge:promoSubject?'tip':'good'});
 const mediaHeavy=imgCount>3||(imgCount>0&&plainWords<35);
 hints.push({ok:!mediaHeavy,label:mediaHeavy?`${imgCount} ${imgCount===1?'image':'images'} with ${plainWords} words — image-heavy emails often route to Promotions`:`Balanced layout (${imgCount} ${imgCount===1?'image':'images'}, ${plainWords} words, plus automatic plain-text version)`,badge:mediaHeavy?'tip':'good'});
 hints.push({ok:externalLinks<=5,label:externalLinks<=5?`${externalLinks} external ${externalLinks===1?'link':'links'}${input.trackingEnabled&&input.trackClicks===false?' (direct links kept for Primary placement)':''}`:`${externalLinks} external links — keeping 1–3 links reduces Promotions filtering`,badge:externalLinks<=5?'good':'tip'});
 if(input.trackingEnabled){
  const badUrl=isLocalOrInsecurePublicUrl(input.publicUrl,input.sendMode);
  hints.push({ok:!badUrl,label:badUrl?'Tracking links need a public web address. Ask your admin to set one. Until then, opens, clicks and unsubscribe links won’t work.':`Tracking links use a public web address (${input.publicUrl})`,badge:badUrl?'review':'good'});
 }
 return hints;
}
