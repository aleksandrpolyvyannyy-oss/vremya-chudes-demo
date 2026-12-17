const $=s=>document.querySelector(s), form=$('form');
const phone=form.elements.phone;
phone.addEventListener('input',()=>{
 let n=phone.value.replace(/\D/g,'').replace(/^[78]/,'').slice(0,10);
 phone.value=n?'+7 ('+n.slice(0,3)+(n.length>3?') '+n.slice(3,6):'')+(n.length>6?'-'+n.slice(6,8):'')+(n.length>8?'-'+n.slice(8):''):'';
});
form.querySelector('button').onclick=()=>{$('output').textContent='Это демонстрация. Заявка не отправлена.'};
// A camera travels along the snowy path. Scroll and playback share one timeline.
(()=>{
 const canvas=$('.journey canvas'),g=canvas.getContext('2d');
 if(!g)return;
 const hero=$('.hero'),slide=$('.scene'),cast=$('#heroes'),play=$('.down'),skip=$('.skip');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const clamp=x=>Math.max(0,Math.min(1,x)),ease=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
 const {sin,PI}=Math;
 let seed=341,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const snow=Array.from({length:680},()=>[rand()-.5,rand(),rand(),rand()]);
 const stars=Array.from({length:125},()=>[rand(),rand(),rand()]);
 const cabin=new Image(),tree=new Image();
 let ready=false,w,h,top,end,leadIn,bowX,bowY,frameId=0,last=0,run=null;
 // Soft sprites keep hundreds of moving particles cheap on phones.
 function sprite(colors){
  const c=document.createElement('canvas');c.width=c.height=128;
  const brush=c.getContext('2d'),gradient=brush.createRadialGradient(64,64,0,64,64,64);
  colors.forEach(([stop,color])=>gradient.addColorStop(stop,color));
  brush.fillStyle=gradient;brush.fillRect(0,0,128,128);return c;
 }
 const warm=sprite([[0,'#fffce4'],[.09,'#ffdb8d'],[.3,'#ff9b3966'],[1,'#ff842000']]);
 const mist=sprite([[0,'#a9d8ff88'],[1,'#9ccfff00']]);
 const flake=sprite([[0,'white'],[.36,'#ffffffdd'],[1,'#ffffff00']]);
 function dot(image,x,y,r,alpha,ry=r){
  g.globalAlpha=clamp(alpha);g.drawImage(image,x-r,y-ry,r*2,ry*2);
 }
 const hd=Math.min(innerWidth,innerHeight)*devicePixelRatio>=960 && !navigator.connection?.saveData;
 const regular=['assets/door.webp','assets/porch.webp','assets/pair-29.webp','assets/group-29.webp'];
 const sharp=['assets/door-hd.avif','assets/porch-hd.avif','assets/pair-29-hd.webp','assets/group-29-hd.avif'];
 const sceneImages=(hd?sharp:regular).map(url=>{
  const img=new Image();img.dataset.url=url;return img;
 });
 const [doors,porch,couple,group]=sceneImages;
 const copy=$('.story-copy'),messages=copy.querySelectorAll('.story-message');
 const stacked=matchMedia('(max-aspect-ratio:11/10)');
 // Each half-door rotates about its outer jamb. Adjacent vertical strips
 // project the carved panels and reflect the change of light as they turn.
 function panels(a){
  const angle=a*PI*.5,c=Math.cos(angle),s=sin(angle);
  if(a>=.999)return;
  for(const side of [-1,1]){
   g.save();g.translate(side<0?0:1,0);g.scale(-side,1);
   const count=128;
   for(let j=0;j<count;j++){
    const u=j/count,v=(j+1)/count;
    const k=1/(1-u*s*.29);
    const x=.5*u*c*k,dx=.5*v*c/(1-v*s*.29)-x;
    const col=side<0?j:count*2-1-j;
    g.drawImage(doors,col*doors.width/(count*2),0,doors.width/(count*2),doors.height,x,(1-k)/2,dx+.00058,k);
   }
   g.fillStyle='rgba(20,8,2,'+(a*.48)+')';
   g.fillRect(0,0,.5*c/(1-s*.29),1);
   g.restore();
  }
 }
 // Perspective gait. World coordinates are in units of one actor's height.
 // Only the swing leg moves between footfalls. The stance boot stays at
 // its world-space contact point, including while the other foot passes it.

 // Contact times include the initial weight transfer and a shorter gathering step.
 const tracks=[
  {start:.353,stop:.574,depth:.566,side:-1,stance:.048,steps:[0,.218,.494,.765,1,1],times:[0,.226,.414,.602,.8,1],lead:0},
  {start:.381,stop:.618,depth:.522,side:1,stance:.035,steps:[0,.178,.406,.629,.839,1,1],times:[0,.19,.342,.505,.659,.823,1],lead:1}
 ];
 const soft=x=>x*x*x*(10+x*(6*x-15));
 function pose(r,p){
  const n=r.steps.length-1,progress=clamp((p-r.start)/(r.stop-r.start));
  let j=0;
  while(j<n-1 && progress>=r.times[j+1])j++;
  const dt=r.times[j+1]-r.times[j],v=(progress-r.times[j])/dt,beat=j+v;
  const swing=(j+r.lead)%2;
  const energy=ease(0,.68,beat)*(1-ease(n-.92,n,beat));
  const phase=PI*(beat+r.lead);
  const shift=sin(phase+.19)*energy;
  const feet=[0,1].map(i=>{
   const a=r.steps[Math.max(0,j-1)],b=r.steps[j+1],planted=i!==swing;
   // Heel rises first. Toes stay at the contact until push-off.
   const f=clamp((v-.102)/.898);
   const z=planted?r.steps[j]:a+(b-a)*soft(f);
   const toe=planted?0:ease(.0,.18,v)*(1-ease(.18,.56,v));
   const heel=planted?(j?1-ease(0,.165,v):0):ease(.57,.915,v)*(j===n-1?1-ease(.91,1,v):1);
   const stride=planted?0:Math.min(1,(b-a)*2.65);
   const lift=stride*(.75*sin(PI*f)**2+.25*toe);
   const knee=stride*ease(.015,.39,v)*(1-ease(.39,.92,v));
   const scale=r.depth/(1-.304*z);
   const ground=.414+.36/(1-.304*z);
   const x=.5+r.side*(.113+.034*z)+(2*i-1)*scale*(r.stance-.008*lift+.002*toe);
   return {z,scale,x,ground,lift,knee,toe,heel};
  });
  // Cubic interpolation through the pelvis positions with shared velocities.
  const mid=i=>(r.steps[Math.max(0,i-1)]+r.steps[i])/2;
  const speed=i=>i<=0||i>=n?0:(mid(i+1)-mid(i-1))/(r.times[i+1]-r.times[i-1]);
  const u=mid(j)+(mid(j+1)-mid(j))*v*v*(3-2*v)+v*(1-v)*dt*((1-v)*speed(j)-v*speed(j+1));
  const size=r.depth/(1-.304*u);
  const x=.5+r.side*(.113+.034*u)+shift*size*(r.lead?.014:.018);
  const load=sin(PI*(v-.052))**2-.18*sin(2*PI*v);
  const settle=ease(n-.48,n,beat)*(1-ease(r.stop,r.stop+.022,p));
  const y=.414+.36/(1-.304*u)-size*((r.lead?.012:.015)*load*energy-.004*settle);
  return {x,y,size,feet,shift,beat,roll:.005*shift,energy};
 }
 function shade(x,y,rx,ry,alpha){
  g.save();g.translate(x,y);g.scale(rx,ry);
  const grad=g.createRadialGradient(0,0,0,0,0,1);
  grad.addColorStop(0,'rgba(24,11,7,'+alpha+')');grad.addColorStop(1,'rgba(24,11,7,0)');
  g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore();
 }
 // Project an articulated, textured relief. Each actor has a neck pivot,
 // a rounded face, shoulders, forearms, hands and a separate gaze track.
 function createPerformance(){
  const layer=document.createElement('canvas');
  const gl=layer.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:true,depth:false});
  if(!gl)return null;
  const program=gl.createProgram();
  function shader(kind,source){
   const code=gl.createShader(kind);gl.shaderSource(code,source);gl.compileShader(code);
   if(!gl.getShaderParameter(code,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(code));
   gl.attachShader(program,code);
  }
  shader(gl.VERTEX_SHADER,`
   precision highp float;
   attribute vec2 point;
   uniform float woman;
   uniform vec4 neck,arm,expression,cloth,timing;
   varying vec2 uv;
   varying float lighting; varying vec3 tint;
   mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
   float bell(vec2 p,vec2 span){vec2 d=p/span;return exp(-dot(d,d));}
   void main(){
    vec2 st=point;
    float x0=mix(0.,442.,woman);
    uv=vec2((x0+st.x)/880.,st.y/1100.);
    vec2 face=mix(vec2(238.,129.),vec2(210.,136.),woman);
    vec2 d=st-face;
    float side=sign(d.x);
    vec2 q=st;
    // Floating cheeks, lip corners, brows and a brief eyelid closure.
    vec2 eye=mix(vec2(mix(218.,260.,step(0.,side)),116.),vec2(mix(188.,232.,step(0.,side)),mix(128.,121.,step(0.,side))),woman);
    vec2 e=st-eye;
    vec2 lip=mix(vec2(238.,157.),vec2(217.,162.),woman);
    vec2 m=st-lip;m.y+=woman*m.x*.145;
    float smile=expression.x;
    float cheek=bell(vec2(abs(m.x)-18.,m.y),vec2(13.,13.));
    q.y-=smile*(cheek*4.2+bell(vec2(abs(d.x)-29.,d.y-9.),vec2(18.,12.))*1.6);
    q.x+=smile*side*cheek*2.7;
    q.y+=smile*bell(m,vec2(15.,10.))*1.75;
    q.y+=timing.z*bell(m-vec2(0.,5.),vec2(17.,8.))*2.2;
    q.x-=timing.z*side*bell(m,vec2(18.,7.))*.65;
    q.y-=expression.z*bell(e+vec2(0.,10.),vec2(16.,7.))*2.7;
    q.y-=expression.y*(e.y-1.6)*bell(e,vec2(12.,6.))*.96;
    q.x+=expression.w*bell(e,vec2(5.,4.))*2.;
    q.y+=timing.x*bell(e,vec2(6.,4.))*1.35;
    // Head yaw and pitch use the surface depth of the cheeks and nose.
    float head=(1.-smoothstep(185.,mix(327.,263.,woman),st.y))*
      (1.-smoothstep(85.,mix(146.,137.,woman),abs(d.x)));
    float z=13.+55.*sqrt(max(.025,1.-dot(d/vec2(84.,119.),d/vec2(84.,119.))))+
     16.*bell(d-vec2(1.,8.),vec2(12.,17.))+9.*bell(d-vec2(2.,33.),vec2(29.,22.));
    z=mix(z,46.,smoothstep(66.,95.,-d.y));
    vec3 n=vec3(q-face-vec2(0.,65.),z);
    n.xz=rot(-neck.x)*n.xz;
    n.yz=rot(-neck.y)*n.yz;
    n.xy=rot(neck.z)*n.xy;
    n.xy*=1.+.00048*(n.z-z);
    q=mix(q,face+vec2(0.,65.)+n.xy,head);
    // Elbows flex in front of the coat. Gift and both mittens travel together.
    vec2 hands=mix(vec2(241.,409.),vec2(227.,483.),woman);
    float cuff=smoothstep(247.,405.,st.y)*(1.-smoothstep(477.,617.,st.y));
    float load=(1.-smoothstep(88.,165.,abs(st.x-hands.x)))*
      smoothstep(mix(193.,320.,woman),mix(248.,426.,woman),st.y)*
      (1.-smoothstep(mix(452.,516.,woman),mix(563.,617.,woman),st.y));
    float fore=max(cuff*.72,load);
    vec3 wrist=vec3(q-hands,96.);
    wrist.yz=rot(arm.y)*wrist.yz;
    wrist.xy=rot(arm.z)*wrist.xy;
    vec2 lifted=wrist.xy*(1.+arm.y*.14)+hands+vec2(arm.x,-arm.w);
    // Left and right elbow flexion is offset from the shoulder rhythm.
    float elbow=bell(vec2(abs(st.x-220.)-153.,st.y-401.),vec2(62.,110.));
    lifted.x+=woman*side*(arm.w*.30+timing.y*8.);
    lifted.y+=side*woman*timing.y*12.;
    lifted+=elbow*vec2(side*(arm.w*.31+4.*timing.y),8.*timing.y*side);
    float bag=(1.-woman)*smoothstep(215.,285.,st.x)*smoothstep(393.,455.,st.y)*(1.-smoothstep(690.,740.,st.y)); q=mix(q,lifted,fore*(1.-bag)); q.x+=bag*timing.y*8.; q.y-=bag*arm.w*.33;
    // Counter-rotation through shoulders fades out towards the waist.
    float shoulder=smoothstep(144.,260.,st.y)*(1.-smoothstep(430.,630.,st.y));
    q.x+=neck.w*shoulder*7.;
    q.y+=neck.w*(st.x-220.)*.028*shoulder;
    float skirt=smoothstep(488.,978.,st.y);
    float broad=(st.x-220.)/220.;
    float kneeL=bell(st-vec2(158.,834.),vec2(65.,154.))*cloth.x;
    float kneeR=bell(st-vec2(279.,834.),vec2(65.,154.))*cloth.y;
    float folds=sin(broad*11.+st.y*.0045+cloth.z*1.3);
    float knee=kneeL+kneeR;
    float depth=57.*knee+14.*skirt*folds*cloth.w;
    // The hem follows the knees with inertia. Fur and brocade hang from the belt.
    q.x+=skirt*(cloth.z*9.+folds*3.1*cloth.w)+broad*depth*.14;
    q.y+=skirt*(-24.*knee+cloth.z*broad*4.+cloth.w*folds*2.);
    q.x+=(st.x-220.)*timing.z*.006*shoulder;
    q.y-=timing.z*3.2*(1.-skirt);
    float bounce=smoothstep(.15,.95,timing.w);
    lighting=.92+.085*bounce+head*(.14*neck.x*d.x/42.+.026*smile)+fore*arm.y*.19+
       knee*.09+skirt*folds*.053*cloth.w+shoulder*neck.w*broad*.045;
    tint=mix(vec3(.91,.97,1.08),vec3(1.055,1.008,.955),bounce);
    tint+=vec3(.11,.054,.014)*pow(abs(broad),3.)*bounce;
    gl_Position=vec4((q.x+26.)/250.-1.,1.-(q.y+32.)/560.,0.,1.);
   }`);
  shader(gl.FRAGMENT_SHADER,`
   precision highp float;
   varying vec2 uv;
   varying float lighting; varying vec3 tint;
   uniform sampler2D photo;
   uniform float woman;
   uniform vec4 expression;
   void main(){
    vec4 c=texture2D(photo,uv);
    vec2 pt=uv*vec2(880.,1100.)-vec2(442.*woman,0.);
    if(pt.y>969.){
     float brim=mix(1001.-26.*exp(-pow(abs((pt.x-166.)/40.),2.)),1014.-18.*exp(-pow(abs((pt.x-194.)/35.),2.)),woman);
     c*=1.-smoothstep(brim-1.,brim+1.,pt.y);
    }
    float right=step(mix(238.,210.,woman),pt.x);
    vec2 eye=mix(vec2(mix(218.,260.,right),116.),vec2(mix(188.,232.,right),mix(128.,121.,right)),woman);
    vec2 e=pt-eye;
    e.y+=woman*e.x*.14;
    float arc=2.1-.018*e.x*e.x;
    float close=expression.y*(1.-smoothstep(7.,11.,abs(e.x)))*(1.-smoothstep(2.,5.,abs(e.y)));
    vec3 skin=texture2D(photo,uv-vec2(0.,5./1100.)).rgb;
    vec3 lid=mix(skin,vec3(.21,.105,.07),1.-smoothstep(.15,1.3,abs(e.y-arc)));
    c.rgb=mix(c.rgb,lid,close);
    gl_FragColor=vec4(c.rgb*lighting*tint,c.a);
   }`);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,couple);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
  const attr=gl.getAttribLocation(program,'point');
  const loc=Object.fromEntries(['woman','neck','arm','expression','cloth','timing'].map(k=>[k,gl.getUniformLocation(program,k)]));
  const meshes=[442,438].map(width=>{
   const coords=[];
   function add(x0,x1,y0,y1,step){
    for(let y=y0;y<y1;y+=step)for(let x=x0;x<x1;x+=step){
     const u=Math.min(x+step,x1),v=Math.min(y+step,y1);
     coords.push(x,y,u,y,u,v,x,y,u,v,x,v);
    }
   }
   add(0,width,0,100,5);add(0,140,100,180,4);add(140,300,100,180,1.5);
   add(300,width,100,180,4);add(0,width,180,620,5);add(0,width,620,1035,5);
   const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(coords),gl.STATIC_DRAW);
   return {buffer,count:coords.length/2};
  });
  const res=hd?1.5:1;
  layer.width=1000*res;layer.height=1120*res;
  gl.enableVertexAttribArray(attr);
  const pulse=(p,a,b,c)=>ease(a,b,p)*(1-ease(b,c,p));
  return p=>{
   if(gl.isContextLost())return null;
   gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
   meshes.forEach(({buffer,count},i)=>{
    const {beat,energy,feet}=pose(tracks[i],p);
    const swing=sin((beat+i)*PI-1.21)*energy;
    const look=i?-pulse(p,.404,.474,.532):pulse(p,.363,.421,.48);
    const gaze=i?-pulse(p,.395,.457,.511):pulse(p,.354,.405,.456);
    const nod=pulse(p,.516+i*.023,.544+i*.02,.587+i*.017);
    const stepLook=pulse(p,.327+i*.024,.359+i*.02,.405+i*.015);
    const offer=ease(.516+i*.035,.605+i*.013,p);
    const bob=sin(beat*PI*2-.55)*energy;
    const breath=sin((p-.34)*36+i*1.8);
    const blink=i?pulse(p,.414,.418,.425)+pulse(p,.549,.554,.56):pulse(p,.458,.462,.469)+pulse(p,.603,.607,.614);
    const smile=ease(.396+i*.027,.484+i*.013,p)*(.8+.19*breath);
    const settle=pulse(p,.603+i*.018,.62+i*.015,.656+i*.014);
    const pitch=.113*nod+.023*bob+.138*stepLook-.048*offer+.018*breath+.045*settle;
    gl.viewport(i*500*res,0,500*res,1120*res);
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);
    gl.uniform1f(loc.woman,i);
    gl.uniform4f(loc.neck,.343*look-.022*swing+.013*breath,pitch,
      -.088*look+.022*swing+(i?.087:-.055)*offer+.017*breath,swing);
    const drift=sin(PI*(beat+i)-1.78)*energy;
    gl.uniform4f(loc.arm,-drift*(i?16:10)+look*6+(i?-12:6)*offer,
      (i?.18:.205)*offer+.036*bob+.035*drift+.024*breath,
      (i?.087:.046)*drift+(i?.10:-.018)*offer,
      (i?14:12)*offer+3.4*bob+2*breath-3.5*settle);
    gl.uniform4f(loc.expression,smile,blink,.72*nod+.55*offer,gaze);
    gl.uniform4f(loc.cloth,feet[0].knee,feet[1].knee,drift,energy);
    gl.uniform4f(loc.timing,stepLook+.62*nod,drift+.55*offer,.49*breath+.41*smile,ease(.34,.595,p));
    gl.drawArrays(gl.TRIANGLES,0,count);
   });
   return layer;
  };
 }
 let animateUpper,upper;
 function perform(p){
  if(animateUpper===undefined){
   try{animateUpper=createPerformance()}catch{animateUpper=null}
  }
  upper=animateUpper?animateUpper(p):null;
 }
 function enter(which,p){
  const r=tracks[which],{x,y,size,feet,roll,shift,energy,beat}=pose(r,p);
  const sx=couple.naturalWidth/880,sy=couple.naturalHeight/1100;
  const drawPart=(a,b,c,d,dx,dy,dw,dh)=>g.drawImage(couple,a*sx,b*sy,c*sx,d*sy,dx,dy,dw,dh);
  const boot=which?[609,1000,57,96]:[138,979,68,117];
  const [bx,by,bw,bh]=boot;
  const floor=(feet[0].ground+feet[1].ground)/2;
  const light=ease(.385,.61,p);
  shade(x-.018*light,floor+.015,size*.27,size*.077,.25+light*.13);
  shade(x,floor-.006,size*.235,size*.043,.56);
  for(const foot of feet){
   const {x,ground,scale,lift,heel}=foot;
   shade(x,ground-.003*scale,scale*.066,scale*(.014+.009*lift),.76-.45*lift);
   shade(x,ground-scale*(.002+.008*heel),scale*.037,scale*.006,.96*(1-lift)*(1-.32*heel));
  }
  for(const i of (feet[0].z>feet[1].z?[1,0]:[0,1])){
   const f=feet[i],side=i?1:-1;
   const width=bw/1100,height=bh/1100;
   const clearance=(which?.023:.027)*f.lift;
   g.save();g.translate(f.x,f.ground-f.scale*clearance);
   g.scale(f.scale*(i?-1:1),f.scale);
   // The shin inclines towards the tracked knee. Only the toe rotates off the floor.
   const lean=side*(x-f.x)/f.scale;
   g.transform(1,0,lean*.96-.045*f.toe,1,0,0);
   const shaft=height+.016*f.toe-.007*f.heel;
   const sole=(which?5:10)/1100;
   const ankle=-shaft+height*.34;
   drawPart(bx+1,by+16,bw-2,bh*.34-16,-width*.485,-.188,width*.97,.188+ankle+.001);
   const crop=(which?6:14)*(1-f.heel);
   const contact=.0015;
   
   drawPart(bx,by+bh*.34,bw,bh*.66-crop,-width/2,ankle,width,-ankle+contact-sole*.7*f.heel);
   g.restore();
  }
  g.save();g.translate(x,y);g.scale(size/1100,size/1100);
  if(upper){
   const f=upper.height/1120;
   g.translate(0,-510);g.rotate(roll);g.translate(-(which?219:221),-590);
   g.drawImage(upper,which*500*f,0,500*f,1120*f,-26,-32,500,1120);
   g.restore();return;
  }
  const left=which?442:0,wide=which?438:442;
  // A pendulum at the waist lets the coat trail the transfer of weight.
  const trail=energy*sin(beat*PI-.68);
  g.translate(0,-510);g.rotate(-.027*trail);g.translate(-wide/2,-590);
  g.save();
  g.beginPath();g.moveTo(0,433);g.lineTo(wide,433);g.lineTo(wide,1036);
  if(which){
   g.lineTo(271,1024);g.lineTo(262,1011);g.lineTo(218,1005);g.lineTo(200,995);
   g.lineTo(173,997);g.lineTo(156,1012);g.lineTo(111,1018);
  }else{
   g.lineTo(280,1002);g.lineTo(213,998);g.lineTo(198,982);g.lineTo(168,974);
   g.lineTo(137,980);g.lineTo(122,993);
  }
  g.lineTo(0,1020);g.closePath();g.clip();
  drawPart(left,433,wide,602,0,433,wide,602);
  g.restore();
  // Torso, gift and shoulders move as a unit above the long coat.
  g.translate(wide/2,522);g.rotate(.027*trail+roll);g.translate(-wide/2,-522);
  g.translate(shift*3,energy*1.6*sin(beat*PI*2-.5));
  drawPart(left,0,wide,544,0,0,wide,544);
  g.restore();
 }
 // Cached optical layers keep the threshold sharp and soften the distant trees.
 let diffuse;
 function doorstep(p,t){
  if(!diffuse){
   diffuse=document.createElement('canvas');
   diffuse.width=diffuse.height=porch.naturalWidth;
   const brush=diffuse.getContext('2d');
   if('filter' in brush)brush.filter='blur(3px)';
   brush.drawImage(porch,-3,-3,diffuse.width+6,diffuse.height+6);
  }
  g.save();
  const focus=ease(.374,.616,p),drift=sin((p-.33)*14);
  const k=1.006+.022*focus;
  g.translate(.5+drift*.004,.5);g.scale(k,k);g.translate(-.5,-.5);
  g.drawImage(porch,0,0,1,1);
  g.globalAlpha=focus*.68;
  g.drawImage(diffuse,0,0,1,1);
  g.globalCompositeOperation='lighter';
  for(let n=0;n<14;n++){
   dot(warm,.06+n*.067,.053+.028*sin(n*3.1),.05+.016*focus,.12+.065*sin(n+t*2.7));
  }
  g.restore();
  // Shadows cast by the two doors sweep off the floor as the leaves open.
  const inside=ease(.312,.427,p);
  g.save();
  const sweep=g.createLinearGradient(0,.64,0,1);
  sweep.addColorStop(0,'#06162b00');sweep.addColorStop(1,'#130601b0');
  g.fillStyle=sweep;g.globalAlpha=1-inside;g.fillRect(0,.64,1,.36);
  g.restore();
  for(let i=0;i<115;i++){
   const [a,b,c]=snow[i];
   dot(flake,.5+a+.012*sin(t*1.1+i),(b+t*(.054+.068*c))%.82,.001+.004*c,.64);
  }
  g.globalAlpha=1;
  perform(p);enter(1,p);enter(0,p);
  g.save();
  g.globalCompositeOperation='screen';
  for(let j=0;j<20;j++){
   const [a,b,c]=snow[j+132],y=(b+t*.115)%1;
   const x=.5+a+.04*sin(t*.76+j);
   if(x<.24||x>.76||y>.6)dot(flake,x,y,.003+.011*c,.13*sin(PI*y));
  }
  dot(warm,.003,.295,.33,.13*inside);dot(warm,.997,.14,.245,.11*inside);
  g.restore();
 }
 function showArrival(p,t){
  const vertical=stacked.matches;
  const slot=vertical?Math.min(w,h*.605):Math.min(w*.585,h);
  const size=slot*(.962+.038*ease(.24,.69,p));
  const x=vertical?(w-size)/2:w*.71-size/2;
  const y=vertical?(h*.616-size)*.5:(h-size)*.5;
  const fadeIn=ease(.072,.124,p),fadeOut=1-ease(.825,.95,p);
  const blend=ease(.207,.301,p),full=ease(.652,.738,p);
  const textOpacity=fadeIn*(1-ease(.817,.9,p));
  copy.hidden=textOpacity<.01;
  copy.style.setProperty('--slot',String(.328+slot/(2*h)));
  copy.style.opacity=textOpacity;
  const opacity=[1-ease(.27,.318,p),ease(.308,.356,p)*(1-ease(.55,.593,p)),ease(.583,.631,p)];
  messages.forEach((element,i)=>{
   element.hidden=false;
   element.style.opacity=opacity[i];
   element.setAttribute('aria-hidden',opacity[i]<.5?'true':'false');
   element.style.transform='translateY('+((1-opacity[i])*(p<[0,.32,.6][i]?10:-10))+'px)';
  });
  if(!fadeIn||!fadeOut)return;
  g.save();
  // Keep the text legible throughout the forest-to-door dissolve.
  const wash=vertical?g.createLinearGradient(0,h*.36,0,h*.65):g.createLinearGradient(0,0,w*.72,0);
  wash.addColorStop(0,vertical?'#04142a00':'#031125');
  wash.addColorStop(.6,vertical?'#04142aa0':'#031125eb');
  wash.addColorStop(1,vertical?'#04142a':'#03112500');
  g.fillStyle=wash;g.globalAlpha=fadeIn*fadeOut;g.fillRect(0,0,w,h);
  if(!blend){g.restore();return}
  g.globalAlpha=blend*fadeOut;
  g.fillStyle='#04142a';g.fillRect(0,0,w,h);
  dot(mist,x+size*.22,y+size*.5,Math.max(w,h)*.68,.22*blend*fadeOut);
  g.globalAlpha=blend*fadeOut;
  g.translate(x,y);g.scale(size,size);
  g.beginPath();g.rect(0,0,1,1);g.clip();
  const open=ease(.305,.411,p);
  if(full<1 && open>0){
   g.save();
   const dolly=1+.045*ease(.394,.644,p);
   g.translate(.5,.52);g.scale(dolly,dolly);g.translate(-.5,-.52);
   doorstep(p,t);
   g.restore();
  }
  g.globalAlpha=blend*fadeOut;
  if(open===0)g.drawImage(doors,0,0,1,1);else if(open<1)panels(open);
  if(full>0){
   g.globalAlpha=full*fadeOut;
   const zoom=1+.026*ease(.67,.92,p);
   g.drawImage(group,(1-zoom)/2,(1-zoom)/2,zoom,zoom);
  }
  g.globalAlpha=blend*fadeOut;
  const edge=g.createLinearGradient(0,0,1,0);
  edge.addColorStop(0,'#04142ab5');edge.addColorStop(.065,'#04142a00');edge.addColorStop(.94,'#04142a00');edge.addColorStop(1,'#04142ab5');
  g.fillStyle=edge;g.fillRect(0,0,1,1);
  const floor=g.createLinearGradient(0,.945,0,1);
  floor.addColorStop(0,'#04142a00');floor.addColorStop(1,'#04142a');
  g.fillStyle=floor;g.fillRect(0,.945,1,.055);
  g.restore();
 }
 function measure(){
  w=canvas.clientWidth;h=canvas.clientHeight;top=$('header').offsetHeight;
  end=cast.offsetTop-top;leadIn=Math.max(0,hero.offsetHeight-h);
  if(!w||!h)return;
  const ratio=Math.min(devicePixelRatio,3,3840/w,2160/h);
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  g.setTransform(ratio,0,0,ratio,0,0);g.imageSmoothingQuality="high";
  const a=w<=510?1040/940:1672/941;
  const sw=Math.max(w,slide.offsetHeight*a),sh=sw/a;
  bowX=sw*(w<=510?.32:.575)-(sw-w)*parseFloat(getComputedStyle(slide).objectPosition)/100;
  bowY=sh*.48;
  wake();
 }
 function mode(){
  run=null;
  document.body.classList.toggle('cinematic',ready&&!reduce.matches);
  hero.classList.remove('flying');skip.hidden=true;copy.hidden=true;
  slide.style.transform='';hero.style.opacity='';
  measure();
 }
 function wake(){if(!frameId&&!document.hidden&&!reduce.matches&&scrollY<end+2)frameId=requestAnimationFrame(draw)}
 function stop(){run=null}
 for(const event of ['pointerdown','wheel','touchstart','keydown','hashchange','pagehide'])window.addEventListener(event,stop,{passive:true});
 play.addEventListener('click',e=>{
  if(!ready||reduce.matches)return;
  e.preventDefault();run={time:performance.now(),from:scrollY};wake();
 });
 function draw(t){
  frameId=0;
  if(reduce.matches||!w||!h)return;
  if(run){
   const f=clamp((t-run.time)/13100);
   window.scrollTo({top:run.from+(end-run.from)*(.83*f+.17*ease(0,1,f)),behavior:'instant'});
   if(f===1){run=null;cast.tabIndex=-1;cast.focus({preventScroll:true})}
  }
  const y=Math.max(0,scrollY),progress=clamp((y-leadIn)/(end-leadIn)),p=clamp(progress*2.35);
  if(progress>=.997){
   g.clearRect(0,0,w,h);skip.hidden=true;copy.hidden=true;hero.classList.remove('flying');slide.style.transform='';hero.style.opacity='';return;
  }
  if(t-last<(run?12:15)){wake();return}
  last=t;
  const time=t/1000,travel=ready?ease(.07,.89,p):0;
  const cover=ready?ease(.05,.20,p)*(1-ease(.57,.84,p)):0;
  const visible=ready&&p>.195;
  hero.classList.toggle('flying',visible);
  skip.hidden=!(ready&&progress>.094&&progress<.82);
  hero.style.opacity=ready?String(1-ease(.05,.19,p)):'';
  const zoom=ease(0,.27,p);
  slide.style.transformOrigin=bowX+'px '+bowY+'px';
  slide.style.transform='translateY('+y*.48+'px) scale('+(1+.52*zoom)+')';
  g.clearRect(0,0,w,h);
  const portrait=w<h;
  const span=Math.max(w,h*1.7778)*(1+(portrait?.35:1.04)*travel);
  const height=span/1.7778;
  const cx=w*.5+sin(travel*PI*2)*w*.028,cy=h*.51-height*.548;
  if(cover>0){
   g.globalAlpha=cover;
   g.drawImage(cabin,cx-span/2,cy,span,height);
   g.globalCompositeOperation='lighter';
   for(const [offset,v] of [[-.108,.544],[.108,.544],[.003,.34],[-.043,.54],[.046,.54]]){
    dot(warm,cx+offset*span,cy+v*height,span*.061,cover*(.22+.055*sin(time*3+offset*41)));
   }
   for(let j=0;j<5;j++)dot(mist,w*(.5+.47*sin(j*4+time*.13)),h*(.78+j*.05),w*.61,.22*cover,h*.13);
   g.globalCompositeOperation='source-over';
   // Project staggered trees at different distances; the nearest branches pass first.
   if(tree.naturalWidth){
    for(let i=5;i>=0;i--){
     const side=i%2?1:-1,z=1.07+i*.29-travel*1.95;
     if(z<.38)continue;
     const size=h*(2.5+.12*sin(i*3))/z;
     const offset=(w*.58+h*.34+i*w*.046)/z;
     if(offset-size*.35>w*.54)continue;
     g.save();g.translate(cx+side*offset,h*.49+h*1.18/z);g.scale(-side,1);
     g.globalAlpha=cover*(.97-i*.045);
     g.drawImage(tree,-size/3,-size,size*2/3,size);g.restore();
    }
   }
  }
  // Light leaves the bow, follows a winding trace, and settles on the door.
  function path(u){
   const k=ease(0,1,u);
   return [bowX*(1-k)+cx*k+w*.25*sin(PI*3*u)*sin(PI*u),
     (bowY-y*.52)*(1-k)+(cy+height*.55)*k+h*.34*sin(PI*u)+h*.078*sin(PI*4*u)];
  }
  if(ready&&p<.85){
   const u=ease(.01,.66,p),strength=1-ease(.65,.85,p);
   const [x,y0]=path(u);
   g.globalCompositeOperation='lighter';
   for(const [f,a,b] of stars){
    const [sx,sy]=path(Math.max(0,u-f*.27));
    const spread=(4+f*46)*ease(0,.13,p);
    dot(warm,sx+spread*(a-.5),sy+spread*(b-.5),2+7*b,strength*(1-f)*ease(0,.08,p)*(.6+.4*sin(time*4+a*60)));
   }
   const power=.56+.36*sin(time*2.7)**2;
   dot(warm,x,y0,Math.min(w,h)*(.075+.21*sin(PI*u)**2),power*strength);
   dot(warm,x,y0,68,power*strength,3);dot(warm,x,y0,3,power*strength,36);
   g.globalCompositeOperation='source-over';
  }
  const amount=Math.min(snow.length,Math.floor(w*(.26+cover*.5)));
  for(let i=0;i<amount;i++){
   const [a,b,c,d]=snow[i],z=.055+(c+5-travel*3.1)%1;
   const x=w*(.5+(a+.024*sin(time*.8+b*9)-.04*sin(travel*PI*2))/z);
   const sy=h*(.5+((b+time*(.025+d*.038))%1-.5)/z);
   if(x<-30||x>w+30||sy<-30||sy>h+30)continue;
   const r=(.65+1.6*d)/z;
   dot(flake,x,sy,r,(.38+.5*d)*ease(.055,.25,z)*(1-ease(.69,.995,p)));
  }
  g.globalAlpha=1;
  if(ready)showArrival(progress,time);
  wake();
 }
 addEventListener('scroll',()=>{if(scrollY>=end&&!frameId){skip.hidden=true;copy.hidden=true;hero.classList.remove('flying');g.clearRect(0,0,w,h)}else wake()},{passive:true});
 addEventListener('resize',measure);
 document.addEventListener('visibilitychange',()=>{stop();wake()});
 reduce.addEventListener('change',mode);
 new ResizeObserver(measure).observe(hero);
 mode();
 function load(){
  if(reduce.matches||cabin.src)return;
  cabin.src=hd?'assets/lodge-hd.avif':'assets/lodge.webp';tree.src=hd?'assets/fir-hd.webp':'assets/fir.webp';
  for(const img of sceneImages)img.src=img.dataset.url;
  Promise.all([cabin,...sceneImages].map(async (img,i)=>{try{await img.decode()}catch{img.src=i?regular[i-1]:'assets/lodge.webp';await img.decode()}})).then(()=>{ready=true;mode();if(location.hash && scrollY>0 && document.getElementById(location.hash.slice(1)))document.getElementById(location.hash.slice(1)).scrollIntoView({behavior:"instant"})}).catch(()=>{});
 }
 reduce.addEventListener('change',load);
 if(document.readyState==='complete')load();else addEventListener('load',load,{once:true});
})();









