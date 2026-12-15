const fs=require('fs'), read=p=>fs.readFileSync(p,'utf8')
const icons=Object.fromEntries('Landmark BookOpen Users Bookmark Plus Search X ChevronDown LayoutGrid List Mail Phone Building2 GraduationCap CalendarDays BriefcaseBusiness ArrowDownAZ Copy Pencil Trash2 Check MapPin ClipboardList Printer Download Link2 CirclePlus Theater Feather Drama Clapperboard Music Spotlight UsersRound Highlighter Eraser'.split(' ').map(k=>[k,require('lucide')[k].map(([t,a])=>'<'+t+' '+Object.entries(a).map(([n,v])=>n+'="'+v+'"').join(' ')+'/>').join('')]))
const photos={}
let html=read('index.html').replace('ARTWORK',require('./landscape.cjs')).replace('ICONS',JSON.stringify(icons)).replace('PHOTOS',JSON.stringify(photos))
html=html.replace('</script>',()=> '</script><script>'+read('jszip.min.js')+'\n</script>')
html=html.replace('/*SHEET_CSS*/',()=>read('browse.css')+read('sheet.css')).replace('/*LIST_TOOLS*/',()=>read('columns.js')+'\n'+ 'const dancePages='+read('dance.json')+',deptZH='+read('departments.json')+';\n'+read('browse.js')+'\n'+read('roles.js')+'\n'+read('dance.js')+'\n'+read('ink.js')+'\n'+read('sheet.js')+'\n'+read('import.js')+'\nconst xlsxTemplate="'+fs.readFileSync('contact-template.xlsx').toString('base64')+'";')
fs.mkdirSync('dist/server',{recursive:true})
fs.writeFileSync('dist/server/index.js','const html='+JSON.stringify(html)+';\n'+'const sample='+read('demo.json')+';\n'+read('columns.js')+'\n'+'const pdfAssets='+JSON.stringify(Object.fromEntries(['pdf.min.mjs','pdf.worker.min.mjs'].map(k=>['/'+k,read('pdf/'+k)])))+';\n'+read('server.js'))
fs.cpSync('drizzle','dist/drizzle',{recursive:true})
