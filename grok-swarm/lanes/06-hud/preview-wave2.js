(function(){
'use strict';
const P=window.TDHUDPreview,$=id=>document.getElementById(id);
const stages=['damage','low','hit'].map(n=>{const e=document.createElement('div');e.hidden=true;document.body.appendChild(e);const x=TDHUD.create(e,{components:[],layout:'flat'});x.enableEffects({container:$('tdhud-stage-'+n),hold:true});x.element.hidden=true;return x;});
function paintStages(){stages[0].clearEffects();stages[0].damage(1);stages[2].clearEffects();stages[2].hit(45,1);stages[2].hit(245,.8);}
stages[1].setHealth(15);

paintStages();
let galleryTimer=null;

const row=(label,value,max,display)=>({label,value,max,display});
const character={
 name:'Operator',location:'Eastern campus',level:12,xp:780,xpNext:1200,maxLevel:100,
 summary:'Site power is stable. Two objectives remain on the current contract.',
 security:{name:'Security',points:2,note:'Guns, armor and staying alive',stats:[
 row('Health',135,200,'135'),row('Armor',18,60,'18%'),row('Damage',24,100,'+24%'),row('Critical chance',12,100,'12%'),row('Critical damage',160,250,'+160%'),row('Fire rate',15,100,'+15%'),row('Reload speed',22,100,'+22%'),row('Magazine',16,100,'+16%'),row('Blast size',8,100,'+8%'),row('Move speed',10,100,'+10%'),row('Recovery',20,100,'+20%')],
 branches:[row('Assault',6,18,'6 / 18'),row('Bulwark',4,16,'4 / 16'),row('Operator',3,15,'3 / 15')]},
 engineer:{name:'Engineer',points:1,note:'Building, repairing and earning',stats:[
 row('Building cost',12,100,'−12%'),row('Unit strength',20,100,'+20%'),row('Repair speed',35,100,'+35%'),row('Sentry damage',10,100,'+10%'),row('Pod output',15,100,'+15%'),row('Power and cooling',18,100,'+18%'),row('Cash earned',8,100,'+8%'),row('Contract pay',14,100,'+14%'),row('Loot luck',6,100,'+6%'),row('Experience',10,100,'+10%')],
 branches:[row('Infrastructure',7,18,'7 / 18'),row('Defense grid',3,16,'3 / 16'),row('Operations',3,15,'3 / 15')]}
};
function log(s){$('tdhud-w2-log').textContent=s;}
const inline=TDHUD.renderCharacter('#tdhud-character',Object.assign({},character,{closeLabel:false}),'pause');
$('tdhud-character').addEventListener('tdhud:panel',e=>{
 const a=e.detail.action;
 if(e.target!==$('tdhud-character'))return;
 log('Panel action: '+a);
 if(a==='character')hud().openCharacter(Object.assign({},character));
});
const host=document.createElement('div');host.hidden=true;document.body.appendChild(host);
let fx=TDHUD.create(host,{components:[],layout:'flat',effects:true});
function hud(){return fx;}
const contract={
 id:'demo-cold-start',title:'Cold Start',briefing:'The eastern campus has gone quiet. Restore power to the first server hall and get its cooling loop running before the evening surge.',
 speaker:'Operations desk',
 objectives:['Enter the server pod'],
 choices:[
 {id:'engineer',label:'Engineer',selected:true,objectives:['Balance the power supply','Prime the coolant loop']},
 {id:'security',label:'Security',objectives:['Check the entrance log','Secure the perimeter']}
 ],
 reward:['1,000 credits','250 XP','Phase wrench'],
 onClose:d=>log('Contract: '+d.action+(d.choice?' ('+d.choice+')':'')+'.')
};
const objective={id:'demo-objective',title:'Restore the cooling loop',kicker:'Objective update',briefing:'Carry the cooling cartridge to the eastern hall and install it.',objectives:[{text:'Enter the server pod',done:true},'Install the cooling cartridge',{text:'Recover spare conductors',optional:true}],reward:'100 XP',acceptLabel:'Continue',declineLabel:'Later',onClose:d=>log('Objective: '+d.action+'.')};

let touch=TDHUD.createTouch?null:null;
const existing=$('tdhud-existing-touch');
function makeTouch(mode){
 if(touch)touch.destroy();
 const useExisting=mode!=='standalone';
 existing.hidden=!useExisting;
 touch=TDHUD.createTouch('#tdhud-touch',{
  mode,events:true,
  existing:useExisting?'#tdhud-existing-touch':undefined,
  onEvent:e=>{
   if(e.action==='move'&&e.phase==='move')return;
   $('tdhud-touch-status').textContent='Event: '+e.action+' · '+e.phase+(e.tool?' · '+e.tool.name:'');
  }
 });
 touch.setLargeText(document.body.classList.contains('tdhud-preview-large'));
 $('tdhud-touch-status').textContent='Touch controls: '+(touch.mode==='skin'?'existing controls skinned; no listeners added':touch.mode);
}
// The standalone demo is the initial view so every new control can be tried.
makeTouch('standalone');
$('tdhud-touch-mode').value='standalone';
$('tdhud-touch-mode').addEventListener('change',e=>makeTouch(e.target.value));
const board=TDHUD.skinContractBoard('#tdhud-board-preview');

$('tdhud-angle').addEventListener('input',e=>$('tdhud-angle-out').textContent=e.target.value);
document.querySelectorAll('[data-tdhud-w2]').forEach(b=>b.addEventListener('click',()=>{
 const a=b.dataset.tdhudW2;
 let ok=true;
 switch(a){
 case 'damage':fx.damage(.9);log('Damage vignette shown.');break;
 case 'low':fx.setHealth(15);log('Low-health vignette shown.');break;
 case 'hit':fx.hit(Number($('tdhud-angle').value),1);log('Hit from '+$('tdhud-angle').value+' degrees.');break;
 case 'clear':fx.clearEffects().setHealth(100).setLowHealth(false);log('Effects cleared.');break;
 case 'contract':ok=fx.openContract(contract);break;
 case 'objective':ok=fx.openObjective(objective);break;
 case 'pause':ok=fx.openPause(Object.assign({},character,{onAction:d=>{log('Pause action: '+d.action+'.');if(d.action==='character')fx.openCharacter(Object.assign({},character));}}));break;
 case 'character':ok=fx.openCharacter(Object.assign({},character));break;
 case 'wheel':
  if(touch.mode!=='standalone'){makeTouch('standalone');$('tdhud-touch-mode').value='standalone';}
  touch.setWheel($('tdhud-touch').querySelector('.tdhud-wheel').hidden);
  $('tdhud-w2-touch-section').scrollIntoView({block:'nearest'});
  break;
 case 'level':
  character.xp+=240;
  if(character.xp>=character.xpNext){character.xp-=character.xpNext;character.level++;}
  inline.update(Object.assign({},character,{closeLabel:false}));log('Level '+character.level+', '+character.xp+' XP.');break;
 }
 if(ok===false)log('Close the current dialog before opening another.');
}));
document.querySelector('[data-tdhud-demo="large"]').addEventListener('click',()=>{
 const v=document.body.classList.contains('tdhud-preview-large');
 [fx,...stages].forEach(x=>x.setLargeText(v));
 document.querySelectorAll('.tdhud').forEach(x=>x.classList.toggle('tdhud-large',v));
 touch.setLargeText(v);
});
document.querySelector('[data-tdhud-demo="reset"]').addEventListener('click',()=>{fx.clearEffects().setHealth(100).setLowHealth(false);});
if(document.body.classList.contains('tdhud-preview-large')){
 [fx,...stages].forEach(x=>x.setLargeText(true));
 document.querySelectorAll('.tdhud').forEach(x=>x.classList.add('tdhud-large'));
}
window.TDHUDWave2={fx,stages,get touch(){return touch;},makeTouch,paintStages,stopGallery(){clearInterval(galleryTimer);},inline,board,character,contract};
})();
