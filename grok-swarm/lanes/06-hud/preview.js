(function(){
'use strict';
const items=[
{id:'scrap',name:'Copper scrap',icon:'battery',rarity:'common',qty:12,type:'Material',description:'Salvaged conductors from a retired server row. Reuse them to wire a new hall.',stats:{Salvage:4,Weight:'1 kg'},equippable:false},
{id:'wrench',name:'Patch wrench',icon:'wrench',rarity:'common',type:'Tool',description:'Brings damaged racks back online one panel at a time.',stats:{Repair:'+12',Cooldown:'3 s'},cooldown:3,ammo:'∞'},
{id:'hammer',name:'Rivnut rammer',icon:'hammer',rarity:'uncommon',type:'Tool',description:'A counterweighted breaker head for stubborn training structures.',stats:{Impact:28,Cooldown:'4 s'},cooldown:4},
{id:'coolant',name:'Frost cell',icon:'coolant',rarity:'uncommon',qty:3,type:'Cooling',description:'Sealed cooling cartridge. Keeps a busy compute hall in its comfort zone.',stats:{Cooling:'+20',Charges:3},equippable:false},
{id:'pulse',name:'Arc lantern',icon:'pulse',rarity:'rare',type:'Defense',description:'A fictional pulse emitter that sends shielding ripples across the defensive line.',stats:{Shield:45,Cooldown:'6 s'},cooldown:6,ammo:'24 / 48'},
{id:'dozer',name:'Quarry dozer',icon:'dozer',rarity:'epic',type:'Vehicle',description:'Heavy-duty yard machine with a reinforced demolition blade.',stats:{Impact:65,Armor:40,Cooldown:'5 s'},cooldown:5},
{id:'drone',name:'Kite drone',icon:'drone',rarity:'rare',type:'Support',description:'A compact inspection drone that highlights faults across the campus.',stats:{Range:'80 m',Battery:'90%'},cooldown:4},
{id:'core',name:'Sunwell core',icon:'core',rarity:'legendary',type:'Power module',description:'The heart of the next expansion. One core, a whole new skyline.',stats:{Output:'+100 MW',Efficiency:'98%'},cooldown:8},
{id:'crate',name:'Supply crate',icon:'crate',rarity:'common',qty:2,type:'Supplies',description:'A mixed crate of spare panels and cable ties.',stats:{Supplies:2},equippable:false},
{id:'fan',name:'Twin condenser',icon:'coolant',rarity:'epic',type:'Cooling',description:'Two cooling loops share the load during peak traffic.',stats:{Cooling:'+60',Draw:'2 MW'},equippable:false},
{id:'rack',name:'Orbit rack',icon:'uptime',rarity:'legendary',type:'Computing',description:'A modular compute tower built for gigawatt campuses.',stats:{Capacity:'+240',Uptime:'99.99%'},equippable:false}
];
const byId=Object.fromEntries(items.map(i=>[i.id,i]));
const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
const hud=TDHUD.init($('tdhud-main'),{capacity:12,hotkeysEnabled:true,toastDuration:params.has('shot')?120000:4500});
const others=[];
let mission,lootIndex=0;

function mount(parent,components,opts={}){
 const el=document.createElement('div');$(parent).appendChild(el);
 const h=TDHUD.create(el,Object.assign({components,layout:'flat'},opts));others.push(h);return h;
}
function sync(){
 const s=hud.getState();
 for(const k of ['health','uptime','heat']){$('tdhud-'+k).value=s[k].value;$('tdhud-'+k+'-out').textContent=Math.round(s[k].value)+(k==='health'?'':'%');}
 $('tdhud-power').value=Math.round(Math.log(s.growth/10)/Math.log(100)*1000);
 $('tdhud-power-out').textContent=s.growth>=1000?+(s.growth/1000).toFixed(2)+' GW':Math.round(s.growth)+' MW';
}
function reset(){
 hud.setHealth(78,100).setUptime(92,100).setHeat(36,100).setGrowth(180);
 hud.setWeapons([byId.dozer,byId.pulse,byId.wrench]);hud.equip(0);hud.setCooldown(1,4.2,6);
 hud.setInventory(items,12).select(7);
 mission={title:'Light up the eastern campus',description:'Bring the new server hall online before the evening traffic surge.',objectives:[
 {text:'Restore the cooling loop',current:1,target:1},
 {text:'Install power modules',current:3,target:5},
 {text:'Clear the old storage yard',current:0,target:1},
 {text:'Recover spare conductors',current:2,target:4,optional:true}
 ],reward:'Sunwell core + 250 XP'};
 hud.setMission(mission);hud.clearToasts();lootIndex=0;
 hud.toast({id:'copper',name:'Copper scrap',icon:'battery',rarity:'common',qty:4});
 hud.toast({id:'frost',name:'Frost cell',icon:'coolant',rarity:'uncommon',qty:1});
 sync();
}
for(const [k,method] of [['health','setHealth'],['uptime','setUptime'],['heat','setHeat']]){
 $('tdhud-'+k).addEventListener('input',e=>{hud[method](Number(e.target.value));sync();});
}
$('tdhud-power').addEventListener('input',e=>{hud.setGrowth(10*Math.pow(100,Number(e.target.value)/1000));sync();});
function loot(){
 const l=[
 {id:'copper',name:'Copper scrap',icon:'battery',rarity:'common',qty:4},
 {id:'frost',name:'Frost cell',icon:'coolant',rarity:'uncommon',qty:1},
 {id:'sun',name:'Sunwell core',icon:'core',rarity:'legendary',qty:1},
 {id:'drone',name:'Kite drone',icon:'drone',rarity:'rare',qty:1},
 {id:'fan',name:'Twin condenser',icon:'coolant',rarity:'epic',qty:1}
 ];
 hud.toast(l[lootIndex++%l.length]);
}
const cards=['wrench','hammer','pulse','dozer','core'];
cards.forEach(k=>{const el=document.createElement('div');$('tdhud-cards').appendChild(el);TDHUD.renderCard(el,byId[k]);});
[['Stable',100,100,12],['Warning',42,40,78],['Critical',12,8,96]].forEach(([name,h,u,t])=>{
 const x=mount('tdhud-states',['vitals']);x.setHealth(h).setUptime(u).setHeat(t);
 x.element.querySelector('.tdhud-title-main').lastChild.textContent=name;
});
[10,100,1000].forEach(v=>mount('tdhud-growths',['growth']).setGrowth(v));
mount('tdhud-empty',['inventory'],{capacity:4});
mount('tdhud-empty',['weapons']);
mount('tdhud-empty',['mission']).setMission({title:'First hall online',description:'The campus is running under its own power.',objectives:[{text:'Connect the backup generator',done:true},{text:'Install cooling units',current:3,target:3}],reward:'100 XP'});
mount('tdhud-empty',['toasts']);

["icon-health","icon-uptime","icon-heat","icon-power","icon-dozer","icon-wrench","icon-hammer","icon-pulse","icon-drone","icon-coolant","icon-core","icon-battery","icon-mission","icon-check","icon-close","icon-warning","icon-crate","icon-move","rarity-common","rarity-uncommon","rarity-rare","rarity-epic","rarity-legendary","frame-panel","frame-slot","emblem-demolition"].forEach(n=>{
 const el=document.createElement('div');el.className='tdhud-icon-sample';
 const img=document.createElement('img');img.src='assets/'+n+'.svg';img.alt='';
 const label=document.createElement('span');label.textContent=n.replace(/^(icon|rarity)-/,'');
 el.append(img,label);$('tdhud-icons').appendChild(el);
});
let large=false;
function setLarge(v){
 large=!!v;
 [hud,...others].forEach(h=>h.setLargeText(large));
 document.querySelectorAll('.tdhud').forEach(h=>h.classList.toggle('tdhud-large',large));
 document.body.classList.toggle('tdhud-preview-large',large);
 document.querySelector('[data-tdhud-demo="large"]').setAttribute('aria-pressed',String(large));
}
document.querySelectorAll('[data-tdhud-demo]').forEach(b=>b.addEventListener('click',()=>{
 switch(b.dataset.tdhudDemo){
 case 'normal':hud.setHealth(100).setUptime(100).setHeat(12);break;
 case 'warning':hud.setHealth(42).setUptime(40).setHeat(78);break;
 case 'critical':hud.setHealth(12).setUptime(8).setHeat(96);break;
 case 'loot':loot();break;
 case 'burst':for(let i=0;i<4;i++)loot();break;
 case 'use':hud.use();break;
 case 'mission':{
   const o=mission.objectives.find(o=>o.current<o.target);
   if(o){o.current++;hud.setMission(mission);}
   break;
 }
 case 'large':setLarge(!large);break;
 case 'reset':reset();break;
 }
 sync();
}));
reset();
if(params.has('large'))setLarge(true);
window.TDHUDPreview={hud,others,setLarge,items};
})();
