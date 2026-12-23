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

 vec2 q=p-m*.23;
 for(int i=0;i<22;i++){
  float z=float(i)/22.;
  float x=q.x+z*.5;
  float y=q.y+.36-.56*z-.14*sin(4.*x+t*.42)-.13*noise(vec2(x*5.-t*.2,z*2.));
  float strands=noise(vec2(x*36.+t,z*5.));
  float curtain=exp(-abs(y)*mix(28.,4.,smoothstep(-.02,.01,y)));
  glow+=mix(tint.gbr,tint,z)*curtain*(.036+.1*strands)*(1.-z);
 }
 vec2 grid=p*125.;
 glow+=pow(hash(floor(grid)),39.)*exp(-20.*length(fract(grid)-.5))*(.7+.3*sin(t+grid.x));

 float grain=(hash(gl_FragCoord.xy)-.5)*.025;
 vec3 dark=base+glow*amount;
 vec3 light=base-(vec3(1.)-clamp(tint*.78+glow*.25,0.,1.))*dot(glow,vec3(.47))*amount;
 outColor=vec4(mix(dark,light,smoothstep(.35,.7,base.g))+grain,1.);
}`;

export default function PolarVeil(props: LightSurfaceProps) {
  return <LightSurface {...props} fragment={fragment} />;
}
