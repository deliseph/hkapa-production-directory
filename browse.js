let browseMode=0,scope=null
const groupModes=['Contents 目錄','Staff A–Z 教職員','Positions 職位','Enquiries 查詢','Fax 傳真','Other contacts','Units 部門']
const classify=p=>!p.kind?'Other contacts':p.kind==='enquiry'?'Enquiries':p.kind==='fax'?'Fax Numbers':p.page<=2?'Directorate Office':p.page<5?'Office of Director':p.page<25?'Academic':'Administration'
const sectionName=p=>p.unit||p.department
const byPage=(a,b)=>(a.order||999999)-(b.order||999999)
function sublabel(v){return deptZH[v]?'<small lang="zh-Hant">'+esc(deptZH[v])+'</small>':''}
function openGroup(label,match){
 scope={label,match};clearAll();$('#backGroups').focus({preventScroll:true})
}
function browseGroups(){
 const choices=[]
 function unit(label,match,sub='',n=null){
 const count=n??data.filter(match).length
 if(!count)return ''
 const i=choices.push([label,match])-1
 return '<button class="unit" data-unit="'+i+'"><span>'+esc(label)+(sub?'<small>'+esc(sub)+'</small>':sublabel(label))+'</span><b>'+count+'</b></button>'
 }
 const groups=new Map()
 for(const p of [...data].sort(byPage)){
 const key=browseMode===0?classify(p):browseMode===2?p.group||p.position:p.department
 if(!groups.has(key))groups.set(key,new Set())
 groups.get(key).add(p.department)
 }
 let body=''
 if(!browseMode){
 for(const [group,zh] of [['Directorate Office','校長室'],['Office of Director','校長辦公室'],['Academic','副校長（學術）辦公室'],['Administration','副校長（行政）辦公室']]){
 const title=group==='Academic'||group==='Administration'?'Office of Deputy Director ('+group+')':group
 const items=[...(groups.get(group)||[])].map(d=>unit(d,p=>p.department===d&&p.kind!=='fax'&&p.kind!=='enquiry'&&!!p.kind)).join('')
 if(items)body+='<section><h2>'+title+' <span>'+zh+'</span></h2><div class="units">'+items+'</div></section>'
 }
 }else if(browseMode===1){
 body='<div class="letters">'+Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ',l=>unit(l,p=>p.kind==='staff'&&p.original.toUpperCase().startsWith(l))).join('')+'</div>'+phoneTable(data.filter(p=>p.kind==='staff').sort(alpha))
 }else if(browseMode===2){
 body='<div class="units">'+[...groups.keys()].sort().map(g=>unit(g,p=>(p.group||p.position)===g)).join('')+'</div>'
 }else if(browseMode===6){
 const units=[...new Set(data.filter(p=>p.unit).map(p=>p.unit))].sort()
 body='<div class="units">'+units.map(u=>unit(u,p=>p.unit===u)).join('')+'</div>'
 }else if(browseMode===5){
 body='<div class="units">'+[...groups.keys()].sort().map(d=>unit(d,p=>!p.kind&&p.department===d)).join('')+'</div>'
 }else body=phoneTable(data.filter(p=>p.kind===(browseMode===3?'enquiry':'fax')).sort(byPage))
 $('#browse').innerHTML='<div class="browsebar">'+groupModes.map((v,i)=>'<button aria-pressed="'+(i===browseMode)+'" data-mode="'+i+'">'+v+'</button>').join('')+'</div>'+body
 all('[data-mode]').forEach(b=>b.onclick=()=>{browseMode=+b.dataset.mode;browseGroups()})
 all('[data-unit]').forEach(b=>b.onclick=()=>openGroup(...choices[b.dataset.unit]))
}
function alpha(a,b){return (a.original||a.name).localeCompare(b.original||b.name)}
function numbers(p){
 const nums=p.ext||p.phone
 return nums?nums.split(' / ').map(n=>p.kind==='fax'||p.ext?esc(n):'<a href="tel:'+esc(n.replace(/\s/g,''))+'">'+esc(n)+'</a>').join(' / '):'—'
}
function phoneTable(list){
 const service=list.length&&list.every(p=>['fax','enquiry'].includes(p.kind))
 const headers=service?['Office / Service 單位',list[0].kind==='fax'?'Fax 傳真':'Telephone 電話']:['Name 姓名','Title 職位','Designation 職位簡稱','Email address 電郵地址','Ext. 內線']
 let last=''
 return '<div class="telephone"><table><thead><tr>'+headers.map(v=>'<th>'+v+'</th>').join('')+'</tr></thead><tbody>'+list.map(p=>{
 const dept=scope&&browseMode===0?p.unit||p.department:''
 const band=dept&&last!==dept?'<tr class="subdept"><th colspan="5">'+esc(dept)+' '+esc(deptZH[dept])+'</th></tr>':''
 last=dept
 return band+'<tr data-id="'+esc(p.id)+'"><td><button data-profile="'+esc(p.id)+'">'+esc(p.kind==='staff'?p.original:p.name)+'</button><small>'+esc(p.zhName)+'</small></td>'+(service?'':'<td>'+esc(p.position)+'<small>'+esc(p.zhRole)+'</small><small>'+esc([p.department,p.unit].filter(Boolean).join(' · '))+'</small></td><td>'+esc(p.designation||'—')+'</td><td>'+(p.email?'<a href="mailto:'+esc(p.email)+'">'+esc(p.email)+'</a>':p.contact?contact(p):'—')+'</td>')+'<td>'+numbers(p)+(p.note?.includes('A–Z')?'<small>Check profile</small>':'')+'</td></tr>'
 }).join('')+'</tbody></table></div>'
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-profile]');if(b)profile(peopleBy(b.dataset.profile))})
function directoryLayout(isHome){
 $('#browse').hidden=!isHome
 for(const k of ['.filters','.toolbar','#cards'])$(k).hidden=isHome
 $('#backGroups').hidden=isHome||only||selecting
 if(isHome){cards.innerHTML='';browseGroups()}
}
