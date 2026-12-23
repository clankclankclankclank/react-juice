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


 glow=tint*(.08+.15*noise(p*3.+t*.13));
 for(int i=1;i<=22;i++){
  float f=float(i),z=hash(vec2(f,1.)),radius=.036+z*z*.14;
  vec2 center=vec2((hash(vec2(f,3.))-.5)*aspect.x*scale, (fract(f*.618+t*.028*(.5+z))-.5)*(aspect.y*scale+.5));
  center.x+=.08*sin(t*.52+f);
  vec2 q=p-center;
  q-=.15*(center-m)*exp(-4.*length(center-m));
  float d=length(q)/radius;
  vec3 hue=mix(tint,tint.brg,z);
  float rim=exp(-abs(d-.95)*(14.+z*38.));
  vec2 refraction=q/radius;
  float glint=exp(-18.*length(refraction-vec2(-.38,.61)));
  glow=mix(glow,glow*.58+hue*(.05+.32*d*d),1.-smoothstep(.88,1.,d));
  glow+=hue*rim*(.28+.31*abs(refraction.y))+vec3(1.)*glint;
 }
 float grain=(hash(gl_FragCoord.xy)-.5)*.025;
 vec3 dark=base+glow*amount;
 vec3 light=base-(vec3(1.)-clamp(tint*.78+glow*.25,0.,1.))*dot(glow,vec3(.47))*amount;
 outColor=vec4(mix(dark,light,smoothstep(.35,.7,base.g))+grain,1.);
}`;

export default function VelvetOrbs(props: LightSurfaceProps) {
  return <LightSurface {...props} fragment={fragment} />;
}
