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
// Distance to a pair of intersecting wave fronts.
vec2 waves(vec2 p, float t) {
  vec2 q = p;
  for (int i=0; i<4; ++i) {
    float k = float(i);
    q += .52*sin(q.yx*1.37 + vec2(.81,-.76)*t + k*1.92);
    q = mat2(.8,.6,-.6,.8)*q;
  }
  return sin(q + .48*sin(p.yx+t));
}
void main() {
  vec2 uv = gl_FragCoord.xy / (uSize * uDpr);
  vec2 aspect = uSize / min(uSize.x, uSize.y);
  vec2 p = (uv - .5) * aspect;
  vec2 m = (cursor - .5) * aspect;
  float day = smoothstep(.35,.8,base.g);
  float r = length(p-m);
  vec2 q = (p+.045*(p-m)*sin(r*27.-time*2.1)/(r+.075)*exp(-r*3.))*scale*8.;
  vec2 a = waves(q,time*.62);
  vec2 b = waves(q.yx*1.19+3.7,-time*.46);
  vec2 focus = a + .42*b;
  vec2 dist = abs(focus);
  vec2 line = .004/(.004+dist*dist);
  vec2 bloom = .11/(.11+dist*dist);
  float caustic = line.x*.45 + line.y*.34 + line.x*line.y*.82;
  float depth = clamp(.52+.52*p.y-.23*p.x+.13*(b.x+a.y),0.,1.);
  vec3 sea = mix(tint,vec3(.0,.78,.82),.42);
  vec3 color = mix(vec3(.004,.026,.105),sea,depth*depth);
  color += sea*dot(bloom,vec2(.24)) + vec3(.59,1.,.94)*caustic*(.48+depth);
  color += vec3(.36,.08,.03)*exp(-abs(focus.x+.09)*21.)*depth;
  color = mix(color,mix(vec3(.89,1.,.97),sea,.68-.4*depth)+caustic*.65,day);
  float grain = hash(gl_FragCoord.xy) - .5;
  outColor = vec4(mix(base, color + grain * .032, amount), 1.);
}
`;

export default function GlassCaustics(props: LightSurfaceProps) {
  return <LightSurface {...props} fragment={fragment} />;
}
