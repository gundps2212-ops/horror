import {test} from 'node:test';
import assert from 'node:assert/strict';
import {frameMode} from '../src/render-policy.js';
const state={quality:'ultra',cinematic:false,experimental:true,reflecting:false,warmup:5};
test('direct renderer by default and in every cinematic',()=>{assert.equal(frameMode({...state,experimental:false}),'direct');assert.equal(frameMode({...state,cinematic:true}),'direct');assert.equal(frameMode({...state,reflecting:true}),'direct');assert.equal(frameMode({...state,warmup:1}),'direct');assert.equal(frameMode({...state,quality:'medium'}),'direct');assert.equal(frameMode(state),'ultra');});
