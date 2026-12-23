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

 vec2 q=p*3.;
 float r=length(p-m);
 q+=1.1*(p-m)*sin(13.*r-t)*exp(-r*3.);
 for(int i=1;i<=5;i++){
  float f=float(i);
  q+=.78*sin(q.yx*1.38+vec2(.36,-.51)*t+f*1.91)/sqrt(f);
  q=mat2(.8,.6,-.6,.8)*q;
 }
 float v=sin(q.x+.7*cos(q.y+t*.32));
 float rim=pow(1.-abs(v),8.);
 glow=tint*(.05+.58*pow(.5+.5*v,3.))+vec3(.82,.88,1.)*rim+.34*tint.bgr*exp(-16.*abs(v+.62));

 float grain=(hash(gl_FragCoord.xy)-.5)*.025;
 vec3 dark=base+glow*amount;
 vec3 light=base-(vec3(1.)-clamp(tint*.78+glow*.25,0.,1.))*dot(glow,vec3(.47))*amount;
 outColor=vec4(mix(dark,light,smoothstep(.35,.7,base.g))+grain,1.);
}`;

export default function MercuryBath(props: LightSurfaceProps) {
  return <LightSurface {...props} fragment={fragment} />;
}
