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
void main(){
 vec2 px=gl_FragCoord.xy/uDpr;
 vec2 uv=px/uSize;
 vec2 aspect=uSize/min(uSize.x,uSize.y);
 vec2 p=(uv-.5)*aspect*scale;
 vec2 m=(cursor-.5)*aspect*scale;
 float t=time;
 float tall=uSize.y*uDpr;
 vec3 warm=tint.brg,glow=vec3(0.);

 vec2 q=(uv-.5)*scale;
 q.y+=.19;
 // The crest sways around the middle instead of drifting out of view.
 q.y-=.26*sin(q.x*4.2+1.3+.85*sin(t*.21))+.29*q.x*cos(t*.13)+.16*m.y*exp(-3.*abs(p.x-m.x));
 q.x+=.07*sin(t*.36+q.y*5.)+.06*m.x;
 float near=exp(-pow(length(p-m)*2.6,2.));
 for(int i=0;i<8;i++){
  float f=float(i)/7.;
  float d=q.y+.2*f+.11*cos(q.x*7.+t*.45+f*2.8)+.11*sin(f*4.+q.x*3.-t*.24);
  // Dividing by the slope gives the true distance to the fold, so steep parts stay as crisp as flat ones.
  float n=abs(d)/max(length(vec2(dFdx(d),dFdy(d))),1e-6)/tall;
  float line=exp(-n*mix(620.,190.,f));
  float bloom=exp(-n*mix(58.,30.,f));
  float under=1.-smoothstep(-.006,.006,d);
  float veil=exp(-abs(d)*11.)*under;
  // Fine threads that follow the fold, like light through silk.
  float silk=.8+.2*sin(d*210.+sin(q.x*8.+f*5.+t*.2)*2.4)*exp(-abs(d)*16.);
  // A pulse of light runs along each crest at its own pace.
  float run=pow(.5+.5*sin(q.x*3.1-t*(.75+.3*f)+f*4.7),18.);
  float hue=.5+.5*sin(4.*q.x+f*3.+t*.25);
  vec3 color=mix(tint,warm,.08+.9*hue);
  vec3 split=mix(tint.bgr,warm,1.-hue);
  glow+=(color*(.33*veil*silk+.2*bloom)+mix(color,vec3(1.),.42)*line*(.5+1.15*run)*(1.+near*.9)+split*bloom*run*.24)*(1.-f*.5);
 }
 glow+=mix(tint,warm,.25)*.16*exp(-abs(q.y)*4.);
 // Specks of light drift up off the folds.
 for(int i=0;i<2;i++){
  float size=i==0?46.:74.;
  vec2 g=px/size; g.y-=t*(.16+.1*float(i)); g.x+=.25*sin(t*.3+floor(g.y)*1.7);
  vec2 id=floor(g),o=fract(g)-.5-.6*(vec2(hash(id+3.),hash(id+7.))-.5);
  float on=step(.78,hash(id+float(i)*19.))*(.35+.65*sin(t*1.3+hash(id)*40.));
  glow+=mix(tint,warm,hash(id+5.))*max(on,0.)*smoothstep(.034,.0,length(o))*.85*exp(-pow((q.y-.08)*4.2,2.));
 }
 glow=1.-exp(-glow*1.12);

 float grain=(hash(gl_FragCoord.xy)-.5)*.022;
 vec3 dark=base+glow*amount;
 vec3 light=base-(vec3(1.)-clamp(tint*.78+glow*.25,0.,1.))*dot(glow,vec3(.47))*amount;
 outColor=vec4(mix(dark,light,smoothstep(.35,.7,base.g))+grain,1.);
}`;

export default function SpectralFold(props: LightSurfaceProps) {
  return <LightSurface detail={2200} {...props} fragment={fragment} />;
}
