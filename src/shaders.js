// A wall of square pins. White on the front, a different colour painted on each side.
const HEAD=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
`;
// 1. how far every pin stands out
export const F_HEIGHT=HEAD+`out vec4 o;uniform vec2 grid;uniform sampler2D maps,field,words,tone;uniform float time,mixT,amp,wake;uniform vec4 rectA,rectB;uniform vec2 kind;uniform vec2 fold;uniform float say;
float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
vec2 fit(vec2 c,vec4 r){return vec2((c.x-r.x)/r.z+.5,.5-(c.y-r.y)/r.w);}
float inside(vec2 u){vec2 b=step(vec2(0),u)*step(u,vec2(1));return b.x*b.y;}
float seg(vec2 p,vec2 a,vec2 b,out float t){vec2 d=b-a;t=clamp(dot(p-a,d)/dot(d,d),0.,1.);return length(p-a-d*t);}
float voice(vec2 u,float t){ // two people taking turns, each sound turned like wood on a lathe
 float x=u.x*2.-1.,y=(u.y-.5)*2.,s=x*4.6-t*.95,k=s*3.1,c=floor(k),f=fract(k)-.5,edge=smoothstep(1.,.78,abs(x));
 float turn=smoothstep(-.12,.12,sin(c*.36)),r=hash(vec2(c,7.)),q=hash(vec2(c,3.));
 float e=mix(.16+.34*r,.34+.62*pow(r,.7),turn)*(q>.86?.18:1.)*edge;
 float w=mix(.40,.46,turn),z=1.-pow(abs(f)/w,2.4);if(z<=0.)return .10*edge*step(abs(y),.05);
 e*=pow(z,.55);return sqrt(max(0.,e*e-y*y))*.86+.10*edge*step(abs(y),.05);}
float net(vec2 u,float t){vec2 p=(u-.5)*vec2(2.,2.);vec2 N[7]=vec2[7](vec2(-.82,.1),vec2(-.38,-.52),vec2(-.34,.56),vec2(.12,.02),vec2(.5,-.58),vec2(.52,.55),vec2(.86,-.02));
 ivec2 E[9]=ivec2[9](ivec2(0,1),ivec2(0,2),ivec2(1,3),ivec2(2,3),ivec2(3,4),ivec2(3,5),ivec2(4,6),ivec2(5,6),ivec2(1,4));float h=0.;
 float cut=smoothstep(.1,.3,sin(t*.8));
 for(int i=0;i<9;i++){float s;float d=seg(p,N[E[i].x],N[E[i].y],s);float dead=i==4?cut:0.;float on=1.-dead*smoothstep(.16,.26,.5-abs(s-.5)+.0);
  float r=.30*smoothstep(.052,.022,d)*on;float q=fract(t*.45+float(i)*.37);r+=.34*smoothstep(.085,.03,d)*exp(-pow((s-q)*length(N[E[i].x]-N[E[i].y])/.07,2.))*on*(1.-dead);h=max(h,r);}
 for(int i=0;i<7;i++){float d=length(p-N[i]);h=max(h,.95*sqrt(max(0.,1.-pow(d/.135,2.)))*step(d,.135)+.0);}return h;}
float book(vec2 u,float t){float x=(u.x-.5)*2.,y=(u.y-.5)*2.,a=abs(x);if(a>.96||abs(y)>.80)return 0.;
 float sheet=.34+.26*sin(3.1416*pow(a,.62))-.16*exp(-a*22.);float cover=step(.92,a)+step(.75,abs(y));if(cover>0.)return .13;
 float row=(y+.60)/.13,k=floor(row),f=abs(fract(row)-.5);float m=smoothstep(.13,.17,a)*smoothstep(.83,.79,a);float len=.79-.30*hash(vec2(k,sign(x)))*step(.7,hash(vec2(k*3.,sign(x)+5.)));
 float col=x<0.?-x:x,read=x<0.?(.96-col)/.8+k:(col-.13)/.7+k+9.;float w=smoothstep(0.,.8,mod(t*3.2,26.)-read);
 float on=step(0.,row)*step(row,9.)*m*(x<0.?step(.96-len,col)*1.:step(col,len))*smoothstep(.30,.16,f);return sheet+.11*on*w;}
float shape(float k,vec2 c,vec4 r){vec2 u=fit(c,r);float in0=inside(u);
 if(k<.5)return 0.;if(k<1.5)return texture(maps,vec2(u.x*.5,u.y)).r*in0;
 if(k<2.5)return mix(texture(maps,vec2(u.x*.5,u.y)).r,texture(maps,vec2(.5+u.x*.5,u.y)).r,fold.x)*in0;
 if(k<3.5)return voice(u,time)*in0;if(k<4.5)return book(u,time)*in0;if(k<5.5)return net(u,time)*in0;return texture(words,u).r*in0*.55*say;}
void main(){vec2 id=floor(gl_FragCoord.xy),c=id-(grid-1.)*.5;float n=hash(id);
 float d=clamp(mixT*2.3-(.95*(c.x/grid.x+.5)+.27*(.5-c.y/grid.y)+.03*n),0.,1.);d=d*d*(3.-2.*d);
 float a=shape(kind.x,c,rectA)*(d>=1.?0.:1.),b=d>0.?shape(kind.y,c,rectB):0.;float h=mix(a,b,d)*amp;
 h+=(2.4+.4*n)*sin(3.1416*d);
 h+=wake*(.32*sin(c.x*.11+time*.7)*sin(c.y*.13-time*.5)+.20*sin((c.x+c.y)*.07-time*.9));
 h+=texture(field,(id+.5)/grid).r;
 float tA=1.,tB=1.;vec2 ua=fit(c,rectA),ub=fit(c,rectB);if(kind.x>.5&&kind.x<2.5&&inside(ua)>0.)tA=texture(tone,ua).r;if(kind.y>.5&&kind.y<2.5&&inside(ub)>0.)tB=texture(tone,ub).r;
 float e=floor(clamp((h+12.)/60.,0.,1.)*65535.+.5),hi=floor(e/256.);o=vec4(hi/255.,(e-hi*256.)/255.,mix(tA,tB,d),1);}`;
// 2. shadow, contact shade and the paint that bounces onto each white face
export const F_LIGHT=HEAD+`layout(location=0)out vec4 o;layout(location=1)out vec4 b;uniform vec2 grid;uniform sampler2D high;uniform vec3 sun;
float H(vec2 p){ivec2 q=ivec2(clamp(p,vec2(0),grid-1.));vec4 t=texelFetch(high,q,0);return (t.r*65280.+t.g*255.)/65535.*60.-12.;}
void main(){vec2 p=floor(gl_FragCoord.xy);float h=H(p);float l=H(p-vec2(1,0)),r=H(p+vec2(1,0)),u=H(p+vec2(0,1)),d=H(p-vec2(0,1));
 vec2 s=normalize(sun.xy);float tanE=sun.z/length(sun.xy),occ=0.;for(int i=1;i<=18;i++){float t=float(i)*1.05;float x=H(floor(p+.5+s*t))-h-t*tanE;occ=max(occ,x/(.35+t*.10));}
 vec2 g=vec2((H(p+vec2(2,0))+r-l-H(p-vec2(2,0)))/6.,(H(p+vec2(0,2))+u-d-H(p-vec2(0,2)))/6.);vec3 n=normalize(vec3(-g*.85,1.));
 float a=0.;for(int i=0;i<8;i++){float w=float(i)*.7854+.3;vec2 e=vec2(cos(w),sin(w));a+=clamp((H(floor(p+.5+e*2.2))-h)/3.4,0.,1.)+.8*clamp((H(floor(p+.5+e*5.))-h)/8.,0.,1.);}
 o=vec4(1.-clamp(occ,0.,1.),1.-a/14.4*.9,clamp(dot(n,normalize(sun)),0.,1.),1);
 b=vec4(l,r,u,d)-h;b=1.-exp(-max(b,0.)/2.2);}`;
export const V_QUAD=`#version 300 es
void main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0,1);}`;
// 3. the pins themselves: no geometry is stored, each one is built from its number
export const V_PIN=HEAD+`uniform vec2 grid;uniform mat4 cam;uniform vec3 eye;uniform sampler2D high,light,bounce;centroid out vec3 at;centroid out vec2 uv;flat out int side;flat out vec4 li,bo;centroid out float deep;flat out float top,ton,nb;
float H(ivec2 p){vec4 t=texelFetch(high,clamp(p,ivec2(0),ivec2(grid)-1),0);return (t.r*65280.+t.g*255.)/65535.*60.-12.;}
void main(){int W=int(grid.x);ivec2 p=ivec2(gl_InstanceID%W,gl_InstanceID/W);side=gl_VertexID/6;int v=gl_VertexID%6;vec2 at0=vec2(p)-(grid-1.)*.5;
 if(side==1)side=eye.x>at0.x?2:1;else if(side==2)side=eye.y>at0.y?3:4; // only the two sides that can be seen
 vec2 q=vec2(v==1||v==2||v==4,v==2||v==4||v==5);float h=H(p);top=h;ton=texelFetch(high,p,0).b;nb=h;
 const float R=.476;vec3 w;float lo=h;
 if(side==0)w=vec3((q*2.-1.)*R,h);
 else{ivec2 d=side==1?ivec2(-1,0):side==2?ivec2(1,0):side==3?ivec2(0,1):ivec2(0,-1);nb=H(p+d);lo=min(nb-1.2,h-.001);vec2 n=vec2(d);vec2 t=vec2(-n.y,n.x);w=vec3(n*R+t*(q.x*2.-1.)*R,mix(lo,h,q.y));}
 uv=q;deep=h-w.z;w.xy+=at0;at=w;li=texelFetch(light,p,0);bo=texelFetch(bounce,p,0);gl_Position=cam*vec4(w,1);}`;
export const F_PIN=HEAD+`centroid in vec3 at;centroid in vec2 uv;flat in int side;flat in vec4 li,bo;centroid in float deep;flat in float top,ton,nb;out vec4 o;uniform vec3 P1,P2,P3,P4,cap,air;uniform float px;uniform vec2 grid;
void main(){vec3 c;float dz=clamp(deep,0.,60.);vec2 st=clamp(uv,0.,1.);
 if(side==0){float sh=mix(.60,1.,li.r),lum=.965+1.05*min(li.b-.56,.0)+.10*max(li.b-.56,0.);lum=max(lum,.42)*sh*mix(1.,li.g,.9)*mix(1.,ton,.62);
  c=cap*lum*mix(vec3(.90,.93,1.),vec3(1),li.r);
  vec3 B=bo.x*P2+bo.y*P1+bo.z*P4+bo.w*P3;float k=min(1.,(bo.x+bo.y+bo.z+bo.w)*.55);c=mix(c,(B/max(bo.x+bo.y+bo.z+bo.w,.001))*(.35+.75*lum),k*.62);
  vec2 e=min(st,1.-st);float w=clamp(1.5/px,.04,.3);c*=mix(.93,1.,smoothstep(0.,w,min(e.x,e.y)));}
 else{vec3 p=side==1?P1:side==2?P2:side==3?P3:P4;float L=side==1?1.:side==3?1.06:side==2?.94:.84;
  c=p*L*(.60+.46*exp(-dz*.09));c=mix(c,c*c*1.1,.35*(1.-li.g));c+=.10*exp(-dz*3.5);
  float gap=max(smoothstep(.02,.25,nb-at.z),1.-smoothstep(.35,1.3,top-nb));c=mix(c,cap*mix(.80,.88,li.r)*mix(1.,li.g,.8),gap);}
 vec2 far=abs(at.xy)/(grid*.5);c=mix(c,air,smoothstep(.80,.99,max(far.x,far.y)));
 o=vec4(pow(clamp(c,0.,1.),vec3(.95)),1);}`;
// camera that circles the wall
export function look(yaw,pitch,dist,fov,asp,tx=0,ty=0){const e=[Math.sin(yaw)*Math.cos(pitch)*dist,Math.sin(pitch)*dist,Math.cos(yaw)*Math.cos(pitch)*dist],n=v=>{const l=Math.hypot(...v);return v.map(a=>a/l)},x=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],z=n(e),r=n(x([0,1,0],z)),u=x(z,r),f=1/Math.tan(fov/2),N=dist*.2,F=dist*3,d=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],E=[e[0]+tx,e[1]+ty,e[2]];
 const V=[r[0],u[0],z[0],0,r[1],u[1],z[1],0,r[2],u[2],z[2],0,-d(r,E),-d(u,E),-d(z,E),1],P=[f/asp,0,0,0,0,f,0,0,0,0,(F+N)/(N-F),-1,0,0,2*F*N/(N-F),0],M=[];for(let c=0;c<4;c++)for(let q=0;q<4;q++)M.push([0,1,2,3].reduce((s,k)=>s+P[k*4+q]*V[c*4+k],0));return M}
