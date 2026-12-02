import {test} from 'node:test';
import assert from 'node:assert/strict';
import {tickAttack,pursuitSpeed} from '../src/hunt.js';
const near={distance:1.2,canReach:true,hidden:false,protectedPlayer:false};
test('attack has warning then hits and recovers',()=>{const e={};assert.equal(tickAttack(e,.1,near),'start');assert.equal(tickAttack(e,.2,near),'windup');assert.equal(tickAttack(e,.3,near),'hit');assert.equal(tickAttack(e,.1,near),'recover');});
test('running away or walls dodge an attack',()=>{for(const change of [{distance:3},{canReach:false},{hidden:true},{protectedPlayer:true}]){const e={};assert.equal(tickAttack(e,.1,near),'start');assert.equal(tickAttack(e,.5,{...near,...change}),'miss');}});
test('cannot attack through walls or during immunity',()=>{for(const change of [{canReach:false},{protectedPlayer:true},{hidden:true}])assert.equal(tickAttack({},.1,{...near,...change}),'move');});
test('chase speed stays below player sprint',()=>{for(let k=0;k<6;k++)for(const d of [.78,1.48])assert.ok(pursuitSpeed(k,d,10,true)<4.7);assert.ok(pursuitSpeed(0,.78,3,false)>2.8);});
