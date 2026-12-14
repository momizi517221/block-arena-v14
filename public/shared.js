/* Pure shared simulation; usable in Node and browser. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.Arena=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),ad=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const walls=[[-7,7,3,2.8,4],[7,10,4,3,4],[-6,20,4,3,4],[8,25,4,3,5],[0,30,5,2.6,2],[-16,12,1,3,44],[16,12,1,3,44],[0,-10,32,3,1],[0,34,32,3,1]];
const platforms=[[0,5,3,.7,2.5],[4.6,3,2.8,1.3,3.2],[4.6,6.5,2.8,2.4,3.8],[-5,2,3,1.3,3],[-5,5,3,2.4,3],[0,17,5,1.3,3],[-10,24,4,.7,4],[-10,28,4,2,4]],solids=walls.concat(platforms);
const config={size:.55,distance:3.9,height:2,jumpPower:10.8,gravity:33.75,turnSpeed:12,speed:4.554,fireInterval:.14,damage:5,headDamage:15,respawn:3,slideDuration:.55,slideSpeed:2.2,slideCooldown:.9,crouchSpeed:.6,wallClimbSpeed:3.8,wallClimbDuration:1.1,wallJumpPower:8.5,wallJumpSpeed:8};
const weapons={smg:{name:'サブマシンガン',damage:9,headDamage:11,fireInterval:.06,magazine:45,reload:1.2,speed:1,adsSpeed:.85,zoom:1.3,range:20,pellets:1,spread:0},shotgun:{name:'ショットガン',damage:13,headDamage:16,fireInterval:.85,magazine:8,reload:2,speed:1,adsSpeed:.80,zoom:1.2,range:13,pellets:8,spread:.14},assault:{name:'アサルトライフル',damage:6,headDamage:8,fireInterval:.1,magazine:30,reload:1.5,speed:1,adsSpeed:.75,zoom:1.6,range:38,pellets:1,spread:0},sniper:{name:'スナイパー',damage:25,headDamage:35,fireInterval:2,magazine:6,reload:1.8,speed:1,adsSpeed:.40,zoom:3,range:150,pellets:1,spread:0}};
Object.assign(weapons.shotgun,{chargeTime:1.5,spreadMin:.8});Object.assign(weapons.smg,{chargeTime:1,rateBonus:.5});Object.assign(weapons.sniper,{chargeTime:.9,cockMax:2});
const weaponIds=Object.keys(weapons),weaponFor=p=>weapons[p.weapon]||weapons.assault;
const balance={maxHP:100,regenSeconds:5,regenAmount:0,autoHealSeconds:1,autoHealAmount:0};
function equip(p,id){if(!Object.hasOwn(weapons,id))return false;p.weapon=id;p.ammo=weapons[id].magazine;p.reloadProgress=0;p.reloadHeld=false;p.shotLatch=false;p.nextShot=0;p.blastVX100=p.blastVZ100=0;resetTrait(p);return true}
function exportBalance(){return JSON.parse(JSON.stringify({weapons,balance,config,abilities:abilityConfig}))}
function applyBalance(data){if(!data||typeof data!=='object')return false;const limits={damage:[1,255],headDamage:[1,255],fireInterval:[.05,5],magazine:[1,255],reload:[.1,10],speed:[.1,3],adsSpeed:[.1,1],zoom:[1,5],range:[1,150],pellets:[1,12],spread:[0,.2],maxHP:[1,255],regenSeconds:[.1,60],regenAmount:[0,0],autoHealSeconds:[.1,60],autoHealAmount:[0,0],comboBonus:[0,1],comboCap:[0,20],chargeTime:[.1,10],spreadMin:[.05,1],rateBonus:[0,2],damageBonus:[0,2],cockMax:[.05,10],jumpPower:[1,20],gravity:[1,60],turnSpeed:[1,40],respawn:[.1,10],slideDuration:[.15,1.5],slideSpeed:[1,4],slideCooldown:[.2,3],crouchSpeed:[.2,1],wallClimbSpeed:[1,8],wallClimbDuration:[.2,2],wallJumpPower:[3,15],wallJumpSpeed:[2,15],size:[.3,1],distance:[2.5,10],height:[1.2,4]};const ints=new Set(['damage','headDamage','magazine','pellets','maxHP','regenAmount','comboCap']);let edits=[];for(let [target,values] of [[balance,data.balance],[config,data.config],...weaponIds.map(id=>[weapons[id],data.weapons?.[id]])]){if(values==null)continue;if(typeof values!=='object')return false;for(let [k,v] of Object.entries(values)){if(!Object.hasOwn(target,k)||!limits[k])continue;let [lo,hi]=target===config&&k==='speed'?[.1,20]:limits[k];if(!Number.isFinite(v)||v<lo||v>hi||(ints.has(k)&&!Number.isInteger(v)))return false;edits.push([target,k,v])}}if(data.abilities!=null){let a=data.abilities;if(typeof a!=='object'||Array.isArray(a))return false;const bounds={regen:[0,100],skillDelay:[.1,30],cost:[1,100],range:[1,100],window:[.1,30],speed:[.1,5],duration:[.05,30],hp:[.1,10],width:[.5,12],height:[.5,10],distance:[.5,30],radius:[.5,20],slow:[0,.9],flight:[.05,3],rate:[1,2],reload:[.2,1],seconds:[.1,10],record:[.05,1],delay:[.1,10],damage:[.01,.99],windup:[.05,3],angle:[.01,Math.PI/2],track:[.1,20],heal:[0,1]};for(let [key,v] of Object.entries(a)){if(key==='max'){if(v!==100)return false;continue}let target=abilityConfig[key];if(typeof target==='number'){let b=bounds[key];if(b){if(!Number.isFinite(v)||v<b[0]||v>b[1])return false;edits.push([abilityConfig,key,v])}}else if(target&&typeof target==='object'){if(!v||typeof v!=='object'||Array.isArray(v))return false;for(let [k,n] of Object.entries(v)){let b=bounds[k];if(!Object.hasOwn(target,k)||!b)continue;if(!Number.isFinite(n)||n<b[0]||n>b[1]||(ults48.includes(key)&&k==='cost'&&n!==100))return false;edits.push([target,k,n])}}}}for(let [t,k,v] of edits)t[k]=v;return true}
const spawns=[[0,0],[-11,-4],[11,-4],[-12,11],[12,11],[0,12],[-3,27],[4,27],[12,31],[-13,32],[9,1],[-10,3],[2,21],[-12,21],[12,22],[0,-7]];
// V49: stage definitions. Boxes are [x,z,width,top,depth,bottom,color,kind].
const classicStage={id:'classic',name:'CLASSIC ARENA',walls:walls.slice(),platforms:platforms.slice(),spawns:spawns.slice(),targets:[[-3,9,0],[3,15,0],[0,22,0],[-10,15,0],[11,18,0]],bounds:[-16,16,-10,34],ramps:[]};
// V74: approved StageLab Rev4 geometry. The identical generator is used on server and client.
const defaultTraining89=[[-7,7,2.8,3,4,"none"],[7,10,3,4,4,"none"],[-6,20,3,4,4,"none"],[8,25,3,4,5,"none"],[0,30,2.6,5,2,"none"],[0,5,0.7,3,2.5,"none"],[4.6,3,1.3,2.8,3.2,"none"],[4.6,6.5,2.4,2.8,3.8,"none"],[-5,2,1.3,3,3,"none"],[-5,5,2.4,3,3,"none"],[0,17,1.3,5,3,"none"],[-10,24,0.7,4,4,"none"],[-10,28,2,4,4,"none"]];
function makeStages74(render=false,only=null){
const C={stone:[.73,.78,.82],white:[.91,.94,.94],blue:[.22,.51,.77],teal:[.19,.57,.59],grass:[.32,.59,.32],wood:[.64,.43,.24],gold:[.91,.64,.17],dark:[.26,.36,.43],pink:[.94,.51,.67],red:[.75,.29,.24],glass:[.40,.71,.82],sand:[.82,.74,.61]};
let V=[],st=null,portFaces=[],seenCubes=new Set();
function tri(a,b,c,col){if(!render)return;let u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1,k=.87+.13*(n[0]*-.4+n[1]*.8+n[2]*.45)/l;for(let q of [a,b,c])V.push(...q,...col.map(x=>clamp(x*k,0,1)))}
function quad(a,b,c,d,col){let start=V.length;tri(a,b,c,col);tri(a,c,d,col);if(render&&st){let pts=[a,b,c,d],axis=[0,1,2].find(k=>pts.every(p=>Math.abs(p[k]-a[k])<1e-7));if(axis===undefined)return;let u=(axis+1)%3,v=(axis+2)%3,lo=[Math.min(...pts.map(p=>p[u])),Math.min(...pts.map(p=>p[v]))],hi=[Math.max(...pts.map(p=>p[u])),Math.max(...pts.map(p=>p[v]))];if(hi[0]-lo[0]<1e-7||hi[1]-lo[1]<1e-7||!pts.every(p=>(Math.abs(p[u]-lo[0])<1e-7||Math.abs(p[u]-hi[0])<1e-7)&&(Math.abs(p[v]-lo[1])<1e-7||Math.abs(p[v]-hi[1])<1e-7)))return;let normal=Math.sign((b[u]-a[u])*(c[v]-a[v])-(b[v]-a[v])*(c[u]-a[u]));portFaces.push({start,axis,u,v,normal,plane:a[axis],rect:[lo[0],lo[1],hi[0],hi[1]],pts});}}
// Remove overlapping regions of coplanar axis-aligned quads instead of stacking another surface.
function cleanPort12(){const groups=new Map(),byStart=new Map();for(let f of portFaces){let key=f.axis+':'+Math.round(f.plane*100000);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(f);byStart.set(f.start,f);}let removed=0,changed=0;function subtract(r,q){let a=Math.max(r[0],q[0]),b=Math.max(r[1],q[1]),c=Math.min(r[2],q[2]),d=Math.min(r[3],q[3]);if(c-a<1e-6||d-b<1e-6)return [r];let out=[];for(let t of [[r[0],r[1],a,r[3]],[c,r[1],r[2],r[3]],[a,r[1],c,b],[a,d,c,r[3]]])if(t[2]-t[0]>1e-6&&t[3]-t[1]>1e-6)out.push(t);return out;}
for(let group of groups.values())for(let i=0;i<group.length;i++){let f=group[i],rs=[f.rect];for(let j=i+1;j<group.length&&rs.length;j++)rs=rs.flatMap(r=>subtract(r,group[j].rect));if(rs.length===1&&rs[0]===f.rect)continue;let merge=true;while(merge){merge=false;outer:for(let a=0;a<rs.length;a++)for(let b=a+1;b<rs.length;b++){let p=rs[a],q=rs[b],eq=(i,j)=>Math.abs(i-j)<1e-6;let r=null;if(eq(p[0],q[0])&&eq(p[2],q[2])&&(eq(p[3],q[1])||eq(q[3],p[1])))r=[p[0],Math.min(p[1],q[1]),p[2],Math.max(p[3],q[3])];else if(eq(p[1],q[1])&&eq(p[3],q[3])&&(eq(p[2],q[0])||eq(q[2],p[0])))r=[Math.min(p[0],q[0]),p[1],Math.max(p[2],q[2]),p[3]];if(r){rs[a]=r;rs.splice(b,1);merge=true;break outer;}}}f.parts=rs;changed++;if(!rs.length)removed++;}
let out=[];for(let i=0;i<V.length;){let f=byStart.get(i);if(!f){out.push(...V.slice(i,i+18));i+=18;continue;}if(!f.parts){out.push(...V.slice(i,i+36));i+=36;continue;}let col=V.slice(i+3,i+6);for(let r of f.parts){let pts=f.pts.map(p=>{let t=p.slice();t[f.u]=Math.abs(p[f.u]-f.rect[0])<1e-7?r[0]:r[2];t[f.v]=Math.abs(p[f.v]-f.rect[1])<1e-7?r[1]:r[3];return t;});for(let k of [0,1,2,0,2,3])out.push(...pts[k],...col);}i+=36;}st.coplanar12={changed,removed,before:V.length/18,after:out.length/18};V=out;}

function rawCube77(x,z,w,d,h,b,col,step89=false){if(!render)return;const key=[x,z,w,d,h,b,...col].map(v=>Math.round(v*100000)).join(',');if(seenCubes.has(key))return;seenCubes.add(key);let side=step89?col.map(v=>v*.72):col;let a=x-w/2,c=x+w/2,e=z-d/2,f=z+d/2,t=b+h;quad([a,b,e],[c,b,e],[c,t,e],[a,t,e],side);quad([c,b,e],[c,b,f],[c,t,f],[c,t,e],side);quad([c,b,f],[a,b,f],[a,t,f],[c,t,f],side);quad([a,b,f],[a,b,e],[a,t,e],[a,t,f],side);quad([a,t,e],[c,t,e],[c,t,f],[a,t,f],col.map(v=>Math.min(1,v+(step89?.17:.08))));quad([a,b,e],[a,b,f],[c,b,f],[c,b,e],col)}
function cube(x,z,w,d,h,b,col){rawCube77(x,z,w,d,h,b,col);}
function block(x,z,w,d,h,b=0,col=C.stone,kind='cover'){rawCube77(x,z,w,d,h,b,col,st.id==='onsen'&&kind==='step');st.walls.push([x,z,w,b+h,d,b,col,kind]);}
function floor(x,z,w,d,col,y=.012){quad([x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2],col)}
function cylinder(x,z,r,h,b,col,n=24){for(let i=0;i<n;i++){let a=i*2*Math.PI/n,t=(i+1)*2*Math.PI/n,P=[x+r*Math.cos(a),b,z+r*Math.sin(a)],Q=[x+r*Math.cos(t),b,z+r*Math.sin(t)],R=[Q[0],b+h,Q[2]],S=[P[0],b+h,P[2]];quad(P,Q,R,S,col);tri([x,b+h,z],S,R,col)}}
function ball(x,y,z,rx,ry,rz,col){let pt=(i,j)=>{let a=i*Math.PI/4,b=j*Math.PI/5;return[x+rx*Math.sin(b)*Math.cos(a),y+ry*Math.cos(b),z+rz*Math.sin(b)*Math.sin(a)]};for(let i=0;i<8;i++)for(let j=0;j<5;j++)quad(pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1),col)}
function disc(x,z,r,col,y=.016){cylinder(x,z,r,.009,y,col,48)}
function rail(x,z,w,d,b=0){block(x,z,w,d,.11,b+.9,C.dark,'rail');let along=w>d,n=Math.max(1,Math.ceil(Math.max(w,d)/2));for(let i=0;i<=n;i++)cube(x+(along?(i/n-.5)*w:0),z+(along?0:(i/n-.5)*d),.09,.09,1,b,C.dark)}
function planter(x,z,w,d,b=0,col=C.grass){block(x,z,w,d,.64,b,C.stone);cube(x,z,w-.12,d-.12,.12,b+.64,col);cube(x,z,w-.18,d-.18,.26,b+.68,col)}
function tree(x,z,b=0,pink=false){block(x,z,.28,.28,2.05,b,C.wood);let col=pink?C.pink:C.grass;ball(x,b+2.65,z,1.1,1.1,1.1,col);for(let k=0;k<3;k++){let a=k*2.094;ball(x+.64*Math.cos(a),b+2.45+(k%2)*.3,z+.64*Math.sin(a),.68,.78,.68,col.map(v=>Math.min(1,v+.05*(k%3))))}}
function bench(x,z,b=0){block(x,z,1.9,.62,.45,b,C.wood);cube(x,z+.27,1.9,.09,.45,b+.45,C.wood);}
function lamp(x,z,b=0){block(x,z,.13,.13,2.65,b,C.dark);cube(x,z,.46,.46,.16,b+2.65,C.gold);cube(x,z,.52,.52,.09,b+2.81,C.dark)}
function crate(x,z,w=1.5,h=1.4,b=0,col=C.stone){block(x,z,w,w,h,b,col);for(let s of [-1,1]){cube(x+s*(w/2-.11),z,w*.08,w+.03,h+.02,b,C.gold);cube(x,z+s*(w/2-.11),w+.03,w*.08,h+.02,b,C.gold)}cube(x,z,w*.82,w*.82,.035,b+h,C.dark)}
function deck(x,z,w,d,y,col=C.stone){block(x,z,w,d,.32,y-.32,col,'deck');floor(x,z,w-.15,d-.15,col.map(v=>v*.92),y+.005)}
function stair(ax,az,bx,bz,width,rise,base=0){let len=Math.hypot(bx-ax,bz-az),dx=(bx-ax)/len,dz=(bz-az)/len,n=Math.ceil(rise/.2),step=len/n;st.ramps.push({ax,az,bx,bz,width,length:len,rise,base});for(let i=0;i<n;i++){let t=(i+.5)*step,x=ax+dx*t,z=az+dz*t,h=rise*(i+1)/n;block(x,z,Math.abs(dx)>0.5?step:width,Math.abs(dz)>0.5?step:width,h,base,C.stone,'step');floor(x,z,Math.abs(dx)>.5?.07:width-.15,Math.abs(dz)>.5?.07:width-.15,C.white,base+h+.006)}}
function shelter(x,z,w,d,b=0){for(let i of [-1,1])for(let j of [-1,1])block(x+i*(w/2-.2),z+j*(d/2-.2),.35,.35,2.8,b,C.white);block(x,z,w,d,.19,b+2.8,C.glass,'deck');for(let i=-w/2;i<=w/2;i+=1.5)cube(x+i,z,.12,d,.17,b+3,C.white);for(let j of [-1,1])cube(x,z+j*d/2,w,.12,.25,b+2.8,C.blue);bench(x,z+d/2-.9,b);}
function zone(name,x,z,w,d,y=2.8){st.zones.push({name,x,z,w,d,y})}
function base(id,name,w,d,spawn,desc,theme='city'){st={id,name,walls:[],platforms:[],ramps:[],spawns:[spawn],targets:[],bounds:[-w/2,w/2,-d/2,d/2],zones:[],desc};V=[];let pal=theme==='training'?[[.48,.51,.53],[.50,.53,.55]]:theme==='port'?[[.52,.55,.55],[.55,.57,.57]]:theme==='onsen'?[[.58,.56,.51],[.63,.60,.55]]:[[.66,.72,.74],[.69,.75,.76]];cube(0,0,w,d,1,theme==='onsen'?-2:-1,C.dark);for(let x=-w/2;x<w/2;x+=4)for(let z=-d/2;z<d/2;z+=4){let x1=Math.min(x+4,w/2),z1=Math.min(z+4,d/2);for(let [lo,hi] of theme==='onsen'?[[x,Math.min(x1,-5)],[Math.max(x,5),x1]]:[[x,x1]])if(hi>lo)floor((lo+hi)/2,(z+z1)/2,hi-lo-.008,z1-z-.008,pal[Math.abs(Math.round(x/4)+Math.round(z/4))%2],.003)}if(theme!=='park')for(let e of [-1,1]){let col=theme==='onsen'?[.32,.26,.21]:theme==='training'?C.white:C.dark,h=theme==='training'?4.2:1.2;block(e*(w/2-.25),0,.5,d,h,0,col);block(0,e*(d/2-.25),w,.5,h,0,col);cube(e*(w/2-.25),0,.52,d,.10,h,theme==='training'?C.gold:col);cube(0,e*(d/2-.25),w,.52,.1,h,theme==='training'?C.gold:col)}if(theme==='city'){for(let i=0;i<8;i++){let t=-w/2+i*w/7,h=6+(i*7%14);cube(t,-d/2-9,3.4,4,h,-2,[.55,.68,.78]);cube(t,d/2+9,3.4,4,5+(i*3%12),-2,[.59,.72,.80]);}}else if(theme==='onsen'){for(let i=0;i<16;i++){let t=-w/2+i*w/15;ball(t,-1,d/2+12,7,5+(i*7%5),6,[.29,.43,.29]);ball(t,-1,-d/2-12,7,5+(i*3%5),6,[.34,.46,.31]);}}return st}
function cover(x,z,w,d,h,col=C.stone){block(x,z,w,d,h,0,col);cube(x,z,w+.08,d+.08,.08,h,C.dark)}
function vending(x,z){block(x,z,1.1,.65,1.95,0,C.blue);cube(x,z-.34,.88,.04,1.05,.65,C.glass);for(let k=0;k<4;k++)cube(x-.32+k*.21,z-.37,.13,.03,.13,1.15,k%2?C.gold:C.red);cube(x,z-.37,.55,.04,.13,.3,C.dark)}
function board(x,z,w=2){for(let i of [-1,1])block(x+i*w*.4,z,.13,.13,2.1,0,C.dark);block(x,z,w,.18,.9,1.2,C.dark);cube(x,z-.11,w-.15,.03,.7,1.3,C.blue);for(let i=0;i<3;i++)cube(x,z-.14,w*.6,.03,.055,1.48+i*.18,C.white)}
function barrier(x,z,w,d){cover(x,z,w,d,1.55,C.white);for(let q of [-1,1])cube(x,z+q*(d/2+.02),w,.05,.16,.12,C.gold)}
function pallet(x,z,w=1.45){block(x,z,w,1.15,.14,0,C.wood);for(let i=0;i<3;i++)cube(x-w/3+i*w/3,z,.14,1.15,.1,0,C.dark);crate(x,z,w*.82,1.15,.14,[.65,.48,.30])}
function lantern(x,z){block(x,z,.22,.22,.8,0,C.stone);cube(x,z,.52,.52,.15,.8,C.dark);cube(x,z,.36,.36,.42,.95,[1,.78,.36]);cube(x,z,.60,.60,.12,1.37,C.dark)}
function roof(x,z,w,d,y,r,col){let a=x-w/2,b=x+w/2,f=z-d/2,g=z+d/2;quad([a,y,f],[b,y,f],[b,y+r,z],[a,y+r,z],col);quad([a,y+r,z],[b,y+r,z],[b,y,g],[a,y,g],col.map(v=>v*.87));tri([a,y,f],[a,y+r,z],[a,y,g],C.wood);tri([b,y,f],[b,y+r,z],[b,y,g],C.wood);(st.roofs75??=[]).push({x,z,w,d,y,r});let n=24;for(let i=0;i<n;i++){let z0=f+i*d/n,z1=z0+d/n,h0=y+r*(1-Math.abs(z0-z)/(d/2)),h1=y+r*(1-Math.abs(z1-z)/(d/2));st.walls.push([x,(z0+z1)/2,w,Math.max(h0,h1),d/n,Math.min(h0,h1)-.14,col,'roof75']);}for(let i=-w/2+.3;i<w/2;i+=.9){let q=x+i;quad([q,y+.025,f],[q+.045,y+.025,f],[q+.045,y+r+.025,z],[q,y+r+.025,z],C.dark);quad([q,y+r+.025,z],[q+.045,y+r+.025,z],[q+.045,y+.025,g],[q,y+.025,g],C.dark)}}
function ryokan(x,z,w,d,h,col,face=1){block(x,z,w,d,h,0,col);roof(x,z,w+.75,d+.85,h,1.35,[.26,.24,.23]);for(let y=.35;y<h-.65;y+=2.0){for(let q=-d/2+.9;q<d/2-.3;q+=1.4){cube(x+face*(w/2+.02),z+q,.06,1.03,1.18,y,[.80,.73,.55]);for(let k of [-.32,0,.32])cube(x+face*(w/2+.06),z+q+k,.05,.055,1.18,y,C.wood);cube(x+face*(w/2+.065),z+q,.05,1.03,.07,y+.56,C.wood);}cube(x,z,w+.15,d+.15,.14,y-.12,C.wood)}for(let e of [-1,1])cube(x,z+e*(d/2-.12),w+.08,.18,h,0,[.31,.21,.14]);}
function cleanTriangles77(){
 const seen=new Set(),keep=new Uint8Array(V.length/18);let removed=0;
 for(let i=V.length-18;i>=0;i-=18){const pts=[0,6,12].map(j=>[V[i+j],V[i+j+1],V[i+j+2]]);const a=pts[1].map((v,k)=>v-pts[0][k]),b=pts[2].map((v,k)=>v-pts[0][k]);if(Math.hypot(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])<1e-10){removed++;continue;}const key=pts.map(p=>p.map(v=>Math.round(v*100000)).join(',')).sort().join(';');if(seen.has(key)){removed++;continue;}seen.add(key);keep[i/18]=1;}
 const out=new Float32Array((keep.length-removed)*18);let j=0;for(let i=0;i<keep.length;i++)if(keep[i]){for(let k=0;k<18;k++)out[j++]=V[i*18+k];}st.mesh=out;st.trianglesRemoved77=removed;
}
function border78(){if(!render)return;let [a,b,c,d]=st.bounds,col=[.04,.72,1],w=.17;
 const h=(x,z)=>{if(st.id==='onsen'){let left=x<-10;let y=z<=-15?0:z<-4?(z+15)*(left?5.7:2)/11:z<=12?(left?5.7:2):z<20?(left?5.7:2)+(z-12)*(left?3.3:2.5)/8:(left?9:4.5);if(Math.abs(x)<4)y-=3;return y+.035;}if(st.id==='port')return (z>=15||st.water41.canal.some(([a,b,c,d])=>x>=a&&x<=b&&z>=c&&z<=d)?-.08:0)+.035;if(st.id==='skypark'&&st.track29.some(([a,b])=>x>a&&x<b))return -.765;return .035;};
 function line(x,z,X,Z){let cuts=[0,1],alongX=X!==x,breaks=st.id==='onsen'?(alongX?[-10,-4,4]:[-15,-4,12,20]):st.id==='port'?(alongX?[-13,-8]:[-25,-20,15]):alongX?[-29.4,-25.4,-18.4,-14.4]:[];
 for(let v of breaks){let t=alongX?(v-x)/(X-x):(v-z)/(Z-z);if(t>0&&t<1)cuts.push(t);}cuts.sort((a,b)=>a-b);
 for(let i=0;i<cuts.length-1;i++){let t=cuts[i],u=cuts[i+1],px=x+(X-x)*t,pz=z+(Z-z)*t,qx=x+(X-x)*u,qz=z+(Z-z)*u,yy=h(px+(qx-px)*.00001,pz+(qz-pz)*.00001),YY=h(qx+(px-qx)*.00001,qz+(pz-qz)*.00001),dx=X===x?(x===a?-w:w):0,dz=Z===z?(z===c?-w:w):0;quad([px,yy,pz],[qx,YY,qz],[qx+dx,YY,qz+dz],[px+dx,yy,pz+dz],col);}}

 line(a,c,b,c);line(b,c,b,d);line(b,d,a,d);line(a,d,a,c);
 }
function finish(){
 if(render){border78();cleanPort12();cleanTriangles77();}
 portFaces=[];seenCubes.clear();return st}
function target(x,z){block(x,z,.12,.12,1.05,0,C.dark);block(x,z,.8,.18,.85,1.05,C.white);for(let j=0;j<3;j++){let r=.32-j*.1;for(let i=0;i<24;i++){let a=i*Math.PI/12,b=(i+1)*Math.PI/12;tri([x,1.48,z-.1-j*.002],[x+r*Math.cos(a),1.48+r*Math.sin(a),z-.1-j*.002],[x+r*Math.cos(b),1.48+r*Math.sin(b),z-.1-j*.002],j%2?C.white:C.red)}}}

function openRoom(x,z,w,d,h,b,col,style='city'){
 let t=.22, trim=style==='japan'?C.wood:C.dark, panel=style==='japan'?[.88,.81,.66]:[.72,.82,.87];
 floor(x,z,w-.25,d-.25,panel,b+.018);
 // Both long faces have a broad entrance and real open window apertures.
 for(let side of [-1,1]){let zz=z+side*d/2;let dw=Math.min(2.8,w*.28),a=x-w/2, e=x+w/2;
 for(let [lo,hi] of [[a,x-dw/2],[x+dw/2,e]]){let ww=hi-lo,c=(lo+hi)/2;block(c,zz,ww,t,.65,b,col);block(c,zz,ww,t,h-1.9,b+1.9,col);for(let xx of [lo+.13,hi-.13,c])block(xx,zz,.22,t,1.25,b+.65,trim);cube(c,zz,ww,.30,.11,b+.65,trim)}
 block(x,zz,dw,t,h-2.25,b+2.25,col);cube(x,zz,dw+.2,.32,.13,b+2.25,trim);
 }
 // Side walls have two passable doors and upper windows.
 for(let side of [-1,1]){let xx=x+side*w/2,dd=Math.min(2.5,d*.28);for(let sign of [-1,1]){let len=(d-dd)/2,zz=z+sign*(dd/2+len/2);block(xx,zz,t,len,.67,b,col);block(xx,zz,t,len,h-1.95,b+1.95,col);for(let k of [-1,1])block(xx,zz+k*(len/2-.11),t,.22,1.28,b+.67,trim)}block(xx,z,t,dd,h-2.2,b+2.2,col)}
 deck(x,z,w+.25,d+.25,b+h,style==='japan'?C.wood:C.stone);
 for(let xx of [-1,1])for(let zz of [-1,1])cube(x+xx*(w/2-.1),z+zz*(d/2-.1),.32,.32,h,b,trim);
 for(let zz of [-1,1]){block(x-w*.28,z+zz*d*.27,w*.26,.65,.8,b,style==='japan'?C.wood:C.sand);cube(x-w*.28,z+zz*d*.27,w*.28,.72,.12,b+.8,trim)}
}
function elevatedCover(x,z,w,d,y,col=C.stone){block(x,z,w,d,1.35,y,col);cube(x,z,w+.08,d+.08,.08,y+1.35,C.dark)}
function fountain(x,z,r=2){cylinder(x,z,r,.42,0,C.stone,32);cylinder(x,z,r-.22,.035,.43,[.20,.61,.73],32);st.walls.push([x,z,r*1.6,.43,r*1.6,0,C.stone,'cover']);cylinder(x,z,.32,1.35,.43,C.white);cylinder(x,z,.85,.16,1.55,C.stone);for(let a=0;a<6.28;a+=1.05){let xx=x+Math.sin(a)*.65,zz=z+Math.cos(a)*.65;cube(xx,zz,.06,.06,.65,.48,[.45,.81,.91])}}
function cityTower(x,z,w,d,h,i){let c=[[.39,.52,.62],[.62,.69,.74],[.48,.58,.67]][i%3];cube(x,z,w,d,h,-1,c);for(let yy=1;yy<h-1;yy+=3.5){let glass=[.35,.61,.76];for(let q of [-1,1]){cube(x,z+q*(d/2+.012),w-.6,.035,1.65,yy,glass);cube(x+q*(w/2+.015),z,.035,d-.6,1.65,yy,glass)}}cube(x,z,w+.2,d+.2,.25,h-1,C.dark);}
// Simplified station canopies: one arch profile, broad modules, collision only on roof and pillars.
function canopy75(x,z,w,d,y,r,col=C.glass){let n=8;for(let k=0;k<n;k++){let z0=z-d/2+k*d/n,z1=z0+d/n,h0=y+r*Math.sin(Math.PI*k/n),h1=y+r*Math.sin(Math.PI*(k+1)/n);quad([x-w/2,h0,z0],[x+w/2,h0,z0],[x+w/2,h1,z1],[x-w/2,h1,z1],col);st.walls.push([x,(z0+z1)/2,w,Math.max(h0,h1),d/n,Math.min(h0,h1)-.12,col,'canopy']);}for(let a of [-1,1])for(let b of [-1,1])block(x+a*(w/2-.35),z+b*(d/2-.35),.42,.42,2.9,y-2.9,C.white);for(let a of [-1,0,1])for(let k=0;k<n;k++){let z0=z-d/2+k*d/n,z1=z0+d/n,h0=y+r*Math.sin(Math.PI*k/n)+.035,h1=y+r*Math.sin(Math.PI*(k+1)/n)+.035;quad([x+a*(w/2-.05)-.06,h0,z0],[x+a*(w/2-.05)+.06,h0,z0],[x+a*(w/2-.05)+.06,h1,z1],[x+a*(w/2-.05)-.06,h1,z1],C.white)}}
function bus75(x,z){block(x,z,2.3,6.5,2.35,0,C.white);cube(x,z,2.35,6.55,.27,.4,C.grass);for(let q of [-1,1]){cube(x+q*1.16,z,.035,5.6,.75,1.3,C.dark);cube(x,z+q*3.26,1.9,.035,.84,1.28,C.glass);for(let k of [-2,2])cube(x+q*1.13,z+k,.32,.8,.7,.05,C.dark)}}
function hvac75(x,z,y){block(x,z,1.65,1.1,.85,y,C.stone);cube(x,z-.56,1.4,.035,.55,y+.17,C.dark);for(let k=0;k<5;k++)cube(x,z-.585,1.3,.025,.035,y+.22+k*.1,C.stone)}
function training(){
 const w=48,d=54,white=[.79,.84,.89],navy=[.15,.22,.32],grey=[.38,.44,.52],cyan=[.15,.78,.94],orange=[.98,.55,.20],floorCol=[.39,.46,.55];
 st={id:'training',name:'VIRTUAL LAB',walls:[],platforms:[],ramps:[],spawns:[[0,-17,0]],targets:[],bounds:[-16,32,-20,34],zones:[],desc:'仮想戦闘訓練施設。武器に体が触れると自動装備。屋内型訓練施設。スポーン区画、武器取得、立体移動、射撃レンジ。移動BOTを撃破すると自動復活。',weaponRacks83:[],dummyPoints83:[]};V=[];
 // Ground markings are composed into non-overlapping rectangles, then emitted once.
 function paint88(list,x,z,W,D,col){let l=x-W/2,r=x+W/2,n=z-D/2,f=z+D/2,out=[];for(let q of list){let [a,b,c,d,k]=q,L=Math.max(a,l),R=Math.min(b,r),N=Math.max(c,n),F=Math.min(d,f);if(R-L<=1e-7||F-N<=1e-7){out.push(q);continue;}if(a<L-1e-7)out.push([a,L,c,d,k]);if(R<b-1e-7)out.push([R,b,c,d,k]);if(c<N-1e-7)out.push([L,R,c,N,k]);if(F<d-1e-7)out.push([L,R,F,d,k]);}out.push([l,r,n,f,col]);list.splice(0,list.length,...out);}
 function flush88(list,y){for(let [a,b,c,d,k] of list)floor((a+b)/2,(c+d)/2,b-a,d-c,k,y);}
 const ground88=[];const paint=(x,z,W,D,col)=>paint88(ground88,x,z,W,D,col);
 cube(8,7,w,d,1.15,-1.15,navy);paint(8,7,w,d,floorCol);
 for(let x=-12;x<32;x+=4)paint(x,7,.025,d,[.36,.43,.52]);
 for(let z=-16;z<34;z+=4)paint(8,z,w,.025,[.36,.43,.52]);
 function panel(x,z,W,D,col){paint(x,z,W,D,col);for(let e of [-1,1]){paint(x+e*(W/2-.12),z,.16,D,cyan);paint(x,z+e*(D/2-.12),W,.16,cyan)}}
 function wall(x,z,W,D,H,col=white){block(x,z,W,D,H,0,col);cube(x,z,W+.025,D+.025,.10,H,navy);cube(x,z,W+.035,D+.035,.07,.08,orange);}
 function obstacle(x,z,W,D,H){wall(x,z,W,D,H,grey);cube(x,z,W*.8,D*.8,.04,H+.10,white);}
 function platform(x,z,W,D,Y){deck(x,z,W,D,Y,navy);floor(x,z,W-.25,D-.25,grey,Y+.018);for(let e of [-1,1])floor(x+e*(W/2-.17),z,.12,D-.25,cyan,Y+.024)}
 panel(0,-16.7,23,5.3,[.16,.24,.34]);
 panel(0,-10.8,23,5.5,[.19,.26,.35]);zone('WEAPON LAB',0,-10.8,23,5.5,2.6);
 for(let x=-9;x<=9;x+=2){paint(x,-17,.95,1.15,[.23,.39,.49]);paint(x,-17,.72,.92,[.17,.27,.38]);}
 for(let x of [-11.2,11.2]){paint(x,-16.7,.22,4.7,cyan);paint(x,-10.8,.22,4.9,cyan);}
 for(let z of [-14,-8]){paint(0,z,23,.10,cyan);for(let x of [-10,10])paint(x,z,1.5,.24,orange);}
 zone('スポーン',0,-16.7,23,5.3,2.6);
 ['smg','shotgun','assault','sniper'].forEach((id,i)=>{let x=(i-1.5)*4,z=-10.8;paint(x,z,2.8,2,navy);paint(x,z,2.55,1.75,cyan);paint(x,z,2.28,1.48,[.21,.36,.49]);st.weaponRacks83.push({id,x,z,y:.93});});
 panel(24,12,14,40,[.23,.30,.40]);zone('射撃レンジ',24,12,14,40,3.4);
 for(let x of [19,22.3,25.7,29]){paint(x,-6,2.8,.14,orange);for(let j of [0,6,14,24])paint(x,j,2.8,.085,white);}
 for(let [x,z] of [[19,0],[22.3,6],[25.7,14],[29,24]])st.targets.push([x,z,0]);
 panel(0,13,31.5,41.5,[.39,.45,.53]);zone('CLASSIC ARENA・自由戦闘',0,12,32,44,4.8);
 // Flat blue perimeter, no geometry above floor and no solid outer wall.
 for(let x of [-15.8,31.8])paint(x,7,.4,54,cyan);
 for(let z of [-19.8,33.8])paint(8,z,48,.4,cyan);
 st.patrolTargets85=[];st.jumpPads85=[];
 // Original BLOCK ARENA-inspired blockout: staggered independent boxes, not a uniform row of buildings.
 // V83: irregular stepped routes, contiguous landing edges, varied widths and heights.
 const rows=[
 [1,12,2.65,4,4],
 [.5,8.75,1.98,3.5,2.5],[-.2,6.15,1.30,4.2,2.7],[-.7,3.4,.65,3.4,2.8],
 [1.8,15.4,2.04,3.2,2.8],[2.4,18.15,1.37,4.2,2.7],[1.4,21.05,.72,3.6,3.1],
 [-2.5,11.5,1.95,3,3],[-5.5,12.2,1.23,3,4.4],[-8.45,11.8,.57,2.9,3.2],
 [4.4,12.6,2.01,2.8,3.2],[7.2,11.9,1.38,2.8,4.2],[10.05,12.5,.70,2.9,3.4],
 [-10,0,.83,3,3],[-7.6,3,1.49,2.4,3],[9,1,.95,3,3],
 [-10,23,.65,4,3],[-10,26,1.35,4,3],[-10,29,2.05,3.2,3],
 [9,24,.75,3,3],[9,27,1.45,3,3],[0,29,.9,4,2]];
 for(let i=0;i<rows.length;i++){let [x,z,y,W,D]=rows[i];
   block(x,z,W,D,y,0,y>=2.5?[.68,.75,.82]:y>=1.8?[.53,.64,.73]:[.43,.54,.64]);
   let roof88=[];paint88(roof88,x,z,W-.18,D-.18,[.30,.38,.47]);
   for(let e of [-1,1]){paint88(roof88,x,z+e*(D/2-.11),W-.22,.09,cyan);paint88(roof88,x+e*(W/2-.11),z,.09,D-.22,cyan);}flush88(roof88,y+.018);
   // Sparse recessed-looking face markings, no pretend doors or interiors.
   for(let e of [-1,1])cube(x,z+e*(D/2+.012),W*.62,.025,.16,Math.min(.42,y*.3),navy);
   st.jumpPads85.push({x,z,y,w:W,d:D,side:-1});
 }
 {
   // Choose up to three sufficiently wide roofs, then free ground corridors.
  let sorted=rows.slice().sort((a,b)=>b[2]-a[2]);
  for(let r of sorted){if(st.patrolTargets85.length>=3)break;let [x,z,y,w,d]=r,axis=w>=d?'x':'z',range=Math.max(0,Math.max(w,d)/2-.45);if(Math.min(w,d)<.8||range<.35)continue;st.patrolTargets85.push({x,z,y,axis,range,speed:1.8+st.patrolTargets85.length*.28,phase:.8+st.patrolTargets85.length});}
  let candidates=[];for(let axis of ['x','z']){let fixedMin=axis==='x'?-9:-15,fixedMax=axis==='x'?33:15,lo=axis==='x'?-15:-9,hi=axis==='x'?15:33;for(let f=fixedMin;f<=fixedMax;f+=.8){let gaps=[[lo,hi]];for(let q of st.walls.concat(st.platforms)){let u=axis==='x'?q[1]:q[0],uw=axis==='x'?q[4]:q[2];if(q[5]>1.4||Math.abs(f-u)>uw/2+.45)continue;let v=axis==='x'?q[0]:q[1],vw=axis==='x'?q[2]:q[4],L=v-vw/2-.45,R=v+vw/2+.45;gaps=gaps.flatMap(([a,b])=>R<=a||L>=b?[[a,b]]:[[a,Math.min(b,L)],[Math.max(a,R),b]].filter(([a,b])=>b-a>1.2));}for(let [a,b] of gaps){let m=(a+b)/2;candidates.push({x:axis==='x'?m:f,z:axis==='x'?f:m,y:0,axis,range:Math.min(4.5,(b-a)/2),speed:2.1,phase:1.2,span:b-a});}}}
  candidates.sort((a,b)=>b.span-a.span);for(let q of candidates){if(st.patrolTargets85.length>=5)break;if(st.patrolTargets85.some(p=>p.y===0&&Math.hypot(p.x-q.x,p.z-q.z)<3))continue;delete q.span;st.patrolTargets85.push(q);}
 }


 // V80 reconstruction: visual-only facility finish; preserve pickup and combat collision.
 const ice=[.78,.94,1],deep=[.11,.18,.26];
 for(let r of st.weaponRacks83){let {x,z,id}=r;cube(x,z,2.22,1.42,.12,.025,deep);cube(x,z,2.08,1.28,.045,.145,cyan);cube(x,z,1.96,1.16,.035,.190,navy);}
 for(let x of [19,22.3,25.7,29]){paint(x,12,.055,32,[.34,.55,.67]);for(let z of [-3,3,9,17,27]){paint(x,z,2.55,.045,[.40,.50,.59]);}}
 for(let x of [17.3,30.7]){paint(x,12,.12,39,cyan);for(let z of [-5,5,15,25]){paint(x,z,.65,.32,orange);}}
 
 
 
 for(let x of [-9,9]){paint(x,-10.8,.18,4.7,cyan);paint(x,-10.8,.55,.18,orange);}
 // Enclosed facility. Solid shell; inset decorative trim stays outside travel lanes.
 const shell=[.23,.29,.38],trim=[.44,.53,.64],light=[.28,.88,1];
 for(let x of [-15.8,31.8]){block(x,7,.4,54,8.2,0,shell,'facilityWall');cube(x+(x<0?.23:-.23),7,.045,53,.13,2.8,light);cube(x+(x<0?.23:-.23),7,.045,53,.11,6.9,light);for(let z=-16;z<=30;z+=6){cube(x+(x<0?.24:-.24),z,.075,.30,7.7,.2,trim);}}
 for(let z of [-19.8,33.8]){block(8,z,47.2,.4,8.2,0,shell,'facilityWall');cube(8,z+(z<0?.23:-.23),47,.045,.13,2.8,light);cube(8,z+(z<0?.23:-.23),47,.045,.11,6.9,light);for(let x=-12;x<=28;x+=5){cube(x,z+(z<0?.24:-.24),.3,.075,7.7,.2,trim);}}
 block(8,7,48,54,.4,8.2,[.36,.42,.51],'facilityCeiling');
 for(let z=-16;z<=30;z+=6){cube(8,z,47,.32,.24,7.96,navy);for(let x of [-9,2,13,24])cube(x,z,7,.16,.06,7.89,[.78,.93,1]);}
 for(let x of [-14.8,16.2,31]){paint(x,7,.13,52,cyan);}
 // Projected, upright labels are rendered by the client, not baked into the mesh.
 st.signs82=[{text:'SPAWN / スポーン',x:0,y:2.5,z:-14.2},{text:'01  WEAPON LAB',x:0,y:3.2,z:-8.2},{text:'02  MOVEMENT ARENA',x:0,y:3.8,z:2},{text:'03  FIRING RANGE',x:24,y:3.2,z:-6},{text:'1',x:19,y:1.8,z:-5},{text:'2',x:22.3,y:1.8,z:-5},{text:'3',x:25.7,y:1.8,z:-5},{text:'4',x:29,y:1.8,z:-5}];
 // Low-profile boundary fixtures are outside normal movement lanes; no new solid objects.
 for(let x of [-15.5,31.5])for(let z of [-19.3,33.3]){cube(x,z,.32,.32,.10,.025,navy);cube(x,z,.23,.23,.06,.125,cyan);}

 flush88(ground88,.02);
 return finish();
}

function face66(x,z,w,d,y,h,col,side){ // horizontal or vertical decorative surface
 if(side===0)quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],col);
 else quad([x,y,z-d/2],[x,y,z+d/2],[x,y+h,z+d/2],[x,y+h,z-d/2],col);
}
function beam66(a,b,t,col){let [x,y,z]=a,[X,Y,Z]=b,dx=X-x,dy=Y-y,dz=Z-z,L=Math.hypot(dx,dy,dz)||1;let q=[-dz/L*t,0,dx/L*t];if(Math.hypot(q[0],q[2])<.01)q=[t,0,0];quad([x+q[0],y,z+q[2]],[X+q[0],Y,Z+q[2]],[X-q[0],Y,Z-q[2]],[x-q[0],y,z-q[2]],col);quad([x,y-t,z],[X,Y-t,Z],[X,Y+t,Z],[x,y+t,z],col)}
function canopyDetail66(x,z,w,d,y,r){let n=8;for(let i=0;i<=n;i++){let zz=z-d/2+i*d/n,yy=y+r*Math.sin(Math.PI*i/n)+.045;beam66([x-w/2,yy,zz],[x+w/2,yy,zz],.055,C.white)}for(let i=0;i<4;i++){let xx=x-w/2+i*w/3;for(let k=0;k<n;k++){let z0=z-d/2+k*d/n,z1=z0+d/n;beam66([xx,y+r*Math.sin(Math.PI*k/n)+.05,z0],[xx,y+r*Math.sin(Math.PI*(k+1)/n)+.05,z1],.055,C.white)}}}
function facade66(x,z,w,d,h,b,japan=false){let trim=japan?[.30,.19,.12]:[.22,.33,.42], band=japan?[.40,.25,.16]:[.82,.84,.84];for(let q of [-1,1]){let zz=z+q*(d/2+.135),xx=x+q*(w/2+.135);for(let y of [b+.12,b+.62,b+1.93,b+h-.14]){cube(x,zz,w,.075,.11,y,trim);cube(xx,z,.075,d,.11,y,trim)}for(let k=-w/2+.28;k<w/2-.15;k+=1.3){if(Math.abs(k)<1.55)continue;cube(x+k,zz,.085,.075,.53,b+.07,trim);cube(x+k,zz,.085,.075,.67,b+2.16,trim)}for(let k=-d/2+.28;k<d/2-.15;k+=1.3){if(Math.abs(k)<1.45)continue;cube(xx,z+k,.075,.085,.53,b+.07,trim);cube(xx,z+k,.075,.085,.67,b+2.16,trim)}cube(x,zz,w,.11,.19,b+h-.24,band);cube(xx,z,.11,d,.19,b+h-.24,band)}
 // Warm ceiling panels: visually rich interiors without transparent surfaces across the open windows.
 for(let e of [-1,1])cube(x+w*.23*e,z,1.15,.55,.035,b+h-.36,[1,.84,.52]);
}
function flower66(x,z,w,d,b=0){planter(x,z,w,d,b);for(let i=0;i<5;i++){let xx=x+(i/4-.5)*w*.74;ball(xx,b+.99,z,.16,.115,.14,i%2?[.83,.44,.64]:[.92,.86,.60])}}
function stoneBand66(x,z,w,d,y,h){let c=[.46,.44,.42];for(let e of [-1,1]){for(let i=0;i<Math.ceil(h/.55);i++){let yy=y+i*.55;cube(x,z+e*(d/2+.012),w,.025,.035,yy,c);cube(x+e*(w/2+.012),z,.025,d,.035,yy,c)}}}
function lantern66(x,z,y){cube(x,z,.29,.29,.38,y,[1,.74,.31]);cube(x,z,.36,.36,.07,y+.38,C.wood);cube(x,z,.34,.34,.065,y-.065,C.wood)}
function bench66(x,z,y){bench(x,z,y);for(let e of [-1,1])cube(x+e*.72,z,.10,.52,.35,y,C.dark)}

function ladder20(x,z,b,h,faceX=true){let rail=[.34,.24,.16];if(faceX){for(let e of [-1,1])cube(x+e*.22,z,.07,.07,h,b,rail);for(let y=b+.35;y<b+h-.1;y+=.38)cube(x,z,.52,.05,.06,y,rail);greyStair(x-1.0,z,x,z,1.0,h,b);}else{for(let e of [-1,1])cube(x,z+e*.22,.07,.07,h,b,rail);for(let y=b+.35;y<b+h-.1;y+=.38)cube(x,z,.05,.52,.06,y,rail);greyStair(x,z-1.0,x,z,1.0,h,b);}}

// Rev8 greybox: newly authored spatial layouts, no prior combat-stage generators.
const G={mass:[.50,.53,.59],wall:[.58,.61,.66],ground:[.67,.64,.58],mid:[.56,.69,.81],high:[.68,.59,.80],step:[.91,.63,.24],cover:[.34,.39,.46],glass:[.43,.69,.80],red:[.76,.23,.22],water:[.25,.51,.68],wood:[.65,.49,.33]};
function greyBase(id,name,w,d,spawn,desc,river=false){st={id,name,walls:[],platforms:[],ramps:[],spawns:[spawn],targets:[],bounds:[-w/2,w/2,-d/2,d/2],zones:[],desc};V=[];portFaces=[];if(!river){cube(0,0,w-1.1,d-1.1,.55,-.82,G.ground);for(let s of [-1,1]){quad([s*w/2,-.05,-d/2+.8],[s*w/2,-.05,d/2-.8],[s*(w/2-3.8),-2.9,d/2-4.2],[s*(w/2-3.8),-2.9,-d/2+4.2],G.mass);quad([-w/2+.8,-.05,s*d/2],[w/2-.8,-.05,s*d/2],[w/2-4.2,-2.9,s*(d/2-3.8)],[-w/2+4.2,-2.9,s*(d/2-3.8)],G.mass);}cube(0,0,w-8,d-8,.45,-3.05,[.40,.43,.47]);}else{block(0,0,w-1.2,d-1.2,.45,-1.55,G.ground);for(let s of [-1,1]){quad([s*w/2,-.15,-d/2+.9],[s*w/2,-.15,d/2-.9],[s*(w/2-4.0),-3.1,d/2-4.4],[s*(w/2-4.0),-3.1,-d/2+4.4],G.mass);quad([-w/2+.9,-.15,s*d/2],[w/2-.9,-.15,s*d/2],[w/2-4.4,-3.1,s*(d/2-4.0)],[-w/2+4.4,-3.1,s*(d/2-4.0)],G.mass);}cube(0,0,w-8,d-8,.4,-3.2,[.40,.43,.47]);}return st}
function greyDeck(x,z,w,d,y,col=G.mid){deck(x,z,w,d,y,col)}
function greyStair(ax,az,bx,bz,w,r,b=0){let before=st.walls.length;stair(ax,az,bx,bz,w,r,b);for(let i=before;i<st.walls.length;i++){let v=st.walls[i];floor(v[0],v[1],v[2]-.035,v[4]-.035,G.step,v[3]+.012)}}
function gc(x,z,w,d,y=0,h=1.3){block(x,z,w,d,h,y,G.cover)}
function neonRim(w,d,y=0){const glow=[.18,.80,.98],core=[.62,.90,1.0];floor(0,-d/2+.55,w-1.0,1.1,glow,y+.03);floor(0,d/2-.55,w-1.0,1.1,glow,y+.03);floor(-w/2+.55,0,1.1,d-1.0,glow,y+.03);floor(w/2-.55,0,1.1,d-1.0,glow,y+.03);cube(0,-d/2+.55,w-1.0,.18,.22,y+.02,core);cube(0,d/2-.55,w-1.0,.18,.22,y+.02,core);cube(-w/2+.55,0,.18,d-1.0,.22,y+.02,core);cube(w/2-.55,0,.18,d-1.0,.22,y+.02,core);}
function posts(x,z,w,d,y){for(let a of [-1,1])for(let b of [-1,1])block(x+a*(w/2-.5),z+b*(d/2-.5),.6,.6,y-.32,0,G.wall)}
// Real open rooms: full floor and roof slab, large apertures with low sills, side entrances.
function room8(x,z,w,d,y,h=3.6,level=G.mid){let t=.24;for(let s of [-1,1]){let zz=z+s*d/2,xx=x+s*w/2;for(let e of [-1,1]){let len=(w-3.2)/2;let px=x+e*(1.6+len/2);block(px,zz,len,t,.66,y,G.wall);block(px,zz,len,t,h-2.25,y+2.25,G.wall);block(x+e*(w/2-.15),zz,.3,t,h,y,G.mass)}block(x,zz,3.2,t,h-2.45,y+2.45,G.wall);let len=(d-3.2)/2;for(let e of [-1,1]){let pz=z+e*(1.6+len/2);block(xx,pz,t,len,.66,y,G.wall);block(xx,pz,t,len,h-2.25,y+2.25,G.wall)}block(xx,z,t,3.2,h-2.45,y+2.45,G.wall)}greyDeck(x,z,w+.15,d+.15,y+h,level);for(let s of [-1,1])gc(x+s*(w*.30),z-d*.28,1.5,1,y,.85);floor(x,z,w-.4,d-.4,G.ground,y+.015)}
function sky(){
 // Rev29 phase 1: integrated terminal structural redesign; no decorative architecture yet.
 st={id:'skypark',name:'都会',walls:[],platforms:[],ramps:[],spawns:[[0,-32]],targets:[],bounds:[-38,38,-35,35],zones:[],desc:'Rev40：ホームのロッカー移設と中央広場・商業施設のロッカー増設。',minGround12:-.8,track29:[[-29.4,-25.4],[-18.4,-14.4]]};V=[];portFaces=[];
 const concrete=[.83,.86,.89],deckCol=[.87,.89,.92],dark=[.32,.36,.40],metal=[.41,.48,.54],cyan=[.10,.84,1],glass=[.67,.87,.97];
 // Full rectangular lower foundation. The track beds are exactly 0.8 m below the platform.
 block(0,0,76,70,.8,-1.6,dark,'foundation29');
 for(let [a,b] of [[-38,-29.4],[-25.4,-18.4],[-14.4,38]])block((a+b)/2,0,b-a,70,.8,-.8,concrete,'ground29');
 // Continuous flush strip on the actual side of the floating base, including under both track entrances.
 for(let e of [-1,1]){cube(e*37.96,0,.08,70,.16,-1.10,cyan);cube(0,e*34.96,75.84,.08,.16,-1.10,cyan);}
 for(let [a,b] of st.track29){let x=(a+b)/2;floor(x,0,b-a-.02,70,[.29,.32,.35],-.796);for(let z=-34.6;z<35;z+=.8)cube(x,z,2.15,.18,.055,-.795,[.46,.44,.41]);for(let e of [-1,1])cube(x+e*.72,0,.075,70,.07,-.74,[.72,.76,.79]);}
 for(let x of [-29.54,-25.26,-18.54,-14.26])floor(x,0,.17,69.9,[.89,.72,.28],.006);
 const floors=[],flights=[];
 function slab(a,b,c,d,y){if(b<=a||d<=c)throw Error('invalid slab');block((a+b)/2,(c+d)/2,b-a,d-c,.32,y-.32,deckCol,'slab24');floors.push({a,b,c,d,y});}
 function pillar(x,z,lo,hi,w=.64){block(x,z,w,w,hi-lo,lo,metal,'pillar24');}
 function stair24(ax,az,bx,bz,w,base,rise=3.6){let len=Math.hypot(bx-ax,bz-az),dx=(bx-ax)/len,dz=(bz-az)/len,n=Math.ceil(rise/.18),step=len/n;st.ramps.push({ax,az,bx,bz,width:w,length:len,rise,base});flights.push({ax,az,bx,bz,w,base,rise});for(let i=0;i<n;i++){let t=(i+.5)*step,x=ax+dx*t,z=az+dz*t,h=rise*(i+1)/n;block(x,z,Math.abs(dx)>.5?step:w,Math.abs(dz)>.5?step:w,h,base,concrete,'step');floor(x,z,Math.abs(dx)>.5?.055:w-.14,Math.abs(dz)>.5?.055:w-.14,metal,base+h+.004);}
 // Continuous stringer panels and posts follow the stairs, with every post touching its tread.
 for(let e of [-1,1]){let ox=-dz*e*(w/2-.085),oz=dx*e*(w/2-.085);for(let i=0;i<n;i++){let t=(i+.5)*step,h=base+rise*(i+1)/n;cube(ax+dx*t+ox,az+dz*t+oz,Math.abs(dx)>.5?step:.17,Math.abs(dz)>.5?step:.17,.13,h,metal);}for(let i=0;i<n;i+=3){let t=(i+.5)*step,h=base+rise*(i+1)/n;cube(ax+dx*t+ox,az+dz*t+oz,.10,.10,.88,h,dark);}beam66([ax+ox,base+.98,az+oz],[bx+ox,base+rise+.98,bz+oz],.05,dark);}}

 // Slabs are nonoverlapping rectangles. Cut stair openings and atria before geometry is generated.
 function cutSlab(a,b,c,d,y,holes=[]){let xs=[a,b],zs=[c,d];for(let h of holes){xs.push(h[0],h[1]);zs.push(h[2],h[3]);}xs=[...new Set(xs)].sort((a,b)=>a-b);zs=[...new Set(zs)].sort((a,b)=>a-b);for(let i=0;i<xs.length-1;i++)for(let j=0;j<zs.length-1;j++){let x=(xs[i]+xs[i+1])/2,z=(zs[j]+zs[j+1])/2;if(!holes.some(h=>x>h[0]&&x<h[1]&&z>h[2]&&z<h[3]))slab(xs[i],xs[i+1],zs[j],zs[j+1],y);}}
 // West station: through-running tracks, island and side platforms below a full-length atrium.
 // Both upper rings surround the open hall and are joined at front and rear.
 for(let y of [3.6,7.2]){
   cutSlab(-37,-29.4,-33,33,y,y===3.6?[[-36.7,-33.5,-24,-8]]:[[-36.7,-33.5,-4,12]]);
   slab(-29.4,-14.4,-33,-26,y);slab(-29.4,-14.4,26,33,y);
   cutSlab(-14.4,-6.4,-33,33,y,y===7.2?[[-13.4,-9.4,-18,-2]]:[[-13.9,-10.5,2,12]]);
 }
 stair24(-21.9,-8,-21.9,-26,3.8,0);stair24(-21.9,8,-21.9,26,3.8,0);
 stair24(-35.1,-24,-35.1,-8,3.2,0);
 // Straight continuation via 4m level landing; adjacent concourse remains open.
 stair24(-35.1,-4,-35.1,12,3.2,3.6);
 stair24(-11.4,-18,-11.4,-2,4,3.6);
 stair24(-12.2,2,-12.2,12,3.4,0);
 // Central ground: keep a continuous perimeter vehicle lane surrounding the long passenger island.
 // Pedestrian island and lane marking stay at the same height during blockout.
 let road=[.48,.51,.55],island=[.80,.83,.86];
 function rounded29(cx,cz,rx,rz,r,col,y){let pts=[];for(let [sx,sz,a0] of [[1,1,0],[-1,1,Math.PI/2],[-1,-1,Math.PI],[1,-1,Math.PI*1.5]])for(let i=0;i<=12;i++){let a=a0+i*Math.PI/24;pts.push([cx+sx*(rx-r)+r*Math.cos(a),y,cz+sz*(rz-r)+r*Math.sin(a)]);}for(let i=0;i<pts.length;i++)tri([cx,y,cz],pts[i],pts[(i+1)%pts.length],col);}
 rounded29(2.8,-7,8.8,24,5.0,road,.008);rounded29(2.8,-7,3.3,16.6,3.0,island,.012);
 for(let z=-23;z<=8;z+=4)for(let x of [-2.85,8.45])floor(x,z,.09,1.9,[.89,.91,.90],.016);
 for(let z of [-28,14])for(let x=-1.4;x<=4.6;x+=1)floor(x,z,.54,1.3,[.91,.92,.90],.018);
 // Level 2: broad public cross-deck, directly connected to both wings.
 slab(-6.4,20,-13,33,3.6);
 // Level 3: sky plaza with a broad grand staircase, open voids to either side.
 slab(-6.4,20,11,33,7.2);slab(-6.4,-4.8,-13,11,7.2);slab(15,20,-13,11,7.2);
 stair24(15,-29,15,-13,4,0);stair24(2,-7,2,11,8,3.6);
 // East mall: full shopping floor on each level, a compact shared atrium and separate stairs.
 cutSlab(20,36,-33,33,3.6,[[29,33,-28,-12],[23,27,-6,4]]);
 cutSlab(20,36,-33,33,7.2,[[29,33,-8,8],[23,27,-6,4]]);
 cutSlab(20,36,-33,33,10.8,[[29,33,13,29]]);
 stair24(31,-28,31,-12,4,0);stair24(31,-8,31,8,4,3.6);stair24(31,13,31,29,4,7.2);
 // Pillars are positioned only on solid floor below and underside above, never on either track.
 function supportsAt(y,xs,zs){for(let x of xs)for(let z of zs){let has=(h)=>h===0? !st.track29.some(([a,b])=>x-.4<a?false:x+.4>b?false:true):floors.some(f=>f.y===h&&x-.33>=f.a&&x+.33<=f.b&&z-.33>=f.c&&z+.33<=f.d);if(!has(y)||!has(y+3.6))continue;let hit=flights.some(f=>f.base===y&&Math.abs(x-(f.ax+f.bx)/2)<f.w/2+.6&&z>=Math.min(f.az,f.bz)-1.2&&z<=Math.max(f.az,f.bz)+1.2);if(!hit)pillar(x,z,y,y+3.28,.62);}}
 // Avoid the station-side pedestrian spine and all central rotary lanes. Support bridge at island ends.
 supportsAt(0,[-36.65,-24.8,-19.0,-13.5],[-31,-22,-12,0,12,22,31]);supportsAt(0,[-7.2],[-31,-23.4,-12,0,12,22,31]);
 supportsAt(0,[-5.6,2.8,11.2,19.2],[-11,1,12,22,31]);
 supportsAt(0,[20.8,28,35.1],[-31,-10,10,22,31]);
 supportsAt(3.6,[-36.65,-24.8,-19.0,-13.5,-7.2,-5.6,12.2,19.2,20.8,28,35.1],[-31,-23,-10,6,16,22,31]);
 supportsAt(7.2,[20.8,28,35.1],[-31,-10,10,22,31]);
 // Broad centre deck support rows stay off the painted traffic loop, with no roof/walls yet.
 function railsAt(y){let f=floors.filter(q=>q.y===y),xs=[...new Set(f.flatMap(q=>[q.a,q.b]))],zs=[...new Set(f.flatMap(q=>[q.c,q.d]))];let arrivals=flights.filter(q=>q.base+q.rise===y);for(let q of arrivals){if(q.ax===q.bx)xs.push(q.bx-q.w/2,q.bx+q.w/2);else zs.push(q.bz-q.w/2,q.bz+q.w/2);}xs=[...new Set(xs)].sort((a,b)=>a-b);zs=[...new Set(zs)].sort((a,b)=>a-b);let has=(x,z)=>f.some(q=>x>q.a&&x<q.b&&z>q.c&&z<q.d);let open=(x,z,axis)=>arrivals.some(q=>axis==='z'?q.ax===q.bx&&Math.abs(z-q.bz)<.001&&Math.abs(x-q.bx)<q.w/2+.001:q.az===q.bz&&Math.abs(x-q.bx)<.001&&Math.abs(z-q.bz)<q.w/2+.001);
 for(let z of zs){let runs=[];for(let i=0;i<xs.length-1;i++){let a=xs[i],b=xs[i+1],x=(a+b)/2,p=has(x,z+.01),m=has(x,z-.01);if(p===m||open(x,z,'z'))continue;let s=p?1:-1,last=runs.at(-1);if(last&&last[1]===a&&last[2]===s)last[1]=b;else runs.push([a,b,s]);}for(let [a,b,s] of runs)if(b-a>.25)rail((a+b)/2,z+s*.09,b-a-.12,.10,y);}
 for(let x of xs){let runs=[];for(let i=0;i<zs.length-1;i++){let a=zs[i],b=zs[i+1],z=(a+b)/2,p=has(x+.01,z),m=has(x-.01,z);if(p===m||open(x,z,'x'))continue;let s=p?1:-1,last=runs.at(-1);if(last&&last[1]===a&&last[2]===s)last[1]=b;else runs.push([a,b,s]);}for(let [a,b,s] of runs)if(b-a>.25)rail(x+s*.09,(a+b)/2,.10,b-a-.12,y);}}
 for(let y of [3.6,7.2,10.8])railsAt(y);


 // Rev30 phase 2: architectural envelope. No trains, buses, furniture, signs or loose decorative panes yet.
 const shell30=[.68,.72,.75], frame30=[.46,.57,.66], roof30=[.73,.89,.98], roofAlt30=[.85,.95,1];
 const architecture30=[];
 // Integrated long-span vaulted roof. Every arch ends on a continuous structural column line.
 // Roof mesh and collision share the same segment bounds. No roof geometry outside the stage.
 const west30=-37.5,east30=19.5,zMin30=-33,zMax30=33;
 const yRoof30=x=>13.2+4.6*Math.sin(Math.PI*(x-west30)/(east30-west30));
 const nx30=24,dx30=(east30-west30)/nx30;
 for(let i=0;i<nx30;i++){
   let a=west30+i*dx30,b=a+dx30,ya=yRoof30(a),yb=yRoof30(b),t=.20;
   for(let j=0;j<11;j++){let c=zMin30+j*6,d=c+6,col=(i%6===0||j%3===0)?roofAlt30:roof30;
     quad([a,ya,c],[b,yb,c],[b,yb,d],[a,ya,d],col);
     quad([a,ya+t,c],[a,ya+t,d],[b,yb+t,d],[b,yb+t,c],col);
   }
   for(let z of [zMin30,zMax30])quad([a,ya,z],[a,ya+t,z],[b,yb+t,z],[b,yb,z],frame30);
   st.walls.push([(a+b)/2,0,b-a,Math.max(ya,yb)+t,zMax30-zMin30,Math.min(ya,yb),roof30,'roof30']);
   for(let z=zMin30;z<=zMax30;z+=6)beam66([a,ya-.10,z],[b,yb-.10,z],.10,frame30);
   if(i%3===0)beam66([a,ya-.10,zMin30],[a,ya-.10,zMax30],.07,frame30);
 }
 for(let x of [west30,east30]){
   quad([x,yRoof30(x),zMin30],[x,yRoof30(x),zMax30],[x,yRoof30(x)+.20,zMax30],[x,yRoof30(x)+.20,zMin30],frame30);
   block(x,0,.52,66,.48,12.72,frame30,'roofBeam30');
   for(let z of [-33,-21,-9,3,21,33]){block(x,z,.56,.56,12.72,0,frame30,'roofColumn30');}
 }
 // Station facade along the outside of the western platform, not across either rail entrance.
 // Alternating concrete piers and framed openings remain grounded; no disconnected blue panels.
 for(let z of [-27,-15,-3,9,21,30]){
   let d=z===30?5.2:10.0;
   block(-37.25,z,.25,d,1.05,0,shell30,'stationFacade30');
   block(-37.25,z,.25,d,.30,3.28,frame30,'stationFacade30');
   for(let e of [-1,1])block(-37.25,z+e*(d/2-.18),.25,.36,3.28,0,frame30,'stationFacade30');
 }
 // Mall perimeter: solid base + full-height framed openings on east facade, wall ends on front/rear.
 // Keep west face open on every floor so existing station/plaza routes remain available.
 for(let y of [0,3.6,7.2]){
   let h=3.28;
   for(let z of [-27,-15,-3,9,21,30]){let d=z===30?5.4:10.8;
     block(35.8,z,.30,d,.72,y,shell30,'mallFacade30');
     block(35.8,z,.30,d,.40,y+h-.40,frame30,'mallFacade30');
     for(let e of [-1,1])block(35.8,z+e*(d/2-.17),.30,.34,h-.72,y+.72,frame30,'mallFacade30');
   }
   // Solid front and rear walls with a wide central entrance on each floor, supported by floor slabs.
   for(let z of [-32.8,32.8])for(let [a,b] of [[20.2,26.2],[30.2,35.8]])block((a+b)/2,z,b-a,.28,h,y,shell30,'mallEnd30');
 }
 // Shops occupy the west side of the mall at both ends, facing the interior concourse.
 // All rooms use the exact upper-floor underside and have a clear 2.6m entrance.
 function room30(name,a,b,c,d,y,door){
   const ceil=y+3.28,t=.22;
   // Verify the entire footprint has a floor and ceiling (union of slab rectangles, not a single cell).
   let covered=(x,z,h)=>h===0?!st.track29.some(([l,r])=>x>l&&x<r):floors.some(f=>f.y===h&&x>=f.a-.001&&x<=f.b+.001&&z>=f.c-.001&&z<=f.d+.001);
   for(let x=a+.05;x<b;x+=.25)for(let z=c+.05;z<d;z+=.25)if(!covered(x,z,y)||!covered(x,z,y+3.6))throw Error('unsupported room '+name);
   for(let side of ['W','E','N','S']){
     let axis=side==='W'||side==='E',p=axis?(side==='W'?a+t/2:b-t/2):(side==='N'?c+t/2:d-t/2),lo=axis?c:a+t,hi=axis?d:b-t,mid=(lo+hi)/2;
     function piece(u,v,bot,top,col){if(v-u>.01&&top-bot>.01)block(axis?p:(u+v)/2,axis?(u+v)/2:p,axis?t:v-u,axis?v-u:t,top-bot,bot,col,'shopWall30');}
     if(side===door){if(name.startsWith('追加店舗')){for(let [a1,b1] of [[lo,mid-1.3],[mid+1.3,hi]]){piece(a1,b1,y,y+.82,shell30);piece(a1,b1,y+2.20,ceil,frame30);piece(a1,a1+.22,y+.82,y+2.20,frame30);piece(b1-.22,b1,y+.82,y+2.20,frame30);}}else{piece(lo,mid-1.3,y,ceil,shell30);piece(mid+1.3,hi,y,ceil,shell30);}piece(mid-1.3,mid+1.3,y+2.55,ceil,frame30);}
     else piece(lo,hi,y,ceil,shell30);
   }
   architecture30.push({name,a,b,c,d,y,ceil,door});zone(name,(a+b)/2,(c+d)/2,b-a,d-c,y+1.4);
 }
 for(let y of [0,3.6,7.2]){
   room30(['店舗・南','売店・南','飲食店・南'][Math.round(y/3.6)],21.5,27.5,-29,-20,y,'S');
   room30(['店舗・北','売店・北','飲食店・北'][Math.round(y/3.6)],21.5,27.5,22.8,29.5,y,'N');
 }
 // Rev39: two additional walk-in shops per floor. East doors face the mall's continuous internal aisle.
 const extraShopLabels39=['SPORTS','TECH','FASHION','HOBBY','BAKERY','NOODLES'];
 for(let y of [0,3.6,7.2]){
   room30('追加店舗・南 '+extraShopLabels39[Math.round(y/3.6)*2],21.5,26.3,-18,-8,y,'E');
   room30('追加店舗・北 '+extraShopLabels39[Math.round(y/3.6)*2+1],21.5,26.3,7,18,y,'E');
 }
 // The central passenger island remains level for now. A low, continuous structural canopy
 // will be added with the bus equipment in phase 3, after vehicle paths are verified.
 st.architecture30=architecture30;

 // Rev31 phase 3: usable equipment. Keep Rev30 slabs, rails, pillars, envelope and stairs unchanged.
 const eq31=[],body31=[.82,.86,.88],navy31=[.15,.26,.34],blue31=[.12,.54,.70],win31=[.29,.48,.60],gold31=[.93,.72,.27],leaf31=[.30,.54,.37],wood31=[.66,.48,.32];
 function supported31(x,z,w,d,y){for(let xx of [x-w/2+.025,x,x+w/2-.025])for(let zz of [z-d/2+.025,z,z+d/2-.025]){if(y===0){if(st.track29.some(([a,b])=>xx>a&&xx<b))return false;}else if(!floors.some(f=>f.y===y&&xx>=f.a-.001&&xx<=f.b+.001&&zz>=f.c-.001&&zz<=f.d+.001))return false;}return true;}
 function place31(name,x,z,w,d,y,h,draw){if(name!=='改札機'&&y>=3.6&&y<=7.2&&x+w/2>-12.5&&x-w/2<-2.8&&z+d/2>15.0&&z-d/2<28.0)return false;if(!supported31(x,z,w,d,y))return false;if(st.walls.some(b=>b[3]>y+.015&&b[5]<y+h-.015&&Math.abs(b[0]-x)<(b[2]+w)/2+.05&&Math.abs(b[1]-z)<(b[4]+d)/2+.05))return false;eq31.push({name,x,z,w,d,y,h});draw();return true;}
 function seat31(x,z,w,d,y){return place31('ベンチ',x,z,w,d,y,.90,()=>{block(x,z,w,d,.43,y,metal,'seat31');cube(x,z,w,d,.09,y+.43,wood31);if(d>w)cube(x-w/2+.065,z,.13,d,.38,y+.52,navy31);else cube(x,z+d/2-.065,w,.13,.38,y+.52,navy31);});}
 function plant31(x,z,w,d,y){return place31('植栽',x,z,w,d,y,1.26,()=>{block(x,z,w,d,.84,y,metal,'planter31');cube(x,z,w-.08,d-.08,.10,y+.84,navy31);for(let j=0;j<3;j++)ball(x+(j-1)*w*.25,y+1.05,z,Math.min(.50,w*.25),.21,d*.36,leaf31);});}
 function cabinet31(name,x,z,w,d,y,h){return place31(name,x,z,w,d,y,h,()=>{block(x,z,w,d,h,y,body31,'cabinet31');cube(x,z-d/2-.008,w-.16,.016,h*.44,y+h*.48,win31);cube(x,z-d/2-.018,w*.45,.018,.07,y+h*.35,navy31);});}
 // Station: one parked carriage on the western track. The other track stays clear.
 // Car floor and door thresholds are physical; two 2.4 m openings face the island platform.
 const tx=-27.4,tz=0,tw=3.0,td=28,ta=tz-td/2,tb=tz+td/2,edge=tx+tw/2;
 const doors31=[-4.5,4.5];
 block(tx,tz,tw,td,.32,-.32,navy31,'trainFloor31');
 // Bogies rest on the track, under the floor. The body is a hollow shell rather than a solid box.
 for(let z of [-10,10]){cube(tx,z,2.2,2.4,.32,-.66,navy31);for(let e of [-1,1])for(let k of [-.66,.66])cube(tx+e*.72,z+k,.36,.52,.46,-.68,navy31);}
 function trainWall31(x,a,b){if(b-a<.01)return;let d=b-a,z=(a+b)/2;block(x,z,.14,d,.88,0,body31,'trainWall31');block(x,z,.14,d,.86,.88,win31,'trainWindow31');block(x,z,.14,d,.80,1.74,body31,'trainWall31');cube(x+(x<tx?-.077:.077),z,.016,d,.15,.69,blue31);}
 // Both platforms can access the carriage. Identical openings on the west side.
 let westEdge=tx-tw/2,westLast=ta;for(let z of doors31){trainWall31(westEdge+.07,westLast,z-1.2);block(westEdge+.07,z,.14,2.4,.32,2.22,body31,'trainHeader31');block(westEdge-.25,z,.5,2.4,.18,-.18,metal,'trainThreshold31');for(let k of [-1,1])cube(westEdge-.009,z+k*1.17,.025,.06,2.22,0,blue31);westLast=z+1.2;}trainWall31(westEdge+.07,westLast,tb);let last=ta;for(let z of doors31){trainWall31(edge-.07,last,z-1.2);block(edge-.07,z,.14,2.4,.32,2.22,body31,'trainHeader31');block(edge+.25,z,.5,2.4,.18,-.18,metal,'trainThreshold31');for(let k of [-1,1])cube(edge+.009,z+k*1.17,.025,.06,2.22,0,blue31);last=z+1.2;}trainWall31(edge-.07,last,tb);
 for(let z of [ta+.07,tb-.07]){block(tx,z,tw,.14,.82,0,body31,'trainEnd31');block(tx,z,tw,.14,1.05,.82,win31,'trainEnd31');block(tx,z,tw,.14,.67,1.87,body31,'trainEnd31');for(let e of [-1,1])cube(tx+e*.88,z+(z<0?-.078:.078),.24,.018,.18,.48,gold31);}
 block(tx,tz,tw,td,.20,2.54,body31,'trainRoof31');cube(tx,tz,2.35,td-.5,.12,2.74,blue31);
 // Internal seats on the closed side, with a continuous central aisle between both entrances.
 for(let z of [-11,-8,-1.4,1.4,8,11]){block(tx-.99,z,.60,1.65,.43,0,navy31,'trainSeat31');cube(tx-1.22,z,.12,1.65,.52,.43,blue31);}
 st.train31={x:tx,z:tz,w:tw,d:td,doors:doors31,platform:-25.4,westPlatform:-29.4};zone('停車中の電車・乗車可能',tx,tz,tw,td,1.2);
 // Platform safety screens: only short sections, no obstruction at carriage doors or jump recovery tests.
 // Integrated posts and panels, fixed to the island platform on the solid side of the track.
 for(let [a,b] of [[-13,-7],[-2,2],[7,13]]){let z=(a+b)/2,d=b-a;place31('ホーム柵',-25.16,z,.16,d,0,1.15,()=>{block(-25.16,z,.16,d,.22,0,metal,'platformBase31');block(-25.16,z,.12,d,.87,.22,win31,'platformScreen31');cube(-25.16,z,.18,d,.06,1.09,navy31);});}
 // Rev32: an architectural gateline facing the rotary (+X), rather than scattered machines.
 const gates32=[],gatePortals32=[],signs32=[];
 const gateWall32=[.65,.69,.72],gateGreen32=[.16,.87,.57];
 function gate32(x,z,y){
   let ok=place31('改札機',x,z,1.65,.48,y,1.08,()=>{
     block(x,z,1.65,.48,.18,y,navy31,'gateBase32');
     block(x,z,1.57,.46,.80,y+.18,body31,'gate32');
     cube(x,z,1.57,.46,.09,y+.98,navy31);
     for(let e of [-1,1]){cube(x+e*.57,z,.29,.32,.035,y+1.07,blue31);cube(x+e*.831,z,.012,.30,.18,y+.69,navy31);cube(x+e*.839,z,.012,.18,.085,y+.73,gateGreen32);}
     for(let e of [-1,1])cube(x,z+e*.232,.50,.018,.25,y+.52,blue31);
   });if(!ok)throw Error('Gate placement blocked '+x+' '+z+' '+y);gates32.push({x,z,y});
 }
 function portal32(x,zs,y,main=false){
   const lo=zs[0]-1.22,hi=zs.at(-1)+1.22,m=(lo+hi)/2,d=hi-lo;
   for(let z of [lo,hi]){block(x,z,.54,.42,2.53,y,metal,'gateJamb32');block(x,z,.25,.42,.30,y+2.53,navy31,'gateJamb32');}
   block(x,m,.54,d+.42,.38,y+2.45,navy31,'gateHeader32');
   // Main bank is beneath the station deck; tie the header to the underside.
   if(main)for(let e of [-1,1]){let z=e<0?lo:hi;block(x,z,.54,.42,.45,y+2.83,metal,'gateHeaderTie32');}
   for(let z of zs)gate32(x,z,y);
   // Paid / public threshold markings, not physical steps.
   for(let i=0;i<zs.length-1;i++){let z=(zs[i]+zs[i+1])/2;floor(x,z,1.86,zs[i+1]-zs[i]-.57,[.48,.54,.57],y+.021);floor(x+.91,z,.11,zs[i+1]-zs[i]-.57,gold31,y+.024);floor(x-.91,z,.11,zs[i+1]-zs[i]-.57,cyan,y+.024);}
   signs32.push({x:x+.275,z:m,y:y+2.49,w:d-.8,label:main?'SKY PARK STATION - MAIN GATES':'STATION GATES'});
   gatePortals32.push({x,zs,y,lo,hi,main});zone(main?'駅・正面主改札':'駅・連絡改札',x,m,2,d,y+1.2);
 }
 portal32(-9.8,[-25.6,-23.4,-21.2,-19,-16.8,-14.6,-12.4,-10.2],0,true);
 // Upper-level entrances remain smaller, because the ground-level portal is the principal station entrance.
 for(let y of [3.6,7.2])portal32(-8.8,[17.5,20,22.5,25],y);
 // Rev34: continuous paid/public boundary, NOT an enclosure around the gate machines.
 // Leave the existing gate passages unobstructed. Both ends terminate at the actual floor edge.
 st.paidBoundary34=[];
 for(let p of gatePortals32){
   const {x,lo,hi,y}=p, end=y===0?35:33, h=.88, t=.24;
   // Ends of the low partitions meet the outer faces of the existing gate jambs.
   for(let [a,b] of [[-end,lo-.21],[hi+.21,end]]){
     // Continuous partitions meet the jambs directly.
     block(x,(a+b)/2,t,b-a,h-.06,y,gateWall32,'paidBoundary34');
     block(x,(a+b)/2,t+.04,b-a,.06,y+h-.06,navy31,'paidBoundaryCap34');
     st.paidBoundary34.push({x,a,b,y,h});
   }
 }

 // Ticket vending alcove is on the public side of the main gate, against a real backing panel.
 function machine32(name,x,z,y,face){
   let w=.82,d=1.0,h=1.93;
   return place31(name,x,z,w,d,y,h,()=>{block(x,z,w,d,h,y,body31,'machine32');let fx=x+face*(w/2+.008);cube(fx,z,.016,d-.15,.77,y+.87,win31);cube(fx+face*.012,z,.016,.57,.11,y+.52,navy31);cube(fx+face*.018,z,.016,.21,.14,y+.66,blue31);for(let k of [-1,0,1])cube(fx+face*.014,z+k*.25,.018,.16,.18,y+1.18,k===0?gold31:blue31);cube(fx,z,.016,d-.13,.14,y+1.72,blue31);});
 }
 for(let z of [-6.0,-4.5,-3.0])if(!machine32('券売機',-8.2,z,0,1))throw Error('ticket placement');
 block(-8.73,-4.5,.24,4.25,2.25,0,gateWall32,'ticketBack32');
 // Stand-alone directional sign at the ticket alcove, mounted to its backing wall.
 cube(-8.605,-4.5,.018,3.85,.24,2.01,navy31);signs32.push({x:-8.59,z:-4.5,y:2.035,w:3.65,label:'TICKETS'});
 // Vending machines face the actual concourses. No isolated front face into a wall.
 machine32('自販機',-36.65,15,0,1);machine32('自販機',35.05,18.5,3.6,-1);machine32('自販機',35.05,18.5,7.2,-1);
 // Directional guide from the paid-side concourse to the added stair and the platform.
 for(let z of [-7,-4,-1,1])floor(-12.55,z,.10,1.6,cyan,.026);
 zone('駅・改札内 上階連絡階段',-12.2,7,3.4,10,2.0);
 st.gates32=gates32;st.gatePortals32=gatePortals32;
 // Bus rotary: parked buses in dedicated lane-side bays. No moving vehicle collision introduced yet.
 function parked31(x,z){return place31('停車バス',x,z,2.5,8.2,0,2.72,()=>{block(x,z,2.5,8.2,2.45,0,body31,'bus31');cube(x,z,2.47,8.12,.27,2.45,blue31);for(let e of [-1,1]){cube(x+e*1.26,z,.025,6.9,.78,1.31,win31);cube(x,z+e*4.11,2.05,.025,.84,1.30,win31);for(let k of [-2.55,2.55])cube(x+e*1.19,z+k,.32,.78,.70,.06,navy31);}cube(x,z-4.13,1.65,.018,.15,2.15,navy31);});}
 parked31(-2.85,-16);parked31(8.45,4);
 // Bus waiting shelter on the passenger island, supported columns and exact roof connections.
 place31('ロータリー待合所',2.8,-18,4.6,8.0,0,2.85,()=>{for(let x of [.7,4.9])for(let z of [-21.8,-14.2])block(x,z,.18,.18,2.62,0,metal,'busShelterPost31');block(2.8,-18,4.6,8.0,.23,2.62,body31,'busShelterRoof31');block(2.8,-18,2.5,.85,.46,0,metal,'busSeat31');cube(2.8,-18,2.5,.85,.08,.46,wood31);});
 // Mall: actual counters, stock shelves and cafe tables, along the sides so door-centre routes stay free.
 for(let r of architecture30){let z=(r.c+r.d)/2,y=r.y;
 if(r.name.startsWith('追加店舗')){
   let x=(r.a+r.b)/2, f=y===7.2, accent=y===0?blue31:y===3.6?[.63,.42,.32]:gold31;
   place31('追加店舗レジ',r.a+.82,z,.80,1.70,y,1.08,()=>{block(r.a+.82,z,.80,1.70,1.0,y,metal,'shopCounter39');cube(r.a+.82,z,.84,1.74,.08,y+1,wood31);cube(r.a+.88,z-.5,.28,.38,.24,y+1.08,navy31);});
   for(let zz of [r.c+1.0,r.d-1.0])place31(f?'飲食店カウンター':'展示商品棚',x,zz,3.0,.80,y,f?1.04:1.70,()=>{block(x,zz,3.0,.80,f?.96:1.58,y,body31,'shopFixture39');cube(x,zz,3.0,.84,.08,y+(f?.96:1.58),accent);for(let k=-1;k<=1;k++){if(f){cube(x+k*.86,zz,.46,.43,.12,y+1.04,wood31);}else{for(let j=0;j<3;j++){cube(x+k*.87,zz+(zz<z?.414:-.414),.62,.035,.20,y+.30+j*.41,(k+j)%2?accent:wood31);}}}});
   continue;
 }
 place31(y===7.2?'カフェカウンター':'店舗レジ',r.a+.85,z,.92,2.3,y,1.10,()=>{block(r.a+.85,z,.92,2.3,1.0,y,metal,'counter31');cube(r.a+.85,z,.92,2.3,.10,y+1.0,wood31);});
 if(y<7.2){for(let zz of [z-1.5,z+1.5])place31('商品棚',r.b-.75,zz,.65,1.55,y,1.62,()=>{block(r.b-.75,zz,.65,1.55,1.62,y,body31,'shelf31');for(let j=0;j<3;j++){cube(r.b-1.086,zz,.024,1.4,.06,y+.48+j*.42,navy31);for(let k of [-1,0,1])cube(r.b-1.10,zz+k*.43,.05,.28,.23,y+.55+j*.42,k===0?blue31:gold31);}});}
 else place31('カフェテーブル',r.b-.85,z,1.0,1.4,y,.82,()=>{block(r.b-.85,z,.26,.26,.75,y,metal,'tableLeg31');block(r.b-.85,z,1.0,1.4,.07,y+.75,wood31,'tableTop31');});}
 // Public spaces and roof garden: dispersed cover, outside the verified main routes and stair landings.
 for(let q of [[-23.9,-1.5,.72,2.0,0],[-23.9,1.5,.72,2.0,0],[3.5,7,1.5,.9,0],[9.3,27,2.4,.85,0],[-9.4,5,1.7,.8,3.6],[10,23,2.2,.85,3.6],[-9.4,-24,1.7,.8,7.2],[0,28,2.6,.85,7.2],[15,27,2.1,.85,7.2],[24,-18,2.7,.9,10.8],[24,19,2.7,.9,10.8]])seat31(...q);
 for(let q of [[-5.6,-24,1.5,1.2,0],[12.8,18,1.6,1.0,0],[7.5,17,2.5,1.25,3.6],[13,27,2.3,1.25,3.6],[10.5,17,2.4,1.2,7.2],[8,25,2.6,1.3,7.2],[24,-25,2.5,1.2,10.8],[34,-12,1.5,2.5,10.8],[24,25,2.6,1.2,10.8],[28,0,2.5,1.3,10.8]])plant31(...q);
 // Information boards integrated with their base and post; no suspended sign meshes.
 for(let [x,z,y] of [[4,-24,0],[10,9,3.6],[11,28,7.2]])place31('案内板',x,z,1.5,.65,y,2.16,()=>{block(x,z,1.5,.65,.18,y,metal,'boardBase31');block(x,z,.13,.16,1.35,y+.18,navy31,'boardPost31');block(x,z,1.4,.16,.72,y+1.44,navy31,'board31');for(let k=0;k<3;k++)cube(x,z-.088,1.02-k*.18,.016,.055,y+1.58+k*.16,body31);});
 // Compact activity islands, placed only where all corners are supported and clear of existing geometry.
 // No props within original primary paths, stair landings, gates or spawn clearance.
 const added36=[];
 function add36(name,x,z,w,d,y,h,draw){
   if(y===0&&st.spawns.some(([sx,sz])=>Math.abs(sx-x)<w/2+1.05&&Math.abs(sz-z)<d/2+1.05))return false;
   let ok=place31(name,x,z,w,d,y,h,draw);if(ok)added36.push({name,x,z,w,d,y,h});return ok;
 }
 // Rev40: orient lockers towards usable walking space; their solid bodies are bullet/movement cover.
 const lockers40=[];
 function locker36(x,z,y,side=1,axis='x',area='駅構内'){
   const w=axis==='x'?.66:2.8,d=axis==='x'?2.8:.66;
   const ok=add36('コインロッカー',x,z,w,d,y,1.88,()=>{
     block(x,z,w,d,1.88,y,body31,'locker36');
     const detail=(u,v,bw,bd,h,base,col)=>axis==='x'?cube(x+u,z+v,bw,bd,h,base,col):cube(x+v,z+u,bd,bw,h,base,col);
     for(let j=0;j<4;j++)for(let k=0;k<3;k++){let v=(j-1.5)*.68,yy=y+.12+k*.56;detail(side*.339,v,.016,.62,.50,yy,win31);detail(side*.351,v+.20,.025,.08,.07,yy+.25,gold31);}
     detail(side*.339,0,.016,2.68,.10,y+1.76,navy31);
   });if(ok)lockers40.push({x,z,y,w,d,side,axis,area});return ok;
 }

 function kiosk36(name,x,z,w,d,y,side=1){return add36(name,x,z,w,d,y,2.6,()=>{
   // Service kiosk: solid rear/side walls, counter and open service window on the +X or -X side.
   let front=x+side*(w/2-.12),back=x-side*(w/2-.12);
   block(back,z,.24,d,2.35,y,body31,'kioskWall36');
   for(let e of [-1,1])block(x,z+e*(d/2-.12),w,.24,2.35,y,body31,'kioskWall36');
   block(front,z,.48,d-.48,1.05,y,metal,'kioskCounter36');
   cube(front,z,.56,d-.48,.08,y+1.05,wood31);
   block(x,z,w,d,.23,y+2.35,navy31,'kioskRoof36');
   cube(front+side*.25,z,.045,d-.30,.18,y+2.38,blue31);
   // Small shelf fixtures are integrated into the rear wall.
   for(let j=0;j<3;j++)cube(back+side*.14,z,.12,d-.65,.05,y+.70+j*.48,metal);
 });}
 function table36(x,z,y){return add36('テラス席',x,z,1.45,1.45,y,.86,()=>{block(x,z,.30,.30,.76,y,metal,'tableLeg36');block(x,z,1.45,1.45,.10,y+.76,wood31,'table36');});}
 function garden36(x,z,w,d,y){return add36('屋上花壇',x,z,w,d,y,1.4,()=>{block(x,z,w,d,.75,y,metal,'garden36');cube(x,z,w-.16,d-.16,.12,y+.75,leaf31);for(let k=0;k<Math.max(2,Math.floor(w));k++){let n=Math.max(2,Math.floor(w));ball(x+(k+.5-n/2)*w/n,y+1.05,z,Math.min(.48,w/n*.45),.35,Math.min(.60,d*.37),leaf31);}});}
 // Keep the 1F gate approaches and train door/aisle tests clear.
 // Island end alcoves face the platform centre; paid-side bank faces into the concourse.
 locker36(-21.9,-30,0,1,'z','中央ホーム南');locker36(-21.9,30,0,-1,'z','中央ホーム北');locker36(-10.65,-5,0,-1,'x','改札内通路');
 // Existing roof supports and deck clearances are checked by add36.
 kiosk36('駅構内売店',-11.25,25,1.8,2.8,0,-1);
 kiosk36('中央案内所',-4.1,19,3.0,3.0,0,1);
 // Additional bus shelter on the passenger island, not in a vehicle lane.
 add36('バス乗降待合所',2.8,-2,3.8,4.0,0,2.8,()=>{for(let x of [1.1,4.5])for(let z of [-3.8,-.2])block(x,z,.18,.18,2.55,0,metal,'shelterPost36');block(2.8,-2,3.8,4,.25,2.55,body31,'shelterRoof36');block(2.8,-2,1.85,.70,.47,0,metal,'shelterSeat36');cube(2.8,-2,1.85,.70,.07,.47,wood31);});
 // Plaza kiosks at the back, away from main cross-deck and stair arrival.
 kiosk36('デッキ売店',-4.6,4,3.0,3.6,3.6,1);
 kiosk36('空中広場カフェ',-4.1,29.8,3.4,3.6,7.2,1);
 for(let [x,z] of [[-1.5,30.5],[4.0,30.5],[5.0,20.0]])table36(x,z,7.2);
 // Mall freestanding kiosks in the broad passages; not in the staircase or existing shop doors.
 for(let y of [0,3.6,7.2]){kiosk36('モール専門店',33.4,-17,2.7,3.2,y,-1);kiosk36('モール雑貨売店',22.3,10,2.7,3.2,y,1);}
 kiosk36('モール専門店',33.7,5,2.7,3.2,0,-1);
 for(let q of [[28,-25,3.6,2.5,10.8],[33,1,3.0,4.0,10.8],[24,9,2.4,3.4,10.8],[27,-9,3.0,3.0,10.8]])garden36(...q);
 // Keep main corridors open while breaking long roof sightlines.
 for(let q of [[23,-3],[32,-22],[26,15]])table36(q[0],q[1],10.8);
 seat31(-35.6,18,1.25,.85,0);seat31(-35.6,25,1.25,.85,0);
 // Rev39: meaningful plaza cover clusters. Leave the main crossing, gate approaches and stair arrivals open.
 function cover39(name,x,z,w,d,y,h,accent){return add36(name,x,z,w,d,y,h,()=>{
   block(x,z,w,d,h-.10,y,body31,'plazaCover39');block(x,z,w+.02,d+.02,.10,y+h-.10,navy31,'plazaCover39');
   for(let e of [-1,1]){cube(x,z+e*(d/2+.008),w-.12,.016,.20,y+.35,accent);}
 });}
 // 1F: a service cabinet and a landscaped waiting island outside vehicle lanes.
 cover39('バス案内・設備ボックス',2.8,4.0,2.3,1.2,0,1.85,blue31);
 cover39('バス乗降案内・仕切り',8.0,20.0,3.0,1.0,0,1.8,blue31);
 garden36(2.8,25,3.5,2.0,0);
 // 2F: open-front retail and information fixtures create short, readable alternate routes.
 kiosk36('中央デッキカフェ',10.8,0,3.4,4.2,3.6,1);
 cover39('デッキ案内・展示台',7.8,8,1.5,3.5,3.6,1.85,blue31);
 cover39('デッキ休憩仕切り',14.8,19,3.8,1.0,3.6,1.65,wood31);
 garden36(2.6,21,2.8,1.8,3.6);
 // 3F: café terrace and tall screens on the plaza, not across the main stair arrival.
 kiosk36('空中広場売店',16.8,16,3.4,3.6,7.2,-1);
 cover39('カフェ背面仕切り',6.6,29,3.6,1.0,7.2,1.85,wood31);
 cover39('広場展示・案内設備',12.3,22,1.7,3.4,7.2,1.9,blue31);
 garden36(1.5,18,3.0,1.6,7.2);
 // Add lockers after all other furniture, with physical clearance and floor support checks.
 locker36(13,30,0,-1,'z','1F中央広場');
 locker36(5,27,3.6,-1,'z','2F中央広場');
 locker36(17.8,24,3.6,-1,'x','2F連絡デッキ');
 locker36(4.8,23,7.2,1,'z','3F空中広場');
 locker36(12,14,7.2,1,'z','3F空中広場');
 locker36(34.6,-5,0,-1,'x','1F商業施設');
 locker36(34.6,25.5,3.6,-1,'x','2F商業施設');
 locker36(34.6,-23,7.2,-1,'x','3F商業施設');
 st.lockers40=lockers40;
 st.added36=added36;
 st.equipment31=eq31;
 if(render){
 const glyph32={"A":["000100","001100","001010","010010","011110","010001","010001","100001"],"B":["11110","10001","10001","10010","11111","10001","10001","11110"],"C":["001110","010001","100001","100000","100000","100001","010001","011110"],"D":["111100","100010","100001","100001","100001","100001","100010","111100"],"E":["11111","10000","10000","10000","11110","10000","10000","11111"],"F":["11111","10000","10000","10000","11110","10000","10000","10000"],"G":["001110","010011","100001","100000","100111","100001","010011","011101"],"H":["100001","100001","100001","100001","111111","100001","100001","100001"],"I":["1","1","1","1","1","1","1","1"],"J":["0001","0001","0001","0001","0001","1001","1001","0110"],"K":["10001","10010","10100","10100","11100","10100","10010","10001"],"L":["10000","10000","10000","10000","10000","10000","10000","11111"],"M":["1100011","1100011","1100011","1010101","1010101","1010101","1011001","1001001"],"N":["11001","11001","11001","10101","10101","10101","10011","10011"],"O":["0011100","0100010","1000001","1000001","1000001","1000001","0100010","0011100"],"P":["11110","10001","10001","10001","11110","10000","10000","10000"],"Q":["0011100","0100010","1000001","1000001","1000001","1000001","0100010","0011111"],"R":["11110","10001","10001","10001","11110","10011","10001","10001"],"S":["01110","10001","10000","01000","00111","00001","10001","01110"],"T":["11111","00100","00100","00100","00100","00100","00100","00100"],"U":["10001","10001","10001","10001","10001","10001","10001","01110"],"V":["100001","010001","010001","010010","001010","001010","001100","000100"],"W":["100011001","010011001","010011001","010101001","010101010","010100110","001100110","001000110"],"X":["10001","10010","01010","01100","01100","01010","10010","10001"],"Y":["10001","10001","01010","01010","00100","00100","00100","00100"],"Z":["11111","00001","00010","00100","00100","01000","10000","11111"],"0":["01110","11011","10001","10001","10001","10001","11011","01110"],"1":["011","101","001","001","001","001","001","001"],"2":["00110","01001","00001","00001","00010","00100","01000","11111"],"3":["01110","10001","00001","00110","00001","10001","10001","01110"],"4":["000010","000110","001010","001010","010010","111111","000010","000010"],"5":["01111","10000","10000","10110","11001","00001","10001","01110"],"6":["01110","01001","10001","11110","10001","10001","10001","01110"],"7":["11111","00001","00010","00010","00100","00100","01000","01000"],"8":["01110","10001","10001","01110","10001","10001","10001","01110"],"9":["01110","10001","10001","10001","01111","10001","10010","01110"]," ":["000"],"-":["11"]};
 // Paint text on an existing vertical face. Direction chosen so text reads from the public corridor.
 function text32(str,cx,cz,y,w,h,axis,side,col=body31){
   let g=[...str].map(c=>glyph32[c]||glyph32[' ']), total=g.reduce((n,v)=>n+v[0].length+1,0)-1,rows=Math.max(...g.map(v=>v.length)),p=Math.min(w/total,h/rows),u=-total*p/2;
   for(let v of g){for(let j=0;j<v.length;j++){let line=v[j];for(let k=0;k<line.length;){if(line[k]!=='1'){k++;continue;}let end=k+1;while(line[end]==='1')end++;let l=u+k*p,r=u+end*p,lo=y+(rows-j-1)*p,hi=lo+p*.94;let point=(t,Y)=>axis==='x'?[cx,Y,cz+side*t]:[cx-side*t,Y,cz];quad(point(l,lo),point(r,lo),point(r,hi),point(l,hi),col);k=end;}}u+=(v[0].length+1)*p;}
 }

 for(let q of signs32)text32(q.label,q.x,q.z,q.y,q.w,.26,'x',1,[.95,.98,1]);
 // Rev35: surface-mounted finish only. No collision geometry, no new free-standing props.
 const ivory35=[.94,.96,.97],silver35=[.66,.74,.79],ink35=[.12,.23,.31],aqua35=[.18,.83,.94],amber35=[.98,.78,.35],green35=[.36,.65,.43];
 function face35(axis,p,u,bot,w,h,col){let point=(a,b)=>axis==='x'?[p,b,a]:[a,b,p];quad(point(u-w/2,bot),point(u+w/2,bot),point(u+w/2,bot+h),point(u-w/2,bot+h),col);}
 function sign35(axis,p,u,bot,w,h,label,side,accent=aqua35){face35(axis,p,u,bot,w,h,ink35);face35(axis,p+side*.002,u,bot,w,Math.min(.045,h*.18),accent);text32(label,axis==='x'?p+side*.004:u,axis==='x'?u:p+side*.004,bot+Math.min(.10,h*.25),w-.14,h-Math.min(.14,h*.45),axis,side,ivory35);}
 // Labels on real kiosk fascia, facing the counter's open side.
 for(let q of added36.filter(q=>['駅構内売店','中央案内所','デッキ売店','空中広場カフェ','モール専門店','モール雑貨売店','中央デッキカフェ','空中広場売店'].includes(q.name))){let e=['モール専門店','駅構内売店','空中広場売店'].includes(q.name)?-1:1,p=q.x+e*(q.w/2+.154);let label={'駅構内売店':'STATION SHOP','中央案内所':'INFORMATION','デッキ売店':'KIOSK','空中広場カフェ':'SKY CAFE','モール専門店':'STYLE','モール雑貨売店':'GIFTS','中央デッキカフェ':'DECK CAFE','空中広場売店':'SKY SHOP'}[q.name];sign35('x',p,q.z,q.y+2.39,q.d-.34,.16,label,e);}
 // Floor joints inside each real slab, avoiding stair voids and track beds.
 for(let f of floors){let {a,b,c,d,y}=f;for(let x=Math.ceil((a+.18)/2.4)*2.4;x<b-.18;x+=2.4)floor(x,(c+d)/2,.022,d-c-.10,[.58,.64,.67],y+.007);for(let z=Math.ceil((c+.18)/2.4)*2.4;z<d-.18;z+=2.4)floor((a+b)/2,z,b-a-.10,.022,[.58,.64,.67],y+.008);}
 // Both sides of each existing boundary wall: an inset blue band, not a new obstruction.
 for(let b of st.paidBoundary34)for(let e of [-1,1]){face35('x',b.x+e*.121,(b.a+b.b)/2,b.y+.62,b.b-b.a-.03,.055,aqua35);}
 // The existing header is the sign backing; add a return-direction label on its opposite face.
 for(let p of gatePortals32){let m=(p.lo+p.hi)/2;sign35('x',p.x-.272,m,p.y+2.47,p.hi-p.lo-.30,.33,p.main?'EXIT - BUS ROTARY':'EXIT - SKY PLAZA',-1);for(let z of p.zs){for(let e of [-1,1]){let fx=p.x+e*.57;floor(fx,z,.16,.17,ivory35,p.y+1.107);floor(fx+e*.04,z,.065,.095,aqua35,p.y+1.109);}}}
 // Platform/wayfinding signs painted on real station pillar faces. Select existing solid columns.
 for(let b of st.walls.filter(b=>b[7]==='pillar24'&&b[0]<-21.6&&b[5]===0&&b[3]>=3.2&&Math.abs(b[1])>18)){
  let [x,z,w,top,d,y]=b;for(let e of [-1,1])sign35('x',x+e*(w/2+.002),z,2.02,d-.04,.57,x<-29.4?'1':'2',e,amber35);
 }
 // Train exterior: trim on existing window sections and lower panels only, leaving doors open.
 for(let b of st.walls.filter(b=>b[7]==='trainWindow31')){let [x,z,w,top,d,y]=b;let e=x<tx?-1:1,p=x+e*(w/2+.002);for(let h of [y+.035,top-.06])face35('x',p,z,h,d-.015,.045,ink35);for(let zz=z-d/2+.12;zz<z+d/2-.10;zz+=1.30)face35('x',p,zz,y+.03,.055,top-y-.06,ink35);}
 for(let b of st.walls.filter(b=>b[7]==='trainWall31'&&b[5]===0)){let [x,z,w,top,d,y]=b,e=x<tx?-1:1;face35('x',x+e*(w/2+.003),z,.42,d-.02,.09,aqua35);}
 for(let z of [-10,-5,0,5,10]){cube(tx,z,.16,2.5,.025,2.515,ivory35);}
 // Crosswalks in existing rotary lanes. Painted, not raised objects.
 for(let x of [-2.85,8.45])for(let k=-2;k<=2;k++)floor(x+k*.95,-6,.56,2.1,ivory35,.022);
 for(let x of [-2.85,8.45])for(let z of [-10,-3])floor(x,z,4.25,.12,ivory35,.022);
 // Bus destination graphics flush to the existing body and sign panel.
 for(let b of st.walls.filter(b=>b[7]==='bus31')){let [x,z,w,top,d,y]=b;for(let e of [-1,1]){face35('x',x+e*(w/2+.004),z,.88,d-.12,.12,aqua35);sign35('x',x+e*(w/2+.005),z,.38,3.0,.32,'SKY PARK',e);}sign35('z',z-d/2-.019,x,2.16,1.52,.13,'01',-1,amber35);}
 // Shop name signs over real door lintels, interior floor finishes within each room.
 const shopNames35=['MARKET','BOOKS','SKY STORE','GIFTS','SKY CAFE','FOOD HALL'];
 for(let [i,r] of architecture30.entries()){let z=r.door==='N'?r.c:r.d,e=r.door==='N'||r.door==='W'?-1:1,x=(r.a+r.b)/2;let label=shopNames35[i]||r.name.split(' ').at(-1);if(r.door==='E'||r.door==='W')sign35('x',(r.door==='E'?r.b:r.a)+e*.002,(r.c+r.d)/2,r.y+2.65,2.54,.40,label,e,r.y===7.2?amber35:aqua35);else sign35('z',z+e*.002,x,r.y+2.65,2.54,.40,label,e,r.y===7.2?amber35:aqua35);floor(x,(r.c+r.d)/2,r.b-r.a-.48,r.d-r.c-.48,i>=4?[.70,.64,.56]:[.78,.79,.76],r.y+.012);for(let zz=r.c+.65;zz<r.d-.4;zz+=1.6)floor(x,zz,r.b-r.a-.50,.025,[.60,.62,.62],r.y+.014);cube(x,(r.c+r.d)/2,2.6,.14,.03,r.ceil-.03,ivory35);}
 // Fascia finishes attached to mall walls and the real roof beam (no new unsupported signboards).
 for(let b of st.walls.filter(b=>b[7]==='mallFacade30'&&Math.abs(b[3]-b[5]-.40)<.001)){let [x,z,w,top,d,y]=b;face35('x',x+w/2+.002,z,y+.09,d-.06,.065,aqua35);}
 for(let x of [west30,east30])for(let z=-30;z<=30;z+=6){cube(x,z,.27,3.3,.028,12.692,ivory35);}
 // Under-deck light strips attached to selected actual slab undersides. No simulated light or transparency.
 for(let f of floors.filter(f=>f.y===3.6||f.y===7.2)){let w=f.b-f.a,d=f.d-f.c;if(w<2.8||d<3.5)continue;for(let z=f.c+1.7;z<f.d-1.0;z+=6.0)cube((f.a+f.b)/2,z,Math.min(2.4,w-.2),.14,.025,f.y-.345,ivory35);}
 // Roof garden walkway joints and markings; avoid changing the existing planter collision.
 for(let f of floors.filter(f=>f.y===10.8)){let w=f.b-f.a,d=f.d-f.c;if(w<2||d<2)continue;for(let z=f.c+1;z<f.d-1;z+=3)floor((f.a+f.b)/2,z,w-.20,.055,[.44,.58,.48],10.813);}

 }



 zone('駅・1階 西側ホーム',-33.7,0,8.6,70,1.2);zone('駅・西階段 1F-2F',-35.1,-16,3.2,16,1.8);zone('駅・西階段 2F踊り場',-35.1,-6,3.2,4,4.8);zone('駅・西階段 2F-3F',-35.1,4,3.2,16,5.4);zone('駅・1階 島式ホーム',-21.9,0,7,70,1.2);zone('駅・1階 側ホーム',-10.4,0,8,70,1.2);zone('駅・2階 回廊',-10.4,0,8,65,4.8);zone('駅・3階 展望回廊',-10.4,0,8,65,8.4);
 zone('バスロータリー',2.8,-7,17.6,48,1.2);zone('中央・2階 連絡デッキ',6.8,10,26.4,46,4.5);zone('中央・3階 空中広場',6.8,22,26.4,22,8.5);zone('商業施設',28,0,16,66,5);zone('商業施設・屋上',28,0,16,66,11.5);
 st.layout24={floors,flights};return finish();
}
function yard(){
 // Rev41: tourist harbour blockout. Structures, walkable decks, water and collision only.
 st={id:'port',name:'港',walls:[],platforms:[],ramps:[],spawns:[[4,-7]],targets:[],bounds:[-38,38,-35,35],zones:[],desc:'Rev54：商業施設の外階段を2階までに変更。踊り場の手すりと屋上接続通路を撤去。',minGround12:-2.4,water41:{speed:.6,limit:12,surface:-.08,canal:[[-13,-8,-25,15],[-8,38,-25,-20]],sea:[-38,38,15,35]}}; V=[];portFaces=[];
 const stone=[.72,.69,.63],deckCol=[.76,.75,.70],baseCol=[.36,.42,.45],brick=[.65,.45,.38],ship=[.88,.90,.90],steel=[.42,.48,.51],water=[.27,.52,.66],cyan=[.10,.84,1],wood=[.66,.55,.42],cream=[.88,.82,.74],roofC=[.43,.26,.18],green=[.34,.58,.36];
 const floors=[],flights=[],bridge41=[],recover41=[];
 function slab(a,b,c,d,y,col=deckCol,t=.24,kind='slab41'){if(b-a<.01||d-c<.01)return;block((a+b)/2,(c+d)/2,b-a,d-c,t,y-t,col,kind);floors.push({a,b,c,d,y,kind});}
 function ground(a,b,c,d){slab(a,b,c,d,0,stone,2.4,'land41');}
 function pole(x,z,y,h){block(x,z,.42,.42,h,y,steel,'support41');}
 function rim(x,z,w,d,y){rail(x,z,w,d,y);}
 function stair41(ax,az,bx,bz,w,base,rise,col=deckCol,stoneSides=false){let length=Math.hypot(bx-ax,bz-az),dx=(bx-ax)/length,dz=(bz-az)/length,n=Math.ceil(rise/.17),step=length/n;st.ramps.push({ax,az,bx,bz,width:w,length,base,rise});flights.push({ax,az,bx,bz,w,base,rise});for(let i=0;i<n;i++){let t=(i+.5)*step,h=rise*(i+1)/n;block(ax+dx*t,az+dz*t,Math.abs(dx)>.5?step:w,Math.abs(dz)>.5?step:w,h,base,col,'step');}if(stoneSides){for(let e of [-1,1]){let sx=-dz*(w/2-.18)*e,sz=dx*(w/2-.18)*e;for(let i=0;i<n;i++){let t=(i+.5)*step,h=base+rise*(i+1)/n,x=ax+dx*t+sx,z=az+dz*t+sz;block(x,z,Math.abs(dx)>.5?step:.32,Math.abs(dz)>.5?step:.32,.86,h,[.66,.61,.53],'bridgeApproachWall45');cube(x,z,Math.abs(dx)>.5?step:.43,Math.abs(dz)>.5?step:.43,.11,h+.86,[.83,.78,.68]);}let x=ax+sx,z=az+sz;block(x,z,.44,.44,1.02,base,[.66,.61,.53],'bridgePier44');cube(x,z,.53,.53,.12,base+1.02,[.83,.78,.68]);}return;}for(let e of [-1,1]){let sx=-dz*w/2*e,sz=dx*w/2*e;for(let i=0;i<=n;i+=4){let t=i/n;cube(ax+dx*length*t+sx,az+dz*length*t+sz,.09,.09,.95,base+rise*t,steel);}beam66([ax+sx,base+.95,az+sz],[bx+sx,base+rise+.95,bz+sz],.07,steel);}}
 function cutDeck(a,b,c,d,y,holes,col=deckCol){let xs=[a,b],zs=[c,d];for(let h of holes){xs.push(Math.max(a,h[0]),Math.min(b,h[1]));zs.push(Math.max(c,h[2]),Math.min(d,h[3]));}xs=[...new Set(xs.filter(x=>x>=a&&x<=b))].sort((a,b)=>a-b);zs=[...new Set(zs.filter(z=>z>=c&&z<=d))].sort((a,b)=>a-b);for(let i=0;i<xs.length-1;i++)for(let j=0;j<zs.length-1;j++){let x=(xs[i]+xs[i+1])/2,z=(zs[j]+zs[j+1])/2;if(!holes.some(h=>x>h[0]&&x<h[1]&&z>h[2]&&z<h[3]))slab(xs[i],xs[i+1],zs[j],zs[j+1],y,col);}}
 // Wall sections with real open doors; windows are openings above a solid sill.
 const rooms43=[];
 function facade43(axis,fixed,a,b,y,h,doors,col,windows=true){
   let segs=[],p=a;for(let [l,r] of doors.sort((u,v)=>u[0]-v[0])){if(l>p)segs.push([p,l]);p=r;}if(p<b)segs.push([p,b]);
   const piece=(l,r,base,ht,material=col,th=.24)=>{if(r-l<.02||ht<.02)return;let m=(l+r)/2;block(axis==='x'?fixed:m,axis==='x'?m:fixed,axis==='x'?th:r-l,axis==='x'?r-l:th,ht,base,material,'wall43');};
   for(let [l,r] of segs){if(windows&&r-l>2.2){piece(l,r,y,1.02);piece(l,r,y+2.32,h-2.32);st.walls.push([axis==='x'?fixed:(l+r)/2,axis==='x'?(l+r)/2:fixed,axis==='x'?.12:r-l,y+2.32,axis==='x'?r-l:.12,y+1.02,col,'window135']);for(let q=l;q<r-.02;q+=2.05)piece(q,Math.min(q+.22,r),y+1.02,1.30);piece(r-.20,r,y+1.02,1.30);for(let q=l+.36;q<r-.30;q+=2.05){let e=Math.min(q+1.35,r-.25);if(e>q)piece(q,e,y+1.02,.08,[.35,.45,.50],.30);}}else piece(l,r,y,h);}
   for(let [l,r] of doors){piece(l,r,y+2.55,h-2.55);piece(l-.12,l,y,2.55,[.49,.44,.37],.32);piece(r,r+.12,y,2.55,[.49,.44,.37],.32);}
 }
 function harborHouse(a,b,c,d,h=3.6,col=cream,roof=roofC,name='建物'){
   const x=(a+b)/2,z=(c+d)/2;
   facade43('z',d,a,b,0,h,[[x-1.3,x+1.3]],col);facade43('z',c,a,b,0,h,[[x-1.15,x+1.15]],col);facade43('x',a,c,d,0,h,[],col);facade43('x',b,c,d,0,h,[],col);
   block(x,z,b-a+.35,d-c+.35,.24,h,roof,'houseRoof43');
   // Shallow raised roof fascia, supported by exterior walls.
   for(let zz of [c-.12,d+.12])cube(x,zz,b-a+.40,.20,.38,h+.24,roof);
   for(let xx of [a-.12,b+.12])cube(xx,z,.20,d-c+.40,.38,h+.24,roof);
   floor(x,z,b-a-.40,d-c-.40,[.79,.72,.61],.014);
   rooms43.push({name,a,b,c,d,x,z});zone(name,x,z,b-a,d-c,h+.8);
 }
 function gazebo42(x,z,r=2.1){for(let a=0;a<Math.PI*2;a+=Math.PI/3){let xx=x+Math.cos(a)*r*.78,zz=z+Math.sin(a)*r*.78;block(xx,zz,.2,.2,2.6,0,wood,'gazebo42');}cylinder(x,z,r,.24,2.5,[.55,.33,.20],12);cube(x,z,r*2.3,r*2.3,.12,2.74,[.52,.31,.19]);}
 function market42(x,z,w,d){for(let dx=-w/2+1.5;dx<w/2-1;dx+=3.2)for(let dz=-d/2+1.2;dz<d/2-1;dz+=3.2){block(x+dx,z+dz,2.0,1.2,1.05,0,[.76,.63,.39],'stall42');cube(x+dx,z+dz,2.1,1.3,.18,1.08,[.82,.82,.78]);}}
 // Actual recessed bed: separate land slabs, never a solid floor across canal.
 block(0,0,76,70,.55,-2.95,baseCol,'foundation41');
 ground(-38,-13,-35,15);ground(-13,-8,-35,-25);ground(-8,38,-35,-25);ground(-8,38,-20,15);
 for(let [a,b,c,d] of st.water41.canal)floor((a+b)/2,(c+d)/2,b-a,d-c,water,-.08);
 floor(0,25,76,20,[.22,.43,.58],-.08);
 for(let e of [-1,1]){cube(e*37.96,0,.08,70,.13,-2.78,cyan);cube(0,e*34.96,75.84,.08,.13,-2.78,cyan);}
 // Four bridges with distinct silhouettes so the harbor feels like a sightseeing district.
 function stoneBridge44(axis,center,y,w){
 const X=axis==='x',start=X?-13:-25,end=start+5,mid=start+2.5;
 const P=(u,v)=>X?[u,v]:[v,u];
 const ash=[.66,.61,.53],cap=[.83,.78,.68],joint=[.48,.44,.39],vous=[.77,.71,.61];
 // Continuous stone parapets with coping, pilasters, and masonry joints. No center posts.
 for(let e of [-1,1]){let side=center+e*(w/2-.18),[mx,mz]=P(mid,side);
 block(mx,mz,X?5:.32,X?.32:5,.86,y,ash,'bridgeWall44');
 cube(mx,mz,X?5:.43,X?.43:5,.11,y+.86,cap);
 for(let u of [start+.25,mid,end-.25]){let [px,pz]=P(u,side);block(px,pz,.44,.44,1.02,y,ash,'bridgePier44');cube(px,pz,.53,.53,.12,y+1.02,cap);}
 for(let row=0;row<3;row++){let h=y+.08+row*.25;for(let u=start+.45+(row%2)*.34;u<end-.2;u+=.68){let [px,pz]=P(u,side+e*.161);cube(px,pz,X?.022:.012,X?.012:.022,.23,h,joint);}let [px,pz]=P(mid,side+e*.162);cube(px,pz,X?4.9:.012,X?.012:4.9,.023,h,joint);}
 // Segmented voussoir arch: the true opening is left clear; side spandrels descend only near the banks.
 const n=28;for(let j=0;j<n;j++){let u=start+(j+.5)*5/n,f=(u-mid)/2.5,arch=y-.27-1.30*(1-Math.sqrt(Math.max(0,1-f*f))),[px,pz]=P(u,side);
 block(px,pz,X?5/n:.29,X?.29:5/n,y-.22-arch,arch,ash,'archSpandrel44');
 block(px,pz,X?5/n:.35,X?.35:5/n,.14,arch-.14,j%3===0?cap:vous,'archRing44');}
 // Abutments are on solid banks rather than freestanding in the channel.
 for(let u of [start-.15,end+.15]){let [px,pz]=P(u,side);block(px,pz,.42,.55,1.0,y,ash,'bridgeAbutment44');cube(px,pz,.54,.65,.12,y+1,cap);}
 }
 for(let u=start+.35;u<end-.1;u+=.58){let [px,pz]=P(u,center);floor(px,pz,X?.018:w-.46,X?w-.46:.018,joint,y+.006);}
 }
 function bridgeX(z,raised){let y=raised?1.2:0,w=4.4;if(raised){stair41(-17,z,-13,z,w,0,y,stone,true);stair41(-4,z,-8,z,w,0,y,stone,true);}slab(-13,-8,z-w/2,z+w/2,y,stone,.22,'bridge41');stoneBridge44('x',z,y,w);bridge41.push({axis:'x',z,y,w,type:'stone'});}
 function bridgeZ(x,raised){let y=raised?1.2:0,w=4.4;if(raised){stair41(x,-29,x,-25,w,0,y,stone,true);stair41(x,-16,x,-20,w,0,y,stone,true);}slab(x-w/2,x+w/2,-25,-20,y,stone,.22,'bridge41');stoneBridge44('z',x,y,w);bridge41.push({axis:'z',x,y,w,type:'stone'});}
 bridgeX(8,false);bridgeX(-17.6,true);bridgeZ(11,true);
 // Rev45: no submerged stairs. Swimming is the sole canal exit mechanism.
 // West warehouse 18x26, open central atrium. Two stairs, independent from the mall.
 const wa=-34,wb=-16,wc=-13,wd=11;
 cutDeck(wa,wb,wc,wd,3.6,[[-28,-22,-10,6],[-33,-29,-11,1],[-21,-17,-1,12]],deckCol);
 stair41(-31,-11,-31,1,3.2,0,3.6);stair41(-19,11,-19,-1,3.2,0,3.6);
 for(let x of [-33.7,-16.3])for(let z of [-12.7,-4,5,10.7])pole(x,z,0,3.36);
 for(let z of [-10,6])rim(-25,z,6,.12,3.6);for(let x of [-28,-22])rim(x,-2,.12,16,3.6);
 for(let x of [-33,-29])rim(x,-5,.12,12,3.6);rim(-31,-11,4,.12,3.6);for(let x of [-21,-17])rim(x,5,.12,12,3.6);
 
 zone('赤レンガ倉庫・吹き抜け',-25,-1,18,24,4.5);
 // East mall 18x26; internal stair plus outside stair, each continuing to roof.
 const ma=15,mb=33,mc=-15,md=11;
 cutDeck(ma,mb,mc,md,3.6,[[17,21,-13,-1]],deckCol);
 cutDeck(ma,mb,mc,md,7.2,[[17,21,2,9.5]],deckCol);
 stair41(19,-13,19,-1,3.2,0,3.6);stair41(19,2,19,9.5,3.2,3.6,3.6);
 // Rev54: exterior staircase serves only the second floor.
 stair41(35.1,-15,35.1,-2.4,3.2,0,3.6,deckCol,true);
 slab(32.7,36.95,-2.4,1.4,3.6);
 block(34.82,-0.5,4.0,3.8,3.2,0,[.58,.56,.52],'mallStairCore49');

 for(let x of [15.3,32.7])for(let z of [-14.7,-4,5,10.7]){pole(x,z,0,3.36);pole(x,z,3.6,3.36);}
 for(let y of [7.2]){rim(24,-15,18,.12,y);rim(15,-2,.12,26,y);rim(33,-2,.12,26,y);rim(24,11,18,.12,y);}
 rim(27.25,-15,11.5,.12,3.6);rim(33,-12.75,.12,4.5,3.6);
 // The second-floor landing is open; no rails across the stair or doorway.
 for(let x of [17,21]){rim(x,-7,.12,12,3.6);rim(x,5.75,.12,7.5,7.2);}rim(19,-13,4,.12,3.6);rim(19,2,4,.12,7.2);
 zone('商業施設・屋上テラス',24,-2,18,26,8.4);

 // Rev46: build the two independent buildings around the existing real floors and stair voids.
 const red46=[.58,.32,.24],redDark46=[.43,.23,.18],sand46=[.83,.75,.62],roof46=[.25,.30,.33],frame46=[.26,.33,.36];
 const doors46=[];
 function face46(axis,fixed,a,b,y,h,openings,col,style='brick'){
   const X=axis==='x',th=.30;
   const put=(l,r,base,ht,material=col,depth=th)=>{if(r-l<=.015||ht<=.015)return;const m=(l+r)/2;block(X?fixed:m,X?m:fixed,X?depth:r-l,X?r-l:depth,ht,base,material,'facade46');};
   const trim=(l,r,base,ht,material=sand46,depth=.36)=>{if(r-l<=.015||ht<=.015)return;const m=(l+r)/2;cube(X?fixed:m,X?m:fixed,X?depth:r-l,X?r-l:depth,ht,base,material);};
   const sorted=openings.slice().sort((u,v)=>u[0]-v[0]);let pos=a;
   function solid(l,r){if(r-l<.015)return;put(l,r,y,h);if(style==='brick'){for(let row=1;row<Math.floor(h/.42);row++){let yy=y+row*.42;trim(l+.014,r-.014,yy,.025,redDark46,.307);for(let u=l+.65+(row%2)*.35;u<r-.15;u+=1.05)trim(u,u+.024,yy-.38,.36,redDark46,.309);}}}
   for(let [l,r,type] of sorted){if(l<pos-.001||r>b+.001)throw Error('Invalid facade opening');solid(pos,l);if(type==='door'){put(l,r,y+2.66,h-2.66);trim(l-.12,l,y,2.66);trim(r,r+.12,y,2.66);trim(l-.12,r+.12,y+2.66,.14);doors46.push({axis,fixed,l,r,y});}else{let sill=style==='brick'?1.02:.78,top=style==='brick'?2.45:2.68;put(l,r,y,sill);put(l,r,y+top,h-top);st.walls.push([X?fixed:(l+r)/2,X?(l+r)/2:fixed,X?.12:r-l,y+top,X?r-l:.12,y+sill,col,'window135']);trim(l-.08,r+.08,y+sill-.06,.12);trim(l-.09,l,y+sill,top-sill,style==='brick'?sand46:frame46);trim(r,r+.09,y+sill,top-sill,style==='brick'?sand46:frame46);trim(l-.08,r+.08,y+top,.12,style==='brick'?sand46:frame46);trim((l+r)/2-.035,(l+r)/2+.035,y+sill,top-sill,frame46,.18);if(style==='brick'){// segmented arch trim set flush against the lintel, not floating.
       let m=(l+r)/2,rad=(r-l)/2;for(let i=0;i<14;i++){let u=l+(i+.5)*(r-l)/14,hh=.34*Math.sqrt(Math.max(0,1-((u-m)/rad)**2));trim(u-(r-l)/28,u+(r-l)/28,y+top+hh,.13,sand46,.38);}}}pos=r;}
   solid(pos,b);
   trim(a,b,y+h-.16,.16,style==='brick'?sand46:[.76,.75,.68],.40);
 }
 // Warehouse: four ground entrances, open windows on both levels, brick piers and continuous gable roof.
 for(let y of [0,3.6]){
   const h=3.6, g=y===0;
   face46('z',-13,-34,-16,y,h,g?[[-32,-30,'window'],[-27,-23,'door'],[-20,-18,'window']]:[[-32,-30,'window'],[-28,-26,'window'],[-24,-22,'window'],[-20,-18,'window']],red46);
   face46('z',11,-34,-16,y,h,g?[[-32,-30,'window'],[-27,-23,'door'],[-20.5,-17.5,'door']]:[[-32,-30,'window'],[-28,-26,'window'],[-24,-22,'window'],[-20,-18,'window']],red46);
   face46('x',-34,-13,11,y,h,g?[[-12,-9,'window'],[-7,-4,'door'],[-1,2,'window'],[6,9,'window']]:[[-12,-9,'window'],[-6,-3,'window'],[0,3,'window'],[6,9,'window']],red46);
   face46('x',-16,-13,11,y,h,g?[[-11.5,-6.5,'door'],[-6,-3,'door'],[0,3,'window'],[6,10,'door']]:[[-12,-9,'window'],[-6,-3,'window'],[0,3,'window'],[6,9,'window']],red46);
 }
 // Actual pitched roof surface: ridge runs along the building length, no playable roof access.
 const eave=7.2,ridge=9.65,ra=-34.38,rb=-15.62,rc=-13.42,rd=11.42,rm=-25;
 const roofY=x=>eave+(ridge-eave)*(1-Math.abs(x-rm)/(rb-rm));
 for(let z of [-13,11]){for(let j=0;j<36;j++){let l=-34+j*.5,r=l+.5;block((l+r)/2,z,.5,.30,Math.max(.015,Math.min(roofY(l),roofY(r))-eave),eave,red46,'gable46');}}
 // Draw the sloped roof with matching thin collision strips rather than a solid upper box.
 for(let j=0;j<64;j++){let l=ra+(rb-ra)*j/64,r=ra+(rb-ra)*(j+1)/64,m=(l+r)/2,lo=roofY(m)-.13;quad([l,roofY(l),rc],[r,roofY(r),rc],[r,roofY(r),rd],[l,roofY(l),rd],j%2?roof46:[.28,.32,.34]);st.walls.push([m,(rc+rd)/2,r-l,Math.max(roofY(l),roofY(r)),rd-rc,Math.min(roofY(l),roofY(r))-.15,roof46,'roof46']);}
 cube(rm,(rc+rd)/2,.24,rd-rc,.16,ridge-.02,roof46);
 for(let x of [ra,rb])cube(x,(rc+rd)/2,.19,rd-rc,.20,eave-.10,redDark46);
 for(let z of [-12,-8,-2,4,10]){beam66([ra,eave-.08,z],[rm,ridge-.20,z],.11,frame46);beam66([rm,ridge-.20,z],[rb,eave-.08,z],.11,frame46);beam66([ra,eave-.08,z],[rb,eave-.08,z],.12,frame46);}
 // Ground-floor storefronts; 2F has a covered outdoor terrace on the south/east corner.
 const mall46=[.88,.83,.72];
 face46('z',-15,15,33,0,3.6,[[16.2,18.4,'window'],[22,25,'door'],[28,31,'window']],mall46,'mall');
 face46('z',11,15,33,0,3.6,[[17,20,'door'],[23,26,'window'],[28.5,31.5,'door']],mall46,'mall');
 face46('x',15,-15,11,0,3.6,[[-12,-9,'door'],[-6,-3,'window'],[0,3,'door'],[6,9,'window']],mall46,'mall');
 face46('x',33,-15,11,0,3.6,[[-12,-9,'window'],[-6,-3,'window'],[0,3,'door'],[6,9,'window']],mall46,'mall');
 face46('z',-15,15,21.5,3.6,3.6,[[16,18.5,'window']],mall46,'mall');
 face46('z',-10.5,21.5,33,3.6,3.6,[[23,26,'door'],[28,31,'window']],mall46,'mall');
 face46('x',21.5,-15,-10.5,3.6,3.6,[],mall46,'mall');
 face46('z',11,15,33,3.6,3.6,[[17,20,'window'],[23,26,'window'],[29,31,'window']],mall46,'mall');
 face46('x',15,-15,11,3.6,3.6,[[-12,-9,'window'],[-6,-3,'window'],[0,3,'window'],[6,9,'window']],mall46,'mall');
 face46('x',33,-10.5,11,3.6,3.6,[[-8,-5,'window'],[-2.05,1.05,'door'],[4,7,'window']],mall46,'mall');
 // Continuous floor band and roof edge; real columns hold the terrace overhang.
 for(let z of [-15,11])cube(24,z,18.4,.40,.22,7.0,[.51,.56,.53]);
 for(let x of [15,33])cube(x,-2,.40,26.4,.22,7.0,[.51,.56,.53]);
 for(let x of [21.7,27.3,32.7])block(x,-14.7,.32,.32,3.36,3.6,[.65,.62,.54],'terraceColumn46');
 floor(27.25,-12.75,11.2,4.3,[.63,.52,.40],3.615);
 zone('商業施設・2階屋外テラス',27.25,-12.75,11.5,4.5,4.6);
 // Small interior dividing walls create distinct future shop bays without filling the circulation spine.
 for(let y of [0,3.6])for(let z of [-5.5,4.0]){block(29.8,z,6.4,.25,3.35,y,mall46,'shopPartition46');}
 st.buildings46={doors:doors46,warehouse:{a:-34,b:-16,c:-13,d:11},mall:{a:15,b:33,c:-15,d:11},terrace:[21.5,33,-15,-10.5]};

 // Front buildings with a walkable interior and two doors. Leave the bridge approaches empty.
 harborHouse(-34,-24,-32.8,-25.5,3.2,[.87,.81,.74],[.46,.29,.20],'観光案内所');
 harborHouse(-7.5,.2,-32.8,-27,3.6,[.90,.86,.78],[.47,.30,.22],'シーサイドカフェ');
 gazebo42(30,-30,2.0);
 harborHouse(17,25,-32.8,-26.5,3.4,[.86,.80,.73],[.44,.27,.18],'土産物店');
 for(let [x,z] of [[-31,-20],[-22,-20],[-35,-24],[-15,-30],[15,-33],[35,-31],[1,-13]]){planter(x,z,2,2,0,green);tree(x,z,.65,false);}
 for(let [x,z] of [[-26,-21],[-20,-30],[15,-31],[3,-16],[35,-25.8]])bench(x,z,0);
 // Rev51: tapered passenger-ship hull, actual walkable bow/stern, no rectangular end blocks.
 const hullStations51=[[-33,3.4],[-32,4.9],[-30,6.25],[-27,7],[25,7],[28,6.7],[30,5.65],[32,4.1],[34,2.1],[35.4,.42]];
 const hullWhite51=[.87,.91,.92], hullBlue51=[.15,.31,.43], hullRed51=[.44,.20,.17];
 function hullWidth51(x,pts=hullStations51){for(let i=0;i<pts.length-1;i++){let [a,w]=pts[i],[b,v]=pts[i+1];if(x>=a-1e-6&&x<=b+1e-6)return w+(v-w)*(x-a)/(b-a);}return 0;}
 function hullBand51(y0,y1,scale0,scale1,col){for(let i=0;i<hullStations51.length-1;i++){let [a,w]=hullStations51[i],[b,v]=hullStations51[i+1];for(let e of [-1,1])quad([a,y0,27+e*w*scale0],[b,y0,27+e*v*scale0],[b,y1,27+e*v*scale1],[a,y1,27+e*w*scale1],col);}for(let [x,w] of [hullStations51[0],hullStations51.at(-1)])quad([x,y0,27-w*scale0],[x,y0,27+w*scale0],[x,y1,27+w*scale1],[x,y1,27-w*scale1],col);}
 hullBand51(-2.4,-.28,.72,.94,hullRed51);hullBand51(-.28,.12,.94,.98,hullBlue51);hullBand51(.12,.6,.98,1,hullWhite51);
 // Top of the hull is the actual first deck. Small collision slices approximate the tapered outline conservatively.
 for(let i=0;i<hullStations51.length-1;i++){let [a,w]=hullStations51[i],[b,v]=hullStations51[i+1];quad([a,.6,27-w],[b,.6,27-v],[b,.6,27+v],[a,.6,27+w],[.72,.61,.46]);let n=Math.ceil((b-a)/.35);for(let j=0;j<n;j++){let l=a+(b-a)*j/n,r=a+(b-a)*(j+1)/n,half=Math.min(hullWidth51(l),hullWidth51(r));st.walls.push([(l+r)/2,27,r-l,.6,2*half,-2.4,hullWhite51,'hull51']);}}
 // White ship bulwarks and navy caps at the ends and sides; gangways stay open.
 function marineEdge51(a,b,y,height=.88){
   const [x,z]=a,[X,Z]=b,L=Math.hypot(X-x,Z-z);if(L<.01)return;const nx=-(Z-z)/L*.095,nz=(X-x)/L*.095,n=(Math.abs(X-x)<1e-6||Math.abs(Z-z)<1e-6)?1:Math.ceil(L/.30),dx=(X-x)/n,dz=(Z-z)/n;
   for(let e of [-1,1])quad([x+e*nx,y,z+e*nz],[X+e*nx,y,Z+e*nz],[X+e*nx,y+height,Z+e*nz],[x+e*nx,y+height,z+e*nz],hullWhite51);
   quad([x-nx,y+height,z-nz],[X-nx,y+height,Z-nz],[X+nx,y+height,Z+nz],[x+nx,y+height,z+nz],hullBlue51);
   for(let i=0;i<n;i++)st.walls.push([x+(i+.5)*dx,z+(i+.5)*dz,Math.abs(dx)+2*Math.abs(nx)+.035,y+height,Math.abs(dz)+2*Math.abs(nz)+.035,y,hullWhite51,'bulwark51']);
   const posts=Math.max(1,Math.ceil(L/2.2));for(let i=0;i<=posts;i++){let t=i/posts;cube(x+(X-x)*t,z+(Z-z)*t,.065,.065,.22,y+height,hullBlue51);}
   beam66([x,y+height+.22,z],[X,y+height+.22,Z],.045,hullBlue51);
   // Separate the rail collision from the solid lower wall.
   for(let i=0;i<n;i++)st.walls.push([x+(i+.5)*dx,z+(i+.5)*dz,Math.abs(dx)+.08,y+height+.265,Math.abs(dz)+.08,y+height+.17,hullBlue51,'shipCap52']);
 }
 for(let i=0;i<hullStations51.length-1;i++){let [a,w]=hullStations51[i],[b,v]=hullStations51[i+1];for(let e of [-1,1]){if(e===-1&&a===-27&&b===25){for(let [l,r] of [[-27,-25.15],[-20.85,20.85]])marineEdge51([l,20],[r,20],.6);continue;}if(e===-1&&a===25){marineEdge51([25.15,27-hullWidth51(25.15)],[b,27-v],.6);continue;}marineEdge51([a,27+e*w],[b,27+e*v],.6);}}
 // Leave the western gangway opening clear in the curved bow/stern joins.
 for(let [x,w] of [hullStations51[0],hullStations51.at(-1)])marineEdge51([x,27-w],[x,27+w],.6);
 // Mooring bollards and capstan on the actual bow and stern deck.
 for(let [x,z] of [[-31,25],[-31,29],[31,25],[31,29],[33,27]]){cylinder(x,z,.23,.40,.6,hullBlue51,12);cylinder(x,z,.34,.10,1,hullBlue51,12);st.walls.push([x,z,.48,1.1,.48,.6,hullBlue51,'bollard51']);}
 // Gangways are physical shallow ramps from quay to the ship deck.
 for(let x of [-23,23]){stair41(x,15,x,20,3.8,0,.6,ship);}
 const shipHoles2=[[-25,-13,21.2,24.8],[13,25,21.2,24.8]],shipHoles3=[[-25,-13,28.2,31.8],[13,25,28.2,31.8]];
 const deckShapes52=[{y:4,half:6.65,ends:[[-31.8,2.6],[-30.5,4.4],[-28,6.0],[-26,6.65],[26,6.65],[28,5.9],[30,4.5],[32.5,.45]],holes:shipHoles2},{y:7.4,half:6.3,ends:[[-29.7,2.0],[-28.2,4.2],[-26,6.3],[26,6.3],[28,4.45],[30.4,.4]],holes:shipHoles3}];
 function upperDeck52(q){let {y,half,ends,holes}=q;
   cutDeck(-26,26,27-half,27+half,y,holes,[.72,.61,.46]);
   for(let i=0;i<ends.length-1;i++){let [a,w]=ends[i],[b,v]=ends[i+1];
     if(a!==-26||b!==26){quad([a,y,27-w],[b,y,27-v],[b,y,27+v],[a,y,27+w],[.72,.61,.46]);quad([a,y-.24,27+w],[b,y-.24,27+v],[b,y-.24,27-v],[a,y-.24,27-w],hullWhite51);let n=Math.ceil((b-a)/.20);for(let j=0;j<n;j++){let l=a+(b-a)*j/n,r=a+(b-a)*(j+1)/n,h=Math.min(hullWidth51(l,ends),hullWidth51(r,ends));st.walls.push([(l+r)/2,27,r-l,y,2*h,y-.24,hullWhite51,'taperDeck52']);}}
     for(let e of [-1,1]){let z=27+e*w,Z=27+e*v;quad([a,y-.24,z],[b,y-.24,Z],[b,y,Z],[a,y,z],hullWhite51);beam66([a,y-.19,z],[b,y-.19,Z],.055,hullBlue51);marineEdge51([a,z],[b,Z],y,.88);}
   }
   for(let [x,w] of [ends[0],ends.at(-1)]){quad([x,y-.24,27-w],[x,y-.24,27+w],[x,y,27+w],[x,y,27-w],hullWhite51);marineEdge51([x,27-w],[x,27+w],y,.88);}
 }
 for(let q of deckShapes52)upperDeck52(q);
 for(let e of [-1,1]){stair41(e*25,23,e*13,23,3.2,.6,3.4,ship);stair41(e*13,30,e*25,30,3.2,4,3.4,ship);for(let x of [e*24.8,e*8])for(let z of [21.0,33.0]){pole(x,z,.6,3.16);pole(x,z,4,3.16);}}
 // Stair voids are protected without obstructing the stair exits.
 for(let e of [-1,1]){for(let z of [21.2,24.8])marineEdge51([e*13,z],[e*25,z],4,.68);marineEdge51([e*25,21.2],[e*25,24.8],4,.68);for(let z of [28.2,31.8])marineEdge51([e*13,z],[e*25,z],7.4,.68);marineEdge51([e*13,28.2],[e*13,31.8],7.4,.68);}
 st.deckShapes52=deckShapes52;
 // Passenger cabins have open doorways and window apertures, not solid blocks.
 const navy=[.23,.37,.48],trim=[.68,.77,.80];
 for(let [y,h] of [[.6,3.16],[4,3.16]]){
   const a=-11.5,b=11.5,c=23.0,d=31.0;
   for(let z of [c,d])facade43('z',z,a,b,y,h,[[-7.1,-4.6],[4.6,7.1]],ship);
   for(let x of [a,b])facade43('x',x,c,d,y,h,[[25.5,28.5]],ship);
   for(let z of [c-.14,d+.14])for(let [l,r] of [[a,-7.22],[-4.48,4.48],[7.22,b]])cube((l+r)/2,z,r-l,.045,.14,y+.85,navy);
   for(let x of [a-.14,b+.14])for(let [l,r] of [[c,25.38],[28.62,d]])cube(x,(l+r)/2,.045,r-l,.14,y+.85,navy);
   zone(y<1?'客船ラウンジ':'客船レストラン',0,27,23,8,y+1.6);
 }
 // Faceted forward wheelhouse with dark wraparound windows, on the actual upper deck.
 for(let z of [22.2,27.0])facade43('z',z,13.8,21.5,7.4,2.85,[[16.6,19.2]],ship);
 facade43('x',13.8,22.2,27.0,7.4,2.85,[[23.5,25.8]],ship);
 function bridgeFace52(a,b){const [x,z]=a,[X,Z]=b,L=Math.hypot(X-x,Z-z),n=Math.ceil(L/.22);for(let [lo,hi,c] of [[7.4,8.43,hullWhite51],[8.43,9.73,[.19,.37,.50]],[9.73,10.25,hullWhite51]])quad([x,lo,z],[X,lo,Z],[X,hi,Z],[x,hi,z],c);for(let i=0;i<n;i++){let t=(i+.5)/n;st.walls.push([x+(X-x)*t,z+(Z-z)*t,Math.abs(X-x)/n+.15,10.25,Math.abs(Z-z)/n+.15,7.4,hullWhite51,'wheelhouse52']);}for(let i=0;i<=Math.ceil(L/1.5);i++){let t=i/Math.ceil(L/1.5);cube(x+(X-x)*t,z+(Z-z)*t,.095,.095,1.3,8.43,hullWhite51);}}
 const wheelPoly52=[[13.8,22.2],[21.5,22.2],[24.2,23.65],[24.2,25.55],[21.5,27],[13.8,27]];
 for(let i=1;i<=3;i++)bridgeFace52(wheelPoly52[i],wheelPoly52[i+1]);
 for(let i=1;i<wheelPoly52.length-1;i++){let a=wheelPoly52[0],b=wheelPoly52[i],c=wheelPoly52[i+1];tri([a[0],10.49,a[1]],[b[0],10.49,b[1]],[c[0],10.49,c[1]],hullBlue51);tri([a[0],10.25,a[1]],[c[0],10.25,c[1]],[b[0],10.25,b[1]],hullBlue51);}
 for(let i=0;i<wheelPoly52.length;i++){let a=wheelPoly52[i],b=wheelPoly52[(i+1)%wheelPoly52.length];quad([a[0],10.25,a[1]],[b[0],10.25,b[1]],[b[0],10.49,b[1]],[a[0],10.49,a[1]],hullBlue51);}
 st.walls.push([17.65,24.6,7.7,10.49,4.8,10.25,hullBlue51,'wheelRoof52']);for(let i=0;i<12;i++){let l=21.5+2.7*i/12,r=21.5+2.7*(i+1)/12,half=2.4-1.45*(r-21.5)/2.7;st.walls.push([(l+r)/2,24.6,r-l,10.49,2*half,10.25,hullBlue51,'wheelRoof52']);}
 block(18.5,24.6,2.15,1.8,.32,10.49,hullBlue51,'funnelBase51');
 for(let x of [17.95,19.05]){cylinder(x,24.6,.48,1.32,10.81,hullWhite51,16);cylinder(x,24.6,.51,.26,11.87,hullBlue51,16);cylinder(x,24.6,.34,.045,12.13,hullRed51,16);}
 // Shaded observation lounge: anchored posts, solid roof and partial windbreak, open on two sides.
 for(let x of [-11,-2])for(let z of [23.0,28.2])block(x,z,.20,.20,2.60,7.4,hullWhite51,'canopyPost52');
 block(-6.5,25.6,9.5,5.7,.23,10.0,hullBlue51,'canopyRoof52');
 block(-10.85,25.6,.22,3.8,1.75,7.4,hullWhite51,'windbreak52');
 cube(-10.85,25.6,.27,3.8,.10,9.15,hullBlue51);
 block(0,31.6,.18,.18,2.4,7.4,trim,'mast43');cube(0,31.6,2.1,.12,.12,9.55,trim);cube(0,31.6,1.4,.38,.15,9.75,hullWhite51);
 // Solid bulwarks carry round decorative details instead of exposed fence bars.
 for(let e of [-1,1])for(let x of [-19,-15,-11,-7,-3,1,5,9,13,17]){let z=27+e*7.102;for(let i=0;i<16;i++){let a=i*Math.PI/8,b=(i+1)*Math.PI/8;tri([x,1.02,z],[x+.20*Math.cos(a),1.02+.20*Math.sin(a),z],[x+.20*Math.cos(b),1.02+.20*Math.sin(b),z],hullBlue51);}}
 // Rescue rings are flush-mounted on the actual cabin walls.
 for(let y of [.6,4])for(let e of [-1,1])for(let x of [-9.7,9.7]){let z=e<0?22.865:31.135;for(let i=0;i<16;i++){let a=i*Math.PI/8,b=(i+1)*Math.PI/8;quad([x+.23*Math.cos(a),y+.64+.23*Math.sin(a),z],[x+.34*Math.cos(a),y+.64+.34*Math.sin(a),z],[x+.34*Math.cos(b),y+.64+.34*Math.sin(b),z],[x+.23*Math.cos(b),y+.64+.23*Math.sin(b),z],i%4===0?hullWhite51:[.84,.32,.17]);}}
 // Rev49: furnishings on real floors, with collision-aware placement and clear circulation.
 const facilities49=[],skipped49=[];
 const oak49=[.58,.39,.23],ivory49=[.87,.83,.72],nav49=[.24,.36,.43], brass49=[.81,.65,.37],green49=[.32,.49,.29], red49=[.65,.28,.20];
 function furnish49(name,x,z,w,d,y,h,build,face=0){
   const x0=x-w/2,x1=x+w/2,z0=z-d/2,z1=z+d/2;
   const all=st.walls.concat(st.platforms);
   // Reject placement on holes, water, stairs, walls, or other furnishings.
   const intersects=(b,pad=.13)=>x0-pad<b[0]+b[2]/2&&x1+pad>b[0]-b[2]/2&&z0-pad<b[1]+b[4]/2&&z1+pad>b[1]-b[4]/2;
   if(x0<-37.8||x1>37.8||z0<-34.8||z1>34.8||all.some(b=>b[3]>y+.015&&b[5]<y+h-.015&&intersects(b))){skipped49.push({name,x,z,y,why:'collision'});return false;}
   for(let xx of [x0+.04,x,x1-.04])for(let zz of [z0+.04,z,z1-.04])if(!all.some(b=>Math.abs(b[3]-y)<.012&&b[7]!=='step'&&Math.abs(xx-b[0])<=b[2]/2+.001&&Math.abs(zz-b[1])<=b[4]/2+.001)){skipped49.push({name,x,z,y,why:'support'});return false;}
   // Keep a 1.1m clear approach to the usable face, with no full-height obstacle.
   if(face){const fx=x+(Math.abs(face)===1?Math.sign(face)*(w/2+.7):0),fz=z+(Math.abs(face)===2?Math.sign(face)*(d/2+.7):0);if(all.some(b=>b[3]>y+.08&&b[5]<y+2.5&&Math.abs(fx-b[0])<b[2]/2+.5&&Math.abs(fz-b[1])<b[4]/2+.5)||!all.some(b=>Math.abs(b[3]-y)<.012&&b[7]!=='step'&&Math.abs(fx-b[0])<=b[2]/2&&Math.abs(fz-b[1])<=b[4]/2)){skipped49.push({name,x,z,y,why:'approach'});return false;}}
   build();facilities49.push({name,x,z,w,d,y,h,face});return true;
 }
 function locker49(x,z,y,face=2){let w=Math.abs(face)===2?2.65:.68,d=Math.abs(face)===2?.68:2.65;return furnish49('コインロッカー',x,z,w,d,y,1.92,()=>{block(x,z,w,d,1.9,y,nav49,'locker49');cube(x,z,w+.04,d+.04,.04,y+1.9,ivory49);for(let i=0;i<5;i++)for(let j=0;j<3;j++){let u=(i-2)*.51,yy=y+.10+j*.59,fx=x+(Math.abs(face)===1?Math.sign(face)*(w/2+.012):u),fz=z+(Math.abs(face)===2?Math.sign(face)*(d/2+.012):u);cube(fx,fz,Math.abs(face)===2?.47:.025,Math.abs(face)===2?.025:.47,.53,yy,[.68,.72,.71]);cube(fx+(Math.abs(face)===1?Math.sign(face)*.018:.15),fz+(Math.abs(face)===2?Math.sign(face)*.018:.15),.045,.045,.13,yy+.24,brass49);}},face);}
 function shelf49(x,z,y,face=2){let w=Math.abs(face)===2?2.5:.78,d=Math.abs(face)===2?.78:2.5;return furnish49('商品棚',x,z,w,d,y,1.65,()=>{block(x,z,w,d,1.62,y,oak49,'shelf49');for(let j=0;j<3;j++)for(let i=0;i<6;i++){let u=(i-2.5)*.36,fx=x+(Math.abs(face)===1?Math.sign(face)*(w/2+.008):u),fz=z+(Math.abs(face)===2?Math.sign(face)*(d/2+.008):u);cube(fx,fz,Math.abs(face)===2?.28:.032,Math.abs(face)===2?.032:.28,.29,y+.17+j*.48,[ivory49,red49,green49,brass49][(i+j)%4]);}for(let j=0;j<4;j++)cube(x,z,w+.07,d+.07,.065,y+.06+j*.48,ivory49);},face);}
 function counter49(x,z,y,face=2){let w=Math.abs(face)===2?2.6:.85,d=Math.abs(face)===2?.85:2.6;return furnish49('店舗カウンター',x,z,w,d,y,1.2,()=>{block(x,z,w,d,1.05,y,oak49,'counter49');cube(x,z,w+.08,d+.08,.10,y+1.05,ivory49);cube(x,z,.28,.30,.13,y+1.15,nav49);},face);}
 function table49(x,z,y){return furnish49('カフェテーブル・椅子',x,z,2.2,1.7,y,.94,()=>{block(x,z,1.02,.75,.78,y,oak49,'table49');cube(x,z,1.16,.87,.09,y+.78,ivory49);for(let e of [-1,1]){block(x+e*.84,z,.44,.46,.47,y,oak49,'chair49');cube(x+e*1.03,z,.08,.46,.38,y+.47,nav49);}});}
 function seat49(x,z,y){return furnish49('客船ソファ',x,z,2.5,.84,y,1.03,()=>{block(x,z,2.5,.84,.47,y,nav49,'sofa49');block(x,z+.31,2.5,.22,.55,y+.47,nav49,'sofaBack49');cube(x,z-.08,2.35,.58,.09,y+.47,[.47,.59,.62]);});}
 function stall49(x,z,col){return furnish49('屋外マーケット屋台',x,z,2.7,1.85,0,2.45,()=>{block(x,z,2.55,1.48,1.04,0,oak49,'stall49');cube(x,z,2.66,1.65,.09,1.04,ivory49);for(let e of [-1,1])for(let f of [-1,1])block(x+e*1.24,z+f*.82,.13,.13,1.30,1.13,oak49,'stallPost49');for(let j=0;j<8;j++)cube(x-1.18+j*.337,z,.337,1.85,.12,2.33,j%2?ivory49:col);for(let i=0;i<5;i++)cube(x-.91+i*.45,z,.31,.30,.16,1.13,[green49,brass49,red49][i%3]);},2);}
 // Plaza: central landmark and small market clusters, not in bridge mouths.
 furnish49('噴水',3,0,4.6,4.6,0,1.62,()=>{cylinder(3,0,2.25,.65,0,stone,32);for(let i=0;i<16;i++){let z=-2.25+(i+.5)*4.5/16,r=Math.sqrt(Math.max(0,2.25**2-(Math.abs(z)+4.5/32)**2));if(r>0)st.walls.push([3,z,r*2,.65,4.5/16,0,stone,'fountain49']);}st.walls.push([3,0,.65,1.62,.65,.65,stone,'fountainCenter49']);cylinder(3,0,1.98,.035,.65,water,32);cylinder(3,0,.46,.88,.65,stone,20);cylinder(3,0,.72,.12,1.50,ivory49,24);});
 for(let [x,z,col] of [[-3,-5,red49],[8,-5,green49],[-3,5,nav49],[8,5,red49],[4,-10,brass49]])stall49(x,z,col);
 for(let [x,z] of [[-4,11],[8,10]])table49(x,z,0);
 // Rev50: plaza lockers removed per direction.
 // Red-brick warehouse: shops around the central atrium, both floors.
 for(let [x,z,y,f] of [[-21.8,-11.7,0,2],[-33,-1,0,1],[-29,9.6,0,-2],[-23,-3,0,-1],[-26,-11.8,3.6,2],[-32.6,5.5,3.6,1],[-25,9.5,3.6,-2],[-17.5,-6,3.6,-1]])shelf49(x,z,y,f);
 for(let [x,z,y,f] of [[-29,-5,0,1],[-22,8.5,0,-2],[-30,4.5,3.6,2],[-18.3,-9,3.6,-1]])counter49(x,z,y,f);
 // Rev50: warehouse lockers removed.
 // Mall: three right-hand bays and terrace, leave the interior stair spine unobstructed.
 for(let y of [0,3.6]){for(let [x,z,f] of [[31.7,-9,-1],[31.7,y===0?-2.7:2.2,-1],[31.7,7.5,-1],[27,-3,2]])shelf49(x,z,y,f);for(let [x,z,f] of [[27,-11,2],[27,1.8,2],[27,8,-2]])counter49(x,z,y,f);}
 for(let [x,z,y] of [[24,-12.8,3.6],[30,-12.8,3.6],[23,-7,7.2],[29,0,7.2],[24,7,7.2]])table49(x,z,y);
 // Small front buildings: fixtures at side walls, aligned away from entrances.
 counter49(-32,-29,0,1);shelf49(-25.2,-29,0,-1);table49(-5.5,-30,0);table49(-1.5,-30,0);counter49(18.2,-29.5,0,1);shelf49(23.7,-29.5,0,-1);
 // Denser ship furnishings with clearance validation; keep the outer promenade and doors open.
 for(let x of [-9,-3,3,9])seat49(x,29.9,.6);
 for(let x of [-8,-3,3,8])table49(x,24.7,.6);
 counter49(0,27,.6,2);shelf49(-10.4,26.8,.6,1);shelf49(10.4,26.8,.6,-1);
 for(let x of [-8,-3,3,8])for(let z of [24.7,29.3])table49(x,z,4);
 counter49(0,27,4,2);shelf49(-10.4,27,4,1);shelf49(10.4,27,4,-1);
 for(let y of [.6,4])for(let e of [-1,1]){seat49(e*28,27,y);table49(e*22,27,y);}
 for(let x of [-8,-4,3,7])table49(x,25.7,7.4);
 for(let x of [-8,-4,4,8])seat49(x,30.4,7.4);
 for(let x of [-26,26])seat49(x,27,7.4);
 counter49(20,24.6,7.4,-1);
 // A few taller nautical partitions break sightlines without blocking the outer deck.
 function shipCabinet52(x,z,y){return furnish49('船内設備・仕切り',x,z,1.35,.85,y,1.86,()=>{block(x,z,1.35,.85,1.78,y,hullWhite51,'shipCabinet52');cube(x,z,1.41,.91,.08,y+1.78,hullBlue51);cube(x,z-.44,.95,.045,.30,y+1.12,nav49);});}
 for(let y of [.6,4])for(let x of [-18,18])shipCabinet52(x,27,y);
 shipCabinet52(0,23.1,7.4);shipCabinet52(11,27,7.4);
 function vending49(x,z,y,face=2){let w=Math.abs(face)===2?1.10:.76,d=Math.abs(face)===2?.76:1.10;return furnish49('自販機',x,z,w,d,y,1.98,()=>{block(x,z,w,d,1.95,y,ivory49,'vending49');let fx=x+(Math.abs(face)===1?Math.sign(face)*(w/2+.012):0),fz=z+(Math.abs(face)===2?Math.sign(face)*(d/2+.012):0);cube(fx,fz,Math.abs(face)===2?.88:.035,Math.abs(face)===2?.035:.88,1.03,y+.65,nav49);for(let i=0;i<3;i++)for(let j=0;j<3;j++)cube(fx+(Math.abs(face)===2?(i-1)*.24:Math.sign(face)*.026),fz+(Math.abs(face)===1?(i-1)*.24:Math.sign(face)*.026),Math.abs(face)===2?.17:.025,Math.abs(face)===2?.025:.17,.20,y+.78+j*.27,[red49,green49,brass49][(i+j)%3]);},face);}
 vending49(13,8,0,-1);vending49(30,9,7.2,-2);vending49(-16.5,-29,0,2);
 st.facilities49=facilities49;st.skipped49=skipped49;
 st.rooms43=rooms43;
 zone('観光客船・1F〜3F',0,27,54,14,8.5);zone('中央マーケット',3,-3,17,26,1);zone('海辺の公園',-25,-27,18,10,1);

 // Rev53: surface decoration only. All walkable geometry, collision, water rules and furniture remain unchanged.
 if(render){
 const glyph53={"A":["000100","001100","001010","010010","011110","010001","010001","100001"],"B":["11110","10001","10001","10010","11111","10001","10001","11110"],"C":["001110","010001","100001","100000","100000","100001","010001","011110"],"D":["111100","100010","100001","100001","100001","100001","100010","111100"],"E":["11111","10000","10000","10000","11110","10000","10000","11111"],"F":["11111","10000","10000","10000","11110","10000","10000","10000"],"G":["001110","010011","100001","100000","100111","100001","010011","011101"],"H":["100001","100001","100001","100001","111111","100001","100001","100001"],"I":["1","1","1","1","1","1","1","1"],"J":["0001","0001","0001","0001","0001","1001","1001","0110"],"K":["10001","10010","10100","10100","11100","10100","10010","10001"],"L":["10000","10000","10000","10000","10000","10000","10000","11111"],"M":["1100011","1100011","1100011","1010101","1010101","1010101","1011001","1001001"],"N":["11001","11001","11001","10101","10101","10101","10011","10011"],"O":["0011100","0100010","1000001","1000001","1000001","1000001","0100010","0011100"],"P":["11110","10001","10001","10001","11110","10000","10000","10000"],"Q":["0011100","0100010","1000001","1000001","1000001","1000001","0100010","0011111"],"R":["11110","10001","10001","10001","11110","10011","10001","10001"],"S":["01110","10001","10000","01000","00111","00001","10001","01110"],"T":["11111","00100","00100","00100","00100","00100","00100","00100"],"U":["10001","10001","10001","10001","10001","10001","10001","01110"],"V":["100001","010001","010001","010010","001010","001010","001100","000100"],"W":["100011001","010011001","010011001","010101001","010101010","010100110","001100110","001000110"],"X":["10001","10010","01010","01100","01100","01010","10010","10001"],"Y":["10001","10001","01010","01010","00100","00100","00100","00100"],"Z":["11111","00001","00010","00100","00100","01000","10000","11111"],"0":["01110","11011","10001","10001","10001","10001","11011","01110"],"1":["011","101","001","001","001","001","001","001"],"2":["00110","01001","00001","00001","00010","00100","01000","11111"],"3":["01110","10001","00001","00110","00001","10001","10001","01110"],"4":["000010","000110","001010","001010","010010","111111","000010","000010"],"5":["01111","10000","10000","10110","11001","00001","10001","01110"],"6":["01110","01001","10001","11110","10001","10001","10001","01110"],"7":["11111","00001","00010","00010","00100","00100","01000","01000"],"8":["01110","10001","10001","01110","10001","10001","10001","01110"],"9":["01110","10001","10001","10001","01111","10001","10010","01110"]," ":["000"],"-":["11"]};
 const ink53=[.19,.29,.33], light53=[.96,.92,.80], gold53=[.81,.66,.40], joint53=[.62,.60,.55];
 function face53(axis,p,u,lo,w,h,col){let P=(x,y)=>axis==='x'?[p,y,x]:[x,y,p];quad(P(u-w/2,lo),P(u+w/2,lo),P(u+w/2,lo+h),P(u-w/2,lo+h),col);}
 function text53(label,axis,p,u,lo,w,h,side,col){let gs=[...label].map(c=>glyph53[c]||glyph53[' ']),n=gs.reduce((a,g)=>a+g[0].length+1,0)-1,px=Math.min(w/n,h/7),t=-n*px/2;for(let g of gs){for(let j=0;j<g.length;j++){let line=g[j];for(let k=0;k<line.length;){if(line[k]!=='1'){k++;continue;}let e=k+1;while(line[e]==='1')e++;let l=t+k*px,r=t+e*px,Y=lo+(6-j)*px;let U=u+(axis==='x'?side:-side)*(l+r)/2;face53(axis,p,U,Y,r-l,px*.94,col);k=e;}}t+=(g[0].length+1)*px;}}
 function sign53(label,axis,p,u,y,w,h,side,background=ink53){face53(axis,p,u,y,w,h,background);face53(axis,p+side*.004,u,y+.025,w-.08,.032,gold53);face53(axis,p+side*.004,u,y+h-.057,w-.08,.032,gold53);text53(label,axis,p+side*.008,u,y+.095,w-.22,h-.18,side,light53);}
 // Flush plaques on existing lintels. Letter orientation is calculated for the viewing side.
 sign53('RED BRICK MARKET','z',-13.205,-25,2.83,3.8,.49,-1);
 sign53('RED BRICK MARKET','z',11.205,-25,2.83,3.8,.49,1);
 sign53('HARBOR SHOPS','x',-15.795,-9,2.83,4.6,.49,1);
 sign53('HARBOR GALLERIA','z',-15.205,23.5,2.83,2.85,.49,-1);
 sign53('HARBOR GALLERIA','x',14.795,-10.5,2.83,2.85,.49,-1);
 sign53('TERRACE CAFE','z',-10.705,24.5,6.43,2.85,.49,-1);
 for(let q of rooms43){let label={'観光案内所':'TOURIST INFO','シーサイドカフェ':'SEA CAFE','土産物店':'GIFTS'}[q.name];if(!label)continue;let top=st.walls.find(b=>b[7]==='houseRoof43'&&Math.abs(b[0]-q.x)<.01&&Math.abs(b[1]-q.z)<.01)?.[5]||3.2;for(let [z,side] of [[q.c-.165,-1],[q.d+.165,1]])sign53(label,'z',z,q.x,2.59,2.16,Math.min(.48,top-2.64),side);}
 // Stone paving: staggered rectangular joints confined to actual dry land.
 function pave53(a,b,c,d,dx,dz){let row=0;for(let z=c;z<d-.04;z+=dz,row++){let end=Math.min(d,z+dz);for(let x=a+(row%2?dx*.5:0);x<b-.03;x+=dx){if(x>a+.04)floor(x,(z+end)/2,.027,end-z-.025,joint53,.012);}if(z>c+.04)floor((a+b)/2,z,b-a,.025,joint53,.014);}}
 pave53(-7.7,14.65,-19.65,14.6,1.55,1.28);
 pave53(-37.7,-13.3,-24.8,-13.45,1.65,1.35);
 pave53(-37.7,-13.3,11.45,14.65,1.65,1.15);
 pave53(15.35,37.7,14.1,14.65,1.7,1.2);
 // Border strips define quay and canal edges; no new raised geometry.
 const curb53=[.88,.83,.72];
 for(let [x,z,w,d] of [[-13.30,-5, .34,39.3],[-7.70,-2.5,.34,34.3],[15,-19.72,45.4,.34],[15,-25.28,45.4,.34],[-25.35,14.72,24.7,.34],[14.85,14.72,45.7,.34]])floor(x,z,w,d,curb53,.024);
 // Waterfront plaza inlaid compass around the existing fountain, on real plaza ground.
 for(let i=0;i<40;i++){let a=i*Math.PI/20,b=(i+1)*Math.PI/20;quad([3+2.44*Math.cos(a),.028,2.44*Math.sin(a)],[3+2.60*Math.cos(a),.028,2.60*Math.sin(a)],[3+2.60*Math.cos(b),.028,2.60*Math.sin(b)],[3+2.44*Math.cos(b),.028,2.44*Math.sin(b)],i%5===0?gold53:[.66,.66,.60]);}
 // Flowers are seated directly on existing planter tops; their geometry stays inside the original footprint.
 const petals53=[[.88,.49,.36],[.95,.79,.39],[.89,.84,.75]];
 for(let [x,z] of [[-31,-20],[-22,-20],[-35,-24],[-15,-30],[15,-33],[35,-31],[1,-13]])for(let j=0;j<8;j++){let a=j*Math.PI/4,X=x+.66*Math.cos(a),Z=z+.66*Math.sin(a),col=petals53[j%3];cube(X,Z,.035,.035,.115,.94,[.29,.48,.26]);for(let k=0;k<4;k++){let b=k*Math.PI/2;floor(X+.065*Math.cos(b),Z+.065*Math.sin(b),.095,.095,col,1.057);}floor(X,Z,.08,.08,[.85,.68,.24],1.060);}
 // Flush wall-mounted light fittings at the solid entrance piers, not freestanding obstacles.
 for(let [p,u,side] of [[-13.153,-27.5,-1],[-13.153,-22.5,-1],[11.153,-27.5,1],[11.153,-22.5,1],[-15.153,21.5,-1],[-15.153,25.5,-1]]){face53('z',p,u,2.12,.20,.38,ink53);face53('z',p+side*.004,u,2.19,.12,.23,[.98,.80,.49]);}
 // Static low-contrast ripples on the existing water plane; never add a physics surface.
 function ripples53(a,b,c,d,col,sea=false){let i=0;for(let z=c+.6;z<d-.35;z+=sea?1.5:1.12)for(let x=a+.6;x<b-.5;x+=sea?4.0:2.1){let X=x+Math.sin(i++*2.31)*.30,Z=z+Math.cos(i*1.7)*.18,L=sea?1.55:.88;if(X-L/2<a+.15||X+L/2>b-.15)continue;if(sea&&X>=-34&&X<=36&&Math.abs(Z-27)<hullWidth51(X)+.30)continue;let Y=-.068;quad([X-L/2,Y,Z],[X+L/2,Y,Z+.07],[X+L/2,Y,Z+.11],[X-L/2,Y,Z+.045],col);}}
 ripples53(-13,-8,-25,15,[.35,.60,.70]);ripples53(-8,38,-25,-20,[.35,.60,.70]);ripples53(-38,38,15,35,[.30,.50,.62],true);
 // Name and deck wayfinding on continuous cabin/bulwark faces, no freestanding signs.
 for(let side of [-1,1])sign53('AZUL HARBOR','z',27+side*(6.65+.102),0,4.18,7.7,.47,side,hullBlue51);for(let [y,label] of [[.6,'PASSENGER LOUNGE'],[4,'SEA RESTAURANT']])sign53(label,'z',23-.145,-5.85,y+2.59,2.35,.44,-1,hullBlue51);
 sign53('BRIDGE','z',22.2-.145,17.9,9.99,2.35,.23,-1,hullBlue51);
 // Existing upper-deck side panels get a restrained maritime stripe.
 for(let q of deckShapes52)for(let e of [-1,1])face53('z',27+e*(q.half+.10),0,q.y+.09,51.8,.065,[.27,.47,.58]);
 }

 st.harbor41={floors,flights,bridges:bridge41,recovery:recover41};return finish();
}function town(){
 // Rev55 / Phase 1: terraced mountain spa town, walkable structural blockout.
 st={id:'onsen',name:'温泉街',walls:[],platforms:[],ramps:[],spawns:[[-9,-29]],targets:[],bounds:[-38,38,-35,35],zones:[],desc:'Rev80：対戦用最終調整・復活地点分散・安全な復活選択・遮蔽物改善。',minGround12:-6.68,river56:{speed:.6,limit:12,depth:3.68,drop:3},riverLadders72:[]};V=[];portFaces=[];
 const earth=[.40,.41,.42],pave=[.43,.44,.45],river=[.29,.54,.63],stone=[.47,.48,.49],timber=[.43,.30,.21],wood=[.32,.23,.17],cream=[.80,.76,.68],green=[.43,.51,.34];
 const floors=[],flights=[],bridges=[],lots=[];
 function slab(a,b,c,d,y,col=cream,t=.25,kind='onsenFloor55'){if(b-a>.005&&d-c>.005){block((a+b)/2,(c+d)/2,b-a,d-c,t,y-t,col,kind);floors.push({a,b,c,d,y,kind});}}
 function baseRect(a,b,c,d,y,col=pave){block((a+b)/2,(c+d)/2,b-a,d-c,y+7.2,-7.2,col,'onsenGround55');}
 const stoneDark70=[.41,.42,.43];
 function slope(a,b,c,d,y,rise,col=pave,kind='street',reverse=false){
   const x=(a+b)/2,w=b-a,L=d-c,riverStair=kind==='riverStair72',stairs=kind==='mountainStair67'||riverStair||kind==='westAccess71',n=Math.max(1,Math.ceil(rise/(stairs?.25:.12)));
   st.ramps.push({ax:x,az:reverse?d:c,bx:x,bz:reverse?c:d,width:w,length:L,base:y,rise});
   flights.push({ax:x,az:reverse?d:c,bx:x,bz:reverse?c:d,w,base:y,rise,kind});
   for(let i=0;i<n;i++){let k=reverse?n-1-i:i,z0=c+k*L/n,z1=c+(k+1)*L/n,zz=(z0+z1)/2,top=y+rise*(i+1)/n;
     block(x,zz,w,z1-z0,top+7.2,-7.2,stairs?stoneDark70:col,'step');
   }
 }
 // The river follows the same terraced elevation as the banks, with water surface remains 12cm below each bank; river bed is 2.8m below bank.
 const tiers=[[-35,-15,0],[-4,12,5.7],[20,35,9]], rightTiers=[[-35,-15,0],[-4,12,2],[20,35,4.5]], slopes=[[-15,-4,0,5.7],[12,20,5.7,9]], rightSlopes=[[-15,-4,0,2],[12,20,2,4.5]];
 for(let i=0;i<tiers.length;i++){let [c,d,y]=tiers[i],Y=rightTiers[i][2];
   baseRect(-38,-10,c,d,y);baseRect(-7,-4,c,d,Y);
   if(i===0)baseRect(-10,-7,c,d,Y);else{
     // Both ends return to the riverside level; the middle landing joins the high bank.
     let mid=(c+d)/2,l=mid-1.15,h=mid+1.15;
     slope(-10,-7,c,l,Y,y-Y,stoneDark70,'westAccess71');baseRect(-10,-7,l,h,y);
     let end=d===35?d-.75:d; slope(-10,-7,h,end,Y,y-Y,stoneDark70,'westAccess71',true);if(end<d)baseRect(-10,-7,end,d,Y);
   }
   if(i===1){baseRect(4,9,c,d,Y);baseRect(16,38,c,d,Y);baseRect(9,16,c,-3,Y);baseRect(9,16,8,d,Y);baseRect(9,16,-3,8,Y-.32,stone);}else baseRect(4,38,c,d,Y);
   baseRect(-4,4,c,d,Y-6.68,earth);floor(0,(c+d)/2,8,d-c,river,Y-3);
 }
 // Rev67: retain the two continuous riverside and outer approaches. Between them,
 // the ground itself forms terraces; stone stair streets split at a real landing.
 const mountain67=[];
 function stoneCourse67(a,b,c,d,y){
   baseRect(a,b,c,d,y,stone);
   floor((a+b)/2,(c+d)/2,b-a,d-c,pave,y+.004);
 }
 function terracedStreet67(c,d,y0,y1,lanes){
   const rise=y1-y0,ym=(y0+y1)/2,mid=(c+d)/2,L= d-c>10?3:2.4,l=mid-L/2,h=mid+L/2;
   for(let [a,b,type] of lanes){
     if(type==='ramp'){slope(a,b,c,d,y0,rise,pave,a===4?'riverStair72':'mountainRamp67');continue;}
     if(type==='stairs'){
       const foot=y0;
       slope(a,b,c,l,foot,ym-foot,stone,'mountainStair67');
       stoneCourse67(a,b,l,h,ym);
       slope(a,b,h,d,ym,rise/2,stone,'mountainStair67');
     }else{
       // Solid hillside, not freestanding obstacle boxes: level platforms flank the stair landing.
       stoneCourse67(a,b,c,l,y0);stoneCourse67(a,b,l,h,ym);stoneCourse67(a,b,h,d,y1);
       mountain67.push({a,b,c:l,d:h,y:ym});
     }
   }
 }
 for(let i=0;i<slopes.length;i++){let [c,d,y0,y1]=slopes[i], [,,Y0,Y1]=rightSlopes[i];
   terracedStreet67(c,d,y0,y1,[[-38,-34,'ramp'],[-34,-27,'terrace'],[-27,-19,'stairs'],[-19,-14,'terrace'],[-14,-10,'ramp']]);
   // Low continuous riverside street; retaining hill itself is the separator.
   slope(-10,-7,c,d,Y0,Y1-Y0,stoneDark70,'mountainRamp67');slope(-7,-4,c,d,Y0,Y1-Y0,pave,'riverStair72');
   terracedStreet67(c,d,Y0,Y1,[[4,10,'ramp'],[10,23,'terrace'],[23,31,'stairs'],[31,34,'terrace'],[34,38,'ramp']]);
   slope(-4,4,c,d,Y0-6.68,Y1-Y0,earth,'riverbed');quad([-4,Y0-3,c],[4,Y0-3,c],[4,Y1-3,d],[-4,Y1-3,d],river);
 }
 st.asym71={left:tiers,right:rightTiers};
 st.mountain67=mountain67;
 // Continuous low floating-base edge, no exterior scenery.
 block(0,0,76,70,.24,-7.44,earth,'onsenFoundation55');
 for(let e of [-1,1]){cube(e*37.96,0,.08,70,.13,-7.33,[.10,.84,1]);cube(0,e*34.96,75.84,.08,.13,-7.33,[.10,.84,1]);}
 function guard(x,z,w,d,y){block(x,z,w,d,.84,y,stone,'onsenGuard55');cube(x,z,w+.055,d+.055,.09,y+.84,[.76,.72,.64]);}
 function bridge(z,y,w=4.4){
   const vermilion=[.77,.16,.075],deepRed=[.52,.095,.045],cap=[.18,.13,.10],plank=[.57,.37,.21],rise=.95;
   const h=x=>y+rise*Math.sin(Math.PI*clamp((x+4)/8,0,1));
   st.ramps.push({ax:-4,az:z,bx:4,bz:z,width:w,length:8,base:y,rise,arch:true});
   for(let i=0;i<40;i++){let l=-4+i*.2,r=l+.2,m=(l+r)/2,hl=h(l),hr=h(r),bot=Math.min(hl,hr)-.24,top=Math.max(hl,hr,h(m));let A=z-w/2,B=z+w/2,col=i%4===0?[.62,.41,.24]:plank;
     quad([l,hl,A],[r,hr,A],[r,hr,B],[l,hl,B],col);
     quad([l,hl-.24,B],[r,hr-.24,B],[r,hr-.24,A],[l,hl-.24,A],wood);
     for(let zz of [A,B])quad([l,hl-.24,zz],[r,hr-.24,zz],[r,hr,zz],[l,hl,zz],deepRed);
     st.walls.push([m,z,.2,top,w,bot,col,'step']);
     if(i%2===0)beam66([l,hl+.004,A+.17],[l,hl+.004,B-.17],.012,wood);
   }
   for(let e of [-1,1]){let zz=z+e*(w/2-.15);
     for(let i=0;i<=8;i++){let x=-3.89+i*7.78/8,yy=h(x);block(x,zz,.20,.20,1.04,yy,vermilion,'redBridgePost58');cube(x,zz,.28,.28,.075,yy+1.04,cap);cube(x,zz,.15,.15,.10,yy+1.115,cap);}
     for(let i=0;i<40;i++){let l=-4+i*.2,r=l+.2,m=(l+r)/2,lo=h(l),hi=h(r);for(let [yy,th,col] of [[.40,.14,deepRed],[.94,.18,vermilion]]){beam66([l,lo+yy,zz],[r,hi+yy,zz],th/2,col);st.walls.push([m,zz,.2,Math.max(lo,hi)+yy+th/2,.17,Math.min(lo,hi)+yy-th/2,col,'redBridgeRail58']);}if(i%2===1)cube(m,zz,.075,.10,.49,h(m)+.45,vermilion);beam66([l,lo-.16,zz],[r,hi-.16,zz],.115,deepRed);}
   }
   bridges.push({z,y,w,rise});zone('朱塗り反り橋',0,z,8,w,y+1.2);
 }
 bridge(-25,0);bridge(3,2,5.4);bridge(27,4.5);
 // Fixed ladders on the retaining walls. The rails/rungs are visual; traversal is handled below.
 for(let [z,top] of [[-30,0],[-18,0],[ -1,2],[10.5,2],[22.1,4.5],[33.8,4.5]])for(let e of [-1,1]){
   let x=e*3.80,base=top-6.68,rail=[.27,.25,.23];
   for(let zz of [z-.42,z+.42])cube(x,zz,.11,.10,top+.65-base,base,rail);
   for(let yy=base+.25;yy<top+.12;yy+=.34)cube(x, z,.12,.84,.075,yy,[.43,.41,.38]);
   st.riverLadders72.push({e,z,top,base});
   zone('川の梯子',e*3.8,z,.8,1.2,top+.8);
 }
 // Cut upper decks around stair flights: rectangular non-overlapping panels.
 function cut(a,b,c,d,y,holes,col=timber){let xs=[a,b],zs=[c,d];for(let h of holes){xs.push(h[0],h[1]);zs.push(h[2],h[3]);}xs=[...new Set(xs)].sort((u,v)=>u-v);zs=[...new Set(zs)].sort((u,v)=>u-v);for(let i=0;i<xs.length-1;i++)for(let j=0;j<zs.length-1;j++){let x=(xs[i]+xs[i+1])/2,z=(zs[j]+zs[j+1])/2;if(!holes.some(h=>x>h[0]&&x<h[1]&&z>h[2]&&z<h[3]))slab(xs[i],xs[i+1],zs[j],zs[j+1],y,col);}}
 function flight(ax,az,bx,bz,w,y,rise){let L=Math.hypot(bx-ax,bz-az),dx=(bx-ax)/L,dz=(bz-az)/L,n=Math.ceil(rise/.17),step=L/n;st.ramps.push({ax,az,bx,bz,width:w,length:L,base:y,rise});flights.push({ax,az,bx,bz,w,base:y,rise,kind:'building'});for(let i=0;i<n;i++){let t=(i+.5)*step,x=ax+dx*t,z=az+dz*t,h=rise*(i+1)/n;block(x,z,Math.abs(dx)>.5?step:w,Math.abs(dz)>.5?step:w,h,y,timber,'step');}for(let e of [-1,1]){let ox=-dz*(w/2-.08)*e,oz=dx*(w/2-.08)*e;for(let i=0;i<=n;i+=3){let t=Math.min(1,i/n);cube(ax+dx*L*t+ox,az+dz*L*t+oz,.09,.09,.9,y+rise*t,wood);}beam66([ax+ox,y+.9,az+oz],[bx+ox,y+rise+.9,bz+oz],.055,wood);}}
 function holeGuard(h,y,dir){let [a,b,c,d]=h;for(let z of [c,d])guard((a+b)/2,z,b-a,.16,y);guard(dir>0?a:b,(c+d)/2,.16,d-c,y);}
 function lot(name,a,b,c,d,y,n=1){lots.push({name,a,b,c,d,y,n});floor((a+b)/2,(c+d)/2,b-a,d-c,timber,y+.008);for(let x of [a+.28,b-.28])for(let z of [c+.28,d-.28])if(n>1)block(x,z,.38,.38,(n-1)*3.3,y,wood,'onsenSupport55');zone(name,(a+b)/2,(c+d)/2,b-a,d-c,y+1.3);}
 // Large ryokan: two routes per level; each upper flight occupies a different bay.
 lot('大型旅館・本館',-34,-12,21,33,9,3);
 const ry2=[[-31,-24.8,22.85,25.55],[-21.2,-15,28.45,31.15]],ry3=[[-21.2,-15,22.85,25.55],[-31,-24.8,28.45,31.15]];
 cut(-34,-12,21,33,12.3,ry2);
 flight(-31,24.2,-24.8,24.2,2.4,9,3.3);flight(-15,29.8,-21.2,29.8,2.4,9,3.3);
 for(let [i,h] of ry2.entries())holeGuard(h,12.3,i===0?1:-1);
 // Rev68: add a true third floor to the uphill main ryokan so it feels like the landmark building of the town.
 cut(-34,-12,21,33,15.6,ry3);
 flight(-15,24.2,-21.2,24.2,2.4,12.3,3.3);flight(-31,29.8,-24.8,29.8,2.4,12.3,3.3);
 for(let [i,h] of ry3.entries())holeGuard(h,15.6,i===0?-1:1);
 // Upper perimeters become the lower wall of the wooden facade.
 // Second ryokan, two independent indoor stairs, leaving the middle for rooms and corridors.
 lot('商店・食事処',20,34,-4,10,2,2);const mholes=[[22,24.8,-1.8,5.5],[29.2,32,0.5,7.8]];
 cut(20,34,-4,10,5.3,mholes);flight(23.4,-1.8,23.4,5.5,2.5,2,3.3);flight(30.6,7.8,30.6,.5,2.5,2,3.3);
 for(let [i,h] of mholes.entries()){let [a,b,c,d]=h;for(let x of [a,b])guard(x,(c+d)/2,.16,d-c,5.3);guard((a+b)/2,i===0?c:d,b-a,.16,5.3);}
 // Upper perimeter is integrated in the facade.
 // Independent shop footprints leave 3.5–5m alleys for circulation.
 function shop61(name,a,b,c,d,y){lot(name,a,b,c,d,y,2);let h=[a+1.4,a+4.0,c+2.0,d-2.8],x=(h[0]+h[1])/2;cut(a,b,c,d,y+3.3,[h]);flight(x,h[2],x,h[3],2.3,y,3.3);for(let xx of [h[0],h[1]])guard(xx,(h[2]+h[3])/2,.16,h[3]-h[2],y+3.3);guard(x,h[2],h[1]-h[0],.16,y+3.3);}
 shop61('そば屋',-34,-25,-31,-18,0);shop61('土産物店',9,17,-31,-18,0);// Rev65: one continuous two-storey annex, replacing both shops and their internal alley.
 lot('大型旅館・別館',-34,-12,-3,9,5.7,3);
 const annexHoles=[[-31,-24.8,-1.15,1.55],[-21.2,-15,4.45,7.15]];
 cut(-34,-12,-3,9,9,annexHoles);
 flight(-31,.2,-24.8,.2,2.4,5.7,3.3);flight(-15,5.8,-21.2,5.8,2.4,5.7,3.3);
 for(let [i,h] of annexHoles.entries())holeGuard(h,9,i===0?1:-1);
 // Separate upper stair bays prevent interference with the lower flights.
 const annexUpperHoles=[[-31,-24.8,4.45,7.15],[-21.2,-15,-1.15,1.55]];
 cut(-34,-12,-3,9,12.3,annexUpperHoles);
 flight(-31,5.8,-24.8,5.8,2.4,9,3.3);flight(-15,.2,-21.2,.2,2.4,9,3.3);
 for(let [i,h] of annexUpperHoles.entries())holeGuard(h,12.3,i===0?1:-1);
 // Link on the third floor of annex and second floor of main building; hill road remains below.
 slab(-24.65,-21.35,9,21,12.3,timber,.24,'ryokanLink66');
 zone('大型旅館・渡り廊下',-23,15,3.3,12,13.6);
 // Bath complex and yubatake: clear footprints and actual shallow basin, detailed enclosure in phase 2/3.
 lot('温泉施設・脱衣所',20,34,-31,-26,0);lot('露天風呂・予定地',20,34,-24,-18,0);
 // A shallow raised bath basin and channels; cover and steam added later.
 function basin(a,b,c,d,y,name){block((a+b)/2,(c+d)/2,b-a,d-c,.26,y,stone,'onsenBasin55');floor((a+b)/2,(c+d)/2,b-a-.6,d-c-.6,[.35,.64,.65],y+.275);for(let z of [c+.14,d-.14])block((a+b)/2,z,b-a,.28,.23,y+.26,stone,'onsenBathEdge55');for(let x of [a+.14,b-.14])block(x,(c+d)/2,.28,d-c-.56,.23,y+.26,stone,'onsenBathEdge55');zone(name,(a+b)/2,(c+d)/2,b-a,d-c,y+1);}
 basin(21,33,-23.8,-18.2,0,'露天風呂');
 // Shallow, recessed yubatake with two walk-in ramps; the river's swimming rules do not apply here.
 const bathY=1.68,bathSurface=1.92;
 for(let x of [9.15,15.85]){block(x,2.5,.30,11,.56,bathY,stone,'yubatakeEdge57');cube(x,2.5,.35,11,.055,bathY+.56,cream);}
 for(let z of [-2.85,7.85])for(let [a,b] of [[9.3,10.95],[14.05,15.7]]){block((a+b)/2,z,b-a,.30,.56,bathY,stone,'yubatakeEdge57');cube((a+b)/2,z,b-a,.35,.055,bathY+.56,cream);}
 function bathRamp(inner,outer){let L=Math.abs(outer-inner),n=8,w=3.1;st.ramps.push({ax:12.5,az:inner,bx:12.5,bz:outer,width:w,length:L,base:bathY,rise:.32});flights.push({ax:12.5,az:inner,bx:12.5,bz:outer,w,base:bathY,rise:.32,kind:'yubatake'});for(let i=0;i<n;i++){let z=inner+(outer-inner)*(i+.5)/n;block(12.5,z,w,L/n,.32*(i+1)/n,bathY,stone,'step');}}
 bathRamp(-1.5,-3);bathRamp(6.5,8);
 floor(12.5,2.5,6.4,8,[.35,.64,.65],bathSurface);
 for(let [a,b] of [[9.3,10.95],[14.05,15.7]])for(let [c,d] of [[-2.7,-1.5],[6.5,7.7]])floor((a+b)/2,(c+d)/2,b-a,d-c,[.35,.64,.65],bathSurface);
 // Water covers the submerged portion of each entry ramp as well.
 for(let [c,d] of [[-2.625,-1.5],[6.5,7.625]])floor(12.5,(c+d)/2,3.1,d-c,[.35,.64,.65],bathSurface);
 zone('湯畑・歩いて入れる浅瀬',12.5,2.5,7,11,2.3);
 // Rev70: shrine occupies the high eastern terrace; the bath complex moves to its former district.
 lot('神社・拝殿',26,35,23,31,4.5);lot('神社・社務所',17,22,30,33.5,4.5);
 zone('神社境内・日本庭園',25,27.5,22,14,5.7);
 zone('川・潜伏エリア',0,0,8,70,1.7);zone('温泉街・下段',-7,-24,6,20,1);zone('右岸・中段',7,3,6,16,3);zone('右岸・上段',7,27,6,15,5.5);
 // Rev58 architecture: true doorways, solid walls, timber frames, tiled roof shells.
 const plaster=[.83,.81,.74],frame=[.24,.16,.11],roofTile=[.22,.25,.27],roofEdge=[.15,.19,.22],paper=[.89,.84,.70],red=[.67,.16,.09];
 const buildings58=[],doors58=[];
 function facade58(axis,fixed,a,b,y,h,doorCenters,style='ryokan'){
   const X=axis==='x',th=.24,doorH=2.48,wallCol=style==='shopDark'?[.41,.29,.20]:style==='bath'?[.71,.72,.67]:style==='market'?[.76,.70,.60]:plaster;
   const piece=(l,r,lo,hi,col=wallCol,depth=th,physical=true)=>{if(r-l<.01||hi-lo<.01)return;let m=(l+r)/2,fn=physical?block:cube;fn(X?fixed:m,X?m:fixed,X?depth:r-l,X?r-l:depth,hi-lo,lo,col,'onsenWall58');};
   const trim=(l,r,lo,hi,col=frame,dep=.30)=>piece(l,r,lo,hi,col,dep,false);
   let opens=doorCenters.map(q=>[q-1.35,q+1.35,'door']);
   // Shoji-style framed windows, with a genuine opening above the solid lower wall.
   let starts=[a,...opens.flatMap(q=>[q[0],q[1]]),b].sort((u,v)=>u-v);
   for(let i=0;i<starts.length-1;i++){let l=starts[i],r=starts[i+1];if(opens.some(q=>l>=q[0]-.001&&r<=q[1]+.001))continue;let n=Math.floor((r-l)/2.5);for(let j=0;j<n;j++){let m=l+(j+.5)*(r-l)/n;opens.push([m-.85,m+.85,'window']);}}
   opens.sort((u,v)=>u[0]-v[0]);let cur=a;
   function solid(l,r){piece(l,r,y,y+h);if(r-l<.015)return;
     // Japanese koshi-ita: continuous dark wooden lower wall; restrained structural posts, not European half-timber grids.
     trim(l,r,y+.08,y+.91,[.39,.27,.19],.285);trim(l,r,y+.91,y+1.00,frame,.32);
     for(let x=l+.13;x<r-.08;x+=.42)trim(x-.014,x+.014,y+.12,y+.88,[.24,.16,.11],.297);
     trim(l,l+.09,y,y+h,frame,.34);trim(r-.09,r,y,y+h,frame,.34);
   }
   for(let [l,r,typ] of opens){if(l<cur-.001||r>b+.001)throw Error('bad facade '+axis+fixed);solid(cur,l);if(typ==='door'){piece(l,r,y+doorH,y+h);trim(l-.085,l,y,y+doorH);trim(r,r+.085,y,y+doorH);trim(l-.10,r+.10,y+doorH,y+doorH+.11);doors58.push({axis,fixed,l,r,y});}else{piece(l,r,y,y+.91,timber);piece(l,r,y+2.19,y+h);st.walls.push([X?fixed:(l+r)/2,X?(l+r)/2:fixed,X?.12:r-l,y+2.19,X?r-l:.12,y+.91,wallCol,'window135']);trim(l-.09,l,y+.91,y+2.19);trim(r,r+.09,y+.91,y+2.19);trim(l-.09,r+.09,y+.89,y+1.01);trim(l-.09,r+.09,y+2.14,y+2.24);for(let j=1;j<6;j++)trim(l+(r-l)*j/6-.027,l+(r-l)*j/6+.027,y+1.01,y+2.14,frame,.34);for(let hh of [1.38,1.77])trim(l,r,y+hh,y+hh+.045,frame,.34);}cur=r;}
   solid(cur,b);trim(a,b,y+h-.19,y+h,frame,.35);trim(a,b,y,y+.12,frame,.30);
 }
 // Rev59: curved Japanese kawara roof. Each course has rounded roll tiles, lapped seams and a dark eave.
 function tileStrip59(P,Q,R,S,n,rows=5){if(!render)return;n=Math.max(2,Math.ceil(n/3));rows=Math.min(rows,2);
   const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
   const at=(u,v,h)=>{let p=lerp(lerp(P,Q,u),lerp(S,R,u),v);p[1]+=h;return p;};
   // Rounded pan-and-roll cross-section, repeated along the slope; dark gaps distinguish tile courses.
   const prof=[.013,.092,.013];
   for(let i=0;i<n;i++)for(let j=0;j<2;j++){
     let u=(i+j/2)/n,U=(i+(j+1)/2)/n;
     let col=j===0?[.25,.29,.32]:[.30,.34,.37];
     for(let k=0;k<rows;k++){let v=k/rows,V=(k+1)/rows,g=Math.min(.024, .09/rows);
       quad(at(u,v+g,prof[j]),at(U,v+g,prof[j+1]),at(U,V,prof[j+1]),at(u,V,prof[j]),col);
       
     }
   }
 }
 function roofPatch78(P,Q,R,S,col){
   const pts=[P,Q,R,S], xs=pts.map(p=>p[0]),zs=pts.map(p=>p[2]),ys=pts.map(p=>p[1]);
   if(Math.max(...xs)-Math.min(...xs)<.001||Math.max(...zs)-Math.min(...zs)<.001)return;
   (st.roofPatches78??=[]).push({pts,a:Math.min(...xs),b:Math.max(...xs),c:Math.min(...zs),d:Math.max(...zs),lo:Math.min(...ys),hi:Math.max(...ys)});
   const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),n=Math.max(1,Math.ceil(Math.max(Math.hypot(S[0]-P[0],S[2]-P[2]),Math.hypot(R[0]-Q[0],R[2]-Q[2]))/.42));
   for(let i=0;i<n;i++){let q=[lerp(P,S,i/n),lerp(Q,R,i/n),lerp(P,S,(i+1)/n),lerp(Q,R,(i+1)/n)],xx=q.map(v=>v[0]),zz=q.map(v=>v[2]),yy=q.map(v=>v[1]),a=Math.min(...xx),b=Math.max(...xx),c=Math.min(...zz),d=Math.max(...zz);if(b-a>.002&&d-c>.002)st.walls.push([(a+b)/2,(c+d)/2,b-a,Math.max(...yy)+.012,d-c,Math.min(...yy)-.10,col,'roof78']);}
 }
 function roof59(a,b,c,d,y,rise,over=.86){
   const A=a-over,B=b+over,C=c-over,D=d+over,m=(C+D)/2,hip=Math.min(1.8,(b-a)*.19),N=10;
   const height=t=>y-.12+rise*(.48*t+.52*t*t);
   const rect=t=>[A+hip*Math.min(t/.56,1),B-hip*Math.min(t/.56,1),C+(m-C)*t,D+(m-D)*t,height(t)];
   // Low hipped skirt and tall gable: irimoya-inspired silhouette with a subtly upturned eave.
   for(let i=0;i<N;i++){let t=i/N,u=(i+1)/N,[l,r,f,k,h]=rect(t),[L,R,F,K,H]=rect(u);
     for(let side of [0,1]){let z=side?k:f,Z=side?K:F;let P=[l,h,z],Q=[r,h,z],Rr=[R,H,Z],S=[L,H,Z];quad(P,Q,Rr,S,roofTile);roofPatch78(P,Q,Rr,S,roofTile);}
     for(let e of [-1,1]){let x=e<0?l:r,X=e<0?L:R;let P=[x,h,f],Q=[x,h,k],Rr=[X,H,K],S=[X,H,F];
       if(t<.56){quad(P,Q,Rr,S,roofTile);roofPatch78(P,Q,Rr,S,roofTile);}else{quad(P,Q,Rr,S,plaster);}
     }
   }
   // Close the eave underside and show real rafters, ridge stack and decorative end caps.
   for(let z of [C,D]){cube((A+B)/2,z,B-A,.17,.18,y-.24,roofEdge);for(let x=A+.30;x<B-.1;x+=1.0)cube(x,z===C?C+.32:D-.32,.12,.68,.15,y-.28,frame);}
   for(let x of [A,B])cube(x,m,.17,D-C,.18,y-.24,roofEdge);
   let [l,r,,,,]=rect(1);let Y=height(1);for(let j=0;j<3;j++)cube((l+r)/2,m,r-l+.20-j*.08,.32-j*.065,.105,Y+j*.09,roofEdge);
   for(let x of [l-.08,r+.08]){cube(x,m,.20,.46,.35,Y-.02,roofTile);cube(x,m,.26,.28,.11,Y+.31,roofEdge);}
   // Roof collision approximates the tiled shell only; preserve the room below.
   // Walkable sloping roof patches above replace the old rectangular strips.
 }
 function eaves59(a,b,c,d,y,over=.72){const A=a-over,B=b+over,C=c-over,D=d+over,inner=y+.12,outer=y-.30;
   // Separate tiled hisashi at each storey, with brackets rooted on the facade.
   const edges=[[[A,outer,C],[B,outer,C],[b,inner,c],[a,inner,c]],[[B,outer,D],[A,outer,D],[a,inner,d],[b,inner,d]],[[A,outer,D],[A,outer,C],[a,inner,c],[a,inner,d]],[[B,outer,C],[B,outer,D],[b,inner,d],[b,inner,c]]];
   for(let [P,Q,R,S] of edges){
     // At the connecting corridor, leave the opening clear at floor height.
     if(Math.abs(y-12.23)<.02&&Math.abs(P[2]-Q[2])<1e-7&&((Math.abs(S[2]-9)<.01&&P[2]>9)||(Math.abs(S[2]-21)<.01&&P[2]<21))&&a<-24.8&&b>-21.2){
       const lerp=(u,v,t)=>u.map((k,i)=>k+(v[i]-k)*t),at=(u,v,x)=>lerp(u,v,(x-u[0])/(v[0]-u[0]));
       for(let [l,r] of [[A,-24.85],[-21.15,B]]){let x0=P[0]<Q[0]?l:r,x1=P[0]<Q[0]?r:l;
         let pp=at(P,Q,x0),qq=at(P,Q,x1),ss=at(S,R,clamp(x0,a,b)),rr=at(S,R,clamp(x1,a,b));quad(pp,qq,rr,ss,roofTile);roofPatch78(pp,qq,rr,ss,roofTile);}
     }else{quad(P,Q,R,S,roofTile);roofPatch78(P,Q,R,S,roofTile);}
   }
   for(let x=a+.45;x<b-.2;x+=1.1)for(let z of [c,d]){cube(x,z+(z===c?-.26:.26),.14,.59,.14,y-.34,frame);cube(x,z,.16,.20,.25,y-.47,frame);}
   for(let z=c+.45;z<d-.2;z+=1.1)for(let x of [a,b])cube(x+(x===a?-.26:.26),z,.59,.14,.14,y-.34,frame);
 }
 function building58(lot,opts={}){let {a,b,c,d,y,n,name}=lot,mid=(a+b)/2,mz=(c+d)/2,H=3.3;
   for(let i=0;i<n;i++){let Y=y+i*H;for(let zz of [c,d])facade58('z',zz,a,b,Y,H,(i===0||(name==='大型旅館・別館'&&i===2&&zz===d)||(name==='大型旅館・本館'&&i===1&&zz===c))?[mid]:[],opts.style);for(let xx of [a,b])facade58('x',xx,c,d,Y,H,i===0&&!(opts.shop&&xx===a)?[mz]:[],opts.style);
     if(i>0){eaves59(a,b,c,d,Y-.07,.70);}
   }
   roof59(a,b,c,d,y+n*H,opts.rise??(n>1?1.65:1.2),name.includes('神社')?1.03:.83);
   if(n===1&&!name.includes('神社'))eaves59(a,b,c,d,y+2.83,.61);buildings58.push({name,a,b,c,d,y,n});
 }
 for(let q of lots){if(q.name.includes('露天風呂')||q.name.includes('神社'))continue;building58(q,{rise:q.name==='そば屋'?1.15:q.name==='土産物店'?2.55:q.name==='商店・食事処'?1.35:q.n>1?2.10:1.85,style:q.name==='そば屋'?'shopDark':q.name==='商店・食事処'||q.name==='土産物店'?'market':q.name.includes('温泉施設')?'bath':'ryokan',shop:['そば屋','土産物店','まんじゅう店','射的場'].includes(q.name)});}
 // Facade-specific accents: soba indigo noren, souvenir display lattices, bathhouse blue noren.
 for(let [x,z,y,co] of [[-29.5,-18,0,[.20,.31,.47]],[13,-18,0,[.49,.25,.17]],[27,-26,0,[.22,.40,.57]]]){let side=z===-26?1:1;for(let i=-1;i<=1;i++)cube(x+i*.85,z+.19,.79,.045,.37,y+2.24,co);beam66([x-1.36,y+2.65,z+.20],[x+1.36,y+2.65,z+.20],.055,frame);}
 // Rev66: raised enclosed skywalk; load-bearing side beams and columns at the ends, not on the hill.
 const linkY=12.3;
 for(let x of [-24.53,-21.47]){
   block(x,15,.20,12,.84,linkY,timber,'ryokanLinkWall66');
   cube(x,15,.28,12,.11,linkY+.84,frame);
   for(let z=9.3;z<21;z+=1.9)block(x,z,.22,.22,2.58,linkY,frame,'ryokanLinkPost66');
   for(let z=9.65;z<20.8;z+=.55)cube(x,z,.075,.065,1.26,linkY+.95,frame);
   block(x,15,.20,12,.31,linkY+2.27,frame,'ryokanLinkBeam66');
   block(x,15,.28,12,.26,linkY-.50,frame,'ryokanLinkGirder66');
 }
 // Supports on the two level approaches only; full width of the uphill road remains between them.
 for(let [z,base] of [[10.0,5.7],[20.65,9]])for(let x of [-24.48,-21.52]){
   block(x,z,.48,.48,linkY-.24-base,base,stone,'ryokanLinkSupport66');
   cube(x,z,.66,.66,.22,base,frame);
 }
 for(let sign of [-1,1]){
   let P=[-23+sign*1.96,linkY+2.60,9],Q=[-23+sign*1.96,linkY+2.60,21],R=[-23,linkY+3.23,21],S=[-23,linkY+3.23,9];
   quad(P,Q,R,S,roofTile);roofPatch78(P,Q,R,S,roofTile);
 }
 cube(-23,15,.24,12,.14,linkY+3.23,roofEdge);
 block(-23,15,3.30,12,.12,linkY+2.58,frame,'ryokanLinkCeiling66');
 // Rev75: no isolated divider fragments next to stair arrivals.
 // Lower bath yard, two open approaches; same walk-in bath layout.
 for(let x of [20,34]){block(x,-21,.24,6,2.10,0,timber,'bathFence58');for(let z=-23.8;z<-18;z+=.38)cube(x,z,.29,.055,2.1,0,frame);cube(x,-21,.36,6,.12,2.1,frame);}
 for(let z of [-24,-18])for(let [a,b] of [[20,25.2],[28.8,34]]){block((a+b)/2,z,b-a,.24,2.10,0,timber,'bathFence58');for(let x=a+.15;x<b;x+=.38)cube(x,z,.055,.29,2.10,0,frame);cube((a+b)/2,z,b-a,.36,.12,2.1,frame);}
 // Upper shrine: main doorway faces west toward the river and bridge.
 const shrineY70=4.5, shrineGold70=[.79,.61,.24];
 floor(24.8,27,21.6,13.5,pave,4.512);
 floor(20.0,27,12,3.2,[.32,.33,.34],4.525);

 let sh=lots.find(q=>q.name==='神社・拝殿');
 for(let z of [sh.c,sh.d])facade58('z',z,sh.a,sh.b,4.5,3.3,[30.5]);
 for(let x of [sh.a,sh.b])facade58('x',x,sh.c,sh.d,4.5,3.3,[27]);
 roof59(sh.a,sh.b,sh.c,sh.d,7.8,2.55,1.15);buildings58.push(sh);
 // Deep roof over the worship veranda; structural posts flank, not obstruct, the entrance.
 slab(23.75,26,24.6,29.4,4.5,timber,.14,'shrineVeranda70');floor(24.875,27,2.25,4.8,timber,4.545);
 for(let z of [24.75,29.25]){block(24,z,.32,.32,3.02,4.5,red,'shrinePost70');cube(24,z,.46,.46,.14,4.5,stone);cube(24,z,.42,.42,.14,7.38,shrineGold70);}
 block(24,27,.32,4.85,.25,7.4,red,'shrineBeam70');
 // Separate shallow canopy, joins the existing wall below the roof.
 for(let e of [-1,1]){let P=[23.35,7.60,27+e*2.75],Q=[26.05,7.60,27+e*2.75],R=[26.05,8.42,27],S=[23.35,8.42,27];quad(P,Q,R,S,roofTile);roofPatch78(P,Q,R,S,roofTile);}
 cube(24.7,27,2.85,.24,.13,8.42,roofEdge);
 // Shimenawa and plaque above the entry, clear of player headroom.
 beam66([24,7.22,25.2],[24,7.03,27],.075,[.66,.52,.31]);beam66([24,7.03,27],[24,7.22,28.8],.075,[.66,.52,.31]);
 for(let z of [25.9,27,28.1])cube(24,z,.055,.14,.19,6.88,paper);
 building58(lots.find(q=>q.name==='神社・社務所'),{rise:1.1});
 function gate70(x,z,y,scale=1){let p=1.85*scale;for(let e of [-1,1]){block(x,z+e*p,.42*scale,.42*scale,3.3*scale,y,red,'shrineGate70');cube(x,z+e*p,.62*scale,.62*scale,.22,y,roofEdge);}block(x,z,.40,4.5*scale,.24,y+2.52*scale,red,'shrineGate70');block(x,z,.56,5.2*scale,.29,y+3.13*scale,red,'shrineGate70');cube(x,z,.68,5.5*scale,.14,y+3.42*scale,roofEdge);cube(x,z,.12,.60,.52,y+2.76*scale,shrineGold70);}
 gate70(14.4,27,4.5,1.12);gate70(21.9,27,4.5,.92);
 // Shrine-side fixtures anchored to real terrain, outside both entrances and main path.
 function stoneLantern70(x,z){block(x,z,.75,.75,.20,4.5,stone,'shrineLantern70');block(x,z,.32,.32,1.05,4.7,stone,'shrineLantern70');cube(x,z,.65,.65,.14,5.75,stone);cube(x,z,.40,.40,.38,5.89,shrineGold70);for(let e of [-1,1])for(let f of [-1,1])cube(x+e*.21,z+f*.21,.095,.095,.41,5.89,stone);cube(x,z,.82,.82,.15,6.29,stone);cube(x,z,.42,.42,.17,6.44,stone);}
 for(let x of [16.6,20,23.1])for(let z of [24.6,29.45])stoneLantern70(x,z);
 // Chozuya, a roofed water basin set to the side of the approach.
 block(18.6,22.7,2.2,1.3,.74,4.5,stone,'chozuya70');floor(18.6,22.7,1.78,.9,[.30,.53,.56],5.255);for(let x of [17.3,19.9])for(let z of [21.85,23.55])block(x,z,.17,.17,2.45,4.5,frame,'chozuyaPost70');roof59(17.18,20.02,21.72,23.68,6.95,.52,.24);
 // River boats: moored on flat water, never under the bridges or over the bank.
 const boats70=[];
 function riverBoat70(x,z,y,len,w,covered){const hull=[.40,.25,.15],edge=[.25,.16,.10],deck=[.62,.43,.26];let slices=16;
   const width=u=>w/2*Math.pow(Math.max(0,Math.sin(Math.PI*u)),.55);
   for(let i=0;i<slices;i++){let u=i/slices,v=(i+1)/slices,A=z+(u-.5)*len,B=z+(v-.5)*len,wa=width(u),wb=width(v),m=(u+v)/2;
     quad([x-wa,y+.13,A],[x+wa,y+.13,A],[x+wb,y+.13,B],[x-wb,y+.13,B],deck);
     for(let e of [-1,1]){quad([x+e*wa*.65,y-.31,A],[x+e*wb*.65,y-.31,B],[x+e*wb,y+.13,B],[x+e*wa,y+.13,A],hull);beam66([x+e*wa,y+.29,A],[x+e*wb,y+.29,B],.075,edge);}
     let W=2*width(m);st.walls.push([x,(A+B)/2,W,y+.13,B-A,y-.31,hull,'riverBoat70']);
   }
   for(let zz of [z-len*.23,z+len*.23])cube(x,zz,w*.74,.26,.13,y+.13,edge);
   if(covered){for(let e of [-1,1])for(let f of [-1,1])block(x+e*w*.36,z+f*len*.18,.095,.095,1.24,y+.13,edge,'riverBoatPost70');let A=z-len*.23,B=z+len*.23;for(let e of [-1,1]){quad([x+e*w*.55,y+1.37,A],[x+e*w*.55,y+1.37,B],[x,y+1.62,B],[x,y+1.62,A],[.37,.29,.20]);beam66([x+e*w*.55,y+1.37,A],[x+e*w*.55,y+1.37,B],.055,edge);}}
   boats70.push({x,z,y,len,w,covered});
 }
 riverBoat70(-1.65,-19.2,-3,4.2,1.65,true);riverBoat70(1.6,9.0,-1,3.8,1.6,false);riverBoat70(-1.65,32.2,1.5,3.6,1.65,true);
 st.boats70=boats70;
 // Rev60: outdoor street furnishings. Keep entrances and the central bridge lane open.
 const outdoor60=[], skipped60=[];
 const cedar60=[.43,.28,.17], dark60=[.26,.18,.13], granite60=[.58,.56,.51], leaf60=[.36,.49,.25], gold60=[.94,.74,.39], red60=[.64,.19,.11];
 function place60(name,x,z,w,d,y,h,build){
   const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2;
   const groundOK=(x>0?rightTiers:x>-10?rightTiers:tiers).some(([lo,hi,Y])=>Math.abs(Y-y)<.001&&c>=lo+.04&&e<=hi-.04)&& (a>=4.15||b<=-4.15)&&a>=-37.7&&b<=37.7;
   const coll=st.walls.some(q=>q[3]>y+.02&&(q[5]||0)<y+h-.01&&Math.abs(q[0]-x)<(q[2]+w)/2+.20&&Math.abs(q[1]-z)<(q[4]+d)/2+.20);
   const door=doors58.some(q=>Math.abs(q.y-y)<.15&&(q.axis==='x'?Math.abs(q.fixed-x)<w/2+2.4&&e>q.l-.6&&c<q.r+.6:Math.abs(q.fixed-z)<d/2+2.4&&b>q.l-.6&&a<q.r+.6));
   const bridgeApproach=bridges.some(q=>Math.abs(q.y-y)<.1&&Math.abs(x)<8+w/2&&Math.abs(z-q.z)<(q.w+d)/2+.6);
   if(!groundOK||coll||door||bridgeApproach){skipped60.push({name,x,z,groundOK,coll,door,bridgeApproach});return;}
   build();outdoor60.push({name,x,z,w,d,y,h});
 }
 function lantern60(x,z,y){block(x,z,.26,.26,.22,y,granite60,'streetLamp60');block(x,z,.14,.14,1.65,y+.22,dark60,'streetLamp60');cube(x,z,.44,.44,.08,y+1.87,cedar60);cube(x,z,.34,.34,.42,y+1.95,gold60);for(let e of [-1,1])for(let f of [-1,1])cube(x+e*.15,z+f*.15,.045,.045,.44,y+1.94,dark60);cube(x,z,.53,.53,.11,y+2.37,dark60);cube(x,z,.34,.34,.11,y+2.48,dark60);}
 function planter60(x,z,w,d,y){block(x,z,w,d,.62,y,granite60,'streetPlanter60');cube(x,z,w+.08,d+.08,.09,y+.62,[.74,.71,.63]);cube(x,z,w-.16,d-.16,.06,y+.71,dark60);for(let i=0;i<Math.max(2,Math.floor(w/.6));i++){let n=Math.max(2,Math.floor(w/.6));ball(x+(i+.5-n/2)*w/n,y+.91,z,Math.min(.44,w/n*.52),.27,d*.36,leaf60);}}
 function seat60(x,z,y){block(x,z,1.8,.52,.12,y+.35,cedar60,'streetBench60');for(let e of [-1,1])block(x+e*.65,z,.14,.40,.35,y,dark60,'streetBench60');cube(x,z+.22,1.8,.10,.43,y+.47,cedar60);}
 function pavilion60(x,z,y){for(let e of [-1,1])for(let f of [-1,1])block(x+e*1.32,z+f*1.07,.20,.20,2.62,y,dark60,'streetShelter60');roof59(x-1.48,x+1.48,z-1.23,z+1.23,y+2.62,.70,.25);seat60(x,z+.65,y);}
 function stall60(x,z,y){block(x,z+.60,2.65,.60,1.08,y,cedar60,'streetStall60');cube(x,z+.60,2.81,.76,.12,y+1.08,[.68,.48,.27]);for(let e of [-1,1])for(let f of [-1,1])block(x+e*1.22,z+f*.9,.14,.14,2.45,y,dark60,'streetStall60');roof59(x-1.3,x+1.3,z-1,z+1,y+2.45,.55,.22);for(let e of [-1,0,1])cube(x+e*.83,z-.93,.73,.055,.46,y+1.88,red60);for(let i=0;i<4;i++)cube(x-.9+i*.6,z+.57,.34,.34,.28,y+1.20,[.76,.64,.44]);}
 function garden60(x,z,y){planter60(x,z,2.1,2.1,y);block(x,z,.28,.28,1.7,y+.77,cedar60,'streetTree60');ball(x,y+2.9,z,1.0,.82,1.0,[.89,.54,.64]);for(let e of [-1,1])ball(x+e*.55,y+2.65,z+.18,.64,.58,.64,[.94,.65,.73]);}

 // Rev73: varied traditional facilities. Reserved footprints use place60 to check doors and solid geometry.
 const additions73=[];
 function put73(name,x,z,w,d,y,h,fn){let n=outdoor60.length;place60(name,x,z,w,d,y,h,fn);if(outdoor60.length>n){additions73.push({name,x,z,y,w,d});zone(name,x,z,w,d,y+1.1);return true;}return false;}
 function gable73(a,b,c,d,y,rise,col,kind='roof73'){
   const m=(c+d)/2;for(let e of [c,d]){let P=[a,y,e],Q=[b,y,e],R=[b,y+rise,m],S=[a,y+rise,m];quad(P,Q,R,S,col);roofPatch78(P,Q,R,S,col);if(col===roofTile)tileStrip59(P,Q,R,S,Math.max(3,Math.ceil((b-a)/.8)),2);}
   for(let x of [a,b])tri([x,y,c],[x,y+rise,m],[x,y,d],col);
   // roofPatch78 supplies collision and walkable surfaces.
   cube((a+b)/2,m,b-a,.13,.12,y+rise,frame);
 }
 function thatch73(a,b,c,d,y,rise){let m=(c+d)/2;gable73(a,b,c,d,y,rise,[.38,.32,.20],'thatch73');if(render)for(let j=1;j<5;j++){let f=j/5;for(let e of [c,d]){let z=e+(m-e)*f;beam66([a,y+rise*f+.028,z],[b,y+rise*f+.028,z],.035,[.30,.26,.17]);}}}
 // Kura: white plaster, black lower wall, compact gable and broad open doorway.
 put73('土蔵',-18,-27,7.3,6.6,0,5,()=>{
   let a=-21.4,b=-14.6,c=-30,d=-24,y=0,white=[.82,.81,.76],black=[.20,.22,.23];
   for(let z of [c,d]){for(let [l,r] of [[a,-19.2],[-16.8,b]]){block((l+r)/2,z,r-l,.28,3.2,y,white,'kura73');block((l+r)/2,z,r-l,.31,1.25,y,black,'kura73');}block(-18,z,2.4,.28,.84,2.36,white,'kura73');cube(-18,z,2.65,.32,.12,2.35,frame);}
   for(let x of [a,b]){block(x,-27,.28,6,3.2,y,white,'kura73');block(x,-27,.31,6,1.25,y,black,'kura73');for(let z=c+.5;z<d-.2;z+=1.1){beam66([x+(x===a?-.17:.17),.10,z-.35],[x+(x===a?-.17:.17),1.16,z+.35],.025,white);beam66([x+(x===a?-.17:.17),.10,z+.35],[x+(x===a?-.17:.17),1.16,z-.35],.025,white);}}
   gable73(a-.38,b+.38,c-.35,d+.35,3.2,1.05,roofTile);for(let x of [-20.2,-15.8])block(x,-27,1.05,1.8,1.62,0,wood,'kuraShelf73');
 });
 // Open footbath. Seats double as low cover, no barrier in the surrounding path.
 put73('足湯',-19,-19.5,5.1,3.1,0,3.1,()=>{
   let x=-19,z=-19.5;basin(x-1.65,x+1.65,z-.55,z+.55,0,'足湯');for(let e of [-1,1]){block(x,z+e*1.03,3.65,.52,.47,0,timber,'footbathSeat73');for(let f of [-1,1])block(x+e*2.1,z+f*1.2,.17,.17,2.35,0,frame,'footbathPost73');}gable73(x-2.4,x+2.4,z-1.5,z+1.5,2.35,.62,roofTile);
 });
 // Kaguraden: open stage to one side of the main approach, without crowding the torii.
 put73('神楽殿',12.9,21.9,4.9,3.4,4.5,4.4,()=>{
   let x=12.9,z=21.9,y=4.5;block(x,z,4.35,2.75,.18,y,timber,'kaguraStage73');for(let e of [-1,1])for(let f of [-1,1])block(x+e*2.0,z+f*1.2,.22,.22,2.7,y+.18,red,'kaguraPost73');block(x,z-1.2,4.1,.20,2.45,y+.18,timber,'kaguraBack73');gable73(x-2.42,x+2.42,z-1.63,z+1.63,y+2.88,.92,roofTile);beam66([x-1.95,y+2.61,z+1.2],[x+1.95,y+2.61,z+1.2],.12,red);for(let i=0;i<5;i++)cube(x-1.55+i*.77,z+1.2,.11,.08,.26,y+2.18,paper);
 });
 // Low-poly trees: trunks have solid collision; canopy never blocks walking.
 function pine73(x,z,y){block(x,z,.28,.28,2.55,y,wood,'pineTrunk73');for(let [dx,dz,h,w] of [[-.4,.1,2.05,1.05],[.43,-.15,2.65,.9],[.1,.12,3.2,.72]]){beam66([x,y+h-.45,z],[x+dx,y+h,z+dz],.08,wood);ball(x+dx,y+h,z+dz,w,.38,w*.78,[.24,.36,.22]);}}
 function maple73(x,z,y){block(x,z,.25,.25,2.15,y,wood,'mapleTrunk73');for(let [dx,dz,h] of [[0,0,2.55],[-.55,.22,2.35],[.55,-.22,2.43]])ball(x+dx,y+h,z+dz,.72,.55,.71,[.62,.29,.12]);}
 function bamboo74(x,z,y){for(let i=0;i<8;i++){let X=x+(.65*Math.sin(i*2.4)),Z=z+.65*Math.cos(i*2.4),H=2.9+.18*(i%5);block(X,Z,.075,.075,H,y,[.30,.44,.21],'bamboo73');for(let k=1;k<3;k++)cube(X,Z,.10,.10,.038,y+H*k/3,[.40,.51,.25]);ball(X,y+H,Z,.34,.35,.23,[.33,.45,.23]);}}
 // Interior pieces are deliberately limited to known free floor areas; use collision checks.
 function furniture73(x,z,w,d,y,h,col,kind='furniture73'){
   let hit=st.walls.some(q=>q[3]>y+.03&&(q[5]||0)<y+h+.015&&Math.abs(q[0]-x)<(q[2]+w)/2+.25&&Math.abs(q[1]-z)<(q[4]+d)/2+.25);
   if(hit)return false;block(x,z,w,d,h,y,col,kind);return true;
 }
 // Rev75: rooms occupy unused corner bays, not the stair voids or the central corridor.
 const rooms75=[];
 function tatami75(a,b,c,d,y){let nx=Math.max(1,Math.round((b-a)/1.65)),nz=Math.max(1,Math.round((d-c)/.88)),w=(b-a)/nx,dep=(d-c)/nz;for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){let x=a+(i+.5)*w,z=c+(j+.5)*dep;floor(x,z,w-.035,dep-.035,(i+j)%2?[.56,.56,.35]:[.62,.61,.39],y+.018);floor(x,z-dep/2+.045,w-.04,.065,[.29,.36,.23],y+.021);}}
 function shoji75(x,z,w,d,y){block(x,z,w,d,2.24,y,paper,'shojiRoom75');cube(x,z,w+.025,d+.025,.09,y,frame);cube(x,z,w+.025,d+.025,.09,y+2.15,frame);if(w>d){for(let i=-1;i<=1;i++)cube(x+i*w*.29,z,.05,d+.035,2.24,y,frame);for(let h of [.72,1.44])cube(x,z,w,d+.035,.045,y+h,frame);}else{for(let i=-1;i<=1;i++)cube(x,z+i*d*.29,w+.035,.05,2.24,y,frame);for(let h of [.72,1.44])cube(x,z,w+.035,d,.045,y+h,frame);}}
 function room75(a,b,c,d,y,front,name){
   // Open front (at least 1.8m) plus open inner side, so players have two paths.
   const x=(a+b)/2,z=(c+d)/2,f=front>0?d:c;
   tatami75(a,b,c,d,y);
   for(let [l,r] of [[a,a+1.5],[b-1.5,b]])shoji75((l+r)/2,f,r-l,.11,y);
   // Low table offset toward the back, with cushions, leave front door and sides clear.
   const tz=z-front*.42;
   if(furniture73(x,tz,1.6,.72,y,.46,timber)){cube(x,tz,1.76,.84,.08,y+.46,wood);for(let e of [-1,1])cube(x+e*.54,tz+front*.88,.48,.48,.065,y+.02,[.48,.28,.20]);}
   let bx=x+(x<-23?-1.8:1.8);furniture73(bx,z-front*1.05,.62,.52,y,1.42,wood);
   rooms75.push({name,a,b,c,d,y,front});zone(name,x,z,b-a,d-c,y+1);
 }
 for(let [off,Y,name] of [[24,9,'本館'],[0,5.7,'別館']]){
   // ground floor: free corners opposite stairs; third floor: opposite upper stair voids.
   room75(-32,-26,4.35+off,7.25+off,Y,-1,name+'・和室');
   room75(-20,-14,-1.25+off,1.65+off,Y,1,name+'・和室');
   room75(-32,-26,-1.25+off,1.65+off,Y+6.6,1,name+'・和室');
   room75(-20,-14,4.35+off,7.25+off,Y+6.6,-1,name+'・和室');
   // Second floor central strip: seating islands outside the central through route, no tall partitions.
   for(let x of [-29,-17]){tatami75(x-1.75,x+1.75,2.45+off,3.55+off,Y+3.3);}
 }
 // Ground-floor shop counters and upstairs mats, far from all stairs and door centre lines.
 for(let [x,z,y] of [[-26.6,-28.6,0],[15.5,-28.4,0],[26.9,8.4,2],[32.6,-2.3,2]])furniture73(x,z,.72,1.4,y,1.48,timber);
 for(let [x,z,y] of [[-26.6,-27.8,3.3],[15.5,-27.8,3.3],[27,3,5.3]]){tatami75(x-1.1,x+1.1,z-1.45,z+1.45,y);if(furniture73(x,z,.65,1.1,y,.50,timber))cube(x,z,.76,1.24,.075,y+.5,wood);}
 st.rooms75=rooms75;
 // Rev78: distinct indoor destinations. Every solid furnishing has a supported footprint,
 // reserves the stair landings and door approach, and uses the existing static collision system.
 const interiors78=[], skipped78=[];
 function fit78(name,x,z,w,d,y,h,fn){
   const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2,margin=.22;
   const lot=lots.find(q=>a>q.a+.19&&b<q.b-.19&&c>q.c+.19&&e<q.d-.19&&y>=q.y-.001&&y<q.y+q.n*3.3-.01);
   if(!lot && name!=='土蔵・荷物棚')return false;
   const support=(X,Z)=>st.walls.some(q=>Math.abs(q[3]-y)<.002&&Math.abs(X-q[0])<=q[2]/2+.0001&&Math.abs(Z-q[1])<=q[4]/2+.0001);
   let reason='';
   for(let X of [a+.015,x,b-.015])for(let Z of [c+.015,z,e-.015])if(!support(X,Z))reason='floor';
   if(st.walls.some(q=>q[3]>y+.025&&(q[5]||0)<y+h-.01&&Math.abs(q[0]-x)<(q[2]+w)/2+margin&&Math.abs(q[1]-z)<(q[4]+d)/2+margin))reason='collision';
   if(doors58.some(q=>Math.abs(q.y-y)<.01&&(q.axis==='x'?Math.abs(q.fixed-x)<w/2+1.15&&e>q.l-.25&&c<q.r+.25:Math.abs(q.fixed-z)<d/2+1.15&&b>q.l-.25&&a<q.r+.25)))reason='door';
   if(flights.filter(f=>f.kind==='building').some(f=>{
     if(y<f.base-.01||y>f.base+f.rise+.01)return false;
     let L=Math.hypot(f.bx-f.ax,f.bz-f.az),dx=(f.bx-f.ax)/L,dz=(f.bz-f.az)/L;
     // Keep 1.25m of additional landing beyond each end and a margin along the flight.
     return Math.abs(x-(f.ax+f.bx)/2)<Math.abs(dx)*(L/2+1.25)+Math.abs(dz)*(f.w/2+.30)+w/2&&Math.abs(z-(f.az+f.bz)/2)<Math.abs(dz)*(L/2+1.25)+Math.abs(dx)*(f.w/2+.30)+d/2;
   }))reason='stairs';
   if(reason){skipped78.push({name,x,z,y,reason});return false;}
   fn();interiors78.push({name,x,z,w,d,y,h});return true;
 }
 const tat78=[.57,.56,.36],lacquer78=[.31,.20,.13],cloth78=[.43,.22,.18];
 function table78(name,x,z,y,w=1.5,d=.78){return fit78(name,x,z,w+.12,d+.12,y,.65,()=>{
   for(let e of [-1,1])for(let f of [-1,1])block(x+e*(w/2-.16),z+f*(d/2-.12),.12,.12,.39,y,frame,'interior78');
   block(x,z,w,d,.10,y+.39,timber,'interior78');
   for(let e of [-1,1]){cube(x+e*w*.24,z,.25,.21,.045,y+.49,cream);cube(x+e*w*.24,z+.13,.095,.095,.09,y+.49,lacquer78);}
 });}
 function counter78(name,x,z,y,w,d,h=1.05){return fit78(name,x,z,w+.12,d+.12,y,h+.15,()=>{
   block(x,z,w,d,h,y,wood,'interior78');cube(x,z,w+.12,d+.12,.09,y+h,timber);
   for(let i=1;i<Math.ceil(w/.55);i++)cube(x-w/2+i*w/Math.ceil(w/.55),z+d/2+.014,.028,.028,h-.15,y+.07,frame);
   cube(x-w*.27,z,.27,.23,.12,y+h+.09,paper);
 });}
 function shelf78(name,x,z,y,w,d,h=1.6,goods='box') {return fit78(name,x,z,w,d,y,h,()=>{
   // Solid back panel, shelves and upright sides: same collision footprint as display cabinet.
   block(x,z,w,d,h,y,wood,'interior78');
   const alongX=w>=d, span=alongX?w:d, face=alongX?z-d/2-.018:x-w/2-.018;
   for(let k=0;k<3;k++){let Y=y+.15+k*(h-.22)/3;cube(alongX?x:face,alongX?face:z,alongX?span-.09:.07,alongX?.07:span-.09,.065,Y,frame);let n=Math.max(2,Math.floor(span/.32));for(let i=0;i<n;i++){let off=(i+.5-n/2)*(span-.12)/n,wide=Math.min(.22,span/n*.75);cube(alongX?x+off:face-.021,alongX?face-.021:z+off,alongX?wide:.05,alongX?.05:wide,goods==='basket'?.23:.17,Y+.07,(i+k)%3===0?paper:(i+k)%3===1?cloth78:[.62,.46,.28]);}}
   cube(x,z,w+.025,d+.025,.06,y+h-.06,frame);
 });}
 function mat78(a,b,c,d,y){
   // Decorate only supported sections of actual floor. Do not bridge stair holes with mats.
   let ok=true;for(let x of [a+.02,(a+b)/2,b-.02])for(let z of [c+.02,(c+d)/2,d-.02])if(!st.walls.some(q=>Math.abs(q[3]-y)<.002&&Math.abs(x-q[0])<=q[2]/2&&Math.abs(z-q[1])<=q[4]/2))ok=false;
   if(ok)tatami75(a,b,c,d,y+.003);return ok;
 }
 // The two inns share the same footprint, but have different purposes and furnishings.
 counter78('本館1F・受付',-27.5,22.0,9,2.25,.56,1.02);
 shelf78('本館1F・帳場収納',-18.1,32.0,9,2.7,.46,1.55);
 counter78('別館1F・売店',-27.5,-2.0,5.7,2.25,.56,1.02);
 shelf78('別館1F・土産棚',-18.1,8.0,5.7,2.7,.46,1.55);
 // Second floors: wall-side cupboards; the main horizontal corridor and both stair exits stay clear.
 for(let [off,Y,name] of [[24,12.3,'本館'],[0,9,'別館']]){
   shelf78(name+'2F・客室収納',-18,off-2.15,Y,2.6,.50,1.55);
   shelf78(name+'2F・リネン棚',-28,off+8.1,Y,2.5,.50,1.45,'basket');
 }
 // Main third floor has a small tatami hall in the central bay; annex third floor keeps its skywalk approach open.
 mat78(-25.5,-20.5,25.9,28.1,15.6);
 if(mat78(-24.1,-21.9,28.3,32.0,15.6))table78('本館3F・畳の大広間',-22.1,30.3,15.6,1.25,.78);
 mat78(-24.0,-22.0,22.1,25.7,15.6);table78('本館3F・展望休憩席',-23.9,23.6,15.6,1.25,.78);
 mat78(-25.5,-20.5,1.9,4.1,12.3);
 if(mat78(-24.1,-21.9,-2.1,1.55,12.3))table78('別館3F・食事席',-23.9,-.7,12.3,1.25,.78);
 // Keep the skywalk's full approach (x=-23, z=9) clear on annex 3F.
 shelf78('別館3F・配膳棚',-17.0,7.9,12.3,2.4,.45,1.45);
 // Store interiors: shelves arranged along walls rather than across the stair lane.
 counter78('そば屋・厨房',-26.1,-26.95,0,.58,1.25,1.05);
 table78('そば屋・座敷',-27.4,-21.6,3.3,1.30,.78);
 shelf78('そば屋・食器棚',-26.0,-21.9,0,.58,1.5,1.65);
 shelf78('土産物店・陳列棚',15.95,-26.95,0,.50,1.25,1.65);
 shelf78('土産物店・商品棚',15.95,-21.9,0,.50,1.4,1.65);
 counter78('土産物店・会計台',14.5,-20.0,0,1.45,.58,.97);
 shelf78('土産物店2F・収納',15.9,-25.9,3.3,.50,2.0,1.55);
 // The larger restaurant has clear north/south door approaches and two independent stairs.
 counter78('食事処・厨房',30.5,-2.9,2,2.0,.62,1.05);
 table78('食事処・座敷',26.9,6.4,2,1.45,.8);
 table78('食事処2F・食卓',25.9,-2.45,5.3,1.45,.8);
 table78('食事処2F・食卓',26.0,8.6,5.3,1.45,.8);
 // Changing room: basket storage and benches, all four door centre lines remain free.
 shelf78('脱衣所・籠棚',23.0,-30.25,0,2.5,.66,1.72,'basket');
 shelf78('脱衣所・籠棚',31.0,-26.75,0,2.5,.66,1.72,'basket');
 for(let [x,z] of [[22.7,-26.75],[31.3,-30.25]])fit78('脱衣所・腰掛け',x,z,2.25,.55,0,.52,()=>{
   block(x,z,2.2,.5,.12,.39,timber,'interior78');for(let e of [-1,1])block(x+e*.83,z,.13,.42,.39,0,frame,'interior78');
 });
 // Worship hall: altar at the corner, not blocking any of its four exits.
 fit78('拝殿・祭壇',33.2,29.7,2.0,.8,4.5,1.55,()=>{
   block(33.2,29.7,1.92,.72,1.12,4.5,wood,'interior78');cube(33.2,29.7,2.0,.8,.10,5.62,shrineGold70);for(let e of [-1,1]){cube(33.2+e*.62,29.7,.16,.16,.32,5.72,paper);cube(33.2+e*.62,29.7,.22,.22,.07,5.70,frame);}cube(33.2,29.7,.55,.23,.42,5.72,red);
 });
 fit78('拝殿・賽銭箱',28.0,24.1,1.8,.78,4.5,.95,()=>{
   block(28.0,24.1,1.68,.71,.82,4.5,wood,'interior78');for(let i=0;i<7;i++)cube(27.31+i*.23,24.1,.13,.73,.075,5.32,frame);
 });
 // Kura storage: existing shelves remain; add crates toward the corners, keep the straight through aisle.
 shelf78('土蔵・荷物棚',-20.35,-29.05,0,1.25,.62,1.46);
 shelf78('土蔵・荷物棚',-15.65,-24.95,0,1.25,.62,1.46);
 st.interiors78=interiors78;st.skipped78=skipped78;

 for(let [c,d,y] of rightTiers)for(let e of [-1,1])floor(e*4.22,(c+d)/2,.13,d-c-.08,[.23,.24,.25],y+.006);
 st.additions73=additions73;
 for(let [x,z,y] of [[-5,-32,0],[7,-32,0],[7,-17,0],[-5,-2,2],[7,10,2],[-5,22,4.5],[7,33,4.5]])place60('石台行灯',x,z,.58,.58,y,2.6,()=>lantern60(x,z,y));

 for(let [x,z,y] of [[-8,-21.5,0],[17.6,4,2],[-36,-25,0],[-36,4,5.7]])place60('木製ベンチ',x,z,1.9,.65,y,.95,()=>seat60(x,z,y));
 for(let [x,z,y] of [[13.2,31.8,4.5],[-23,-33,0]])place60('瓦屋根の休憩所',x,z,3.5,3.1,y,3.5,()=>pavilion60(x,z,y));
 for(let [x,z,y] of [[-9,-32.5,0],[-36,32,9]])place60('和風屋台',x,z,3.1,2.5,y,3.2,()=>stall60(x,z,y));
 // Bridge decorations hug the rail. Stagger solid wooden flower boxes so the middle remains unobstructed.
 for(let q of bridges){const h=x=>q.y+q.rise*Math.sin(Math.PI*(x+4)/8);
   for(let e of [-1,1])for(let x of [-3.89,3.89]){let z=q.z+e*(q.w/2-.15),Y=h(x)+1.215;cube(x,z,.33,.33,.065,Y,dark60);cube(x,z,.24,.24,.30,Y+.065,gold60);for(let a of [-1,1])for(let b of [-1,1])cube(x+a*.115,z+b*.115,.035,.035,.30,Y+.065,dark60);cube(x,z,.39,.39,.11,Y+.365,dark60);}

 }
 // One purpose-built hillside tea stall, on the level terrace and facing the stair landing.
 // The remaining terraces are open and serve as structural cover and circulation space.
 {
   const x=16.7,z=-9.5,y=1;
   block(x-1.10,z,.58,1.65,1.05,y,cedar60,'mountainTea67');
   cube(x-1.10,z,.70,1.78,.12,y+1.05,wood);
   for(let xx of [x-1.24,x+1.24])for(let zz of [z-.88,z+.88])block(xx,zz,.14,.14,2.35,y,dark60,'mountainTea67');
   thatch73(x-1.48,x+1.48,z-1.15,z+1.15,y+2.35,1.02);
   for(let zz of [z-.5,z,z+.5])cube(x+1.25,zz,.06,.44,.36,y+1.91,red60);
 }
 // Rev74: landscaping only in verified level pockets, not on stairs or entrances.
 const plants74=[];
 function plant74(name,x,z,y,w,d,h,fn){
   const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2;
   if(Math.abs(x)<10||a<-37.8||b>37.8||c<-34.8||e>34.8)return false;
   // Require the entire bed to be backed by same-level structural terrain.
   for(let X of [a+.03,x,b-.03])for(let Z of [c+.03,z,e-.03]){
     if(!st.walls.some(q=>q[7]==='onsenGround55'&&Math.abs(q[3]-y)<.002&&Math.abs(X-q[0])<=q[2]/2&&Math.abs(Z-q[1])<=q[4]/2))return false;
   }
   if(st.ramps.some(r=>{let dx=r.bx-r.ax,dz=r.bz-r.az,L=r.length;return y>=r.base-.15&&y<=r.base+r.rise+.15&&Math.abs(x-(r.ax+r.bx)/2)<Math.abs(dx)/2+(Math.abs(dz)/L)*r.width/2+w/2+.45&&Math.abs(z-(r.az+r.bz)/2)<Math.abs(dz)/2+(Math.abs(dx)/L)*r.width/2+d/2+.45;}))return false;
   if(lots.some(q=>q.y<=y+h&&q.y+q.n*3.3>=y&&a<q.b+.55&&b>q.a-.55&&c<q.d+.55&&e>q.c-.55))return false;
   // Preserve the shrine's central avenue and the river-side through roads.
   if(x>10&&x<26&&Math.abs(z-27)<2.5+d/2)return false;
   if(plants74.some(p=>Math.abs(p.x-x)<(p.w+w)/2+.55&&Math.abs(p.z-z)<(p.d+d)/2+.55))return false;
   let n=outdoor60.length;
   place60(name,x,z,w,d,y,h,()=>{
     floor(x,z,w*.76,d*.76,[.27,.32,.23],y+.009);
     fn(x,z,y);
   });
   if(outdoor60.length===n)return false;
   plants74.push({name,x,z,y,w,d,h});return true;
 }
 function choosePlant74(name,candidates,w,d,h,fn){for(let [x,z,y] of candidates)if(plant74(name,x,z,y,w,d,h,fn))return;}
 // Each group has a purpose: shrine garden, inn-side green pockets, lower town corner.
 choosePlant74('松・神社庭園',[[10.6,32.7,4.5],[11.3,31.9,4.5],[23.6,33.3,4.5],[15.5,33.5,4.5]],3.0,2.3,3.7,pine73);
 choosePlant74('松・旅館脇', [[-36.4,23.5,9],[-36.4,30.5,9],[-36.4,6.8,5.7]],2.0,1.7,3.4,(x,z,y)=>{block(x,z,.25,.25,2.4,y,wood,'pineTrunk73');for(let [dx,dz,H,W] of [[-.23,.08,1.95,.70],[.24,-.1,2.48,.65],[.04,.05,2.95,.55]]){beam66([x,y+H-.35,z],[x+dx,y+H,z+dz],.07,wood);ball(x+dx,y+H,z+dz,W,.31,W*.78,[.24,.36,.22]);}});
 choosePlant74('紅葉・中段の路地',[[17.8,10.4,2],[17.8,-1.2,2],[36.2,7.8,2]],2.8,2.4,3.2,maple73);
 choosePlant74('紅葉・下段の街角', [[-12.3,-33.1,0],[-12.8,-31.5,0],[36.2,-32.5,0]],2.8,2.4,3.2,maple73);
 choosePlant74('紅葉・温泉施設脇',[[36.2,-32.5,0],[36.2,-19.7,0],[18.4,-33,0]],2.8,2.4,3.2,maple73);
 choosePlant74('竹林・下段外周', [[-36.3,-33.3,0],[-36.3,-16.6,0],[-36.3,-22,0]],2.0,2.1,4.4,bamboo74);
 choosePlant74('竹林・上段外周', [[36.5,33.4,4.5],[36.5,21.5,4.5],[10.9,33.6,4.5],[-36.4,32.8,9]],2.0,2.1,4.4,bamboo74);
 st.plants74=plants74;
 const props75=[];
 function prop75(name,x,z,w,d,y,h,fn){
   if(Math.abs(x)<10||st.ramps.some(r=>{let dx=r.bx-r.ax,dz=r.bz-r.az,L=r.length;return y>=r.base-.1&&y<=r.base+r.rise+.1&&Math.abs(x-(r.ax+r.bx)/2)<Math.abs(dx)/2+Math.abs(dz)/L*r.width/2+w/2+.85&&Math.abs(z-(r.az+r.bz)/2)<Math.abs(dz)/2+Math.abs(dx)/L*r.width/2+d/2+.85;}))return;
   let n=outdoor60.length;place60(name,x,z,w,d,y,h,fn);if(outdoor60.length>n)props75.push({name,x,z,w,d,y,h});
 }
 function barrel75(x,z,y){block(x,z,.65,.65,.86,y,timber,'barrel75');for(let h of [.18,.65])cube(x,z,.71,.71,.065,y+h,frame);cube(x,z,.64,.64,.07,y+.86,wood);}
 function chest75(x,z,y){block(x,z,1.05,.72,.78,y,wood,'chest75');cube(x,z,1.11,.77,.095,y+.78,timber);for(let e of [-1,1])cube(x+e*.35,z,.075,.76,.84,y,frame);}
 for(let [x,z,y] of [[-24,-28.8,0],[-22.5,-29.6,0],[-14,-22.7,0],[18.4,-28.5,0],[-35.7,6.5,5.7],[18.2,6.9,2],[35.9,7.0,2],[35.6,25.5,4.5]])prop75('木樽',x,z,.8,.8,y,1,()=>barrel75(x,z,y));
 for(let [x,z,y] of [[-24,-16.6,0],[-15,-32.1,0],[18.5,-24.5,0],[-35.9,-1.4,5.7],[18.2,-2.4,2],[35.7,-2.4,2],[-35.7,28.9,9],[23.5,33.6,4.5]])prop75('木箱',x,z,1.2,.9,y,.95,()=>chest75(x,z,y));
 for(let [x,z,y] of [[-24,-34,0],[18.5,-33.2,0],[35.8,-30.4,0],[-35.9,2.4,5.7],[18.5,8.8,2],[-35.7,26.5,9],[23.8,21.8,4.5],[15.0,33.2,4.5]])prop75('石灯籠',x,z,.7,.7,y,2.6,()=>lantern60(x,z,y));
 for(let [x,z,y] of [[-14.3,-17.3,0],[18.4,-16.8,0],[-35.8,10.0,5.7],[18.3,0.3,2],[35.9,4.2,2],[-35.7,33.7,9],[14.4,30.8,4.5]])prop75('木製長椅子',x,z,1.9,.7,y,.95,()=>seat60(x,z,y));
 st.props75=props75;
 // Rev76: fill selected unused pockets with purposeful, low-poly fixtures.
 // Use actual level terrain, not a ramp or an unsupported overhang.
 const pockets76=[];
 function pocket76(name,x,z,w,d,y,h,build){
   let a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2;
   if(a<-37.7||b>37.7||c<-34.7||e>34.7||(a<4.15&&b>-4.15))return false;
   for(let X of [a+.015,x,b-.015])for(let Z of [c+.015,z,e-.015])if(!st.walls.some(q=>q[7]==='onsenGround55'&&Math.abs(q[3]-y)<.002&&Math.abs(X-q[0])<=q[2]/2&&Math.abs(Z-q[1])<=q[4]/2))return false;
   if(st.walls.some(q=>q[3]>y+.03&&(q[5]||0)<y+h-.01&&Math.abs(q[0]-x)<(q[2]+w)/2+.30&&Math.abs(q[1]-z)<(q[4]+d)/2+.30))return false;
   if(st.ramps.some(r=>{let dx=r.bx-r.ax,dz=r.bz-r.az,L=r.length;return y>=r.base-.1&&y<=r.base+r.rise+.1&&Math.abs(x-(r.ax+r.bx)/2)<Math.abs(dx)/2+Math.abs(dz)/L*r.width/2+w/2+.38&&Math.abs(z-(r.az+r.bz)/2)<Math.abs(dz)/2+Math.abs(dx)/L*r.width/2+d/2+.38;}))return false;
   if(doors58.some(q=>Math.abs(q.y-y)<.15&&(q.axis==='x'?Math.abs(q.fixed-x)<w/2+2.6&&e>q.l-.75&&c<q.r+.75:Math.abs(q.fixed-z)<d/2+2.6&&b>q.l-.75&&a<q.r+.75)))return false;
   if(bridges.some(q=>Math.abs(q.y-y)<.1&&Math.abs(x)<8+w/2&&Math.abs(z-q.z)<(q.w+d)/2+.75))return false;
   if(st.riverLadders72.some(q=>Math.abs(q.top-y)<.1&&Math.abs(x-q.e*4)<w/2+1.65&&Math.abs(z-q.z)<d/2+1.35))return false;
   build();pockets76.push({name,x,z,w,d,y,h});zone(name,x,z,w,d,y+1);return true;
 }
 function resting76(x,z,y,axis='x'){
   let X=axis==='x';
   // A bench backed by a timber privacy screen, with a low stone base and a side lantern.
   block(x,z,X?2.45:.34,X?.34:2.45,.27,y,stone,'restBase76');
   block(x,z,X?2.35:.16,X?.16:2.35,1.22,y+.27,wood,'restScreen76');
   for(let i=0;i<7;i++){let off=-.99+i*.33;cube(x+(X?off:0),z+(X?0:off),X?.045:.22,X?.22:.045,1.22,y+.27,frame);}
   cube(x,z,X?2.52:.30,X?.30:2.52,.09,y+1.49,frame);
   let bx=x+(X?0:-.52),bz=z+(X?.52:0);
   block(bx,bz,X?2.15:.54,X?.54:2.15,.10,y+.43,timber,'restSeat76');
   for(let e of [-1,1])block(bx+(X?e*.83:0),bz+(X?0:e*.83),X?.15:.40,X?.40:.15,.43,y,frame,'restSeat76');
 }
 // The former mill lot remains open on the river side. The seat faces the river.
 pocket76('川沿いの休憩所',6.95,-20.55,1.75,2.75,0,1.65,()=>{resting76(7.35,-20.55,0,'z');});
 // Two real hillside landings: cover is attached to a functional seating area, never on steps.
 pocket76('石段の休憩所',-30.6,-9.5,3.1,1.8,2.85,1.65,()=>resting76(-30.6,-9.8,2.85));
 pocket76('旅館坂の休憩所',-30.6,16,3.1,1.75,7.35,1.65,()=>resting76(-30.6,15.7,7.35));
 // A modest landscaped pocket on the opposite hillside, with a solid stone planter.
 pocket76('坂道の植栽',16.7,16,3.1,1.75,3.25,1.4,()=>{planter60(16.7,16,2.8,1.30,3.25);});
 // A shop-side goods display rather than an arbitrary freestanding obstacle.
 pocket76('土蔵脇の荷置場',-11.9,-26.8,2.0,2.8,0,1.6,()=>{chest75(-11.9,-27.55,0);barrel75(-11.9,-26.3,0);cube(-11.9,-27.55,1.02,.71,.46,.86,timber);});
 pocket76('浴場裏の植栽',27.0,-33.15,3.2,1.8,0,1.4,()=>planter60(27,-33.15,3.0,1.45,0));
 st.pockets76=pockets76;
 // Rev77: landscaped pockets and two small groups of traditional stalls.
 const features77=[];
 function garden77(x,z,y,w,d){
   // A low stone edging encloses a moss bed. Rocks and foliage are few and large, not tessellated paving.
   floor(x,z,w,d,[.31,.36,.27],y+.013);
   for(let e of [-1,1]){block(x,z+e*(d/2-.09),w,.18,.20,y,stone,'gardenEdge77');block(x+e*(w/2-.09),z,.18,d-.36,.20,y,stone,'gardenEdge77');}
   let rockX=x-w*.19,rockZ=z+.12;
   // Collision core approximates the rounded natural boulder, without colliding with the surrounding garden path.
   block(rockX,rockZ,.88,.78,.82,y,[.39,.40,.39],'gardenRock77');
   if(render)ball(rockX,y+.59,rockZ,.68,.60,.57,[.41,.43,.41]);
   for(let [dx,dz,rx] of [[.24,-.40,.32],[.53,.42,.38],[-.31,-.62,.27]])ball(x+dx*w*.63,y+.22,z+dz*d*.58,rx,.24,rx*.8,[.29,.40,.25]);
   let tx=x+w*.25,tz=z+.10;
   block(tx,tz,.20,.20,1.9,y,wood,'gardenPine77');
   if(render){for(let [dx,dz,h,r] of [[-.28,.05,1.48,.63],[.24,-.07,1.97,.53],[0,.04,2.35,.42]]){beam66([tx,y+h-.35,tz],[tx+dx,y+h,tz+dz],.07,wood);ball(tx+dx,y+h,tz+dz,r,.27,r*.76,[.24,.36,.22]);}}
 }
 function stall77(x,z,y,front,palette,type){
   const w=2.45,d=1.65,back=z-front*.62;
   // Open front: the counter sits at the rear, with a clear customer approach.
   block(x,back,w-.34,.40,.97,y,timber,'marketCounter77');cube(x,back,w-.22,.53,.10,y+.97,wood);
   for(let e of [-1,1])for(let f of [-1,1])block(x+e*1.11,z+f*.68,.12,.12,2.2,y,frame,'marketPost77');
   gable73(x-1.27,x+1.27,z-.88,z+.88,y+2.2,.46,roofTile,'marketRoof77');
   for(let i=0;i<3;i++)cube(x+(i-1)*.72,z+front*.74,.67,.045,.40,y+1.78,palette);
   // Display merchandise on the counter, not the street.
   if(type==='tea'){for(let i=0;i<3;i++){let X=x+(i-1)*.47;cube(X,back,.33,.27,.075,y+1.07,[.60,.46,.29]);cube(X,back,.18,.18,.18,y+1.145,[.76,.72,.62]);}}
   else if(type==='souvenir'){for(let i=0;i<3;i++){let X=x+(i-1)*.52;cube(X,back,.34,.28,.25,y+1.07,[.62,.45,.26]);cube(X,back,.35,.29,.05,y+1.32,palette);}}
   else{for(let i=0;i<3;i++){let X=x+(i-1)*.53;cube(X,back,.38,.29,.08,y+1.07,cream);for(let e of [-1,1])cube(X+e*.085,back,.14,.15,.10,y+1.15,[.70,.52,.32]);}}
 }
 function add77(name,x,z,w,d,y,h,build,front=0){
   // Protect full building footprints, plus the main shrine approach.
   if(lots.some(q=>Math.abs(q.y-y)<.01&&x-w/2<q.b+.7&&x+w/2>q.a-.7&&z-d/2<q.d+.7&&z+d/2>q.c-.7))return false;
   if(x>10&&x<26&&Math.abs(z-27)<2.5+d/2)return false;
   if(pocket76(name,x,z,w,d,y,h,build)){features77.push({name,x,z,w,d,y,h,front});return true;}return false;
 }
 add77('足湯脇の日本庭園',-13,-20,3.4,2.3,0,2.8,()=>garden77(-13,-20,0,3.2,2.1));
 add77('神社坂の日本庭園',19,19,3.4,2.3,4.5,2.8,()=>garden77(19,19,4.5,3.2,2.1));
 add77('旅館裏の坪庭',-30.5,11,2.6,1.8,5.7,2.8,()=>garden77(-30.5,11,5.7,2.4,1.6));
 // The stalls face the level street, away from the retaining wall. Leave a gap between adjacent shops.
 for(let [name,x,z,y,front,col,type] of [
   ['下段・甘味の露店',13.2,-13.6,0,-1,[.58,.24,.16],'sweet'],
   ['下段・茶の露店',19,-13.6,0,-1,[.30,.40,.28],'tea'],
   ['中段・土産の露店',13.4,-6.1,2,1,[.27,.36,.46],'souvenir'],
   ['中段・団子の露店',19,-6.1,2,1,[.57,.35,.19],'sweet']
 ])add77(name,x,z,2.65,1.85,y,2.85,()=>stall77(x,z,y,front,col,type),front);
 st.features77=features77;
 // Rev79: warm wall-mounted and overhead lanterns, no dynamic lights or physics.
 const lights79=[],cover79=[];
 function wallLight79(q,side){
   const X=q.axis==='x',m=(q.l+q.r)/2,Y=q.y+2.59;
   // Door lintel is solid; the mounting plate sits flush with it.
   const x=X?q.fixed+side*.19:m,z=X?m:q.fixed+side*.19;
   if(!st.walls.some(w=>w[7]==='onsenWall58'&&w[5]<=Y&&w[3]>=Y+.29&&Math.abs((X?q.fixed:m)-w[0])<=w[2]/2+.001&&Math.abs((X?m:q.fixed)-w[1])<=w[4]/2+.001))return;
   lights79.push({x,z,y:Y,axis:q.axis,side});
   if(render){cube(X?q.fixed+side*.126:m,X?m:q.fixed+side*.126,X?.035:.33,X?.33:.035,.35,Y-.015,frame);
     cube(x,z,X?.15:.29,X?.29:.15,.30,Y,[.98,.78,.44]);
     for(let h of [-.045,.30])cube(x,z,X?.19:.34,X?.34:.19,.045,Y+h,frame);
     cube(x,z,X?.17:.035,X?.035:.17,.30,Y,frame);}
 }
 for(const q of doors58)for(let side of [-1,1])wallLight79(q,side);
 // Sheltered wall-side resting places: only on supported flat ground, not in stair or entrance clearances.
 for(let [name,x,z,y,axis] of [
  ['上段・旅館脇の休憩塀',-15.1,34.0,9,'x'],
  ['中段・食事処脇の休憩塀',35.6,7.8,2,'z'],
  ['上段・神社脇の休憩塀',12.4,31.1,4.5,'z'],
  ['下段・商店裏の休憩塀',-21.5,-33.7,0,'x'],
  ['中段・旅館脇の休憩塀',-35.8,5.5,5.7,'z']
 ]){
  const w=axis==='x'?2.8:1.75,d=axis==='x'?1.75:2.8;
  if(lots.some(q=>Math.abs(q.y-y)<.01&&x-w/2<q.b+.6&&x+w/2>q.a-.6&&z-d/2<q.d+.6&&z+d/2>q.c-.6))continue;
  if(pocket76(name,x,z,w,d,y,1.65,()=>resting76(x,z,y,axis)))cover79.push({name,x,z,w,d,y});
 }
 st.lights79=lights79;st.cover79=cover79;
 // Rev80: short functional privacy screens at exposed level streets, never on ramps or doors.
 const cover80=[];
 for(const [name,x,z,y,axis] of [
   ['中段・湯畑北側の休憩塀',15,10,2,'x'],
   ['上段・川沿いの休憩塀',8,31,4.5,'x'],
 ]){
   const w=axis==='x'?2.8:1.75,d=axis==='x'?1.75:2.8;
   if(pocket76(name,x,z,w,d,y,1.65,()=>resting76(x,z,y,axis)))cover80.push({name,x,z,w,d,y});
 }
 st.cover80=cover80;





 st.outdoor60={placed:outdoor60,skipped:skipped60};
 // Rev63: remove the extra shrine clutter and slope-side props; keep the shrine simple and the stairs clean.
 const cover61=[];
 st.cover61=cover61;

 st.architecture58={buildings:buildings58,doors:doors58};
 st.onsen55={floors,flights,bridges,lots};return finish();
}

function originalPark51(){const w=[],f=[],ramps=[],sp=[],C=0,con=[.74,.79,.81],green=[.28,.49,.30],metal=[.38,.48,.53],stairs=[.76,.65,.48];const add=(arr,x,z,ww,h,d,b,col,kind)=>arr.push([x,z+C,ww,h,d,b,col,kind]);const deck=(x,z,ww,d,col=con)=>add(f,x,z,ww,4,d,3.7,col,'deck');const cover=(x,z,ww,d,h,b=0,col=green)=>add(w,x,z,ww,b+h,d,b,col,'cover');
for(let n of [-1,1]){deck(0,n*24,40,5);deck(n*24,0,5,40);deck(0,n*15.5,4,18);deck(n*15.5,0,18,4);for(let k of [-16,16]){cover(k,n*24,1.2,1.2,3.7,0,con);cover(n*24,k,1.2,1.2,3.7,0,con)}
for(let k of [-12,12]){cover(k,n*24+(k>0?.9:-.9),2,1.2,1.8,4,metal);cover(n*24+(k>0?.9:-.9),k,1.2,2,1.8,4,metal)}
// outer rail: divided into short posts and beams, with openings for dropping down
for(let k=-18;k<=18;k+=6){add(w,k,n*26.42,.12,5,.12,4,metal,'rail');add(w,n*26.42,k,.12,5,.12,4,metal,'rail');if(k<18&&k!==0){add(w,k+3,n*26.42,5.88,5,.11,4.88,metal,'rail');add(w,n*26.42,k+3,.11,5,5.88,4.88,metal,'rail')}}}
for(let sx of [-1,1])for(let sz of [-1,1]){const col=sx<0?(sz<0?[.28,.53,.76]:[.33,.64,.39]):(sz<0?[.77,.34,.30]:[.77,.66,.28]);deck(sx*24,sz*24,8,8,col);cover(sx*25.3,sz*25.3,2.6,2.6,2,4,col);for(let [x,z,ww,d,h] of [[10,10,3,3,2],[18,10,2.6,2,1],[10,18,2,2.6,1],[18,18,3,3,2.1]])cover(sx*x,sz*z,ww,d,h);cover(sx*7.5,sz*7.5,1.2,1.2,3.7,0,con);sp.push([sx*27,sz*17+C],[sx*17,sz*27+C],[sx*27,sz*8+C],[sx*8,sz*27+C]);}
// Park props, kept clear of stairs, spokes, and spawn corridors.
for(let sx of [-1,1])for(let sz of [-1,1]){
let x=sx*14,z=sz*14;if(sz<0){cover(x,z,.42,.42,2.25,0,[.48,.34,.22]);cover(x,z,2.25,2.25,1.05,2.12,sx<0?[.25,.53,.30]:[.94,.64,.24]);}
cover(sx*15.5,sz*10,1.7,.5,.62,0,[.64,.48,.32]);cover(sx*15.5,sz*10-.27,1.7,.12,.5,.62,[.64,.48,.32]);
cover(sx*9,sz*23,1.1,1.7,.8,0,[.48,.56,.42]);
// shelter: walkable beneath the roof, with solid pillars
let rx=sx*20.8,rz=sz*5.5;for(let dx of [-1,1])for(let dz of [-1,1])cover(rx+dx*1.15,rz+dz*.8,.22,.22,2.55,0,con);cover(rx,rz,2.7,2.0,.18,2.55,con);
// Different landmark colors share the same collision geometry.
cover(sx*20.8,sz*24,1.3,.5,.8,4,[.51,.61,.48]);
}
// central circular platform: collision and mesh use the same narrow slabs.
for(let z=-6.75;z<7;z+=.5){let x=Math.sqrt(Math.max(0,49-Math.pow(Math.abs(z)+.25,2))),pieces=[[-x,x]];for(let [x1,x2,z1,z2] of [[2.1,6.5,-13,-5],[5,13,2.1,6.5],[-6.5,-2.1,5,13],[-13,-5,-6.5,-2.1]]){if(z+.25<=z1||z-.25>=z2)continue;pieces=pieces.flatMap(([a,b])=>x2<=a||x1>=b?[[a,b]]:[[a,Math.min(b,x1)],[Math.max(a,x2),b]].filter(q=>q[1]-q[0]>.01))}for(let [a,b] of pieces)if(b-a>.01)deck((a+b)/2,z,b-a,.5)}
cover(0,0,3,3,2.5,4,[.31,.56,.65]);cover(0,0,1.7,1.7,3.7,0,con);
// Four offset stairs, separate from the four elevated spokes. Rotation of the north stair.
for(let k=0;k<4;k++){let rot=(x,z)=>k===0?[x,z]:k===1?[-z,x]:k===2?[-x,-z]:[z,-x];let [ax,az]=rot(4.3,-13),[bx,bz]=rot(4.3,-5);ramps.push({ax,az:az+C,bx,bz:bz+C,width:4,length:8});for(let step=0;step<16;step++){let [x,z]=rot(4.3,-13+(step+.5)*.5);add(w,x,z,k%2?.5:4,(step+1)*.25,k%2?4:.5,0,stairs,'step')}let [x,z]=rot(4.3,-4.2);deck(x,z,k%2?1.6:4,k%2?4:1.6);}
for(let n of [-1,1]){cover(n*30,0,.8,60,4,0,metal);cover(0,n*30,60,.8,4,0,metal)}
return{id:'skypark',name:'SKY PARK',walls:w,platforms:f,spawns:sp,targets:[[-13,-9,0],[13,9,0],[0,-12,4],[24,10,4],[-24,-10,4]],bounds:[-30,30,-30,30],ramps};}
function park87(){
 base('park','公園',60,60,[-27,-17],'V51の円形踊り場・四方向階段・高架を復元した立体公園','park');
 const original=originalPark51();
 for(const b of original.walls.concat(original.platforms)){
   const [x,z,w,t,d,y,col,kind]=b; cube(x,z,w,d,t-y,y,col);
   (kind==='deck'?st.platforms:st.walls).push(b.slice());
 }
 st.ramps=original.ramps.map(r=>({...r,base:0,rise:4}));
 st.spawns=original.spawns.map(q=>q.slice()); st.targets=original.targets;
 const green=[.38,.65,.38],gold=[.90,.69,.29],aqua=[.42,.73,.86],violet=[.67,.59,.77];
 // Distinct surfaces within the four ground quadrants, leaving central and outer routes open.
 for(const [sx,sz,col,name] of [[-1,-1,green,'休憩広場'],[1,-1,gold,'遊具広場'],[-1,1,aqua,'噴水広場'],[1,1,violet,'石畳広場']]){
   floor(sx*16,sz*16,21,21,col,.023);zone(name,sx*16,sz*16,21,21,0);
   for(let i=0;i<5;i++){let q=6+i*4;floor(sx*q,sz*16,.07,20.9,[.82,.85,.85],.027);floor(sx*16,sz*q,20.9,.07,[.82,.85,.85],.027);}
 }
 // NW rest: wooden paving, trees and a vending machine; pillars support a real roof.
 floor(-20,-14,6,5,C.wood,.032);shelter(-20,-14,5,3);vending(-12,-20);tree(-22,-19);bench(-18,-20);
 // NE playground: low, walkable stepping blocks and a bright slide-like ramp with collision.
 for(const [x,z,h] of [[12,-20,.35],[14,-20,.65],[16,-20,.95]])block(x,z,1.45,1.6,h,0,gold);
 block(21,-14,2.4,2.6,1.45,0,C.blue);stair(21,-19,21,-15.3,2,1.45);for(const x of [19.85,22.15])block(x,-14,.12,2.5,.5,1.45,C.red,'rail');
 // SW fountain: a low solid basin (no swimming), with a distinct water-colored top and flower beds.
 for(let i=0;i<12;i++){let z=-2.75+i*.5,x=Math.sqrt(Math.max(0,9-(Math.abs(z)+.25)**2));if(x>.01)block(-14,14+z,2*x,.5,.75,0,C.white);}
 disc(-14,14,2.65,aqua,.765);cylinder(-14,14,.48,1.12,.75,C.blue);cylinder(-14,14,.78,.12,1.87,C.white);block(-14,14,.96,.96,1.12,.75,C.blue);
 for(const x of [-21,-11]){planter(x,20,2.2,1.2,0,C.pink);for(let i=0;i<4;i++)ball(x-.75+i*.5,.99,20,.17,.16,.17,i%2?C.gold:C.pink);}
 // SE stone plaza: geometric sculpture and sign, contrasting straight lines.
 floor(16,16,8,8,[.74,.76,.80],.032);block(14,14,2.5,2.5,.55,0,C.stone);block(14,14,1.4,1.4,2.8,.55,violet);cube(14,14,1.8,1.8,.20,3.35,C.white);board(12,20,2.2);
 zone('中央踊り場',0,0,14,14,4);
 return finish();
}
function tutorial105(){
 st={id:'tutorial105',name:'BASIC TRAINING COURSE',walls:[],platforms:[],ramps:[],spawns:[[0,0,0]],targets:[[17,10,0]],bounds:[-4,30,-4,15],zones:[],minGround12:-5,desc:'操作体験コース'}; V=[];portFaces=[];
 block(0,4.5,4,15,1,-1,C.stone,'floor');block(5.5,10,7,4,1,-1,C.stone,'floor');block(19.55,10,17.1,6,1,-1,C.stone,'floor');
 block(-2.15,4.5,.3,15,2.5,0,C.dark);block(2.15,2.5,.3,11,2.5,0,C.dark);block(3.5,12.15,11,.3,2.5,0,C.dark);block(5.5,7.85,7,.3,2.5,0,C.dark);block(0,-3.15,4,.3,2.5,0,C.dark);
 block(28.25,10,.4,6,3,0,C.dark);block(23.5,8.5,.65,2.5,2.2,0,C.dark);block(19.55,6.85,17.1,.3,1.8,0,C.dark);block(19.55,13.15,17.1,.3,1.8,0,C.dark);
 for(let z=0;z<10;z+=2)floor(0,z,.17,1.25,C.teal,.016);for(let x=3;x<9;x+=1.5)floor(x,10,.8,.17,C.teal,.016);
 for(let x of [8.75,11.25])floor(x,10,.35,3.9,C.gold,.018);for(let x of [12,16,20,24,27])floor(x,10,.08,5.6,C.teal,.018);
 // V6: architectural finishes, inset lighting, service machinery and distinct floor zones.
 const navy=[.12,.22,.31],steel=[.48,.61,.69],light=[.38,.92,.94],amber=[.98,.72,.23];
 for(let z=-2;z<=10;z+=2){for(let x of [-1.89,1.89]){if(x>0&&z>7)continue;cube(x,z,.12,.19,2.35,0,steel);cube(x,z,.14,.95,.12,1.86,light);cube(x,z,.15,.85,.13,.12,navy);}floor(0,z,3.5,.035,steel,.023);}
 for(let z=-1;z<7;z+=2){cube(0,z,4.2,.17,.22,2.55,steel);cube(0,z,1.8,.19,.045,2.52,light);}
 for(let x=3;x<=8;x+=1.25){cube(x,12.02,.16,.12,2.3,0,steel);cube(x,7.98,.16,.12,2.3,0,steel);cube(x,10,.12,4.2,.14,2.65,steel);floor(x,10,.035,3.65,steel,.024);}
 for(let x of [8.72,11.28])for(let z=8.22;z<11.91;z+=.42)floor(x,z,.28,.18,navy,.028);
 // Machinery below the jump, never a landing surface.
 for(let z=8.25;z<12;z+=.65){cube(10,z,1.75,.38,.28,-2.1,steel);cube(10,z,1.6,.13,.05,-1.79,amber);}
 for(let x=12;x<28;x+=1.6){for(let z of [7.02,12.98]){cube(x,z,.13,.12,1.72,0,steel);cube(x,z,1.05,.11,.09,1.44,light);cube(x,z,1.1,.15,.17,.10,navy);}floor(x,10,.035,5.65,steel,.032);}
 for(let x of [13,15,17,19,21,23,25,27])for(let z of [7.5,12.5])floor(x,z,1.0,.10, x<19?amber:light,.024);
 for(let x of [15,17,19]){floor(x,10,1.65,3.2,[.58,.67,.72],.025);floor(x,8.4,1.65,.08,amber,.03);floor(x,11.6,1.65,.08,amber,.03);}
 for(let z of [7.35,12.65]){cube(16,z,1.1,.24,.65,0,navy);cube(16,z,.95,.25,.09,.66,light);cube(25.8,z,1.25,.30,.76,0,navy);cube(25.8,z,1.10,.32,.09,.77,amber);}
 for(let z of [7.4,9,11,12.6]){cube(28.02,z,.14,.24,2.6,0,steel);cube(27.99,z,.17,.14,1.4,.55,light);}
 for(let z of [7.45,9.55]){cube(23.13,z,.10,.13,2.12,0,amber);}cube(23.5,8.5,.70,2.55,.11,2.21,steel);
 for(let x of [14.2,19.3,24.5]){cube(x,10,.24,6.15,.25,2.8,steel);cube(x,10,.26,2.7,.08,2.73,light);}
 if(render)cleanPort12(); // clip coplanar overlap only in the tutorial mesh
 st.mesh=new Float32Array(V);return st;
}
const builders={tutorial105,training,skypark:sky,port:yard,onsen:town,park:park87};if(only)return builders[only]();return Object.fromEntries(Object.entries(builders).map(([id,fn])=>[id,fn()]));}
const stages=makeStages74();Object.defineProperty(stages,'classic',{value:classicStage,enumerable:false});const battleStages74=['skypark','port','onsen','park'];let stage=classicStage;
function stageMeshData74(id){return Object.hasOwn(stages,id)&&id!=='classic'?makeStages74(true,id).mesh:null}
const dummyPoints74=[[0,-12],[0,9],[-7,2],[7,2],[-14,-8],[14,1],[-4,17],[4,-17],[-16,4],[16,-4]];
// Ground-level spawn positions, deterministic and distributed; never inside props or water.
for(const q of Object.values(stages)){if(q.id==='tutorial105')continue;let old=q.spawns[0],candidates=[];for(let x=q.bounds[0]+2;x<q.bounds[1]-1;x+=2)for(let z=q.bounds[2]+2;z<q.bounds[3]-1;z+=2){if(q.id==='onsen'&&Math.abs(x)<6.2)continue;if(q.track29?.some(([a,b])=>x>a-.5&&x<b+.5))continue;if(q.water41&&(z>14.2||q.water41.canal.some(([a,b,c,d])=>x>a-.5&&x<b+.5&&z>c-.5&&z<d+.5)))continue;if(q.ramps.some(a=>Math.abs((x-a.ax)*(a.bz-a.az)/a.length-(z-a.az)*(a.bx-a.ax)/a.length)<a.width/2+.6&&Math.hypot(x-(a.ax+a.bx)/2,z-(a.az+a.bz)/2)<a.length/2+1))continue;if(q.walls.concat(q.platforms).some(b=>b[5]<1.5&&b[3]>.01&&Math.abs(x-b[0])<b[2]/2+.65&&Math.abs(z-b[1])<b[4]/2+.65))continue;candidates.push([x,z])}let out=[old];while(out.length<20&&candidates.length){let best=0,dist=-1;for(let i=0;i<candidates.length;i++){let d=Math.min(...out.map(v=>Math.hypot(v[0]-candidates[i][0],v[1]-candidates[i][1])));if(d>dist){best=i;dist=d}}out.push(candidates.splice(best,1)[0])}q.spawns=out;}
// Onsen spawn coordinates use [x,z,y]; other stages retain their existing [x,z] format.
stages.training.spawns=[[0,-17,0],...Array.from({length:19},(_,i)=>[-9+(i%10)*2,-18+(i>=10?2:0),0])];
stages.onsen.spawns=[[-22,-22,0],[36,2,2],[-35,27,9],[14,-16,0],[-35,3,5.7],[21,27,4.5],[-35,-34,0],[17,-3,2],[-11,26,9],[36,-33,0],[-11,2,5.7],[6,34,4.5],[-36,-17,0],[20,11,2],[-22,34,9],[7,-34,0],[-23,11,5.7],[36,32,4.5],[-33,10,5.7],[6,11,2]];
function setStage(id){const q=Object.hasOwn(stages,id)?stages[id]:classicStage;if(stage!==q){stage=q;walls.splice(0,walls.length,...q.walls);platforms.splice(0,platforms.length,...q.platforms);solids.splice(0,solids.length,...q.walls,...q.platforms);spawns.splice(0,spawns.length,...q.spawns)}return stage.id}
function stageId(){return stage.id}function legacySpawn111(players,skip,index){if(stage.id==='onsen')return respawnOnsen80(players,skip,index);let enemies=players.filter(e=>e.id!==skip&&e.hp>0),best=spawns[index%spawns.length],score=-Infinity;for(let k=0;k<spawns.length;k++){let q=spawns[(index+k)%spawns.length];if(!insideStage(q[0],q[1],.6)||blocked(q[0],q[2]||0,q[1]))continue;let v=enemies.length?Math.min(...enemies.map(e=>Math.hypot(e.x-q[0],e.z-q[1]))):Math.hypot(q[0]-(stage.bounds[0]+stage.bounds[1])/2,q[1]-(stage.bounds[2]+stage.bounds[3])/2);let exposed=enemies.filter(e=>abilityTerrainLOS([e.x,e.y+1,e.z],[q[0],(q[2]||0)+1,q[1]])).length;v-=exposed*8;v+=Math.random()*12;if(v>score){score=v;best=q}}return best}const spawnCache111=new WeakMap();
function spawnCandidates111(){let cached=spawnCache111.get(stage);if(cached)return cached;const valid=q=>insideStage(q[0],q[1],.65)&&!blocked(q[0],q[2]||0,q[1],.38)&&Math.abs(groundAt(q[0],q[1],(q[2]||0)+.012,.18)-(q[2]||0))<.03;
 let out=spawns.map(q=>[q[0],q[1],q[2]||0]).filter(valid);const base=out.slice();
 for(let q of base){if(out.length>=30)break;for(let [dx,dz] of [[3,0],[-3,0],[0,3],[0,-3]]){let v=guideWalk64([q[0],q[2],q[1]],q[0]+dx,q[1]+dz);if(!v)continue;let n=[v[0],v[2],v[1]];if(Math.abs(n[2]-q[2])>.12||!valid(n)||out.some(a=>Math.hypot(a[0]-n[0],a[1]-n[1],a[2]-n[2])<2.5))continue;out.push(n);break;}}
 spawnCache111.set(stage,out);return out;}
function respawnPoint49(players,skip,index,opt={}){if(!['skypark','port','onsen','park'].includes(stage.id))return legacySpawn111(players,skip,index);let me=players.find(p=>p.id===skip),team=opt.team??me?.team,history=opt.history??me?.spawnHistory111??[],live=players.filter(p=>p.id!==skip&&p.hp>0),allies=team==null?[]:live.filter(p=>p.team===team),enemies=team==null?live:live.filter(p=>p.team!==team),dist=(q,p)=>Math.hypot(q[0]-p.x,q[1]-p.z,q[2]-(p.y||0));
 let rows=spawnCandidates111().filter(q=>live.every(p=>dist(q,p)>=1.2)).map(q=>{let near=enemies.length?Math.min(...enemies.map(p=>dist(q,p))):Infinity,exposed=enemies.filter(p=>abilityTerrainLOS([p.x,(p.y||0)+.8,p.z],[q[0],q[2]+.8,q[1]])).length,repeat=history.some(a=>Math.hypot(a[0]-q[0],a[1]-q[1],(a[2]||0)-q[2])<2.5),ally=allies.length?Math.min(...allies.map(p=>dist(q,p))):0;return {q,near,exposed,repeat,ally};});
 if(!rows.length)throw new Error('No unoccupied spawn candidate: '+stage.id);let pool=rows.filter(r=>r.near>=10&&r.exposed===0);if(!pool.length)pool=rows.filter(r=>r.near>=10);if(!pool.length){let best=Math.max(...rows.map(r=>r.near-r.exposed*3));pool=rows.filter(r=>r.near-r.exposed*3>=best-2);}let fresh=pool.filter(r=>!r.repeat);if(fresh.length)pool=fresh;
 if(allies.length){let close=pool.filter(r=>r.ally<=15);if(close.length>=2)pool=close;}if(opt.initial&&live.length){let separated=pool.filter(r=>live.every(p=>dist(r.q,p)>=3));if(separated.length)pool=separated;}
 return pool[Math.floor(Math.random()*pool.length)].q.slice();}
const teamSpawnCache135=new WeakMap();
function teamSpawn135(placed,team){
 let groups=teamSpawnCache135.get(stage);
 if(!groups){
  const [a,b,c,d]=stage.bounds,midX=(a+b)/2,midZ=(c+d)/2;
  const anchors=spawnCandidates111(),valid=(x,z,y)=>insideStage(x,z,.55)&&!blocked(x,y,z,.38)&&Math.abs(groundAt(x,z,y+.025,.18)-y)<.035;
  function cluster(q){const [x,z,y]=q,out=[q.slice()];for(let rad of [1.5,2.8,4.1,5.4])for(let k=0;k<12;k++){let X=x+Math.cos(k*Math.PI/6)*rad,Z=z+Math.sin(k*Math.PI/6)*rad;if(!valid(X,Z,y)||out.some(v=>Math.hypot(X-v[0],Z-v[1])<1.15))continue;let clear=true;for(let t=.15;t<1;t+=.15)if(!valid(x+(X-x)*t,z+(Z-z)*t,y)){clear=false;break;}if(clear)out.push([X,Z,y]);}return out;}
  const pool=anchors.map(q=>({q,group:cluster(q)})).filter(v=>v.group.length>=5);let best=null,score=-Infinity;
  for(let u of pool)for(let v of pool){if(u.q[0]>=midX||u.q[1]>=midZ||v.q[0]<=midX||v.q[1]<=midZ)continue;let separation=Math.hypot(u.q[0]-v.q[0],u.q[1]-v.q[1]);if(separation<10)continue;let rank=separation-.25*(Math.hypot(u.q[0]-a,u.q[1]-c)+Math.hypot(v.q[0]-b,v.q[1]-d));if(rank>score){score=rank;best=[u.group,v.group];}}
  if(!best){for(let u of pool)for(let v of pool){let dx=u.q[0]-v.q[0],dz=u.q[1]-v.q[1];let rank=Math.hypot(dx,dz)+Math.min(Math.abs(dx),Math.abs(dz));if(rank>score){score=rank;best=[u.group,v.group];}}}
  groups=best||[anchors,anchors.slice().reverse()];teamSpawnCache135.set(stage,groups);
 }
 const group=groups[team===1?1:0],q=group.find(v=>placed.every(p=>Math.hypot(v[0]-p.x,v[1]-p.z,v[2]-(p.y||0))>=1.1));return (q||respawnPoint49(placed,-999,placed.length,{initial:true,team})).slice();
}
function rememberSpawn111(p,q){p.spawnHistory111=[q.slice(),...(p.spawnHistory111||[])].slice(0,2);}
function endProtection111(p){p.invulnerableUntil=0;p.protected55=false;}
function respawnOnsen80(players,skip,index){
 const enemies=players.filter(e=>e.id!==skip&&e.hp>0&&Number.isFinite(e.x)&&Number.isFinite(e.z));
 let best=null,score=-Infinity;
 for(let k=0;k<spawns.length;k++){
   const q=spawns[(index+k)%spawns.length],y=q[2]||0;
   if(!insideStage(q[0],q[1],.6)||blocked(q[0],y,q[1],.38)||Math.abs(groundAt(q[0],q[1],y+.01)-y)>.03)continue;
   const nearest=enemies.length?Math.min(...enemies.map(e=>Math.hypot(e.x-q[0],(e.y||0)-y,e.z-q[1]))):0;
   let exposed=0,nearExposed=0;
   for(const e of enemies){const o=[e.x,(e.y||0)+1.05,e.z],d=[q[0]-o[0],y+1.05-o[1],q[1]-o[2]],L=Math.hypot(...d);if(L<.01||wallRay(o,d.map(v=>v/L))>=L-.03){exposed++;if(L<12)nearExposed++;}}
   const v=nearest-exposed*8-nearExposed*12+Math.random()*10;
   if(v>score){score=v;best=q;}
 }
 return best||spawns[index%spawns.length];
}function protected55(p,now){return (p.invulnerableUntil||0)>now+1e-8}function withStage(id,fn){const old=stage.id;setStage(id);try{return fn()}finally{setStage(old)}}
function insideStage(x,z,margin=.6){const [a,b,c,d]=stage.bounds;return x>a+margin&&x<b-margin&&z>c+margin&&z<d-margin}
function roofAt75(x,z,r=0,y=Infinity){let h=null;for(let q of stage.roofs75||[]){if(Math.abs(x-q.x)<=q.w/2+r&&Math.abs(z-q.z)<=q.d/2+r&&y>=q.y-.16){let v=q.y+q.r*(1-clamp(Math.abs(z-q.z)/(q.d/2),0,1));if(h===null||v>h)h=v}}return h}
const roofGrid78=new WeakMap();
function roofAt78(x,z,r=0,y=Infinity){if(!stage.roofPatches78)return null;let grid=roofGrid78.get(stage);if(!grid){grid=new Map();for(let q of stage.roofPatches78)for(let i=Math.floor((q.a-.5)/4);i<=Math.floor((q.b+.5)/4);i++)for(let j=Math.floor((q.c-.5)/4);j<=Math.floor((q.d+.5)/4);j++){let k=i*1024+j;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(q);}roofGrid78.set(stage,grid);}let best=null;for(let q of grid.get(Math.floor(x/4)*1024+Math.floor(z/4))||[]){if(x<q.a-r||x>q.b+r||z<q.c-r||z>q.d+r||y<q.lo-.18)continue;
 for(let [a,b,c] of [[q.pts[0],q.pts[1],q.pts[2]],[q.pts[0],q.pts[2],q.pts[3]]]){let ux=b[0]-a[0],uz=b[2]-a[2],vx=c[0]-a[0],vz=c[2]-a[2],det=ux*vz-uz*vx;if(Math.abs(det)<1e-8)continue;let U=((x-a[0])*vz-(z-a[2])*vx)/det,V=(ux*(z-a[2])-uz*(x-a[0]))/det;
 if(U<-.0001||V<-.0001||U+V>1.0001)continue;let h=a[1]+U*(b[1]-a[1])+V*(c[1]-a[1])+.012;if(h<=y+.15&&(best===null||h>best))best=h;}
 }return best;}
function rampAt(x,z,r=0,y=Infinity){let surface=roofAt78(x,z,r,y);if(surface!==null)return surface;if(stage.id==='onsen'&&Number.isFinite(y)&&y>=12.28&&Math.abs(x+23)<=1.65+r&&z>=9-r&&z<=21+r)return null;let roof=roofAt75(x,z,r,y);if(roof!==null&&y>=roof-.12)return roof;for(let a of stage.ramps){let dx=(a.bx-a.ax)/a.length,dz=(a.bz-a.az)/a.length,u=(x-a.ax)*dx+(z-a.az)*dz,v=(x-a.ax)*-dz+(z-a.az)*dx;if(u>=-r&&u<=a.length+r&&Math.abs(v)<=a.width/2+r)return (a.base||0)+(a.rise??4)*(a.arch?Math.sin(Math.PI*clamp(u/a.length,0,1)):(u>=a.length-.24?1:clamp(u/a.length,0,1)))}return null}
const rampLandingTolerance52=.055, groundTolerance52=.012;
function stepY(x,y,z,nx,nz,r,grounded){if(stage.id==='classic')return y;let a=rampAt(x,z,r,y),b=rampAt(nx,nz,r,y);if(b===null){if(stage.id==='onsen'&&grounded&&blocked(nx,y,nz,r)){let h=groundAt(nx,nz,y+.09,r);if(h>y&&h-y<=.09&&!blocked(nx,h,nz,r))return h;}return y;}if(grounded&&((a!==null&&Math.abs(y-a)<.09)||Math.abs(y-b)<.09)){
 // Crossing between distinct slopes must not teleport a grounded player down a cliff.
 if(stage.id==='onsen'&&Math.abs(b-y)>.32)return y;
 if(stage.id==='onsen'&&blocked(nx,b,nz,r)){let h=groundAt(nx,nz,b+.09,r);if(h>b&&h-b<=.09&&!blocked(nx,h,nz,r))return h;}
 return b;
 }if(!grounded&&y<b&&b-y<=rampLandingTolerance52)return b;return y}
// The server's centimeter-quantized snapshots can be slightly below the support surface.
function settleGround52(p,r){if(stage.id==='classic'||!p.grounded)return;let h=groundAt(p.x,p.z,p.y+groundTolerance52,r);if(Math.abs(h-p.y)<=groundTolerance52){p.y=h;p.vy=0}else if(h<p.y-groundTolerance52)p.grounded=false}
// Advance a monotonic remote interpolation clock instead of resetting it on every packet.
// V54: jitter-buffer clock follows server time without restarting on each arrival.
function networkClock54(){return {tickTime:null,arrival:null,offset:null,jitter:0,playout:null,delay:.12}}
function networkSample54(c,serverTime,arrival){if(!Number.isFinite(serverTime)||!Number.isFinite(arrival)||c.tickTime!==null&&serverTime<=c.tickTime)return false;let offset=arrival-serverTime;if(c.tickTime===null){c.offset=offset;c.playout=serverTime-c.delay;}else{let variation=Math.abs((arrival-c.arrival)-(serverTime-c.tickTime));c.jitter=c.jitter*.90+Math.min(.25,variation)*.10;let delta=offset-c.offset;c.offset+=clamp(delta,-.025,.025)*(delta<0?.35:.025);}c.tickTime=serverTime;c.arrival=arrival;return true}
function networkPlayout54(c,now,dt){if(c.tickTime===null)return null;let desired=clamp(.12+c.jitter*3,.12,.24);c.delay+=clamp(desired-c.delay,-dt*.08,dt*.35);let target=Math.min(c.tickTime,now-c.offset-c.delay);if(c.playout===null||target-c.playout>.65)c.playout=target;else c.playout+=Math.max(0,Math.min(target-c.playout,dt*clamp(1+(target-c.playout-dt)*3,.80,1.15)));return c.playout}
function stageChunkVisible134(b,camera,yaw,pitch,f,w,h,offset=0){
 const dx=b.x-camera.x,dy=b.y-camera.y,dz=b.z-camera.z,co=Math.cos(yaw),si=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),x=dx*co-dz*si,z=dx*si+dz*co,y=dy*cp-z*sp,dep=z*cp+dy*sp,r=b.r+.02;
 const tx=w/(2*f),top=(1-offset)*h/(2*f),bottom=(1+offset)*h/(2*f);
 return dep+r>=.08&&dep-r<=220&&Math.abs(x)-dep*tx<=r*Math.hypot(1,tx)&&y-dep*top<=r*Math.hypot(1,top)&&-y-dep*bottom<=r*Math.hypot(1,bottom);
}
function qualityScale54(scale,frameMs,goodWindows,mobile,dpr=1){let max=Math.min(mobile?1.25:1.5,Math.max(1,dpr)),min=Math.min(max,.65);scale=clamp(scale,min,max);if(frameMs>22)return {scale:Math.max(min,scale-.2),goodWindows:0};if(frameMs<17&&scale<max){goodWindows++;if(goodWindows>=6)return {scale:Math.min(max,scale+.25),goodWindows:0};}else goodWindows=0;return {scale,goodWindows}}
function interpolationTime52(previous,target,dt){if(previous===null||target-previous>.5)return target;let error=target-previous;return previous+Math.max(0,Math.min(Math.max(0,error),dt*clamp(1+error*2,.8,1.2)))}

// V53: cached horizontal broad phase. Stage boxes are immutable after construction.
const cellSize53=4, grids53=new WeakMap();
function nearby53(x,z,r=0){let grid=grids53.get(stage);if(!grid){grid=new Map();for(let b of stage.walls.concat(stage.platforms)){for(let ix=Math.floor((b[0]-b[2]/2)/cellSize53);ix<=Math.floor((b[0]+b[2]/2)/cellSize53);ix++)for(let iz=Math.floor((b[1]-b[4]/2)/cellSize53);iz<=Math.floor((b[1]+b[4]/2)/cellSize53);iz++){let key=ix*1024+iz,arr=grid.get(key);if(!arr)grid.set(key,arr=[]);arr.push(b)}}grids53.set(stage,grid)}let a=Math.floor((x-r)/cellSize53),b=Math.floor((x+r)/cellSize53),c=Math.floor((z-r)/cellSize53),d=Math.floor((z+r)/cellSize53);if(a===b&&c===d)return grid.get(a*1024+c)||[];let out=[];for(let ix=a;ix<=b;ix++)for(let iz=c;iz<=d;iz++){let arr=grid.get(ix*1024+iz);if(arr)for(let q of arr)if(!out.includes(q))out.push(q)}return out}
function overlap(x,z,b,r=0){return Math.abs(x-b[0])<b[2]/2+r&&Math.abs(z-b[1])<b[4]/2+r}
function blocked(x,y,z,r=.32*config.size){if((stage.moving11||[]).some(b=>y<b[3]-.001&&y+1.80*config.size>(b[5]||0)+.001&&overlap(x,z,b,r)))return true;if(stage.id==='classic')return nearby53(x,z,r).some(b=>y<b[3]-.001&&overlap(x,z,b,r));if(!insideStage(x,z,r))return true;let ramp=rampAt(x,z,r,y);return nearby53(x,z,r).some(b=>{if(b[7]==='step'&&ramp!==null&&y>=ramp-.001)return false;if(b[7]==='roof78'){let h=roofAt78(x,z,r,y);if(h!==null&&y>=h-.018&&b[5]<h+.90&&b[3]>h-.35)return false;if(h===null&&!overlap(x,z,b,0)&&y>=b[5]-.10)return false;}if(b[7]==='roof75'){let h=roofAt75(x,z,r,y);if(h!==null&&y>=h-.012)return false;}return y<b[3]-.001&&y+1.80*config.size>(b[5]||0)+.001&&overlap(x,z,b,r)})}
function groundAt(x,z,y,r=.32*config.size){let h=stage.minGround12??0;for(let b of nearby53(x,z,r+1e-5))if(b[7]!=='step'&&b[7]!=='roof75'&&b[7]!=='roof78'&&b[3]<=y+.002&&overlap(x,z,b,r+(stage.id!=='classic'?1e-5:0)))h=Math.max(h,b[3]);let ramp=rampAt(x,z,r,y);if(ramp!==null&&ramp<=y+.002)h=Math.max(h,ramp);return h}
function camBlocked(x,y,z,r=.13){return y<(stage.id==='onsen'?stage.minGround12:0)+r||nearby53(x,z,r).some(b=>y<b[3]+r&&y>(b[5]||0)-r&&overlap(x,z,b,r))}
function raybox(o,d,min,max){let lo=0,hi=Infinity;for(let i=0;i<3;i++){if(Math.abs(d[i])<1e-8){if(o[i]<min[i]||o[i]>max[i])return Infinity;continue}let a=(min[i]-o[i])/d[i],b=(max[i]-o[i])/d[i];lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));if(lo>hi)return Infinity}return lo}
const rayTrees75=new WeakMap();
function rayTree75(bs){if(!bs.length)return null;let min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let b of bs){let lo=[b[0]-b[2]/2,b[5]||0,b[1]-b[4]/2],hi=[b[0]+b[2]/2,b[3],b[1]+b[4]/2];for(let i=0;i<3;i++){min[i]=Math.min(min[i],lo[i]);max[i]=Math.max(max[i],hi[i])}}if(bs.length<=8)return {min,max,bs:bs.map(b=>({min:[b[0]-b[2]/2,b[5]||0,b[1]-b[4]/2],max:[b[0]+b[2]/2,b[3],b[1]+b[4]/2]}))};let a=max[0]-min[0]>=max[2]-min[2]?0:1;bs.sort((p,q)=>p[a]-q[a]);let n=bs.length>>1;return {min,max,l:rayTree75(bs.slice(0,n)),r:rayTree75(bs.slice(n))}}
function rayBounds75(o,d,min,max,pad,limit){let lo=0,hi=limit;for(let i=0;i<3;i++){let a=min[i]-pad,b=max[i]+pad;if(Math.abs(d[i])<1e-8){if(o[i]<a||o[i]>b)return Infinity;continue}let m=(a-o[i])/d[i],n=(b-o[i])/d[i];lo=Math.max(lo,Math.min(m,n));hi=Math.min(hi,Math.max(m,n));if(lo>hi)return Infinity}return lo}
function wallRay(o,d,pad=0){let root=rayTrees75.get(stage);if(!root){root=rayTree75(stage.walls.concat(stage.platforms));rayTrees75.set(stage,root)}let t=Infinity;function walk(n){if(!n||t===0||rayBounds75(o,d,n.min,n.max,pad,t)===Infinity)return;if(n.bs){for(let b of n.bs){let k=rayBounds75(o,d,b.min,b.max,pad,t);if(k<t)t=k}}else{walk(n.l);walk(n.r)}}walk(root);return t}
function faceCenter78(p){let [a,b,c,d]=stage.bounds,dx=(a+b)/2-p.x,dz=(c+d)/2-p.z;let yaw=Math.hypot(dx,dz)>.001?Math.atan2(dx,dz):0;Object.assign(p,{yaw,bodyYaw:yaw,targetBody:yaw,pitch:-.1});return p;}
function makePlayer(id=0,name='Player',type=0,spawn=0){let [x,z,y=0]=spawns[spawn%spawns.length];return faceCenter78(abilityInit({id,name,type,x,y,z,crouchLatch131:false,crouchBlocked133:false,moveHeld133:false,slideJump133:false,wallClimb133:0,wallJumped133:false,wallKick133:0,wallReady134:0,slideLeft131:0,slideCooldown131:0,slideVX131:0,slideVZ131:0,crouchHeld131:false,crouching131:false,waterSwimming44:false,waterTime44:0,waterReturn44:0,riverSafe56:null,waterSafe44:null,vy:0,yaw:0,pitch:-.1,bodyYaw:0,targetBody:0,gunPitch:0,hp:balance.maxHP,ammo:weapons.assault.magazine,weapon:'assault',ads:false,healProgress:0,autoHealProgress:0,healWait117:0,heat121:0,heatIdle121:0,coolTotal121:0,reloadProgress:0,regen:0,jumps:0,reloadHeld:false,kills:0,phase:0,moving:false,grounded:true,firing:false,prevJump:false,deadUntil:0,invulnerableUntil:0,nextShot:0,healRemainder98:0,traitCharge:0,traitShotCharge:0,traitHeld:false,traitAdsMode99:false,traitRelease:false,traitCombo:0,traitTarget:null,cockRemaining:0,shotLatch:false,jumpLatch53:false,lastInput:0,ack:0,fps:false}))}
function climbRiver16(p,i,dt,c){if(stage.id!=='onsen'||!stage.ladders16)return false;let vx=i.x*Math.cos(i.yaw)+i.z*Math.sin(i.yaw);for(let a of stage.ladders16){if(vx*a.e<.18||Math.abs(p.z-a.z)>.60||p.x*a.e<5.85||p.x*a.e>6.86||p.y>=a.top+.01||p.y<-.90)continue;let r=.32*c.size,xx=a.e*6.40;let yy=Math.min(a.top,p.y+3.6*dt);if(blocked(xx,yy,p.z,r))continue;p.x=xx;p.y=yy;p.vy=0;p.grounded=false;p.moving=true;p.phase=(p.phase+dt*5)%(Math.PI*2);p.targetBody=a.e*Math.PI/2;if(yy>=a.top-.001){let nx=a.e*7.60;if(!blocked(nx,a.top,p.z,r)){p.x=nx;p.y=a.top;p.grounded=true;}}return true;}return false;}
function canal44(x,z){return !!stage.water41?.canal.some(([a,b,c,d])=>x>=a&&x<=b&&z>=c&&z<=d);}
function dry44(p,r){return p.z<14.8&&!canal44(p.x,p.z)&&p.grounded&&p.y>=-.001&&p.y<.08&&!blocked(p.x,0,p.z,r)&&Math.abs(groundAt(p.x,p.z,.01,r))<.02;}
function returnWater44(p,r){let q=p.waterSafe44;if(!q||canal44(q[0],q[1])||q[1]>=14.8||blocked(q[0],0,q[1],r)||Math.abs(groundAt(q[0],q[1],.01,r))>.02){q=spawns.filter(v=>!canal44(v[0],v[1])&&v[1]<14.8&&!blocked(v[0],0,v[1],r)&&Math.abs(groundAt(v[0],v[1],.01,r))<.02).sort((a,b)=>Math.hypot(a[0]-p.x,a[1]-p.z)-Math.hypot(b[0]-p.x,b[1]-p.z))[0]||spawns[0];}faceCenter78(Object.assign(p,{x:q[0],y:0,z:q[1],vy:0,grounded:true,waterTime44:0,waterSwimming44:false,waterReturn44:1.5,moving:false}));}
function swim44(p,i,dt,c){if(!stage.water41)return false;const r=.32*c.size,w=stage.water41; p.waterReturn44=Math.max(0,(p.waterReturn44||0)-dt);
 if(dry44(p,r)){p.waterSafe44=[p.x,p.z];p.waterTime44=0;p.waterSwimming44=false;}
 if(p.z>15&&p.y<=w.surface){returnWater44(p,r);return true;}
 if(!canal44(p.x,p.z)){p.waterSwimming44=false;return false;}
 if(p.grounded&&p.y>=-.001){p.waterTime44=0;p.waterSwimming44=false;return false;}
 if(p.y>w.surface&&!p.waterSwimming44)return false;
 p.waterSwimming44=true;p.waterTime44=(p.waterTime44||0)+dt;
 if(p.waterTime44>=w.limit){returnWater44(p,r);return true;}
 let ox=p.x,oz=p.z,n=Math.max(1,Math.hypot(i.x,i.z)),mx=i.x/n,mz=i.z/n,vx=mx*Math.cos(p.yaw)+mz*Math.sin(p.yaw),vz=-mx*Math.sin(p.yaw)+mz*Math.cos(p.yaw),speed=c.speed*w.speed*(p.speed48||1)*(1+crystalBoost126(p,'speed'))*weaponFor(p).speed*combatSpeed100(p,i),steps=Math.max(1,Math.ceil(dt*120)),d=dt/steps;
 for(let k=0;k<steps;k++){let floor=groundAt(p.x,p.z,p.y+.012,r),ny=i.j?Math.min(.12,p.y+2.6*d):Math.max(floor,p.y-1.8*d);if(!blocked(p.x,ny,p.z,r))p.y=ny;
 let nx=p.x+vx*speed*d,nz=p.z+vz*speed*d;if(!blocked(nx,p.y,p.z,r))p.x=nx;if(!blocked(p.x,p.y,nz,r))p.z=nz;
 if(!canal44(p.x,p.z)){p.waterSwimming44=false;p.waterTime44=0;p.grounded=false;break;}}
 p.vy=0;p.grounded=false;p.prevJump=!!i.j;let m=Math.hypot(p.x-ox,p.z-oz);p.moving=m>.0001;p.phase=(p.phase+m*5)%(Math.PI*2);p.firing=!!i.f&&(!i.heal||i.autoHeal)&&!p.reloadProgress&&p.ammo>0;p.targetBody=p.bodyYaw=p.yaw;return true;}
// Rev56: stepped river levels use local bank height; port keeps its original water logic.
function bank56(z){return z<=-15?0:z<-4?(z+15)*2/11:z<=12?2:z<20?2+(z-12)*2.5/8:4.5;}
function inRiver56(x,z){return Math.abs(x)<4&&z>=-35&&z<=35;}
function safeRiver56(x,z,y,r){return insideStage(x,z,r+.05)&&Math.abs(x)>4+r+.1&&Math.abs(y-bank56(z))<.20&&!blocked(x,y,z,r)&&Math.abs(groundAt(x,z,y+.02,r)-y)<.04;}
function returnRiver56(p,r){let q=p.riverSafe56;if(!q||!safeRiver56(q[0],q[1],q[2],r)){let options=[];for(let x of [-5,-6,5,6,8])for(let z=Math.max(-33,p.z-8);z<=Math.min(33,p.z+8);z+=.5){let y=bank56(z);if(safeRiver56(x,z,y,r))options.push([x,z,y]);}q=options.sort((a,b)=>Math.hypot(a[0]-p.x,a[1]-p.z)-Math.hypot(b[0]-p.x,b[1]-p.z))[0]||[-9,-29,0];}faceCenter78(Object.assign(p,{x:q[0],z:q[1],y:q[2],vy:0,grounded:true,waterTime44:0,waterSwimming44:false,waterReturn44:1.5,moving:false}));}
function swimRiver56(p,i,dt,c){if(!stage.river56)return false;let r=.32*c.size,w=stage.river56,bank=bank56(p.z);p.waterReturn44=Math.max(0,(p.waterReturn44||0)-dt);
 if(p.grounded&&safeRiver56(p.x,p.z,p.y,r)){p.riverSafe56=[p.x,p.z,p.y];p.waterTime44=0;p.waterSwimming44=false;}
 if(!inRiver56(p.x,p.z)){p.waterSwimming44=false;p.waterTime44=0;return false;}
 let surface=bank-(w.drop??.12);if(p.grounded&&p.y>=surface+.10){p.waterSwimming44=false;p.waterTime44=0;return false;}
 if(p.y>surface&&!p.waterSwimming44)return false;
 p.waterSwimming44=true;p.waterTime44=(p.waterTime44||0)+dt;if(p.waterTime44>=w.limit-1e-8){returnRiver56(p,r);return true;}
 let ox=p.x,oz=p.z,n=Math.max(1,Math.hypot(i.x,i.z)),mx=i.x/n,mz=i.z/n,vx=mx*Math.cos(p.yaw)+mz*Math.sin(p.yaw),vz=-mx*Math.sin(p.yaw)+mz*Math.cos(p.yaw),speed=c.speed*w.speed*(p.speed48||1)*(1+crystalBoost126(p,'speed'))*weaponFor(p).speed*combatSpeed100(p,i),steps=Math.max(1,Math.ceil(dt*120)),d=dt/steps;
 for(let k=0;k<steps;k++){bank=bank56(p.z);let surface=bank-(w.drop??.12),bottom=surface-w.depth,ny=i.j?Math.min(surface+.34,p.y+2.6*d):Math.max(bottom,p.y-1.8*d);let floor=groundAt(p.x,p.z,p.y+.025,r);ny=Math.max(floor,ny);if(!blocked(p.x,ny,p.z,r))p.y=ny;
 let nx=p.x+vx*speed*d,nz=p.z+vz*speed*d;if(!blocked(nx,p.y,p.z,r))p.x=nx;
 let dy=bank56(nz)-bank56(p.z),zy=p.y+dy; // Rev64: compensate for the actual stepped riverbed ahead of the swimmer at steep slope transitions.
 if(inRiver56(p.x,nz)){for(let b of nearby53(p.x,nz,r)){if(b[0]===0&&b[2]===8&&Math.abs(b[5]+7.2)<1e-6&&(b[7]==='step'||b[7]==='onsenGround55')&&overlap(p.x,nz,b,r))zy=Math.max(zy,b[3]);}}
 if(!blocked(p.x,zy,nz,r)){p.z=nz;p.y=zy;}else if(!blocked(p.x,p.y,nz,r))p.z=nz;
 if(!inRiver56(p.x,p.z)){p.waterSwimming44=false;p.waterTime44=0;p.grounded=false;break;}}
 p.vy=0;p.grounded=false;p.prevJump=!!i.j;let m=Math.hypot(p.x-ox,p.z-oz);p.moving=m>.0001;p.phase=(p.phase+m*5)%(Math.PI*2);p.firing=!!i.f&&(!i.heal||i.autoHeal)&&!p.reloadProgress&&p.ammo>0;p.targetBody=p.bodyYaw=p.yaw;return true;}
function climbRiver72(p,i,dt,c){
 if(!stage.riverLadders72)return false;
 const r=.32*c.size,vx=i.x*Math.cos(i.yaw)+i.z*Math.sin(i.yaw);
 for(const a of stage.riverLadders72){
   if(vx*a.e<.12||Math.abs(p.z-a.z)>.65||p.x*a.e<3.10||p.x*a.e>=4.48-.001||p.y>a.top+.002||p.y<a.base-.15)continue;
   const top=p.y>=a.top-.0001,approach=(v,t,rate)=>v+clamp(t-v,-rate*dt,rate*dt),xx=approach(p.x,a.e*(top?4.48:3.64),top?3.0:4.2),zz=approach(p.z,a.z,4.2),yy=Math.min(a.top,p.y+4.2*dt);
   if(blocked(xx,yy,zz,r))continue;
   if(top&&xx*a.e>=4.48-.001){Object.assign(p,{x:xx,y:a.top,z:zz,grounded:true,waterTime44:0,waterSwimming44:false,riverSafe56:[xx,zz,a.top]});}
   else Object.assign(p,{x:xx,y:yy,z:zz,grounded:false,waterSwimming44:true});
   p.vy=0;p.prevJump=!!i.j;p.moving=true;p.firing=false;p.phase=(p.phase+dt*5)%(Math.PI*2);p.targetBody=a.e*Math.PI/2;return true;
 }
 return false;
}
function combatSpeed100(p,i){if(!i.f&&!i.ads&&!p.traitHeld&&!(p.weapon==='sniper'&&p.traitCharge>0))return 1.4;return p.weapon==='smg'?1+.05*Math.floor((p.smgHits97||0)/3):p.weapon==='shotgun'?(p.sgLock97>0?.9:1):p.weapon==='assault'?(i.f&&!p.reloadProgress?.95:1):p.weapon==='sniper'?(p.traitHeld||p.traitCharge>0?.75:1):1}
// V126: treasure bonuses are derived exclusively from the authoritative five slots.
const crystalRules126=Object.freeze({attack:[.10,.30],defense:[.10,.30],speed:[.15,.30],skill:[.20,.60]});
function crystalBoost126(p,type){const rule=crystalRules126[type];if(!rule||!Array.isArray(p?.crystals126))return 0;return Math.min(rule[1],rule[0]*p.crystals126.slice(0,5).filter(v=>v?.type===type).length);}
function crystalDamage126(amount,victim,attacker){if(!(amount>0))return 0;return Math.max(1,Math.round(amount*(1+crystalBoost126(attacker,'attack'))*(1-crystalBoost126(victim,'defense'))));}
function movement(p,i,dt,c=config){if(p.hp<=0)return;let ox=p.x,oz=p.z;p.yaw=i.yaw;p.bodyYaw=p.targetBody=p.yaw;p.pitch=clamp(i.pitch,-1.2,i.fps?1.25:1.22);p.fps=i.fps;p.ads=adsAllowed64(p,i.ads);
if(climbRiver72(p,i,dt,c)||swimRiver56(p,i,dt,c)||swim44(p,i,dt,c))return;
if(climbRiver16(p,i,dt,c))return;
settleGround52(p,.32*c.size);if(p.grounded)p.jumps=0;
let slideDown=!!i.crouch,slideEdge=slideDown&&!p.crouchHeld131,slideInput=Math.hypot(i.x,i.z),movingInput=slideInput>.12,moveEdge=movingInput&&!p.moveHeld133,jumpEdge=!!i.j&&!p.prevJump,groundJump133=jumpEdge&&p.grounded;
p.crouchHeld131=slideDown;p.moveHeld133=movingInput;
if(!slideDown)p.crouchBlocked133=false;
if(!p.grounded&&slideDown)p.crouchBlocked133=true;
p.slideCooldown131=Math.max(0,(p.slideCooldown131||0)-dt);
p.wallKick133=Math.max(0,(p.wallKick133||0)-dt);p.wallReady134=Math.max(0,(p.wallReady134||0)-dt);
if(p.grounded){p.wallClimb133=0;p.wallJumped133=false;}
if(p.motion){p.slideLeft131=0;p.slideVX131=p.slideVZ131=0;p.slideJump133=false;p.wallReady134=0;}
const slideBase132=c.speed*(stage.water41&&p.y<-.05&&p.z<15?stage.water41.speed:1)*(p.speed48||1)*(1+crystalBoost126(p,'speed'))*weaponFor(p).speed*combatSpeed100(p,i);
// A new ground direction input may trigger a slide even if crouch was already held.
// Landing with both buttons still held is not a new ground input.
if(slideDown&&p.grounded&&!i.j&&!p.motion&&movingInput&&(slideEdge||moveEdge)&&p.slideCooldown131<=0){
 let mx=i.x/slideInput,mz=i.z/slideInput;
 p.slideVX131=(mx*Math.cos(p.yaw)+mz*Math.sin(p.yaw))*slideBase132*c.slideSpeed;p.slideVZ131=(-mx*Math.sin(p.yaw)+mz*Math.cos(p.yaw))*slideBase132*c.slideSpeed;
 p.slideLeft131=c.slideDuration;p.slideCooldown131=c.slideCooldown;p.wallReady134=0;p.slideJump133=false;p.crouchBlocked133=false;
}
// V134: slide into a wall (or slide-jump into it), then press jump while in contact.
// Only actual slide momentum/contact qualifies, not the ordinary slide cooldown.
let slideKickReady=!!(p.slideLeft131>0||p.wallReady134>0||p.slideJump133),wall133=null;
if(!p.motion&&p.wallKick133<=0&&jumpEdge&&slideKickReady){
 // Prefer the approach direction; allow releasing the stick at the moment of impact.
 wall133=wallContact133(p,i,c)||wallContact133(p,{...i,x:0,z:1},c);
 if(!wall133&&p.wallReady134>0)for(let [x,z] of [[1,0],[-1,0],[0,-1]]){wall133=wallContact133(p,{...i,x,z},c);if(wall133)break;}
}
let climb133=false;
if(wall133&&jumpEdge&&!p.wallJumped133&&slideKickReady){
 p.wallJumped133=true;p.wallKick133=.24;p.vy=c.wallJumpPower;p.grounded=false;p.slideLeft131=0;p.slideVX131=p.slideVZ131=0;p.slideJump133=false;p.wallReady134=0;p.crouchBlocked133=true;p.blastVX100=wall133[0]*c.wallJumpSpeed;p.blastVZ100=wall133[1]*c.wallJumpSpeed;
}else{
 if(jumpEdge&&p.grounded){p.vy=c.jumpPower;p.jumps=(p.jumps||0)+1;p.grounded=false;if(p.slideLeft131>0)p.slideJump133=true;if(slideDown)p.crouchBlocked133=true;}
 // Apex-inspired climb: jump toward a wall and keep forward input and jump held.
 // At the lip, ordinary horizontal collision allows stepping onto the roof once feet clear it.
 if(!p.motion&&!p.grounded&&!p.slideLeft131&&!p.wallJumped133&&i.j&&i.z>.12&&p.vy>=0&&(p.wallClimb133||0)<c.wallClimbDuration&&wallContact133(p,i,c,p.wallClimb133>0?.045:.28)){climb133=true;p.wallClimb133=Math.min(c.wallClimbDuration,(p.wallClimb133||0)+dt);p.vy=c.wallClimbSpeed;}
}
p.prevJump=!!i.j;
p.crouching131=slideDown&&p.grounded&&!p.crouchBlocked133;
let n=Math.max(1,Math.hypot(i.x,i.z)),mx=i.x/n,mz=i.z/n,vx=mx*Math.cos(p.yaw)+mz*Math.sin(p.yaw),vz=-mx*Math.sin(p.yaw)+mz*Math.cos(p.yaw),steps=Math.max(1,Math.ceil(dt*120)),s=dt/steps,r=.32*c.size;
for(let k=0;k<steps;k++){let oldY=p.y;if(!p.grounded){if(climb133){p.y+=c.wallClimbSpeed*s;p.vy=c.wallClimbSpeed;}else{p.y+=p.vy*s-.5*c.gravity*s*s;p.vy-=c.gravity*s;}if(stage.id!=='classic'&&p.vy>0&&blocked(p.x,p.y,p.z,r)){p.y=oldY;p.vy=0}if(p.vy<=0){let h=groundAt(p.x,p.z,oldY+(stage.id!=='classic'?groundTolerance52:0),r);if(stage.id!=='classic'){let ramp=rampAt(p.x,p.z,r,oldY);if(ramp!==null&&oldY>=ramp-rampLandingTolerance52)h=Math.max(h,ramp)}if(p.y<=h){p.y=h;p.vy=0;p.grounded=true}}}let speed=c.speed*(stage.water41&&p.y<-.05&&p.z<15?stage.water41.speed:1)*(p.speed48||1)*(1+crystalBoost126(p,'speed'))*weaponFor(p).speed*combatSpeed100(p,i),sliding=p.slideLeft131>0&&!p.motion,boost=p.crouching131?c.crouchSpeed:1,dx=((sliding?p.slideVX131:vx*speed*boost*(p.wallKick133>0?.2:1))+(p.blastVX100||0))*s,dz=((sliding?p.slideVZ131:vz*speed*boost*(p.wallKick133>0?.2:1))+(p.blastVZ100||0))*s;let wasGrounded132=p.grounded;p.blastVX100=(p.blastVX100||0)*Math.exp(-4*s);p.blastVZ100=(p.blastVZ100||0)*Math.exp(-4*s);let yy=slideStep132(p,p.x+dx,p.z,r,sliding);if(!blocked(p.x+dx,yy,p.z,r)){p.x+=dx;p.y=yy}else if(sliding){if(Math.abs(dx)>.0001)p.wallReady134=.35;p.slideVX131=0;}yy=slideStep132(p,p.x,p.z+dz,r,sliding);if(!blocked(p.x,yy,p.z+dz,r)){p.z+=dz;p.y=yy}else if(sliding){if(Math.abs(dz)>.0001)p.wallReady134=.35;p.slideVZ131=0;}if(climb133&&!p.grounded){let h=groundAt(p.x,p.z,p.y,.32*c.size);if(h>p.y-.12&&h>oldY+.001&&!blocked(p.x,h,p.z,r)){p.y=h;p.vy=0;p.grounded=true;climb133=false;}}if(stage.id!=='classic'){if(!p.grounded&&p.vy<=0){let h=groundAt(p.x,p.z,p.y+groundTolerance52,r);if(h>=p.y-.002){p.y=h;p.vy=0;p.grounded=true}}settleGround52(p,r)}else if(p.grounded&&groundAt(p.x,p.z,p.y,r)<p.y-.002)p.grounded=false;
if(p.slideJump133&&p.grounded){p.slideLeft131=0;p.slideVX131=p.slideVZ131=0;p.slideJump133=false;p.wallReady134=0;if(slideDown)p.crouchBlocked133=true;}
if(!p.grounded&&slideDown)p.crouchBlocked133=true;
if(sliding&&p.slideLeft131>0&&wasGrounded132&&p.grounded){let prev=p.slideLeft131,next=Math.max(0,prev-s),ratio=(1+(c.slideSpeed-1)*next/c.slideDuration)/(1+(c.slideSpeed-1)*prev/c.slideDuration);p.slideLeft131=next;p.slideVX131*=ratio;p.slideVZ131*=ratio;}if(sliding&&Math.hypot(p.slideVX131,p.slideVZ131)<.01)p.slideLeft131=0;if(!p.slideLeft131)p.slideVX131=p.slideVZ131=0;
}p.crouching131=slideDown&&p.grounded&&!p.crouchBlocked133;
if(stage.water41&&p.z>15&&p.y<=stage.water41.surface){returnWater44(p,r);return;}
if(stage.id!=='classic'&&(!insideStage(p.x,p.z,0)||p.y<(stage.minGround12===undefined?-.5:stage.minGround12-.45)||!Number.isFinite(p.y)||false)){let [x,z,y=0]=spawns[Math.abs(p.id||0)%spawns.length];faceCenter78(Object.assign(p,{x,y,z,vy:0,grounded:true}))}let m=Math.hypot(p.x-ox,p.z-oz);p.moving=m>.0001;p.phase=(p.phase+m*5)%(Math.PI*2);p.firing=(['shotgun','sniper'].includes(p.weapon)?!!p.traitRelease:!!i.f)&&(!i.heal||i.autoHeal)&&!p.reloadProgress&&p.ammo>0;p.targetBody=p.bodyYaw=p.yaw;
}
// V132: small solid steps are climbable during a slide; walls are not.
function wallContact133(p,i,c=config,minHeight=.28){
 const r=.32*c.size,dx=i.x*Math.cos(p.yaw)+i.z*Math.sin(p.yaw),dz=-i.x*Math.sin(p.yaw)+i.z*Math.cos(p.yaw),reach=.065;
 const probes=[[Math.sign(dx),0,Math.abs(dx)],[0,Math.sign(dz),Math.abs(dz)]].sort((a,b)=>b[2]-a[2]);
 for(let [nx,nz,strength] of probes){if(strength<.12)continue;let x=p.x+nx*reach,z=p.z+nz*reach;if(!insideStage(x,z,r)||!blocked(x,p.y,z,r))continue;
  if(nearby53(x,z,r).some(b=>b[3]>p.y+minHeight&&((b[5]||0)<p.y+.7*c.size)&&overlap(x,z,b,r)))return[-nx,-nz];
 }return null;
}
function slideStep132(p,x,z,r,sliding){let y=stepY(p.x,p.y,p.z,x,z,r,p.grounded);if(sliding&&p.grounded&&y<p.y-.035)y=p.y;if(sliding&&p.grounded&&blocked(x,y,z,r)){let h=groundAt(x,z,p.y+.22,r);if(h>p.y+.002&&h-p.y<=.22&&!blocked(x,h,z,r))return h;}return y;}
function cameraFor(p,c=config,orbit=true,prev=null,dt=1/30){let low=(p.crouching131||(p.slideLeft131>0&&!p.slideJump133))?.78*c.size:0,pivot=p.y+1.2*c.size-low;if(p.fps)return{x:p.x,y:p.y+1.65*c.size-low,z:p.z,d:0,pivotY:pivot};let py=prev?prev.pivotY+(pivot-prev.pivotY)*(1-Math.exp(-20*dt)):pivot,baseY=c.height-1.2*c.size,rad=Math.hypot(c.distance,baseY),baseElev=Math.atan2(baseY,c.distance),elev=orbit?clamp(.12-p.pitch,-1.35,1.35):baseElev,ux=-Math.sin(p.yaw)*Math.cos(elev),uz=-Math.cos(p.yaw)*Math.cos(elev),uy=Math.sin(elev),allowed=rad;// V53 camera uses the same deterministic collision distance on server and client.
let origin=[p.x+ux*.12,py+uy*.12,p.z+uz*.12],dir=[ux,uy,uz],hit=wallRay(origin,dir,.13);if(uy<0){let floor=groundAt(p.x,p.z,p.y,0);hit=Math.min(hit,Math.max(0,(origin[1]-floor-.10)/-uy));}if(hit+.12<=rad)allowed=Math.max(.12,hit+.12-.16);let d=prev?Math.min(allowed,prev.d+(allowed-prev.d)*(1-Math.exp(-9*dt))):allowed;return{x:p.x+ux*d,y:py+uy*d,z:p.z+uz*d,d,pivotY:py,compressed98:d<rad-.15}}
function weaponRange70(p){let w=weaponFor(p);return p.weapon==='sniper'&&w.range>=150?Infinity:w.range}
function rangeLimit69(p,o,d){let R=weaponRange70(p);if(R===Infinity)return Infinity;let v=[o[0]-p.x,o[1]-(p.y+.55),o[2]-p.z],b=v.reduce((n,x,k)=>n+x*d[k],0),disc=b*b+R*R-v.reduce((n,x)=>n+x*x,0);return Math.max(0,-b+Math.sqrt(Math.max(0,disc)))}
// V126: match the actual training prop geometry, including rotation of the mannequin.
// Fixed target: the gold centre on each side is the headshot-equivalent zone.
function practiceHit126(e,o,d){const y=e.y||0,angle=e.bodyYaw||0,co=Math.cos(angle),si=Math.sin(angle),x=o[0]-e.x,z=o[2]-e.z,origin=[co*x-si*z,o[1]-y,si*x+co*z],dir=[co*d[0]-si*d[2],d[1],si*d[0]+co*d[2]],box=(a,b)=>raybox(origin,dir,a,b);let body,head;if(e.mannequin74){body=box([-.17,.32,-.12],[.17,.76,.12]);for(let k of [-1,1]){let x=k*.11;body=Math.min(body,box([x-.065,0,-.09],[x+.065,.32,.09]));x=k*.24;body=Math.min(body,box([x-.06,.34,-.07],[x+.06,.74,.07]));}head=box([-.15,.76,-.135],[.15,1.07,.135]);}else{body=Math.min(box([-.08,0,-.08],[.08,.52,.08]),box([-.275,.45,-.275],[.275,1.11,.275]),box([-.18,.60,-.279],[.18,.96,.279]),box([-.279,.60,-.18],[.279,.96,.18]));head=Math.min(box([-.08,.70,-.283],[.08,.86,.283]),box([-.283,.70,-.08],[.283,.86,.08]));}return {t:Math.min(body,head),headshot:Number.isFinite(head)&&head<=body+1e-6};}
function aimTarget(p,targets,cam,c=config){let o=cam.compressed98?[p.x,p.y+1.65*c.size,p.z]:[cam.x,cam.y,cam.z],d=[Math.sin(p.yaw)*Math.cos(p.pitch),Math.sin(p.pitch),Math.cos(p.yaw)*Math.cos(p.pitch)],limit=Math.min(rangeLimit69(p,o,d),wallRay(o,d)),enemy=null,headshot=false;if(stage.id!=='skypark'&&stage.id!=='port'&&stage.id!=='onsen'&&d[1]<-.0001)limit=Math.min(limit,-o[1]/d[1]);for(let e of targets){if(e===p||e.id===p.id||e.hp<=0||e.dead)continue;if(e.practiceTarget){const q=practiceHit126(e,o,d);if(q.t<limit){enemy=e;limit=q.t;headshot=q.headshot;}continue;}let r=e.practiceTarget?.283:.66*c.size,h=e.practiceTarget?1.11:1.80*c.size,y=e.y||0,neck=y+1.28*c.size;let t=raybox(o,d,[e.x-r,y,e.z-r],[e.x+r,e.practiceTarget?y+h:neck,e.z+r]);let hr=.37*c.size;let ht=e.practiceTarget?Infinity:raybox(o,d,[e.x-hr,neck,e.z-hr],[e.x+hr,y+h,e.z+hr]);let nearest=Math.min(t,ht);if(nearest<limit){enemy=e;limit=nearest;headshot=ht<t}}if(!Number.isFinite(limit)){const [a,b,c0,d0]=stage.bounds;limit=Math.max(220,Math.hypot(b-a,d0-c0)*2);}return{point:o.map((v,i)=>v+d[i]*limit),enemy,headshot,o,d,limit}}
function bob(p,c=config){return p.moving&&p.grounded&&!p.crouching131&&!(p.slideLeft131>0)?Math.abs(Math.sin(p.phase))*.045*c.size:0}
function aimBody(p,t,dt,c=config){p.targetBody=p.bodyYaw=p.yaw;let dx=t[0]-p.x,dy=t[1]-(p.y+.91*c.size+bob(p,c)),dz=t[2]-p.z;let desired=p.firing?clamp(Math.atan2(dy,Math.hypot(dx,dz)),-1.35,1.35):clamp(p.pitch,-1.35,1.35);p.gunPitch+=(desired-p.gunPitch)*(1-Math.exp(-25*dt))}
function muzzlePos(p,cam,c=config){if(p.fps){let f=[Math.sin(p.yaw)*Math.cos(p.pitch),Math.sin(p.pitch),Math.cos(p.yaw)*Math.cos(p.pitch)],r=[Math.cos(p.yaw),0,-Math.sin(p.yaw)],u=[-Math.sin(p.yaw)*Math.sin(p.pitch),Math.cos(p.pitch),-Math.cos(p.yaw)*Math.sin(p.pitch)];return[cam.x,cam.y,cam.z].map((v,i)=>v+f[i]*.42+r[i]*.11-u[i]*.13)}let muzzle=({pistol:.70,smg:.83,shotgun:1.08,assault:.975,sniper:1.23}[p.weapon]||.975)*c.size,z=muzzle*Math.cos(p.gunPitch),x=.16*c.size;return[p.x+x*Math.cos(p.yaw)+z*Math.sin(p.yaw),p.y+.91*c.size+bob(p,c)+muzzle*Math.sin(p.gunPitch),p.z-x*Math.sin(p.yaw)+z*Math.cos(p.yaw)]}
function fire(p,targets,cam,c=config){let target=aimTarget(p,targets,cam,c);let b=target.point, floor97=p.weapon==='assault'&&!target.enemy&&target.d[1]<-.001&&Math.abs(groundAt(b[0],b[2],b[1]+.025,0)-b[1])<.025&&target.limit<rangeLimit69(p,target.o,target.d)-.001;let a=muzzlePos(p,cam,c),origin=[p.x,p.y+.91*c.size,p.z],toMuzzle=a.map((v,k)=>v-origin[k]),toHit=b.map((v,k)=>v-a[k]);let pre=wallRay(origin,toMuzzle),hit=wallRay(a,toHit);if(pre<.995)return{a:origin,b:origin.map((v,k)=>v+toMuzzle[k]*pre),enemy:null,headshot:false,floor97:false};if(hit<.995)return{a,b:a.map((v,k)=>v+toHit[k]*hit),enemy:null,headshot:false,floor97:false};return{a,b,enemy:target.enemy,headshot:target.headshot,floor97}}
function combat(p,i,dt){let w=weaponFor(p);if(p.hp<=0)return;p.healWait117=Math.max(0,(p.healWait117||0)-dt);p.healProgress=p.autoHealProgress=p.regen=0;if(p.weapon==='assault')return;if((i.reload&&!p.reloadHeld&&p.ammo<w.magazine||p.ammo<=0&&p.ammo<w.magazine)&&!p.reloadProgress){p.reloadProgress=w.reload*(p.reload48||1);let hits97=p.smgHits97,idle97=p.smgIdle97,burst=p.burst100;resetTrait(p);p.burst100=burst||0;if(p.weapon==='smg'){p.smgHits97=hits97||0;p.smgIdle97=idle97||0;}}p.reloadHeld=!!i.reload;if(p.reloadProgress>0){p.reloadProgress=Math.max(0,p.reloadProgress-dt);if(p.reloadProgress<1e-8){p.reloadProgress=0;p.ammo=w.magazine}}}
// V46: shared deterministic weapon rules, inputs only on server.
function resetTrait(p){Object.assign(p,{heat121:0,heatIdle121:0,coolTotal121:0,burst100:0,smgHits97:0,smgIdle97:0,sgLock97:0,traitCharge:0,traitShotCharge:0,traitHeld:false,traitAdsMode99:false,traitRelease:false,traitCombo:0,traitTarget:null,cockRemaining:0})}
function adsAllowed64(p,requested){return !!requested&&p.hp>0&&!p.reloadProgress&&p.ammo>0&&!(p.cockRemaining>1e-8)}
function heatCurve127(h){let t=clamp((h-35)/55,0,1);return t*t*(3-2*t)}
function heatGain127(h){return 3-1.8*heatCurve127(h)}
function heatLoss127(h){return 2+38*(1-heatCurve127(h))}
function heatTick121(p,i,dt){if(p.hp<=0)return;p.reloadProgress=0;p.coolTotal121=0;p.reloadHeld=false;if(i.f&&!i.cancelFire&&!p.blockFire48){p.heatIdle121=0;return;}let old=p.heatIdle121||0;p.heatIdle121=old+dt;p.heat121=Math.max(0,(p.heat121||0)-heatLoss127(p.heat121||0)*Math.max(0,p.heatIdle121-Math.max(.2,old)));}
function beginHeatShot121(p){if(p.weapon==='assault'){p.heat121=Math.min(100,(p.heat121||0)+heatGain127(p.heat121||0));p.heatIdle121=0;}}
function weaponInput(p,i,dt,ready=true,ammo=p.ammo){let w=weaponFor(p);if(p.weapon==='assault'){heatTick121(p,i,dt);ammo=w.magazine;p.ammo=ammo;i={...i,reload:false};}p.sgLock97=Math.max(0,(p.sgLock97||0)-dt);if(p.weapon==='smg'){if(!p.reloadProgress)p.smgIdle97=(p.smgIdle97||0)+dt;if(p.smgIdle97>=2.5){p.smgHits97=Math.max(0,(p.smgHits97||0)-3);p.smgIdle97=2;}p.traitCharge=Math.floor((p.smgHits97||0)/3)/5;}p.traitRelease=false;let wasCocking=(p.cockRemaining||0)>1e-8;p.cockRemaining=Math.max(0,(p.cockRemaining||0)-dt);if(p.cockRemaining<1e-8)p.cockRemaining=0;if(wasCocking&&p.weapon==='sniper'){p.ads=false;p.traitCharge=0;}let valid=p.hp>0&&ammo>0&&!p.reloadProgress&&(!i.heal||i.autoHeal)&&!i.reload&&!i.cancelFire;if(!valid){p.traitCharge=0;p.traitShotCharge=0;p.traitHeld=false;if(p.reloadProgress||ammo<=0||p.hp<=0){p.traitCombo=0;p.traitTarget=null;p.cockRemaining=0}return false}let down=!!i.f;if(p.weapon==='sniper'&&p.traitAdsMode99!==!!i.adsMode99){p.traitAdsMode99=!!i.adsMode99;p.traitHeld=false;p.traitCharge=0;}if(p.weapon==='shotgun'){p.traitCharge=i.ads?clamp((p.traitCharge||0)+dt/w.chargeTime,0,1):0;p.traitHeld=!!i.ads;p.traitRelease=down&&ready;p.traitShotCharge=p.traitCharge;return p.traitRelease}if(p.weapon==='sniper'){if(i.adsMode99){let pressed=down&&!p.traitHeld;p.traitHeld=down;if(!i.ads)p.traitCharge=0;else if(ready&&!p.cockRemaining)p.traitCharge=clamp((p.traitCharge||0)+dt/w.chargeTime,0,1);p.traitRelease=pressed&&ready&&!p.cockRemaining;return !!p.traitRelease}if(down){p.traitHeld=true;if(ready&&!p.cockRemaining)p.traitCharge=clamp((p.traitCharge||0)+dt/w.chargeTime,0,1);return false}let release=p.traitHeld&&ready&&!p.cockRemaining;p.traitHeld=false;p.traitRelease=!!release;if(!release)p.traitCharge=0;return !!release}return down&&ready&&!p.cockRemaining}
function shotInterval(p){let w=weaponFor(p);return (p.weapon==='smg'?w.fireInterval/(1+ .50*Math.floor((p.smgHits97||0)/3)/5):w.fireInterval)/(p.weapon==='sniper'?1:(p.rate48||1))}
function damageFor(p,headshot=false,attacker={}){let w=weaponFor(attacker),damage=headshot?w.headDamage:w.damage,m=1;if(attacker.weapon==='pistol'&&attacker.traitTarget===p.id)m+=w.comboBonus*Math.min(w.comboCap,attacker.traitCombo||0);if(attacker.weapon==='sniper'){let q=clamp(attacker.traitCharge||0,0,1),goal=Math.round(balance.maxHP*(headshot?1:.7));return Math.round(damage+(goal-damage)*q)}if(attacker.weapon==='assault'){let q=clamp((attacker.heat121||0)/100,0,1);let bonus=1+clamp((q-.5)/.2,0,1)+clamp((q-.7)/.2,0,1);return Math.round(damage+(headshot?6:5)*q+bonus);}if(attacker.weapon==='smg'){let distance=Math.hypot((p.x||0)-(attacker.x||0),(p.y||0)-(attacker.y||0),(p.z||0)-(attacker.z||0));return Math.max(1,2+Math.round((damage-2)*(1-(4/7)*clamp(distance/w.range,0,1))));}return Math.round(damage*m)}
function finishShot(p,hitId,ammo=p.ammo){if(p.weapon==='assault'){p.reloadProgress=p.coolTotal121=0;}p.autoHealProgress=0;if(p.weapon==='shotgun')p.sgLock97=.3;if(p.weapon==='smg'&&hitId!=null){p.smgHits97=Math.min(15,(p.smgHits97||0)+1);p.smgIdle97=0;p.traitCharge=Math.floor(p.smgHits97/3)/5;}let w=weaponFor(p);if(p.weapon==='pistol'){if(hitId==null){p.traitTarget=null;p.traitCombo=0}else{p.traitCombo=hitId===p.traitTarget?Math.min(w.comboCap,(p.traitCombo||0)+1):1;p.traitTarget=hitId}}if(p.weapon==='sniper'){p.cockRemaining=ammo>0?shotInterval(p):0;p.cockTotal58=p.cockRemaining;if(p.cockRemaining>0)p.ads=false;p.traitCharge=0}p.traitRelease=false;p.traitShotCharge=0}
function traitDescription(id){let w=weapons[id];if(!w)return '';switch(id){case 'pistol':return `同じ敵に連続命中：次弾 +${Math.round(w.comboBonus*100)}%／最大 +${Math.round(w.comboBonus*w.comboCap*100)}%`;case 'shotgun':return `散弾を発射・全弾命中で撃破`;case 'smg':return `近いほど高威力・3命中ごとに加速：移動最大+25%・連射最大+50%`;case 'assault':return `弾数無限・リロード不要・熱量100%でも連射可能・熱量が高いほど威力上昇・射撃停止で自然冷却`;case 'sniper':return `ADSあり：照準中にチャージし射撃ボタンで発射／なし：射撃長押し・離して発射。${w.chargeTime}秒で最大威力（射程は常時無限）（頭部100%・胴体70%）`;default:return '安定射撃：発動条件なし'}}

function fireVolley(p,targets,cam,c=config){let w=weaponFor(p);return Array.from({length:w.pellets},(_,i)=>{if(i===0)return fire(p,targets,cam,c);let a=i*2.3999632297,r=w.spread*Math.sqrt(i/(w.pellets-1))*(p.ads?.65:1)*(p.weapon==='shotgun'?1-(1-w.spreadMin)*(p.traitShotCharge||0):1);return fire({...p,yaw:p.yaw+Math.cos(a)*r,pitch:clamp(p.pitch+Math.sin(a)*r,-1.2,1.25)},targets,cam,c)})}
// Compact binary snapshots: 8-byte header + 32 bytes per player.
function encodeSnapshot(s){const count=s.players.length,b=new ArrayBuffer(8+59*count),v=new DataView(b);v.setUint8(0,0x42);v.setUint8(1,8);v.setUint16(2,count,true);v.setUint32(4,s.tick,true);for(let i=0;i<count;i++){let a=s.players[i],o=8+i*59;v.setUint32(o,a[0],true);for(let j=1;j<=3;j++)v.setInt16(o+2+2*j,Math.round(a[j]*100),true);for(let j=4;j<=7;j++)v.setInt16(o+2+2*j,Math.round(Math.atan2(Math.sin(a[j]),Math.cos(a[j]))*10000),true);v.setUint8(o+18,a[8]);v.setUint16(o+19,Math.min(65535,a[9]),true);v.setUint16(o+21,Math.round(((a[10]%(2*Math.PI)+2*Math.PI)%(2*Math.PI))*10000),true);v.setUint8(o+23,a[11]);v.setInt16(o+24,Math.round(a[12]*100),true);v.setUint32(o+26,a[13]>>>0,true);v.setUint16(o+30,Math.round(clamp(a[14]-s.time,0,10)*1000),true);v.setUint8(o+32,a[15]??15);v.setUint16(o+33,Math.round((a[16]||0)*1000),true);v.setUint16(o+35,Math.round((a[17]||0)*1000),true);v.setUint8(o+37,((a[18]||0)&7)|((a[19]??3)<<3)|(a[20]?64:0)|(a[21]?128:0));v.setInt16(o+38,Math.round((a[22]||0)*100),true);v.setInt16(o+40,Math.round((a[23]||0)*100),true);v.setUint8(o+42,Math.round(clamp(a[24]||0,0,100)*2));v.setUint8(o+43,Math.round((a[25]||0)*10));v.setUint16(o+44,Math.round(clamp(a[26]||0,0,3)*1000),true);v.setUint16(o+46,Math.round(clamp(a[27]||0,0,3)*1000),true);v.setInt16(o+48,Math.round(clamp(a[28]||0,-327,327)*100),true);v.setInt16(o+50,Math.round(clamp(a[29]||0,-327,327)*100),true);v.setUint8(o+52,(a[30]?1:0)|(a[31]?2:0)|(a[32]?4:0)|(a[33]?8:0)|(a[34]?16:0)|(a[35]?32:0));v.setUint16(o+53,Math.round(clamp(a[36]||0,0,2)*1000),true);v.setUint16(o+55,Math.round(clamp(a[37]||0,0,1)*1000),true);v.setUint16(o+57,Math.round(clamp(a[38]||0,0,1)*1000),true)}return b}
function decodeSnapshot(b){const v=new DataView(b);if(b.byteLength<8||v.getUint8(0)!==0x42||v.getUint8(1)!==8)return null;let n=v.getUint16(2,true),tick=v.getUint32(4,true),time=tick/30;if(n>16||b.byteLength!==8+59*n)return null;let players=[];for(let i=0;i<n;i++){let o=8+i*59,a=[v.getUint32(o,true)];for(let j=1;j<=3;j++)a.push(v.getInt16(o+2+2*j,true)/100);for(let j=4;j<=7;j++)a.push(v.getInt16(o+2+2*j,true)/10000);a.push(v.getUint8(o+18),v.getUint16(o+19,true),v.getUint16(o+21,true)/10000,v.getUint8(o+23),v.getInt16(o+24,true)/100,v.getUint32(o+26,true),time+v.getUint16(o+30,true)/1000,v.getUint8(o+32),v.getUint16(o+33,true)/1000,v.getUint16(o+35,true)/1000,v.getUint8(o+37)&7,(v.getUint8(o+37)>>3)&7,!!(v.getUint8(o+37)&64),Number(!!(v.getUint8(o+37)&128)));a.push(v.getInt16(o+38,true)/100,v.getInt16(o+40,true)/100,v.getUint8(o+42)/2,v.getUint8(o+43)/10,v.getUint16(o+44,true)/1000,v.getUint16(o+46,true)/1000,v.getInt16(o+48,true)/100,v.getInt16(o+50,true)/100,!!(v.getUint8(o+52)&1),!!(v.getUint8(o+52)&2),!!(v.getUint8(o+52)&4),!!(v.getUint8(o+52)&8),!!(v.getUint8(o+52)&16),!!(v.getUint8(o+52)&32),v.getUint16(o+53,true)/1000,v.getUint16(o+55,true)/1000,v.getUint16(o+57,true)/1000);players.push(a)}return{kind:'state',tick,time,players}}

// V48: common ability simulation. All time is in simulation seconds.
const abilityConfig={max:100,regen:4,skillDelay:2,grapple:{cost:25,range:35,speed:4,duration:2.5},wall:{cost:35,duration:10,hp:2.25,width:4,height:2.5,distance:2},scan:{cost:30,range:100,duration:5},dash:{cost:20,distance:5,duration:.25,window:10},gravity:{cost:30,range:25,radius:6,duration:6,slow:.50,flight:.20},overdrive:{cost:100,duration:12,speed:1.3,rate:1.4,reload:.55},rewind:{cost:100,seconds:8,record:.1,heal:0},strike:{cost:100,range:45,radius:8,delay:1.2,damage:.75},slash:{cost:100,windup:.20,distance:30,duration:.4,width:11,damage:.70},autoaim:{cost:100,duration:8,range:100}};
const ults48=['overdrive','rewind','strike','slash','autoaim'],skills48=['grapple','wall','scan','dash','gravity',...ults48];
function abilityInit(p,old=null,carry=false){p.blastVX100=p.blastVZ100=0;p.jamUntil97=0;p.jamImmune97=0;p.skill=skills48.includes(old?.skill)?old.skill:'dash';p.ult=skills48.includes(old?.ult)?old.ult:'scan';p.gauge=carry?clamp(old?.gauge||0,0,abilityConfig.max):0;p.skillUntil=carry?(old?.skillUntil||0):0;p.ultUntil=carry?(old?.ultUntil||0):0;p.activeSkill=null;p.activeUlt=null;p.motion=null;p.history48=[];p.scan48=[];p.scanOrigin56=null;p.scanUntil=0;p.scannedUntil=0;p.nextRecord48=0;p.speed48=1;p.rate48=1;p.reload48=1;p.lock48=null;p.blockFire48=false;return p}
function activeAbility71(p,id){return [p.activeSkill,p.activeUlt].find(a=>a?.id===id)||null}
function dashDisplay71(p,now){return [p.activeSkill,p.activeUlt].find(a=>a?.id==='dash'&&a.end>now&&a.remaining>0)||null}
function clearAbility71(p,id){for(const k of ['activeSkill','activeUlt'])if(p[k]?.id===id)p[k]=null}
function abilityWorld(){return {objects:[],serial:0}}
// Only actual floor hits, not enemies, walls or range endpoints. One bounded list.
function paint97(world,p,s,now){if(p.weapon!=='assault'||s.enemy||s.wall||!s.floor97)return false;let [x,y,z]=s.b;if(!insideStage(x,z,0))return false;let own=world.objects.filter(o=>o.kind==='paint97'&&o.owner===p.id);if(own.length>=20)world.objects.splice(world.objects.indexOf(own[0]),1);world.objects.push({id:++world.serial,kind:'paint97',owner:p.id,team:p.team,x,y,z,radius:.6,start:now,end:now+2});return true;}
function jamTick97(world,players,now){for(let o of world.objects){if(o.kind!=='paint97'||o.end<=now)continue;for(let p of players){if(p.hp<=0||p.id===o.owner||(Number.isFinite(o.team)&&p.team===o.team)||(p.jamImmune97||0)>now||Math.abs(p.y-o.y)>.18)continue;let dx=p.x-o.x,dz=p.z-o.z;if(dx*dx+dz*dz<=.36){p.jamUntil97=now+3;p.jamImmune97=now+6;}}}}
function abilityEquip(p,kind,id){if(!['skill','ult'].includes(kind)||!skills48.includes(id))return false;if(kind==='skill')p.skill=id;else p.ult=id;return true}
function abilityAlive(p){return p&&p.hp>0&&!p.dead}
function abilityEnemy(p,e){return abilityAlive(e)&&e!==p&&e.id!==p.id&&!(Number.isFinite(p.team)&&Number.isFinite(e.team)&&p.team===e.team)}
function abilityPoint(p,i,range,ground=false){let pose={...p,yaw:i.yaw,pitch:i.pitch,fps:i.fps},cam=cameraFor(pose),o=[cam.x,cam.y,cam.z],d=[Math.sin(i.yaw)*Math.cos(i.pitch),Math.sin(i.pitch),Math.cos(i.yaw)*Math.cos(i.pitch)],t=wallRay(o,d);if(d[1]<-.00001)t=Math.min(t,-o[1]/d[1]);if(!Number.isFinite(t))return null;let q=o.map((v,k)=>v+d[k]*t);if(Math.hypot(q[0]-p.x,q[1]-(p.y+.45),q[2]-p.z)>range)return null;if(ground){q[0]-=d[0]*.06;q[2]-=d[2]*.06;q[1]=groundAt(q[0],q[2],q[1]+.07,0);if(!insideStage(q[0],q[2]))return null;}return q}
function abilitySafe(q,players=[],p=null){return q.every(Number.isFinite)&&insideStage(q[0],q[2],.7)&&q[1]>=0&&q[1]<20&&!blocked(q[0],q[1],q[2],.32*config.size)&&!players.some(e=>abilityAlive(e)&&e.id!==p?.id&&Math.hypot(e.x-q[0],(e.y||0)-q[1],e.z-q[2])<.6)}
function abilityWallHit(world,o,d,owner=null){let best=null,t=Infinity;for(let w of world?.objects||[]){if(w.kind!=='wall'||w.hp<=0||w.owner===owner)continue;let n=[Math.sin(w.yaw),Math.cos(w.yaw)],r=[Math.cos(w.yaw),-Math.sin(w.yaw)],dx=o[0]-w.x,dz=o[2]-w.z;let q=raybox([dx*r[0]+dz*r[1],o[1]-w.y,dx*n[0]+dz*n[1]],[d[0]*r[0]+d[2]*r[1],d[1],d[0]*n[0]+d[2]*n[1]],[-w.width/2,0,-.055],[w.width/2,w.height,.055]);if(q<t){t=q;best=w}}return{t,wall:best}}
function abilityTerrainLOS(o,b){return wallRay(o,b.map((v,k)=>v-o[k]))>=.995}
function abilityLOS(world,o,b,owner=null){let d=b.map((v,k)=>v-o[k]);return abilityTerrainLOS(o,b)&&abilityWallHit(world,o,d,owner).t>=.995}
function abilityDirection(i){let x=i.x||0,z=i.z||0,n=Math.hypot(x,z);if(n<.01){x=0;z=1;n=1}return [(x*Math.cos(i.yaw)+z*Math.sin(i.yaw))/n,0,(-x*Math.sin(i.yaw)+z*Math.cos(i.yaw))/n]}
// Find a collision-free route around the edge of an elevated deck, not through its floor.
function grappleRoute49(p,q,a){let start=[p.x,p.y,p.z],best=null,bestLen=Infinity;const clear=(u,v)=>{let n=Math.ceil(Math.hypot(...v.map((x,k)=>x-u[k]))/.08);for(let j=1;j<=n;j++){let f=j/n,pt=u.map((x,k)=>x+(v[k]-x)*f);if(!abilitySafe(pt))return false}return true};for(let b of solids){if(p.y>=b[3]-.05||q[1]<(b[7]==='deck'?(b[5]||0)-.06:b[3]-.85)||q[1]>b[3]+.06||!overlap(q[0],q[2],b,.06))continue;let [x,z,w,h,d]=b;for(let [ex,ez,nx,nz] of [[x-w/2,clamp(q[2],z-d/2+.1,z+d/2-.1),-1,0],[x+w/2,clamp(q[2],z-d/2+.1,z+d/2-.1),1,0],[clamp(q[0],x-w/2+.1,x+w/2-.1),z-d/2,0,-1],[clamp(q[0],x-w/2+.1,x+w/2-.1),z+d/2,0,1]]){for(let offset of [.45,.8,1.2]){let out=[ex+nx*offset,p.y,ez+nz*offset],up=[out[0],h+.045,out[2]],inside=[ex-nx*.5,h+.045,ez-nz*.5],path=[out,up,inside],len=0,prev=start,ok=true;if(groundAt(inside[0],inside[2],h+.06)<h-.01)continue;for(let v of path){len+=Math.hypot(...v.map((x,k)=>x-prev[k]));if(!clear(prev,v)){ok=false;break}prev=v}if(ok&&len<=config.speed*.5*a.speed*a.duration&&len<bestLen){best=path;bestLen=len}}}}return best}
function abilityEnergy72(p,slot){return p.gauge||0}
function abilityStatus72(p,slot,now){if((p.jamUntil97||0)>now)return {id:p[slot],active:p[slot==='ult'?'activeUlt':'activeSkill'],delay:0,energy:abilityEnergy72(p,slot),available:false,reason:'ジャミング'};let id=p[slot],a=abilityConfig[id],active=p[slot==='ult'?'activeUlt':'activeSkill'],delay=Math.max(0,(p[slot==='ult'?'ultUntil':'skillUntil']||0)-now),energy=abilityEnergy72(p,slot);if(!abilityAlive(p)||!a)return {id,active,delay,energy,available:false,reason:'使用不可'};if(active?.id==='grapple'&&p.motion?.slot===slot&&p.motion.id==='grapple')return {id,active,delay,energy,available:true,reason:''};if(active?.id==='dash'&&active.end>now&&active.remaining>0)return {id,active,delay,energy,available:!p.motion||p.motion.slot!==slot,reason:'移動中'};let reason=active?'効果中':delay>1e-7?'クールタイム':energy+1e-7<a.cost?'ゲージ不足':p.motion?.slot===slot&&['dash','grapple','slash'].includes(id)?'移動中':'';return {id,active,delay,energy,available:!reason,reason};}
function stopMotion72(p){let m=p.motion;if(!m)return;p.motion=null;if(m.id!=='dash'){let k=m.slot==='ult'?'activeUlt':'activeSkill';if(p[k]?.id===m.id)p[k]=null}}
function abilityUse(p,slot,i,world,players,now,emit=()=>{}){if((p.jamUntil97||0)>now||!abilityAlive(p)||i.cancelFire||!['skill','ult'].includes(slot))return false;let id=slot==='ult'?p.ult:p.skill,a=abilityConfig[id],activeKey=slot==='ult'?'activeUlt':'activeSkill',untilKey=slot==='ult'?'ultUntil':'skillUntil',active=p[activeKey];if(!a)return false;if(id==='grapple'&&active?.id==='grapple'&&p.motion?.id==='grapple'&&p.motion.slot===slot){p.motion=null;p[activeKey]=null;return true}if(id==='dash'&&active?.id==='dash'&&now<active.end&&(!p.motion||p.motion.slot!==slot)&&(active.remaining||0)>0){stopMotion72(p);active.remaining--;endProtection111(p);p.motion={id,slot,dir:abilityDirection(i),speed:a.distance/a.duration,start:now,end:now+a.duration};emit({kind:'abilityCast',id:p.id,ability:id});return true}if(!abilityStatus72(p,slot,now).available)return false;let q=null,record=null,wallWidth100=null;if(id==='grapple'||id==='strike'||id==='gravity'){q=abilityPoint(p,i,a.range,id!=='grapple');if(!q&&id==='strike'){let x=p.x+Math.sin(i.yaw)*a.range*.7,z=p.z+Math.cos(i.yaw)*a.range*.7;let [mn,mx,zn,zx]=stage.bounds;x=clamp(x,mn+.8,mx-.8);z=clamp(z,zn+.8,zx-.8);let y=groundAt(x,z,Math.max(0,p.y+.1),0);if(insideStage(x,z))q=[x,y,z]}if(!q||id==='grapple'&&Math.hypot(q[0]-p.x,q[1]-(p.y+.45),q[2]-p.z)<.65)return false}if(id==='wall'){if(world.objects.some(o=>o.kind==='wall'&&o.owner===p.id&&o.slot===slot))return false;q=[p.x+Math.sin(i.yaw)*a.distance,p.y,p.z+Math.cos(i.yaw)*a.distance];let clear=k=>!(!abilitySafe([q[0]+Math.cos(i.yaw)*k,q[1],q[2]-Math.sin(i.yaw)*k])||(stage.id!=='classic'&&solids.some(b=>q[1]+a.height>(b[5]||0)+.002&&q[1]<b[3]-.002&&overlap(q[0]+Math.cos(i.yaw)*k,q[2]-Math.sin(i.yaw)*k,b,.055)&&!(b[7]==='step'&&rampAt(q[0]+Math.cos(i.yaw)*k,q[2]-Math.sin(i.yaw)*k)!==null&&q[1]>=rampAt(q[0]+Math.cos(i.yaw)*k,q[2]-Math.sin(i.yaw)*k)-.15))));if(!clear(0))return false;let lo=0,hi=0;for(let k=.05;k<=a.width/2+.001;k+=.05){if(!clear(-k))break;lo=-k;}for(let k=.05;k<=a.width/2+.001;k+=.05){if(!clear(k))break;hi=k;}if(hi-lo<.15)return false;let mid=(lo+hi)/2;q[0]+=Math.cos(i.yaw)*mid;q[2]-=Math.sin(i.yaw)*mid;wallWidth100=hi-lo;}if(id==='gravity'&&world.objects.some(o=>o.kind==='gravity'&&o.owner===p.id&&o.slot===slot))return false;if(id==='rewind'){let h=p.history48||[],idx=h.findIndex(v=>v.t>=now-a.seconds-1e-7);if(idx<0)idx=0;record=h.slice(idx).find(v=>abilitySafe([v.x,v.y,v.z],players,p));if(!record)return false}
 if(['dash','grapple','slash','rewind'].includes(id))stopMotion72(p);endProtection111(p);p.gauge=Math.max(0,abilityEnergy72(p,slot)-a.cost);if(!ults48.includes(id))p[untilKey]=now+abilityConfig.skillDelay;const obj=(kind,point,extra)=>{let o={id:++world.serial,kind,owner:p.id,slot,x:point[0],y:point[1],z:point[2],...extra};world.objects.push(o);return o};
 switch(id){case 'dash':p.motion={id,slot,dir:abilityDirection(i),speed:a.distance/a.duration,start:now,end:now+a.duration};p[activeKey]={id,end:now+a.window,remaining:4};break;case 'grapple':{let path=grappleRoute49(p,q,a);let v=[q[0]-p.x,Math.max(0,q[1]-.45)-p.y,q[2]-p.z],n=Math.hypot(...v);p.motion={id,slot,dir:v.map(x=>x/(n||1)),target:q,path,speed:3*a.speed,start:now,end:now+a.duration};p[activeKey]={id,end:now+a.duration};break}case 'wall':{let o=obj(id,q,{yaw:i.yaw,width:wallWidth100??a.width,height:a.height,hp:Math.round(balance.maxHP*a.hp),maxHP:Math.round(balance.maxHP*a.hp),end:now+a.duration});p[activeKey]={id,end:o.end,object:o.id};break}case 'scan':p.scanOrigin56={x:p.x,y:p.y,z:p.z,radius:a.range};p.scan48=players.filter(e=>abilityEnemy(p,e)).map(e=>{e.scannedUntil=now+a.duration;return {x:e.x,y:e.y||0,z:e.z,id:e.id}});p.scanUntil=now+a.duration;p.nextScan58=now+.2;p[activeKey]={id,end:p.scanUntil};break;case 'gravity':{let o=obj(id,q,{from:[p.x,p.y+.7,p.z],start:now+a.flight,end:now+a.flight+a.duration,radius:a.radius});p[activeKey]={id,end:o.end,object:o.id};break}case 'overdrive':case 'autoaim':p[activeKey]={id,end:now+a.duration};break;case 'rewind':p.motion=null;clearAbility71(p,'grapple');Object.assign(p,{x:record.x,y:record.y,z:record.z,hp:Math.min(balance.maxHP,Math.max(p.hp,record.hp??p.hp)),vy:0,grounded:false,slideLeft131:0,slideVX131:0,slideVZ131:0,slideJump133:false,slideCooldown131:0,wallKick133:0,wallReady134:0});p.camera=null;break;case 'strike':{let o=obj(id,q,{radius:a.radius,end:now+a.delay});p[activeKey]={id,end:o.end,object:o.id};break}case 'slash':p.motion={id,slot,dir:[Math.sin(i.yaw),0,Math.cos(i.yaw)],speed:a.distance/a.duration,start:now+a.windup,end:now+a.windup+a.duration,hit:[]};clearAbility71(p,'grapple');p[activeKey]={id,end:p.motion.end};break}emit({kind:'abilityCast',id:p.id,ability:id});return true}
// Three one-second reveals distributed across the five-second scan (including its final second).
function scanVisible134(left,duration=abilityConfig.scan.duration){if(!(left>0)||!(duration>0))return false;let t=(1-left/duration)*5;return (t>=-1e-7&&t<1)||(t>=2&&t<3)||(t>=4&&t<5);}
function abilityDeath(p,world){p.blastVX100=p.blastVZ100=0;p.jamUntil97=0;p.jamImmune97=0;p.smgHits97=0;p.sgLock97=0;p.motion=null;p.activeSkill=null;p.activeUlt=null;p.scan48=[];p.scanOrigin56=null;p.scanUntil=0;p.lock48=null;p.blockFire48=false;p.speed48=p.rate48=p.reload48=1;world.objects=world.objects.filter(o=>o.owner!==p.id||o.kind==='gravity'||o.kind==='strike')}
function markDamage117(p){p.healWait117=5;p.autoHealProgress=0;p.regen=0;}
function rewardHeal98(p,damage,kill){if(kill&&damage>0&&p&&p.hp>0)p.hp=Math.min(balance.maxHP,p.hp+50);}
function abilityDamage(owner,e,amount,now,emit,players,point){if(!abilityAlive(e)||protected55(e,now))return;let p=players.find(q=>q.id===owner),damage=Math.min(e.hp,Math.min(Math.max(0,balance.maxHP-1),crystalDamage126(amount,e,p)));if(!damage)return;e.hp-=damage;markDamage117(e);let kill=e.hp<=0;if(p&&p.id!==e.id&&(p.team==null||e.team==null||p.team!==e.team))rewardHeal98(p,damage,kill);if(kill){e.deadUntil=now+config.respawn;e.firing=false;if(!e.practiceTarget){if(p)p.kills++;e.deaths=(e.deaths||0)+1}}emit({kind:'abilityDamage',id:owner,target:e.id,damage,kill,a:point||[p?.x||0,p?.y||0,p?.z||0],b:[e.x,e.y+.5,e.z]})}
function abilityTick(world,players,now,dt,emit=()=>{},targets=players){jamTick97(world,players,now);for(let o of world.objects){if(o.kind==='strike'&&now+1e-8>=o.end&&!o.done){o.done=true;let owner=players.find(p=>p.id===o.owner)||{id:o.owner};for(let e of targets)if(abilityEnemy(owner,e)&&Math.hypot(e.x-o.x,e.y+.55-o.y,e.z-o.z)<=o.radius&&abilityTerrainLOS([o.x,o.y+.15,o.z],[e.x,e.y+.55,e.z]))abilityDamage(o.owner,e,balance.maxHP*abilityConfig.strike.damage,now,emit,players,[o.x,o.y,o.z]);emit({kind:'abilityImpact',ability:'strike',x:o.x,y:o.y,z:o.z,radius:o.radius})}}
 world.objects=world.objects.filter(o=>o.end>now+1e-8&&(!('hp'in o)||o.hp>0)&&(o.kind!=='wall'||players.some(p=>p.id===o.owner&&abilityAlive(p))));for(let p of players){if(!abilityAlive(p)){abilityDeath(p,world);continue}p.gauge=Math.min(abilityConfig.max,(p.gauge||0)+abilityConfig.regen*dt*(1+crystalBoost126(p,'skill')));for(const k of ['activeSkill','activeUlt']){let a=p[k];if(a&&(a.end<=now+1e-8||a.object&&!world.objects.some(o=>o.id===a.object)))p[k]=null;}if(p.scanUntil<=now){p.scan48=[];p.scanOrigin56=null;}else if(!scanVisible134(p.scanUntil-now)){p.scan48=[];p.nextScan58=0;}else if(now>=(p.nextScan58||0)){p.nextScan58=now+.2;p.scan48=targets.filter(e=>abilityEnemy(p,e)).map(e=>({id:e.id,x:e.x,y:e.y||0,z:e.z}));}if(now+1e-8>=(p.nextRecord48||0)){p.history48.push({t:now,x:p.x,y:p.y,z:p.z,hp:p.hp});p.history48=p.history48.filter(v=>v.t>=now-abilityConfig.rewind.seconds-.2);p.nextRecord48=now+abilityConfig.rewind.record}let od=!!activeAbility71(p,'overdrive');p.rate48=od?abilityConfig.overdrive.rate:1;let reload=od?abilityConfig.overdrive.reload:1;if(p.reloadProgress>0&&reload!==p.reload48)p.reloadProgress*=reload/(p.reload48||1);p.reload48=reload;let slow=world.objects.some(o=>o.kind==='gravity'&&abilityEnemy(players.find(q=>q.id===o.owner)||{id:o.owner},p)&&now>=o.start&&Math.hypot(p.x-o.x,p.y+.55-o.y,p.z-o.z)<=o.radius&&abilityTerrainLOS([o.x,o.y+.2,o.z],[p.x,p.y+.55,p.z]));p.speed48=(od?abilityConfig.overdrive.speed:1)*(slow?1-abilityConfig.gravity.slow:1);p.blockFire48=p.motion?.id==='slash'} }
function grappleSlide56(p,q,target){let a=[p.x,p.y,p.z],d=q.map((v,k)=>v-a[k]),n=Math.hypot(...d),goal=[target[0],Math.max(0,target[1]-.45),target[2]],dist=v=>Math.hypot(...v.map((x,k)=>x-goal[k])),before=dist(a);let options=[[q[0],q[1],a[2]],[a[0],q[1],q[2]],[q[0],a[1],q[2]],[q[0],a[1],a[2]],[a[0],a[1],q[2]],[a[0],q[1],a[2]]];if(goal[1]>a[1]+.08)options.push([a[0],a[1]+n,a[2]]);return options.filter(v=>Math.hypot(...v.map((x,k)=>x-a[k]))>1e-6&&abilitySafe(v)&&dist(v)<before-1e-5).sort((u,v)=>dist(u)-dist(v))[0]||null}
function grappleHop56(p,c){p.vy=c.jumpPower;p.grounded=false;p.jumps=Math.max(1,p.jumps||0);let k=p.motion?.slot==='ult'?'activeUlt':'activeSkill';p.motion=null;p[k]=null;}
function abilityMove(p,i,dt,now,world,targets,emit=()=>{},c=config){let m=p.motion;if(!m){movement(p,i,dt,c);return}if(now>m.end+dt){p.motion=null;movement(p,i,dt,c);return}let prev=[p.x,p.y,p.z],dash=m.id==='dash';movement(p,{...i,x:0,z:0,j:dash?i.j:false,f:m.id==='slash'?false:i.f},0,c);let dashVy=Math.max(0,p.vy);let dashAir=dash&&!p.grounded;if(m.start&&now<m.start)return;let left=Math.max(0,Math.min(now,m.end)-Math.max(now-dt,m.start??(now-dt))),len=m.speed*left,steps=Math.max(1,Math.ceil(len/.065)),riseTime=dashAir?Math.min(left,dashVy/c.gravity):0,rise=dashVy*riseTime-.5*c.gravity*riseTime*riseTime;for(let k=0;k<steps;k++){let q;if(m.path){let rest=len/steps;while(rest>1e-8&&m.path.length){let v=m.path[0],d=[v[0]-p.x,v[1]-p.y,v[2]-p.z],dist=Math.hypot(...d),n=Math.min(rest,dist);q=dist>1e-8?[p.x+d[0]*n/dist,p.y+d[1]*n/dist,p.z+d[2]*n/dist]:v.slice();if(!abilitySafe(q)){p.motion=null;break}Object.assign(p,{x:q[0],y:q[1],z:q[2],vy:0,grounded:Math.abs(groundAt(q[0],q[2],q[1])-q[1])<.003});rest-=n;if(dist<=n+1e-8)m.path.shift()}if(!m.path.length){grappleHop56(p,c);break;}if(!p.motion)break;continue}if(m.id==='grapple'&&m.target){let d=[m.target[0]-p.x,Math.max(0,m.target[1]-.45)-p.y,m.target[2]-p.z],n=Math.hypot(...d);if(n<.65){grappleHop56(p,c);break}m.dir=d.map(x=>x/n)}q=[p.x+m.dir[0]*len/steps,Math.max(0,p.y+m.dir[1]*len/steps+(dashAir?rise/steps:0)),p.z+m.dir[2]*len/steps];if(stage.id!=='classic'&&m.id!=='grapple')q[1]=stepY(p.x,p.y,p.z,q[0],q[2],.32*c.size,p.grounded);if(m.id==='grapple'){let near=Math.hypot(p.x-m.target[0],p.y+.45-m.target[1],p.z-m.target[2]);if(near<.65){grappleHop56(p,c);break}if(!abilitySafe(q)){let slide=grappleSlide56(p,q,m.target);if(slide)q=slide;else{if(near<.95)grappleHop56(p,c);else p.motion=null;break}}}else if(!abilitySafe(q)){p.motion=null;break}Object.assign(p,{x:q[0],y:q[1],z:q[2],vy:dashAir?dashVy:0,grounded:!dashAir&&Math.abs(groundAt(q[0],q[2],q[1])-q[1])<.003});if(m.id==='slash'){for(let e of targets){if(abilityEnemy(p,e)&&!m.hit.includes(e.id)&&Math.hypot(e.x-p.x,e.z-p.z)<=abilityConfig.slash.width/2&&Math.abs(e.y-p.y)<1.4&&abilityTerrainLOS([p.x,p.y+.5,p.z],[e.x,e.y+.5,e.z])){m.hit.push(e.id);abilityDamage(p.id,e,balance.maxHP*abilityConfig.slash.damage,now,emit,[p,...targets],[p.x,p.y,p.z])}}}}if(dashAir)p.vy=Math.max(0,dashVy-c.gravity*left);p.moving=Math.hypot(p.x-prev[0],p.y-prev[1],p.z-prev[2])>0;if(now+1e-8>=m.end)p.motion=null;if(!p.motion&&m.id!=='dash'){let k=m.slot==='ult'?'activeUlt':'activeSkill';if(p[k]?.id===m.id)p[k]=null}}
function autoTarget53(p,targets,cam,world,c=config){let a=abilityConfig.autoaim,o=[cam.x,cam.y,cam.z],fov=clamp(p.viewFov53||90,60,120),aspect=clamp(p.viewAspect53||16/9,.5,3),f=1/(2*Math.tan(fov*Math.PI/360))*(p.ads?(p.weapon==='sniper'?(p.fps?3:1.25):Math.min(weaponFor(p).zoom,1.65)):1),sy=Math.sin(p.yaw),cy=Math.cos(p.yaw),sp=Math.sin(p.pitch),cp=Math.cos(p.pitch),best=null;for(let e of targets){if(!abilityEnemy(p,e))continue;let point=[e.x,(e.y||0)+.48,e.z],dx=point[0]-o[0],dy=point[1]-o[1],dz=point[2]-o[2],xx=dx*cy-dz*sy,zz=dx*sy+dz*cy,yy=dy*cp-zz*sp,dep=zz*cp+dy*sp;if(dep<=.08||Math.hypot(point[0]-p.x,point[1]-(p.y+.55),point[2]-p.z)>Math.min(a.range,weaponRange70(p)))continue;let x=xx*f/dep,y=yy*f/dep,screenY=(p.fps?.5:.43)-y*aspect;if(Math.abs(x)>.5||screenY<0||screenY>1||!abilityLOS(world,o,point,p.id))continue;let score=x*x+y*y;if(!best||score<best.score||score===best.score&&e.id<best.enemy.id)best={enemy:e,point,score}}return best}
function abilityAim(p,i,world,targets,dt){if(!activeAbility71(p,'autoaim')||i.cancelFire){p.lock48=null;return i}let pose={...p,yaw:i.yaw,pitch:i.pitch,fps:i.fps,ads:!!i.ads,viewFov53:i.viewFov53??p.viewFov53,viewAspect53:i.viewAspect53??p.viewAspect53},t=autoTarget53(pose,targets,cameraFor(pose),world);p.lock48=t?.enemy.id??null;return i}
function abilityVolley(p,targets,cam,world,c=config,damageWall=true){let lock=!!activeAbility71(p,'autoaim')?autoTarget53(p,targets,cam,world,c):null;let shots;if(lock){p.lock48=lock.enemy.id;let o=[cam.x,cam.y,cam.z],v=lock.point.map((x,k)=>x-o[k]),yaw=Math.atan2(v[0],v[2]),pitch=Math.atan2(v[1],Math.hypot(v[0],v[2]));let aim={...p,yaw,pitch};shots=fireVolley(aim,targets,cam,c);shots[0]={a:muzzlePos(p,cam,c),b:lock.point,enemy:lock.enemy,headshot:false};for(let j=1;j<shots.length;j++){shots[j].a=muzzlePos(p,cam,c);shots[j].headshot=false}}else{if(!!activeAbility71(p,'autoaim'))p.lock48=null;shots=fireVolley(p,targets,cam,c)}if(!world?.objects.some(o=>o.kind==='wall'))return shots;return shots.map(s=>{let o=[cam.x,cam.y,cam.z],d=s.b.map((v,k)=>v-o[k]),hit=abilityWallHit(world,o,d,p.id);if(hit.wall&&hit.t<.99999){let w=hit.wall;if(damageWall)w.hp=Math.max(0,w.hp-damageFor({id:-99999,x:o[0]+d[0]*hit.t,y:o[1]+d[1]*hit.t,z:o[2]+d[2]*hit.t},false,p));return {...s,b:o.map((v,k)=>v+d[k]*hit.t),enemy:null,headshot:false,wall:w.id}}return s})}
function resolveWeapon100(p,shots,targets,world,blastTargets=targets,now=0){if(p.weapon==='sniper'&&p.traitCharge>=1-1e-7&&shots[0]?.enemy){let first=shots[0],origin=first.a,dir=first.b.map((v,k)=>v-origin[k]),len=Math.hypot(...dir);if(len>1e-5){dir=dir.map(v=>v/len);let seen=new Set([first.enemy.id]);for(let j=0;j<targets.length;j++){let remaining=targets.filter(e=>!seen.has(e.id));let pose={...p,fps:true,yaw:Math.atan2(dir[0],dir[2]),pitch:Math.asin(dir[1])};let hit=aimTarget(pose,remaining,{x:origin[0],y:origin[1],z:origin[2]},config);if(!hit.enemy||!abilityLOS(world,origin,hit.point,p.id))break;seen.add(hit.enemy.id);shots.push({a:origin,b:hit.point,enemy:hit.enemy,headshot:hit.headshot});}}}return shots}
function abilityPublic(p,now){return {healWait117:p.healWait117||0,burst100:p.burst100||0,blastVX100:p.blastVX100||0,blastVZ100:p.blastVZ100||0,jam97:Math.max(0,(p.jamUntil97||0)-now),smgHits97:p.smgHits97||0,smgIdle97:p.smgIdle97||0,sgLock97:p.sgLock97||0,id:p.id,skill:p.skill,ult:p.ult,gauge:p.gauge,delay:Math.max(0,p.skillUntil-now),ultDelay:Math.max(0,(p.ultUntil||0)-now),activeSkill:p.activeSkill?{id:p.activeSkill.id,left:Math.max(0,p.activeSkill.end-now),remaining:p.activeSkill.remaining}:null,activeUlt:p.activeUlt?{id:p.activeUlt.id,left:Math.max(0,p.activeUlt.end-now),remaining:p.activeUlt.remaining}:null,motion:p.motion?{...p.motion,startIn:p.motion.start-now,left:p.motion.end-now}:null,speed48:p.speed48,rate48:p.rate48,reload48:p.reload48,blockFire48:p.blockFire48,lock48:p.lock48,scan48:p.scan48,scanOrigin56:p.scanOrigin56,scanned:Math.max(0,p.scannedUntil-now)}}

// V50: disambiguate single and double presses before requesting any ability.
const abilityTapWindow=250;
function createAbilityTap(windowMs=abilityTapWindow){let pending=null,queue=[];return {
 tap(now,source){if(pending){if(source===pending.source&&now-pending.at<=windowMs){pending=null;queue.push('ult');return;}queue.push('skill');}pending={at:now,source};},
 poll(now){if(pending&&now-pending.at>=windowMs){pending=null;queue.push('skill');}return queue.splice(0);},
 cancel(){pending=null;queue.length=0;},
 get pending(){return pending!==null;}
};}
// V58: bounded tactical evaluation. At most 16 candidate paths and 3 nearby threats per update.
function tactical58(p,targets,world){if(!abilityAlive(p))return null;let es=targets.filter(e=>abilityEnemy(p,e)).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z)).slice(0,3);let low=p.hp<balance.maxHP*.55,restock=!!p.reloadProgress||p.ammo<=Math.max(1,weaponFor(p).magazine*.15),origin=[p.x,p.y,p.z],best=null,bestScore=-Infinity;function score(q){let exposed=0,nearest=Infinity;for(let e of es){let d=Math.hypot(e.x-q[0],e.z-q[2],(e.y||0)-q[1]);nearest=Math.min(nearest,d);if(abilityLOS(world,[e.x,(e.y||0)+.65,e.z],[q[0],q[1]+.65,q[2]],e.id))exposed+=1/(1+d/12)}let ideal=p.weapon==='shotgun'?7:p.weapon==='sniper'?23:13,hazard=0;for(let o of world?.objects||[]){if((o.kind==='strike'||o.kind==='gravity')&&o.owner!==p.id&&Math.hypot(q[0]-o.x,q[1]-o.y,q[2]-o.z)<o.radius)hazard+=o.kind==='strike'?12:5}return (low?nearest*.16-exposed*12:restock?nearest*.06-exposed*10:-Math.abs(nearest-ideal)*.22-Math.max(0,exposed-.45)*7+(exposed>0?.5:0)+(q[1]-p.y)*.4)-hazard}let base=es.length?score(origin):0;for(let dist of [3,6])for(let k=0;k<8;k++){let a=k*Math.PI/4,x=p.x+Math.sin(a)*dist,z=p.z+Math.cos(a)*dist,y=p.y,ok=true;for(let j=1;j<=Math.ceil(dist/.5);j++){let n=j/Math.ceil(dist/.5),xx=p.x+(x-p.x)*n,zz=p.z+(z-p.z)*n,h=stepY(p.x+(x-p.x)*(j-1)/Math.ceil(dist/.5),y,p.z+(z-p.z)*(j-1)/Math.ceil(dist/.5),xx,zz,.32*config.size,true);if(Math.abs(groundAt(xx,zz,h,.32*config.size)-h)>.12||!abilitySafe([xx,h,zz])){ok=false;break}y=h}if(!ok)continue;let q=[x,y,z],v=es.length?score(q)-dist*.08:Math.cos(a-p.yaw)*2+dist*.08;if(v>bestScore){bestScore=v;best=q}}return best?{point:best,reason:!es.length?'周囲を確認':bestScore<=base+.15?'周囲を確認':low?'回復・退避':restock?'リロード・退避':'有利な射撃位置へ'}:null}
// V62: a stable local guide. Hold the destination until arrival or a meaningful change.
// V64: walkable path sampling; small steps also allow entering a ramp from the ground.
function guideWalk64(start,x,z){let y=start[1],dx=x-start[0],dz=z-start[2],d=Math.hypot(dx,dz),n=Math.max(1,Math.ceil(d/.15)),r=.32*config.size;if(d>13)return null;for(let k=1;k<=n;k++){let xx=start[0]+dx*k/n,zz=start[2]+dz*k/n,h=stepY(start[0]+dx*(k-1)/n,y,start[2]+dz*(k-1)/n,xx,zz,r,true);if(!abilitySafe([xx,h,zz])||Math.abs(groundAt(xx,zz,h+.012,r)-h)>.12)return null;y=h;}return [x,y,z];}
function guidePath62(p,q){let v=guideWalk64([p.x,p.y,p.z],q[0],q[2]);return !!v&&Math.abs(v[1]-q[1])<.18;}
function guideHazard62(p,q,world,now){return (world?.objects||[]).some(o=>['strike','gravity'].includes(o.kind)&&o.owner!==p.id&&(!Number.isFinite(o.end)||o.end>now)&&Math.hypot(q[0]-o.x,q[1]-o.y,q[2]-o.z)<o.radius)}
function stableGuide62(previous,p,targets,world,now){if(!abilityAlive(p))return null;let enemy=null,near=Infinity;for(let e of targets){if(!abilityEnemy(p,e))continue;let d=Math.hypot(e.x-p.x,(e.y||0)-p.y,e.z-p.z);if(d<near){near=d;enemy=e}}let low=p.hp<balance.maxHP*(previous?.low ? .65 : .45),threat=enemy?[enemy.id,enemy.x,enemy.y||0,enemy.z]:null,stageKey=stageId(),prev=previous&&previous.stage===stageKey&&previous.player===p.id&&now>=previous.at?previous:null;let ground=p.grounded!==false&&!p.motion;if(prev&&!ground)return prev;let arrived=prev&&Math.hypot(p.x-prev.point[0],p.z-prev.point[2],p.y-prev.point[1])<1.1,blocked=prev&&!arrived&&!guidePath62(p,prev.point),bad=blocked?(prev.bad||0)+1:0,changed=prev&&(prev.low!==low||prev.weapon!==p.weapon),threatChanged=prev&&(!!threat!==!!prev.threat||threat&&prev.threat&&(threat[0]!==prev.threat[0]||Math.hypot(threat[1]-prev.threat[1],threat[2]-prev.threat[2],threat[3]-prev.threat[3])>5));let hazard=prev&&guideHazard62(p,prev.point,world,now);if(prev&&!hazard&&bad<2&&!(changed&&now-prev.at>=1)&&!(arrived&&threatChanged&&now-prev.at>=4)){return {...prev,bad,arrived:!!arrived}}let g=ground?p:{...p,y:groundAt(p.x,p.z,p.y,.05)},candidate=tactical58(g,targets,world);if(!candidate||guideHazard62(p,candidate.point,world,now)){let point=[g.x,g.y,g.z];if(!abilitySafe(point)||guideHazard62(p,point,world,now))return null;candidate={point,reason:'現在地を維持'}}return {...candidate,low,weapon:p.weapon,stage:stageKey,player:p.id,at:now,threat,bad:0,arrived:false}}
// Keep ordinary deltas; discard obvious coordinate discontinuities (lock/rotation changes).
function lookDelta62(dx,dy,limit=240){return Number.isFinite(dx)&&Number.isFinite(dy)&&Math.hypot(dx,dy)<=limit?[dx,dy]:[0,0]}
function lookStep62(x,y,limit=.65){let n=Math.hypot(x,y);if(!Number.isFinite(n))return [0,0];let k=n>limit?limit/n:1;return [x*k,y*k]}
function trainingCamera62(p,c,prev,dt){let pivot=p.y+1.2*c.size;if(!prev||p.fps||prev.d<=0)return cameraFor(p,c,true,null,dt);return cameraFor(p,c,true,{d:prev.d,pivotY:pivot},Math.min(dt,.05))}
// V59: local training targets, no online simulation or network traffic.
function trainingPatrol85(time){if(stage.id!=='training')return [];return (stage.patrolTargets85||[]).map((r,i)=>{let span=r.range*2,cycle=((time*r.speed+r.phase)%(2*span)+2*span)%(2*span),forward=cycle<span;return {id:-201-i,x:r.x+(r.axis==='z'?0:-r.range+(forward?cycle:2*span-cycle)),z:r.z+(r.axis==='z'?-r.range+(forward?cycle:2*span-cycle):0),y:r.y,yaw:r.axis==='z'?(forward?0:Math.PI):(forward?Math.PI/2:-Math.PI/2)};});}
// Local, training-only damage state. No network or battle-stage changes.
function practice86(){return {bots:new Map(),kills:0,hits:0,shots:0,flash:0,next:0};}
function practiceTargets86(state,time){if(stage.id!=='training')return [];let poses=trainingPatrol85(time).map(q=>({...q,moving86:true})).concat(stage.targets.map(([x,z,y],i)=>({id:-101-i,x,z,y,yaw:Math.PI,moving86:false})));return poses.map(q=>{let e=state.bots.get(q.id);if(!e){e={hp:balance.maxHP,until:0};state.bots.set(q.id,e)}if(e.hp<=0&&time>=e.until){e.hp=balance.maxHP;e.until=0}return {...q,hp:e.hp,dead:e.hp<=0,practiceTarget:true,type:0};});}
function practiceFire86(state,p,cam,time,dt,input){if(stage.id!=='training')return [];let targets=practiceTargets86(state,time);let w=weaponFor(p);p.ammo=w.magazine;let ready=time>=state.next;if(!weaponInput(p,input,dt,ready,p.ammo))return targets;state.next=time+shotInterval(p);state.shots++;let hitId=null;for(let shot of fireVolley(p,targets,cam)){let e=shot.enemy;if(!e)continue;let origin=[p.x,p.y+.65,p.z],dir=shot.b.map((v,i)=>v-origin[i]);if(wallRay(origin,dir)<.985)continue;let status=state.bots.get(e.id);if(status.hp<=0)continue;status.hp=Math.max(0,status.hp-damageFor(e,shot.headshot,p));state.hits++;state.flash=time+.13;hitId=e.id;if(status.hp===0){status.until=time+2;if(e.moving86)state.kills++;}}finishShot(p,hitId,p.ammo);return practiceTargets86(state,time);}
function trainingTargets74(){return stage.id==='training'?stage.targets.map(([x,z,y],i)=>({...makePlayer(-101-i,'TARGET',1),x,z,y,hp:balance.maxHP,practiceTarget:true,home74:[x,z,y]})):[]}
function parkDummies74(count=5){return trainingPatrol85(0).slice(0,Math.max(0,Math.min(5,count))).map((q,i)=>Object.assign(makePlayer(q.id,'BOT '+(i+1),0),{x:q.x,y:q.y,z:q.z,bodyYaw:q.yaw,yaw:q.yaw,mannequin74:true,practiceTarget:true,home74:[q.x,q.z,q.y],patrol76:true,hp:balance.maxHP,dead:0,grounded:true}));}
function parkDummyStep74(e,dt,now,c=config,speed=1,stationary=false){if(e.hp<=0||e.dead)return;if(Math.hypot(e.blastVX100||0,e.blastVZ100||0)>.15||(!e.grounded&&e.vy)){movement(e,{x:0,z:0,yaw:e.yaw||0,pitch:0,j:false,f:false,fps:false},dt,c);return;}if(stationary)return;let q=trainingPatrol85(now*speed).find(q=>q.id===e.id);if(!q)return;let m=Math.hypot(q.x-e.x,q.z-e.z);Object.assign(e,{x:q.x,y:q.y,z:q.z,bodyYaw:q.yaw,yaw:q.yaw,grounded:true,moving:m>.001,phase:((e.phase||0)+m*5)%(Math.PI*2)});}
function parkTargets74(count=5){return [...parkDummies74(count),...trainingTargets74()]}
function trainingBots59(count=5,player=null){if(stage.id==='training')return parkTargets74(count);count=Math.round(clamp(Number(count)||5,1,8));let out=[],points=stage.targets;for(let k=0;k<count;k++){let q=points[k],id=-k-1;if(!q||blocked(q[0],q[2]||0,q[1])){let p=respawnPoint49(player?[player,...out]:out,id,k);q=[p[0],p[1],p[2]||0]}let e=makePlayer(id,'NPC '+(k+1),k%3);equip(e,'assault');Object.assign(e,{x:q[0],z:q[1],y:q[2]||0,grounded:true,dead:0,hit:-10,npcAngle:k*2.399,npcNext:0,npcJump:0,npcSide:k%2?1:-1});out.push(e)}return out}
function trainingBotStep59(e,p,dt,now,opt,c=config,world=null){if(e.patrol76){parkDummyStep74(e,dt,now,c,clamp(Number(opt.speed)||1,.25,2),opt.mode==='still');return;}if(e.home74&&!e.mannequin74)return;if(e.dead||e.hp<=0)return;let mode=opt.mode||'strafe',speed=clamp(Number(opt.speed)||1,.25,2),dx=p.x-e.x,dz=p.z-e.z,bearing=Math.atan2(dx,dz),angle=e.npcAngle||0,dist=Math.hypot(dx,dz);if(now>=(e.npcNext||0)){e.npcNext=now+(mode==='strafe'?1.2:1.5)+(Math.abs(e.id)%3)*.22;if(mode==='strafe')e.npcSide=-(e.npcSide||1);if(mode==='random')e.npcAngle=angle+1.1+Math.random()*2.1;}
let direction=mode==='strafe'?bearing+(e.npcSide||1)*Math.PI/2:mode==='chase'?bearing:e.npcAngle||0,move=mode!=='still'&&(mode!=='chase'||dist>3.5);if(mode==='strafe'&&dist<2.5)direction=bearing+Math.PI;let jump=!!opt.jump&&e.grounded&&now>=(e.npcJump||0);if(jump)e.npcJump=now+1.8+Math.abs(e.id)%3*.4;let slow=world?.objects.some(o=>o.kind==='gravity'&&o.owner!==e.id&&now>=o.start&&now<o.end&&Math.hypot(e.x-o.x,e.y+.55-o.y,e.z-o.z)<=o.radius&&abilityTerrainLOS([o.x,o.y+.2,o.z],[e.x,e.y+.55,e.z]));e.speed48=.25*speed*(slow?1-abilityConfig.gravity.slow:1);let ox=e.x,oz=e.z;movement(e,{x:0,z:move?1:0,yaw:direction,pitch:0,j:jump,f:false,fps:false,ads:false},dt,c);if(move&&Math.hypot(e.x-ox,e.z-oz)<.0001&&e.grounded){e.npcAngle=direction+Math.PI*.7;e.npcSide=-(e.npcSide||1);e.npcNext=now+.6;}e.targetBody=bearing;e.bodyYaw+=ad(bearing,e.bodyYaw)*(1-Math.exp(-12*dt));}
// V130: solo combat bots. Parameters are difficulty profiles, not HP cheats.
const npcLevels130=Object.freeze([
 {reaction:1.25,error:.30,speed:.35,burst:.25,pause:1.5,turn:2.0,range:7},
 {reaction:1.00,error:.23,speed:.42,burst:.32,pause:1.25,turn:2.6,range:8},
 {reaction:.80,error:.17,speed:.50,burst:.40,pause:1.05,turn:3.2,range:9},
 {reaction:.65,error:.13,speed:.60,burst:.50,pause:.90,turn:4,range:10},
 {reaction:.50,error:.10,speed:.70,burst:.60,pause:.72,turn:5,range:12},
 {reaction:.38,error:.075,speed:.80,burst:.72,pause:.60,turn:6,range:13},
 {reaction:.29,error:.055,speed:.90,burst:.85,pause:.48,turn:7,range:14},
 {reaction:.20,error:.038,speed:1,burst:1,pause:.38,turn:8,range:15},
 {reaction:.13,error:.025,speed:1,burst:1.15,pause:.28,turn:10,range:16}
].map(Object.freeze));
function soloSpawn130(p,others=[],skip=null){let candidates=spawnCandidates111().filter(q=>others.every(e=>e.id===skip||Math.hypot(q[0]-e.x,q[1]-e.z,(q[2]||0)-e.y)>2));let distance=q=>Math.hypot(q[0]-p.x,q[1]-p.z,(q[2]||0)-p.y);let close=candidates.filter(q=>distance(q)>=7&&distance(q)<=22&&abilityTerrainLOS([p.x,p.y+.7,p.z],[q[0],q[2]+.7,q[1]]));if(!close.length)close=candidates.filter(q=>distance(q)>=7&&distance(q)<=24);if(close.length)return close[Math.floor(Math.random()*close.length)].slice();return respawnPoint49([p,...others],skip??-1,0);}
function soloBots130(count,p){let result=[];for(let j=0;j<count;j++){let e=makePlayer(-j-1,'NPC '+(j+1),j%3);let q=soloSpawn130(p,result,e.id);Object.assign(e,{x:q[0],z:q[1],y:q[2]||0,grounded:true,dead:0,npcSide:j%2?1:-1});result.push(e);}return result;}
function npcSeparate132(e,others,c=config){
 const radius=.32*c.size,gap=Math.max(.85,1.5*c.size);
 for(const o of others){if(o===e||o.id===e.id||o.hp<=0||o.dead||Math.abs(o.y-e.y)>.9*c.size)continue;
  let dx=e.x-o.x,dz=e.z-o.z,d=Math.hypot(dx,dz);if(d>=gap)continue;
  let angle=d>1e-6?Math.atan2(dx,dz):(Math.abs(e.id*17+o.id*31)%32)*Math.PI/16;
  for(const offset of [0,.5,-.5,1,-1,1.5,-1.5]){let a=angle+offset,step=Math.min(gap-d+.005,.20),x=e.x+Math.sin(a)*step,z=e.z+Math.cos(a)*step,y=stepY(e.x,e.y,e.z,x,z,radius,e.grounded);if(blocked(x,y,z,radius)||Math.hypot(x-o.x,z-o.z)<=d+.0001)continue;if(e.grounded&&Math.abs(groundAt(x,z,y+.015,radius)-y)>.04)continue;if(others.some(q=>q!==e&&q!==o&&q.hp>0&&!q.dead&&Math.abs(q.y-y)<.9*c.size&&Math.hypot(x-q.x,z-q.z)<Math.min(gap,Math.hypot(e.x-q.x,e.z-q.z))-.001))continue;Object.assign(e,{x,y,z});break;}
 }
}
function soloNpc130(e,p,dt,now,opt,c=config,world=abilityWorld(),others=[e],emit=()=>{}){
 if(e.hp<=0||e.dead){e.firing=false;return;}
 const level=clamp(Math.round(Number(opt.level)||1),1,9),d=npcLevels130[level-1];
 const w=weaponFor(e),height=1.35*c.size,dist=Math.hypot(p.x-e.x,p.z-e.z),bearing=Math.atan2(p.x-e.x,p.z-e.z);
 const canSee=p.hp>0&&dist<=Math.min(w.range, d.range+12)&&abilityLOS(world,[e.x,e.y+height,e.z],[p.x,p.y+height,p.z],e.id);
 if(canSee){if(e.seen130==null)e.seen130=now;e.lastSeen130=[p.x,p.z];}else e.seen130=null;
 if(now>=(e.choice130||0)){e.choice130=now+.65+Math.random()*.65;e.npcSide=-(e.npcSide||1);e.errorYaw130=(Math.random()*2-1)*d.error;e.errorPitch130=(Math.random()*2-1)*d.error*.55;}
 let goal=e.lastSeen130||[p.x,p.z],moveYaw=canSee?bearing:Math.atan2(goal[0]-e.x,goal[1]-e.z),move=1;
 if(p.hp<=0)move=0;
 else if(canSee&&dist<d.range*.55)moveYaw=bearing+Math.PI;
 else if(canSee&&dist<=d.range){if(level<=2)move=0;else moveYaw=bearing+(e.npcSide||1)*Math.PI/2;}
 if(level>=7&&e.hp<balance.maxHP*.28&&canSee)moveYaw=bearing+Math.PI+(e.npcSide||1)*.5;
 if((e.avoidUntil130||0)>now)moveYaw=e.avoidYaw130;
 let sx=Math.sin(moveYaw)*move,sz=Math.cos(moveYaw)*move;for(const o of others){if(o===e||o.id===e.id||o.hp<=0||o.dead||Math.abs(o.y-e.y)>.9*c.size)continue;let dx=e.x-o.x,dz=e.z-o.z,d=Math.hypot(dx,dz);if(d>1e-5&&d<1.8){let w=2.6*(1-d/1.8);sx+=dx/d*w;sz+=dz/d*w;}}if(Math.hypot(sx,sz)>.001){moveYaw=Math.atan2(sx,sz);move=Math.min(1,Math.hypot(sx,sz));}
 let aimYaw=canSee?bearing+(e.errorYaw130||0):moveYaw,aimPitch=canSee?Math.atan2(p.y-e.y-.22*c.size,Math.max(.1,dist))+(e.errorPitch130||0):0;
 let yaw=e.yaw+clamp(ad(aimYaw,e.yaw),-d.turn*dt,d.turn*dt),pitch=e.pitch+clamp(aimPitch-e.pitch,-d.turn*dt,d.turn*dt);
 let aimReady=canSee&&now-e.seen130>=d.reaction&&Math.abs(ad(bearing,yaw))<Math.max(.075,d.error*1.2);
 if(!aimReady)e.burstStart130=null;else if(e.burstStart130==null||now-e.burstStart130>=d.burst+d.pause)e.burstStart130=now;
 const firing=aimReady&&now-e.burstStart130<d.burst;
 let jump=level>=6&&e.grounded&&now>=(e.npcJump||0)&&canSee&&Math.random()<dt*(level-5)*.25;
 if(jump)e.npcJump=now+2;
 let i={x:move*Math.sin(moveYaw-yaw),z:move*Math.cos(moveYaw-yaw),yaw,pitch,j:jump,f:firing,ads:false,fps:true,reload:false};
 e.speed48=d.speed*clamp(Number(opt.speed)||1,.25,2);let ox=e.x,oz=e.z;
 movement(e,i,dt,c);npcSeparate132(e,others,c);if(move&&Math.hypot(e.x-ox,e.z-oz)<dt*.12&&e.grounded){e.avoidYaw130=moveYaw+(e.npcSide||1)*1.35;e.avoidUntil130=now+.7;if(level>=4)e.npcJump=now;}
 e.firing=firing;combat(e,i,dt);const ready=now>=(e.nextShot||0),fireReady=weaponInput(e,i,dt,ready);
 if(!fireReady||!firing||!ready||p.hp<=0)return;
 endProtection111(e);
 e.nextShot=now+shotInterval(e);if(e.weapon==='assault')beginHeatShot121(e);else e.ammo--;
 const camera=cameraFor(e,c,true,null,dt);aimBody(e,aimTarget(e,[p],camera,c).point,dt,c);let hitId=null;
 for(let shot of resolveWeapon100(e,abilityVolley(e,[p],camera,world,c),[p],world,[p],now)){
  let damage=0;if(shot.enemy?.id===p.id&&p.hp>0&&!protected55(p,now)&&shot.damage100!==0){damage=Math.min(p.hp,shot.damage100??damageFor(p,shot.headshot,e));p.hp-=damage;if(damage>0){hitId=p.id;markDamage117(p);if(!p.hp){rewardHeal98(e,damage,true);p.deadUntil=now+c.respawn;e.kills++;p.deaths=(p.deaths||0)+1;p.firing=false;abilityDeath(p,world);}}}
  emit({id:e.id,weapon:e.weapon,a:shot.a,b:shot.b,damage,headshot:shot.headshot,kill:damage>0&&p.hp===0});
 }finishShot(e,hitId);
}
// V63: bounded per-frame look input; drop delayed input instead of replaying it.
function lookFrame63(x,y,dt){if(!Number.isFinite(dt)||dt>.10||dt<=0)return [0,0];return lookStep62(x,y,Math.min(.22,12*dt));}
// V63: separate action selection from destination selection. Only plan on a new instruction.
function advice63(previous,p,targets,world,now,autoHeal=false,full=true){
 if(!abilityAlive(p))return null;
 const origin=[p.x,p.y,p.z],stageKey=stageId(),prev=previous&&previous.stage===stageKey&&previous.player===p.id&&previous.weapon===p.weapon&&previous.autoHeal===autoHeal&&previous.full===full&&now>=previous.at?previous:null;
 const es=targets.filter(e=>abilityEnemy(p,e)).map(e=>({e,d:Math.hypot(e.x-p.x,(e.y||0)-p.y,e.z-p.z)})).sort((a,b)=>a.d-b.d).slice(0,3);
 const visible=q=>es.filter(({e,d})=>Math.hypot(e.x-q[0],(e.y||0)-q[1],e.z-q[2])<=45&&abilityLOS(world,[e.x,(e.y||0)+.65,e.z],[q[0],q[1]+.65,q[2]],e.id));
 const exposed=visible(origin),hp=p.hp/balance.maxHP,low=hp<=(prev?.kind==='survival'?.80:.65),hazard=guideHazard62(p,origin,world,now),urgent=hazard||exposed.filter(x=>x.d<18).length>=2||hp<=.25&&exposed.length>0;
 const nearest=es[0],ideal={pistol:10,shotgun:6,smg:10,assault:17,sniper:26}[p.weapon]||13,shortAmmo=p.ammo<=Math.max(1,Math.floor(weaponFor(p).magazine*.25));
 let a=null;
 if(urgent)a={kind:'danger',priority:1,action:'遮蔽物へ退避',why:hazard?'危険な能力の範囲内':'敵の射線から離れよう',move:true};
 else if(low){if(exposed.length)a={kind:'survival',priority:2,action:'安全な場所へ退避',why:autoHeal?'被弾を避けよう':'被弾を避けよう',move:true};else a={kind:'survival',priority:2,action:'安全な位置を維持',why:'HPが低下しています。自動回復はありません',move:false,control:null};}
 else if(shortAmmo||p.reloadProgress){a={kind:'prepare',priority:3,action:exposed.length?'遮蔽物へ退避':p.reloadProgress?'リロード中':'リロードしておこう',why:'残弾が少なくなっています',move:!!exposed.length,control:exposed.length?null:'reload'};}
 else if(nearest&&!exposed.length&&p.skill==='scan'&&!p.activeSkill&&p.gauge>=abilityConfig.scan.cost&&(p.skillUntil||0)<=now)a={kind:'prepare',priority:3,action:'スキャンで敵を探そう',why:'敵の位置を確認できます',move:false,control:'skill48'};
 else if(nearest&&exposed.length&&nearest.d>ideal*1.45)a={kind:'attack',priority:4,action:'敵に接近しよう',why:'装備武器に適した距離へ',move:true};
 else if(nearest&&exposed.length&&nearest.d<ideal*.48&&['sniper','assault'].includes(p.weapon))a={kind:'attack',priority:4,action:'敵との距離を取ろう',why:'遠距離武器を活かそう',move:true};
 else if(nearest&&full&&(!exposed.length||exposed.length&&(p.y<3.9&&stage.ramps.length||cover64(origin)>2)))a={kind:'position',priority:5,action:'有利な位置を確保しよう',why:'射線と遮蔽物を確認',move:true};
 if(!full&&a?.priority>=4)a=null;
 const goalDanger=prev?.point&&guideHazard62(p,prev.point,world,now),arrived=prev?.point&&Math.hypot(p.x-prev.point[0],p.y-prev.point[1],p.z-prev.point[2])<1.5;
 const escalation=a&&a.priority<(prev?.priority??99)&&a.priority<=2;
 const complete=prev&&(!prev.point&&(prev.kind==='survival'&&!low||prev.kind==='prepare'&&(prev.control==='skill48'?p.activeSkill||p.gauge<abilityConfig.scan.cost:!shortAmmo&&!p.reloadProgress))||arrived&&a&&a.kind===prev.kind&&!a.move);
 if(prev&&!goalDanger&&!escalation&&!complete){
   if(prev.point){let waypoint=prev.waypoint||0,next=prev.route?.[waypoint];if(next&&waypoint<prev.route.length-1&&Math.hypot(p.x-next[0],p.y-next[1],p.z-next[2])<1.1&&guidePath62(p,prev.route[waypoint+1]))waypoint++;if(!arrived&&now-prev.at<10)return {...prev,waypoint};if(!arrived&&a?.kind===prev.kind&&a.move&&guidePath62(p,prev.route?.[waypoint]||prev.point))return {...prev,waypoint};if(arrived&&a?.kind===prev.kind&&a.move)return {...prev,arrived:true,waypoint};}
   else if(now-prev.at<10&&a?.kind===prev.kind&&(a.move===prev.move&&(!a.move||!full||p.grounded===false||p.motion)||prev.move===false&&a.move&&prev.why==='安全な誘導経路が見つかりません'))return a.move!==prev.move?prev:{...prev,action:a.action,why:a.why};
 }
 if(!a)return null;
 if(prev?.point&&!goalDanger&&(p.grounded===false||p.motion))return prev;
 let base={...a,stage:stageKey,player:p.id,weapon:p.weapon,autoHeal,full,at:now,point:null,route:[],arrived:false};
 if(!a.move||!full||p.grounded===false||p.motion)return base;
 const safePriority=a.priority<=3;
 // A cover is usable only when it rises above this floor and is nearby horizontally.
 function cover64(q){let best=Infinity;for(let b of nearby53(q[0],q[2],3)){if(b[7]==='step'||b[7]==='rail'||b[3]<q[1]+.55||(b[5]||0)>q[1]+.65||Math.max(b[2],b[4])>=20&&Math.min(b[2],b[4])<=1.1)continue;let dx=Math.max(0,Math.abs(q[0]-b[0])-b[2]/2),dz=Math.max(0,Math.abs(q[2]-b[1])-b[4]/2);let d=Math.hypot(dx,dz);if(d<best)best=d;}return best;}
 // Compare enemy-to-body exposure separately from eye-to-enemy firing opportunities.
 // This distinguishes partial cover from standing in an open corridor. No fake one-way LOS.
 function profile64(q){let incoming=0,shootable=0,hidden=0,nearestD=Infinity,threats=0;let eye=[q[0],q[1]+1.65*config.size,q[2]];for(let {e} of es){let d=Math.hypot(e.x-q[0],(e.y||0)-q[1],e.z-q[2]);nearestD=Math.min(nearestD,d);let eo=[e.x,(e.y||0)+1.65*config.size,e.z],range=weaponFor(e).range||45,weight=d<=range?1:.25;let body=abilityLOS(world,eo,[q[0],q[1]+.43,q[2]],e.id),head=abilityLOS(world,eo,[q[0],q[1]+.85,q[2]],e.id);if(body||head){incoming+=weight*((body?1:0)+(head?.65:0));threats++;}else hidden++;if(d<=weaponFor(p).range&&abilityLOS(world,eye,[e.x,(e.y||0)+.55,e.z],p.id))shootable++;}return {incoming,shootable,hidden,nearestD,threats,cover:cover64(q)};}
 const originProfile=profile64(origin);
 function score(q,f){let d=Number.isFinite(f.nearestD)?f.nearestD:ideal,coverBonus=Math.max(0,1-f.cover/3),high=Math.min(4,q[1]);return safePriority?(-f.incoming*24+f.hidden*3+coverBonus*8+Math.min(d,40)*.06):(-f.incoming*5-Math.max(0,f.threats-1)*7+Math.min(1,f.shootable)*8+coverBonus*8+high*2.3-Math.abs(d-ideal)*.32);}
 let best=null,bestScore=score(origin,originProfile)+.65-(hazard?100:0),first=[];
 function consider(q,route,len){if(!q||guideHazard62(p,q,world,now))return;let f=profile64(q);if(safePriority&&f.incoming>originProfile.incoming+.001)return; // never recommend more exposure to escape
 if(!hazard&&f.cover>1.8)return; if(!safePriority&&!f.shootable&&f.cover>1.2)return; // don't send players to open ground for no tactical gain
 let s=score(q,f)-len*.10;if(s>bestScore){bestScore=s;best={q,route,f};}}
 const candidate=guideWalk64;
 for(let d of [3,6,9])for(let k=0;k<8;k++){let angle=k*Math.PI/4,q=candidate(origin,p.x+Math.sin(angle)*d,p.z+Math.cos(angle)*d);if(q){consider(q,[q],d);if(d===3)first.push(q);}}
 // Deliberately try the sides of nearby walls rather than only a radial grid.
 const coverBoxes=nearby53(p.x,p.z,9).filter(b=>b[7]!=='step'&&b[7]!=='rail'&&b[3]>p.y+.55&&(b[5]||0)<=p.y+.65).map(b=>({b,d:Math.hypot(Math.max(0,Math.abs(b[0]-p.x)-b[2]/2),Math.max(0,Math.abs(b[1]-p.z)-b[4]/2))})).sort((a,b)=>a.d-b.d).slice(0,4);
 for(let {b} of coverBoxes){let x=b[0],z=b[1],w=b[2]/2,l=b[4]/2,margin=.75;for(let [xx,zz] of [[x-w-margin,clamp(p.z,z-l,z+l)],[x+w+margin,clamp(p.z,z-l,z+l)],[clamp(p.x,x-w,x+w),z-l-margin],[clamp(p.x,x-w,x+w),z+l+margin]]){let len=Math.hypot(xx-p.x,zz-p.z);if(len<.8||len>10)continue;let q=candidate(origin,xx,zz);if(q){consider(q,[q],len);continue;}for(let mid of first.slice(0,4)){let r=candidate(mid,xx,zz);if(r){consider(r,[mid,r],3+Math.hypot(xx-mid[0],zz-mid[2]));break;}}}}
 // Around corners: bounded alternatives; safety still wins over short distance.
 if(!best||best.f.cover>1.2||safePriority&&best.f.incoming>0)for(let q of first)for(let sign of [-1,1]){let angle=Math.atan2(q[0]-p.x,q[2]-p.z)+sign*Math.PI/2,r=candidate(q,q[0]+Math.sin(angle)*5,q[2]+Math.cos(angle)*5);consider(r,[q,r],8);}
 // Explicit stair routes: at most four, only when the feet are on the lower floor.
 // Check each segment with the same collision rules used by the local walk planner.
 if(p.y<.6&&!safePriority)for(let ramp of stage.ramps){let dx=(ramp.bx-ramp.ax)/ramp.length,dz=(ramp.bz-ramp.az)/ramp.length,bx=ramp.ax-dx*.35,bz=ramp.az-dz*.35,dist=Math.hypot(bx-p.x,bz-p.z);if(dist>18)continue;let b=candidate(origin,bx,bz),route=[];if(!b){for(let mid of first){let q=candidate(mid,bx,bz);if(q&&q[1]<.15){b=q;route=[mid];break;}}}if(!b||b[1]>.15)continue;route.push(b);let top=candidate(b,ramp.bx+dx*.65,ramp.bz+dz*.65);if(!top||top[1]<3.9)continue;route.push(top);consider(top,route,dist+9);for(let k of [-1,0,1]){let angle=Math.atan2(dx,dz)+k*Math.PI/3,q=candidate(top,top[0]+Math.sin(angle)*3,top[2]+Math.cos(angle)*3);if(q&&q[1]>=3.9)consider(q,[...route,q],dist+12);}}
 if(!best)return {...base,action:safePriority?'周囲の遮蔽物を探そう':'周囲を確認しよう',why:'安全な誘導経路が見つかりません',move:false};
 return {...base,point:best.q,route:best.route};
}
function touchWeapon84(p){if(stage.id!=='training'||p.hp<=0)return null;const radius=.32*config.size,head=p.y+1.80*config.size;let hit=null;for(const r of stage.weaponRacks83){if(Math.abs(r.x-p.x)<=1.12+radius&&Math.abs(r.z-p.z)<=.45+radius&&p.y<=r.y+.28&&head>=r.y-.25){hit=r;break;}}if(hit&&p.weapon!==hit.id)equip(p,hit.id);return hit;}


return{buildVersion:"V135",teamSpawn135,scanVisible134,stageChunkVisible134,npcSeparate132,npcLevels130,soloNpc130,soloBots130,soloSpawn130,heatGain127,heatLoss127,crystalBoost126,crystalDamage126,practiceHit126,beginHeatShot121,spawnCandidates111,rememberSpawn111,endProtection111,markDamage117,rewardHeal98,paint97,jamTick97,faceCenter78,trainingPatrol85,touchWeapon84,stageMeshData74,battleStages74,parkTargets74,parkDummyStep74,abilityEnergy72,abilityStatus72,activeAbility71,dashDisplay71,clearAbility71,weaponRange70,adsAllowed64,guideWalk64,advice63,lookFrame63,stableGuide62,guidePath62,lookDelta62,lookStep62,trainingCamera62,trainingBots59,trainingBotStep59,tactical58,grappleSlide56,protected55,networkClock54,networkSample54,networkPlayout54,qualityScale54,autoTarget53,nearby53,interpolationTime52,settleGround52,abilityTapWindow,createAbilityTap,stages,setStage,stageId,respawnPoint49,withStage,insideStage,rampAt,abilityConfig,skills48,ults48,abilityInit,abilityWorld,abilityEquip,abilityUse,abilityTick,abilityDeath,abilityMove,abilityAim,abilityVolley,resolveWeapon100,abilityPublic,abilityLOS,abilityWallHit,resetTrait,weaponInput,shotInterval,finishShot,traitDescription,weapons,weaponIds,weaponFor,balance,equip,exportBalance,applyBalance,fireVolley,combat,damageFor,clamp,ad,walls,platforms,solids,config,spawns,overlap,blocked,groundAt,camBlocked,raybox,wallRay,makePlayer,movement,cameraFor,aimTarget,bob,aimBody,muzzlePos,fire,encodeSnapshot,decodeSnapshot};
});
