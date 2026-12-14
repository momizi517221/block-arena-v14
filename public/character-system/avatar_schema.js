/* One validator for browser and Node. Only catalog-owned files and fits exist. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AZULIKE_APPEARANCE_SCHEMA=api})(typeof globalThis!=='undefined'?globalThis:this,()=>{
 const color=v=>typeof v==='string'&&/^#[a-fA-F0-9]{6}$/.test(v),clone=v=>JSON.parse(JSON.stringify(v));
 function sanitize(value,catalog){
  if(!value||typeof value!=='object')return null;
  const all=catalog.assets||{};let body=all[value.bodyId];if(!body||body.deleted||body.category!=='body')body=Object.values(all).find(a=>!a.deleted&&a.category==='body');if(!body)return null;
  const result={schemaVersion:1,catalogRevision:catalog.revision,bodyId:body.id,bodyVersion:body.version,skinColor:color(value.skinColor)?value.skinColor:'#f7d5c7',parts:[]},seen=new Set();
  for(const p of (Array.isArray(value.parts)?value.parts:[]).slice(0,40)){
   if(!p||typeof p.id!=='string')continue;const a=all[p.id];if(!a||a.deleted||a.category==='body'||seen.has(a.id))continue;
   if(a.compatibleBodies?.length&&!a.compatibleBodies.includes(body.id))continue;
   if(a.bodyId===body.id&&a.bodyVersion&&a.bodyVersion!==body.version&&!(a.bodyFitKey&&a.bodyFitKey===body.fitKey))continue;
   if(a.kind==='skinned'&&a.skeletonFingerprint!==body.skeletonFingerprint)continue;
   const colors={};for(const key of Object.keys(a.colorSlots||{}))if(color(p.colors?.[key]))colors[key]=p.colors[key];
   const occupied=result.parts.some(v=>all[v.id].category===a.category||a.exclusive?.includes(v.id)||a.exclusive?.includes(all[v.id].category));if(occupied)continue;
   // Geometry adjustments are approved by the developer in the catalog, not
   // accepted as arbitrary player-supplied scales, bone offsets or URLs.
   result.parts.push({id:a.id,version:a.version,colors,transform:clone(a.transform),uv:clone(a.uv),visible:p.visible!==false});seen.add(a.id)
  }return result
 }
 return {sanitize,color};
});
