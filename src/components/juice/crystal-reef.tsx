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

 vec2 q=p*5.+.45*sin(p.yx*4.+t*.32);
 q+=1.8*(p-m)*exp(-3.*length(p-m));
 float first=9.,second=9.,hue=0.;
 for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
  vec2 cell=floor(q)+vec2(x,y);
  float seed=hash(cell);
  vec2 delta=cell+.5+.39*sin(t*.6+vec2(seed,hash(cell+19.))*6.28)-q;
  float d=length(delta);
  if(d<first){second=first;first=d;hue=seed;}else second=min(second,d);
 }
 float gap=second-first;
 vec3 gem=mix(tint,tint.gbr,hue*.68);
 glow=gem*(.07+.46*first*first+.31*exp(-gap*8.))+.46*exp(-gap*68.)+gem*.32*pow(noise(q*2.+t*.24),4.);

 float grain=(hash(gl_FragCoord.xy)-.5)*.025;
 vec3 dark=base+glow*amount;
 vec3 light=base-(vec3(1.)-clamp(tint*.78+glow*.25,0.,1.))*dot(glow,vec3(.47))*amount;
 outColor=vec4(mix(dark,light,smoothstep(.35,.7,base.g))+grain,1.);
}`;

export default function CrystalReef(props: LightSurfaceProps) {
  return <LightSurface {...props} fragment={fragment} />;
}
