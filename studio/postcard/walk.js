'use strict';
(()=> {
 const qs=new URLSearchParams(location.search),$=s=>document.querySelector(s);
 const shots=[
 ['水院','水上细柱托起相互交织的教学楼和宿舍。水面从建筑下穿过，在远岸的院子里重新出现。',[6.5,1.39,7.8],[-4.6,3.19,-2.2],[3.9,1.7,7.69],[-5.1,3.15,-2.4],58],
 ['外廊','一间教室加一条外廊，就是一栋楼的宽度。沿外廊走，水面一直在身旁。',[-8.74,3.19,-2.26],[3.8,3.14,-1.33],[-5.76,3.17,-2.25],[6.7,3.13,-1.28],65],
 ['教室','玻璃与钢筋混凝土支柱划分室内外。楼体较浅，打开两边的窗，风就能穿堂而过。',[3.11,3.24,-7.42],[5.09,2.74,-2.72],[3.82,3.1,-6.19],[4.41,2.59,-3.08],64],
 ['宿舍','M+ 刊载了 1952 年《国际建筑》里的寄宿舍图稿。宿舍与教学楼同样低矮，房间在外廊一侧铺开。',[21.35,3.25,16.83],[17.01,2.91,16.81],[20.28,3.21,17.13],[16.63,2.91,16.51],75],
 ['廊桥','斜屋顶铺瓦，廊道接着庭园。水、建筑和植物之间的空隙，也是人在校园里活动的地方。',[12.11,3.17,11.86],[2.05,3.01,9.23],[4.45,3.09,11.9],[-4.26,2.94,6.79],59],
 ['鸟瞰','1946 年，中国基督教大学联合董事会委约联合建筑事务所设计，葛罗培斯邀请贝聿铭参与。1949 年，项目搁置。',[31.5,19.1,29.3],[1.3,2.,2.6],[24.4,21.6,32.9],[1.3,2.1,1.8],51]
 ];
 const touch=matchMedia('(pointer:coarse)').matches,limit=(x,a,b)=>Math.min(b,Math.max(a,x)),idx=n=>limit(Math.floor(Number(n)||0),0,5),turn=12;
 let shot=idx(qs.get('shot')),phase=0,timeline=0,mode=false,paused=!!qs.get('pause')||matchMedia('(prefers-reduced-motion:reduce)').matches,free=false;
 let manual=qs.has('t'),w,h,gl,college,still,perfScale=1;
 let camera=[],aim=[],fov=56,yaw=0,pitch=0,poor=0,planned=0;
 let keys={},joy=[0,0],last=performance.now(),pointer,saved;
 const note=$('#hint'),play=$('#play'),strip=$('#list'),aside=$('aside');
 window.courtReady=false;
 if(qs.get('clean')==='1')document.body.classList.add('quiet','clean');
 try{
   gl=new THREE.WebGLRenderer({alpha:false,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:manual});
   gl.domElement.tabIndex=0;gl.domElement.setAttribute('aria-label','水上校园三维漫游');
   document.body.prepend(gl.domElement);college=waterCollege(gl);
 }catch(err){
   console.error(err);if(gl)gl.domElement.remove();
   still=new Image();still.id='still';still.alt='校园取景';document.body.prepend(still);gl=null;
   $('#stick').hidden=true;
 }
 const surface=gl?gl.domElement:still;
 for(let i=0;i<shots.length;i++){
   let button=document.createElement('button');button.innerText=shots[i][0];button.title=i+1+' · '+shots[i][0];
   button.onclick=()=>choose(i);strip.appendChild(button)
 }
 function resize(){
   const ratio=manual?devicePixelRatio:Math.min(devicePixelRatio,1.65,Math.sqrt(2400000/Math.max(1,innerWidth*innerHeight)))*perfScale;
   w=Math.max(1,Math.round(innerWidth*ratio));h=Math.max(1,Math.round(innerHeight*ratio));
   if(gl){gl.setSize(w,h,false);college.resize(w,h)}
 }
 function show(){
   document.body.classList.toggle('archive',mode);
   $('#num').textContent='0'+(shot+1)+' / 06';
   $('#name').textContent=free?'自由行走':shots[shot][0];$('#finding').textContent=shots[shot][1];aside.hidden=!mode;
   $('#doc').setAttribute('aria-pressed',mode);$('#art').setAttribute('aria-pressed',!mode);
   for(let [i,b] of [...strip.children].entries())b.setAttribute('aria-pressed',i===shot&&!free);
   play.textContent=!paused&&!free?'Ⅱ 暂停':'▷ 漫游';
   note.textContent=still?'静帧导览 · 选取机位切换':touch?'拖动画面转身 · 左下推杆行走':'拖动环顾　WASD 或方向键行走　1 – 6 换景　H 隐藏';
   if(still)still.src=(mode?'paper':'dusk')+shot+'.jpg'
 }
 const lerp=(v,m,k)=>v.map((x,i)=>x+(m[i]-x)*k);
 function pose(){
   const s=shots[shot],k=limit(phase/turn,0,1);
   camera=lerp(s[2],s[4],k);aim=lerp(s[3],s[5],k);
   fov=s[6];
   if(w/h<.84&&shot===3){
     camera=lerp([21.41,3.21,17.19],[20.88,3.18,17.31],k);
     aim=lerp([18.51,3.22,15.41],[18.47,3.26,15.28],k)
   }
   if(w/h<.84&&shot===2)aim=lerp([4.61,2.73,-3.12],[4.25,2.61,-3.11],k)
 }
 function draw(){
   if(!free)pose();
   if(college)college.draw(camera,aim,Math.min(84,fov+Math.max(0,1.2-w/h)*29),timeline,mode)
 }
 function choose(n,stop=true){
   shot=idx(n);free=false;paused=stop;phase=0;show();draw()
 }
 function changeMode(b){mode=b;show();draw()}
 function toggle(){if(free){choose(shot,false)}else{paused=!paused;show()}}
 function hide(){document.body.classList.toggle('quiet')}
 function take(move=false){
   if(!free){
     free=true;paused=true;
     let dx=aim[0]-camera[0],dz=aim[2]-camera[2];
     yaw=Math.atan2(dx,-dz);pitch=Math.atan2(aim[1]-camera[1],Math.hypot(dx,dz));
     show()
   }
   if(move&&(camera[1]>6||camera[1]<2.9)){
     camera=[10.73,3.18,11.87];yaw=-1.461;pitch=-.03;fov=62
   }
 }
 function available(x,z){
   if(!college.walks.some(([l,r,b,f])=>x>=l&&x<=r&&z>=b&&z<=f))return false;
   if(x>16.36&&x<22&&z>-1&&z<19&&Math.abs(Math.round((z+1)/4)*4-z-1)<.18)return false;
   if(x<-9.77&&x>-10.23&&z>-8.96&&z<-3.41)return false;
   if(x>13.7&&x<14.27&&z>-1&&z<19&&(z<11.08||z>12.94))return false;
   if(x>16.2&&x<16.55&&z>-1&&z<19&&Math.abs(Math.round((z-1)/4)*4-z+1)>.89)return false;
   if(x>13.85&&x<17.68&&z>-.99&&z<-.79)return false;
   if(z< -1&&z>-1.34&&x<-6.04&&x>-10)return false;
   if(z< -1&&z>-1.34&&x>-3.97&&x<15.74)return false;
   if(z>10.84&&z<11.21&&x>-.92&&x<13.93&&(x<3.08||x>6.84))return false;
   if(z>12.82&&z<13.19&&x>-5.95&&x<13.93&&(x<2.91||x>5.14))return false;
   if(z>8.21&&z<8.68&&x>2.94&&x<7.1)return false;
   if(z>-.95&&z<10.83&&(x>-6.16&&x<-5.78||x>-4.2&&x<-3.79))return false;
   if(!mode){
     if(z>16.99&&z<18.92&&x>19.12&&x<21.54&&z>17.38)return false;
     if(z>15.12&&z<16.21&&x>17.92&&x<19.53)return false;
   }
   return true
 }
 function walking(dt){
   const on=(a,b)=>Number(keys[a]||keys[b]||0);
   let x=on('KeyD','ArrowRight')-on('KeyA','ArrowLeft')+joy[0],
       z=on('KeyW','ArrowUp')-on('KeyS','ArrowDown')-joy[1];
   if(x||z){
     take(true);
     const d=dt*(keys.ShiftLeft?4.7:2.38)/Math.max(1,Math.hypot(x,z));
     let dx=(x*Math.cos(yaw)+z*Math.sin(yaw))*d,dz=(x*Math.sin(yaw)-z*Math.cos(yaw))*d;

     if(available(camera[0]+dx,camera[2]))camera[0]+=dx;
     if(available(camera[0],camera[2]+dz))camera[2]+=dz;
   }
   if(free)aim=[camera[0]+Math.sin(yaw)*Math.cos(pitch),camera[1]+Math.sin(pitch),camera[2]-Math.cos(yaw)*Math.cos(pitch)]
 }
 function tick(now){
   let dt=limit((now-last)/1000,0,.12);
   if(!manual&&!document.hidden&&dt>.014){
     last=now;
     if((free||!paused)&&gl&&dt>.071&&++poor>7&&w>760&&planned<3){
       perfScale*=.72;poor=0;planned++;resize()
     }else if(dt<.041){poor=0}
     if(!paused&&!free){
       phase+=dt;
       if(phase>turn){phase-=turn;shot=(shot+1)%shots.length;show()}
     }
     if(!paused||free)timeline+=dt;
     if(college)walking(dt);
     if(!paused||free)draw()
   }
   if(!manual)requestAnimationFrame(tick)
 }
 $('#art').onclick=()=>changeMode(false);$('#doc').onclick=()=>changeMode(true);play.onclick=toggle;
 $('#hide').onclick=hide;$('#help button').onclick=hide;
 window.addEventListener('keydown',e=>{
   let c=e.code;
   if(c==='Escape'){
    if(parent!==window)parent.postMessage('close-court','*');
    else if(document.body.classList.contains('quiet'))hide();else if(free)choose(shot);
    return
   }
   if(e.altKey||e.ctrlKey||e.metaKey)return;
   if(c==='Space'&&e.target.tagName==='BUTTON')return;
   if(['KeyH','Space'].includes(c)||/^Digit[1-6]$/.test(c)){
     e.preventDefault();if(e.repeat)return;
     if(c==='KeyH')hide();else if(c==='Space')toggle();else choose(+c.slice(-1)-1);
   }else if(/^(Arrow|Key[WASD]|Shift)/.test(c)){e.preventDefault();keys[c]=1}
 });
 window.addEventListener('keyup',e=>keys[e.code]=0);
 window.addEventListener('blur',()=>{keys={};joy=[0,0];pointer=null});
 if(college){
  surface.onpointerdown=e=>{surface.setPointerCapture(e.pointerId);take();pointer=[e.clientX,e.clientY,yaw,pitch,e.pointerId]};
  surface.onpointermove=e=>{
   if(!pointer||e.pointerId!==pointer[4])return;
   yaw=pointer[2]-(e.clientX-pointer[0])*.0051;
   pitch=limit(pointer[3]+(e.clientY-pointer[1])*.0049,-1.44,1.44);
  };
  surface.onpointerup=surface.onpointercancel=()=>pointer=null;
  surface.onwheel=e=>{e.preventDefault();take();fov=limit(fov+.03*e.deltaY,32,83)};
  const stick=$('#stick');
  stick.onpointerdown=e=>{take(true);stick.setPointerCapture(e.pointerId);saved=e.pointerId;stick.onpointermove(e)};
  stick.onpointermove=e=>{
    if(e.pointerId!==saved)return;
    const rect=stick.getBoundingClientRect(),x=e.clientX-rect.left-rect.width/2,z=e.clientY-rect.top-rect.height/2,s=Math.max(29,Math.hypot(x,z));
    joy=[x/s,z/s];stick.firstElementChild.style.transform='translate('+joy[0]*29+'px,'+joy[1]*29+'px)';
  };
  stick.onpointerup=stick.onpointercancel=()=>{saved=null;joy=[0,0];stick.firstElementChild.style.transform='none'}
 }
 window.addEventListener('resize',()=>{resize();draw()});
 window.courtFrame=(i,t,documentary=false)=>{
    manual=true;free=false;shot=idx(i);phase=timeline=Number(t)||0;
    mode=!!documentary;show();draw();return Boolean(college)
 };
 window.courtState=()=>({shot,mode,free,camera,aim,timeline,fov,paused,gl:!!gl,triangles:gl?.info.render.triangles});
 resize();show();if(manual)window.courtFrame(shot,qs.get('t'),qs.get('doc')==='1');else{draw();requestAnimationFrame(tick)}
 window.courtReady=true;
})();
