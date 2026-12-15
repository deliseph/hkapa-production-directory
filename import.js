const importKeys=['team','role','zhRole','name','zhName','ext','phone','email','form','department','position','major','year','office','notes']
const importLabel=k=>k==='team'?'Team / section':fields[k][2]||fields[k][0]
function columnType(label){
 const s=String(label||'').toLowerCase().replace(/[^a-z0-9\u3400-\u9fff]/g,'')
 const aliases={
 team:'team section group productionteam 組別',role:'role productionrole title jobtitle duty 職位',zhRole:'職銜 chinesetitle chineserole',
 name:'name fullname englishname contactname person 姓名 英文姓名',zhName:'中文姓名 中文名 chinesename',
 form:'contactform',ext:'ext extension extno 分機',email:'email emailaddress mail 電郵 電子郵件',phone:'contactno contactnumber phone phonenumber mobile mobileno mobilephone telephone tel telno 電話 手機',
 department:'department dept 部門',position:'position directoryposition',major:'major',year:'year studyyear',office:'office room',notes:'notes note remarks remark 備註'
 }
 return importKeys.find(k=>aliases[k].split(' ').includes(s))||''
}
const headerScore=row=>new Set(row.map(columnType).filter(Boolean)).size
function detectHeader(rows){
 const scores=rows.slice(0,50).map(headerScore)
 return Math.max(0,scores.indexOf(Math.max(...scores)))
}
async function excelSource(bytes){
 const zip=await JSZip.loadAsync(bytes)
 const xml=async path=>{
  const file=zip.file(path)
  if(!file||file._data.uncompressedSize>16000000)throw Error('Missing or oversized worksheet.')
  const doc=new DOMParser().parseFromString(await file.async('string'),'application/xml')
  if(doc.querySelector('parsererror'))throw Error('Invalid workbook.')
  return doc
 }
 const tags=(root,tag)=>Array.from(root.getElementsByTagNameNS('*',tag))
 const attr=(node,key)=>node.getAttribute(key)
 const book=await xml('xl/workbook.xml'),rels=await xml('xl/_rels/workbook.xml.rels')
 const strings=zip.file('xl/sharedStrings.xml')?tags(await xml('xl/sharedStrings.xml'),'si').map(s=>s.textContent.trim()):[]
 const sheets=tags(book,'sheet').map(n=>({name:attr(n,'name'),target:attr(tags(rels,'Relationship').find(r=>attr(r,'Id')===attr(n,'r:id')),'Target')}))
 const column=ref=>Array.from(ref.match(/^[A-Z]+/)[0]).reduce((a,c)=>26*a+c.charCodeAt(0)-64,0)-1
 return {names:sheets.map(s=>s.name),async read(i){
  const doc=await xml(new URL(sheets[i].target,'https://local/xl/').pathname.slice(1))
  const matrix=new Map()
  for(const row of tags(doc,'row')){
   const a=[]
   for(const c of tags(row,'c')){
    const j=column(attr(c,'r'))
    if(j>=80)continue
    const t=attr(c,'t'),v=tags(c,'v')[0]?.textContent||''
    a[j]=(t==='s'?strings[+v]:t==='inlineStr'?tags(c,'t').map(n=>n.textContent).join(''):v)||''
   }
   if(a.some(Boolean))matrix.set(+attr(row,'r'),a)
   if(matrix.size>1500)throw Error('Import a smaller sheet with up to 1,000 contacts.')
  }
  for(const m of tags(doc,'mergeCell')){
   const [a,b]=attr(m,'ref').split(':')
   if(!b||column(a)!==column(b))continue
   const j=column(a),start=+a.match(/\d+/)[0],end=+b.match(/\d+/)[0]
   const v=matrix.get(start)?.[j]
   if(v&&end-start<1500)for(let n=start+1;n<=end;n++){
    if(!matrix.has(n))matrix.set(n,[])
    matrix.get(n)[j]=v
   }
  }
  const rows=[...matrix].sort((a,b)=>a[0]-b[0]).map(r=>r[1])
  const header=detectHeader(rows)
  const app=rows[0]?.[0]===org
  if(app&&rows[header]?.[0]==='Title'&&rows[header][1]==='')rows[header][1]='職銜'
  if(app){const j=rows[header]?.indexOf('Name');if(j>=0&&!rows[header][j+1]&&rows.some(r=>r[j+1]))rows[header][j+1]='中文姓名'}
  const count=Number(tags(book,'definedName').find(n=>attr(n,'name')==='_HKAPA_EXTRA_COLUMNS')?.textContent||0)
  const extraStart=app&&count>0?rows[header].length-count:Infinity
  return {rows,header,app,extraStart,title:app?rows[1]?.[0]:''}
 }}
}
async function pdfSource(bytes){
 const lib=await import('/pdf.min.mjs')
 lib.GlobalWorkerOptions.workerSrc='/pdf.worker.min.mjs'
 const task=lib.getDocument({data:new Uint8Array(bytes),isEvalSupported:false,disableFontFace:true})
 try{
  const pdf=await task.promise
  if(pdf.numPages>60)throw Error('Choose a PDF with 60 pages or fewer.')
  const pages=[]
  for(let i=1;i<=pdf.numPages;i++){
   const page=await pdf.getPage(i),view=page.getViewport({scale:1})
   const items=(await page.getTextContent()).items.filter(t=>t.str.trim()).map(t=>{
    const [x,y]=view.convertToViewportPoint(t.transform[4],t.transform[5])
    return {x,y,s:t.str.trim()}
   })
   pages.push(items.sort((a,b)=>a.y-b.y||a.x-b.x))
  }
  return pdfTable(pages)
 }finally{await task.destroy()}
}
function pdfTable(pages){
 // The Dance 1 sheet has vertically merged roles centred across multiple names.
 const dance=pages.length===dancePages.length&&pages.every((items,i)=>{
  let y=98.5
  return Object.entries(dancePages[i]).every(([team,roles])=>{
   const found=items.some(t=>t.x<35&&Math.abs(t.y-y)<2&&t.s.startsWith(team.slice(0,5)))
   y+=13
   for(const [role,,num] of roles){
    if(!items.some(t=>t.x<35&&Math.abs(t.y-y-6.5*(num-1))<3&&t.s===role))return false
    y+=13*num
   }
   return found
  })
 })
 if(dance){
  const rows=[['Team','Role','職銜','Name','中文姓名','Ext','Phone','Email']]
  pages.forEach((items,i)=>{
   let y=98.5
   for(const [team,roles] of Object.entries(dancePages[i])){
    y+=13
    for(const [role,zh,num] of roles)for(let n=0;n<num;n++,y+=13){
     const cols=[310,380,406,434,477,700]
     const values=cols.slice(0,-1).map((left,j)=>items.filter(t=>t.x>=left&&t.x<cols[j+1]&&Math.abs(t.y-y)<6.6).sort((a,b)=>a.x-b.x).map(t=>t.s).join(j===4?'':' '))
     rows.push([team,role,zh,...values])
    }
   }
  })
  return {rows,header:0,meta:{performance:pages[0].find(t=>Math.abs(t.y-34.3)<1)?.s||'',when:pages[0].find(t=>Math.abs(t.y-46)<1)?.s||''},title:pages[0].find(t=>Math.abs(t.y-21)<1)?.s,dance:true}
 }
 const rows=[]
 let columns
 for(const page of pages){
  const lines=[]
  for(const t of page){
   if(!lines.length||t.y-lines.at(-1)[0].y>2.5)lines.push([])
   lines.at(-1).push(t)
  }
  let ended=false
  for(const line of lines){
   line.sort((a,b)=>a.x-b.x)
   const labels=line.map(t=>t.s)
   if(headerScore(labels)>=2&&labels.some(s=>['name','zhName'].includes(columnType(s)))){
    columns=line
    if(!rows.length)rows.push(labels)
    ended=false
    continue
   }
   if(!columns||ended||/^page\s*\d/i.test(labels[0]))continue
   if(/^(disclaimer|confidential|prepared by|enquiries)/i.test(labels[0])){ended=true;continue}
   const row=columns.map(()=>'')
   for(const t of line){
    const j=Math.max(0,columns.findLastIndex(c=>c.x<=t.x+7))
    row[j]+=(row[j]?' ':'')+t.s
   }
   rows.push(row)
  }
 }
 if(rows.length<2)throw Error('No readable contact table found. Use an Excel file or a text PDF with a Name header and another column. Scans need OCR first.')
 return {rows,header:0}
}
function importDialog(){
 show('<h2>Import contact list</h2><p>Choose an Excel workbook (.xlsx) or a text-based PDF up to 10 MB. The file is read in your browser. Imported names stay separate from the directory.</p><input id="fileChoice" type="file" accept=".xlsx,.pdf"><div id="importBody" aria-live="polite"></div>')
 $('#fileChoice').onchange=async e=>{
  const file=e.target.files[0],box=$('#importBody')
  if(!file)return
  box.textContent='Reading file…'
  try{
   if(file.size>10485760||!/[.](pdf|xlsx)$/i.test(file.name))throw Error('Select a PDF or XLSX file up to 10 MB.')
   const bytes=await file.arrayBuffer()
   const pdf=/\.pdf$/i.test(file.name)
   const source=pdf?null:await excelSource(bytes)
   const title=file.name.replace(/\.[^.]+$/,'').slice(0,100)
   if(pdf)return previewImport(await pdfSource(bytes),title,box)
   box.innerHTML='<label>Worksheet <select id="sheetChoice">'+source.names.map((n,i)=>'<option value="'+i+'">'+esc(n)+'</option>').join('')+'</select></label><div id="mapping"></div>'
   const select=$('#sheetChoice'),area=$('#mapping')
   select.onchange=async()=>{
    try{previewImport(await source.read(+select.value),title,area)}
    catch(err){area.textContent='Cannot read this sheet. '+err.message}
   }
   await select.onchange()
  }catch(err){box.textContent='Unable to import. '+err.message}
 }
}
function previewImport(src,title,area){
 const {rows}=src
 if(!rows.length)throw Error('No rows found.')
 if(rows.length>1600)throw Error('Use a table with up to 1,000 contacts.')
 area.innerHTML='<label>Column headings <select id="headerChoice">'+rows.slice(0,50).map((r,i)=>'<option value="'+i+'">'+esc(r.filter(Boolean).join(' / ').slice(0,48))+'</option>').join('')+'</select></label><details><summary>Match columns</summary><div class="mapgrid"></div></details><div id="sampleRows"></div><button class="primary" id="loadRows">Open in editor</button>'
 const pick=$('#headerChoice'),grid=$('.mapgrid'),btn=$('#loadRows')
 pick.value=src.header
 let members,keys,custom
 function refresh(){
  const map=all('.mapgrid select').map(s=>s.value)
  custom={}
  map.forEach((k,j)=>{
   if(k!=='extra')return
   const id=newColumnKey()
   custom[id]=String(rows[+pick.value][j]||'Column '+(j+1)).trim().slice(0,60)
   map[j]=id
  })
  keys=map.filter(Boolean)
  members=[]
  let team='',error=''
  if(!keys.some(k=>['name','zhName','role'].includes(k)))error='Match a name or role column first.'
  if(new Set(keys).size!==keys.length)error='Choose each destination column only once.'
  for(const row of rows.slice(+pick.value+1)){
   const cells=row.filter(Boolean)
   if(!cells.length)continue
   if(/^(disclaimer|confidential\.|enquiries\s|prepared by\s|since version )/i.test(cells[0]))break
   if(cells.length===1&&row[0]&&map.length>1&&(map[0]==='role'||map[0]==='team')&&!map.includes('team')){
    team=row[0];continue
   }
   const m={id:'',role:'',team,imported:true}
   map.forEach((k,j)=>{if(k)m[k]=String(row[j]||'').trim()})
   if(!m.name&&!m.zhName&&!m.role&&!m.zhRole)continue
   m.team||=m.department||'Production Team'
   if(Object.values(m).some(v=>v.length>150)||m.role.length>100)error='One or more values exceed the contact field length. Check the column mapping.'
   members.push(m)
  }
  if(members.length>1000)error='Select a list of up to 1,000 rows.'
  btn.disabled=!!error||!members.length
  $('#sampleRows').innerHTML='<p>'+esc(error||members.length+' rows · '+new Set(members.map(m=>m.team)).size+' sections')+'</p><div class="importScroll"><table><thead><tr>'+['team',...keys.filter(k=>k!=='team')].map(k=>'<th>'+esc(custom[k]||importLabel(k))+'</th>').join('')+'</tr></thead><tbody>'+members.map(m=>'<tr>'+['team',...keys.filter(k=>k!=='team')].map(k=>'<td>'+esc(m[k])+'</td>').join('')+'</tr>').join('')+'</tbody></table></div><p>Check the columns and section assignments. Imported values open as a new, unsaved list.</p>'
 }
 pick.onchange=()=>{
  const headers=rows[+pick.value],width=Math.min(80,Math.max(...rows.map(r=>r.length)))
  const extra=i=>+pick.value===src.header&&i>=src.extraStart
  grid.innerHTML=Array.from({length:width},(_,i)=>'<label>'+esc(headers[i]||'Column '+(i+1))+'<select><option value="">Skip</option><option value="extra" '+(extra(i)||src.app&&headers[i]&&!columnType(headers[i])&&headers[i]!=='Contact form'?'selected':'')+'>Custom column</option>'+importKeys.map(k=>'<option value="'+k+'" '+(!extra(i)&&columnType(headers[i])===k?'selected':'')+'>'+esc(importLabel(k))+'</option>').join('')+'</select></label>').join('')
  grid.onchange=refresh;refresh()
 }
 pick.onchange()
 btn.onclick=()=>{
  dlg.close()
  start({id:crypto.randomUUID(),name:(src.title||title).slice(0,100),members,custom,fields:keys.filter(k=>k!=='team'),dance:!!src.dance,meta:src.meta||{}})
 }
}
function fontCss(a){
 if(!a)return ''
 return (a.font?'font-family:'+a.font+';':'')+(a.size?'font-size:'+a.size+'pt;':'')+
 (a.bold!=null?'font-weight:'+(a.bold?'700':'400')+';':'')+
 (a.italic!=null?'font-style:'+(a.italic?'italic':'normal')+';':'')+
 (a.underline!=null?'text-decoration:'+(a.underline?'underline':'none')+';':'')
}
function templateTools(){
 return '<details id="templateTools"><summary>Excel template · Font and size</summary><div class="fontControls">'+
 '<select aria-label="Format area" id="fontArea">'+Object.entries(styleGroups).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select>'+
 '<select aria-label="Font family" id="family"><option value="">Default font</option>'+fontList.map(f=>'<option>'+f+'</option>').join('')+'</select>'+
 '<select aria-label="Font size" id="fontSize"><option value="">Size</option>'+Array.from({length:29},(_,i)=>'<option value="'+(8+i)+'">'+(8+i)+' pt</option>').join('')+'</select>'+
 '<button data-font="bold" title="Bold" aria-label="Bold"><b>B</b></button><button data-font="italic" title="Italic" aria-label="Italic"><i>I</i></button><button data-font="underline" title="Underline" aria-label="Underline"><u>U</u></button><button id="resetFont">Reset area</button></div><div id="typeSample"></div><div class="tools"><button id="downloadStyle">Download Excel template</button><button id="readStyle">Load template fonts</button><input type="file" id="styleFile" accept=".xlsx" hidden></div><small>Style the title, column headings, team heading and first contact row in the template. Load fonts to reuse those styles without importing any names. Keep the row order and headings.</small></details>'
}
function bindTemplate(){
 const area=$('#fontArea'),family=$('#family'),size=$('#fontSize')
 const headings={title:'Production Team Contact List',team:'Stage Management Team',header:'Name · Contact No. · Email',body:'Stage Manager · 姓名'}
 draft.styles??={}
 function refresh(){
  const a=draft.styles[area.value]||{}
  family.value=a.font||'';size.value=a.size||''
  all('[data-font]').forEach(b=>b.setAttribute('aria-pressed',a[b.dataset.font]??area.value!=='body'))
  const sample=$('#typeSample')
  sample.textContent=headings[area.value]
  sample.style.cssText=fontCss({bold:area.value!=='body',...a})
  $('#liveFonts').textContent=Object.entries({body:'#workspace .worksheet .entry :is(input,select,.namepick,.linked)',team:'#workspace .worksheet .band :is(select,input)',header:'#workspace .worksheet thead th',title:'#workspace .sheettitle :is(strong,input)'}).map(([k,sel])=>sel+'{'+fontCss(draft.styles[k]).replaceAll(';','!important;')+'}').join('')
 }
 $('#templateTools').insertAdjacentHTML('beforeend','<style id="liveFonts"></style>')
 function set(key,value){
  const a=draft.styles[area.value]??={}
  a[key]=value;draft.styles=cleanStyles(draft.styles);refresh()
 }
 area.onchange=refresh
 family.onchange=()=>set('font',family.value)
 size.onchange=()=>set('size',+size.value)
 all('[data-font]').forEach(b=>b.onclick=()=>set(b.dataset.font,b.getAttribute('aria-pressed')!=='true'))
 $('#resetFont').onclick=()=>{delete draft.styles[area.value];refresh()}
 $('#downloadStyle').onclick=()=>downloadTemplate(draft.styles,draft)
 $('#readStyle').onclick=()=>$('#styleFile').click()
 $('#styleFile').onchange=async e=>{
  const f=e.target.files[0]
  if(!f)return
  try{
   if(f.size>10485760)throw Error()
   const styles=await readFonts(await f.arrayBuffer())
   draft.styles=styles;refresh()
  }catch{alert('Use the Excel template downloaded here and keep its original rows and headings.')}
  e.target.value=''
 }
 refresh()
}
async function downloadTemplate(styles,list={}){
 const custom=Object.fromEntries(Object.entries(extraFields(list)).filter(([k])=>chosen(list).includes(k)))
 const l={name:'Production name',revision:1,styles,custom,fields:['role','zhRole','name','zhName','ext','phone','email','notes',...Object.keys(custom)],members:Array.from({length:15},()=>({id:'',team:'Team name'}))}
 try{
  const bytes=await makeXlsx(l)
  saveFile({...l,name:'Editable template'},new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),'xlsx')
 }catch{alert('Could not create the Excel template.')}
}
async function readFonts(bytes){
 const zip=await JSZip.loadAsync(bytes)
 const parse=async file=>{
  const part=zip.file(file)
  if(!part||part._data.uncompressedSize>16000000)throw Error()
  return new DOMParser().parseFromString(await part.async('string'),'application/xml')
 }
 const doc=await parse('xl/worksheets/sheet1.xml'),style=await parse('xl/styles.xml')
 const tags=(n,k)=>Array.from(n.getElementsByTagNameNS('*',k))
 const fonts=tags(style,'fonts')[0].children,xfs=tags(style,'cellXfs')[0].children
 const rows=tags(doc,'row')
 const cells=i=>tags(rows[i],'c')
 const book=await excelSource(bytes),sheet=await book.read(0)
 if(sheet.header!==3||sheet.rows[0]?.[0]!==org||sheet.rows[3]?.[0]!=='Title'||sheet.rows[3]?.[2]!=='Name'||cells(5).length<1)throw Error()
 const out={}
 for(const [k,i] of Object.entries({title:2,header:3,team:4,body:5})){
  const font=fonts[+xfs[+cells(i)[0].getAttribute('s')].getAttribute('fontId')]
  const val=t=>tags(font,t)[0]?.getAttribute('val')
  const yes=t=>tags(font,t).length>0&&!['0','false','none'].includes(val(t))
  out[k]={font:val('name'),size:Math.round(+val('sz')),bold:yes('b'),italic:yes('i'),underline:yes('u')}
 }
 return cleanStyles(out)
}
