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


 vec2 sun=vec2(.22,.21)+m*.22;
 float r=length(p-sun);
 glow=tint*(.11+.22*uv.y)+mix(tint.bgr,vec3(1.),.7)*(.76*(1.-smoothstep(.087,.089,r))+.42*exp(-r*8.));
 for(int i=0;i<8;i++){
  float z=float(i)/7.;
  float x=(p.x+m.x*z*.26)*(1.5+z)+t*(.038+.04*z);
  float ridge=.07-.51*z+.105*sin(x*2.4+z*8.)+.11*(noise(vec2(x*3.,z*14.))-.5)+.008*sin(28.*x);
  float d=ridge-p.y;
  vec3 hue=mix(tint.bgr,tint,.32+z*.68);
  glow=mix(glow,hue*((1.-z)*.44+.085+.26*exp(-max(0.,d)*27.)),smoothstep(-.002,.002,d));
 }
 float grain=(hash(gl_FragCoord.xy)-.5)*.025;
 vec3 dark=base+glow*amount;
 vec3 light=base-(vec3(1.)-clamp(tint*.78+glow*.25,0.,1.))*dot(glow,vec3(.47))*amount;
 outColor=vec4(mix(dark,light,smoothstep(.35,.7,base.g))+grain,1.);
}`;

export default function SaltFlats(props: LightSurfaceProps) {
  return <LightSurface {...props} fragment={fragment} />;
}
