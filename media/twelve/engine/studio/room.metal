#include <metal_stdlib>
using namespace metal;
struct Shot { int w,h; float t,sample; float4 eye,target,actor,light,nodes[4]; };
constant float PI=3.14159265;
constant float3 ice=float3(.22,.65,1), jade=float3(.08,1,.84), fire=float3(1,.126,.075), violet=float3(.55,.25,1);
float rand1(float2 p){float3 v=fract(p.xyx*float3(.1031,.103,.0973));v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
float sq(float a){return a*a;}
float line(float d,float w){return exp(-sq(d/w));}
float pulse(float t,float a,float b){return smoothstep(a,b,t);}
float2 rot(float2 p,float a){return float2(cos(a)*p.x-sin(a)*p.y,sin(a)*p.x+cos(a)*p.y);}
float repeatD(float a,float h){return abs(fract(a/h+.5)-.5)*h;}
struct Ray{float3 o,d;};
struct Hit{float z;float3 rgb;};
float3 studio(float3 v,float t){
    float u=atan2(v.x,v.z)+t*.06;
    float3 c=ice*(.08+.3*v.y*v.y);
    c+=float3(1,.95,.85)*line(v.y-.53,.075)*4.;
    c+=jade*line(repeatD(u,1.55),.098)*1.65;
    c+=ice*line(v.y+.4,.028)*3;
    c+=float3(1,.62,.24)*line(repeatD(u+.44,2.4),.058)*2;
    return c;
}
// Convex clipping of two tiers of quartz, including the exit facets.
void jewel(Ray r,float3 center,float t,int i,float turn,float flare,thread Hit &hit){
    float3 o=r.o-center,d=r.d;
    float along=-dot(o,d);
    if(length(o+along*d)>1.24||along<0)return;
    float a=turn+i*2.3;
    o.xz=rot(o.xz,a);d.xz=rot(d.xz,a);
    float nearZ=0,farZ=100;
    float3 n=0,m=0;
    float size=i<2?.44:.36;
    for(int k=0;k<8;k++){
        float2 u=rot(float2(1,0),PI*.25*k);
        for(int j=0;j<3;j++){
            float3 h=float3(u.x,j==0?-.5:j==1?.61:.04,u.y);
            float z=((j==2?.86:1.)*size-dot(h,o))/dot(h,d);
            if(dot(h,d)<0){if(z>nearZ){nearZ=z;n=h;}}
            else if(z<farZ){farZ=z;m=h;}
        }
    }
    if(nearZ>farZ||nearZ>hit.z)return;
    n=normalize(n);m=normalize(m);
    float3 q=o+nearZ*d,back=o+farZ*d;
    float3 refl=reflect(d,n), refr=refract(d,n,.69);
    float3 col=i==0?jade:i==1?ice:float3(.42,.61,.92);
    float edge=1,inner=1;
    for(int k=0;k<8;k++){
        float2 v=rot(float2(1,0),k*PI*.25);
        float3 h=float3(v.x,0,v.y);
        for(int j=0;j<3;j++){
            h.y=j==0?-.5:j==1?.61:.04;
            float b=(j==2?.86:1.)*size;
            if(dot(normalize(h),n)<.999)edge=min(edge,b-dot(h,q));
            if(dot(normalize(h),m)<.999)inner=min(inner,b-dot(h,back));
        }
    }
    float f=pow(1.-abs(dot(d,n)),4.);
    float3 rgb=(.095+f)*studio(refl,t)+col*(.09+.39*studio(reflect(refr,m),t));
    float echo=length(q.xz+.14*refr.xz)+abs(q.y)*.48;
    rgb+=col*line(echo-.315,.006)*.45;
    rgb+=col*line(echo-.213,.003)*.35;
    rgb*=.66+.34*smoothstep(-.38,.29,q.x+.4*q.y);
    rgb+=col*(line(edge,.005)*1.9+line(inner,.003)*.55+.37*line(edge,.023));
    rgb+=col*(1.2*line(length((o+along*d).xz),.075)+.12*line(repeatD(q.y+.018*t,.054),.001));
    float3 crossing=float3(1,.85,.56);
    float shadow=.68+.32*smoothstep(-.06,.06,q.y+.42*q.x-.4*sin(turn));
    rgb*=shadow;
    if(i==0){
        rgb+=crossing*flare*(3.6*line(edge,.013)+1.6*line(q.y-.125,.016)+.026);
        rgb+=float3(line(edge-.009,.002),0,line(edge-.015,.002))*.38;
    }
    rgb*=.62+.38*smoothstep(-.65,.3,q.y);
    hit={nearZ,rgb};
}
float3 gallery(Ray r,float t){
    float3 d=r.d;
    float2 dist=(float2(9,10)-sign(d.xz)*r.o.xz)/abs(d.xz);
    float z=min(dist.x,dist.y);
    float3 p=r.o+z*d;
    float u=dist.x<dist.y?p.z:p.x;
    float3 c=float3(.009,.016,.032);
    float key=line(p.y-3.,2.4)*line(p.x+2.,7.);
    c+=ice*(.18*key+.007*line(p.y-1.,1.));
    c*=.81+.16*smoothstep(0.,.6,fract(.64*u));
    c+=ice*.075*line(repeatD(u,1.5625),.008);
    if(p.x< -8.99)c+=float3(.12,.18,.265)*smoothstep(0.,.04,1.22-abs(p.y-3.3))*smoothstep(0.,.06,4.-abs(u+1.))*1.1;
    c+=ice*.14*line(p.y-.23,.009);
    c*=1.-.77*smoothstep(4.1,5.,p.y);
    return c;
}
float3 desk(float3 p,constant Shot &s){
    float3 c=float3(.007,.011,.017);
    c+=ice*.065*line(p.x+4.,2.4)*line(p.z+2.,6.);
    for(int i=0;i<4;i++){
        float2 delta=p.xz-(i==0?float2(0,1.35):s.nodes[i].xz);
        c+=(i==0?jade:ice)*(.125*line(length(delta),.45)+.65*line(abs(delta.x)+abs(delta.y)-.24,.012));
    }
    return c;
}
// Finite luminous filaments integrated against the nearest opaque facet.
float beam(Ray r,float3 a,float3 b,float w,float depth,thread float &s){
    float3 v=b-a,k=r.o-a;
    float3 u=v-r.d*dot(v,r.d);
    s=clamp(dot(u,k)/max(1e-7,dot(u,u)),0.,1.);
    float z=dot(v*s-k,r.d);
    if(z<.01||z>depth)return 0.;
    float3 x=k+r.d*z-v*s;
    float h=dot(x,x)/(w*w);
    return exp(-h)+.12*exp(-.043*h)+.012*exp(-.0026*h);
}
float3 wires(Ray r,constant Shot &s,float depth){
    float3 c=0;
    for(int i=0;i<4;i++){
        float3 a=s.nodes[i<2?0:3].xyz,b=s.nodes[1+i%2].xyz;
        float3 prev=a;
        float f;
        for(int j=1;j<=24;j++){
            float x=j/24.;
            float3 q=mix(a,b,x)+float3(0,1.12,.16)*sin(PI*x);
            float h=beam(r,prev,q,.007,depth,f);
            float u=x+(f-1)/24.;
            float head=line(repeatD(u-s.t*.24,1.),.04);
            c+=(i==0?jade:i==1?float3(1,.64,.28):ice)*h*(.85+head*3.);
            prev=q;
        }
    }
    float k;
    c+=jade*.22*s.actor.x*beam(r,float3(0,1.55,1.35),s.nodes[0].xyz,.005,depth,k);
    return c;
}
void oval(Ray r,float3 center,float3 size,float3 tint,thread Hit &hit){
    float3 o=(r.o-center)/size,d=r.d/size;
    float a=dot(d,d),b=dot(o,d),h=b*b-a*(dot(o,o)-1.);
    if(h<0)return;
    float z=(-b-sqrt(h))/a;
    if(z<=0||z>=hit.z)return;
    float3 n=normalize((o+z*d)/size);
    float rim=pow(1.-abs(dot(n,r.d)),3.);
    hit={z,tint*(.06+.28*saturate(-n.x))+.098*ice*rim};
}
// Elliptic bones with a continuous tapered capsule envelope. Occlusion
// and grazing light are evaluated in the same ray space as the specimen.
void limb(Ray r,float3 a,float3 b,float ra,float rb,bool skin,thread Hit &h){
    float3 v=b-a,w=r.o-a;
    float3 u=v-dot(v,r.d)*r.d;
    float f=saturate(dot(w,u)/max(.000001,dot(u,u)));
    float rad=mix(ra,rb,f);
    float z=dot(v*f-w,r.d);
    float3 p=w+z*r.d-v*f;
    float delta=rad*rad-dot(p,p);
    if(delta<0||z<0)return;
    z-=sqrt(delta);
    if(z>=h.z)return;
    float3 n=normalize(p-r.d*sqrt(delta));
    float rim=pow(1.-abs(dot(n,r.d)),2.);
    float k=saturate(dot(n,normalize(float3(-1,1,-.4))));
    float3 tint=skin?float3(.22,.115,.081):float3(.013,.021,.032);
    float fill=saturate(dot(n,normalize(float3(.14,.74,-.55))));
    h={z,tint*(.06+k*.38)+ice*(.052*rim+.028*k)+jade*fill*(skin?.094:.016)};
}
void engineer(Ray r,constant Shot &s,thread Hit &hit){
    float3 wrist=s.nodes[0].xyz+float3(-.48,-.93,.37);
    if(s.actor.w>.01){
        float3 ink=float3(.024,.036,.054);
        float3 base=float3(-1.12,0,4.26);
        oval(r,base+float3(.04,.54,0),float3(.54,1.36,.33),ink,hit);
        limb(r,base+float3(0,1.73,0),base+float3(.03,2.17,-.04),.205,.16,true,hit);
        oval(r,base+float3(.07,2.24,-.06),float3(.247,.341,.272),float3(.08,.045,.037),hit);
        oval(r,base+float3(.04,2.36,.024),float3(.263,.269,.284),ink,hit);
        oval(r,base+float3(.175,2.21,-.29),float3(.052,.082,.084),float3(.078,.053,.039),hit);
        oval(r,base+float3(.265,2.22,.01),float3(.051,.086,.048),float3(.06,.032,.023),hit);
        limb(r,base+float3(-.41,1.66,.06),base+float3(.39,1.63,-.1),.233,.245,false,hit);
        limb(r,base+float3(-.44,1.66,.06),base+float3(-.56,.87,-.07),.179,.144,false,hit);
        limb(r,base+float3(-.56,.87,-.07),base+float3(-.55,.27,-.3),.144,.104,false,hit);
        float3 elbow=base+float3(.57,.98,-.24);
        limb(r,base+float3(.41,1.65,-.1),elbow,.19,.14,false,hit);
        limb(r,elbow,wrist,.14,.095,false,hit);
    }
    if(s.light.x>.001){
        float3 a=s.nodes[0].xyz+float3(-.6,-.83,.21)*(1.-s.light.x);
        float reach=dot(a-r.o,r.d);
        if(length(r.o+reach*r.d-a)>1.75)return;
        if(s.actor.w<.01)limb(r,a+float3(-.96,-1.42,1.1),a+float3(-.48,-.93,.37),.16,.096,false,hit);
        limb(r,a+float3(-.48,-.93,.37),a+float3(-.23,-.79,.08),.089,.132,true,hit);
        oval(r,a+float3(-.22,-.805,.035),float3(.224,.118,.187),float3(.15,.085,.059),hit);
        // Supinated palm. Curl the four fingers successively under the spire.
        for(int j=0;j<4;j++){
            float z=-.157+.091*j;
            float3 root=a+float3(-.14,-.806+.022*j,z);
            float3 knuckle=root+float3(.164-.013*j,.063,.002);
            float3 joint=knuckle+float3(.092-.008*j,.091-.013*j,.012);
            float3 tip=joint+float3(.038,.09-.011*j,.019);
            limb(r,root,knuckle,.054,.046,true,hit);
            limb(r,knuckle,joint,.046,.04,true,hit);
            limb(r,joint,tip,.04,.035,true,hit);
        }
        float3 root=a+float3(-.33,-.77,.151);
        float3 joint=a+float3(-.303,-.605,.192);
        limb(r,root,joint,.078,.058,true,hit);
        limb(r,joint,a+float3(-.188,-.5,.11),.058,.046,true,hit);
    }
}
float3 world(Ray r,constant Shot &s){
    float t=s.t;
    Hit h={100,gallery(r,t)};
    engineer(r,s,h);
    for(int i=0;i<4;i++)jewel(r,s.nodes[i].xyz,t,i,i==0?s.actor.y:0.,s.actor.z,h);
    if(r.d.y<0){
        float z=-r.o.y/r.d.y;
        if(z<h.z){
            float3 p=r.o+r.d*z;
            float noise=rand1(floor(p.xz*340.));
            Ray mirror={p,normalize(float3(r.d.x,-r.d.y+.009*noise,r.d.z))};
            Hit ref={100,gallery(mirror,t)};
            for(int i=0;i<4;i++)jewel(mirror,s.nodes[i].xyz,t,i,i==0?s.actor.y:0.,0.,ref);
            float3 floorColor=ref.rgb*(.079+.42*pow(1.+r.d.y,5.))+desk(p,s);
            float extent=max(abs(p.x)-4.9,abs(p.z+.5)-4.35);
            float3 below=mix(gallery(r,t)*.25,ice*.017,saturate(-r.d.y*2.));
            floorColor+=ice*.27*line(extent,.014);
            h={z,mix(floorColor,below,smoothstep(.0,.02,extent))};
        }
    }
    float3 c=h.rgb+wires(r,s,h.z);
    // Soft falloff of the wall key in the air behind the mesh.
    c+=ice*.034*line(r.d.y-.09,.23)*smoothstep(2.,10.,h.z);
    if(s.actor.w>0)c+=ice*.093*line(r.d.x+.035,.29)*line(r.d.y,.32)*smoothstep(14.,18.,h.z);
    if(s.light.y>.5){
        // Optical sections in world space. Each mark is etched at a different
        // depth. The fixed viewing station is (0,2.1,7), 1.1 sensor heights.
        for(int j=0;j<7;j++){
            float z=-2.4+j*.9, k=(z-r.o.z)/r.d.z;
            if(k<0||k>h.z)continue;
            float3 p=r.o+k*r.d;
            float a=(7.-z)/1.1;
            float2 v=(p.xy-float2(0,2.1))/a-float2(-.35167,.166-.081*j);
            float plate=(1.-smoothstep(.037,.043,abs(v.y)))*(1.-smoothstep(.01,.15,abs(v.x)));
            c+=ice*plate*(.07+.24*line(abs(v.y)-.036,.001))+jade*line(v.x,.0025)*(1.-smoothstep(.039,.041,abs(v.y)))*2.;
        }
    }
    return c;
}
kernel void trace(constant Shot &s [[buffer(0)]],device float4 *image [[buffer(1)]],uint2 gid [[thread_position_in_grid]]){
    float2 seed=float2(gid)+s.sample*133.7;
    float2 uv=(float2(gid)+float2(rand1(seed),rand1(seed+24.))-.5*float2(s.w,s.h))/s.h;
    uv.y=-uv.y;
    float3 eye=s.eye.xyz,aim=s.target.xyz;
    float3 f=normalize(aim-eye),right=normalize(cross(f,float3(0,1,0))),up=cross(right,f);
    float3 focus=eye+(f+(uv.x*right+uv.y*up)/s.eye.w)*distance(eye,aim);
    float2 disk=rot(float2(s.target.w*sqrt(rand1(seed+53)),0),6.283*rand1(seed+3.));
    eye+=disk.x*right+disk.y*up;
    float3 c=world({eye,normalize(focus-eye)},s);
    uint i=gid.x+gid.y*s.w;
    image[i]=float4(c,1)+(s.sample>0?image[i]:float4(0));
}
kernel void finish(constant Shot &s [[buffer(0)]],device float4 *image [[buffer(1)]],device uchar4 *rgb [[buffer(2)]],uint2 gid [[thread_position_in_grid]]){
    uint i=gid.x+gid.y*s.w;
    float2 uv=float2(gid)/float2(s.w,s.h)-.5;
    float3 c=image[i].xyz/s.sample;
    float3 glow=0;
    for(int j=0;j<72;j++){
        float2 d=rot(float2(.044*s.h*sq((j+.5)/72.),0),2.39996*j);
        int2 q=clamp(int2(float2(gid)+d),int2(0),int2(s.w-1,s.h-1));
        glow+=max(float3(0),image[q.y*s.w+q.x].xyz/s.sample-.26);
    }
    c=(c+glow*(.002+.008*s.actor.z))*(1.02-1.25*dot(uv,uv));
    c=pow(max(float3(0),1.-exp(-c)),float3(.54));
    c+=(rand1(float2(gid)+s.t)-.5)*.013;
    rgb[i]=uchar4(uchar3(255.*saturate(c)),255);
}
