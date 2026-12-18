/**
 * Turns HTML from the clipboard (Word, Google Docs, web pages) into the plain markup the Text block uses:
 * blank lines between paragraphs, **bold**, *italic*, [link](https://…) and "- " bullets.
 * Colours, fonts and sizes are dropped on purpose so pasted text matches the email's own style.
 */
const BLOCK=new Set(['P','DIV','H1','H2','H3','H4','H5','H6','BLOCKQUOTE','SECTION','ARTICLE','HEADER','FOOTER','TR','UL','OL','TABLE','PRE','ADDRESS','FIGURE']);
const SKIP=new Set(['STYLE','SCRIPT','HEAD','TITLE','META','LINK','XML','TEMPLATE','NOSCRIPT','IMG','SVG','OBJECT','IFRAME']);

function wrap(text:string,mark:string){
 // Apply the mark per line, keeping spaces outside it, so "**" never spans a line break.
 return text.split('\n').map(line=>{const m=/^(\s*)(.*?)(\s*)$/.exec(line)!;return m[2]?`${m[1]}${mark}${m[2]}${mark}${m[3]}`:line;}).join('\n');
}

function styleOf(el:Element){return (el.getAttribute('style')??'').toLowerCase().replace(/\s+/g,'');}

function walk(node:Node,bold:boolean,italic:boolean):string{
 if(node.nodeType===Node.TEXT_NODE)return (node.textContent??'').replace(/[\s\u00a0]+/g,' ');
 if(node.nodeType!==Node.ELEMENT_NODE)return '';
 const el=node as Element,tag=el.tagName.toUpperCase(),style=styleOf(el);
 if(SKIP.has(tag)||tag.includes(':')&&tag!=='O:P')return '';
 if(/mso-list:ignore/.test(style))return ''; // Word's own bullet symbol
 if(tag==='BR')return '\n';
 const weight=/font-weight:(\w+)/.exec(style)?.[1];
 const isBold=weight?(weight==='bold'||weight==='bolder'||Number(weight)>=600):['B','STRONG','H1','H2','H3','H4'].includes(tag)?true:bold;
 const fontStyle=/font-style:(\w+)/.exec(style)?.[1];
 const isItalic=fontStyle?fontStyle==='italic'||fontStyle==='oblique':['I','EM','CITE'].includes(tag)?true:italic;
 let inner=Array.from(el.childNodes).map(child=>walk(child,isBold,isItalic)).join('');
 if(tag==='A'){
  const href=(el.getAttribute('href')??'').trim();
  if(/^(https?:|mailto:)/i.test(href)&&inner.trim()&&!inner.includes('\n')){const m=/^(\s*)(.*?)(\s*)$/.exec(inner)!;inner=`${m[1]}[${m[2].replace(/[[\]]/g,'')}](${href.replace(/[()\s]/g,encodeURIComponent)})${m[3]}`;}
 }
 // Only add a mark where this element turns bold/italic on, not again inside an already bold parent.
 if(isBold&&!bold&&inner.trim())inner=wrap(inner,'**');
 if(isItalic&&!italic&&inner.trim())inner=wrap(inner,'*');
 const wordList=/msolistparagraph/i.test(el.getAttribute('class')??'')||/mso-list:l\d/.test(style);
 if(tag==='LI'||(tag==='P'&&wordList))return `\n\n- ${inner.trim()}\n\n`;
 if(tag==='TD'||tag==='TH')return ` ${inner} `;
 if(BLOCK.has(tag))return `\n\n${inner}\n\n`;
 return inner;
}

export function htmlToMarkup(html:string){
 const doc=new DOMParser().parseFromString(html,'text/html');
 const raw=walk(doc.body,false,false);
 return raw
  .split('\n').map(line=>line.replace(/[ \t]+/g,' ').trim()).join('\n')
  .replace(/\n{3,}/g,'\n\n')
  .replace(/^(- .*)\n\n+(?=- )/gm,'$1\n') // keep bullet lines together as one list
  .replace(/\*\*\s*\*\*/g,'') // empty bold left over from styled spaces
  .replace(/\*\*\*\*/g,'')
  .trim();
}

/** Plain-text paste: Windows line endings become \n, nothing else changes. */
export function normalisePlain(text:string){return text.replace(/\r\n?/g,'\n');}
