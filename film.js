const screen27=$('screen27'),g=screen27.getContext('2d',{alpha:false}),B=60/128,P='#ff96c9',C='#7deadd',K='#101011',W='#fffaf3'
let ac,master,track,source,seek=0,origin=0,raf,playing=false,muted=false,recording=false,recorder,outURL,token=0,playlist=[],active=-1,discard=false,exportStream
const cache={}, loadImg=src=>{if(cache[src])return cache[src];let im=new Image();im.src=src;cache[src]=im;return im}
const feature=document.createElement('video');feature.muted=true;feature.playsInline=true;feature.loop=true
function box(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h)}
function text27(str,x,y,size,color=W,width=590,face='A'){
 g.font=(face==='A'?'':'bold ')+size+'px '+face;g.fillStyle=color;g.textAlign='center';g.fillText(str,x,y,width)
}
function wrap(str,y,size,max=560){
 g.font='bold '+size+'px Arial';let lines=[],line=''
 for(let w of str.split(' ')){if(line&&g.measureText(line+' '+w).width>max){lines.push(line);line=''}line+=(line?' ':'')+w}
 lines.push(line);lines.forEach((l,i)=>text27(l,360,y+(i-(lines.length-1)/2)*size*1.16,size,W,max,'Arial'))
}
function fillImage(img,x,y,w,h,scale=1,pan=0){
 let iw=img.videoWidth||img.naturalWidth||img.width,ih=img.videoHeight||img.naturalHeight||img.height
 if(!iw||!ih)return
 let k=Math.max(w/iw,h/ih)*scale
 g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.drawImage(img,x+(w-iw*k)*(.5+pan),y+(h-ih*k)/2,iw*k,ih*k);g.restore()
}
function stamp27(str,y,angle,color=K,ink=W){
 g.save();g.translate(360,y);g.rotate(angle);g.font='bold 25px Arial';let w=Math.min(600,g.measureText(str).width+60);box(-w/2,-30,w,60,color);text27(str,0,9,25,ink,w-26,'Arial');g.restore()
}
let trio=[],trioAt=-1
function stopTrio(){for(let v of trio){v.pause();v.removeAttribute('src')}trio=[];trioAt=-1}
function splitShot(j,u){
 let ms=playlist[j].group
 if(trioAt!==j){
 stopTrio();trioAt=j
 trio=ms.map(m=>{let v=document.createElement('video');v.muted=true;v.playsInline=true;v.loop=true;v.src=m.url;if(playing)v.play().catch(()=>{});return v})
 }
 ms.forEach((m,k)=>fillImage(trio[k].readyState>=2?trio[k]:loadImg(m.thumb||'dj.jpg'),0,k*428,720,424,1+.06*u))
 box(0,0,720,1280,'#0003')
}
function chooseFilm(){
 let pool=slides.filter(m=>m.file)
 if(!pool.length)pool=slides
 const blocks=[]
 for(let i=0;i<pool.length;i++){
 let group=pool.slice(i,i+3),m=pool[i]
 if(pool.length>=14&&group.length===3&&group.every(x=>x.vid&&x.id===m.id&&chapter(x)===chapter(m))&&blocks.filter(x=>x.group).length<2){
 blocks.push({...m,group,star:group.some(x=>x.star)});i+=2
 }else blocks.push(m)
 }
 const picks=[]
 function spread(candidates){
 while(picks.length<12&&candidates.length){
 let distance=x=>picks.length?Math.min(...picks.map(y=>Math.abs(blocks.indexOf(x)-blocks.indexOf(y)))):0
 candidates.sort((a,b)=>distance(b)-distance(a));picks.push(candidates.shift())
 }}
 spread(blocks.filter(x=>x.star))
 spread(blocks.filter((m,i)=>!picks.some(x=>x.id===m.id)&&blocks.findIndex(x=>x.id===m.id)===i))
 spread(blocks.filter(x=>!picks.includes(x)))
 picks.sort((a,b)=>blocks.indexOf(a)-blocks.indexOf(b))
 playlist=Array(12)
 for(let j=0;j<12;j++)playlist[j]={interlude:true,id:data.ids[j%data.ids.length],url:'fondo-textura-3000-960.webp'}
 picks.forEach((m,i)=>playlist[Math.round(i*11/Math.max(1,picks.length-1))]=m)
}
function interlude(j,u){
 let m=playlist[j],n=acts[m.id]
 box(0,0,720,1280,j%2?P:C)
 let count=slides.filter(x=>x.file).length
 let cards=[['MI FESTIVAL','AMADOR'],['EN EL CARTEL',n],['MI RECUERDO',data.crew||'CROSSROADS'],['DÍA '+date(m.id),'ENERO'],['EN MI GALERÍA',count?count+' ARCHIVOS':'MI DEMO'],['MI ESCENARIO',data.venues[m.id]||'PANAMÁ'],['EN VIVO',n],['MI FAVORITO',acts[data.fav]],['EL LUGAR','AMADOR'],['RECUERDOS',String(slides.length)],['EL AÑO','2027'],['HASTA LA','PRÓXIMA']]
 let [label,value]=cards[j]
 text27('✳',360,486,210+30*u,K,420,'Arial')
 stamp27(label,571,-.05)
 text27(value.toUpperCase(),360,805+(1-ease(u*4))*130,164,K)
}
function backdrop(j,u){
 let m=playlist[j]
 if(trioAt!==-1&&trioAt!==j)stopTrio()
 if(m.interlude||m.group){feature.pause();active=-1;if(m.group)splitShot(j,u);else interlude(j,u);return m}
 let im=loadImg(m.vid?m.thumb||'dj.jpg':m.url)
 if(active!==j){
 active=j;feature.pause()
 if(m.vid){feature.src=m.url;if(playing)feature.play().catch(()=>{})}
 }
 if(m.vid&&feature.readyState>=2&&feature.src===m.url)im=feature
 fillImage(im,0,0,720,1280,1.02+.12*u,(j%2?1:-1)*(.1-.2*u))
 let grad=g.createLinearGradient(0,0,0,1280);grad.addColorStop(0,'#0007');grad.addColorStop(.4,'#0000');grad.addColorStop(1,'#000f');box(0,0,720,1280,grad)
 return m
}
function draw27(t){
 let b=t/B
 if(trioAt!==-1&&!(b>=8&&b<24||b>=40&&b<72))stopTrio()
 let p=b%1,beat=Math.exp(-6*p),texture=loadImg('fondo-textura-3000-960.webp'),days=[...new Set(data.ids.map(date))]
 box(0,0,720,1280,K)
 if(b<8){
 fillImage(texture,0,0,720,1280,1.08-.008*b)
 let spin=loadImg('musica-bola-disco.webp')
 g.save();g.translate(360,312);g.rotate(.08*Math.cos(b));if(spin.naturalWidth)g.drawImage(spin,-144-5*beat,-145,288+10*beat,290);g.restore()
 text27('PANAMA',360-800*(1-ease(b)),615,184,K)
 text27('CROSSROADS',360+800*(1-ease(b-.36)),775,148,K)
 stamp27('AMADOR   /   ENERO 2027',855,-.055)
 for(let sign of [-1,1]){let im=loadImg(sign<0?'ella.webp':'personaje-el.webp');if(im.naturalWidth)g.drawImage(im,sign<0?0:496,935+270*(1-ease(b-1.3)),225,225*im.naturalHeight/im.naturalWidth)}
 }else if(b<24){
 let j=Math.floor((b-8)/4),u=(b-8)%4/4,m=backdrop(j,u)
 if(!m.interlude){stamp27((m.title||when(m.id)).toUpperCase(),690,-.04,C,K)
 text27(acts[m.id].toUpperCase(),360,900+175*(1-ease(u*5)),150)}
 }else if(b<40){
 let n=Math.floor((b-24)/8),u=(b-24)%8,val=n?data.ids.length:days.length
 box(0,0,720,1280,n?P:C)
 g.save();g.translate(360,568);g.rotate(b*.04);for(let k=0;k<24;k++){g.rotate(Math.PI/12);box(268,0,145+30*beat,8,n?'#e952a1':'#20cabc')}g.restore()
 text27(String(Math.round(val*ease(u/2))).padStart(2,'0'),360,751,425,K)
 stamp27(n?(val===1?'ARTISTA':'ARTISTAS'):(val===1?'DÍA DE FESTIVAL':'DÍAS DE FESTIVAL'),849,n?.045:-.045)
 }else if(b<72){
 let cuts=[40,43,48,52,56,59,64,67,72],idx=cuts.findIndex(x=>x>b)-1
 let j=4+idx,u=(b-cuts[idx])/(cuts[idx+1]-cuts[idx]),m=backdrop(j,u)
 if(!m.interlude){
 let im=loadImg(m.vid?m.thumb||'dj.jpg':m.url)
 if(j%2===0&&!m.group){
 g.save();g.translate(360,545+490*(1-ease(u*5)));g.rotate(.07-.11*u)
 box(-296,-287,592,585,W);fillImage(m.vid&&feature.readyState>=2?feature:im,-281,-272,562,500,1.01+u*.08)
 text27(m.star?'★  MI FAVORITO':'AMADOR   /   '+date(m.id)+' ENE',0,275,25,K,500,'Arial');g.restore()
 }
 text27(acts[m.id].toUpperCase(),360,975,102)}
 }else if(b<84){
 let m=slides.find(x=>x.id===data.fav&&x.star)||slides.find(x=>x.id===data.fav)
 fillImage(loadImg(cover(m.id)),0,0,720,1280,1.14-(b-72)*.01);box(0,0,720,1280,'#09061a99')
 stamp27('★  MI SET FAVORITO',347,-.06,P,K)
 text27(acts[m.id].toUpperCase(),360,581,146,W)
 wrap(data.note|| (data.crew?'Con '+data.crew:'Mi momento de la noche'),798,39)
 }else{
 fillImage(texture,0,0,720,1280)
 g.save();g.translate(360,588+750*(1-ease((b-84)/2)));g.rotate(-.055+.012*Math.sin(b))
 box(-284,-380,568,760,K);text27('MI FLASHBACK',0,-273,72,C,465)
 text27('PANAMA',0,-86,134);text27('CROSSROADS',0,34,106,W,490)
 text27(days.join(' · ')+' ENE 2027',0,123,32,P,470,'Arial')
 for(let a=-219;a<217;a+=10)box(a,195,2+Math.abs(a)%7,76,W)
 text27('RECUERDO DIGITAL   /   AYALA IA',0,326,20,W,460,'Arial');g.restore()
 }
 if(b>=24&&b<40||b>=72){if(active!==-1){feature.pause();active=-1}}
 stamp27(data===demo?'EL FLASHBACK   /   DEMO':'EL FLASHBACK   /   2027',127,0)
 for(let cut of [8,24,32,40,72,84])if(Math.abs(b-cut)<.38){
 let a=(b-cut+.38)/.76;box(-1440+2160*a,0,1440,1280,cut%3?P:C)}
}
const mime27=window.MediaRecorder&&screen27.captureStream&&['video/mp4;codecs=avc1.42E01F,mp4a.40.2','video/mp4','video/webm;codecs=vp8,opus','video/webm'].find(m=>MediaRecorder.isTypeSupported(m))
function info27(s){$('notice').textContent=s}
function ready27(){
 $('hold').textContent=playing?'Pausa':seek>=45?'Repetir':'Seguir'
 $('sound').textContent=muted?'Activar audio':'Silenciar'
 $('saveFilm').textContent=recording?'Cancelar':mime27?.includes('mp4')?'Exportar MP4':'Exportar WebM'
 $('saveFilm').hidden=!mime27||!$('getFilm').hidden
 $('scrub').disabled=$('hold').disabled=$('sound').disabled=recording
}
function stopSound(){if(source){source.onended=null;source.stop();source.disconnect();source=null}}
function stop27(){
 cancelAnimationFrame(raf);stopSound();feature.pause();stopTrio();playing=false
}
function frame27(){
 if(!playing)return
 seek=Math.min(45,Math.max(0,ac.currentTime-origin));draw27(seek);$('scrub').value=seek
 if(seek>=45){stop27();if(recording)finish27(false);ready27();return}
 raf=requestAnimationFrame(frame27)
}
function run27(){
 stop27();if(seek>=45)seek=0;active=-1;playing=true
 ac.resume().catch(()=>{});origin=ac.currentTime-seek
 if(track){source=ac.createBufferSource();source.buffer=track;source.connect(master);source.start(0,seek)}
 ready27();frame27()
}
async function openFilm(){
 let id=++token;seek=0;active=-1;chooseFilm();$('getFilm').hidden=true;$('film').showModal();info27('Preparando tu Flashback…')
 $('scrub').disabled=$('hold').disabled=$('sound').disabled=$('saveFilm').disabled=true
 if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.connect(ac.destination)}
 ac.resume().catch(()=>{})
 let images=['fondo-textura-3000-960.webp','musica-bola-disco.webp','ella.webp','personaje-el.webp',cover(data.fav),...playlist.flatMap(m=>(m.group||[m]).map(x=>x.vid?x.thumb||'dj.jpg':x.url))]
 await Promise.all([document.fonts.load('50px A'),...Array.from(new Set(images)).map(s=>loadImg(s).decode().catch(()=>{})),track||fetch('amador.mp3').then(r=>r.arrayBuffer()).then(buf=>ac.decodeAudioData(buf)).then(a=>track=a).catch(()=>{})])
 if(token!==id)return
 $('saveFilm').disabled=false;info27(!track?'Música no disponible.':!mime27?'Este navegador permite ver el recap sin exportarlo.':'')
 run27()
}
function pauseFilm(){if(playing){stop27();ready27()}else run27()}
function muteFilm(){muted=!muted;master.gain.value=muted?0:1;ready27()}
$('scrub').oninput=e=>{seek=+e.target.value;if(playing)run27();else{draw27(seek);ready27()}}
function finish27(cancel){
 discard=cancel;recording=false;stop27()
 if(recorder&&recorder.state!=='inactive')recorder.stop()
 $('saveFilm').disabled=true;info27(cancel?'Exportación cancelada.':'Preparando descarga…');ready27()
}
function recordFilm(){
 if(recording)return finish27(true)
 let chunks=[],id=token,dest=ac.createMediaStreamDestination()
 master.connect(dest)
 try{
 exportStream=screen27.captureStream(30);exportStream.addTrack(dest.stream.getAudioTracks()[0])
 recorder=new MediaRecorder(exportStream,{mimeType:mime27,videoBitsPerSecond:4800000})
 recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
 recorder.onerror=()=>{if(recording)finish27(true);info27('No se pudo exportar en este navegador.')}
 let stream=exportStream,format=recorder.mimeType||mime27
 recorder.onstop=()=>{
 stream.getTracks().forEach(t=>t.stop());master.disconnect(dest)
 if(token!==id)return
 $('saveFilm').disabled=false
 if(discard)return
 if(!chunks.length){info27('No se generó el video. Prueba otro navegador.');return}
 if(outURL)URL.revokeObjectURL(outURL)
 let mp4=format.includes('mp4'),link=$('getFilm')
 outURL=URL.createObjectURL(new Blob(chunks,{type:mp4?'video/mp4':'video/webm'}))
 link.href=outURL;link.download='Mi-Flashback-2027.'+(mp4?'mp4':'webm');link.hidden=false;$('saveFilm').hidden=true;info27('Tu video está listo. Toca Descargar para guardarlo.')
 }
 $('getFilm').hidden=true;seek=0;discard=false;recording=true;draw27(0);recorder.start();run27()
 info27('Mantén la pantalla activa durante 45 s.'+(muted?' Sin música.':''))
 }catch(e){master.disconnect(dest);exportStream?.getTracks().forEach(t=>t.stop());recording=false;ready27();info27('Tu navegador no pudo iniciar la exportación.')}
}
function closeFilm(){$('film').close()}
$('film').onclose=()=>{token++;if(recording)finish27(true);stop27();feature.removeAttribute('src');feature.load();for(let k in cache)delete cache[k];if(outURL)URL.revokeObjectURL(outURL);outURL=null}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing){if(recording)finish27(true);else pauseFilm()}})
const ease=x=>1-(1-Math.max(0,Math.min(1,x)))**4
