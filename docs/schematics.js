(() => {
 const sheets=[
 {id:'motor-1',title:'Power Input & Protection',board:'motor',page:1,desc:'Receives the external 24 V DC supply and routes protected power to the motor stage. A fuse, reverse-polarity protection and transient suppression help protect the electronics.',refs:['U3','U1']},
 {id:'motor-2',title:'Motor Driver & H-Bridge',board:'motor',page:2,desc:'The DRV8701 and four MOSFETs form a bidirectional motor drive. The controller commands motor direction and PWM, while CN1 connects the motor and integrated Hall signals.',refs:['U7','CN1']},
 {id:'motor-3',title:'Motor Current Sensing',board:'motor',page:3,desc:'Conditions the motor current feedback for the ESP32-S3 analog input. This information is intended to support detection of abnormal loads and fault conditions.',refs:['R17','D2']},
 {id:'motor-4',title:'Hall Encoder Interface',board:'motor',page:4,desc:'Filters and conditions the two Hall feedback channels from the motor, providing movement information to the controller.',refs:['U8']},
 {id:'motor-5',title:'DC/DC Power Supply',board:'motor',page:5,desc:'Converts the protected motor supply into 5 V and 3.3 V rails for the logic and sensor interfaces.',refs:['U9','U12']},
 {id:'motor-6',title:'ESP32-S3 Controller',board:'motor',page:6,desc:'Coordinates the user inputs, motion feedback, safety signals and motor commands. Includes USB-C and UART service interfaces for programming and diagnostics.',refs:['U2','USBC1']},
 {id:'motor-7',title:'User Interface',board:'motor',page:7,desc:'Connects the keypad, ToF, PIR and upper/lower limit switches to the main board. Input conditioning and protection circuits prepare their signals for the controller.',refs:['U18','U6','U10','CN7-LIMIT-UP','CN8-LIMIT-DOWN']},
 {id:'motor-8',title:'Safety Sensors',board:'motor',page:8,desc:'Hardware logic combines the end-of-travel signals with the requested direction and enable command to produce the intended safe motor-enable signal. Behavior requires prototype validation.',refs:['U13','U16']},
 {id:'motor-9',title:'RGB Status Indicator',board:'motor',page:9,desc:'The RGB LED and its buffer provide visible operating and error indications. The final colors and patterns are defined by the firmware.',refs:['LED1','U17']},
 {id:'keypad-1',title:'UP / DOWN Keypad',board:'keypad',page:1,desc:'Two momentary pushbuttons provide independent UP and DOWN commands through a three-pin connector with common ground. The intended firmware is hold-to-move.',refs:['U1','U2','U3']}
 ];
 const $=id=>document.getElementById(id),list=$('schList'),img=$('schImage'),viewport=$('schViewport');let selected=0,mode='focus',zoom=1,drag=null;
 function drawList(){list.innerHTML='';for(const board of ['motor','keypad']){
  const h=document.createElement('h3');h.textContent=board==='motor'?'Motor controller':'Keypad';list.append(h);
  sheets.forEach((s,i)=>{if(s.board!==board)return;const b=document.createElement('button');b.type='button';b.className='sch-item'+(i===selected?' active':'');b.setAttribute('aria-pressed',String(i===selected));b.innerHTML='<span class="sch-num">'+s.page.toString().padStart(2,'0')+'</span><span>'+s.title+'</span>';b.onclick=()=>select(i);list.append(b)});
 }}
 function measure(){img.style.width=(zoom*100)+'%';$('schZoom').textContent=Math.round(zoom*100)+'%';$('schFocus').setAttribute('aria-pressed',String(mode==='focus'));$('schFocus').classList.toggle('active',mode==='focus');$('schFull').setAttribute('aria-pressed',String(mode==='full'));$('schFull').classList.toggle('active',mode==='full')}
 function drawImage(){const s=sheets[selected],a=window.SCH_ASSETS?.[s.id];if(a){img.src=a[mode];img.alt=s.title+' schematic, '+(mode==='full'?'complete sheet':'circuit detail');$('schError').classList.add('hidden')}else{$('schError').classList.remove('hidden');img.removeAttribute('src')}measure();viewport.scrollTop=0;viewport.scrollLeft=0}
 function select(i){selected=Math.max(0,Math.min(sheets.length-1,i));mode='focus';zoom=1;const s=sheets[selected];$('schTitle').textContent=s.title;$('schSheet').textContent=(s.board==='motor'?'MOTOR CONTROLLER · SHEET '+s.page+' OF 9':'KEYPAD · SHEET 1 OF 1');$('schDesc').textContent=s.desc;$('schRefs').innerHTML='';for(const ref of s.refs){const button=document.createElement('button');button.type='button';button.className='sch-locate';button.textContent='Locate '+ref+' on PCB';button.onclick=()=>window.locateSchematicComponent?.(s.board,ref,s.title);$('schRefs').append(button)}$('schPrevious').disabled=selected===0;$('schNext').disabled=selected===sheets.length-1;drawList();drawImage()}
 function setMode(m){mode=m;zoom=1;drawImage()}
 $('schFocus').onclick=()=>setMode('focus');$('schFull').onclick=()=>setMode('full');
 $('schMinus').onclick=()=>{zoom=Math.max(1,zoom-.25);measure()};$('schPlus').onclick=()=>{zoom=Math.min(3,zoom+.25);measure()};$('schFit').onclick=()=>{zoom=1;measure();viewport.scrollLeft=0;viewport.scrollTop=0};
 $('schPrevious').onclick=()=>select(selected-1);$('schNext').onclick=()=>select(selected+1);
 viewport.onpointerdown=e=>{if(e.pointerType!=='mouse'||e.button!==0)return;drag={x:e.clientX,y:e.clientY,left:viewport.scrollLeft,top:viewport.scrollTop};viewport.setPointerCapture(e.pointerId);viewport.classList.add('dragging')};
 viewport.onpointermove=e=>{if(!drag)return;viewport.scrollLeft=drag.left+drag.x-e.clientX;viewport.scrollTop=drag.top+drag.y-e.clientY};
 viewport.onpointerup=viewport.onpointercancel=viewport.onlostpointercapture=()=>{drag=null;viewport.classList.remove('dragging')};
 viewport.addEventListener('wheel',e=>{if(e.ctrlKey){e.preventDefault();zoom=Math.min(3,Math.max(1,zoom+(e.deltaY<0?.25:-.25)));measure()}},{passive:false});
 select(0);
})();
