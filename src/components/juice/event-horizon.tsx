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

 vec2 q=p-m*.56;
 float r=max(.001,length(q)),a=atan(q.y,q.x);
 vec2 stars=q*(1.+.036/(r*r))*86.;
 float star=pow(hash(floor(stars)),26.)*exp(-28.*dot(fract(stars)-.5,fract(stars)-.5));
 float bend=.105/(r+.08);
 vec2 disk=vec2(q.x,q.y*3.4+.43*q.x-.25*sin(2.*a)*bend);
 float streak=noise(vec2(length(disk)*96.,sin(a-t*.64)*3.+t));
 float gas=exp(-abs(length(disk)-.35)*7.)*(.35+streak)*(.7+.4*sin(a+t));
 glow=star+gas*mix(tint,tint.bgr,.5+.5*cos(a))+.65*tint*exp(-16.*abs(r-.19));
 glow+=vec3(1.)*exp(-200.*abs(r-.18));
 glow*=smoothstep(.167,.183,r);

 float grain=(hash(gl_FragCoord.xy)-.5)*.025;
 vec3 dark=base+glow*amount;
 vec3 light=base-(vec3(1.)-clamp(tint*.78+glow*.25,0.,1.))*dot(glow,vec3(.47))*amount;
 outColor=vec4(mix(dark,light,smoothstep(.35,.7,base.g))+grain,1.);
}`;

export default function EventHorizon(props: LightSurfaceProps) {
  return <LightSurface {...props} fragment={fragment} />;
}
