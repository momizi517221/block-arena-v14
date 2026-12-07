
(()=>{ // preserve the original range elements as hidden data bindings, including save/import and existing input callbacks
 const nodes=new Map(); let active=null;
 function paint(r,o){let val=Number(r.value);o.textContent=String(Number(val.toFixed(6)));o.setAttribute('aria-label','現在値 '+o.textContent);}
 function apply(r,dir){let n=Number(r.value),min=Number(r.min||0),max=Number(r.max||100),step=Number(r.step)||1;let v=Math.max(min,Math.min(max,Number((n+dir*step).toFixed(8))));if(v===n)return;r.value=String(v);r.dispatchEvent(new Event('input',{bubbles:true}));r.dispatchEvent(new Event('change',{bubbles:true}));paint(r,nodes.get(r));}
 function stop(){if(active){clearTimeout(active.timer);active=null;}}
 function rate(t){return t>=3000?25:t>=2000?50:t>=1000?100:200;}
 function install(r){if(nodes.has(r))return;const wrap=document.createElement('div');wrap.className='azStep';const o=document.createElement('output');o.setAttribute('aria-live','off');nodes.set(r,o);r.classList.add('azRangeBacking');r.tabIndex=-1;r.setAttribute('aria-hidden','true');
 for(const dir of [-1,1]){const b=document.createElement('button');b.type='button';b.className='opt azAdjust';b.textContent=dir<0?'−':'+';b.setAttribute('aria-label',((r.dataset.pref||r.id||'数値').split(':').pop())+(dir<0?' を減らす':' を増やす'));let suppress=0;
 b.addEventListener('pointerdown',e=>{if(e.button!==0)return;stop();const a={b,r,dir,id:e.pointerId,x:e.clientX,y:e.clientY,start:performance.now(),held:false,timer:null};active=a;const tick=()=>{if(active!==a||!b.isConnected||!b.getClientRects().length){stop();return;}a.held=true;apply(r,dir);a.timer=setTimeout(tick,rate(performance.now()-a.start));};a.timer=setTimeout(tick,400);});
 b.addEventListener('click',e=>{if(e.detail!==0&&performance.now()<suppress){e.preventDefault();return;}apply(r,dir);});
 const finish=e=>{if(active?.b!==b||active.id!==e.pointerId)return;if(active.held||e.type==='pointercancel')suppress=performance.now()+650;stop();};
 b.addEventListener('pointerup',finish);b.addEventListener('pointercancel',finish);b.addEventListener('pointerleave',finish);
 b.addEventListener('pointermove',e=>{if(active?.b===b&&active.id===e.pointerId&&Math.hypot(e.clientX-active.x,e.clientY-active.y)>10){suppress=performance.now()+650;stop();}});
 b.addEventListener('contextmenu',e=>e.preventDefault());wrap.append(b);if(dir<0)wrap.append(o);}
 r.after(wrap);paint(r,o);r.addEventListener('input',()=>paint(r,o));r.addEventListener('change',()=>paint(r,o));}
 function scan(){document.querySelectorAll('input[type=range]').forEach(install);for(const [r,o] of nodes){if(!r.isConnected){nodes.delete(r);continue;}paint(r,o);}}
 scan();const observer=new MutationObserver(records=>{if(records.some(x=>Array.from(x.addedNodes).some(n=>n.nodeType===1&&(n.matches?.('input[type=range]')||n.querySelector?.('input[type=range]')))))scan();});observer.observe(document.body,{childList:true,subtree:true});setInterval(scan,250);
 window.addEventListener('pointerup',stop);window.addEventListener('pointercancel',stop);window.addEventListener('blur',stop);document.addEventListener('visibilitychange',stop);document.addEventListener('scroll',stop,true);
})();
