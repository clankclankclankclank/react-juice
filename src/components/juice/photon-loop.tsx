'use client';
import LightSurface, { type LightSurfaceProps } from '@/lib/light-surface';

const fragment = `
uniform float time,scale,amount;
uniform vec2 cursor;
uniform vec3 tint,base;
float hash(vec2 p){
 vec3 q=fract(p.xyx*.1031);
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
void main(){
 vec2 uv=gl_FragCoord.xy/(uSize*uDpr);
 vec2 aspect=uSize/min(uSize.x,uSize.y);
 vec2 p=(uv-.5)*aspect*scale;
 vec2 m=(cursor-.5)*aspect*scale;
 float t=time;
 vec3 glow=vec3(0.);


 p-=m*.45;
 float a=atan(p.y,p.x),r=length(p);
 for(int i=0;i<18;i++){
  float u=float(i)/18.;
  float twist=a*3.+t*.66+u*2.8;
  float d=r-.297-.081*cos(twist)-.028*sin(a*5.-t*.68+u*5.)-.036*u;
  float hot=.6+.4*cos(twist-a*2.);
  vec3 hue=mix(tint,tint.brg,.5+.5*sin(a*2.+u+t*.43));
  glow+=hue*hot*(.33*exp(-abs(d)*350.)+.055*exp(-abs(d)*42.));
 }
 glow+=tint*.1*exp(-abs(r-.31)*5.);
 float grain=(hash(gl_FragCoord.xy)-.5)*.025;
 vec3 dark=base+glow*amount;
 vec3 light=base-(vec3(1.)-clamp(tint*.78+glow*.25,0.,1.))*dot(glow,vec3(.47))*amount;
 outColor=vec4(mix(dark,light,smoothstep(.35,.7,base.g))+grain,1.);
}`;

export default function PhotonLoop(props: LightSurfaceProps) {
  return <LightSurface {...props} fragment={fragment} />;
}
