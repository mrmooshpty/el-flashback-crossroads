let cancelLoad=false,busy=false,thumbURLs=[],slides=[]
function stamp(d){
 if(!d||!Number.isFinite(+d)||d.getFullYear()<1980)return ''
 return [d.getFullYear(),d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,'0')).join('-')+' '+d.toTimeString().slice(0,5)
}
async function movieTime(file){
 let at=0
 for(let count=0;count<80&&at+12<file.size;count++){
  const b=new DataView(await file.slice(at,at+40).arrayBuffer())
  let size=b.getUint32(0),tag=String.fromCharCode(...new Uint8Array(b.buffer,4,4)),off=8
  if(size===1){size=Number(b.getBigUint64(8));off=16}
  if(size<off)break
  if(tag==='mvhd'){
   let n=b.getUint8(off)?Number(b.getBigUint64(off+4)):b.getUint32(off+4)
   if(!n)return ''
   let t=new Date((n-2082844800-18000)*1000)
   return t.getUTCFullYear()>1980?t.toISOString().slice(0,16).replace('T',' '):''
  }
  at+=tag==='moov'?off:size
 }
 return ''
}
async function capture(f,isVideo){
 try{
 if(isVideo)return await movieTime(f)
 const meta=await exifr.parse(f,{pick:['DateTimeOriginal','CreateDate'],reviveValues:false})
 let raw=meta?.DateTimeOriginal||meta?.CreateDate
 if(typeof raw==='string'&&/^\d{4}[:\-]\d\d[:\-]\d\d[ T]\d\d:\d\d/.test(raw))return raw.slice(0,10).replaceAll(':','-')+' '+raw.slice(11,16)
 return stamp(raw)
 }catch{return ''}
}
function canvasCopy(source,max){
 const w=source.videoWidth||source.naturalWidth||source.width,h=source.videoHeight||source.naturalHeight||source.height
 if(!w||!h)throw Error()
 let c=document.createElement('canvas'),k=Math.min(1,max/Math.max(w,h))
 c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k))
 c.getContext('2d').drawImage(source,0,0,c.width,c.height);return c
}
async function previewFile(file,vid){
 let el=vid?document.createElement('video'):new Image(),url=URL.createObjectURL(file)
 try{
 await new Promise((ok,no)=>{
  let id=setTimeout(()=>no(Error()),18000)
  el.onerror=()=>{clearTimeout(id);no(Error())}
  el[vid?'onloadeddata':'onload']=()=>{clearTimeout(id);ok()}
  if(vid){el.muted=true;el.playsInline=true;el.preload='auto'}
  el.src=url
 })
 let thumb=canvasCopy(el,280).toDataURL('image/jpeg',.72)
 if(!vid){let c=canvasCopy(el,1600);file=await new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error()),'image/jpeg',.84));c.width=0}
 return {thumb,file}
 }finally{el.removeAttribute('src');if(vid)el.load();URL.revokeObjectURL(url)}
}
async function prepare(f){
 let vid=f.type.startsWith('video/')||/\.(mov|mp4|m4v|webm)$/i.test(f.name)
 let time=await capture(f,vid),result
 try{result=await previewFile(f,vid)}catch(e){
 if(!/hei[cf]/i.test(f.type+f.name))throw e
 let {heicTo}=await import('./heic.js')
 result=await previewFile(await heicTo({blob:f,type:'image/jpeg',quality:.88}),false)
 }
 return {...result,vid,time,name:f.name,key:[f.name,f.size,f.lastModified].join('|'),id:null}
}
function initGallery(){
 draft.hours??={}
 draft.items??=Object.entries(draft.photos).map(([id,file])=>({file,id:+id,vid:file.type?.startsWith('video/'),time:'',manual:true}))
 draft.photos={}
}
function suggest(m){
 if(m.manual&&(m.id==null||draft.ids.includes(m.id)))return
 m.manual=false;m.id=null
 let candidates=draft.ids.filter(i=>eventDay(m.time)==='2027-01-'+draft.dates[i])
 if(draft.ids.length===1)candidates=draft.ids
 if(candidates.length===1)m.id=candidates[0]
 else if(candidates.length&&candidates.every(i=>draft.hours[i])){
 let past=candidates.filter(i=>orderTime(draft.hours[i])<=orderTime(m.time.slice(11))).sort((a,b)=>orderTime(draft.hours[b]).localeCompare(orderTime(draft.hours[a])))
 if(past.length&&draft.hours[past[0]]!==draft.hours[past[1]])m.id=past[0]
 }
}
function setBusy(on){
 busy=on;$('editor').querySelector('.close').disabled=on;$('loading').hidden=!on
 for(let id of ['prev','advance','galleryInput'])$(id).disabled=on
 for(let id of ['media','gallery','batch'])$(id).inert=on
}
async function ingest(input){
 const files=Array.from(input.files);input.value=''
 if(!files.length||busy)return
 let problems=[],duplicates=0,skipped=0;cancelLoad=false;setBusy(true)
 $('loadBar').max=files.length;$('loadBar').value=0;$('errors').textContent=''
 try{
 for(let f of files){
 if(cancelLoad)break
 if(draft.items.length>=100){skipped=files.length-$('loadBar').value;break}
 $('info').textContent='Procesando '+(++$('loadBar').value)+' de '+files.length
 if(draft.items.some(m=>[m.key,m.live?.key].includes([f.name,f.size,f.lastModified].join('|')))){duplicates++;continue}
 try{let item=await prepare(f);draft.items.push(item)}catch{problems.push(f.name)}
 }
 }finally{
 setBusy(false);pairLive(draft);refreshGallery()
 $('errors').textContent=[cancelLoad?'Importación detenida.':'',duplicates?duplicates+' duplicado(s) omitido(s).':'',skipped?skipped+' archivos fuera del límite de 100.':'',problems.length?'No se pudieron abrir '+problems.length+' archivos. Prueba JPG o MP4 (H.264). '+problems.slice(0,4).join(', '):''].join(' ')
 }
}
function optionsFor(id){return draft.ids.map(i=>'<option value="'+i+'" '+(id===i?'selected':'')+'>'+esc(acts[i])+'</option>').join('')}
function assignAll(i){if(i==='')return;for(let m of draft.items)if(m.id==null){m.id=+i;m.manual=true}refreshGallery()}
function assignOne(j,i){let m=draft.items[j];m.id=i===''?null:+i;m.manual=true;refreshGallery()}
function clearThumbs(){thumbURLs.forEach(u=>URL.revokeObjectURL(u));thumbURLs=[]}
function refreshGallery(){
 clearThumbs()
 draft.items.sort((a,b)=>(a.time||'z').localeCompare(b.time||'z'))
 draft.items.forEach(suggest);showImport()
 let pending=draft.items.filter(m=>m.id==null).length
 $('info').textContent=draft.items.length?draft.items.length+' / 100 archivos · '+pending+' por asignar · '+(draft.items.reduce((n,m)=>n+(m.file.size||0),0)/1e6).toFixed(1)+' MB':''
 $('batch').innerHTML=pending?'<select aria-label="Asignar pendientes" onchange="assignAll(this.value)"><option value="">Asignar los '+pending+' pendientes a…</option>'+optionsFor(null)+'</select>':''
 $('gallery').innerHTML=draft.items.map((m,j)=>{
 let src=m.thumb
 if(!src&&!m.vid){src=typeof m.file==='string'?m.file:URL.createObjectURL(m.file);thumbURLs.push(src)}
 return '<div class=tile><img loading=lazy alt="" src="'+esc(src||'dj.jpg')+'"><button aria-label="Favorito '+(j+1)+'" aria-pressed="'+!!m.star+'" onclick="draft.items['+j+'].star=!draft.items['+j+'].star;refreshGallery()">'+(m.star?'★':'☆')+'</button><button aria-label="Quitar archivo '+(j+1)+'" onclick="draft.items.splice('+j+',1);refreshGallery()">×</button><span>'+(m.live?'LIVE · ':m.vid?'▶ ':'')+(m.time?m.time.slice(8,10)+'/'+m.time.slice(5,7)+' · '+m.time.slice(11):'Sin fecha')+(m.id!=null&&!m.manual?' · Sugerido':'')+'</span><select aria-label="Artista del archivo '+(j+1)+'" onchange="assignOne('+j+',this.value)"><option value="">Asignar…</option>'+optionsFor(m.id)+'</select>'+(m.live?'<button class=split onclick="unpair('+j+')">Separar Live Photo</button>':'')+'</div>'
 }).join('')
}
function makeSlides(){
 slides=[]
 for(let i of data.ids){
 let group=(data.items||[]).filter(m=>m.id===i)
 if(!group.length)group=[{file:data.photos[i],vid:data.photos[i]?.type?.startsWith('video/')}]
 for(let m of group){
 let url=typeof m.file==='string'?m.file:m.file?URL.createObjectURL(m.file):pics[i%6]+'.jpg'
 urls[slides.length]=url;slides.push({...m,id:i,url})
 }
 }
}
function cover(i){let group=slides.filter(s=>s.id===i),m=group.find(s=>s.star)||group[0];return m.vid?m.thumb||'dj.jpg':m.url}
