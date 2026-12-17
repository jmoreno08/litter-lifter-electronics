/* Litter Lifter: conceptual peripheral meshes built from customer reference photos.
   This is a visualization, not supplier CAD or a mechanical fit claim. */
(() => {
 const catalog={
  pir:{title:'PIR motion sensor',ref:'U10',note:'Approximate reference geometry · Fresnel dome, sensor PCB and 3-wire lead. Wire colors are illustrative.',pose:[.42,.95],make:pir},
  tof:{title:'TOF400C · VL53L1X',ref:'U6',note:'Approximate reference geometry · optical window, mounting holes and six pads.',pose:[.30,1.03],make:tof},
  motor:{title:'DC gearmotor',ref:'CN1',note:'Approximate reference geometry · gear housing, output hub, motor and harness.',pose:[.40,.28],make:motor},
  upper:{title:'Upper roller limit switch',ref:'CN7-LIMIT-UP',note:'Reference body: 20 × 15.6 × 6.4 mm · roller Ø5.8 mm. Mounting geometry approximate. Three switch wires shown; use only the specified contacts for the two-pin board input.',pose:[.43,.36],make:limit},
  lower:{title:'Lower roller limit switch',ref:'CN8-LIMIT-DOWN',note:'Reference body: 20 × 15.6 × 6.4 mm · roller Ø5.8 mm. Mounting geometry approximate. Three switch wires shown; use only the specified contacts for the two-pin board input.',pose:[.43,.36],make:limit}
 };
 const C={green:[.10,.40,.23],black:[.085,.092,.095],dark:[.033,.036,.042],silver:[.66,.69,.71],white:[.88,.90,.89],gold:[.80,.58,.25],red:[.72,.18,.16]};
 const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>mul(a,1/(Math.hypot(...a)||1));
 function mesh(){
  const v=[];
  const tri=(a,b,c,color,normal)=>{const n=normal||norm(cross(sub(b,a),sub(c,a)));for(const p of [a,b,c])v.push(...p,...n,...color)};
  const quad=(a,b,c,d,col)=>{tri(a,b,c,col);tri(a,c,d,col)};
  const box=(center,size,col,axes=[[1,0,0],[0,1,0],[0,0,1]])=>{
   const p=(x,y,z)=>add(center,add(mul(axes[0],x*size[0]/2),add(mul(axes[1],y*size[1]/2),mul(axes[2],z*size[2]/2))));
   for(const [a,b,c,d] of [[p(-1,-1,-1),p(-1,1,-1),p(1,1,-1),p(1,-1,-1)],[p(-1,-1,1),p(1,-1,1),p(1,1,1),p(-1,1,1)],[p(-1,-1,-1),p(-1,-1,1),p(-1,1,1),p(-1,1,-1)],[p(1,-1,-1),p(1,1,-1),p(1,1,1),p(1,-1,1)],[p(-1,-1,-1),p(1,-1,-1),p(1,-1,1),p(-1,-1,1)],[p(-1,1,-1),p(-1,1,1),p(1,1,1),p(1,1,-1)]])quad(a,b,c,d,col);
  };
  function cylinder(a,b,r,col,opts={}){
   const axis=norm(sub(b,a)),u=norm(cross(axis,Math.abs(axis[1])>.9?[1,0,0]:[0,1,0])),w=norm(cross(axis,u)),n=opts.steps||40,inner=opts.inner||0,rb=opts.r2??r;
   const point=(p,rad,i)=>add(p,add(mul(u,rad*Math.cos(i*2*Math.PI/n)),mul(w,rad*Math.sin(i*2*Math.PI/n))));
   for(let i=0;i<n;i++){const j=i+1,A=point(a,r,i),B=point(a,r,j),D=point(b,rb,i),E=point(b,rb,j);quad(A,B,E,D,col);
    if(inner){const ai=point(a,inner,i),aj=point(a,inner,j),bi=point(b,inner,i),bj=point(b,inner,j);quad(ai,bi,bj,aj,col);quad(A,ai,aj,B,col);quad(D,E,bj,bi,col)}
    else{tri(a,B,A,col);tri(b,D,E,col)}
   }
  }
  const beam=(a,b,width,depth,col)=>{const x=norm(sub(b,a)),z=norm(cross(x,Math.abs(x[2])>.9?[0,1,0]:[0,0,1])),y=norm(cross(z,x));box(mul(add(a,b),.5),[Math.hypot(...sub(b,a)),width,depth],col,[x,y,z])};
  const wire=(pts,r,col)=>{for(let i=1;i<pts.length;i++)cylinder(pts[i-1],pts[i],r,col,{steps:12})};
  // Extruded planar outline, suitable for convex circuit board / gear profiles.
  const profile=(poly,y0,y1,col)=>{let center=poly.reduce((a,p)=>[a[0]+p[0]/poly.length,a[1]+p[1]/poly.length],[0,0]);for(let i=0;i<poly.length;i++){const j=(i+1)%poly.length,a=poly[i],b=poly[j];quad([a[0],y0,a[1]],[b[0],y0,b[1]],[b[0],y1,b[1]],[a[0],y1,a[1]],col);tri([center[0],y1,center[1]],[b[0],y1,b[1]],[a[0],y1,a[1]],col);tri([center[0],y0,center[1]],[a[0],y0,a[1]],[b[0],y0,b[1]],col)}};
  return{v,tri,quad,box,cylinder,beam,wire,profile};
 }
 function pir(m){
  m.box([0,0,0],[23,1.5,23],C.green);m.box([0,-1,0],[22,.6,22],[.12,.32,.19]);
  for(const x of [-9,9])for(const z of [-9,9]){m.cylinder([x,.76,z],[x,1,z],1.6,C.silver,{inner:1.05});m.cylinder([x,.77,z],[x,.82,z],1.04,C.dark)}
  m.cylinder([0,.8,0],[0,2.3,0],10.6,C.red);m.cylinder([0,2.3,0],[0,6.7,0],9.8,[.83,.84,.81]);
  // Faceted Fresnel-like dome, translucent appearance approximated by alternating cream tones.
  const r=9.85,steps=24,rings=7,baseY=6.3;
  const pt=(i,j)=>{const phi=(i/rings)*Math.PI/2,ang=j*2*Math.PI/steps;return[r*Math.cos(phi)*Math.cos(ang),baseY+r*Math.sin(phi),r*Math.cos(phi)*Math.sin(ang)]};
  for(let i=0;i<rings;i++)for(let j=0;j<steps;j++){let shade=((i+j)%3)*.025;const col=[.89-shade,.91-shade,.89-shade];m.quad(pt(i,j),pt(i,j+1),pt(i+1,j+1),pt(i+1,j),col)}
  for(let i=0;i<3;i++){let z=-3+i*3;m.cylinder([-10,.8,z],[-10,1.2,z],.85,C.silver);m.wire([[-11,-.2,z],[-14,-.2,z],[-18,-1,z+1],[-21,-1,z+2]],.58,[C.red,C.dark,[.84,.66,.13]][i])}
 }
 function tof(m){
  // Two round mounting ears with the central optical housing and six lower pads.
  m.box([0,0,0],[19,1.6,12],C.black);m.box([0,0,7.3],[20,1.6,5.5],C.black);
  for(const x of [-10,10]){m.cylinder([x,-.8,-.2],[x,.8,-.2],5.6,C.black,{inner:1.65});m.cylinder([x,.83,-.2],[x,1.05,-.2],2.45,C.gold,{inner:1.65})}
  // Rounded elliptical bezel and dark optical aperture.
  const oval=(w,h,n=48)=>Array.from({length:n},(_,i)=>[w/2*Math.cos(i*2*Math.PI/n),h/2*Math.sin(i*2*Math.PI/n)-.5]);
  m.profile(oval(17.1,11.8),.8,2.55,[.045,.047,.050]);m.profile(oval(14.2,9.4),2.55,3.0,[.018,.021,.029]);
  m.profile(oval(12.7,8.0),3.0,3.15,[.025,.035,.048]);
  for(let i=0;i<6;i++){const x=-7.75+i*3.1;m.cylinder([x,.82,8.0],[x,1.06,8.0],.94,C.gold,{inner:.48});m.cylinder([x,.83,8.0],[x,.88,8.0],.46,C.dark)}
 }
 function motor(m){
  // Body proportions from photo, not a manufacturer dimensioned motor CAD.
  m.cylinder([0,-43,0],[0,25,0],15.5,[.075,.08,.083]);m.cylinder([0,-44.3,0],[0,-42,0],15.6,C.silver);m.cylinder([0,24.5,0],[0,27.3,0],16.3,C.silver);m.cylinder([0,-47,0],[0,-44.3,0],4,C.silver);
  m.box([0,44,0],[34,33,23],[.13,.14,.15]);
  m.cylinder([0,44,9.9],[0,44,14.4],17.4,[.12,.13,.14],{steps:12});
  m.cylinder([0,44,14.4],[0,44,15.2],10.7,[.22,.23,.24]);m.cylinder([0,44,15.2],[0,44,16.6],8.1,C.silver,{inner:3.6});
  m.cylinder([0,44,16.65],[0,44,17],4,C.dark,{steps:6});m.cylinder([0,44,17],[0,44,17.1],2.9,[.02,.09,.14],{steps:6});
  for(const [x,y] of [[-16,54],[15,54],[-15,31],[15,31]]){m.cylinder([x,y,12.5],[x,y,14.5],2.55,[.25,.26,.26],{inner:1.0})}
  // Mounting tabs and cable loop.
  for(const [x,y] of [[-11,63],[11,27]]){m.box([x,y,0],[7,5,5],C.black);m.cylinder([x,y,2.55],[x,y,3],2.2,C.dark,{inner:1.15})}
  const lead=[[15,25,-1],[26,24,-1],[37,18,-1],[44,8,-1],[45,-6,-1],[39,-12,-1],[31,-6,-1],[31,7,-1],[41,14,-1],[48,4,-1],[48,-13,-1],[43,-27,-1]];
  m.wire(lead,1.45,C.dark);m.box([43,-31,-1],[6,9,5],C.black);m.box([43,-37,-1],[7,4,5],C.white);for(let i=0;i<6;i++)m.box([40.5+i, -39.1,-1],[.55,.9,2.5],C.silver);
 }
 function limit(m){
  m.box([0,0,0],[20,15.6,6.4],[.105,.11,.115]);m.box([0,5.9,0],[20,3.6,6.5],[.16,.17,.17]);
  for(const x of [-4.75,4.75]){m.cylinder([x,-.1,3.25],[x,-.1,3.31],1.25,[.025,.028,.03]);m.cylinder([x,-.1,-3.25],[x,-.1,-3.31],1.25,[.025,.028,.03])}
  m.cylinder([-5,7.9,0],[-5,8.7,0],1.4,[.62,.23,.12]);m.box([-7.5,8.25,0],[2,2,4],C.silver);
  m.beam([-7.5,9,0],[4.1,13.1,0],.7,4,C.silver);
  m.cylinder([4.1,15.0,-2],[4.1,15.0,2],2.9,C.white);m.cylinder([4.1,15.0,-2.25],[4.1,15.0,2.25],1.3,[.64,.66,.66]);
  for(let i=0;i<3;i++){let z=-1.7+i*1.7;const col=[C.dark,[.12,.27,.77],C.white][i];m.wire([[10,-4,z],[14,-4,z],[18,-5,z],[23,-6,z]],.55,col)}
 }
 let panel,canvas,gl,prog,buf,loc,count=0,active=null,yaw=.4,pitch=.8,zoom=1,drag=null,raf=0,observer;
 function setup(){
  panel=document.createElement('section');panel.className='peripheral-preview';panel.innerHTML='<div class="peripheral-head"><div><b class="peripheral-title"></b><small>3D reference model</small></div><button type="button" class="peripheral-reset" aria-label="Reset peripheral view">Reset</button></div><canvas class="peripheral-canvas" aria-label="Interactive 3D peripheral" tabindex="0"></canvas><p class="peripheral-note"></p><div class="peripheral-hint">Drag to rotate · scroll to zoom</div>';
  canvas=panel.querySelector('canvas');gl=canvas.getContext('webgl2',{antialias:true,alpha:true});
  if(!gl){panel.querySelector('.peripheral-hint').textContent='3D acceleration unavailable';return}
  function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
  prog=gl.createProgram();
  gl.attachShader(prog,shader(gl.VERTEX_SHADER,`#version 300 es
  layout(location=0) in vec3 pos;layout(location=1) in vec3 normal;layout(location=2) in vec3 color;uniform vec3 rightV,upV,eyeV;uniform vec2 scaleV;out vec3 n,c;void main(){gl_Position=vec4(dot(pos,rightV)*scaleV.x,dot(pos,upV)*scaleV.y,-dot(pos,eyeV)*.35,1.);n=normal;c=color;}`));
  gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,`#version 300 es
  precision highp float;in vec3 n,c;uniform vec3 eyeV;out vec4 frag;void main(){vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;float l=.55+.35*max(0.,dot(N,normalize(vec3(-.4,.8,.7))))+.13*abs(dot(N,eyeV));frag=vec4(clamp(c*l+.045,0.,1.),1.);}`));
  gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
  loc=Object.fromEntries(['rightV','upV','eyeV','scaleV'].map(k=>[k,gl.getUniformLocation(prog,k)]));buf=gl.createBuffer();gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
  const reset=()=>{if(active){[yaw,pitch]=active.pose;zoom=1;draw()}};
  panel.querySelector('button').onclick=reset;
  canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)};
  canvas.onpointermove=e=>{if(!drag)return;yaw+=(e.clientX-drag[0])*.012;pitch=Math.max(-1.57,Math.min(1.57,pitch+(e.clientY-drag[1])*.012));drag=[e.clientX,e.clientY];draw()};
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>drag=null;
  canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.6,Math.min(2.5,zoom*Math.exp(-e.deltaY*.0015)));draw()},{passive:false});
  canvas.onkeydown=e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','Home'].includes(e.key)){e.preventDefault();if(e.key==='Home')reset();else if(e.key==='ArrowLeft')yaw-=.15;else if(e.key==='ArrowRight')yaw+=.15;else if(e.key==='ArrowUp')pitch=Math.min(1.57,pitch+.15);else if(e.key==='ArrowDown')pitch=Math.max(-1.57,pitch-.15);else zoom=Math.max(.6,Math.min(2.5,zoom*(e.key==='+'?1.12:.89)));draw()}};
  observer=new ResizeObserver(draw);observer.observe(canvas);
 }
 function draw(){if(raf)return;raf=requestAnimationFrame(()=>{raf=0;if(!gl||!panel.isConnected||!count)return;const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight),d=Math.min(devicePixelRatio,2);canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(prog);gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,36,i*12)}
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),r=[cy,0,-sy],u=[-sy*sp,cp,-cy*sp],e=[sy*cp,sp,cy*cp],aspect=w/h,f=Math.min(.82,aspect*.82)*zoom;
  gl.uniform3fv(loc.rightV,r);gl.uniform3fv(loc.upV,u);gl.uniform3fv(loc.eyeV,e);gl.uniform2fv(loc.scaleV,[f/aspect,f]);gl.drawArrays(gl.TRIANGLES,0,count);
 })};
 window.renderPeripheral=(key,host)=>{
  active=catalog[key];if(!active)return;
  if(!panel)setup();host.prepend(panel);panel.querySelector('.peripheral-title').textContent=active.title;panel.querySelector('.peripheral-note').textContent=active.note;
  if(!gl)return;[yaw,pitch]=active.pose;zoom=1;const m=mesh();active.make(m);const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<m.v.length;i+=9)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],m.v[i+k]);hi[k]=Math.max(hi[k],m.v[i+k])}
  const c=lo.map((n,i)=>(n+hi[i])/2),size=Math.max(...hi.map((n,i)=>n-lo[i]));for(let i=0;i<m.v.length;i+=9)for(let k=0;k<3;k++)m.v[i+k]=(m.v[i+k]-c[k])*2/size;
  gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(m.v),gl.STATIC_DRAW);count=m.v.length/9;draw();
 };
})();
