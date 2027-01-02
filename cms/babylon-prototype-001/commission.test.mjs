import {fit,fitB,lot,remainingCash,write,reserve} from './lot.js'
import {record} from './campaign.mjs'
import assert from 'node:assert/strict'
import {plan,choices} from './lot.js'
let raw=JSON.stringify({v:1,n:15,lot05B:plan.map((s,i)=>[choices(i)[0],s.defaultRotation])})
const orig=raw,st={getItem:()=>raw,setItem:(k,v)=>raw=v}
const deny=f=>{let prev=raw;assert.throws(f);assert.equal(prev,raw)}
deny(()=>remainingCash(4199,1))
deny(()=>fitB(st,raw,1))
deny(()=>fitB(st,raw,'validate'))
raw=JSON.stringify({...JSON.parse(orig),lot05B:JSON.parse(orig).lot05B.slice(0,40)})
deny(()=>fitB(st,raw,0))
for(let v of [[1,0,false],[1,3,true],[1,5,false],[2,4,true],null])deny(()=>lot(JSON.stringify({...JSON.parse(orig),rackB:v})))
raw=orig
fitB(st,raw,0)
deny(()=>write(st,raw,null));deny(()=>fitB(st,orig,0));deny(()=>fitB(st,raw,0))
fitB(st,raw,'undo');assert.equal(raw,orig)
raw=JSON.stringify({...JSON.parse(orig),hardware:[4,true],story:3,supply:1,rush:{v:1,count:1,rep:-10,remaining:62000}})
const old=raw
for(const x of [0,1,2,3,'validate'])fitB(st,raw,x)
deny(()=>fitB(st,raw,'validate'))
assert.equal(lot(old).funds.siteCash-lot(raw).funds.siteCash,9350)
assert.equal(lot(old).funds.componentCredits,lot(raw).funds.componentCredits)
for(let j=0;j<4;j++){fitB(st,raw,'undo');assert.equal(lot(raw).checked,false)}
assert.equal(raw,old)
raw=orig
fitB(st,raw,0);reserve(st,raw,0);fit(st,raw,0);fitB(st,raw,1);record(st,raw,'secured');record(st,raw,'arrival')
assert.equal(lot(raw).bCount,2);assert.equal(lot(raw).installed,1);assert.equal(lot(raw).supply,1)
console.log('PASS stale, duplicate, insufficient funds, malformed, completed A, undo parity, mixed reservation and story')
import {activate,capacity} from './lot.js'
raw=old
for(const x of [0,1,2,3,'validate'])fitB(st,raw,x)
const base=raw,balance=lot(raw).funds.siteCash
const start=x=>activate(st,raw,x)
deny(()=>start('commission'));deny(()=>start('cool'))
fit(st,raw,'undo');deny(()=>start('feed'));fit(st,raw,3);assert.equal(raw,base)
start('feed');deny(()=>start('commission'));deny(()=>start('feed'))
start('cool');assert.deepEqual(lot(raw).audit,{power:82,heat:72,supply:90,cooling:75,ready:true})
start('commission');deny(()=>start('commission'));deny(()=>activate(st,base,'feed'))
const final=raw
assert.equal(lot(raw).funds.siteCash,balance+2500)
for(let i=0;i<3;i++){
 fitB(st,raw,'undo');assert(!lot(raw).online);fitB(st,raw,3);fitB(st,raw,'validate')
 fit(st,raw,'undo');assert(!lot(raw).online);fit(st,raw,3)
 assert.equal(raw,final);deny(()=>start('commission'))
}
for(let i=0;i<4;i++){fit(st,raw,'undo');fitB(st,raw,'undo')}
write(st,raw,null);assert.equal(lot(raw).grid,4)
write(st,raw,JSON.parse(final).lot05B.at(-1))
for(let i=0;i<4;i++){fit(st,raw,i);fitB(st,raw,i)}
fitB(st,raw,'validate');start('feed');start('cool')
assert.equal(raw,final);assert(lot(raw).online);deny(()=>start('commission'))
for(let a=0;a<=4;a++)for(let b=0;b<=4;b++)for(let flag of [0,1,2,3])assert.equal(capacity(a,b,flag).ready,a===4&&b===4&&flag===3)
console.log('PASS 100 loadouts, stale, missing utilities, duplicate, rebuild, reinstall, Rush and story')
import {linkRacks} from './lot.js'
const connect=on=>linkRacks(st,raw,on)
const untouched=raw
assert.equal(lot(raw).clusterGPUs,0)
for(const value of [null,false,0,2,'1',{}])deny(()=>lot(JSON.stringify({...JSON.parse(raw),fabric:value})))
deny(()=>connect(false));deny(()=>connect(1))
connect(true)
assert.equal(lot(raw).clusterGPUs,16)
assert.deepEqual(lot(raw).funds,lot(untouched).funds)
deny(()=>connect(true));deny(()=>linkRacks(st,untouched,true))
connect(false);assert.equal(raw,untouched)
for(const undo of [fit,fitB]){
 connect(true)
 undo(st,raw,'undo')
 assert.equal(lot(raw).clusterGPUs,0)
 deny(()=>connect(true))
 undo(st,raw,3)
 if(undo===fitB){deny(()=>connect(true));fitB(st,raw,'validate')}
 assert.equal(raw,untouched)
}
raw=base
deny(()=>connect(true))
start('feed');start('cool');deny(()=>connect(true))
console.log('PASS explicit A/B fabric, malformed, stale, switch pulls, no automatic reconnect, wallet parity')

import {workloads,handover} from './lot.js'
raw=untouched
deny(()=>handover(st,raw,0))
connect(true)
const linked=raw
const {free,tickets}=workloads(lot(raw))
assert.deepEqual(free,[16,8,3])
assert.deepEqual(tickets.map(t=>t.eligible),[true,false,false])
for(const id of [1,-1,null,'0'])deny(()=>handover(st,raw,id))
connect(false);deny(()=>handover(st,linked,0));connect(true)
handover(st,raw,0)
const delivered=raw
assert.equal(lot(raw).workloadScore,100)
assert.deepEqual(lot(raw).funds,lot(linked).funds)
deny(()=>handover(st,raw,0))
for(const value of [0,null,2,true,'1'])deny(()=>lot(JSON.stringify({...JSON.parse(raw),dispatch:value})))
for(const undo of [fit,fitB]){
 undo(st,raw,'undo');assert.equal(lot(raw).workloadScore,100)
 undo(st,raw,3)
 if(undo===fitB)fitB(st,raw,'validate')
 connect(true);assert.equal(raw,delivered);deny(()=>handover(st,raw,0))
}
connect(false);assert.equal(lot(raw).workloadScore,100);connect(true);assert.equal(raw,delivered)
console.log('PASS ticket headroom, rejected, stale, delivered, removal, reconnect and score')

import {mountManifold,afterManifold} from './lot.js'
raw=delivered
const upgrade=v=>mountManifold(st,raw,v)
deny(()=>afterManifold(1799));deny(()=>upgrade(false));deny(()=>handover(st,raw,1))
upgrade(true);deny(()=>upgrade(true))
assert.equal(lot(raw).funds.siteCash,lot(delivered).funds.siteCash-1800)
assert.deepEqual(workloads(lot(raw)).free,[16,8,5])
upgrade(false);assert.equal(raw,delivered)
upgrade(true);connect(false);deny(()=>handover(st,raw,1));connect(true)
handover(st,raw,1);assert.equal(lot(raw).workloadScore,250)
const finalStorm=raw
deny(()=>handover(st,raw,1));upgrade(false)
assert.equal(lot(raw).workloadScore,250)
assert.deepEqual(lot(raw).funds,lot(delivered).funds)
upgrade(true);assert.equal(raw,finalStorm)
fitB(st,raw,'undo');upgrade(false);deny(()=>upgrade(true))
raw=linked;upgrade(true);handover(st,raw,1);assert.equal(lot(raw).workloadScore,150)
handover(st,raw,0);assert.equal(raw,finalStorm)
for(const v of [0,4,true,null])deny(()=>lot(JSON.stringify({...JSON.parse(raw),upgrade:v})))
console.log('PASS both orders, stale, disabled, refund and no duplicate Storm')

import {transfer} from './lot.js'
raw=orig
const take=(side,i,t=true)=>transfer(st,raw,side,i,t)
for(const s of [0,1])for(const i of [1,2]){
 take(s,i);deny(()=>take(s,i));deny(()=>transfer(st,orig,s,i,false))
 take(s,i,false);assert.equal(raw,orig);deny(()=>take(s,i,false))
}
for(const s of [0,1])for(const i of [1,2])take(s,i)
deny(()=>take(0,3))
deny(()=>write(st,raw,null))
reserve(st,raw,0);fit(st,raw,0);fitB(st,raw,0)
deny(()=>reserve(st,raw,1))
const held=lot(raw).funds
for(const i of [1,2])for(const s of [0,1]){
 (s?fitB:fit)(st,raw,i);assert.deepEqual(lot(raw).funds,held);deny(()=>take(s,i))
}
assert.equal(lot(raw).stock,0)
raw=orig;reserve(st,raw,0);fit(st,raw,0);reserve(st,raw,1);deny(()=>take(0,1))
for(const stock of [0,1,32,2.1,null,'4'])deny(()=>lot(JSON.stringify({...JSON.parse(orig),stock})))
raw=JSON.stringify({...JSON.parse(orig),hardware:[1,false],rush:{v:1,count:35,rep:-100,remaining:0}})
assert.ok(lot(raw).funds.componentCredits<650)
deny(()=>take(0,2));deny(()=>take(0,1))
raw=orig
console.log('PASS both stock wallets, duplicate, stale, inverse, Victor and canonical consumption')

import {afterStrip,mountStrip} from './lot.js'
const mount=v=>mountStrip(st,raw,v)
deny(()=>mount(true));deny(()=>afterStrip(2099))
raw=finalStorm
deny(()=>handover(st,raw,2))
mount(true);deny(()=>mount(true));deny(()=>mountStrip(st,linked,false))
assert.deepEqual(workloads(lot(raw)).free,[16,12,5])
assert.equal(lot(raw).funds.siteCash,lot(finalStorm).funds.siteCash-2100)
mount(false);assert.equal(raw,finalStorm)
mount(true);connect(false);deny(()=>handover(st,raw,2));connect(true)
upgrade(false);deny(()=>handover(st,raw,2));upgrade(true)
fit(st,raw,'undo');assert.equal(lot(raw).reservePower,0);deny(()=>handover(st,raw,2))
fit(st,raw,3);connect(true);handover(st,raw,2)
const settledPower=raw
assert.equal(lot(raw).workloadScore,450)
mount(false);assert.equal(lot(raw).workloadScore,450);assert.deepEqual(lot(raw).funds,lot(finalStorm).funds)
mount(true);assert.equal(raw,settledPower);deny(()=>handover(st,raw,2))
raw=linked;mount(true);upgrade(true);for(const id of [2,0,1])handover(st,raw,id)
assert.equal(raw,settledPower)
for(const distribution of [0,4,true,null])deny(()=>lot(JSON.stringify({...JSON.parse(raw),distribution})))
console.log('PASS reserve isolation, refunds, both orders, stale, invalid fit and one-time Aurora')

import {afterBattery,mountBattery,finishDrill,drill} from './lot.js'
const cabinet=v=>mountBattery(st,raw,v)
const finish=t=>finishDrill(st,raw,t)
raw=orig;deny(()=>cabinet(true));deny(()=>afterBattery(2599))
for(const baseline of [linked,settledPower]){
 raw=baseline
 const before=lot(raw)
 deny(()=>finish(2500));cabinet(true);deny(()=>cabinet(true))
 assert.deepEqual(lot(raw).audit,before.audit)
 assert.deepEqual(workloads(lot(raw)),workloads(before))
 assert.equal(lot(raw).funds.siteCash,before.funds.siteCash-2600)
 assert.deepEqual(drill(lot(raw)),{ready:true,load:88,duration:6000})
 cabinet(false);assert.equal(raw,baseline);cabinet(true)
 for(const t of [null,NaN,'2500',0,1999,6000,Infinity])deny(()=>finish(t))
 const live=raw
 connect(false);deny(()=>finish(2500));deny(()=>finishDrill(st,live,2500))
 connect(true);assert.equal(raw,live)
 fitB(st,raw,'undo');deny(()=>finish(2500));fitB(st,raw,3);fitB(st,raw,'validate');connect(true)
 finish(2000);deny(()=>finish(2345))
 const win=raw
 cabinet(false);assert.equal(lot(raw).resilience,125)
 assert.deepEqual(lot(raw).funds,before.funds)
 cabinet(true);assert.equal(raw,win);deny(()=>finish(2500))
 assert.equal(lot(raw).workloadScore,before.workloadScore)
}
for(const backup of [null,0,4,true,'1'])deny(()=>lot(JSON.stringify({...JSON.parse(raw),backup})))
console.log('PASS battery, unchanged capacity, invalid time, stale, refund, two histories, single payout')
