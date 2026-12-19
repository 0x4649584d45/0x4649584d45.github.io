/* 第51张明信片 · 原创空间推演。坐标单位：米。西北向日落。 */
'use strict';
function waterCollege(gl) {
const T=THREE, V=(x,y,z)=>new T.Vector3(x,y,z), {PI,sin,cos,max,min,abs,pow,sqrt,floor,ceil}=Math, TW=2*PI;
let seed=5197;const r=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296,range=(lo,hi)=>lo+(hi-lo)*r(),pick=v=>v[floor(r()*v.length)];
const world=new T.Scene(),cam=new T.PerspectiveCamera(54,1,.035,330),reflector=cam.clone();
const sun=V(-.853,.179,-.525).normalize(), light=V(-.83,.39,-.56).normalize();
const value=n=>({value:n}),uTime=value(0),uDoc=value(0),uView=value(V()),uSun=value(sun),uRefl=value(0);
let bytes=new Uint8Array(256*256*4);for(let i=0;i<bytes.length;i++)bytes[i]=floor(r()*256);
const noise=new T.DataTexture(bytes,256,256);noise.minFilter=noise.magFilter=T.LinearFilter;noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.needsUpdate=true;
const uni={uTime,uDoc,uView,uSun,uRefl,uNoise:value(noise)};
function shader(v,f,extras={},props={}){return new T.ShaderMaterial({vertexShader:v,fragmentShader:f,uniforms:{...uni,...extras},side:T.DoubleSide,...props})}
const common=`
uniform float uTime,uDoc,uRefl;
uniform vec3 uView,uSun;
uniform sampler2D uNoise;
float ns(vec2 p){return texture2D(uNoise,p/256.).r;}
float fractal(vec2 p){return ns(p)*.54+ns(p*2.07)*.27+ns(p*4.03)*.13+ns(p*8.29)*.06;}
vec3 mist(vec3 c, vec3 p, float d){
  vec3 dir=normalize(p-uView); float a=max(0.,dot(dir,uSun));
  vec3 dusk=mix(vec3(.5,.625,.61),vec3(1.,.714,.45),pow(a,2.4));
  float alpha=(1.-exp(-max(0.,d-4.)*.014*exp(-max(p.y-2.,0.)*.06)));
  c=mix(c,dusk,alpha*.88);
  c+=vec3(.28,.133,.035)*pow(a,12.)*smoothstep(4.,47.,d);
  return c;
}
`;
const sky= new T.Mesh(new T.SphereGeometry(225,42,27),shader(`varying vec3 dir;
void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
common+`
varying vec3 dir;
void main(){
 vec3 d=normalize(dir); float h=max(d.y,0.),dst=distance(d,uSun),g=pow(max(0.,dot(d,uSun)),2.);
 vec3 horizon=mix(vec3(.85,.81,.69),vec3(.995,.55,.284),g);
 vec3 c=mix(horizon,vec3(.274,.507,.552),smoothstep(.03,.34,h));
 c=mix(c,vec3(.05,.16,.26),smoothstep(.3,.86,h));
 vec2 uv=d.xz/max(.065,h+.1); uv=mat2(.6,.8,-.8,.6)*uv;
 float billow=fractal(uv*vec2(4.2,13.)+vec2(uTime*.007,0.));
 float veil=smoothstep(.45,.74,billow)*smoothstep(.05,.3,h);
 c=mix(c,mix(vec3(.97,.74,.585),vec3(.35,.415,.48),smoothstep(.58,.82,billow)),veil*.55);
 c+=vec3(1.,.48,.21)*exp(-dst*5.)*.45+vec3(1.,.78,.39)*exp(-dst*21.)*.7;
 c+=vec3(1.,1.,.95)*(1.-smoothstep(.036,.038,dst));
 if(uDoc>.5)c=vec3(.959,.935,.855)-vec3(.07,.04,.03)*h;
 gl_FragColor=vec4(c,1.);
}`,{}, {depthWrite:false,side:T.BackSide}));
sky.renderOrder=-2;sky.frustumCulled=false;world.add(sky);
const shadowCam=new T.OrthographicCamera(-36,36,31,-31,.5,150);
shadowCam.position.copy(light).multiplyScalar(68);shadowCam.lookAt(0,0,0);shadowCam.updateMatrixWorld();
const shadowRT=new T.WebGLRenderTarget(2048,2048), shadowTransform=new T.Matrix4().multiplyMatrices(shadowCam.projectionMatrix,shadowCam.matrixWorldInverse);
shadowRT.depthTexture=new T.DepthTexture(2048,2048,T.UnsignedIntType);
const slabShader=shader(`
attribute vec3 tone;attribute float tag;
varying vec3 vP,vC,vN; varying float vT;
void main(){
 vP=position;vC=tone;vN=normal;vT=tag;
 gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
}`,common+`
varying vec3 vP,vC,vN;varying float vT;
uniform mat4 shadowPV;
uniform sampler2D shadowZ;
uniform vec3 sunlight;
float sh(vec3 p) {
 vec3 s=(shadowPV*vec4(p,1.)).xyz*.5+.5;
 if(any(greaterThan(abs(s.xy-.5),vec2(.499))))return 1.;
 s.z-=.00024;
 float b=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)b+=step(s.z,texture2D(shadowZ,s.xy+vec2(float(i),float(j))*.00053).x);
 return b*.11111;
}
void main(){
 vec3 p=vP,n=normalize(vN); float d=distance(uView,p);
 if(uRefl>.5&&p.y<-.01)discard;
 if(uDoc>.5){
   float v=dot(vec3(.26,.57,.17),vC);
   vec3 c=mix(vec3(.08,.245,.26),vec3(.96,.931,.849),min(.98,v*.86+.18+.18*dot(n,sunlight)));
   if(vT>3.5)c=mix(c,vec3(.945,.93,.841),.8);
   c=mix(c,vec3(.968,.941,.855),smoothstep(10.,75.,d)*.74);
   gl_FragColor=vec4(c,1.);return;
 }
 float lamp=step(.5,vT)*(1.-step(1.5,vT));
 float foliage=step(3.5,vT);
 vec2 uv=abs(n.y)>.66?p.xz:vec2(p.x+p.z,p.y);
 float grain=(ns(uv*135.)-.5)*.105+(.5-ns(uv*2.))* .05;
 if(vT>1.5&&vT<2.5) grain+=.19*(ns(uv*vec2(2.7,67.))-.5);
 if(vT>2.5&&vT<3.5) {
   float seam=fract(p.y*13.2);grain+=.18*smoothstep(.64,.98,seam)-.19*(1.-smoothstep(.0,.18,seam));
 }
 vec3 eye=normalize(uView-p);
 float lit=max(0.,dot(n,sunlight));
 float shade=sh(p+n*.045);
 vec3 c=vC*(1.+grain);
 vec3 hemi=mix(vec3(.38,.38,.35),vec3(.64,.77,.86),.5+.5*n.y);
 hemi+=vec3(.11,.07,.03)*max(0.,dot(-n,sunlight));
 vec3 direct=vec3(.85,.53,.19)*lit*shade;
 float point=pow(max(0.,dot(reflect(-eye,n),sunlight)),23.)*shade;
 vec3 color=c*(hemi+direct)+vec3(.49,.26,.06)*point*.22;
 color+=c*foliage*vec3(.48,.36,.08)*pow(max(0.,dot(-eye,uSun)),4.)*shade;
 float band=exp(-abs(p.y-1.3)*1.1);
 color+=vec3(.045,.135,.116)*band*(.4+ns(p.xz*1.7+uTime*.12))*(1.-n.y*n.y);
 float distLamp=length(vec2(mod(p.x+2.,4.)-2.,p.z+4.6));
 float distance2=length(vec2(mod(p.z+3.,4.)-2.,p.x-18.));
 float glow=max(0.,1.-min(distLamp,distance2)*.26)*smoothstep(1.4,1.86,p.y)*(1.-smoothstep(4.95,5.35,p.y));
 color+=vec3(.364,.161,.031)*glow*(c*1.79+.18);
 color*=1.-.21*exp(-abs(p.y-1.739)*8.)*(1.-abs(n.y));
 color*=1.-.19*exp(-abs(p.y-5.)*4.)*(1.-abs(n.y));
 color=mix(color,c,lamp);
 color=mist(color,p,d);
 gl_FragColor=vec4(color,1.);
}`,{shadowPV:value(shadowTransform),shadowZ:value(shadowRT.depthTexture),sunlight:value(light)});
const buffer=()=>({p:[],c:[],n:[],t:[],i:[]}),base=buffer(),extra=buffer(),wild=buffer();let b=base,OX=0,OZ=0,C=1,S=0;
function origin(x=0,z=0,rot=0){OX=x;OZ=z;C=cos(rot);S=sin(rot)}
function pos(x,y,z){return [OX+x*C+z*S,y,OZ-x*S+z*C]}
function palette(col,k=1){return [((col>>16)&255)*k/255,((col>>8)&255)*k/255,(col&255)*k/255]}
function face(a,m,e,f,col,tag=0,k=1){
 const at=b.t.length,dx=m[0]-a[0],dy=m[1]-a[1],dz=m[2]-a[2],ex=e[0]-a[0],ey=e[1]-a[1],ez=e[2]-a[2];
 let nx=dy*ez-dz*ey,ny=dz*ex-dx*ez,nz=dx*ey-dy*ex,w=1/(sqrt(nx*nx+ny*ny+nz*nz)||1);
 const color=palette(col,k);
 for(const p of f?[a,m,e,f]:[a,m,e]){b.p.push(...pos(...p));b.c.push(...color);b.n.push((C*nx+S*nz)*w,ny*w,(-S*nx+C*nz)*w);b.t.push(tag)}
 b.i.push(at,at+1,at+2);if(f)b.i.push(at+2,at+3,at)
}
function box(x,y,z,w,h,d,col,tag=0,k=1){
 const x0=x-w*.5,x1=x+w*.5,y0=y-h*.5,y1=y+h*.5,z0=z-d*.5,z1=z+d*.5;
 const a=[x0,y0,z0],m=[x1,y0,z0],e=[x1,y0,z1],f=[x0,y0,z1],g=[x0,y1,z0],i=[x1,y1,z0],j=[x1,y1,z1],l=[x0,y1,z1];
 face(f,e,j,l,col,tag,k);face(m,a,g,i,col,tag,k);face(e,m,i,j,col,tag,k);face(a,f,l,g,col,tag,k);face(l,j,i,g,col,tag,k);face(a,m,e,f,col,tag,k*.84)
}
function beam(start,end,r1,r2,col,tag=0,count=6){
 let s=V(...start),e=V(...end),axis=e.clone().sub(s).normalize(),q=V(0,1,0);
 if(abs(axis.y)>.9)q.set(1,0,0);
 let a=q.cross(axis).normalize(),c=axis.clone().cross(a);
 let old,old2;
 for(let i=0;i<=count;i++){
  const rad=i*TW/count,delta=a.clone().multiplyScalar(cos(rad)).addScaledVector(c,sin(rad));
  let u=s.clone().addScaledVector(delta,r1).toArray(),v=e.clone().addScaledVector(delta,r2).toArray();
  if(i)face(old,u,v,old2,col,tag); old=u;old2=v
 }
}
function blob(x,y,z,sx,sy,sz,col,tag=4,n=7,l=4){
 const rows=[];
 for(let j=0;j<=l;j++){
  let row=[],h=j*PI/l;
  for(let i=0;i<n;i++){
   let theta=(i+j*.36)*TW/n,k=range(.85,1.14);
   row.push([x+cos(theta)*sx*sin(h)*k,y+cos(h)*sy*(j===0||j===l?1:k),z+sin(theta)*sz*sin(h)*k]);
  }
  rows.push(row)
 }
 for(let j=0;j<l;j++)for(let i=0;i<n;i++){
  let m=(i+1)%n,f=rows[j],g=rows[j+1];
  if(j!==0)face(f[i],f[m],g[i],null,col,tag,range(.87,1.08));
  if(j!==l-1)face(g[i],f[m],g[m],null,col,tag,range(.88,1.15));
 }
}
const wood=0x794734,cedar=0x603f38,black=0x263335,pale=0xece2cf,blue=0x3f6262,roof=0x4a5c61,tea=0x865039,brass=0xa48852,ink=0x253634;
const lights=[];
function lamp(x,y,z,scale=1){
 const l=.48*scale,w=.25*scale;
 box(x,y+.39,z,.018,.79,.018,black);
 box(x,y,z,w,l,w,0xffda8b,1,1.18);box(x,y-l*.5,z,w*1.13,.034,w*1.13,cedar);
 box(x,y+l*.5,z,w*1.13,.043,w*1.13,black);
 for(let k of [-1,1])for(let g of [-1,1])box(x+k*w*.5,y,z+g*w*.5,.018,l,.018,tea);
 lights.push([...pos(x,y,z),scale]);
}

const H=1.72,E=5.16,TILE=.34;
const walks=[];
function path(x,z,w,d){let a=pos(x-w*.5,0,z-d*.5),m=pos(x+w*.5,0,z+d*.5);walks.push([min(a[0],m[0]),max(a[0],m[0]),min(a[2],m[2]),max(a[2],m[2])])}
function deck(x,z,w,d,m=1){
 box(x,H-.19,z,w,.32,d,pale);
 box(x,H-.37,z,w-.25,.18,d-.23,0x323d3c);
 box(x,H-.027,z,w+.045,.056,d+.045,cedar);
 if(!m)return;
 for(let i=0;i<ceil(d/.22);i++){
  const u=d/ceil(d/.22);
  box(x,H-.013,z-d*.5+u*(i+.5),w,.035,u-.007,wood,2,range(.89,1.15))
 }
}
function post(x,z,h=E){
 box(x,(h-.32)*.5,z,.20,h+.32,.20,pale);box(x,.28,z,.25,.72,.25,0x536565);
 box(x,H-.59,z,.26,.23,.26,0x767669);
 box(x,h-.16,z,.25,.27,.25,0x90968a);
}
function rail(start,end,z){
 const length=end-start,n=ceil(length/2.08),sep=length/n,m=(start+end)*.5;
 box(m,H+.89,z,length+.06,.074,.095,tea,2);
 box(m,H+.84,z,length,.045,.052,0x253c40);
 box(m,H+.32,z,length,.03,.039,black);
 box(m,H+.56,z,length,.02,.033,black);
 for(let i=0;i<=n;i++)box(start+i*sep,H+.43,z,.055,.89,.066,black)
}
function tiles(L,hgt,width,ht,detail=true){
 const x=L*.5,c=width*.5,y=hgt+ht;
 for(let k of [-1,1]){
  let a=[-x,y,0],m=[x,y,0],e=[x,hgt,c*k],f=[-x,hgt,c*k];
  if(k===1)face(f,e,m,a,roof,3);else face(a,m,e,f,roof,3);
  face([-x,y-.11,0],[x,y-.11,0],[x,hgt-.12,c*k],[-x,hgt-.12,c*k],cedar,2);
  box(0,hgt-.064,c*k,L+.05,.13,.13,black);box(0,hgt-.126,c*k,L+.05,.03,.17,brass);
  for(let j of [-1,1])beam([j*x,y-.045,0],[j*x,hgt-.045,c*k],.091,.09,black,0,5);
  if(!detail)continue;
  for(let i=-x+.02;i<x;i+=.235){
   const q=.035;
   face([i-q,y,0],[i+q,y,0],[i+q,hgt,c*k],[i-q,hgt,c*k],0x35464b,0,range(.87,1.1));
   face([i-q,y+.006,0],[i,y+.037,0],[i,hgt+.037,c*k],[i-q,hgt+.006,c*k],roof,0,.95);
   face([i,y+.037,0],[i+q,y+.006,0],[i+q,hgt+.006,c*k],[i,hgt+.037,c*k],roof,0,.72);
  }
 }
 box(0,y+.07,0,L+.21,.145,.19,black);box(0,y+.13,0,L+.22,.045,.20,roof)
}
function stool(x,z){
 box(x,H+.448,z,.41,.055,.43,tea,2);
 for(let i of [-.159,.159])for(let k of [-.153,.153])box(x+i,H+.219,z+k,.036,.44,.036,cedar)
 for(let i of [-.165,.165])box(x+i,H+.635,z+.159,.033,.48,.045,cedar);
 box(x,H+.79,z+.159,.397,.153,.052,wood,2)
}
const books=[0xa5452d,0x31565a,0x605b4d,0x603d2d,0xaf8748,0x5e6853,0x436a79,0xccb388];
function desk(x,z){
 box(x,H+.757,z,1.42,.069,.68,0xbb7650,2);box(x,H+.616,z,1.34,.208,.601,wood,2);
 for(let i of [-.592,.592])for(let k of [-.25,.25])box(x+i,H+.264,z+k,.064,.53,.05,cedar);
 stool(x+r()*.3-.15,z+.54);
 if(r()<.86){
  let dx=x+range(-.39,.28);box(dx,H+.807,z,.273,.041,.35,pick(books));
  box(dx,H+.814,z+.005,.276,.018,.35,pale);
  if(r()<.39)box(dx,H+.83,z,.238,.009,.3,pale)
 }
}
function shelf(x,z,full=true){
 let l=1.9,h=2.44;
 box(x,H+h*.5,z-.17,l,h,.07,cedar);
 for(let i of [-1,0,1])box(x+i*l*.5,H+h*.5,z,.067,h,.44,wood,2);
 for(let j=0;j<=6;j++){
   let y=H+.095+j*.38;box(x,y,z,l,.05,.408,wood,2);
   if(!full||j===6)continue;
   for(let i=0;i<17;i++){
     if(i===8||r()<.19)continue;let h1=range(.19,.321);
     box(x+(i-8)*.105,y+.022+h1*.5,z,.098,h1,.27,pick(books))
   }
 }
}
function bed(x,z){
 box(x,H+.34,z,1.28,.24,2.17,cedar);
 box(x,H+.56,z,1.25,.22,2.1,0xf0e4c9);box(x,H+.68,z+.35,1.265,.075,1.40,blue);
 box(x,H+.71,z-.729,.84,.113,.43,0xe5d3b5);box(x,H+.58,z-1,.125+1.2,1,.089,wood)
}
function college(X,Z,rot,N,kind){
 origin(X,Z,rot);b=base;
 const full=kind!='far',dorm=kind=='dorm',L=N*4,q=L*.5;
 deck(0,0,L,8,+full);
 path(0,2.86,L-.34,1.98);
 path(0,-1.1,L-.51,5.2);
 for(let i=0;i<=N;i++){
  let x=-q+4*i;
  for(let z of [3.83,1.65,-3.84])post(x,z);
  box(x,E-.08,0,.142,.24,9.18,cedar);
  if(full)for(let j=1;j<=3&&i<N;j++)box(x+j,E-.017,0,.094,.12,8.94,tea);
 }
 box(0,E+.026,0,L,.12,8.6,0xb27e55,2);
 for(let z of [3.83,1.65,-3.84])box(0,E-.19,z,L+.62,.305,.16,pale);
 tiles(L+1.61,E+.18,9.85,1.245,full);
 for(let k of [-1,1]){
  let x=k*q;
  box(x,(H+E)*.5,-1.08,.157,E-H,5.52,pale);
  face([x,E,-4.43],[x,E,4.43],[x,E+1.35,0],null,0xd8cea8);
  if(full)for(let j=0;j<7;j++)box(x+k*.094,E+.17+j*.125,0,.051,.045,7.14-j*.84,cedar);
 }
 for(let i=0;i<N;i++){
  let x=-q+i*4+2;
  box(x,H+.51,-3.89,4,1.02,.13,pale);
  box(x,H+1.045,-3.89,4,.075,.22,tea);
  box(x,E-.41,-3.89,4,.103,.16,tea);
  box(x,H+2.52,1.62,4,.085,.129,cedar);
  box(x,H+.02,1.62,4,.037,.118,wood);
  path(x,1.66,1.64,.85);
  for(let j=-2;j<=2;j++){
   box(x+j,H+2.048,-3.89,.065,2.04,.104,cedar);
   box(x+j,H+2.82,1.62,.067,.53,.098,cedar);
  }
  for(let k of [-1,1]){
    box(x+k,H+1.28,1.62,.082,2.49,.076,cedar);
    box(x+k*1.51,H+.36,1.62,1,.71,.079,tea,2);
    box(x+k*1.51,H+.71,1.62,1,.06,.103,cedar);
    box(x+k*1.51,H+1.6,1.62,.038,1.78,.059,cedar);
  }
  b=extra;
  if(i%3!==1||!full){
    const panel=pick([0xffbd6f,0xffcc82,0x6e9b9b,0xbd9560,0xbd8555]);
    face([x-2,H+1.072,-3.91],[x+2,H+1.072,-3.91],[x+2,E-.41,-3.91],[x-2,E-.41,-3.91],panel,1,range(.74,1));
    for(let k of [-1,1]){
      let mid=x+k*1.5;
      face([mid-.45,H+.69,1.61],[mid+.45,H+.69,1.61],[mid+.45,H+2.47,1.61],[mid-.45,H+2.47,1.61],panel,1,range(.77,1));
      if(full)for(let j=0;j<6;j++)box(mid,H+.91+.266*j,1.663,.96,.027,.041,cedar)
    }
  }
  lamp(x,E-.71,2.77,.86);
  lamp(x,E-.69,-.95,1.18);
  if(full){
   if(!dorm){
    if(i===0||i===3||i===N-1)shelf(x-.86,-3.51);
    if(i>0&&i<N-1)for(let z of [-2.01,-.04]){
       desk(x+.15,z);if(i!==2)desk(x-1.48,z)
    }
   }else{
    bed(x+.97,-2.41);desk(x-.73,-2.53);
    if(i<N-1)box(x+1.98,H+1.62,-1.06,.14,3.27,5.42,0xd6c1a1);
   }
  }
  b=base;
 }
 if(full){
  if(dorm){rail(-q,1.87,3.85);rail(4.21,q,3.85)}else{rail(-q,-q+3.8,3.85);rail(-q+6,q-2.3,3.85)}
  b=extra;
  if(!dorm){
   box(4.3,H+1.58,-3.735,3.93,1.47,.122,cedar);
   box(4.3,H+1.58,-3.659,3.79,1.34,.087,0x234239);
   box(4.3,H+.874,-3.59,3.97,.078,.23,tea);
   for(let j=0;j<3;j++)box(4.5+j*.26,H+.938,-3.526,.16,.025,.025,pale);
  }
 }
 origin();b=base
}
college(4,-5,0,7,'school');college(18,9,-PI/2,5,'dorm');
college(-11,-16,0,7,'far');college(-25,6,PI/2,6,'far');
college(9,-24,.0,6,'far');college(-6,24,PI,7,'far');
function bridge(X,Z,A,L,w,cover=false,first=true){
 origin(X,Z,A);b=base;deck(0,0,L,w);
 path(0,0,L+.31,w-.17);
 for(let i=0;i<=ceil(L/3.9);i++){
  let x=-L/2+L*i/ceil(L/3.9);
  for(let k of [-1,1])post(x,(w*.5-.13)*k,cover?4.74:H-.1);
  if(cover){
    box(x,4.725,0,.156,.18,w+.66,tea);
    if(i>0){b=extra;lamp(x-.79,4.18,0,.87);b=base}
  }
 }
 if(cover){
   for(let k of [-1,1])box(0,4.67,k*(w*.5-.13),L,.225,.154,cedar);
   tiles(L+.21,4.87,w+.83,.48)
 }
 if(first)rail(-L*.5,L*.5,-w*.5+.104);else{rail(-L*.5,-1.04,-w*.5+.104);rail(3.04,L*.5,-w*.5+.104)}
 if(first)rail(-L*.5,L*.5,w*.5-.104);else{rail(-L*.5,-1.17,w*.5-.104);rail(1.32,L*.5,w*.5-.104)}origin()
}
bridge(-5,4.965,-PI/2,12.01,2.17,false,true);
bridge(3.95,12,0,20.09,2.09,true,false);
bridge(-13.54,12,0,14.89,2.15,false,true);
bridge(-10.3,-7.56,-PI/2,8.9,2.36,false,true);
bridge(4.04,16.48,-PI/2,7.03,2.51);
bridge(11.6,-15.5,-PI/2,12.9,2.29);
b=base;deck(5,9.68,4,2.59);rail(3,7,8.45);path(5,9.68,3.9,2.9);
for(let x of [3.16,6.84])post(x,8.45,H-.1);

b=wild;
const evergreen=[0x38544b,0x24443b,0x385747,0x59704e],lichen=[0x507452,0x516642,0x6a8150,0x95a85f,0x42654d],bloom=[0xeb8e66,0xcc4b34,0xfbb675,0xf27442,0xe35634];
function leaf(x,y,z,r0,col,v=1){
 let t=r()*TW,s=sin(t)*r0,c=cos(t)*r0;
 face([x+c*.58,y,z-s*.58],[x+s*.35,y+r0*.27,z+c*.35],[x-c,y+v*r0,z+s],null,col,4,range(.82,1.28));
}
function island(x,z,dx,dz){
 blob(x,-.15,z,dx,1.02,dz,0x53534a,4,14,4);
 blob(x,.02,z,dx*.91,1.013,dz*.91,0x627041,4,14,4);
 for(let i=0;i<22;i++){
   let theta=i*TW/22;
   blob(x+cos(theta)*dx*.93,0,z+sin(theta)*dz*.97,range(.32,.75),range(.22,.68),range(.26,.76),pick([0x536362,0x405655,0x727668]),4,5,3);
 }
 for(let i=0;i<240;i++){
   let theta=r()*TW,t=range(.65,1),ax=x+cos(theta)*dx*t,az=z+sin(theta)*dz*t;
   leaf(ax,.72*(1.17-t)*2.64,az,range(.14,.33),pick(lichen),range(.9,2.2))
 }
}
function tree(x,y,z,h,type=0){
 let tall=type===2,flower=type===1;
 let p0=[x,y,z],p1=[x-.057*h,y+.3*h,z+.07*h],p2=[x+.041*h,y+.58*h,z+.077*h];
 beam(p0,p1,.035*h,.029*h,0x473d32,4);beam(p1,p2,.029*h,.017*h,0x3e392f,4);
 for(let j=0;j<10;j++){
   let th=TW*j/10+range(-.29,.29),arm=range(.14,.41)*(1.-j*.055),k=[x+cos(th)*arm*h,y+h*(.46+.05*j),z+sin(th)*arm*h];
   let q=[(k[0]+p1[0])*.5,y+h*(.343+.042*j),(k[2]+p2[2])*.5];
   beam(j<5?p1:p2,q,.014*h,.011*h,0x463a32,4,5);beam(q,k,.011*h,.006*h,0x44362c,4,5);
   let color=flower?bloom:tall?lichen:evergreen;
   for(let g=0;g<6;g++){
     let s=range(.07,.16)*h,cx=k[0]+range(-.095,.097)*h,cy=k[1]+range(-.057,.064)*h,cz=k[2]+range(-.099,.12)*h;
     blob(cx,cy,cz,s,s*.68,s*.91,pick(color),4,5,3);
     for(let i=0;i<13;i++){
       let theta=r()*TW,t=range(.79,1.37);
       leaf(cx+cos(theta)*s*t,cy+range(-.48,.46)*s,cz+sin(theta)*s*t,range(.024,.043)*h,pick(color),range(-1.3,1.3))
     }
     if(tall&&g<4){
       for(let n=0;n<2;n++){
         let px=cx+range(-s*.77,s*.84),pz=cz+range(-s*.85,s*.77),len=h*range(.24,.49),q=range(0,5.4);
         for(let j=0;j<21;j++){
           let k=j/21,m=px+sin(q+k*6.)*k*.23;
           face([m,cy-k*len,pz],[m+.035,cy-k*len,pz],[m-.016,cy-k*len-len*.076,pz+.01],null,pick(lichen),4);
           leaf(m,cy-k*len,pz,range(.095,.166),pick(lichen),-1.84)
         }
       }
     }
   }
 }
}
island(-13.7,1.5,4.4,4.65);tree(-13.5,.75,2.1,8,2);tree(-12.4,.68,-.4,6.8,1);
island(10.,3.58,2.83,3.2);tree(10.32,.74,3.62,6.7,1);tree(11,.75,2.1,7.54);
island(2.57,-14.12,4.67,4.88);tree(2.9,.76,-13.4,8.6,2);tree(-.35,.71,-14.3,7.15);
island(9.87,16.64,3.49,2.44);tree(9.7,.77,16.69,6.59,1);
island(-13.4,18.4,5.77,3.6);tree(-12.7,.68,18.8,7);
for(let ring=0;ring<3;ring++) {
 let n=90+38*ring;
 for(let i=0;i<n;i++){
  let angle=i/n*TW+jitter(),d=range(32.3,41.3)+ring*12.9,x=sin(angle)*d,z=cos(angle)*d,h=range(2.21,9.85)+ring*.68;
  if(z>21&&z<31&&abs(x)<22)continue;
  blob(x,h*.28,z,range(1.97,4.79),h*.63,range(2.68,5.62),pick(evergreen),4,7,4);
  blob(x+1,h*.59,z-1.5,h*.38,h*.43,h*.39,pick(lichen),4,6,4)
 }
}
function jitter(){return range(-.06,.06)}
for(let j=0;j<25;j++){
 let x=range(-7.5,13),z=range(1.34,10.24);
 if(abs(x-5)<1.95&&z>8)continue;
 for(let i=0;i<range(5,13);i++){
  let px=x+range(-1.12,1.12),pz=z+range(-.97,.97),size=range(.055,.23);
  for(let k=0;k<7;k++){
   let t=k*TW/8;
   face([px,.021,pz],[px+cos(t+.79)*size,.032,pz+sin(t+.79)*size],[px+cos(t)*size,.032,pz+sin(t)*size],null,0x668551,4,range(.9,1.22))
  }
  if(r()<.058)for(let k=0;k<6;k++)leaf(px,.06,pz,.08,0xf1bfb0,1.14)
 }
}
function student(x,z,r1,k1,k2){
 origin(x,z,r1);b=extra;
 const y=H;
 for(let k of [-1,1]){
   beam([k*.106,y+.68,0],[k*.116,y+.081,k*.053],.087,.052,k2);
   box(k*.116,y+.048,.052+.052*k,.127,.094,.221,ink)
 }
 beam([0,y+.64,0],[0,y+1.24,0],.227,.179,k1);
 for(let k of [-1,1])beam([k*.179,y+1.23,0],[k*.244,y+.819,.088],.084,.05,k1);
 blob(0,y+1.431,0,.15,.183,.154,0xc07453,0,7,5);
 blob(0,y+1.514,-.02,.158,.14,.17,0x2f2725,0,7,5);
 box(-.237,y+.798,.161,.093,.319,.232,0xa58452);
 origin()
}
student(1.93,-1.73,.29,0xc9bb95,0x29434b);
student(-5.56,5.68,-1.14,0xa54025,0x344553);
student(14.46,5.8,-1.94,0xd6d0b5,0x695540);
student(14.62,4.99,-.48,0x4c5361,0x363e3f);
const originalSeed=seed;
b=extra;
function studyLight(x,z){
 let y=H+.796;
 beam([x,y,z],[x,y+.036,z],.113,.102,black,0,12);
 beam([x,y+.031,z],[x+.074,y+.275,z],.014,.014,brass,0,7);
 beam([x+.07,y+.273,z],[x-.093,y+.393,z],.013,.013,brass,0,7);
 beam([x-.093,y+.391,z],[x-.182,y+.32,z],.045,.13,0x2b574d,0,12);
 blob(x-.182,y+.308,z,.084,.056,.082,0xffdb78,1,10,4);
 lights.push([x-.182,y+.281,z,.67])
}
function cuttings(x,y,z,scale=1){
 let h=.275*scale;
 beam([x,y,z],[x,y+h,z],.081*scale,.11*scale,0x466761,0,8);
 beam([x,y+h-.025,z],[x,y+h+.005,z],.119*scale,.118*scale,brass,0,8);
 for(let i=0;i<7;i++){
   let a=r()*TW,q=range(.07,.29)*scale,X=x+cos(a)*q,Z=z+sin(a)*q,Y=y+h+range(.21,.48)*scale;
   beam([x,y+h*.71,z],[X,Y,Z],.004,.003,0x4b563d,0,4);
   leaf(X,Y-.078,Z,.096*scale,pick(lichen),.49);
   if(i%2===0)for(let n=0;n<6;n++)leaf(X,Y,Z,.058*scale,pick(bloom),.77)
 }
}
desk(18.75,15.49);
studyLight(19.32,15.36);
cuttings(18.18,H+.796,15.4,.8);
cuttings(16.91,H+.006,18.35,2.4);
for(let i=0;i<4;i++)box(18.23,H+.817+i*.039,15.62,.28,.036,.26,pick(books));
box(18.85,H+1.77,15.131,1.79,1.233,.069,cedar,2);
box(18.85,H+1.77,15.168,1.694,1.14,.018,0xe6d9b6);
box(19.27,H+1.834,18.921,.94,1.319,.039,wood);
box(19.27,H+1.834,18.895,.875,1.24,.038,pale);
for(let i=0;i<3;i++){
 let xx=19.91+i*.13;
 box(xx,H+.727,17.97,.036,.019,1.265,pale);
}
for(let xx of [-6.,.85,8.])cuttings(xx,H+.03,-3.031,1.87);
box(3.935,H+.849,-5.03,.711,.023,.473,pale);
box(4.446,H+.832,-4.934,.023,.015,.297,black);
box(4.446,H+.833,-5.084,.023,.015,.025,brass);
studyLight(4.618,-5.208);
cuttings(6.21,H+.025,-8.43,2.15);
cuttings(12.16,H+.025,-7.88,2.4);
seed=originalSeed;
const groups=[];
for(let data of [base,extra,wild]){
 let g=new T.BufferGeometry();
 for(let [name,key,num] of [['position','p',3],['normal','n',3],['tone','c',3],['tag','t',1]])g.setAttribute(name,new T.Float32BufferAttribute(data[key],num));
 g.setIndex(data.i);g.computeBoundingSphere();
 let m=new T.Mesh(g,slabShader);world.add(m);groups.push(m);
 data.p=data.c=data.n=data.t=data.i=null
}
sky.visible=false;
const depthMat=new T.MeshBasicMaterial({color:0xaaaaaa,side:T.DoubleSide});
world.overrideMaterial=depthMat;gl.setRenderTarget(shadowRT);gl.render(world,shadowCam);gl.setRenderTarget(null);world.overrideMaterial=null;sky.visible=true;
const refRT=new T.WebGLRenderTarget(8,8,{minFilter:T.LinearFilter,magFilter:T.LinearFilter}),reflectPV=new T.Matrix4();
const waterMat=shader(`varying vec3 at;
void main(){
 at=(modelMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
}`,common+`
uniform sampler2D refl;
uniform mat4 reflectPV;
varying vec3 at;
float wave(vec2 p){
 float t=uTime*.19;
 return (ns(p*vec2(.49,2.6)+vec2(-t,t*.82))-.5)*.81+(ns(p*vec2(1.45,6.79)+t*1.35)-.5)*.37+(ns(p*vec2(3.15,15.76)-t*2.16)-.5)*.16;
}
void main(){
 vec2 p=at.xz;
 vec3 vd=normalize(uView-at); float d=distance(at,uView);
 vec4 proj=reflectPV*vec4(at,1.);
 vec2 uv=proj.xy/proj.w*.5+.5;
 float height=wave(p),dx=wave(p+vec2(.08,0.))-height,dz=wave(p+vec2(0.,.049))-height;
 vec2 offset=vec2(dx*1.33+height*.38,dz*.52+height*1.12)*(.036+.271/(3.+d*.72));
 vec3 N=normalize(vec3(dx*.46,1.,dz*.33));
 vec3 rr=reflect(-vd,N);
 float f=clamp(dot(vd,N),0.,1.);
 float a=max(0.,dot(rr,uSun));
 vec3 mir=texture2D(refl,clamp(uv+offset,vec2(.002),vec2(.998))).rgb;
 vec3 base=mix(vec3(.127,.318,.318),vec3(.045,.152,.17),f);
 vec3 c=mix(base,mir*vec3(.92,.943,.937),.36+.6*pow(1.-f,2.8));
 c=mix(c,vec3(.69,.711,.65),smoothstep(32.,94.,d));
 c+=vec3(1.,.64,.285)*(pow(a,263.)*.34+pow(a,1500.)*1.37);
 c+=vec3(.12,.22,.213)*smoothstep(.31,.51,height)*.29;
 vec3 fog=mix(vec3(.85,.81,.69),vec3(.995,.55,.284),pow(max(0.,dot(-vd,uSun)),2.));
 c=mix(c,fog,smoothstep(38.,111.,d));
 if(uDoc>.5)c=mix(vec3(.753,.824,.787),mir,.24)+height*.028;
 gl_FragColor=vec4(c,1.);
}`,{refl:value(refRT.texture),reflectPV:value(reflectPV)});
const water=new T.Mesh(new T.PlaneGeometry(490,490),waterMat);water.rotation.x=-PI/2;world.add(water);

function airy(){
 const g=new T.BufferGeometry(),particles=[],kind=[];
 for(let [x,y,z,s] of lights){particles.push(x,y,z);kind.push(s)}
 for(let i=0;i<1240;i++){particles.push(range(-18,18),range(.13,6.7),range(-10,17));kind.push(-r()-.25)}
 g.setAttribute("position",new T.Float32BufferAttribute(particles,3));
 g.setAttribute("spark",new T.Float32BufferAttribute(kind,1));
 let mat=shader(`
 attribute float spark;
 varying float s,a;
 uniform float res,uTime;
 void main(){
  s=spark;vec3 p=position;
  if(s<0.){
   p.x+=sin(uTime*.38+position.z)*.9;
   p.y+=cos(uTime*.41+position.x)*.29;
   p.z+=sin(uTime*.29+position.x)*.35;
  }
  vec4 eye=modelViewMatrix*vec4(p,1.);
  float size=res/max(.35,-eye.z);
  a=s>0.?1.:smoothstep(.2,.87,sin(position.x+position.z+uTime*s))*.92;
  a*=smoothstep(.3,1.4,-eye.z);
  gl_PointSize=s>0.?min(202.,size*1.83*s):min(8.,.031*abs(s)*size+1.);
  gl_Position=projectionMatrix*eye;
 }`,`
 varying float s,a;
 void main(){
   float rr=length(gl_PointCoord-.5)*2.;
   float power=s>0.?pow(max(0.,1.-rr),2.7)*.57:pow(max(0.,1.-rr),1.2);
   gl_FragColor=vec4(1.,.58,.21,power*a);
 }`,{res:value(1080)},{transparent:true,depthWrite:false,blending:T.AdditiveBlending});
 const ps=new T.Points(g,mat);ps.frustumCulled=false;world.add(ps);return ps
}
const airs=airy();
const accents=document.createElement('canvas');accents.width=1024;accents.height=350;
let ctx=accents.getContext('2d');ctx.fillStyle='#25403b';ctx.fillRect(0,0,1024,350);
ctx.strokeStyle='#dbd8b384';ctx.lineWidth=2.2;
for(let i=0;i<4;i++)ctx.strokeRect(47+i*4,102+i*2,394-i*8,132-i*4);
for(let i=0;i<=9;i++){ctx.beginPath();ctx.moveTo(52+i*42.5,216);ctx.lineTo(52+i*42.5,127);ctx.stroke()}
for(let y of [183,191,212]){ctx.beginPath();ctx.moveTo(47,y);ctx.lineTo(443,y);ctx.stroke()}
ctx.strokeRect(164,42,71,190);ctx.strokeRect(324,145,56,139);
ctx.fillStyle='#e8dfba';ctx.font='30px SimSun,serif';ctx.fillText('华 东 大 学    /    校 园 习 作',527,93);
ctx.font='italic 25px Georgia,serif';ctx.fillText('Classroom  +  Gallery',533,246);
ctx.beginPath();ctx.moveTo(529,160);ctx.lineTo(678,128);ctx.lineTo(871,160);
for(let i=0;i<4;i++){ctx.moveTo(536+i*106,160);ctx.lineTo(536+i*106,205)}
ctx.moveTo(529,192);ctx.lineTo(875,192);ctx.stroke();
const chalkTex=new T.CanvasTexture(accents);chalkTex.colorSpace=T.SRGBColorSpace;
const chalk=new T.Mesh(new T.PlaneGeometry(3.68,1.24),new T.MeshBasicMaterial({map:chalkTex}));
chalk.position.set(4.3,H+1.58,-8.607);world.add(chalk);
const letter=document.createElement('canvas');letter.width=1080;letter.height=704;
const pen=letter.getContext('2d');
pen.fillStyle='#e5d5ac';pen.fillRect(0,0,1080,704);
pen.strokeStyle='#886d47';pen.lineWidth=3;pen.strokeRect(21,21,1038,662);
pen.fillStyle='#99452e';pen.fillRect(898,50,107,125);pen.fillStyle='#f0deab';pen.font='italic 79px Georgia,serif';pen.fillText('51',907,140);
pen.strokeStyle='#634432';pen.lineWidth=2;pen.beginPath();pen.arc(913,159,70,0,TW);pen.stroke();
for(let i=0;i<5;i++){pen.beginPath();pen.moveTo(968,123+14*i);pen.lineTo(1039,123+14*i);pen.stroke()}
pen.fillStyle='#26474b';pen.font='51px SimSun,serif';pen.fillText('上 海   ·   水 上 的 课 堂',65,113);
pen.font='italic 29px Georgia,serif';pen.fillText('A university on water',67,153);
pen.lineWidth=3;pen.strokeStyle='#325856';
function line(...pts){pen.beginPath();for(let i=0;i<pts.length;i+=2){if(i)pen.lineTo(pts[i],pts[i+1]);else pen.moveTo(pts[i],pts[i+1])}pen.stroke()}
line(51,326,208,244,452,267,401,326,51,326);
line(401,326,452,267,981,333,952,346,401,326);
for(let i=0;i<=9;i++){
 let x=401+i*61.22,y=326+i*2.22;
 line(x,y,x,559-i*5);
 line(x+7,y,x+7,554-i*5);
 if(i<9)pen.strokeRect(x+22,y+17,23,73-i*2.6);
}
for(let i=0;i<6;i++){let x=73+i*64;line(x,328,x,496+i*10);line(x+8,328,x+8,496+i*10)}
line(56,436,401,481,973,450);line(56,448,401,493,973,461);
pen.lineWidth=1.6;
for(let i=0;i<95;i++){let x=55+(i*631)%831,y=511+(i*787)%130;line(x,y,x+18+(i*53)%126,y+1)}
pen.lineWidth=2;
for(let i=0;i<29;i++){let x=405+i*18.8,y=325+i*.67;line(x,y,x+51-i*.89,y-56+i*1.54)}
const cardTexture=new T.CanvasTexture(letter);cardTexture.colorSpace=T.SRGBColorSpace;cardTexture.anisotropy=Math.min(8,gl.capabilities.getMaxAnisotropy());
const cardMat=new T.MeshBasicMaterial({map:cardTexture});
const card=new T.Mesh(new T.PlaneGeometry(.692,.459),cardMat);
card.position.set(3.935,H+.865,-5.03);card.rotation.x=-PI/2;card.rotateZ(PI);world.add(card);
const print=new T.Mesh(new T.PlaneGeometry(1.49,.972),cardMat);
print.position.set(18.85,H+1.77,15.183);world.add(print);
const drawing=letter.cloneNode();drawing.width=530;drawing.height=742;
const linework=drawing.getContext('2d');linework.fillStyle='#bba57c';linework.fillRect(0,0,530,742);
linework.fillStyle='#c6633b';linework.beginPath();linework.arc(321,216,133,0,TW);linework.fill();
linework.fillStyle='#345150';linework.fillRect(0,378,530,362);linework.fillRect(75,190,38,365);linework.fillRect(43,242,301,19);
linework.fillStyle='#e2c393';for(let i=0;i<33;i++)linework.fillRect((i*31)%324,388+i*10,20+(i*73)%192,3);
linework.font='44px SimSun,serif';linework.fillText('晚 风',61,674);
const posterTexture=new T.CanvasTexture(drawing);posterTexture.colorSpace=T.SRGBColorSpace;
const poster=new T.Mesh(new T.PlaneGeometry(.826,1.169),new T.MeshBasicMaterial({map:posterTexture}));
poster.position.set(19.27,H+1.834,18.871);poster.rotation.y=PI;world.add(poster);
const filmRT=new T.WebGLRenderTarget(4,4,{samples:gl.capabilities.isWebGL2?4:0,minFilter:T.LinearFilter,magFilter:T.LinearFilter});
filmRT.depthTexture=new T.DepthTexture(4,4,T.UnsignedIntType);
const screen=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,1),size=new T.Vector2(),flare=new T.Vector3();
const grade=shader(`
 varying vec2 tex;
 void main(){tex=uv;gl_Position=vec4(position.xy,0.,1.);}
`,common+`
 uniform sampler2D image,depth;
 uniform vec2 size;
 uniform vec3 flare;
 varying vec2 tex;
 float dep(vec2 co){return .035/(1.-texture2D(depth,co).x*.99989394);}
 vec3 bright(vec2 uv){
   vec3 c=texture2D(image,uv).rgb;
   return c*smoothstep(.72,.98,dot(c,vec3(.36,.52,.12)));
 }
 float occ(float center,vec2 p){float q=center-dep(p);return smoothstep(.017,.12,q)*(1.-smoothstep(.13,.9,q));}
 void main(){
   vec3 c=texture2D(image,tex).rgb;
   vec2 mid=tex-.5;
   float grain=texture2D(uNoise,gl_FragCoord.xy/256.).g-.5;
   float d=dep(tex);
   if(uDoc>.5){
     float e=0.;
     vec2 pixel=.89/size;
     e+=abs(dep(tex+vec2(pixel.x,0.))-d)+abs(dep(tex+vec2(0.,pixel.y))-d);
     c=mix(c,vec3(.125,.252,.265),smoothstep(.041,.15,e/d)*.36);
     c+=grain*.042;
   }else{
     vec3 halo=vec3(0.);
     float ao=0.;
     vec2 v=vec2(1.,0.);
     vec2 ratio=vec2(size.y/size.x,1.);
     float radius=clamp(.14/d,.003,.041);
     for(int i=0;i<10;i++){
       float r=(float(i)+.7)/10.;
       v=mat2(-.737,.675,-.675,-.737)*v;
       vec2 delta=ratio*v;
       halo+=bright(tex+delta*(.002+.037*r*r));
       ao+=occ(d,tex+delta*r*radius);
     }
     float vig=dot(mid,mid);
     c*=1.-ao*.037;
     float l=dot(c,vec3(.27,.59,.14));
     c=(c-.4)*1.167+.375;
     c.r-=.044*(1.-l);
     c.gb+=vec2(.037,.064)*(1.-l);
     c.b-=.046*l;
     c+=halo*vec3(.031,.020,.011);
     c*=1.-vig*.48;
     if(flare.z>0.){
       vec2 go=flare.xy-tex;
       float g=length(go/ratio);
       vec2 start=tex;
       float rays=0.;
       if(g<.52){
         for(int i=1;i<=9;i++){
           float shift=(float(i)+grain*.54)/10.;
           rays+=smoothstep(100.,200.,dep(start+go*shift));
         }
         c+=vec3(.041,.022,.008)*rays*exp(-6.*g);
       }
     }
     c+=grain*.023;
   }
   gl_FragColor=vec4(c,1.);
 }
`,{image:value(filmRT.texture),depth:value(filmRT.depthTexture),size:value(size),flare:value(flare)},{depthTest:false,depthWrite:false});
screen.add(new T.Mesh(new T.PlaneGeometry(2,2),grade));
function resize(w,h){
 filmRT.setSize(w,h);size.set(w,h);
 cam.aspect=w/h;cam.updateProjectionMatrix();
 reflector.aspect=w/h;reflector.updateProjectionMatrix();
 const f=min(1,1050/w,720/h);refRT.setSize(max(2,floor(w*f)),max(2,floor(h*f)));
 airs.material.uniforms.res.value=h;
}
function draw(place,look,fov,t,doc){
 cam.position.fromArray(place);
 cam.lookAt(...look);
 cam.fov=fov;cam.updateProjectionMatrix();cam.updateMatrixWorld();
 reflector.fov=fov;reflector.updateProjectionMatrix();
 reflector.position.set(place[0],-place[1],place[2]);
 reflector.lookAt(look[0],-look[1],look[2]);reflector.updateMatrixWorld();
 reflectPV.multiplyMatrices(reflector.projectionMatrix,reflector.matrixWorldInverse);
 uTime.value=t;uDoc.value=+doc;uRefl.value=1;
 groups[1].visible=card.visible=print.visible=poster.visible=chalk.visible=airs.visible=!doc;
 uView.value.copy(reflector.position);sky.position.copy(reflector.position);
 water.visible=false;
 gl.setRenderTarget(refRT);gl.render(world,reflector);gl.setRenderTarget(null);
 uRefl.value=0;
 uView.value.copy(cam.position);sky.position.copy(cam.position);water.visible=true;
 flare.copy(cam.position).addScaledVector(sun,160).project(cam);
 flare.set(flare.x*.5+.5,flare.y*.5+.5,flare.z<=1.?1.:-1.);
 gl.setRenderTarget(filmRT);gl.render(world,cam);gl.setRenderTarget(null);gl.render(screen,flat)
}
return {resize,draw,walks};
}
