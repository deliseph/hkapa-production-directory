const org='The Hong Kong Academy for Performing Arts'
const confidential='Confidential. For the intended production team only. Please do not redistribute.'
function rowsFor(l){
 const teams=new Map(),keys=chosen(l)
 for(const m of l.members){
  const p=peopleBy(m.id),team=m.team?.trim()||'Production Team'
  if(!teams.has(team))teams.set(team,[])
  const values=keys.map(k=>m.snapshot?.[k]??cellValue(m,k))
  const ink={...m.ink}
  if(!l.hideChanges)for(const k of m.changes||[])ink[k]=changeInk(l,ink[k])
  teams.get(team).push({values,ink,changed:m.changed,link:m.snapshot?m.link:keys.includes('form')&&!m.form?.trim()&&p?.contact?'https://www.hkapa.edu'+p.contact:''})
 }
 return teams
}
function sheetRows(l){
 const meta=l.meta||{},keys=chosen(l),result=[]
 const band=(type,value,key)=>{
  const mark=!l.hideChanges&&(key===true||l.diff?.headers.includes(key))
  if(value)result.push({type,values:[value],ink:mark?{[keys[0]]:changeInk(l)}:undefined})
 }
 band(1,org);if(meta.performance)band(2,l.name,'name')
 band(3,meta.performance||l.name,meta.performance?'performance':'name');band(4,meta.when,'when')
 band(5,'Production Team Contact List'+' · Version '+(l.revision||1)+(meta.version?' · Label: '+meta.version:''),'version')
 band(6,meta.notice,'notice')
 result.push({type:7,ink:l.hideChanges?{}:Object.fromEntries((l.diff?.columns||[]).map(k=>[k,changeInk(l)])),values:keys.map(k=>heading(l,k))})
 for(const [team,rows] of rowsFor(l)){
  band(8,team,rows.some(r=>r.ink.team))
  rows.forEach(row=>result.push({...row,type:row.changed?10:9}))
 }
 band(11,l.dance?'Disclaimer: This contact list contains confidential information. It is intended for the persons to whom it was originally addressed. Further dissemination of such information is prohibited.':confidential)
 if(l.dance||meta.enquiries)band(12,'Enquiries    '+(meta.enquiries||''),'enquiries')
 if(!l.dance&&l.members.some(m=>m.changed))band(12,'Changes are highlighted in blue.')
 for(const k of ['remarks','prepared','updated','date'])if(l.dance||meta[k])band(12,(k==='date'?'Date':metaFields[k])+'    '+(k==='remarks'&&meta[k]==='1. All changes are highlighted in BLUE'&&l.diff?(l.hideChanges?'':l.changeText?'1. Changes are shown in coloured text.':'1. Changes are highlighted in yellow.'):meta[k]||''),k)
 if(l.diff)band(12,changeSummary(l))
 return result
}
function table(l,subset=null){
 if(l.dance&&!subset){
 const rows=sheetRows(l),head=rows.slice(0,rows.findIndex(r=>r.type===7)+1)
 const pages=[[]]
 for(const r of rows.slice(head.length)){
 if(r.type===8&&dancePages.slice(1).some(p=>Object.keys(p)[0]===r.values[0])&&pages.at(-1).length)pages.push([])
 pages.at(-1).push(r)
 }
 return pages.map((r,i)=>table(l,head.concat(r)).replace('</table></div>','</table><div class="pageno">Page '+(i+1)+' of '+pages.length+'</div></div>')).join('')
 }
 const keys=chosen(l),widths=keys.map(k=>fields[k]?.[1]||24),sum=widths.reduce((n,w)=>n+w,0)
 const records=subset||sheetRows(l),plan=l.dance?mergePlan(records,keys):new Map()
 const rows=records.map(({type,values,link,ink},i)=>{
 const tag=type===7?'th':'td',body=values.map((v,j)=>{
 const span=plan.get(i+','+j);if(span===null)return ''
 let val=esc(type===7&&keys[j]==='ext'?'Ext.':v),key=keys[j]
 if([9,10].includes(type)&&v){
 val=paintedText(v,ink?.[key])
 const href=key==='form'?link:key==='email'?'mailto:'+v:key==='phone'?'tel:'+v:''
 if(href)val='<a target="_blank" rel="noopener" href="'+esc(href)+'">'+val+'</a>'
 }
 const css=fontCss(l.styles?.[fontGroup(type)])+inkStyle(ink?.[key])
 return '<'+tag+(css?' style="'+css+'"':'')+(span?' colspan="'+span.w+'" rowspan="'+span.h+'"':'')+(values.length===1?' colspan="'+keys.length+'"':'')+'>'+val+'</'+tag+'>'
 }).join('')
 return '<tr class="t'+type+(type===8&&dancePages.slice(1).some(p=>Object.keys(p)[0]===values[0])?' splitpage':'')+'">'+body+'</tr>'+(type===7?'</thead><tbody>':'')
 }).join('')
 return '<div class="paper '+(l.dance?'dancepaper':'')+'"><table class="roster" style="min-width:'+Math.max(520,sum*6)+'px"><colgroup>'+widths.map(w=>'<col style="width:'+(100*w/sum)+'%">').join('')+'</colgroup><thead>'+rows+'</tbody></table></div>'
}
function options(l){
 const keys=chosen(l)
 return '<fieldset><legend>Information to include</legend><div class="tools"><button data-preset="pdf">Dance 1 format</button><button data-preset="all">Select all</button><button data-preset="none">Name only</button></div><div class="choices">'+columnKeys(l).map(k=>'<label><input type="checkbox" data-field="'+k+'" '+(keys.includes(k)?'checked ':'')+(k==='name'?'disabled':'')+'>'+esc(fields[k]?.[2]||heading(l,k))+'</label>').join('')+'</div>'+manageColumns(l)+'<small>Applies to the saved list, shared link, Excel, CSV and print. Name is always included.</small></fieldset><details class="metadata" '+(l.meta&&Object.values(l.meta).some(Boolean)?'open':'')+'><summary>Notices and credits</summary><div class="gridinput">'+Object.entries(metaFields).slice(3).map(([k,v])=>'<label>'+v+'<input data-meta="'+k+'" maxlength="400" value="'+esc(l.meta?.[k])+'"></label>').join('')+'</div></details>'
}
const blankRow=(team='')=>({id:'',role:'',team})
function members(l){
 const keys=chosen(l),groups=new Map()
 l.members.forEach((m,i)=>{const t=m.team||'';if(!groups.has(t))groups.set(t,[]);groups.get(t).push(i)})
 const cell=(m,i,p,k)=>{
 if(k==='name'&&!m.id)return '<div class="importName"><input data-key="name" placeholder="Type name" data-index="'+i+'" maxlength="150" aria-label="Name row '+(i+1)+'" value="'+esc(m.name)+'"><button data-person="'+i+'" title="Select from directory" aria-label="Select from directory">'+icon('Users')+'</button></div>'+(admin?'<button class="savePerson" data-directory-row="'+i+'" '+(m.name||m.zhName?'':'hidden')+'>+ Add to directory</button>':'')
 if(k==='name')return '<div class="importName namepick"><input data-key="name" data-index="'+i+'" maxlength="150" aria-label="Name row '+(i+1)+'" placeholder="'+esc(p?.name||'Contact removed')+'" value="'+esc(m.name||p?.name)+'"><button data-person="'+i+'" title="Select from directory" aria-label="Select from directory">'+icon('Users')+'</button></div>'
 if(k==='role'||k==='zhRole')return rolePicker(k,m,i,l,p)
 return '<input data-index="'+i+'" data-key="'+k+'" aria-label="'+esc(heading(l,k))+' row '+(i+1)+'" maxlength="150" placeholder="'+esc(k==='form'&&p?.contact?label(p):p?.[k])+'" value="'+esc(m[k])+'">'
 }
 const headings=keys.map(k=>'<th scope="col">'+esc(heading(l,k))+'</th>').join('')
 const widths=keys.map(k=>({role:205,zhRole:144,name:205,zhName:100,ext:64,phone:130,email:200,form:124}[k]||150))
 let n=0
 const bands=Array.from(groups,([team,indices])=>{
 const first=indices[0]
 return '<tr class="band"><td colspan="'+(keys.length+2)+'"><div class="row">'+rolePicker('team',l.members[first],first,l)+'<button class="blue" data-add="'+first+'">'+icon('Plus')+'Add row</button></div></td></tr>'+indices.map(i=>{
 const m=l.members[i],p=peopleBy(m.id)
 return '<tr class="entry '+(m.changed?'changed':'')+'" data-row="'+i+'"><th scope="row"><div class="rownum">'+(++n)+'<button class="blue" data-bulk="'+i+'" title="Add rows with this role" aria-label="Add rows with the role in row '+n+'">'+icon('Plus')+' Rows</button></div></th>'+keys.map(k=>'<td data-col="'+k+'">'+cell(m,i,p,k)+'</td>').join('')+'<td><div class="rowactions"><input title="Highlight changes in blue" aria-label="Highlight row '+n+'" type="checkbox" data-highlight="'+i+'" '+(m.changed?'checked':'')+'><button aria-label="Add another role" title="Add another role" data-repeat="'+i+'">'+icon('Copy')+'</button><button title="Remove row" aria-label="Remove row '+n+'" data-remove="'+i+'">'+icon('X')+'</button></div></td></tr>'
 }).join('')
 }).join('')
 return '<div class="sheet-scroll"><table class="worksheet" style="min-width:'+Math.max(530,widths.reduce((a,b)=>a+b,192))+'px"><colgroup><col style="width:100px">'+widths.map(w=>'<col style="width:'+w+'px">').join('')+'<col style="width:92px"></colgroup><thead><tr><th>Row</th>'+headings+'<th>Actions</th></tr></thead><tbody>'+bands+'</tbody></table></div>'
}
function pickPerson(i){
 show('<h2>Select a person</h2><input id="lookup" type="search" placeholder="Search name, school or position" aria-label="Search contacts"><div id="matches"></div>')
 const search=$('#lookup'),box=$('#matches')
 search.oninput=()=>{
 const terms=norm(search.value.trim()).split(/\s+/)
 const matches=data.filter(p=>{const s=norm([p.name,p.original,p.position,p.department,p.major,p.year,p.zhName,p.zhRole,p.designation,p.unit,p.ext,p.email].join(' '));return terms.every(t=>s.includes(t))}).sort((a,b)=>a.name.localeCompare(b.name))
 box.innerHTML=matches.map(p=>'<button data-choice="'+esc(p.id)+'">'+esc(p.name)+' '+esc(p.zhName)+'<small>'+esc(p.position)+' · '+esc(p.department)+'</small></button>').join('')||'No matches'
 box.scrollTop=0
 }
 search.oninput();search.focus()
 box.onclick=e=>{
 const b=e.target.closest('button');if(!b)return
 const m=draft.members[i]
 assignPerson(m,b.dataset.choice);dlg.close();review();focusRow(i)
 }
}
function focusRow(i){const b=$('[data-key="name"][data-index="'+i+'"]');b?.focus();b?.scrollIntoView({block:'nearest',inline:'nearest'})}
function moreRoleRows(i){
 const source=draft.members[i],person=peopleBy(source.id)
 const role=source.role?.trim()||person?.position||''
 const zhRole=source.zhRole?.trim()||(!source.role&&person?.zhRole)||''
 const available=1000-draft.members.length
 if(available<1){show('<h2>List is full</h2><p>A production list can contain up to 1,000 rows.</p>');return}
 if(!role&&!zhRole){
  show('<h2>Select a role first</h2><p>Choose a production role in this row before adding matching rows.</p><button class="primary" id="chooseRole">Choose role</button>')
  $('#chooseRole').onclick=()=>{dlg.close();if(!chosen(draft).some(k=>k==='role'||k==='zhRole')){draft.fields=[...chosen(draft),'role'];review()}
   $('[data-row="'+i+'"] [data-picker]').focus()}
  return
 }
 show('<form id="bulkRows"><h2>Add rows for this role</h2><div class="roleSummary"><strong>'+esc([role,zhRole].filter(Boolean).join(' · '))+'</strong><small>'+esc(source.team||'Production Team')+'</small></div><label>Additional rows<input id="quantity" type="number" inputmode="numeric" min="1" max="'+available+'" step="1" required value="1"></label><p>The original row stays in place. New rows will have blank names and contact details.</p><button class="primary" type="submit">Add rows</button></form>')
 const quantity=$('#quantity')
 quantity.focus();quantity.select()
 $('#bulkRows').onsubmit=e=>{
  e.preventDefault()
  const count=quantity.valueAsNumber
  if(!Number.isInteger(count)||count<1||count>available)return quantity.reportValidity()
  const team=source.team||'Production Team'
  if(!source.team)source.team=team
  source.auto=false
  draft.members.splice(i+1,0,...Array.from({length:count},()=>({id:'',team,role,zhRole,auto:false})))
  dlg.close();review();focusRow(i+1)
 }
}
function setupGrid(){
 all('[data-bulk]').forEach(b=>b.onclick=()=>moreRoleRows(+b.dataset.bulk))
 $('#deptAdd').onchange=e=>newDepartment(e.target.value)
 if($('#dancePreset'))$('#dancePreset').onclick=()=>{applyDance();review()}

 all('[data-directory-row]').forEach(b=>b.onclick=()=>directoryFromRow(+b.dataset.directoryRow))
 all('[data-person]').forEach(b=>b.onclick=()=>pickPerson(+b.dataset.person))
 all('[data-add]').forEach(b=>b.onclick=()=>{const parent=draft.members[b.dataset.add];draft.members.push({...blankRow(parent.team),auto:parent.auto});review();focusRow(draft.members.length-1)})
 $('#section').onclick=()=>{
 let n=1,team;do{team='Section '+n++}while(draft.members.some(m=>m.team===team))
 draft.members.push(blankRow(team));review();const b=$('[data-key="team"][data-index="'+(draft.members.length-1)+'"]');b.focus();b.scrollIntoView({block:'center',inline:'nearest'})
 }
 all('[data-remove]').forEach(b=>b.onclick=()=>{draft.members.splice(+b.dataset.remove,1);review()})
 all('[data-highlight]').forEach(el=>el.onchange=()=>{draft.members[el.dataset.highlight].changed=el.checked;el.closest('tr').classList.toggle('changed',el.checked)})
 all('[data-repeat]').forEach(el=>el.onclick=()=>{const i=Number(el.dataset.repeat);draft.members.splice(i+1,0,{...draft.members[i],rowId:undefined,ink:{},role:'',zhRole:''});review();focusRow(i+1)})
 all('.entry input:not([type=checkbox])').forEach(el=>el.onkeydown=e=>{
 if(e.isComposing||!['Enter','ArrowUp','ArrowDown'].includes(e.key))return
 const cells=all('.entry [data-key="'+el.dataset.key+'"]').filter(c=>!c.hidden)
 const next=cells[cells.indexOf(el)+(e.key==='ArrowUp'||e.shiftKey?-1:1)]
 if(next){e.preventDefault();next.focus();next.select()}
 })
}
function review(){
 const keep=reviewing,scroll=window.scrollY,old=$('.sheet-scroll'),x=old?.scrollLeft||0,y=old?.scrollTop||0,settings=$('#settings')?.open,credits=$('.metadata')?.open
 if(!draft.members.length)draft.members.push(blankRow())
 selecting=false;reviewing=true;view=null;page(true)
 const meta=(k,ph)=>'<input aria-label="'+metaFields[k]+'" data-meta="'+k+'" maxlength="400" placeholder="'+ph+'" value="'+esc(draft.meta?.[k])+'">'
 const count=draft.members.filter(m=>m.id||m.name||m.zhName).length
 space.innerHTML='<div class="row heading"><h1>Production contact list</h1><button class="blue" id="addColumn">'+icon('Plus')+'Add column</button><button class="blue" id="more">'+icon('Users')+'Select from directory</button></div><p>Type directly in any cell or use the arrows and people icons to choose entries. Edits here apply only to this list. '+(admin?'Use Add to directory to save a new person for other lists. ':'')+'Use + Rows to repeat a role. '+(draft.dance?'The template keeps each assignment in its original section.':'Different departments open separate sections automatically. Manual team names stay in place.')+''+(draft.share?' Only finished versions appear on your shared link.':'')+'</p>'+departmentTools()+'<details id="settings"><summary>Choose columns · '+chosen(draft).length+' selected</summary>'+options(draft)+'</details>'+templateTools()+'<div class="sheetcard"><div class="sheettitle"><strong>'+org+'</strong><input id="production" aria-label="Production name" maxlength="100" placeholder="Enter production name" value="'+esc(draft.name)+'">'+meta('performance','Performance title')+meta('when','Performance date and venue')+'<div>Production Team Contact List · '+(draft.revision?'Draft based on version '+draft.revision:'New draft')+' '+meta('version','Optional label')+'</div></div>'+inkBar+members(draft)+'<div class="row sheetfoot"><button class="blue" id="section">'+icon('Plus')+'Add section</button><small>Tick a row to highlight it in blue.</small></div></div><div class="actions row savebar"><strong>'+count+' of '+draft.members.length+' assigned</strong><button class="push" id="cancel">Close</button><button id="saveDraft" class="blue">Save draft</button><button id="save"  class="primary">Save version '+((draft.revision||0)+1)+'</button></div>'
 $('#production').oninput=e=>draft.name=e.target.value
 $('#settings').open=!!settings;$('.metadata').open=!!credits
 setupEditor();setupGrid();bindInk();bindTemplate()
 $('#more').onclick=()=>switchView(false);$('#cancel').onclick=cancel
 $('.savebar').insertAdjacentHTML('beforeend','<small id="draftStatus" role="status">'+(draft.stamp?'Private draft saved · '+savedDate(draft):'Save draft keeps edits private without creating a version.')+'</small>')
 $('#saveDraft').onclick=saveDraft
 $('#save').onclick=async()=>{
 if(!draft.name.trim()){$('#production').focus();$('#production').setCustomValidity('Enter a production name.');$('#production').reportValidity();$('#production').setCustomValidity('');return}
 const keepRow=m=>m.id||m.name?.trim()||m.zhName?.trim()||m.role?.trim()||m.zhRole?.trim()
 const missing=draft.members.findIndex(m=>!keepRow(m)&&[...memberKeys,...Object.keys(extraFields(draft))].some(k=>k!=='team'&&m[k]))
 if(!draft.dance&&(missing!==-1||!draft.members.some(keepRow))){const i=missing===-1?0:missing;focusRow(i);pickPerson(i);return}
 const btn=$('#save');btn.disabled=true
 await sync({action:'saveList',list:{...draft,members:draft.dance?draft.members:draft.members.filter(keepRow)}});btn.disabled=false
 }
 if(keep){window.scrollTo(0,scroll);$('.sheet-scroll').scrollLeft=x;$('.sheet-scroll').scrollTop=y}
}
function setupEditor(){
 $('#addColumn').onclick=()=>editColumn()
 all('[data-column-edit]').forEach(b=>b.onclick=()=>editColumn(b.dataset.columnEdit))
 bindRoles()
 all('[data-preset]').forEach(btn=>btn.onclick=()=>{if(btn.dataset.preset==='pdf')applyDance();else draft.fields=btn.dataset.preset==='all'?columnKeys(draft):['name'];review()})
 all('[data-meta]').forEach(el=>el.oninput=()=>{draft.meta??={};draft.meta[el.dataset.meta]=el.value})
 all('[data-field]').forEach(el=>el.onchange=()=>{draft.fields=all('[data-field]:checked').map(b=>b.dataset.field);review()})
 all('[data-key]').forEach(el=>{
 if(roleKeys.includes(el.dataset.key))return
 el.oninput=()=>{
  const m=draft.members[el.dataset.index]
  m[el.dataset.key]=el.value
  if(el.dataset.key==='name'||el.dataset.key==='zhName'){
   const btn=el.closest('tr').querySelector('[data-directory-row]')
   if(btn)btn.hidden=!(m.name?.trim()||m.zhName?.trim())
   $('.savebar strong').textContent=draft.members.filter(r=>r.id||r.name?.trim()||r.zhName?.trim()).length+' of '+draft.members.length+' assigned'
  }
 }
 })
}
function downloadList(l){
 const keys=chosen(l),cells=[['Production','Version','Team',...keys.map(k=>heading(l,k))]]
 for(const [team,rows] of rowsFor(l))for(const row of rows)cells.push([l.name,'Version '+(l.revision||1),team,...row.values.map((v,j)=>keys[j]==='form'&&row.link?row.link:v)])
 const quote=v=>{let s=String(v||'');if(/^\s*[=+@-]/.test(s)&&!/^\+852 [0-9 ]+$/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}
 saveFile(l,new Blob(['\ufeff'+cells.map(r=>r.map(quote).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}),'csv')
}
function saveFile(l,blob,ext){
 const a=document.createElement('a');a.download=(l.name+' - Version '+(l.revision||1)+' - Production Team Contact List'+(l.meta?.version?' ('+l.meta.version+')':'')).replace(/[\\/:*?"<>|]/g,'-').slice(0,165)+'.'+ext
 a.href=URL.createObjectURL(blob);document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
async function makeXlsx(l){
 const zip=await JSZip.loadAsync(xlsxTemplate,{base64:true}),part='xl/worksheets/sheet1.xml'
 const template=await zip.file(part).async('string'),keys=chosen(l),rows=sheetRows(l)
 const palette=await excelInk(zip)
 const col=i=>{let s='';for(let n=i+1;n;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s},end=col(keys.length-1)
 const xml=s=>String(s??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const widths=keys.map(k=>fields[k]?.[1]||24),sum=widths.reduce((a,b)=>a+b,0)
 if(sum<88)widths[keys.indexOf('name')]+=88-sum
 const cols=widths.map((w,i)=>'<x:col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join('')
 const plan=l.dance?mergePlan(rows,keys):new Map(),breaks=[]
 const merges=[],links=[],rels=[],head=rows.findIndex(r=>r.type===7)+1
 const styles=Array.from({length:13},(_,i)=>template.match(new RegExp('<x:c r="A'+i+'" s="(\\d+)"'))?.[1])
 const lines=(text,w)=>String(text).split('\n').reduce((acc,v)=>acc+Math.max(1,Math.ceil(Array.from(v).reduce((a,c)=>a+(c.codePointAt(0)>255?2:1),0)/Math.max(3,w*.85-1))),0)
 const body=rows.map(({type,values,link,ink},i)=>{
 const n=i+1,span=![7,9,10].includes(type),height=[0,20,19,32,20,27,22,25,23,23,23,22,21][type]
 if(span&&keys.length>1)merges.push('<x:mergeCell ref="A'+n+':'+end+n+'"/>')
 if(l.dance&&type===8&&dancePages.slice(1).some(p=>Object.keys(p)[0]===values[0]))breaks.push(n-1)
 const ht=Math.max((l.styles?.[fontGroup(type)]?.size||0)*1.6,l.dance&&type>=7?19:height)+Math.max(...values.map((v,j)=>lines(v,span?Math.max(sum,88)*(type===3?.55:1):widths[j])-1))*(type===3?24:16)
 return '<x:row r="'+n+'" ht="'+Math.min(ht,409)+'" customHeight="1">'+keys.map((k,j)=>{
 const ref=col(j)+n,merge=plan.get(i+','+j)
 if(merge)merges.push('<x:mergeCell ref="'+ref+':'+col(j+merge.w-1)+(n+merge.h-1)+'"/>')
 const v=merge===null?'':type===7&&k==='ext'?'Ext.':values[j]||'',style=type===8&&j>0?(j===keys.length-1?26:25):styles[type]
 if(link&&k==='form'&&/^https:\/\/www\.hkapa\.edu\//.test(link)){
 const id='rId'+(links.length+1)
 links.push('<x:hyperlink ref="'+ref+'" r:id="'+id+'"/>')
 rels.push('<Relationship Id="'+id+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="'+xml(link)+'" TargetMode="External"/>')
 }
 return '<x:c r="'+ref+'" s="'+palette.style(style,ink?.[k],l.styles?.[fontGroup(type)])+'" t="inlineStr"><x:is>'+palette.text(v,ink?.[k],xml)+'</x:is></x:c>'
 }).join('')+'</x:row>'
 }).join('')
 palette.finish()
 const start=template.split('<x:sheetViews>')[0].replace('<x:worksheet ','<x:worksheet xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ')
 zip.file(part,start+'<x:sheetPr><x:pageSetUpPr fitToPage="1"/></x:sheetPr><x:sheetViews><x:sheetView workbookViewId="0" showGridLines="0"><x:pane ySplit="'+head+'" topLeftCell="A'+(head+1)+'" activePane="bottomLeft" state="frozen"/></x:sheetView></x:sheetViews><x:cols>'+cols+'</x:cols><x:sheetData>'+body+'</x:sheetData>'+(merges.length?'<x:mergeCells count="'+merges.length+'">'+merges.join('')+'</x:mergeCells>':'')+(links.length?'<x:hyperlinks>'+links.join('')+'</x:hyperlinks>':'')+'<x:printOptions horizontalCentered="1"/><x:pageMargins left="0.3" right="0.3" top="0.35" bottom="0.45" header="0.15" footer="0.2"/><x:pageSetup paperSize="9" orientation="'+(sum>192?'landscape':'portrait')+'" fitToWidth="1" fitToHeight="0"/><x:headerFooter><x:oddFooter>&amp;RPage &amp;P of &amp;N</x:oddFooter></x:headerFooter>'+(breaks.length?'<x:rowBreaks count="'+breaks.length+'" manualBreakCount="'+breaks.length+'">'+breaks.map(n=>'<x:brk id="'+n+'" max="16383" man="1"/>').join('')+'</x:rowBreaks>':'')+'</x:worksheet>')
 if(rels.length)zip.file('xl/worksheets/_rels/sheet1.xml.rels','<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+rels.join('')+'</Relationships>')
 const book=await zip.file('xl/workbook.xml').async('string')
 const extraCount=keys.filter(k=>l.custom?.[k]).length
 const extraName=extraCount?'<x:definedName name="_HKAPA_EXTRA_COLUMNS" hidden="1">'+extraCount+'</x:definedName>':''
 zip.file('xl/workbook.xml',book.replace('</x:workbook>','<x:definedNames><x:definedName name="_xlnm.Print_Titles" localSheetId="0">Contacts!$1:$'+head+'</x:definedName>'+extraName+'</x:definedNames></x:workbook>'))
 return zip.generateAsync({type:'uint8array',compression:'DEFLATE'})
}
async function exportExcel(l){
 const btn=$('#excel');btn.disabled=true
 try{saveFile(l,new Blob([await makeXlsx(l)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),'xlsx')}
 catch(err){console.error(err);alert('Unable to export Excel. Please retry.')}
 finally{btn.disabled=false}
}

function changeInk(l,manual){
 if(!l.changeText)return ['#123cb0','#ffef9c',manual?.[2]||{}]
 // Keep custom fills and let the selected text colour take precedence until hidden.
 const words=Object.fromEntries(Object.entries(manual?.[2]||{}).map(([i,p])=>[i,[l.changeText,p[1]]]))
 return [l.changeText,manual?.[1]||'',words]
}
function bindChangeStyle(display){
 const check=$('#changes'),mode=$('#changeStyle'),picker=$('#changeColour')
 if(!check)return
 const key='hkapa.changeStyle'
 try{
  const pref=JSON.parse(localStorage.getItem(key))
  if(pref?.text)mode.value='text'
  if(/^#[a-f0-9]{6}$/i.test(pref?.colour))picker.value=pref.colour
 }catch{}
 function update(){
  const text=mode.value==='text'
  display.hideChanges=!check.checked
  display.changeText=text?picker.value:null
  picker.hidden=!text
  picker.disabled=mode.disabled=!check.checked
  $('#versionSheet').innerHTML=table(display)
  try{localStorage.setItem(key,JSON.stringify({text,colour:picker.value}))}catch{}
 }
 check.onchange=mode.onchange=picker.onchange=update
 update()
}
function changeSummary(l){
 const {added,edited,removed,headers,removedFields}=l.diff
 const details=[added+' added',edited+' edited',removed+' removed']
 if(l.diff.columns?.length)details.push(l.diff.columns.length+' column headings added or changed')
 if(removedFields)details.push(removedFields+' columns removed')
 if(headers.length)details.push(headers.map(k=>metaFields[k]||'Production name').join(', ')+' updated')
 return 'Since version '+(l.revision-1)+' · '+details.join(' · ')
}
function savedDate(l){
 return l.savedAt?new Date(l.savedAt).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short'}):'Original list'
}
function versionBar(l,readonly,latest){
 return '<div class="versions"><div><strong>Version '+l.revision+'</strong> · '+savedDate(l)+(l.diff?'<small>'+esc(changeSummary(l))+'</small>':'')+'</div>'+
 (l.diff?'<div class="changeControls"><label><input id="changes" type="checkbox" checked> Highlight changes</label><select id="changeStyle" aria-label="Change display style"><option value="fill">Cell highlight</option><option value="text">Text colour</option></select><input id="changeColour" type="color" aria-label="Text colour for changes" title="Text colour for changes" value="#123cb0" hidden></div>':'')+
 (latest?'<button class="blue" id="latest">Back to latest</button>':'')+
 (!readonly||latest?'<button id="history">Version history</button>':'')+'</div>'
}
async function historyPicker(current,selected){
 const path='/api?history='+current.id
 async function get(suffix){
  const res=await fetch(path+suffix)
  if(!res.ok)throw Error()
  return res.json()
 }
 const failed=()=>show('<h2>History unavailable</h2><p>Reload the list and try again.</p>')
 try{
  const versions=[current,...(await get('')).filter(v=>v.revision<current.revision)]
  show('<h2>Version history</h2><p>'+esc(current.name)+'</p>'+versions.map(v=>'<button class="panel" data-version="'+v.revision+'"><span>Version '+v.revision+(v===current?' · Latest':'')+'<small>'+savedDate(v)+'</small></span><span class="push blue">'+(v.revision===selected?'Viewing':'Open')+'</span></button>').join(''))
  all('[data-version]').forEach(b=>b.onclick=async()=>{
   try{
    const n=+b.dataset.version
    const past=n===current.revision?null:await get('&revision='+n)
    dlg.close()
    if(past)detail(past,true,current)
    else detail(current)
   }catch{failed()}
  })
 }catch{failed()}
}
function draftPanels(){
 if(!drafts.length)return ''
 return '<h2>Private drafts</h2>'+drafts.map(d=>'<div class="draftLine"><button class="panel" data-resume="'+d.id+'">'+icon('Pencil')+'<span>'+esc(d.name||'Untitled production')+'<small>'+savedDate(d)+(d.revision?' · Based on version '+d.revision:' · No versions yet')+'</small></span><span class="push blue">Resume draft</span></button><button data-discard="'+d.id+'" aria-label="Discard draft" title="Discard draft">'+icon('Trash2')+'</button></div>').join('')+(lists.length?'<h2>Saved versions</h2>':'')
}
async function draftRequest(action,list){
 const r=await fetch('/api',{method:'POST',headers:{'x-directory':'edit','Content-Type':'application/json'},body:JSON.stringify({action,list})})
 if(r.status===409)throw Error('This draft or list has changed in another tab. Copy unsaved edits before reloading.')
 if(!r.ok)throw Error('Could not update the draft. Please try again.')
 return r.json()
}
async function saveDraft(){
 const target=draft,btn=$('#saveDraft'),save=$('#save'),status=$('#draftStatus')
 btn.disabled=save.disabled=true
 status.textContent='Saving draft…'
 try{
  const result=await draftRequest('saveDraft',target)
  drafts=[result,...drafts.filter(d=>d.id!==result.id)]
  target.stamp=result.stamp
  target.savedAt=result.savedAt
  status.textContent='Private draft saved · '+savedDate(result)+' · No version created'
 }catch(e){alert(e.message);status.textContent='Draft not saved'}
 finally{btn.disabled=save.disabled=false}
}
function discardDraft(d){
 show('<h2>Discard private draft?</h2><p>Saved versions will remain available.</p><button class="primary" id="discard">Discard draft</button>')
 $('#discard').onclick=async()=>{
  try{
   await draftRequest('discardDraft',d)
   drafts=drafts.filter(item=>item.id!==d.id)
   dlg.close()
   indexPage()
  }catch(e){alert(e.message)}
 }
}

function manageColumns(l){
 const items=Object.entries(extraFields(l))
 return '<div class="customColumns">'+items.map(([id,label])=>'<button data-column-edit="'+id+'">'+icon('Pencil')+esc(label)+'</button>').join('')+'<button class="blue" data-column-edit="">'+icon('Plus')+'Add column</button></div>'
}
function newColumnKey(){return 'c_'+crypto.randomUUID().replaceAll('-','').slice(0,12)}
function editColumn(id){
 const editing=!!id
 show('<form id="columnForm"><h2>'+(editing?'Edit column':'Add column')+'</h2><label>Column heading<input id="columnName" required maxlength="60" placeholder="e.g. Call time, Dressing room" value="'+esc(draft.custom?.[id])+'"></label><p>'+(editing?'Renaming keeps the existing values. Uncheck the column under Choose columns to hide it.':'The new column will appear on the right for every team in this list.')+'</p><div class="tools"><button class="primary" type="submit">'+(editing?'Rename':'Add column')+'</button>'+(editing?'<button type="button" id="removeColumn">Remove column</button>':'')+'</div></form>')
 const input=$('#columnName')
 input.focus();input.select()
 input.oninput=()=>input.setCustomValidity('')
 $('#columnForm').onsubmit=e=>{
  e.preventDefault()
  const label=input.value.trim()
  if(!label||columnKeys(draft).some(k=>k!==id&&heading(draft,k).toLowerCase()===label.toLowerCase())){
   input.setCustomValidity(label?'This heading is already in use.':'Enter a heading.');input.reportValidity();return
  }
  const key=id||newColumnKey()
  if(!editing)draft.fields=[...chosen(draft),key]
  draft.custom??={}
  draft.custom[key]=label
  dlg.close();review()
  if(!editing){
   const scroller=$('.sheet-scroll')
   scroller.scrollLeft=scroller.scrollWidth
   $('[data-key="'+key+'"]')?.focus()
  }
 }
 if(editing)$('#removeColumn').onclick=()=>{
  show('<h2>Remove '+esc(draft.custom[id])+'?</h2><p>This removes the column and its values from this edit. Earlier versions will keep their values.</p><button id="confirmColumn" class="primary">Remove column</button>')
  $('#confirmColumn').onclick=()=>{
   delete draft.custom[id]
   draft.fields=chosen(draft)
   for(const m of draft.members){delete m[id];if(m.ink)delete m.ink[id]}
   dlg.close();review()
  }
 }
}

function directoryFromRow(i){
 if(!admin)return
 const m=draft.members[i]
 const keys=['name','zhName','position','department','major','year','email','phone','ext','office']
 const contact=Object.fromEntries(keys.map(k=>[k,m[k]||'']))
 contact.name||=contact.zhName
 const link=p=>{
  for(const k of keys)delete m[k]
  m.id=p.id
  if(!m.team&&!draft.dance){m.team=autoTeam(p);m.auto=true}
  dlg.close();review();focusRow(i)
 }
 const same=(a,b)=>!!a?.trim()&&norm(a.trim())===norm((b||'').trim())
 const number=s=>(s||'').replace(/\D/g,'').replace(/^852(?=\d{8}$)/,'')
 let duplicate=false
 function check(v){
  const matches=data.filter(p=>same(v.name,p.name)||same(v.zhName,p.zhName)||same(v.email,p.email)||same(number(v.phone),number(p.phone))||same(v.ext,p.ext))
  duplicate=matches.some(p=>same(v.name,p.name)&&(same(v.email,p.email)||same(number(v.phone),number(p.phone))||same(v.ext,p.ext)))
  const box=$('#possibleMatches')
  box.innerHTML=matches.length?'<strong>'+(duplicate?'Already in the directory':'Possible matches')+'</strong><p>Use an existing entry to replace the row’s personal details. The production role and list notes stay in place.</p>'+matches.map(p=>'<button type="button" data-existing="'+esc(p.id)+'"><span>'+esc(p.name)+' · '+esc(p.department)+'<small>'+esc([p.email,p.phone,p.ext].filter(Boolean).join(' · '))+'</small></span>Use existing</button>').join(''):''
  all('[data-existing]').forEach(b=>b.onclick=()=>link(peopleBy(b.dataset.existing)))
  $('#contactForm .primary').disabled=duplicate
 }
 edit(contact,{check,save(p){
  check(p)
  if(!duplicate)return sync({action:'addFromList',person:p},()=>link(p))
 }})
}
