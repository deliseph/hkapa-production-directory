const fields={
 role:['Title',32,'Production role'],zhRole:['職銜',24,'Chinese title'],name:['Name',25,'Name'],zhName:['中文姓名',14,'Chinese name'],ext:['Ext',9,'Extension'],phone:['Contact No.',20,'Phone'],email:['E-mail Address',36,'Email'],form:['Contact form',22,'HKAPA contact form'],department:['Department',28],position:['Directory position',35],major:['Major',19],year:['Study year',14],office:['Office',20],notes:['Remarks',26]
}
const metaFields={performance:'Performance title',version:'Optional label',when:'Date and venue',notice:'Header notice',prepared:'Prepared by',updated:'Updated by',date:'Revision date',remarks:'Remarks',enquiries:'Enquiries'}
const defaults=['role','zhRole','name','zhName','ext','phone','email','form']
const memberKeys=['name','form','department','position','major','year','office','team','role','zhRole','zhName','ext','phone','email','notes']
function extraFields(l){
 return Object.fromEntries(Object.entries(l.custom||{}).filter(([k,v])=>/^c_[a-f0-9]{12}$/.test(k)&&typeof v==='string'&&v.trim()).map(([k,v])=>[k,v.trim().slice(0,60)]))
}
function columnKeys(l){return [...Object.keys(fields),...Object.keys(extraFields(l))]}
function heading(l,k){return fields[k]?.[0]||l.custom?.[k]||''}
function chosen(l){return columnKeys(l).filter(k=>k==='name'||(Array.isArray(l.fields)?l.fields:defaults).includes(k))}
function cleanList(l,publicView=false){
 const keys=chosen(l),str=(x,n=150)=>typeof x==='string'?x.slice(0,n):''
 const custom=extraFields(l)
 if(publicView)for(const k in custom)if(!keys.includes(k))delete custom[k]
 const allowed=publicView?keys:columnKeys(l),entryKeys=[...memberKeys,...Object.keys(custom)]
 return {custom,styles:cleanStyles(l.styles),dance:l.dance===true,name:l.name.trim(),fields:keys,meta:Object.fromEntries(Object.keys(metaFields).map(k=>[k,str(l.meta?.[k],400)])),members:l.members.map(m=>({id:m.id,ink:cleanInk(m.ink,allowed),auto:m.auto===true,changed:m.changed===true,...Object.fromEntries(entryKeys.filter(k=>!publicView||k==='team'||keys.includes(k)).map(k=>[k,str(m[k],k==='role'?100:150)]))}))}
}
function cleanInk(raw,keys){
 const hex=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v:''
 const pair=v=>[hex(v?.[0]),hex(v?.[1])]
 const out={}
 for(const k of keys){
  const item=raw?.[k]
  if(!item)continue
  const [fg,bg]=pair(item),words={}
  for(const [index,v] of Object.entries(item[2]||{})){
   if(!/^(0|[1-9]\d{0,2})$/.test(index))continue
   const colors=pair(v)
   if(colors.some(Boolean))words[index]=colors
  }
  if(fg||bg||Object.keys(words).length)out[k]=[fg,bg,words]
 }
 return out
}
function cellValue(m,k,p=peopleBy(m.id)){
 if(!p)return m[k]||(k==='name'&&m.id?'Contact removed':'')
 if(k==='zhRole'&&m.role&&!m.zhRole)return ''
 if(k==='form')return m.form?.trim()||(p.contact?(p.route||'Contact'):'')
 return m[k]?.trim()||p[k]||(k==='role'?p.position:'')||''
}
const fontList=['Arial','Calibri','Aptos','Helvetica','Georgia','Times New Roman','Verdana','Tahoma','Trebuchet MS','Courier New','Microsoft JhengHei','Microsoft YaHei','PMingLiU','SimSun']
const styleGroups={body:'Contact rows',team:'Team headings',header:'Column headings',title:'List titles'}
function cleanStyles(raw){
 const out={}
 for(const k of Object.keys(styleGroups)){
  const a=raw?.[k]
  if(!a)continue
  const b={}
  if(fontList.includes(a.font))b.font=a.font
  if(Number.isInteger(a.size)&&a.size>=8&&a.size<=36)b.size=a.size
  for(const key of ['bold','italic','underline'])if(typeof a[key]==='boolean')b[key]=a[key]
  if(Object.keys(b).length)out[k]=b
 }
 return out
}
function fontGroup(type){return type<=5?'title':type===7?'header':type===8?'team':type===9||type===10?'body':''}
