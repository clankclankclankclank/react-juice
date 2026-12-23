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


 vec2 q=p*2.1;
 q+=.53*vec2(noise(q+t*.16),noise(q.yx-t*.13));
 float h=.7*noise(q+t*.08)+.25*noise(q*2.35-t*.14)+.05*noise(q*6.+t*.23);
 h+=.4*exp(-9.*dot(p-m,p-m));
 float levels=h*24.;
 float w=max(.001,fwidth(levels));
 float d=abs(fract(levels+.5)-.5)/w;
 float major=abs(fract(levels*.2+.5)-.5)*5./w;
 vec3 hue=mix(tint,tint.brg,smoothstep(.24,.84,h));
 glow=hue*(.11+.21*h+.41*exp(-d*d*1.8)+.4*exp(-major*major*.35))+.1*exp(-major*.2);
 float grain=(hash(gl_FragCoord.xy)-.5)*.025;
 vec3 dark=base+glow*amount;
 vec3 light=base-(vec3(1.)-clamp(tint*.78+glow*.25,0.,1.))*dot(glow,vec3(.47))*amount;
 outColor=vec4(mix(dark,light,smoothstep(.35,.7,base.g))+grain,1.);
}`;

export default function ContourDrift(props: LightSurfaceProps) {
  return <LightSurface {...props} fragment={fragment} />;
}
