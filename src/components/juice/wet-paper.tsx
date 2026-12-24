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
 vec2 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float fbm(vec2 p){
 float sum=0.,a=.5;
 for(int i=0;i<5;i++){ sum+=a*noise(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; a*=.5; }
 return sum;
}
// Turns a color around the gray axis, so every pigment stays related to the first one.
vec3 turn(vec3 c,float a){
 vec3 k=vec3(.57735);
 return clamp(c*cos(a)+cross(k,c)*sin(a)+k*dot(k,c)*(1.-cos(a)),0.,1.);
}
void main(){
 vec2 px=gl_FragCoord.xy/uDpr;
 float unit=min(uSize.x,uSize.y);
 vec2 p=(px-.5*uSize)/unit*scale;
 vec2 room=.5*uSize/unit*scale;
 vec2 m=(cursor-.5)*uSize/unit*scale;
 float tooth=fbm(px*.34)*.65+noise(px*1.1)*.35;
 vec2 bend=vec2(fbm(p*2.6+3.),fbm(p*2.6+19.))-.5;
 vec2 fine=vec2(noise(p*17.),noise(p*17.+40.))-.5;
 vec3 soak=vec3(0.),glow=vec3(0.);
 // Full-strength pigment, however dark the color it was picked from.
 vec3 pure=tint/max(max(tint.r,tint.g),max(tint.b,.05));
 for(int i=0;i<11;i++){
  float f=float(i);
  float life=15.+9.*hash(vec2(f,2.));
  float age=time/life+f/11.+.05*hash(vec2(f,5.));
  float drop=floor(age); age=fract(age);
  vec2 seed=vec2(f*3.1,drop*1.7);
  // Each drop has its own part of the sheet, so they never all land in one place.
  vec2 c=vec2((mod(f*4.,11.)+hash(seed+1.))/11.-.5,hash(seed+9.)-.5)*2.*room*vec2(1.,.92);
  // Water runs out fast at first, then creeps.
  float r=(.13+.3*hash(seed+4.))*(1.-exp(-age*6.));
  vec2 q=p-c;
  // A wet finger drags the wash along with it.
  q-=(p-m)*.75*exp(-pow(length(p-m)*4.,2.));
  float d=length(q*vec2(1.,1.+.35*(hash(seed+6.)-.5))+bend*(.22+r*.8)+fine*.016);
  float wet=1.-smoothstep(.1,.5,age);
  float inside=1.-smoothstep(r-.008-.13*wet,r+.004+.02*wet,d);
  // Pigment is carried outward and piles up where the water stops.
  float rim=inside*(smoothstep(r-.03,r-.002,d)+.45*smoothstep(r-.11,r,d))*(1.-wet);
  float wash=inside*(.2+.34*fbm(p*3.4+f*5.)+.2*smoothstep(0.,r,d)*d/max(r,.01));
  float env=smoothstep(0.,.05,age)*(1.-smoothstep(.7,1.,age));
  float h=hash(seed+13.);
  vec3 ink=turn(pure,(h<.36?0.:h<.68?.5:h<.9?-.75:-1.7)+(hash(seed+17.)-.5)*.24);
  ink/=max(max(ink.r,ink.g),max(ink.b,.05));
  float load=(wash+rim*.5)*env*(.86+.28*tooth);
  soak+=(1.-ink*.97)*load;
  // On dark paper thin washes sink in and only the edges catch the light.
  glow+=pow(ink,vec3(1.55))*(wash*.62+rim*.75)*env;
 }
 vec3 light=base*exp(-soak*.95*amount)-(tooth-.5)*.022;
 vec3 dark=base+(1.-exp(-glow*1.35*amount))*(.84+.26*tooth);
 outColor=vec4(mix(dark,light,smoothstep(.35,.7,base.g)),1.);
}`;

/** Watercolor that blooms on wet paper, dries with a dark edge and makes room for the next drop. */
export default function WetPaper(props: LightSurfaceProps) {
  return <LightSurface detail={1500} {...props} fragment={fragment} />;
}
