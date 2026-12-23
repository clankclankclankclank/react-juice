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


 vec2 q=p-.55*m;
 float r=max(length(q),.001),a=atan(q.y,q.x)/6.2831853+.5;
 float lane=a*112.;
 float seed=hash(vec2(floor(lane),4.));
 float depth=1./(r+.025)+t*(2.2+seed*4.);
 float run=fract(depth*.18+seed*23.);
 float d=abs(fract(lane)-.5);
 float flare=pow(run,7.)*smoothstep(.04,.33,r);
 glow=mix(tint,tint.gbr,seed*.78)*(.04+.14/(1.+d*16.)+flare*(3.*exp(-d*18.)+.42));
 glow+=tint*.52*exp(-r*7.)+vec3(.6)*exp(-r*52.);
 float grain=(hash(gl_FragCoord.xy)-.5)*.025;
 vec3 dark=base+glow*amount;
 vec3 light=base-(vec3(1.)-clamp(tint*.78+glow*.25,0.,1.))*dot(glow,vec3(.47))*amount;
 outColor=vec4(mix(dark,light,smoothstep(.35,.7,base.g))+grain,1.);
}`;

export default function VectorRush(props: LightSurfaceProps) {
  return <LightSurface {...props} fragment={fragment} />;
}
