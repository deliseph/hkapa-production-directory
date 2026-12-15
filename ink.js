const inkBar='<div class="inkbar"><div class="inkmode"><button data-tool="fg" aria-pressed="false"><b>A</b>Text colour</button><input type="color" id="fg" value="#bc203b" aria-label="Text colour"></div><div class="inkmode"><button data-tool="bg" aria-pressed="false">'+icon('Highlighter')+'Highlight</button><input type="color" id="bg" value="#fff098" aria-label="Highlight colour"></div><label class="select">'+icon('LayoutGrid')+'<select id="extent" aria-label="Format scope"><option value="cell">Cell</option><option value="word">Words</option><option value="row">Row</option></select>'+icon('ChevronDown')+'</label><button data-tool="erase" aria-pressed="false">'+icon('Eraser')+'Clear</button><button id="inkDone" hidden>Done</button><small id="tip" aria-live="polite">Choose a tool, then click a cell.</small></div>'
function inkStyle(pair){
 return (pair?.[0]?'color:'+pair[0]+';':'')+(pair?.[1]?'background-color:'+pair[1]+';':'')
}
function parts(value){
 return String(value||'').match(/\s+|[^\s\u3400-\u9fff]+|[\u3400-\u9fff]/gu)||[]
}
function paintedText(value,pair){
 return parts(value).map((s,j)=>{
 const style=inkStyle(pair?.[2]?.[j])
 return style?'<span style="'+style+'">'+esc(s)+'</span>':esc(s)
 }).join('')
}
function refreshInk(td){
 const m=draft.members[+td.closest('tr').dataset.row],k=td.dataset.col,pair=m.ink?.[k]
 td.style.cssText=inkStyle(pair)
 td.classList.toggle('tinted',!!pair?.[0])
 td.querySelector('.wordPreview')?.remove()
 if(pair?.[2]&&Object.keys(pair[2]).length){
 const preview=document.createElement('span')
 preview.className='wordPreview'
 preview.innerHTML=paintedText(cellValue(m,k),pair)
 td.append(preview)
 }
}
function bindInk(){
 const sheet=$('.worksheet'),tip=$('#tip'),scope=$('#extent')
 let tool=''
 const setTool=t=>{
  tool=t
  for(const b of all('[data-tool]'))b.setAttribute('aria-pressed',b.dataset.tool===t)
  $('#inkDone').hidden=!t
  sheet.classList.toggle('painting',!!t)
  tip.textContent=!t?'Choose a tool, then click a cell.':scope.value==='word'?'Click a cell to choose words.':scope.value==='row'?'Click any cell in a row.':'Click cells to apply. Select Done to edit.'
 }
 all('[data-tool]').forEach(b=>b.onclick=()=>setTool(tool===b.dataset.tool?'':b.dataset.tool))
 for(const id of ['fg','bg'])$('#'+id).oninput=()=>setTool(id)
 scope.onchange=()=>setTool(tool)
 $('#inkDone').onclick=()=>setTool('')
 const apply=(td,indices)=>{
  const m=draft.members[td.closest('tr').dataset.row],k=td.dataset.col
  m.ink??={}
  const pair=m.ink[k]??=['','',{}]
  const channel=tool==='fg'?0:1
  if(indices){
   for(const j of indices){
    if(tool==='erase')delete pair[2][j]
    else (pair[2][j]??=['',''])[channel]=$('#'+tool).value
   }
  }else if(tool==='erase')delete m.ink[k]
  else {
   pair[channel]=$('#'+tool).value
   for(const value of Object.values(pair[2]))value[channel]=''
  }
  m.ink=cleanInk(m.ink,columnKeys(draft))
  refreshInk(td)
 }
 const paint=td=>{
  if(scope.value==='word'){
   const m=draft.members[td.closest('tr').dataset.row],k=td.dataset.col
   const words=parts(cellValue(m,k))
   if(!words.length){tip.textContent='Choose a cell that contains text.';return}
   show('<h2>Choose words</h2><div class="wordChoices">'+words.map((s,j)=>s.trim()?'<button data-token="'+j+'" aria-pressed="false">'+esc(s)+'</button>':' ').join('')+'</div><small>Excel underlines highlighted words. Use Cell for a background fill in Excel.</small><button id="applyInk" class="primary" disabled>Apply</button>')
   const chosenWords=new Set()
   all('[data-token]').forEach(b=>b.onclick=()=>{
    const n=b.dataset.token
    if(chosenWords.has(n))chosenWords.delete(n);else chosenWords.add(n)
    b.setAttribute('aria-pressed',chosenWords.has(n));$('#applyInk').disabled=!chosenWords.size
   })
   $('#applyInk').onclick=()=>{apply(td,chosenWords);dlg.close()}
  }else if(scope.value==='row'){
   td.closest('tr').querySelectorAll('td[data-col]').forEach(cell=>apply(cell))
  }else apply(td)
 }
 sheet.addEventListener('click',e=>{
  const td=e.target.closest('td[data-col]')
  if(!td||!tool)return
  e.preventDefault();e.stopPropagation();paint(td)
 },true)
 sheet.addEventListener('keydown',e=>{
  if(e.key==='Escape')setTool('')
  const td=e.target.closest('td[data-col]')
  if(tool&&td&&e.key==='Enter'){e.preventDefault();e.stopPropagation();paint(td)}
 },true)
 sheet.addEventListener('input',e=>{
  const td=e.target.closest('td[data-col]')
  if(!td)return
  const ink=draft.members[td.closest('tr').dataset.row].ink
  if(ink?.[td.dataset.col]){ink[td.dataset.col][2]={};refreshInk(td)}
 })
 sheet.querySelectorAll('td[data-col]').forEach(refreshInk)
}
async function excelInk(zip){
 const file='xl/styles.xml',doc=new DOMParser().parseFromString(await zip.file(file).async('string'),'application/xml')
 const ns=doc.documentElement.namespaceURI
 const group=name=>doc.getElementsByTagNameNS(ns,name)[0]
 const fonts=group('fonts'),fills=group('fills'),formats=group('cellXfs'),cache=new Map()
 const element=(name,attrs)=>{
  const e=doc.createElementNS(ns,'x:'+name)
  for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v)
  return e
 }
 const add=(parent,node)=>{
  const i=parent.children.length;parent.appendChild(node);parent.setAttribute('count',i+1);return i
 }
 const rgb=h=>'FF'+h.slice(1).toUpperCase()
 function style(base,pair=[],font){
  if(!font&&!pair[0]&&!pair[1])return base
  const key=[base,pair[0],pair[1],JSON.stringify(font)].join('/')
  if(cache.has(key))return cache.get(key)
  const xf=formats.children[base].cloneNode(true)
  if(pair[0]||font){
   const f=fonts.children[+xf.getAttribute('fontId')].cloneNode(true)
   const set=(tag,attrs)=>{
    const old=f.getElementsByTagNameNS(ns,tag)[0]
    old?.remove()
    if(attrs)f.appendChild(element(tag,attrs))
   }
   if(pair[0])set('color',{rgb:rgb(pair[0])})
   if(font?.font){set('name',{val:font.font});set('scheme')}
   if(font?.size)set('sz',{val:font.size})
   for(const [prop,tag] of [['bold','b'],['italic','i'],['underline','u']])if(typeof font?.[prop]==='boolean')set(tag,font[prop]?{}:null)
   xf.setAttribute('fontId',add(fonts,f));xf.setAttribute('applyFont',1)
  }
  if(pair[1]){
   const fill=element('fill',{}),pattern=element('patternFill',{patternType:'solid'})
   pattern.append(element('fgColor',{rgb:rgb(pair[1])}),element('bgColor',{indexed:64}));fill.append(pattern)
   xf.setAttribute('fillId',add(fills,fill));xf.setAttribute('applyFill',1)
  }
  const id=add(formats,xf);cache.set(key,id);return id
 }
 function text(value,pair,xml){
  const t=s=>'<x:t xml:space="preserve">'+xml(s)+'</x:t>'
  if(!value||!pair?.[2]||!Object.keys(pair[2]).length)return t(value)
  return parts(value).map((s,j)=>{
   const [fg,bg]=pair[2][j]||[]
   const props=(fg?'<x:color rgb="'+rgb(fg)+'"/>':'')+(bg?'<x:u/>':'')
   return '<x:r>'+(props?'<x:rPr>'+props+'</x:rPr>':'')+t(s)+'</x:r>'
  }).join('')
 }
 return {style,text,finish(){if(cache.size)zip.file(file,new XMLSerializer().serializeToString(doc))}}
}
