const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const wires={
 power:['24 V DC supply','Supplies the main board with regulated DC power.','U3 · KF7.62-2P','2 terminals: VIN_24V, GND','Fuse, reverse-polarity and TVS protection precede motor power distribution.'],
 keypad:['UP / DOWN keypad','Momentary commands from the separate user control board.','U18 · 3-pin','GND · UP_RAW · DOWN_RAW','Two independent input signals; the intended firmware requires continual button pressure.'],
 tof:['Time-of-flight sensor','Detects possible entry through the opening.','U6 · 6-pin','GND · TOF_3V3 · SDA_RAW · SCL_RAW · XSHUT_RAW · INT_RAW','I²C data/clock, enable and interrupt signals. Verify sensor behavior before final safety validation.'],
 pir:['PIR sensor','Motion detection inside the enclosure.','U10 · 3-pin','PIR_5V · PIR_RAW · GND','Filtered input to firmware. PIR alone cannot establish an empty enclosure.'],
 motor:['Motor + Hall sensors','Bidirectional lift motor drive and integrated Hall feedback.','CN1 · 6-pin','MOTOR_A · MOTOR_B · HALL_5V · HALL_A_RAW · HALL_B_RAW · GND','Motor terminals carry drive power; the remaining conductors provide encoder power and feedback.'],
 upper:['Upper limit switch','External upper limit switch. Detects the maximum upward travel position.','CN7-LIMIT-UP · 2-pin','LIMIT_UP input circuit · GND','Hardware direction logic is intended to inhibit further upward motion at the active limit.'],
 lower:['Lower limit switch','External lower limit switch. Detects the maximum downward travel position.','CN8-LIMIT-DOWN · 2-pin','LIMIT_DOWN input circuit · GND','Hardware direction logic is intended to inhibit further downward motion at the active limit.'],
 usb:['USB-C service interface','Connects the controller for programming and diagnostics.','USBC1','USB data pair · VBUS · GND · CC','USB-C is a service interface; it is not the 24 V motor supply.']
};
const connectors={motor:[
 ['24 V DC power input','U3 · 2 terminals','Connect the external regulated 24 V DC supply here. This input feeds the board protection and motor power distribution.',['U3'],'U3'],
 ['Motor & integrated Hall sensors','CN1 · 6 pins','Connect the DC gearmotor and its integrated Hall A/B feedback to this connector.',['CN1'],'CN1'],
 ['UP / DOWN keypad','U18 · 3 pins','Connect the separate keypad assembly here. Carries the UP and DOWN signals and common ground.',['U18'],'U18'],
 ['ToF sensor','U6 · 6 pins','Connect the entrance ToF sensor here. Provides its supply, I²C and control signals.',['U6'],'U6'],
 ['PIR sensor','U10 · 3 pins','Connect the interior PIR sensor here. Carries its supply, ground and sensor output.',['U10'],'U10'],
 ['Upper limit switch','CN7-LIMIT-UP · 2 pins','Connect the upper limit switch here. It detects when the platform reaches its upper travel limit and inhibits further upward movement.',['CN7-LIMIT-UP'],'CN7-LIMIT-UP'],
 ['Lower limit switch','CN8-LIMIT-DOWN · 2 pins','Connect the lower limit switch here. It detects when the platform reaches its lower travel limit and inhibits further downward movement.',['CN8-LIMIT-DOWN'],'CN8-LIMIT-DOWN'],
 ['USB-C service','USBC1','Connect USB for service, programming and diagnostics. Not the motor power input.',['USBC1'],'USBC1'],
 ['Operation & error indicator','LED1 · RGB status indicator','LED1 communicates the operating state of the lift system and alerts the user to detected errors or fault conditions. Status colors and patterns are defined by the firmware. It is independent of the equipment lighting system.',['LED1'],'LED1'],
 ],keypad:[['Keypad harness','U3 · Connector','Connect the keypad harness to U18 on the motor controller. Verify the physical pin order against the final harness and schematic.',['U3'],'U3']]};
const listing=()=>connectors[board];
let board='motor',selected=-1,chosenRef='',labels=true,model,requestId=0,yaw=.18,pitch=1.04,zoom=1,drag=null,raf=0;
const canvas=$('#canvas'),gl=canvas.getContext('webgl2',{antialias:true,alpha:true,preserveDrawingBuffer:true});
const V=`#version 300 es
 precision highp float;
 layout(location=0) in vec3 pos;layout(location=1) in vec3 normal;
 uniform vec3 rightV,upV,eyeV;uniform vec2 scaleV;out vec3 n;
 void main(){gl_Position=vec4(dot(pos,rightV)*scaleV.x,dot(pos,upV)*scaleV.y,-dot(pos,eyeV)*.23,1.0); n=normal;}`;
const F=`#version 300 es
 precision highp float;in vec3 n;uniform vec3 color;uniform float selected;uniform vec3 eyeV;out vec4 frag;
 void main(){vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;float light=.57+.32*max(dot(N,normalize(vec3(-.4,1.,.75))),0.)+.15*max(dot(N,eyeV),0.);vec3 c=mix(color,vec3(1.,.73,.21),selected*.64);frag=vec4(clamp(c*light+.045,0.,1.),1.);}`;
let prog, loc,vao,vb,ib;
if(gl){
 function shader(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
 prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,V));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,F));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));loc=Object.fromEntries(['rightV','upV','eyeV','scaleV','color','selected'].map(k=>[k,gl.getUniformLocation(prog,k)]));gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
}
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
function cam(){const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),aspect=canvas.clientWidth/Math.max(canvas.clientHeight,1);let r=[cy,0,-sy],u=[-sy*sp,cp,-cy*sp],e=[sy*cp,sp,cy*cp];let f=board==='motor'?Math.min(1.56,aspect*.86):Math.min(.86,aspect*.91);return {r,u,e,s:[f*zoom/aspect,f*zoom]}}
function render(){raf=0;if(!model||!gl||$('#explore').classList.contains('hidden'))return;let dpr=Math.min(devicePixelRatio,1.7);let w=Math.max(1,Math.round(canvas.clientWidth*dpr)),h=Math.max(1,Math.round(canvas.clientHeight*dpr));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(prog);gl.bindVertexArray(vao);let {r,u,e,s}=cam();gl.uniform3fv(loc.rightV,r);gl.uniform3fv(loc.upV,u);gl.uniform3fv(loc.eyeV,e);gl.uniform2fv(loc.scaleV,s);let refs=chosenRef?[chosenRef]:selected<0?[]:listing()[selected][3];
 for(let g of model.draws){let active=refs.includes(g.ref);gl.uniform3fv(loc.color,g.color);gl.uniform1f(loc.selected,active?1:0);gl.drawElements(gl.TRIANGLES,g.count,gl.UNSIGNED_INT,g.offset*4)}
 let placed=[],cw=canvas.clientWidth,ch=canvas.clientHeight;
 for(const el of $$('.marker')){let g=refCenter(el.dataset.ref),line=el.previousElementSibling;if(!g){el.hidden=true;line.hidden=true;continue}let x=dot(g,r)*s[0],y=dot(g,u)*s[1];let off=Math.abs(x)>1||Math.abs(y)>1;el.hidden=off;line.hidden=off;if(off)continue;
 let ax=(.5+x*.5)*cw,ay=(.5-y*.5)*ch,ew=el.offsetWidth||28,eh=el.offsetHeight||26,px=ax,py=ay;
 const candidates=[[0,0],[0,-32],[0,32],[-42,0],[42,0],[-34,-34],[34,-34],[-34,34],[34,34],[0,-64],[0,64],[-64,0],[64,0],[-52,50],[52,50]];
 for(let [dx,dy] of candidates){let tx=ax+dx,ty=ay+dy;if(tx-ew/2<5||tx+ew/2>cw-5||ty-eh/2<5||ty+eh/2>ch-5)continue;if(placed.every(b=>Math.abs(tx-b.x)>(ew+b.w)/2+5||Math.abs(ty-b.y)>(eh+b.h)/2+5)){px=tx;py=ty;break}}
 placed.push({x:px,y:py,w:ew,h:eh});el.style.left=px+'px';el.style.top=py+'px';const len=Math.hypot(px-ax,py-ay);line.hidden=len<8;line.style.left=ax+'px';line.style.top=ay+'px';line.style.width=len+'px';line.style.transform='rotate('+Math.atan2(py-ay,px-ax)+'rad)';
 }
}
function schedule(){if(!raf)raf=requestAnimationFrame(render)}
function refCenter(ref){let a=model?.draws.filter(g=>g.ref===ref);if(!a?.length)return null;let sum=[0,0,0];for(let g of a)g.center.forEach((v,i)=>sum[i]+=v*g.count);let count=a.reduce((s,g)=>s+g.count,0);return sum.map(v=>v/count)}
async function loadBoard(name){
 let rid=++requestId;board=name;selected=-1;chosenRef='';model=null;zoom=1;yaw=name==='motor'?.12:0;pitch=1.14;
 $$('.board').forEach(b=>b.classList.toggle('active',b.dataset.board===name));$('#modelTitle').textContent=name==='motor'?'Motor Controller V1.0':'UP / DOWN Keypad';$('#dimensions').textContent='Loading CAD geometry…';$('#loading').classList.remove('hidden');$('#loading').innerHTML='<div class="spinner"></div><b>Loading PCB geometry</b><small>Preparing the original CAD assembly</small>';$('#markers').innerHTML='';drawList();detail();
 if(!gl){$('#loading').innerHTML='<b>3D acceleration is unavailable</b><small>Use a browser with WebGL 2 enabled. The connections and safety views remain available.</small>';return}
 try{let [m,b]=await Promise.all([fetch(name+'.json').then(r=>{if(!r.ok)throw Error('Geometry index unavailable');return r.json()}),fetch(name+'.bin').then(r=>{if(!r.ok)throw Error('Geometry unavailable');return r.arrayBuffer()})]);if(rid!==requestId)return;
 if(vao){gl.deleteVertexArray(vao);gl.deleteBuffer(vb);gl.deleteBuffer(ib)}vao=gl.createVertexArray();vb=gl.createBuffer();ib=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(b,0,m.vertices*6),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(b,m.vertices*24),gl.STATIC_DRAW);model=m;$('#dimensions').textContent=Math.round(m.dimensions[0])+' × '+Math.round(m.dimensions[2])+' mm · CAD assembly';$('#loading').classList.add('hidden');makeMarkers();schedule();
 }catch(e){if(rid===requestId)$('#loading').innerHTML='<b>Could not load the model</b><small>'+e.message+'</small>'}
}
function drawList(){$('#sideTitle').textContent=board==='motor'?'Connections & status':'External connectors';let list=$('#moduleList');list.classList.add('connector-list');list.innerHTML=listing().map((m,i)=>'<button class="module '+(i===selected?'active':'')+'" data-module="'+i+'"><span class="modnum">'+m[4]+'</span><span><b>'+m[0]+'</b><small>'+m[1]+'</small></span></button>').join('');$$('.module').forEach(e=>e.onclick=()=>select(+e.dataset.module));}
function makeMarkers(){$('#markers').classList.add('connector-markers');$('#markers').innerHTML=listing().map((m,i)=>'<span class="marker-leader" hidden></span><button class="marker" data-ref="'+m[4]+'" data-index="'+i+'" title="'+m[0]+'" aria-label="'+m[0]+'">'+m[4].replace('CN7-LIMIT-UP','CN7 UP').replace('CN8-LIMIT-DOWN','CN8 DOWN')+'</button>').join('');$$('.marker').forEach(e=>e.onclick=()=>select(+e.dataset.index));$('#markers').classList.toggle('hidden',!labels)}
function detail(){let el=$('#detail');if(selected<0){el.innerHTML='<p class="eyebrow">INTERACTIVE MODEL</p><h3>Select a component</h3><p>Choose a connector or status indicator from the list, or select a marker on the assembly. The corresponding physical component is highlighted in gold.</p>';return}let m=listing()[selected];el.innerHTML='<p class="eyebrow">'+m[1]+'</p><h3>'+m[0]+'</h3><p>'+m[2]+'</p><div class="refs">'+m[3].map(r=>'<button data-refdetail="'+r+'" title="Highlight '+r+'">'+r+'</button>').join('')+'</div>';$$('[data-refdetail]').forEach(b=>b.onclick=()=>{chosenRef=chosenRef===b.dataset.refdetail?'':b.dataset.refdetail;$$('[data-refdetail]').forEach(x=>x.style.background=x.dataset.refdetail===chosenRef?'#cdece1':'');schedule()})}
function select(i){selected=i;chosenRef='';drawList();detail();$$('.marker').forEach(e=>e.classList.toggle('active',+e.dataset.index===i));schedule()}
$$('.board').forEach(e=>e.onclick=()=>loadBoard(e.dataset.board));$('#clear').onclick=()=>select(-1);$('#toggleMarkers').onclick=()=>{labels=!labels;$('#markers').classList.toggle('hidden',!labels);$('#toggleMarkers').textContent='Labels: '+(labels?'on':'off');$('#toggleMarkers').setAttribute('aria-pressed',labels);schedule()};
function view(name){yaw=name==='iso'?.12:0;pitch={iso:1.14,top:Math.PI/2,bottom:-Math.PI/2,side:0.03}[name];zoom=1;$$('[data-view]').forEach(x=>x.classList.toggle('on',x.dataset.view===name));schedule()}
$$('[data-view]').forEach(e=>e.onclick=()=>view(e.dataset.view));$('#reset').onclick=()=>view('iso');$('#in').onclick=()=>{zoom=Math.min(3,zoom*1.18);schedule()};$('#out').onclick=()=>{zoom=Math.max(.4,zoom/1.18);schedule()};canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.min(3,Math.max(.4,zoom*Math.exp(-e.deltaY*.0015)));schedule()},{passive:false});canvas.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)};canvas.onpointermove=e=>{if(!drag)return;yaw+=(e.clientX-drag.x)*.009;pitch=Math.max(-1.57,Math.min(1.57,pitch+(e.clientY-drag.y)*.009));drag={x:e.clientX,y:e.clientY};$$('[data-view]').forEach(b=>b.classList.remove('on'));schedule()};canvas.onpointerup=canvas.onpointercancel=()=>drag=null;new ResizeObserver(schedule).observe($('#stage'));
$$('.tab').forEach(b=>b.onclick=()=>{$$('.tab').forEach(x=>x.classList.toggle('active',x===b));$$('.page').forEach(p=>p.classList.toggle('hidden',p.id!==b.dataset.tab));schedule()});
const wireRefs={power:'U3',keypad:'U18',tof:'U6',pir:'U10',motor:'CN1',upper:'CN7-LIMIT-UP',lower:'CN8-LIMIT-DOWN',usb:'USBC1'};
async function locateWire(k){$('.tab[data-tab=explore]').click();if(board!=='motor'||!model)await loadBoard('motor');const idx=listing().findIndex(m=>m[4]===wireRefs[k]);if(idx>=0)select(idx)}
function showWire(k){let w=wires[k];$$('[data-wire]').forEach(e=>e.classList.toggle('active',e.dataset.wire===k));$('#wireDetail').innerHTML='<p class="eyebrow">SELECTED INTERFACE</p><h3>'+w[0]+'</h3><p>'+w[1]+'</p><dl><dt>BOARD REFERENCE</dt><dd>'+w[2]+'</dd><dt>SIGNALS (NOT PIN ORDER)</dt><dd>'+w[3]+'</dd><dt>FUNCTION</dt><dd>'+w[4]+'</dd></dl><button class="locate" id="locateWire">Locate '+wireRefs[k]+' on PCB</button>';$('#locateWire').onclick=()=>locateWire(k)}
$$('[data-wire]').forEach(e=>e.onclick=()=>showWire(e.dataset.wire));showWire('motor');
let pos=50,direction=0;function sim(){const blocked=$('#pet').checked||$('#motion').checked||$('#fault').checked;let status='IDLE · No movement requested',cl=false;if(blocked){status=$('#fault').checked?'BLOCKED · Motor overcurrent':'BLOCKED · Possible pet presence';cl=true}else if(direction===1&&pos>=100){status='STOPPED · Upper limit reached';cl=true}else if(direction===-1&&pos<=0){status='STOPPED · Lower limit reached';cl=true}else if(direction){pos=Math.min(100,Math.max(0,pos+direction*.6));status=direction===1?'MOVING UP · Hold button to continue':'MOVING DOWN · Hold button to continue'}$('#platform').style.bottom=12+pos*.76+'%';$('#position').textContent=Math.round(pos)+'%';$('#simStatus').textContent=status;$('#simStatus').classList.toggle('blocked',cl)}
for(const [id,d] of [['up',1],['down',-1]]){let b=$('#'+id);b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);direction=d;sim()};b.onpointerup=b.onpointercancel=()=>{direction=0;sim()};b.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();direction=d;sim()}};b.onkeyup=e=>{if(e.key===' '||e.key==='Enter'){direction=0;sim()}};b.onblur=()=>{direction=0;sim()}}
window.addEventListener('blur',()=>{direction=0;sim()});$('#simReset').onclick=()=>{pos=50;direction=0;['pet','motion','fault'].forEach(x=>$('#'+x).checked=false);sim()};setInterval(sim,50);
loadBoard('motor');

