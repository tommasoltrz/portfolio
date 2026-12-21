#include <metal_stdlib>
using namespace metal;
struct U { uint w,h,frame,flags; float az,el,dist,fov; float tx,ty,tz,pad; };
struct Rng { uint s; float f(){ s=s*747796405u+2891336453u; uint w=((s>>((s>>28u)+4u))^s)*277803737u; w=(w>>22u)^w; return float(w)*2.3283064365e-10; } };
static float box(float3 p,float3 b,float r){ float3 q=abs(p)-(b-r); return length(max(q,0.0))+min(max(q.x,max(q.y,q.z)),0.0)-r; }
static float rrect(float2 p,float2 b,float r){ float2 q=abs(p)-(b-r); return length(max(q,0.0))+min(max(q.x,q.y),0.0)-r; }
static float smax(float a,float b,float k){ float h=max(k-abs(a-b),0.0)/k; return max(a,b)+h*h*k*0.25; }
static float smin(float a,float b,float k){ return -smax(-a,-b,k); }
static float2 rot(float2 p,float a){ float c=cos(a),s=sin(a); return float2(c*p.x-s*p.y,s*p.x+c*p.y); }

// ---- pocket printer. Object masks: 8 printer, 16 paper (only used to cast its shadow)
constant float PZ=-3.0;                       // paper plane
constant float SA=0.59;                       // slope of the control panel
static float3 panel(float3 p){ p-=float3(0,8.15,3.2); p.yz=rot(p.yz,-SA); return p; } // x right, y out of panel, z down the slope
static float cyl(float3 p,float rad,float h,float r){ float2 d=float2(length(p.xz)-rad+r,abs(p.y)-h+r); return min(max(d.x,d.y),0.0)+length(max(d,0.0))-r; }
static float2 mn(float2 a,float2 b){ return a.x<b.x?a:b; }
constant float2 DIAL=float2(-7.0,0.1); constant float2 BTN=float2(5.7,0.1);
static float2 map(float3 p,uint flags){
  float2 res=float2(1e3,1);
  if(flags&16u) res=float2(box(p-float3(0,19.5,PZ),float3(7.2,9.5,0.03),0.02),1);
  if(!(flags&8u)) return res;
  float bd=box(p-float3(0,5.8,0),float3(11.2,6.0,7.7),0.0); if(bd>1.0) return mn(res,float2(bd,1));
  float3 q=panel(p);
  float d=box(p-float3(0,5.6,0),float3(11,5.0,7.5),1.7);
  d=smax(d,q.y,1.6);
  // seam between the two shells
  float inner=box(p-float3(0,5.6,0),float3(10.86,4.86,7.36),1.6); d=max(d,-max(abs(p.y-2.7)-0.055,-inner));
  // slot, in a shallow dish
  d=smax(d,-box(p-float3(0,10.9,-3.1),float3(9.1,0.62,1.35),0.35),0.25);
  d=smax(d,-box(p-float3(0,9.0,-3.1),float3(8.2,4.0,0.85),0.3),0.15);
  // recesses for the controls
  float3 k=q-float3(DIAL.x,0,DIAL.y); d=smax(d,-cyl(k-float3(0,0.35,0),2.25,0.75,0.2),0.25);
  float3 b=q-float3(BTN.x,0,BTN.y); d=smax(d,-box(b,float3(3.08,0.62,1.58),0.6),0.12);
  // speaker dots
  float3 g=q-float3(-0.6,0,0.1); float2 c=clamp(round(g.xz/0.72),float2(-3,-2),float2(3,2)); d=smax(d,-cyl(float3(g.x-c.x*0.72,g.y,g.z-c.y*0.72),0.17,0.6,0.02),0.04);
  // status light
  float3 l=q-float3(-3.95,0,-1.35); 
  res=mn(res,float2(d,1));
  // tear bar
  float saw=abs(fract(p.x/0.62)-0.5)*2.0; 
  res=mn(res,float2(box(p-float3(0,10.12+0.10*saw,-2.3),float3(8.2,0.42,0.12),0.05)*0.85,5));
  // dial, button, light, feet
  float dl=cyl(k-float3(0,0.45,0),1.75,0.95,0.16); dl=max(dl,-box(k-float3(0,1.45,-1.15),float3(0.09,0.14,0.45),0.04)); res=mn(res,float2(dl,5));
  res=mn(res,float2(box(b-float3(0,(flags&1024u)?-0.46:0.05,0),float3(2.9,0.55,1.4),0.5),6));
  res=mn(res,float2(length(l*float3(1,1.6,1))-0.2,8));
  float3 f=float3(abs(p.x)-8.6,p.y-0.4,abs(p.z)-5.2); res=mn(res,float2(cyl(f,1.0,0.42,0.12),7));
  return res;
}
static bool march(float3 o,float3 d,uint fl,float tmax,thread float& t,thread float& m){
  t=0.02; for(int i=0;i<260;i++){ float2 h=map(o+d*t,fl); if(h.x<0.0012+t*0.00001){m=h.y;return true;} t+=h.x*0.88; if(t>tmax) return false; } m=1; return t<tmax; }
static float3 nrm(float3 p,uint fl){ const float e=0.006; const float3 a=float3(1,-1,-1),b=float3(-1,-1,1),c=float3(-1,1,-1),d=float3(1,1,1);
  return normalize(a*map(p+a*e,fl).x+b*map(p+b*e,fl).x+c*map(p+c*e,fl).x+d*map(p+d*e,fl).x); }

constant float3 KEY=float3(0.42,0.76,0.50); constant float KC=0.93; // key light: direction, cone cosine
static float3 dome(float3 d){ float up=d.y*0.5+0.5; float3 c=mix(float3(0.50,0.49,0.48),float3(0.92,0.94,0.98),smoothstep(0.35,1.0,up));
  c+=0.55*smoothstep(0.55,0.95,dot(d,normalize(float3(-0.9,0.25,0.2)))); c+=0.35*smoothstep(0.6,0.95,dot(d,normalize(float3(0.1,0.35,1.0)))); return c*0.46; }
constant float3 KEYL=float3(7.7,7.35,6.85);
// flag 256: graphite printer in a dark room, shaped by soft strips behind and to the sides
static float3 night(float3 d){ float3 c=mix(float3(0.040,0.039,0.038),float3(0.17,0.168,0.17),smoothstep(0.3,1.0,d.y*0.5+0.5));
  float strip=smoothstep(0.24,0.36,d.y)*(1-smoothstep(0.56,0.70,d.y))*smoothstep(0.45,0.70,-d.z); c+=float3(1.04,1.03,1.02)*4.2*strip; // behind: draws the top edges
  c+=float3(1.00,1.00,1.03)*1.7*smoothstep(0.84,0.96,dot(d,normalize(float3(-0.97,0.28,0.10))));
  c+=float3(1.10,1.00,0.90)*1.0*smoothstep(0.86,0.97,dot(d,normalize(float3(0.95,0.35,0.15))));
  return c*0.62; }
static void basis(float3 n,thread float3& a,thread float3& b){ a=normalize(abs(n.y)<0.9?cross(n,float3(0,1,0)):cross(n,float3(1,0,0))); b=cross(n,a); }
static float3 cone(float3 n,float cm,thread Rng& r){ float z=mix(cm,1.0,r.f()),p=6.2831853*r.f(),s=sqrt(max(0.0,1-z*z)); float3 a,b; basis(n,a,b); return normalize(a*cos(p)*s+b*sin(p)*s+n*z); }
static float3 cosine(float3 n,thread Rng& r){ float u=r.f(),p=6.2831853*r.f(),s=sqrt(u); float3 a,b; basis(n,a,b); return normalize(a*cos(p)*s+b*sin(p)*s+n*sqrt(1-u)); }
static float3 lin(float3 c){ return pow(c/255.0,2.2); }

kernel void render(texture2d<float,access::read_write> acc [[texture(0)]], constant U& u [[buffer(0)]], uint2 id [[thread_position_in_grid]]){
  if(id.x>=u.w||id.y>=u.h) return;
  bool dark=u.flags&256u; float3 key=dark?KEYL*0.42:KEYL;
  Rng r; r.s=(id.x+id.y*u.w)*1973u+u.frame*92837111u+26699u; r.f(); r.f();
  constexpr sampler sm(filter::linear,mip_filter::linear,address::clamp_to_edge);
  float3 ta=float3(u.tx,u.ty,u.tz); float3 dir=float3(sin(u.az)*cos(u.el),sin(u.el),cos(u.az)*cos(u.el)); float3 ro=ta+dir*u.dist;
  float3 f=-dir, rt=normalize(cross(f,float3(0,1,0))), up=cross(rt,f);
  float2 px=(float2(id)+float2(r.f(),r.f())-0.5*float2(u.w,u.h))/float(u.h)*2.0*tan(u.fov*0.5);
  float3 rd=normalize(f+rt*px.x-up*px.y);
  if(u.flags&4u){ // floor only: light reaching the ground, with the computer still casting its shadow
    float4 v=0; float tg=rd.y<-1e-4?-ro.y/rd.y:1e9;
    if(tg<1e8){ float3 g=ro+rd*tg; g.y=0.003; float t2,m2;
      float3 kd=cone(normalize(KEY),KC,r); float wk=KEYL.y*2.0*(1-KC)*kd.y; float3 cd=cosine(float3(0,1,0),r); float wd=dome(cd).y;
      v.y=wk+wd; v.x=(march(g,kd,u.flags&120u,120.0,t2,m2)?0:wk)+(march(g,cd,u.flags&120u,60.0,t2,m2)?0:wd);
      float2 c=g.xz-float2(0,1); float2 e=float2(dot(c,rt.xz),dot(c,-normalize(f.xz)))/float2(25,30); v.z=1-smoothstep(0.0,1.0,length(e));
      v.w=1-smoothstep(0.5,1.0,length(e)); }
    acc.write(acc.read(id)+v,id); return; }
  uint G=8u|(u.flags&1024u); bool lit=u.flags&512u;
  float3 L=0,T=1; float alpha=0; float3 o=ro+rd*(u.dist-75.0),d=rd; bool spec=true;
  for(int b=0;b<5;b++){
    float t,m; float tg=d.y<-1e-4?-o.y/d.y:1e9; bool hit=march(o,d,b==0?u.flags&1144u:G,min(tg,190.0),t,m);
    if(!hit){
      if(b==0){ if(u.flags&2u) break; // shadow catcher
        if(tg<1e8){ float3 g=o+d*tg; g.y=0.003; float E=0,V=0; float t2,m2;
          float3 kd=cone(normalize(KEY),KC,r); float wk=KEYL.y*6.2831853*(1-KC)*kd.y/3.14159; float3 cd=cosine(float3(0,1,0),r); float wd=dome(cd).y;
          E=wk+wd; V=(march(g,kd,G,120.0,t2,m2)?0:wk)+(march(g,cd,G,60.0,t2,m2)?0:wd);
          float fade=1;
          float mean=KEYL.y*6.2831853*(1-KC)*normalize(KEY).y/3.14159+0.36; alpha=(E-V)/mean*0.5*fade; }
        break; }
      if(tg<1e8){ // white studio floor
        float3 g=o+d*tg; g.y=0.003; float t2,m2; float3 kd=cone(normalize(KEY),KC,r); T*=dark?0.05:0.72;
        if(!march(g,kd,G,120.0,t2,m2)) L+=T*key*2.0*(1-KC)*kd.y; o=g; d=cosine(float3(0,1,0),r); spec=false; continue; }
      L+=T*(dark?night(d):dome(d)); if(spec&&dot(d,normalize(KEY))>KC) L+=T*key*0.55; break; }
    if(b==0) alpha=1;
    float3 p=o+d*t; float3 n=nrm(p,b==0?u.flags&1144u:G); if(dot(n,d)>0) n=normalize(n-1.02*dot(n,d)*d);
    float3 alb=dark?lin(float3(77,75,75)):lin(float3(224,215,197)); float rough=0.33; float3 em=0; bool metal=false;
    if(b==0&&(u.flags&128u)&&p.z<PZ){ alpha=0; break; }
    if(m==1&&lit){ float3 k=panel(p)-float3(BTN.x,0,BTN.y); if(abs(k.x)<3.2&&abs(k.z)<1.7&&k.y<-0.16) em=float3(1.0,0.12,0.05)*1.5; }
    if(m==1){ if(abs(p.x)<8.25&&abs(p.z+3.1)<0.9&&p.y<10.2) alb=dark?lin(float3(16,16,17)):lin(float3(34,32,30));
      float3 q=panel(p); if(abs(p.x+0.6)<2.6&&abs(q.z-0.1)<1.8&&q.y<-0.1&&p.z>0) alb=dark?lin(float3(14,14,15)):lin(float3(40,38,36)); }
    else if(m==5){ metal=true; alb=lin(float3(214,212,208)); rough=0.22; float3 q=panel(p)-float3(DIAL.x,0,DIAL.y);
      if(length(q.xz)<2.0&&p.z>0){ // turned aluminium: fine concentric grooves
        float rr=length(q.xz); float3 rad=float3(q.x,0,q.z)/max(rr,1e-3); rad.yz=rot(rad.yz,SA); if(q.y>1.2) n=normalize(n+rad*(r.f()-0.5)*0.55); else rough=0.3; } }
    else if(m==6){ alb=lin(float3(236,86,78)); rough=0.28; if(lit) em=float3(1.0,0.10,0.065)*0.55; }
    else if(m==7){ alb=lin(float3(36,35,34)); rough=0.5; }
    else if(m==8){ alb=lin(float3(60,170,70)); em=lin(float3(90,225,95))*0.75; rough=0.1; }
    L+=T*em;
    float F=0.04+0.96*pow(1-max(0.0,dot(n,-d)),5.0); F*=0.75; if(metal){ float3 h=reflect(d,n); d=normalize(h+rough*cone(float3(0,1,0),-1.0,r)); if(dot(d,n)<=0) d=reflect(d,n); T*=alb; o=p+n*0.004; spec=true; continue; }
    if(r.f()<F){ float3 h=reflect(d,n); d=normalize(h+rough*cone(float3(0,1,0),-1.0,r)*0.8); if(dot(d,n)<=0) d=reflect(d,n); o=p+n*0.004; spec=true; continue; }
    T*=alb; o=p+n*0.004; float3 kd=cone(normalize(KEY),KC,r); float c=dot(n,kd); float t2,m2;
    if(c>0&&!march(o,kd,G,120.0,t2,m2)) L+=T*key*2.0*(1-KC)*c;
    d=cosine(n,r); spec=false;
  }
  L=min(L,8.0);
  acc.write(acc.read(id)+float4(L,alpha),id);
}
