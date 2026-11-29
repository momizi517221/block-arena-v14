/* BLOCK ARENA V13 low-poly geometry retained for V14. */
window.Models=(()=>{
const clamp=Arena.clamp;
const white=[1,.95,.93],pink=[1,.48,.62],eye=[.175,.15,.235],navy=[.12,.16,.34],blue=[.20,.32,.86],lightBlue=[.32,.49,.96],cyan=[.28,.83,1],brown=[.39,.29,.28],silver=[.67,.68,.75],black=[.19,.17,.22],tan=[.94,.59,.27],cream=[1,.88,.70];
let V=[],transform=null,fur=white,team=blue,light=lightBlue,accent=cyan,dark=navy;
function tri(a,b,c,col){if(transform){a=transform(a);b=transform(b);c=transform(c)}let v=b.map((x,i)=>x-a[i]),w=c.map((x,i)=>x-a[i]),n=[v[1]*w[2]-v[2]*w[1],v[2]*w[0]-v[0]*w[2],v[0]*w[1]-v[1]*w[0]],l=Math.hypot(...n)||1,s=col===eye?1:.86+.16*(n[0]*-.4+n[1]*.8+n[2]*.45)/l,cc=col.map(x=>Math.min(1,x*s));for(let q of [a,b,c])V.push(...q,...cc)}
function quad(a,b,c,d,col){tri(a,b,c,col);tri(a,c,d,col)}
function mesh(pos,v,f,col,rx=0,rz=0){let q=v.map(([x,y,z])=>{let yy=y*Math.cos(rx)-z*Math.sin(rx),zz=y*Math.sin(rx)+z*Math.cos(rx);return[pos[0]+x*Math.cos(rz)-yy*Math.sin(rz),pos[1]+x*Math.sin(rz)+yy*Math.cos(rz),pos[2]+zz]});for(let a of f)for(let i=1;i<a.length-1;i++)tri(q[a[0]],q[a[i]],q[a[i+1]],col)}
function ring(pos,rows,col,rx=0,rz=0,n=12){let v=[],f=[];for(let [y,w,d,o=0] of rows)for(let i=0;i<n;i++){let a=2*Math.PI*i/n;v.push([w*Math.sin(a),y,d*Math.cos(a)+o])}for(let j=0;j<rows.length-1;j++)for(let i=0;i<n;i++){let k=(i+1)%n;f.push([j*n+i,j*n+k,(j+1)*n+k,(j+1)*n+i])}f.push(Array.from({length:n},(_,i)=>n-1-i));f.push(Array.from({length:n},(_,i)=>(rows.length-1)*n+i));mesh(pos,v,f,col,rx,rz)}
function box(x,y,z,w,h,d,col,rx=0,rz=0,b=.17){let v=[],f=[],cont=[[-1,-.64],[-.64,-1],[.64,-1],[1,-.64],[1,.64],[.64,1],[-.64,1],[-1,.64]];for(let [yy,s] of [[-h/2,1-b],[-h/2+h*b,1],[h/2-h*b,1],[h/2,1-b]])for(let [a,k] of cont)v.push([a*w/2*s,yy,k*d/2*s]);for(let j=0;j<3;j++)for(let i=0;i<8;i++){let k=(i+1)%8;f.push([j*8+i,(j+1)*8+i,(j+1)*8+k,j*8+k])}f.push([7,6,5,4,3,2,1,0],[24,25,26,27,28,29,30,31]);mesh([x,y,z],v,f,col,rx,rz)}
function patch(q,col,depth=.012){let v=q.concat(q.map(([x,y,z])=>[x,y,z-depth])),n=q.length,f=[Array.from({length:n},(_,i)=>i),Array.from({length:n},(_,i)=>2*n-1-i)];for(let i=0;i<n;i++)f.push([i,n+i,n+(i+1)%n,(i+1)%n]);mesh([0,0,0],v,f,col)}
const profiles=[[[-.40,.18,.20,.035],[-.35,.37,.30,.045],[-.25,.51,.37,.045],[-.12,.55,.405,.025],[.04,.50,.39,.005],[.20,.41,.34,-.015],[.32,.31,.26,-.025],[.40,.17,.16,-.035],[.43,.065,.065,-.04]],[[-.40,.23,.23,.025],[-.34,.40,.34,.035],[-.22,.52,.40,.025],[-.04,.55,.42,0],[.14,.51,.39,-.015],[.30,.41,.31,-.025],[.40,.26,.21,-.03],[.43,.12,.10,-.03]],[[-.40,.21,.24,.075],[-.34,.39,.34,.07],[-.22,.51,.39,.045],[-.08,.54,.405,.01],[.10,.49,.38,0],[.26,.39,.31,-.03],[.36,.27,.21,-.04],[.40,.10,.10,-.04]]];
let profile=profiles[0];
function depth(z){return z*(z<0?1+.13*1.65:1+.13*.35)}
function surface(x,y){let j=0;while(j<profile.length-2&&y>profile[j+1][0])j++;let a=profile[j],b=profile[j+1],k=clamp((y-a[0])/(b[0]-a[0]),0,1),w=a[1]+(b[1]-a[1])*k,d=a[2]+(b[2]-a[2])*k,o=a[3]+(b[3]-a[3])*k;return o+d*Math.sqrt(Math.max(.01,1-(x/w)**2))+.018}
function fp(points,h,col,offset=.008){let cx=points.reduce((s,p)=>s+p[0],0)/points.length,cy=points.reduce((s,p)=>s+p[1],0)/points.length,f=([x,y])=>[x,y+h,surface(x,y)+offset];for(let i=0;i<points.length;i++)tri(f([cx,cy]),f(points[i]),f(points[(i+1)%points.length]),col)}
function oval(x,y,w,h,t=0,n=24){return Array.from({length:n},(_,i)=>{let a=i*2*Math.PI/n,u=w*Math.cos(a),v=h*Math.sin(a);return[x+u*Math.cos(t)-v*Math.sin(t),y+u*Math.sin(t)+v*Math.cos(t)]})}
function stroke(points,width,h,col,o=.015){for(let i=0;i<points.length-1;i++){let a=points[i],b=points[i+1],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,nx=-dy/l*width/2,ny=dx/l*width/2;fp([[a[0]+nx,a[1]+ny],[a[0]-nx,a[1]-ny],[b[0]-nx,b[1]-ny],[b[0]+nx,b[1]+ny]],h,col,o)}for(let [x,y] of points)fp(oval(x,y,width/2,width/2,0,12),h,col,o+.001)}
function bez(a,b,c,d){return Array.from({length:8},(_,i)=>{let t=i/8,u=1-t;return[u*u*u*a[0]+3*u*u*t*b[0]+3*u*t*t*c[0]+t*t*t*d[0],u*u*u*a[1]+3*u*u*t*b[1]+3*u*t*t*c[1]+t*t*t*d[1]]})}
function cuteEye(s,h,o=.020){let seg=[[[.073,.154],[.086,.163],[.098,.153],[.098,.140]],[[.098,.140],[.098,.126],[.078,.109],[.062,.095]],[[.062,.095],[.075,.055],[.082,.016],[.081,-.025]],[[.081,-.025],[.081,-.087],[.056,-.126],[.013,-.128]],[[.013,-.128],[-.032,-.130],[-.058,-.096],[-.061,-.039]],[[-.061,-.039],[-.063,-.006],[-.060,.033],[-.056,.060]],[[-.056,.060],[-.066,.073],[-.065,.090],[-.051,.096]],[[-.051,.096],[-.009,.116],[.039,.138],[.073,.154]]];fp(seg.flatMap(a=>bez(...a)).map(([x,y])=>[s*(.198+x*.78),y*.91-.018]),h,eye,o)}
function goggles(type,h,scaled){for(let s of [-1,1]){let x=s*.20*1.18,a=scaled([x,h+.266,.255]);transform=([i,j,k])=>[a[0]+(i-x)*1.2,a[1]+(j-h-.266)*1.2,a[2]+(k-.255)*1.2];box(x,h+.266,.255,.320,.220,.195,dark,-.22,-s*.08);box(x,h+.273,.352,.270,.168,.060,team,-.22,-s*.08);box(x,h+.279,.390,.215,.125,.025,accent,-.22,-s*.08);patch([[x-.070,h+.316,.414],[x+.055,h+.316,.414],[x-.020,h+.240,.404]],type===0?[.66,.95,1]:[1,.90,.65],.006)}transform=null;box(...scaled([0,h+.27,.29]),.12,.055,.09,dark)}
function head(type,h,wave){profile=profiles[type];let hs=[.70,.78,.76][type],base=h-.40,scaled=([x,y,z])=>[x*hs,base+(y-base)*hs,depth(z)*hs-.02];transform=scaled;ring([0,h,0],profile,fur,0,0,16);
if(type===0){ring([0,h+.245,-.008],[[-.08,.397,.342],[.06,.335,.286]],navy,0,0,12);for(let s of [-1,1]){cuteEye(s,h);fp(oval(.35,-.172,.073,.033,.09,16).map(([x,y])=>[s*x,y]),h,pink,.012)}stroke(Array.from({length:17},(_,i)=>{let x=-.067+i*.134/16;return[x,-.202+.053*(x/.067)**2]}),.026,h,eye);transform=null;for(let s of [-1,1]){let a=-s*.22+wave,r=scaled([s*.22,h+.35,-.015]);ring(r,[[0,.08,.075],[.14,.125,.09],[.39,.118,.085],[.59,.085,.055],[.66,.035,.027],[.67,.012,.012]],white,-.10,a,10);patch([[-.046,.09],[.047,.09],[.085,.24],[.081,.42],[.045,.55],[-.015,.59],[-.067,.48],[-.08,.27]].map(([x,y])=>[r[0]+x*Math.cos(a)-y*Math.sin(a),r[1]+x*Math.sin(a)+y*Math.cos(a),r[2]+.106-y*.095]),pink)}goggles(type,h,scaled)}
else if(type===1){for(let s of [-1,1]){ring([s*.42,h+.33,-.03],[[-.17,.095,.09],[-.09,.18,.14],[.10,.18,.14],[.19,.10,.09]],black,0,-s*.27,8);fp([[-.14,.13],[-.07,.19],[.05,.18],[.14,.06],[.15,-.09],[.08,-.17],[-.05,-.18],[-.14,-.09]].map(([x,y])=>[s*(.235+x),y-.025]),h,[.26,.23,.30],.010);cuteEye(s,h,.035)}fp([[-.07,-.09],[-.045,-.074],[.045,-.074],[.07,-.09],[.042,-.136],[0,-.151],[-.042,-.136]],h,eye,.025);stroke([[-.10,-.20],[-.045,-.166],[0,-.198],[.045,-.21],[.10,-.164]],.027,h,eye,.024);ring([0,h,0],[[.16,.49,.375],[.26,.46,.36],[.32,.38,.31]],team,0,0,16);box(.43,h+.215,-.06,.15,.13,.16,team);mesh([0,h,0],[[.45,.25,-.08],[.65,.29,-.20],[.82,.19,-.28],[.68,.08,-.26],[.45,.16,-.08]],[[0,1,2,3,4],[4,3,2,1,0]],team);mesh([0,h,0],[[.45,.19,-.08],[.62,.09,-.14],[.73,-.15,-.20],[.55,-.08,-.15],[.43,.10,-.08]],[[0,1,2,3,4],[4,3,2,1,0]],light);transform=null}
else{for(let s of [-1,1])ring([s*.48,h+.04,-.025],[[-.30,.105,.10,.025],[-.22,.19,.18,.025],[.04,.20,.16],[.21,.14,.12,-.04]],[.66,.31,.13],-.12,s*.53+wave,8);fp([[-.44,-.17],[-.29,-.07],[-.10,-.02],[0,.035],[.10,-.02],[.29,-.07],[.44,-.17],[.36,-.29],[.21,-.36],[0,-.39],[-.21,-.36],[-.36,-.29]],h,cream,.022);fp([[-.085,.33],[.085,.33],[.060,.15],[.040,.01],[0,-.04],[-.04,.01],[-.06,.15]],h,cream,.024);for(let s of [-1,1])cuteEye(s,h,.033);fp([[-.083,-.075],[-.045,-.06],[.045,-.06],[.083,-.075],[.053,-.13],[0,-.155],[-.053,-.13]],h,[.23,.14,.13],.044);fp([[-.10,-.17],[-.04,-.185],[0,-.165],[.04,-.185],[.10,-.17],[.085,-.25],[.035,-.296],[-.035,-.296],[-.085,-.25]],h,[.40,.12,.12],.043);fp(oval(0,-.261,.05,.035,0,20),h,[1,.44,.39],.052);ring([0,h+.245,-.008],[[-.08,.405,.35],[.06,.345,.29]],dark,0,0,12);transform=null;goggles(type,h,scaled)}}
function arms(type,bob,weapon='assault'){let limb=type===1?black:type===2?cream:white;for(let s of [-1,1]){box(s*.39,1.01+bob,.02,.29,.29,.32,type===1?black:team,-.2,s*.4);box(s*.39,.97+bob,.13,.29,.09,.22,light,0,s*.25);box(s*.38,.84+bob,.22,.25,.29,.33,limb,-.85,s*.2);box(s*.32,.79+bob,.38,.23,.19,.24,dark,-.3,s*.25)}let y=.91+bob,x=.16;gunGeometry31(x,y,.49,weapon,team,dark,light)}
function body(type,bob,phase,moving,air,separate){let torso=type===0?team:[.24,.22,.28],limb=type===1?black:type===2?cream:white,boots=type===1?black:team;ring([0,.82+bob,0],[[-.34,.29,.22],[-.26,.37,.26],[.04,.32,.24],[.24,.38,.25],[.34,.25,.18]],torso,0,0,10);if(type!==0){box(0,.91+bob,.23,.45,.32,.10,dark);box(0,.51+bob,.10,.55,.08,.38,team)}ring([0,.68+bob,0],[[-.04,.375,.27],[.045,.37,.275]],brown,0,0,10);box(0,.68+bob,.28,.16,.13,.055,silver);for(let s of [-1,1]){box(s*.34,.66+bob,-.025,.23,.25,.26,type===0?brown:team,0,s*.12);box(s*.34,.74+bob,.11,.22,.10,.045,type===0?[.51,.40,.35]:light,0,s*.12);box(s*.34,.68+bob,.138,.055,.085,.025,dark)}box(0,.88+bob,-.26,.40,.40,.17,dark);box(0,.89+bob,-.355,.28,.14,.025,light);ring([0,1.19+bob,0],[[-.12,.33,.25],[-.04,.43,.30],[.09,.33,.26]],team,0,0,10);patch([[-.33,1.22+bob,.265],[.32,1.22+bob,.265],[.14,1.06+bob,.30],[-.19,1.10+bob,.30]],light);let sw=moving?Math.sin(phase)*.055:0;mesh([0,bob,0],[[.13,1.20,-.25],[.34,1.19,-.25],[.62,1.06+sw,-.37],[.88,.93+sw,-.45],[.65,.70+sw,-.43],[.39,.93+sw,-.37]],[[0,1,2,3,4,5],[5,4,3,2,1,0]],team);if(type===2)ring([.09,.55+bob,-.36],[[-.12,.12,.11],[.06,.15,.12],[.22,.11,.10],[.32,.045,.045]],cream,-.85+sw,-.35,7);else box(0,.45+bob,-.31,.25,.25,.24,white,0,0,.3);for(let s of [-1,1]){let st=moving?Math.sin(phase)*s:0,z=st*.17,r=Math.max(0,st)*.09;if(air){r=.10;z=s*.08}box(s*.19,.33+r,z,.28,.39,.29,limb,-st*.5);box(s*.19,.14+r,z+.08,.35,.26,.45,boots,-st*.25);box(s*.19,.065+r,z+.09,.34,.10,.44,dark,-st*.25)}if(!separate)arms(type,bob)}
function colors(type,hero){fur=type===2?tan:white;team=[hero?blue:[.71,.20,.40],[.80,.15,.20],[.96,.40,.10]][type];light=[hero?lightBlue:[.95,.39,.62],[.94,.29,.32],[1,.57,.22]][type];accent=[hero?cyan:[1,.60,.73],[1,.52,.32],[1,.78,.27]][type];dark=type===0?navy:[.17,.15,.21]}
function model(type,phase=0,moving=false,air=false,hero=false,separate=true){V=[];transform=null;colors(type,hero);let b=moving?Math.abs(Math.sin(phase))*.045:0;body(type,b,phase,moving,air,separate);head(type,1.68+b,moving?Math.sin(phase)*.028:0);return new Float32Array(V)}
function armModel(type,hero,weapon){V=[];transform=null;colors(type,hero);arms(type,0,weapon);return new Float32Array(V)}
function gunGeometry31(x,y,z,weapon,c,d,l,opticScale=.72,firstPerson=false){
const ivory=[.86,.90,.93], graphite=[.18,.23,.29], steel=[.39,.48,.55], amber=[.96,.47,.13], glow=[.20,.85,.91];
const spec={pistol:[.34,.19,.16],smg:[.56,.23,.20],shotgun:[.86,.27,.22],assault:[.75,.25,.21],sniper:[1.02,.20,.19]}[weapon]||[.75,.25,.21];let [len,h,w]=spec;
const B=(dx,dy,dz,bw,bh,bd,col,rx=0)=>box(x+dx,y+dy,z+dz,bw,bh,bd,col,rx,0,.19);
const bodyTransform=transform;
const stretch={pistol:0,smg:.10,shotgun:.12,assault:.15,sniper:.15}[weapon]||0;
if(stretch)transform=([vx,vy,vz])=>{const q=[vx,vy,vz+Math.max(0,vz-z)*stretch*1.8];return bodyTransform?bodyTransform(q):q;};
B(0,0,0,w,h,len,graphite);B(0,h*.29,-len*.05,w*1.07,h*.48,len*.86,ivory);B(0,-h*.31,0,w*.96,h*.22,len*.76,steel);
B(0,0,len*.48,w*.8,h*.76,len*.17,graphite);B(0,0,len*.56,w*.86,h*.65,.035,amber);
B(0,-h*.72,-len*.21,w*.58,.24,.15,graphite,-.25);B(0,-h*.76,-len*.24,w*.62,.12,.10,amber,-.25);
for(let side of [-1,1]){B(side*w*.54,h*.13,-len*.11,.014,.035,len*.28,glow);B(side*w*.54,-h*.12,len*.22,.015,.04,len*.32,amber);for(let k=0;k<4;k++)B(side*w*.55,h*.12,len*(.12+k*.075),.016,.055,.022,graphite);}
if(weapon!=='pistol'){B(0,h*.08,-len*.59,w*.69,h*.46,len*.24,ivory);B(0,-h*.08,-len*.70,w*.82,h*1.15,.065,graphite);B(0,-h*.15,-len*.62,w*.5,h*.25,len*.19,amber);}
if(weapon==='smg'||weapon==='assault'){B(0,-h*.9,len*.02,w*.65,.29,.15,graphite,.14);B(0,-h*1.42,len*.035,w*.69,.065,.17,amber);}
if(weapon==='shotgun'){B(0,-h*.30,len*.22,w*1.12,.11,len*.43,amber);for(let k=0;k<5;k++)B(0,-h*.36,len*(.06+k*.065),w*1.15,.035,.025,graphite);}
transform=bodyTransform;
// V40: independent sight geometry, preserving ADS clearance.
const sightY=opticHeight34(weapon), sightZ=-len*.18;
const previousTransform=transform;
// V38: align rear and forward apertures in the first-person projection.
// Keep the normal carry/world model, blending the optical housing at ADS.
const opticADS=firstPerson?Math.max(0,Math.min(1,(opticScale-.72)/.28)):0;
function opticPoint(xx,yy,zz,near){
  const depth=(zz-near)*(1-.55*opticADS);
  const newZ=near+depth;
  const nearView=z+sightZ+near+.04;
  const expansion=1+opticADS*depth/nearView*1.08;
  return [x+xx*expansion,y+sightY+yy*expansion,z+sightZ+newZ];
}
if(weapon!=='pistol')transform=([vx,vy,vz])=>{let q=[x+(vx-x)*opticScale,y+h*.5+(vy-y-h*.5)*opticScale,z+sightZ+(vz-z-sightZ)*opticScale];return previousTransform?previousTransform(q):q;};
if(weapon==='sniper'){
  // Smooth decorative optical housing. In ADS its silhouette stays outside the clear opening.
  const radius=.151*1.15, wall=.012, n=64;
  const carry=1-opticADS;
  const rows=[[-.060,radius],[-.044,radius+.003],[-.020,radius+.014*carry+.004],
    [.040,radius+.014*carry+.004],[.065,radius-.036*carry],[.148,radius-.036*carry],
    [.178,radius+.018*carry+.004],[.220,radius+.018*carry+.004],[.235,radius]];
  const point=(j,r,zz)=>opticPoint(Math.sin(j*2*Math.PI/n)*r,Math.cos(j*2*Math.PI/n)*r,zz,-.060);
  const face=(a,b,c,d,col)=>{tri(a,b,c,col);tri(a,c,d,col)};
  for(let j=0;j<n;j++){let k=(j+1)%n;
    for(let i=0;i<rows.length-1;i++){
      let [za,ra]=rows[i],[zb,rb]=rows[i+1];
      const col=i===0||i===7?steel:i===2||i===6?ivory:i===3||i===5?[.27,.33,.39]:graphite;
      face(point(j,ra,za),point(k,ra,za),point(k,rb,zb),point(j,rb,zb),col);
      let ia=Math.min(radius-wall,ra-wall),ib=Math.min(radius-wall,rb-wall);
      face(point(k,ia,za),point(j,ia,za),point(j,ib,zb),point(k,ib,zb),[.12,.16,.20]);
    }
    for(let i of [0,rows.length-1]){let [zz,r]=rows[i];const mid=r-wall*.32,inner=radius-wall;
      face(point(j,r,zz),point(k,r,zz),point(k,mid,zz),point(j,mid,zz),[.60,.68,.73]);
      face(point(j,mid,zz),point(k,mid,zz),point(k,inner,zz),point(j,inner,zz),[.16,.21,.26]);}
  }
  B(0,(h*.5+sightY-radius)/2,sightZ,.10,Math.max(.015,sightY-radius-h*.5),.15,graphite);
  // Decorative external details fade into the housing as the view approaches ADS.
  if(carry>.001){
    B(0,sightY+radius+.027*carry,sightZ+.095,.075*carry,.055*carry,.075*carry,graphite);
    B(0,sightY+radius+.052*carry,sightZ+.095,.086*carry,.016*carry,.082*carry,steel);
    for(let side of [-1,1]){
      B(side*(radius+.025*carry),sightY,sightZ+.095,.052*carry,.075*carry,.075*carry,graphite);
      B(side*(radius+.05*carry),sightY,sightZ+.095,.012*carry,.068*carry,.066*carry,amber);
    }
  }
}else if(weapon==='pistol'){
  for(let side of [-1,1])B(side*.058,sightY-.022,sightZ,.022,.065,.055,graphite);
  B(0,sightY-.036,len*.32,.016,.045,.035,glow);
}else{
  const half=(weapon==='shotgun'?.108:weapon==='smg'?.093:.112)*1.15;
  const apH=weapon==='shotgun'?.098:weapon==='smg'?.087:.105,apW=half-.009,cut=weapon==='shotgun'?.012:.025;
  const bottom=sightY-apH-.009;
  const depth=weapon==='assault'?.19:weapon==='shotgun'?.115:.075;
  B(0,(h*.5+bottom)/2,sightZ,.105,Math.max(.015,bottom-h*.5),.10,graphite);
  // Chamfered trapezoid: wider bottom, narrower top.
  const poly=(w,h,k)=>{let t=w*(weapon==='shotgun'?.94:weapon==='smg'?.76:.80);return [[-w+k,-h],[w-k,-h],[w-.005,-h+k],[t+.005,h-k],[t-k,h],[-t+k,h],[-t-.005,h-k],[-w+.005,-h+k]]};
  const rim=weapon==='shotgun'?.011:weapon==='smg'?.007:.009; const rows=[[-.038,apW+rim,apH+rim,cut],[0,apW+rim+.003,apH+rim+.003,cut],[depth*.65,apW+rim+.002,apH+rim+.002,cut],[depth+.03,apW+rim,apH+rim,cut]];
  const inner=poly(apW,apH,cut);let outer=rows.map(([zz,w,h,k])=>poly(w,h,k).map(([xx,yy])=>opticPoint(xx,yy,zz,-.038)));let inside=rows.map(([zz])=>inner.map(([xx,yy])=>opticPoint(xx,yy,zz,-.038)));
  const quad=(a,b,c,d,col)=>{tri(a,b,c,col);tri(a,c,d,col)};
  // V40: satin metal bevels and recessed dark liner, entirely within V38 rim.
  const satin=[.34,.41,.46],edge=[.61,.69,.74],liner=[.075,.105,.135],ceramic=[.74,.80,.84];
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  for(let i=0;i<8;i++){
    if(weapon!=='assault'&&(i===3||i===4||i===5))continue; // open compact and heavy guide sights
    let j=(i+1)%8;
    const bands=[0,.22,.70,1],colors=[edge,satin,liner];
    for(let b=0;b<3;b++){
      const a=bands[b],c=bands[b+1];
      quad(mix(outer[0][i],inside[0][i],a),mix(outer[0][j],inside[0][j],a),mix(outer[0][j],inside[0][j],c),mix(outer[0][i],inside[0][i],c),colors[b]);
    }
    quad(inside[3][i],inside[3][j],outer[3][j],outer[3][i],satin);
    for(let k=0;k<3;k++){
      const a=outer[k][i],b=outer[k][j],c=outer[k+1][j],d=outer[k+1][i];
      quad(a,b,c,d,k===0?satin:k===1&&(i===2||i===6)?ceramic:graphite);
      quad(inside[k][j],inside[k][i],inside[k+1][i],inside[k+1][j],liner);
      // Narrow inset color details on lower corner exterior, not inside the lens.
      if(k===1&&(i===1||i===7)){
        const u=.18,v=.82,lo=.18,hi=.30;
        const at=(t,q)=>mix(mix(a,b,t),mix(d,c,t),q);
        const nudge=p=>[x+(p[0]-x)*1.0005,y+sightY+(p[1]-y-sightY)*1.0005,p[2]];
        quad(...[at(u,lo),at(v,lo),at(v,hi),at(u,hi)].map(nudge),amber);
      }
    }
  }
  // Close the open ends with chamfered metal caps, and add sculpted exterior cheeks.
  if(weapon!=='assault')for(let i of [3,6])for(let k=0;k<3;k++)quad(outer[k][i],inside[k][i],inside[k+1][i],outer[k+1][i],edge);
  for(let i of [2,6]){
    let j=(i+1)%8;
    for(let k=0;k<3;k++){
      const a=outer[k][i],b=outer[k][j],c=outer[k+1][j],d=outer[k+1][i];
      const at=(t,q)=>{let p=mix(mix(a,b,t),mix(d,c,t),q);let side=i===2?1:-1;return [p[0]+side*(.003+.012*(1-opticADS)),p[1],p[2]];};
      quad(at(.08,.08),at(.72,.08),at(.62,.90),at(.12,.90),k===1?ceramic:satin);
      if(k===1)quad(at(.16,.18),at(.64,.18),at(.60,.34),at(.16,.34),weapon==='shotgun'?amber:glow);
    }
  }
  B(0,bottom-.020,sightZ-.043,.075,.012,.025,graphite); B(0,bottom-.027,sightZ-.057,.043,.004,.006,amber);

}
transform=previousTransform;
}
function opticHeight34(weapon){return ({pistol:.17,smg:.26,shotgun:.30,assault:.28,sniper:.32})[weapon]||.28;}
function fpGunModel(weapon='assault',opticScale=1){V=[];transform=null;gunGeometry31(.20,-.24,.65,weapon,blue,navy,lightBlue,opticScale,true);box(.31,-.37,.29,.17,.19,.29,white,-.45);box(.065,-.34,.52,.15,.18,.25,white,-.55);return new Float32Array(V)}
function boltModel46(fp=false,stage=0){V=[];transform=null;let x=fp?.20:.16,y=fp?-.24:.91,z=(fp?.65:.49)-.20-.15*stage;let steel=[.44,.53,.61],dark=[.14,.18,.23],amber=[.96,.47,.13];box(x+.106,y+.052,z,.032,.038,.23,steel);box(x+.155,y+.05+.035*stage,z,.12,.045,.045,steel);box(x+.21,y+.05+.035*stage,z,.053,.072,.06,dark);box(x+.215,y+.085+.035*stage,z,.048,.015,.052,amber);return new Float32Array(V)}
function flashModel(fp=false,weapon='assault'){V=[];transform=null;let len=({pistol:.34,smg:.56,shotgun:.86,assault:.75,sniper:1.02}[weapon]||.75);len*=1+1.8*({pistol:0,smg:.10,shotgun:.12,assault:.15,sniper:.15}[weapon]||0);if(fp)ring([.20,-.24,.65+len*.56+.025],[[-.07,.035,.045],[0,.105,.13],[.07,.035,.045]],[1,.82,.25],0,0,6);else ring([.16,.91,.49+len*.56+.025],[[-.13,.055,.10],[0,.145,.19],[.13,.055,.10]],[1,.82,.25],0,0,6);return new Float32Array(V)}
function skyModel49(){V=[];transform=null;const A=Arena,st=A.stages.skypark;function cube(x,z,w,h,d,b,col){let a=x-w/2,c=x+w/2,e=z-d/2,f=z+d/2;quad([a,b,e],[c,b,e],[c,h,e],[a,h,e],col);quad([c,b,e],[c,b,f],[c,h,f],[c,h,e],col);quad([c,b,f],[a,b,f],[a,h,f],[c,h,f],col);quad([a,b,f],[a,b,e],[a,h,e],[a,h,f],col);quad([a,h,e],[c,h,e],[c,h,f],[a,h,f],col.map(v=>Math.min(1,v+.08)));quad([a,b,e],[a,b,f],[c,b,f],[c,b,e],col.map(v=>v*.72))}for(let x=-30;x<30;x+=3)for(let z=-18;z<42;z+=3){let path=Math.abs(x+1.5)<3||Math.abs(z+1.5-12)<3||Math.abs(x+1.5)>25||Math.abs(z+1.5-12)>25;let n=((x+z)/3)%2===0?.025:0;let c=path?[.65+n,.68+n,.68+n]:[.43+n,.64+n,.36+n];quad([x,0,z],[x,0,z+3],[x+3,0,z+3],[x+3,0,z],c)}for(let [x,z,w,h,d,b,c] of [...st.platforms,...st.walls])cube(x,z,w,h,d,b||0,c||[.65,.7,.7]);for(let k=0;k<12;k++){let t=k*5-27,h=9+(k*7%17);for(let [x,z] of [[t,-26],[t,50],[-39,t+12],[39,t+12]])cube(x,z,4,h,5,0,[.47,.61,.70])}return new Float32Array(V)}
function mapModel(){if(Arena.stageId()==='skypark')return skyModel49();V=[];transform=null;function block(x,z,w,h,d,plat=false){let a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2,base=plat?[.43,.58,.65]:[.70,.64,.54],t=base.map(v=>v+.13),side=base.map(v=>v-.08);quad([a,0,c],[b,0,c],[b,h,c],[a,h,c],base);quad([b,0,c],[b,0,e],[b,h,e],[b,h,c],side);quad([b,0,e],[a,0,e],[a,h,e],[b,h,e],base);quad([a,0,e],[a,0,c],[a,h,c],[a,h,e],side);quad([a,h,c],[b,h,c],[b,h,e],[a,h,e],t);if(plat){let y=h+.002,c1=[.91,.77,.35],r=.09;quad([a,y,c],[b,y,c],[b,y,c+r],[a,y,c+r],c1);quad([a,y,e-r],[b,y,e-r],[b,y,e],[a,y,e],c1);quad([a,y,c],[a+r,y,c],[a+r,y,e],[a,y,e],c1);quad([b-r,y,c],[b,y,c],[b,y,e],[b-r,y,e],c1)}}for(let x=-16;x<16;x+=4)for(let z=-10;z<34;z+=4){let k=((x+z+26)/4)%2===0?.65:.60;quad([x,0,z],[x,0,z+4],[x+4,0,z+4],[x+4,0,z],[k,k+.04,k-.02])}for(let w of Arena.walls)block(...w);for(let w of Arena.platforms)block(...w,true);return new Float32Array(V)}
function shadowModel(){V=[];transform=null;for(let i=0;i<32;i++){let a=i*Math.PI/16,b=(i+1)*Math.PI/16;tri([0,.024,0],[.62*Math.cos(a),.024,.44*Math.sin(a)],[.62*Math.cos(b),.024,.44*Math.sin(b)],[.42,.48,.41])}return new Float32Array(V)}
function displayGun83(weapon){V=[];transform=null;gunGeometry31(0,0,0,weapon,[.25,.43,.65],[.15,.22,.32],[.55,.82,.92],.72,false);return new Float32Array(V)}
return{model,armModel,fpGunModel,boltModel46,flashModel,mapModel,shadowModel,displayGun83};})();
