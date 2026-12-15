const danceSections=Object.assign({},...dancePages)
const danceTeams=Object.keys(danceSections)
const noticeText='IMPORTANT: As this list will be used as a basis for the house programme, would the adviser and student head please double check all the information of your department (especially the title and the Chinese Name). If any amendment is needed, please contact SM Team at your earliest convenience.'
function applyDance(){
 const existing=draft.members.filter(m=>m.id||m.name||m.zhName||m.role)
 if(!draft.dance){
 const template=[]
 for(const [team,lines] of Object.entries(danceSections)){
  for(const [role,zhRole,num] of lines)for(let i=0;i<num;i++){
   const match=existing.findIndex(m=>m.role===role&&(m.team||'').toLowerCase()===team.toLowerCase())
   const found=match<0?{}:existing.splice(match,1)[0]
   template.push({...blankRow(team),...found,role,team,zhRole:found.zhRole||zhRole,auto:false})
  }
 }
 draft.members=template.concat(existing)
 }
 draft.dance=true;draft.fields=defaults.slice(0,7)
 draft.name||='Dance 1'
 draft.meta={performance:'Fall Performances',when:'20 - 21 Nov 2026, Lyric Theatre',version:'',notice:noticeText,remarks:'1. All changes are highlighted in BLUE',...draft.meta}
}
function autoTeam(p){return sectionName(p)||'Production Team'}
function assignPerson(m,id){
 const p=peopleBy(id)
 if((m.name||m.zhName||m.id)&&m.id!==id)for(const k of ['name','form','department','position','major','year','office','phone','email','zhName','ext','notes'])delete m[k]
 if(m.id!==id&&m.ink)for(const key of Object.keys(m.ink))if(!['role','zhRole'].includes(key))m.ink[key][2]={}
 m.id=id
 if(!draft.dance&&(!m.team||m.auto)){m.team=autoTeam(p);m.auto=true}
}
function addSelected(id){
 const name=autoTeam(peopleBy(id))
 const slot=draft.members.find(m=>!m.id&&!m.name&&!m.zhName&&(draft.dance?m.team.toLowerCase()===name.toLowerCase():!m.team||m.team===name))
 if(slot)assignPerson(slot,id)
 else draft.members.push({id,role:'',team:name,auto:true})
}
function newDepartment(name){
 if(!name)return
 let i=draft.members.findIndex(m=>m.team===name&&!m.id)
 if(i<0){
  i=draft.members.findIndex(m=>!m.team&&!m.id&&!m.role)
  if(i<0)i=draft.members.push(blankRow(name))-1
  draft.members[i].team=name
 }
 review();focusRow(i)
}
function departmentTools(){
 const options=[...new Set(data.filter(p=>!['fax','enquiry'].includes(p.kind)).flatMap(p=>[p.department,p.unit]).filter(Boolean))].sort()
 return '<div class="row grouping"><label class="select">'+icon('Building2')+'<select id="deptAdd" aria-label="Add department"><option value="">Add department…</option>'+options.map(v=>'<option>'+esc(v)+'</option>').join('')+'</select>'+icon('ChevronDown')+'</label>'+(draft.dance?'<strong>Dance 1 · 17 original sections</strong>':'<button id="dancePreset" class="blue">Use Dance 1 template</button>')+'</div>'
}
function mergePlan(rows,keys){
 const plan=new Map()
 const mark=(i,j,h,w)=>{
 plan.set(i+','+j,{h,w})
 for(let r=i;r<i+h;r++)for(let c=j;c<j+w;c++)if(r!==i||c!==j)plan.set(r+','+c,null)
 }
 for(let i=0;i<rows.length;i++){
 if(rows[i].type===7){if(keys[0]==='role'&&keys[1]==='zhRole')mark(i,0,1,2);if(keys.includes('zhName'))mark(i,keys.indexOf('name'),1,2)}
 if(![9,10].includes(rows[i].type)||keys[0]!=='role'||keys[1]!=='zhRole'||plan.has(i+',0'))continue
 let end=i+1
 while(end<rows.length&&['role','zhRole'].every(k=>JSON.stringify(rows[end].ink?.[k])===JSON.stringify(rows[i].ink?.[k]))&&rows[end].type===rows[i].type&&rows[i].values[0]&&rows[end].values[0]===rows[i].values[0]&&rows[end].values[1]===rows[i].values[1])end++
 if(end>i+1){mark(i,0,end-i,1);mark(i,1,end-i,1)}
 }
 return plan
}
