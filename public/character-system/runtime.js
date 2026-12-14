import * as THREE from 'three';
import {GLTFLoader} from './vendor/examples/jsm/loaders/GLTFLoader.js';
import {clone} from './vendor/examples/jsm/utils/SkeletonUtils.js';
export {THREE};
const prototypes=new Map(),images=new Map();let base='/character-assets/';
export const metrics={downloads:0,clones:0,cacheHits:0};
export function setAssetBase(value){base=value}
export function assetURL(path){if(typeof path!=='string'||!/^files\/[a-f0-9]+\/\d+\/[\w.-]+$/.test(path))throw Error('許可されていないアセットです');return base+path}
async function bitmap(path){const url=assetURL(path);if(!images.has(url))images.set(url,new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error('画像を読めません'));im.src=url}));return images.get(url)}
async function acquire(path){const url=assetURL(path);let entry=prototypes.get(url);if(!entry){entry={users:0,time:performance.now(),promise:new GLTFLoader().loadAsync(url)};prototypes.set(url,entry);metrics.downloads++}else metrics.cacheHits++;entry.users++;entry.time=performance.now();try{const gltf=await entry.promise;gltf.scene.traverse(o=>{if(o.isMesh){const a=gltf.parser.associations.get(o);if(a){o.userData.sourceMesh=a.meshes;o.userData.sourcePrimitive=a.primitives||0}}});metrics.clones++;const scene=clone(gltf.scene);scene.traverse(o=>{if(o.isMesh)o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone()});return{scene,animations:gltf.animations,release:()=>{entry.users--;evict()}}}catch(e){entry.users--;prototypes.delete(url);throw e}}
function evict(){if(prototypes.size<20)return;for(const [url,e] of [...prototypes].sort((a,b)=>a[1].time-b[1].time)){if(e.users>0)continue;e.promise.then(g=>{const done=new Set();g.scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const m of [].concat(o.material)){for(const t of Object.values(m))if(t?.isTexture&&!done.has(t)){t.dispose();done.add(t)}m.dispose()}}})});prototypes.delete(url);if(prototypes.size<16)break}}
function disposeMaterials(root){const done=new Set();root.traverse(o=>{if(o.isMesh){for(const m of [].concat(o.material)){if(m.userData.ownMap&&!done.has(m.map)){m.map?.dispose();done.add(m.map)}m.dispose()}}})}
function transform(group,t={}){group.position.fromArray(t.position||[0,0,0]);group.rotation.set(...(t.rotation||[0,0,0]).map(THREE.MathUtils.degToRad));group.scale.fromArray(t.scale||[1,1,1]);group.updateMatrix()}
async function colors(root,a,settings){
 const mask=a.mask?await bitmap(a.mask):null;
 const tasks=[];root.traverse(o=>{if(!o.isMesh)return;for(const m of [].concat(o.material)){
  m.userData.originalColor??=m.color.clone();m.userData.originalMap??=m.map||null;
  let matched=false;
  for(const [key,materialNames] of Object.entries(a.materialRegions||{}))if(materialNames.includes(m.name)&&settings[key]){m.color.set(settings[key]);matched=true}
  if(mask&&m.userData.originalMap?.image){const original=m.userData.originalMap.image;const canvas=document.createElement('canvas');canvas.width=original.width;canvas.height=original.height;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(original,0,0);const pixels=ctx.getImageData(0,0,canvas.width,canvas.height),mc=document.createElement('canvas');mc.width=canvas.width;mc.height=canvas.height;const mx=mc.getContext('2d');mx.drawImage(mask,0,0,mc.width,mc.height);const maskData=mx.getImageData(0,0,mc.width,mc.height).data;const values=['main','sub','accent'].map(k=>new THREE.Color(settings[k]||a.colorSlots[k]||'#ffffff'));
   for(let i=0;i<pixels.data.length;i+=4){const rgb=[pixels.data[i]/255,pixels.data[i+1]/255,pixels.data[i+2]/255],w=[maskData[i]/255,maskData[i+1]/255,maskData[i+2]/255],sum=Math.max(1,w[0]+w[1]+w[2]);w.forEach((v,j)=>w[j]=v/sum);const coverage=w[0]+w[1]+w[2],lum=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];for(let channel=0;channel<3;channel++)pixels.data[i+channel]=255*(rgb[channel]*(1-coverage)+lum*w.reduce((s,v,j)=>s+v*values[j][['r','g','b'][channel]],0))}
   ctx.putImageData(pixels,0,0);if(m.userData.ownMap)m.map.dispose();const tex=new THREE.CanvasTexture(canvas);tex.flipY=m.userData.originalMap.flipY;tex.colorSpace=THREE.SRGBColorSpace;m.map=tex;m.color.set('#ffffff');m.userData.ownMap=true;m.needsUpdate=true;
  }
 }});return Promise.all(tasks)
}
export function allowed(a,body){return !a.deleted&&(!a.compatibleBodies?.length||a.compatibleBodies.includes(body.id))&&(!a.bodyId||a.bodyId!==body.id||!a.bodyVersion||a.bodyVersion===body.version||a.bodyFitKey&&a.bodyFitKey===body.fitKey)&&(a.kind!=='skinned'||a.skeletonFingerprint===body.skeletonFingerprint)}
export class Character{
 constructor(catalog){this.catalog=catalog;this.root=new THREE.Group();this.parts=new Map();this.body=null;this.motion=null;this.clip=null;this.bones=new Map();this.restInverse=new Map();this.config=null;this.generation=0}
 async setConfig(input){
  const config=structuredClone(input),a=this.catalog.assets[config.bodyId];if(!a||a.deleted||a.category!=='body')throw Error('共通素体がありません');const serial=++this.generation;
  if(this.body?.asset.id!==a.id||this.body?.asset.version!==a.version){
   const body=await acquire(a.model);if(serial!==this.generation){body.release();return}
   for(const id of [...this.parts.keys()])this.remove(id);if(this.body){this.root.remove(this.body.scene);disposeMaterials(this.body.scene);this.body.release()}
   this.body={...body,asset:a};this.root.add(body.scene);this.root.updateMatrixWorld(true);this.bones.clear();this.restInverse.clear();const inv=this.root.matrixWorld.clone().invert();body.scene.traverse(o=>{if(o.isBone){this.bones.set(o.name,o);this.restInverse.set(o.name,new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld).invert())}if(o.isMesh&&a.bodyRegionMappings?.[`${o.userData.sourceMesh}:${o.userData.sourcePrimitive}`])o.userData.bodyRegion=a.bodyRegionMappings[`${o.userData.sourceMesh}:${o.userData.sourcePrimitive}`]});this.mixer=new THREE.AnimationMixer(body.scene);this.actions=new Map(body.animations.map(c=>[c.name,this.mixer.clipAction(c)]));this.clip=null;
  }
  this.config=config;this.body.scene.traverse(o=>{if(o.isMesh)for(const m of [].concat(o.material))if(m.name==='Skin')m.color.set(config.skinColor||'#f7d5c7')});
  const ids=new Set(config.parts.map(p=>p.id));for(const id of [...this.parts.keys()])if(!ids.has(id))this.remove(id);
  for(const p of config.parts){const asset=this.catalog.assets[p.id];if(!asset||!allowed(asset,a))continue;let part=this.parts.get(p.id);
   if(part&&part.asset.version!==asset.version){this.remove(p.id);part=null}
   if(!part){
    if(asset.kind==='face'){part={asset,entry:p};this.parts.set(p.id,part);continue}
    const model=await acquire(asset.model);if(serial!==this.generation){model.release();return}
    const follow=new THREE.Group(),content=new THREE.Group();follow.add(content);content.add(model.scene);this.root.add(follow);part={...model,asset,entry:p,follow,content};this.parts.set(p.id,part)
    if(asset.kind==='skinned'){model.scene.traverse(o=>{if(o.isSkinnedMesh){const mapped=o.skeleton.bones.map(b=>this.bones.get(b.name));if(mapped.some(b=>!b))throw Error('ボーン名またはバインド情報が一致しません');o.skeleton=new THREE.Skeleton(mapped,o.skeleton.boneInverses.map(m=>m.clone()));o.frustumCulled=false}})}
   }
   part.entry=p;if(part.content){transform(part.content,p.transform||asset.transform);part.follow.visible=p.visible!==false;await colors(part.scene,asset,{...asset.colorSlots,...p.colors})}
  }
  await this.paintFace();this.applyMasks();this.update(0);return this
 }
 async paintFace(){
  const faces=[...this.parts.values()].filter(p=>p.asset.kind==='face'&&p.entry.visible!==false);const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=1024;const ctx=canvas.getContext('2d');ctx.fillStyle=this.config.skinColor||'#f7d5c7';ctx.fillRect(0,0,1024,1024);
  for(const part of faces){let image=await bitmap(part.asset.image);const uv=part.entry.uv||part.asset.uv;
   if(part.entry.colors?.main&&part.entry.colors.main!==part.asset.colorSlots.main){const tile=document.createElement('canvas');tile.width=image.width;tile.height=image.height;const tc=tile.getContext('2d');tc.drawImage(image,0,0);const pix=tc.getImageData(0,0,tile.width,tile.height),tint=new THREE.Color(part.entry.colors.main).convertLinearToSRGB();for(let i=0;i<pix.data.length;i+=4){const rgb=[pix.data[i],pix.data[i+1],pix.data[i+2]],hi=Math.max(...rgb),lo=Math.min(...rgb);if(hi-lo>45&&hi>70&&lo<225){const l=(hi+lo)/510;pix.data[i]=255*tint.r*l;pix.data[i+1]=255*tint.g*l;pix.data[i+2]=255*tint.b*l}}tc.putImageData(pix,0,0);image=tile}
   ctx.save();ctx.translate(uv.center[0]*1024,uv.center[1]*1024);ctx.rotate((uv.rotation||0)*Math.PI/180);if(uv.mirror)ctx.scale(-1,1);ctx.drawImage(image,-uv.size[0]*512,-uv.size[1]*512,uv.size[0]*1024,uv.size[1]*1024);ctx.restore()}
  this.body.scene.traverse(o=>{if(o.isMesh&&o.userData.bodyRegion==='head'&&!o.name.startsWith('Nose'))for(const m of [].concat(o.material)){if(m.userData.ownMap)m.map?.dispose();const tex=new THREE.CanvasTexture(canvas);tex.flipY=false;tex.colorSpace=THREE.SRGBColorSpace;m.map=tex;m.color.set('#ffffff');m.userData.ownMap=true;m.needsUpdate=true}})
 }
 applyMasks(){const regions=new Set([...this.parts.values()].filter(p=>p.entry.visible!==false).flatMap(p=>p.asset.hideRegions||[]));this.body.scene.traverse(o=>{if(o.isMesh){o.visible=!regions.has(o.userData.bodyRegion);if(o.name.startsWith('SimpleUnderwear'))o.visible=![...this.parts.values()].some(p=>['inner','pants'].includes(p.asset.category)&&p.entry.visible!==false)}})}
 remove(id){const p=this.parts.get(id);if(!p)return;if(p.follow){this.root.remove(p.follow);disposeMaterials(p.scene);p.scene.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.dispose()});p.release()}this.parts.delete(id)}
 play(name){if(!this.actions)return;if(name==='Tポーズ'){this.mixer.stopAllAction();this.body.scene.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.pose()});this.clip=name;this.update(0);return}if(!this.actions.has(name))return;if(this.clip===name)return;const action=this.actions.get(name);const old=this.actions.get(this.clip);action.reset().fadeIn(.2).play();old?.fadeOut(.2);this.clip=name}
 choose(kind){const names=[...this.actions.keys()];return names.find(n=>n===kind)||names.find(n=>n.toLowerCase().includes(kind.toLowerCase()))||names[0]}
 update(dt){this.mixer?.update(dt);this.root.updateMatrixWorld(true);const inverse=this.root.matrixWorld.clone().invert();for(const part of this.parts.values())if(part.follow&&part.asset.kind==='rigid'){const bone=this.bones.get(part.asset.anchor);if(bone&&this.restInverse.has(part.asset.anchor)){part.follow.matrixAutoUpdate=false;part.follow.matrix.copy(inverse).multiply(bone.matrixWorld).multiply(this.restInverse.get(part.asset.anchor));part.follow.matrixWorldNeedsUpdate=true}}}
 triangles(){let n=0;function count(o){if(!o.visible)return;if(o.isMesh)n+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;for(const child of o.children)count(child)}count(this.root);return n}
 dispose(){++this.generation;for(const id of [...this.parts.keys()])this.remove(id);if(this.body){this.mixer.stopAllAction();disposeMaterials(this.body.scene);this.body.release();this.root.remove(this.body.scene);this.body=null}this.mixer?.uncacheRoot(this.mixer.getRoot())}
}
