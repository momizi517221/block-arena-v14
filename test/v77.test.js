'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),A=require('../public/shared');
const input=(x=0,z=0)=>({x,z,yaw:0,pitch:0,fps:false,j:false,f:false,ads:false});
test('onsen riverbank walking does not snap down a different ramp',()=>A.withStage('onsen',()=>{let trials=0,swam=0;for(let z=-34;z<=34;z+=.25)for(let e of [-1,1]){let y=z<=-15?0:z<-4?(z+15)*2/11:z<=12?2:z<20?2+(z-12)*2.5/8:4.5;let p=Object.assign(A.makePlayer(),{x:e*4.5,y,z,grounded:true,vy:0});if(A.blocked(p.x,y,z))continue;trials++;for(let k=0;k<120;k++){let prev=p.y;A.movement(p,input(-e,0),1/60);assert.ok(prev-p.y<.45,JSON.stringify({z,e,k,prev,y:p.y}));if(p.waterSwimming44){swam++;break}}}assert.ok(trials>=500&&swam>=350)}));
