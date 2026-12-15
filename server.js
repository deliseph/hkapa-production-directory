const uuid=/^[a-f0-9-]{36}$/
const valid=id=>typeof id==='string'&&(/^hk\d+$/.test(id)||uuid.test(id))
export default {async fetch(req,{DB}){
const user=req.headers.get('oai-authenticated-user-id')
const fail=(status=400)=>new Response(null,{status})
if(!user)return fail(401)
const url=new URL(req.url)
if(Object.hasOwn(pdfAssets,url.pathname))return new Response(pdfAssets[url.pathname],{headers:{'Content-Type':'text/javascript','Cache-Control':'private,max-age=86400'}})
if(url.pathname!='/api')return new Response(html,{headers:{'content-type':'text/html;charset=utf-8'}})
const json=data=>Response.json(data,{headers:{'Cache-Control':'no-store'}})
const q=(sql,...args)=>args.length?DB.prepare(sql).bind(...args):DB.prepare(sql)
let owner=await q("SELECT data FROM records WHERE id='owner'").first()
if(!owner){
 await q("INSERT OR IGNORE INTO records VALUES ('owner',?)",user).run()
 owner=await q("SELECT data FROM records WHERE id='owner'").first()
}
const admin=owner.data===user
if(!await q("SELECT id FROM records WHERE id='demo-seed'").first()){
 await DB.batch([
  ...sample.map(p=>q('INSERT OR IGNORE INTO records VALUES (?,?)',p.id,JSON.stringify(p))),
  q("INSERT OR IGNORE INTO records VALUES ('demo-seed','true')")
 ])
}
let cached
async function directory(){
 if(cached)return cached
const people=(await q("SELECT data FROM records WHERE id NOT IN ('owner','demo-seed')").all()).results.map(r=>JSON.parse(r.data))
return cached=people
}
const historyId=url.searchParams.get('history')
if(req.method==='GET'&&historyId){
 if(!uuid.test(historyId))return fail()
 const n=Number(url.searchParams.get('revision'))
 if(n){
  const old=await q('SELECT data FROM revisions WHERE id=? AND owner=?',historyId+':'+n,user).first()
  return old?json(JSON.parse(old.data)):fail(404)
 }
 return json((await q("SELECT revision,json_extract(data,'$.savedAt') savedAt FROM revisions WHERE owner=? AND production=? ORDER BY revision DESC",user,historyId).all()).results)
}
if(req.method!=='GET'){
 if(req.method!=='POST'||req.headers.get('x-directory')!=='edit')return fail(403)
 const {action,person:p,list}=await req.json()
 if(['saveDraft','discardDraft','saveList','deleteList','share','unshare'].includes(action)){
  if(!list||!uuid.test(list.id))return fail()
  const existing=await q('SELECT id,data FROM productions WHERE owner=? AND id=?',user,list.id).first()
  const stamp=typeof list.stamp==='string'?list.stamp:''
  const drop=q('DELETE FROM drafts WHERE owner=? AND id=? AND stamp=?',user,list.id,stamp)
  if(action==='saveDraft'){
   if(typeof list.name!=='string'||list.name.length>100||!Array.isArray(list.members)||list.members.length>1000||list.members.some(m=>!m||(m.id!==''&&!valid(m.id))))return fail()
   const base=existing?baseline(JSON.parse(existing.data)):null
   if((list.revision||0)!==(base?.revision||0))return fail(409)
   const d=cleanList(list)
   d.revision=base?.revision||0
   d.savedAt=new Date().toISOString()
   const ids=new Set(base?.members.map(m=>m.rowId))
   d.members.forEach((m,i)=>{
    const key=list.members[i].rowId
    if(ids.delete(key))m.rowId=key
   })
   const newStamp=crypto.randomUUID(),data=JSON.stringify(d)
   const r=stamp?await q('UPDATE drafts SET data=?,stamp=? WHERE id=? AND owner=? AND stamp=?',data,newStamp,list.id,user,stamp).run():
    await q("INSERT OR IGNORE INTO drafts(id,owner,stamp,data) SELECT ?,?,?,? WHERE COALESCE((SELECT COALESCE(json_extract(data,'$.revision'),1) FROM productions WHERE id=? AND owner=?),0)=?",list.id,user,newStamp,data,list.id,user,d.revision).run()
   return r.meta.changes?json({...d,id:list.id,stamp:newStamp}):fail(409)
  }
  if(action==='discardDraft')return (await drop.run()).meta.changes?json({ok:true}):fail(409)
  if(!existing&&action!=='saveList')return fail(404)
  if(action==='deleteList')await DB.batch([q('DELETE FROM drafts WHERE owner=? AND id=?',user,list.id),q('DELETE FROM revisions WHERE owner=? AND production=?',user,list.id),q('DELETE FROM productions WHERE owner=? AND id=?',user,list.id)])
  else if(action==='share'||action==='unshare')await q('UPDATE productions SET share=? WHERE owner=? AND id=?',action==='share'?crypto.randomUUID():null,user,list.id).run()
  else{
   if(typeof list.name!=='string'||!list.name.trim()||list.name.length>100||!Array.isArray(list.members)||!list.members.length||list.members.length>1000||list.members.some(m=>(!valid(m.id)&&!(m.id===''&&(list.dance===true||m.name?.trim?.()||m.zhName?.trim?.()||m.role?.trim?.()||m.zhRole?.trim?.())))||typeof m.role!=='string'||m.role.length>100))return fail()
   const prev=existing&&baseline(JSON.parse(existing.data))
   if(prev?(list.revision||1)!==prev.revision:list.revision)return fail(409)
   const people=new Map((await directory()).map(p=>[p.id,p]))
   if(prev)freezeList(prev,people)
   const next=cleanList(list)
   next.revision=(prev?.revision||0)+1
   next.savedAt=new Date().toISOString()
   next.saveId=crypto.randomUUID()
   const finish=q("DELETE FROM drafts WHERE owner=? AND id=? AND stamp=? AND EXISTS(SELECT 1 FROM productions WHERE id=? AND owner=? AND json_extract(data,'$.saveId')=?)",user,list.id,stamp,list.id,user,next.saveId)
   freezeList(next,people)
   compare(next,prev,list.members)
   const contents=JSON.stringify(next)
   const ready="COALESCE((SELECT stamp FROM drafts WHERE id=? AND owner=?),'')=?"
   if(!prev){
    const [r]=await DB.batch([q('INSERT OR IGNORE INTO productions (id,owner,data) SELECT ?,?,? WHERE '+ready,list.id,user,contents,list.id,user,stamp),finish])
    if(!r.meta.changes)return fail(409)
   }else{
    const guard=" WHERE id=? AND owner=? AND COALESCE(json_extract(data,'$.revision'),1)=? AND "+ready
    const args=[list.id,user,prev.revision,list.id,user,stamp]
    const [,r]=await DB.batch([
     q('INSERT INTO revisions (id,production,owner,revision,data) SELECT ?,id,owner,?,? FROM productions'+guard,list.id+':'+prev.revision,prev.revision,JSON.stringify(prev),...args),
     q('UPDATE productions SET data=?'+guard,contents,...args),
     finish
    ])
    if(!r.meta.changes)return fail(409)
   }
  }
 }else{
 if(!admin)return fail(403)
 if(!p||!valid(p.id))return fail()
 if(action==='delete')await q('DELETE FROM records WHERE id=?',p.id).run()
 else if(action==='save'||action==='addFromList'){
 for(let k of ['name','department','position','phone','email','major','year','office'])if(typeof p[k]!=='string'||p[k].length>150||(['name','position','department'].includes(k)&&!p[k].trim()))return fail()
 if(!p.email&&!p.phone&&!p.contact&&!p.ext)return fail()
 if(action==='addFromList'){
  if(!uuid.test(p.id))return fail()
  const r=await q(`INSERT OR IGNORE INTO records(id,data) SELECT ?,? WHERE NOT EXISTS (
   SELECT 1 FROM records WHERE id NOT IN ('owner','demo-seed') AND
   lower(trim(json_extract(data,'$.name')))=lower(trim(?)) AND
   ((?<>'' AND lower(trim(json_extract(data,'$.email')))=lower(?)) OR
    (?<>'' AND json_extract(data,'$.phone')=?) OR (?<>'' AND json_extract(data,'$.ext')=?)))`,
   p.id,JSON.stringify(p),p.name,p.email,p.email,p.phone,p.phone,p.ext||'',p.ext||'').run()
  if(!r.meta.changes)return fail(409)
 }else await q('INSERT OR REPLACE INTO records VALUES (?,?)',p.id,JSON.stringify(p)).run()
 }else return fail()
 }
}
const lists=(await q('SELECT id,data,share FROM productions WHERE owner=? ORDER BY rowid DESC',user).all()).results.map(r=>({id:r.id,share:r.share,...baseline(JSON.parse(r.data))}))
const drafts=(await q('SELECT id,stamp,data FROM drafts WHERE owner=? ORDER BY rowid DESC',user).all()).results.map(r=>({...JSON.parse(r.data),id:r.id,stamp:r.stamp}))
const token=url.searchParams.get('list')
let shared=token&&uuid.test(token)?await q('SELECT data FROM productions WHERE share=?',token).first():null
const people=await directory()
return json({admin,people,lists,drafts,shared:shared?publicList(JSON.parse(shared.data)):null})
}}
function baseline(l){
 l.revision??=1
 l.members.forEach((m,i)=>m.rowId??='legacy'+i)
 return l
}
function freezeList(l,people){
 const keys=chosen(l)
 for(const m of l.members){
  if(m.snapshot)continue
  const p=people.get(m.id)||null
  m.snapshot=Object.fromEntries(keys.map(k=>[k,cellValue(m,k,p)]))
  m.link=keys.includes('form')&&!m.form?.trim()&&p?.contact?'https://www.hkapa.edu'+p.contact:''
 }
}
function compare(next,prev,input){
 const old=new Map(prev?.members.map(m=>[m.rowId,m]))
 const keys=chosen(next)
 let added=0,edited=0
 next.members.forEach((m,i)=>{
  const before=old.get(input[i].rowId)
  m.rowId=before?.rowId||crypto.randomUUID()
  if(!prev)return
  if(!before){added++;m.changes=keys;return}
  old.delete(m.rowId)
  m.changes=keys.filter(k=>(before.snapshot[k]??'')!==m.snapshot[k]||(k==='form'&&before.link!==m.link)||(k==='name'&&before.id!==m.id))
  if(before.team!==m.team)m.changes.push('team','name')
  if(m.changes.length)edited++
 })
 if(!prev)return
 const headers=Object.keys(metaFields).filter(k=>next.meta[k]!== (prev.meta?.[k]||''))
 if(prev.name!==next.name)headers.push('name')
 const removedFields=chosen(prev).filter(k=>!keys.includes(k)).length
 const columns=keys.filter(k=>!chosen(prev).includes(k)||heading(prev,k)!==heading(next,k))
 next.diff={added,edited,removed:old.size,headers,removedFields,columns}
}
function publicList(raw){
 const l=cleanList(raw,true)
 l.revision=raw.revision||1
 l.savedAt=raw.savedAt
 l.diff=raw.diff
 l.members.forEach((m,i)=>{
  const {changes,snapshot,link}=raw.members[i]
  Object.assign(m,{changes,snapshot,link})
 })
 return l
}
