const acts=['Chuwi','Ghetto Kumbé','Los Cafres','Nicola Cruz','Milo J','KEENE','Eli Iwasa','Julio Victoria','Sonido Tupinamba'],pics=['show','lights','crowd','dj','lights','show','dj','crowd','lights'],stories=['Llegamos justo cuando el cielo cambió de color.','La percusión nos llevó hasta la primera fila.','Cantamos el coro con gente que acabábamos de conocer.','Nos perdimos entre las luces y el bajo.','Guardé el teléfono para escuchar el último tema.','Un baile más antes de volver a casa.','La pista seguía llena.','El bajo se sentía desde la entrada.','La despedida fue bailando.']
const demo={ids:[0,1,2,3,4,5],photos:{},note:'',dates:{},venues:{},fav:4},$=id=>document.getElementById(id),esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
let savedAlbum, data=demo,day=0,pos,paused,timer,draft,page,urls={},db
const date=i=>data.dates[i]||28+Math.floor(i%6/2),when=i=>date(i)+' ENE'+(data===demo?' · '+(i%2?'22:30':'18:45'):data.venues[i]?' · '+data.venues[i]:'')
function switchExample(){data=data===demo?savedAlbum:demo;day=0;render()}
function render(){
if(data!==demo)savedAlbum=data
$('example').hidden=!savedAlbum
$('example').textContent=data===demo?'Volver a mi álbum':'Explorar la demo'

for(let u of Object.values(urls))if(u.startsWith('blob:'))URL.revokeObjectURL(u)
urls={}
makeSlides();displayChapters()
$('start').textContent=data===demo?'Crear mi Flashback':'Editar mi Flashback'
$('replay').textContent=data===demo?'▶ Demo · 45 s':'▶ Mi recap · 45 s'
$('personal').textContent=data===demo?'':description(data)
let daysUsed=[...new Set(data.ids.map(date))]
$('filters').innerHTML=[0,...daysUsed].map(n=>'<button class="'+(day===n?'on':'')+'" onclick="day='+n+';render()">'+(n?n+' ene':'Todos')+'</button>').join('')
$('summary').textContent=(data===demo?'Ejemplo · ':'')+daysUsed.length+(daysUsed.length===1?' día · ':' días · ')+data.ids.length+(data.ids.length===1?' set · ':' sets · ')+slides.length+' recuerdos · Recap de 45 s'
$('artists').textContent=data.ids.map(i=>acts[i]).join('  /  ')
$('cards').innerHTML=data.ids.map((i,j)=>day&&date(i)!==day?'':'<button class="card" style="--pic:url('+cover(i)+')" onclick="playSet('+i+')"><small>'+esc(when(i))+'</small><strong>'+(data.fav===i?'★ ':'')+esc(acts[i])+'<em>▶ '+(slides.filter(m=>m.id===i).length+' · Ver set')+'</em></strong></button>').join('')
}
function description(d){return [d.crew?'Con '+d.crew:'',d.note,'Mi favorito fue '+acts[d.fav]+'.'].filter(Boolean).join(' · ')}
function edit(){
draft=data===demo?{ids:[],dates:{},venues:{},photos:{},days:[]}:structuredClone(data)
initGallery();$('exchange').value='';$('errors').textContent='';$('memo').value=draft.note||'';$('crew').value=draft.crew||'';page=0;choose();pane();$('editor').showModal()
}
function choose(){
$('days').innerHTML=[28,29,30].map(n=>'<button aria-pressed="'+draft.days.includes(n)+'" class="'+(draft.days.includes(n)?'on':'')+'" onclick="toggleDay('+n+')">'+n+' ene</button>').join('')
$('options').innerHTML=acts.map((a,i)=>'<label><input type=checkbox onchange="selectAct('+i+',this.checked)" '+(draft.ids.includes(i)?'checked':'')+'>'+esc(a)+'</label>').join('')
}
function toggleDay(n){draft.days=draft.days.includes(n)?draft.days.filter(x=>x!==n):[...draft.days,n].sort();choose()}
function selectAct(i,on){draft.ids=on?[...draft.ids,i]:draft.ids.filter(x=>x!==i)}
function addAct(){if(acts.length>=18){$('msg').textContent='Puedes tener hasta 18 artistas.';return}let a=$('extra').value.trim();if(!a)return;let i=acts.indexOf(a);if(i<0)i=acts.push(a)-1;if(!draft.ids.includes(i))selectAct(i,true);$('extra').value='';choose()}
function pane(){
$('editor').scrollTop=0;$('msg').textContent='';$('stage').textContent='Paso '+(page+1)+' de 3';$('progress').value=page+1
document.querySelectorAll('.pane').forEach((x,i)=>x.hidden=i!==page)
$('prev').textContent=page?'Atrás':'Cancelar';$('advance').textContent=['Añadir recuerdos','Preparar Flashback','Guardar y reproducir'][page]
}
function mediaFields(){
showImport();if(!draft.ids.includes(draft.fav))draft.fav=draft.ids[0]
$('media').innerHTML=draft.ids.map((i,j)=>{
if(!draft.days.includes(draft.dates[i]))draft.dates[i]=draft.days[Math.floor(j*draft.days.length/draft.ids.length)]
return '<div class=set><b>'+esc(acts[i])+'</b><button aria-label="Favorito '+esc(acts[i])+'" class=fav onclick="favorite('+i+')">'+(draft.fav===i?'★':'☆')+'</button><br><select aria-label="Día" onchange="draft.dates['+i+']=+this.value;refreshGallery()">'+draft.days.map(n=>'<option value="'+n+'" '+(draft.dates[i]===n?'selected':'')+'>'+n+' ene</option>').join('')+'</select><input aria-label="Escenario" placeholder="Escenario (opcional)" maxlength=30 value="'+esc(draft.venues[i]||'')+'" oninput="draft.venues['+i+']=this.value"><label>Inicio del set (opcional)<input type=time value="'+(draft.hours[i]||'')+'" onchange="draft.hours['+i+']=this.value;refreshGallery()"></label></div>'}).join('')
refreshGallery()
}
function favorite(i){draft.fav=i;document.querySelectorAll('.fav').forEach((b,j)=>b.textContent=draft.ids[j]===i?'★':'☆')}
$('editor').addEventListener('cancel',e=>{if(busy||$('advance').disabled)e.preventDefault()})
$('editor').addEventListener('close',()=>{clearThumbs();$('gallery').innerHTML='';draft=null})
async function go(n){
if(busy)return
if(n>0&&page===1&&draft.items.some(m=>m.id==null)){ $('msg').textContent='Asigna los archivos pendientes o quítalos para continuar.';$('batch').scrollIntoView({block:'center'});return }
if(n<0&&page===0)return $('editor').close()
if(n>0&&page===0&&(!draft.ids.length||!draft.days.length))return $('msg').textContent='Selecciona al menos un día y un artista.'
if(n>0&&page===2){
$('editor').querySelector('.close').disabled=true;$('prev').disabled=true; $('msg').textContent='Guardando en este dispositivo…';
$('advance').disabled=true
try{let album=structuredClone(draft);album.names=acts.slice();for(let i in album.photos)if(!album.ids.includes(+i))delete album.photos[i]
await new Promise((ok,fail)=>{let tx=db.transaction('albums','readwrite');tx.oncomplete=ok;tx.onabort=fail;tx.objectStore('albums').put(album,'mine')})
data=album;day=0;render();$('editor').close();openFilm()
}catch{$('msg').textContent='No se pudo guardar. Comprueba el almacenamiento de tu navegador o usa archivos más pequeños.'}finally{$('editor').querySelector('.close').disabled=false;$('advance').disabled=false;$('prev').disabled=false}return}
page+=n
if(page===1)mediaFields()
if(page===2){
draft.note=$('memo').value.trim();draft.crew=$('crew').value.trim();const clock=i=>orderTime(draft.hours[i]||draft.items.find(m=>m.id===i)?.time.slice(11));draft.ids.sort((a,b)=>draft.dates[a]-draft.dates[b]||clock(a).localeCompare(clock(b)))
$('recap').textContent=description(draft)
$('review').innerHTML=draft.ids.map(i=>'<p>'+draft.dates[i]+' ene · '+esc(acts[i])+' · '+(draft.items.some(m=>m.id===i)?draft.items.filter(m=>m.id===i).length+' archivo(s)':'Foto ilustrativa')+'</p>').join('')}
pane()
}
let original=false
function toggleOriginal(){original=!original;$('clip').muted=!original;$('nativeSound').textContent=original?'Silenciar':'Activar audio'}
function play(j,keep=false){
if(!keep)queue=slides.map((_,i)=>i)
let at=queue.indexOf(j)

pos=j;let m=slides[j],i=m.id,v=$('clip'),img=$('photo');v.pause();v.removeAttribute('src');v.hidden=!m.vid;img.hidden=!!m.vid
$('nativeSound').hidden=!m.vid;v.muted=!original;v.onloadedmetadata=null
let length=m.live?4:m.vid?12:3
if(m.vid){v.onloadedmetadata=()=>{if(Number.isFinite(v.duration))$('bar').max=Math.round(10*Math.min(m.live?4:30,Math.max(2,v.duration)))}
v.src=m.url;v.play().catch(()=>{if(original)toggleOriginal();v.play().catch(()=>{})})}else img.src=m.url
$('artist').textContent=chapter(m);$('time').textContent=when(i)+(m.hour?' · '+m.hour:'')+(m.star?' ★':'')+' · '+(at+1)+' / '+queue.length;$('caption').textContent=m.caption||(data===demo?stories[i]:acts[i]+(i===data.fav&&data.note?' · '+data.note:''))
$('next').textContent=at===queue.length-1?'Fin':'Siguiente';paused=false;$('pause').textContent='Pausa';$('bar').max=10*length;$('bar').value=0;if(!$('story').open)$('story').showModal();clearInterval(timer);timer=setInterval(()=>{if(!paused&&++$('bar').value>=$('bar').max)step(1)},100)}
function togglePause(){paused=!paused;$('pause').textContent=paused?'Continuar':'Pausa';if(slides[pos].vid)paused?$('clip').pause():$('clip').play()}
function step(n){let k=queue.indexOf(pos)+n;if(k>=queue.length)$('story').close();else play(queue[Math.max(0,k)],true)}
$('story').onclose=()=>{clearInterval(timer);$('clip').pause();original=false;$('nativeSound').textContent='Activar audio'}
function ticketView(){$('feedback').textContent='';$('line').textContent=$('artists').textContent;$('stub').showModal()}
function downloadPass(asCanvas=false){let c=document.createElement('canvas');c.width=900;c.height=1350;let g=c.getContext('2d');g.fillStyle='#ff98c9';g.fillRect(0,0,900,1350);g.fillStyle='#111';g.font='bold 32px Arial';g.fillText('✳ EL FLASHBACK     /     AYALA IA',60,100);g.font='154px A';g.fillText('PANAMA',60,305);g.fillText('CROSSROADS',60,485,780);g.font='bold 34px Arial';g.fillText('28–30 ENE 2027    ·    AMADOR, PANAMÁ',60,575,780);g.font='bold '+Math.min(34,Math.floor(410/data.ids.length))+'px Arial';data.ids.forEach((i,j)=>g.fillText(acts[i],60,670+j*Math.min(50,440/data.ids.length),760));for(let i=60;i<830;i+=11)g.fillRect(i,1140,2+i%8,90);g.font='28px Arial';g.fillText('Recuerdo digital · Sin validez de acceso',60,1290);if(asCanvas)return c;let a=document.createElement('a');a.href=c.toDataURL();a.download='Flashback-Crossroads-2027.png';a.click()}
async function shareCard(){
let c=document.createElement('canvas');c.width=1080;c.height=1920;let g=c.getContext('2d');g.fillStyle='#70e3df';g.fillRect(0,0,1080,1920);g.drawImage(downloadPass(true),90,250);g.font='46px A';g.fillStyle='#111';g.fillText('MI FESTIVAL   ✳   PANAMA CROSSROADS',90,175);g.fillText('★ '+acts[data.fav],90,1720,900)
let file=new File([await new Promise(ok=>c.toBlob(ok))],'Mi-Crossroads.png',{type:'image/png'})
if(navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file]});return}catch(e){if(e.name==='AbortError')return}}
let a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);$('feedback').textContent='Historia vertical preparada para descargar y compartir.'}
render()
let request=indexedDB.open('flashback27',1)
request.onupgradeneeded=()=>request.result.createObjectStore('albums')
request.onsuccess=()=>{db=request.result;let query=db.transaction('albums').objectStore('albums').get('mine');query.onsuccess=()=>{let old=JSON.parse(localStorage.getItem('flash27')||'null');if(query.result){data=query.result;acts.splice(0,acts.length,...data.names)}else if(old){data={...old,days:[28,29,30],dates:{},venues:{},fav:old.ids[0]};for(let i of data.ids)data.dates[i]=date(i)}render()}}
