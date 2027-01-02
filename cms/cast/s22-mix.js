export function roomTone(ac,bus,base,engineering=false){
 const samples=new Map(), looping=new Map(), active=new Set(), last=new Map()
 let enabled=false, indoor=0
 function stop(){
   for(const source of active)source.stop()
   active.clear();looping.clear()
 }
 function audible(){return enabled&&!document.hidden&&ac.state==='running'}
 function play(key,volume=.12,loop=false){
   if(!audible()||!samples.has(key)||active.size>=8)return false
   if(!loop&&ac.currentTime-(last.get(key)??-1)<.105)return true
   last.set(key,ac.currentTime)
   const source=ac.createBufferSource(),gain=ac.createGain()
   source.buffer=samples.get(key);source.loop=loop
   if(loop)looping.set(key,gain)
   gain.gain.value=volume;source.connect(gain);gain.connect(bus)
   active.add(source);source.onended=()=>{active.delete(source);source.disconnect();gain.disconnect()}
   source.start();return true
 }
 function mix(value){
   indoor=Math.min(1,Math.max(0,value))
   if(!audible())return
   for(const [k,v] of [['street',1-indoor],['room',indoor]]){
     if(!looping.has(k)&&v>0)play(k,0,true)
     looping.get(k)?.gain.setTargetAtTime(v*.38,ac.currentTime,.38)
   }
 }
 function gate(on){
   enabled=on
   if(!on)return stop()
   mix(indoor)
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 for(const key of ['road','heavy','street','room','click','drop',...engineering?['gpu','tray','power','fan','latch']:[]]){
   fetch(base+'s22-'+key+'.mp3').then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()})
    .then(b=>ac.decodeAudioData(b)).then(b=>samples.set(key,b)).catch(()=>{})
 }
 return {mix,gate,play}
}
