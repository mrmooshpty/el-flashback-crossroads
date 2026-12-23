const arr=v=>Array.isArray(v)?v:[],plain=v=>typeof v==='string'?v.slice(0,2000):'',baseName=s=>plain(s).split(/[\\/]/).pop().toLowerCase(),filename=m=>m.name||m.key?.split('|')[0]||''
function orderTime(t){return !t?'zz':t<'08:00'?'z'+t:t}
function eventDay(t){
 if(!t)return ''
 const d=new Date(t.slice(0,10)+'T00:00:00Z')
 if(!Number.isFinite(+d))return ''
 if(t.slice(11,16)<'08:00')d.setUTCDate(d.getUTCDate()-1)
 return d.toISOString().slice(0,10)
}
function pairLive(d){
 let index=new Map()
 for(let m of d.items){
 let name=baseName(filename(m)).replace(/\.[^.]+$/,'')
 if(!name||!m.time||m.live||m.separate)continue
 if(!index.has(name))index.set(name,[])
 index.get(name).push(m)
 }
 for(let pair of index.values()){
 if(pair.length!==2)continue
 let photo=pair.find(m=>!m.vid),video=pair.find(m=>m.vid)
 if(!photo||!video||photo.manual&&video.manual&&photo.id!==video.id)continue
 let diff=Math.abs(Date.parse(photo.time.replace(' ','T'))-Date.parse(video.time.replace(' ','T')))
 if(!(diff<=60000))continue
 video.live=photo;video.thumb=photo.thumb||video.thumb;video.star=photo.star||video.star
 if(photo.manual){video.manual=true;video.id=photo.id}
 d.items.splice(d.items.indexOf(photo),1)
 }
}
function unpair(j){let m=draft.items[j];draft.items.push(m.live);delete m.live;m.separate=true;refreshGallery()}
function linkInfo(d,m){
 let doc=d.context
 if(!doc)return {}
 let keys=[filename(m),filename(m.live||{})].map(baseName).filter(Boolean)
 let match=arr(doc.media).find(x=>[x?.origen,x?.archivo,x?.clip,x?.archivo_original].some(s=>keys.includes(baseName(s))))
 if(!match)return {}
 return {title:plain(arr(doc.capitulos).find(c=>c?.id===match.capitulo)?.titulo),caption:plain(match.pie),star:match.destacado===true,hour:plain(match.hora_local)}
}
function chapter(m){
 if(m.title)return m.title; if(data===demo)return ['El primer atardecer','Percusión en vivo','Voces al atardecer','En la pista','La última tarde','El cierre'][m.id]
 let h=m.hour?Number(m.hour.slice(0,2)):NaN
 return !Number.isFinite(h)?acts[m.id]:h<8?'De madrugada':h<16?'Antes de salir':h<19?'Al atardecer':h<22?'Cae la noche':'En plena pista'
}
function makeChapters(){
 const groups=[]
 if(data!==demo)slides.sort((a,b)=>date(a.id)-date(b.id)||orderTime(a.time?.slice(11)||data.hours?.[a.id]).localeCompare(orderTime(b.time?.slice(11)||data.hours?.[b.id])))
 for(let [j,m] of slides.entries()){
 const info=linkInfo(data,m);Object.assign(m,{title:info.title,caption:info.caption,star:m.star||info.star,hour:m.time?.slice(11)||info.hour||(data===demo?(m.id%2?'22:30':'18:45'):'')})
 let title=chapter(m),key=date(m.id)+'/'+title
 let last=groups.at(-1)
 if(!last||last.key!==key)groups.push({key,title,day:date(m.id),list:[j]})
 else last.list.push(j)
 }
 return groups
}
let chapters=[],queue=[]
function displayChapters(){
 chapters=makeChapters()
 $('moments').innerHTML='<div class="row"><h3>Mi noche por capítulos</h3><button class=pink onclick="extended()">▶ Ver versión extendida</button></div>'+chapters.map((c,i)=>{
 if(day&&c.day!==day)return ''
 let m=slides[c.list[0]]
 return '<button class=chapter onclick="extended('+i+')"><img loading=lazy alt="" src="'+esc(m.vid?m.thumb||'dj.jpg':m.url)+'"><span>'+esc(c.title)+'<small>'+c.day+' ene'+(m.hour||data.hours?.[m.id]?' · '+esc(m.hour||data.hours[m.id]):'')+' · '+c.list.length+' '+(c.list.length===1?'momento':'momentos')+'</small></span>▶</button>'
 }).join('')
 $('contextView').innerHTML=contextHTML(data.context)
}
function extended(i){
 queue=i==null?chapters.filter(c=>!day||day===c.day).flatMap(c=>c.list):chapters[i].list
 play(queue[0],true)
}
function safeAnchor(x){
 let t=esc(plain(x?.titulo)||plain(x?.medio)||'Referencia')
 try{let url=new URL(x.url);if(['http:','https:'].includes(url.protocol))return '<a rel="noopener noreferrer" target="_blank" href="'+esc(url.href)+'">'+t+' ↗</a>'}catch{}
 return t
}
function contextHTML(d){
 if(!d)return ''
 let mod=d.modulos||{},html='<h3>Contexto importado</h3><p>'+esc(plain(d.evento?.titulo))+' · '+esc(plain(d.evento?.fecha))+'</p><p class=note>Datos del archivo importado. No se verificaron de forma independiente.</p>'
 function add(label,v,body){if(!body)return;html+='<details><summary>'+label+'</summary>'+body+(v?.confianza?'<p class=note>Confianza declarada · '+esc(plain(v.confianza))+'</p>':'')+'</details>'}
 const lines=(v,f)=>arr(v).slice(0,150).map(x=>'<p>'+f(x||{})+'</p>').join('')
 const bio=mod.artista_ficha,sl=mod.setlist,p=mod.personal
 add('Tu historia',p,[plain(p?.nota),plain(p?.momento_favorito),arr(p?.con_quien).map(plain).join(', ')].filter(Boolean).map(esc).join('<br>'))
 add('Capítulos',null,lines(d.capitulos,c=>esc(plain(c.titulo))))
 add('Hora por hora',mod.linea_de_tiempo,lines(mod.linea_de_tiempo?.hitos,h=>esc(plain(h.hora_local)+' · '+plain(h.texto))))
 add('Clima',mod.clima,esc(plain(mod.clima?.detalle)||plain(mod.clima?.estado)))
 add('Artista',bio,esc(plain(bio?.nombre))+lines(bio?.datos,x=>esc(plain(x.etiqueta)+' · '+plain(x.valor))))
 add('Gira',mod.gira,esc(plain(mod.gira?.detalle)))
 add('Lugar',mod.lugar_ficha,esc(plain(mod.lugar_ficha?.detalle)))
 add('Canciones',sl,esc([plain(sl?.estado).replaceAll('_',' '),plain(sl?.nota)].filter(Boolean).join(' · '))+lines(sl?.canciones,x=>esc(plain(x)||plain(x.titulo))))
 add('Cobertura de prensa',null,lines(mod.prensa,safeAnchor))
 add('Fuentes',null,lines(d.fuentes,safeAnchor))
 return html
}
function importJSON(raw){
 try{
 let d=JSON.parse(raw.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,''))
 if(!d?.evento||typeof d.evento!=='object'||!(d.modulos||Array.isArray(d.media))||arr(d.media).length>3000)throw Error()
 draft.context=d
 showImport()
 }catch{$('importInfo').textContent='No se pudo leer el evento. Prueba con un evento.json v0.2 completo.'}
}
function showImport(){
 let d=draft.context
 $('importInfo').textContent=d?(plain(d.evento.titulo)||'Evento')+' · '+draft.items.filter(m=>linkInfo(draft,m).title||linkInfo(draft,m).caption).length+' archivos vinculados por nombre. Se conserva el festival seleccionado.':'Sin contexto importado.'
 $('clearImport').hidden=!d
 $('contextPreview').innerHTML=contextHTML(d)
}
async function readImport(el){
 let f=el.files[0];el.value='';if(!f)return
 if(f.size>3000000){$('importInfo').textContent='El archivo supera 3 MB.';return}
 let d=draft,raw=await f.text();if(draft===d)importJSON(raw)
}
async function copyBrief(){
 const files=draft.items.map(m=>[filename(m),m.time||'Sin hora',acts[m.id]||'Sin asignar',m.star?'favorito':''].join(' | '))
 let prompt='Ayúdame a documentar Panama Crossroads 2027, Amador, Panamá, del 28 al 30 de enero. Pregúntame en un solo mensaje con quién fui, mi anécdota, mi momento favorito y si era mi primera vez. Después busca fuentes públicas, distingue la programación de lo que ocurrió y omite información que no puedas confirmar. No inventes canciones, clima ni horarios. Usa solo los nombres de archivo para vincular recuerdos. Devuelve únicamente JSON válido en este formato v0.2, omitiendo los campos de ejemplo vacíos. Usa identificadores de capítulo coherentes. '+JSON.stringify({version:'0.2',evento:{titulo:'Panama Crossroads',fecha:'2027-01-28'},capitulos:[{id:'c1',titulo:''}],media:[{origen:'nombre exacto',capitulo:'c1',pie:'',hora_local:'',destacado:false}],modulos:{clima:{detalle:'',confianza:''},artista_ficha:{nombre:'',datos:[{etiqueta:'',valor:''}]},linea_de_tiempo:{hitos:[{hora_local:'',texto:''}]},personal:{con_quien:[],nota:'',momento_favorito:''},setlist:{estado:'',nota:'',canciones:[]},prensa:[{titulo:'',url:''}]},fuentes:[{titulo:'',url:''}]})+'\nArtistas: '+draft.ids.map(i=>acts[i]).join(', ')+'\n'+files.join('\n')
 $('exchange').value=prompt
 try{await navigator.clipboard.writeText(prompt);$('importInfo').textContent='Pedido copiado. Pégalo en tu IA y reemplaza el texto por su respuesta.'}catch{$('exchange').select();$('importInfo').textContent='Copia el texto seleccionado y llévalo a tu IA.'}
}
function playSet(i){queue=slides.flatMap((m,j)=>m.id===i?[j]:[]);play(queue[0],true)}
