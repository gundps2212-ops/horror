import {test} from 'node:test';
import assert from 'node:assert/strict';
import {tickAttack,pursuitSpeed,WINDUP,isConcealed,torchLabel} from '../src/hunt.js';
const near={distance:1.2,canReach:true,hidden:false,protectedPlayer:false};
test('attack has warning then hits and recovers',()=>{const e={};assert.equal(tickAttack(e,.1,near),'start');assert.equal(tickAttack(e,.2,near),'windup');assert.equal(tickAttack(e,.6,near),'hit');assert.equal(tickAttack(e,.1,near),'recover');});
test('running away or walls dodge an attack',()=>{for(const change of [{distance:3},{canReach:false},{hidden:true},{protectedPlayer:true}]){const e={};assert.equal(tickAttack(e,.1,near),'start');assert.equal(tickAttack(e,.8,{...near,...change}),'miss');}});
test('cannot attack through walls or during immunity',()=>{for(const change of [{canReach:false},{protectedPlayer:true},{hidden:true}])assert.equal(tickAttack({},.1,{...near,...change}),'move');});
test('chase speed stays below player sprint',()=>{for(let k=0;k<6;k++)for(const d of [.78,1.48])assert.ok(pursuitSpeed(k,d,10,true)<4.7);assert.ok(pursuitSpeed(0,.78,3,false)<2.8);assert.ok(pursuitSpeed(0,.78,3,false)>1.5);});

test('torch exposes hiding player only when lit',()=>{assert.equal(isConcealed(true,false,true,100),true);assert.equal(isConcealed(true,true,true,100),false);assert.equal(isConcealed(true,true,true,0),true);assert.equal(isConcealed(false,false,true,100),false);assert.equal(torchLabel(true,true,0),'Torch: empty');assert.equal(torchLabel(false,false,100),'Torch: find it');});
