'use client';
import LightSurface, { type LightSurfaceProps } from '@/lib/light-surface';

const fragment = `
uniform float time, scale, amount;
uniform vec2 cursor;
uniform vec3 tint, base;

float hash(vec2 p) {
  vec3 v = fract(p.xyx * vec3(.1031,.1030,.0973));
  v += dot(v, v.yzx + 33.33);
  return fract((v.x + v.y) * v.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float terrain(vec2 p, vec2 m) {
  vec2 q = p*scale*2.;
  float t = time*.14;
  q += vec2(.32*sin(q.y*1.9+t),.33*cos(q.x*2.3-t));
  float h = noise(q+vec2(t*.3,2.))*.58 + noise(q*2.15-t*.27)*.15;
  h += .035*noise(q*5.1+t*.34);
  return h + .54*exp(-10.*dot(p-m,p-m)*scale);
}
void main() {
  vec2 uv = gl_FragCoord.xy / (uSize * uDpr);
  vec2 aspect = uSize / min(uSize.x, uSize.y);
  vec2 p = (uv - .5) * aspect;
  vec2 m = (cursor - .5) * aspect;
  float day = smoothstep(.35,.8,base.g);
  // Sample towards the light for the shadow cast by each higher sheet.
  float h = terrain(p,m);
  float level = h*23.;
  float band = floor(level);
  float edge = max(fwidth(level),.001);
  float d = min(fract(level),1.-fract(level))/edge;
  vec2 light = vec2(-.006,.012)/scale;
  float shadow = smoothstep(.0,.9,terrain(p+light,m)*23.-band-1.);
  float slope = dot(normalize(vec3(dFdx(level),dFdy(level),.001)).xy,normalize(light));
  vec3 dark = mix(vec3(.016,.037,.072), tint*.22, day);
  vec3 middle = mix(tint,vec3(.025,.67,.58),.53);
  float z = smoothstep(.16,.91,band/23.);
  vec3 color = mix(dark,middle,smoothstep(.0,.68,z));
  color = mix(color,mix(vec3(.91,1.,.79),vec3(1.,.96,.72),day),smoothstep(.5,1.,z));
  color *= 1.-.39*shadow-.32*exp(-d*.65)*max(slope,0.);
  color += (.09-.18*slope)*exp(-d*d*1.7) + .018*sin(band*4.);
  color = mix(color,vec3(.95,.98,.91),day*.26);
  float grain = hash(gl_FragCoord.xy) - .5;
  outColor = vec4(mix(base, color + grain * .032, amount), 1.);
}
`;

export default function TopographicField(props: LightSurfaceProps) {
  return <LightSurface {...props} fragment={fragment} />;
}
