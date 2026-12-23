'use client';
import { useEffect, useRef, type ComponentProps } from 'react';
import { createPixelShader, toRgb, type PixelShader } from '@/lib/pixel-shader';
import { useOnscreenFrame } from '@/hooks/use-onscreen-frame';

export interface JuicePourProps extends ComponentProps<'div'> {
  /** Color in the shadows of the folds. */
  deep?: string;
  /** Body color of the liquid. */
  juice?: string;
  /** Color on the crests and along the surface. */
  shine?: string;
  /** How full the container is, from 0 to 1. Above 1 covers it completely. */
  fill?: number;
  /** Height of the waves on the surface. */
  swell?: number;
  /** How thick the liquid looks. Higher values pack in more folds. */
  folds?: number;
  /** Strength of the wet highlights. */
  gloss?: number;
  /** Direction the light comes from, in degrees. */
  lightAngle?: number;
  speed?: number;
  /** Rising bubbles, from 0 to 1. */
  fizz?: number;
  /** Lets the pointer push the liquid around. */
  interactive?: boolean;
  paused?: boolean;
}

const fragment = `
uniform float time,level,swell,folds,gloss,angle,fizz,tilt,push;
uniform vec2 cursor;
uniform vec3 deep,juice,shine;
float hash(vec2 p){
 vec3 q=fract(p.xyx*.1031);
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float body(vec2 p){
 vec2 q=p*folds;
 q+=.95*vec2(noise(q*.8+vec2(time*.13,4.)),noise(q*.8+vec2(9.,-time*.11)));
 q+=.34*vec2(noise(q*1.7-time*.09),noise(q.yx*1.7+3.+time*.07));
 float away=length(p-cursor);
 q+=(p-cursor)*push*1.5*exp(-away*away*9.);
 float ridge=.5+.5*sin(q.x*2.3+q.y*1.35+3.1*noise(q*.75+2.));
 // Rounding only the crests leaves tight creases between the folds, like thick syrup.
 return 1.-pow(1.-ridge,1.7)-.12*noise(q*2.4+time*.1);
}
void main(){
 float unit=min(uSize.x,uSize.y*1.35);
 vec2 at=gl_FragCoord.xy/uDpr;
 vec2 p=(at-.5*uSize)/unit;
 float wave=swell*.028*(sin(p.x*5.2+time*.9)+.55*sin(p.x*9.7-time*1.25+1.)+.3*sin(p.x*17.+time*1.7));
 float bump=push*.075*exp(-pow((p.x-cursor.x)*4.2,2.));
 float top=(level-.5)*uSize.y/unit+wave+bump+tilt*p.x;
 float under=top-p.y;
 float edge=1.2/unit;
 float inside=smoothstep(-edge,edge,under);
 if(inside<=0.){outColor=vec4(0.);return;}

 float e=.006;
 float h=body(p);
 vec2 slope=vec2(body(p+vec2(e,0.))-h,body(p+vec2(0.,e))-h)/e;
 vec3 n=normalize(vec3(-slope*.4/sqrt(folds),1.));
 float a=radians(angle);
 vec3 l=normalize(vec3(cos(a),sin(a),.72));
 float lit=dot(n,l)*.5+.5;
 float mirror=max(dot(reflect(-l,n),vec3(0.,0.,1.)),0.);
 float wet=pow(mirror,70.)*1.25+pow(mirror,9.)*.28;
 float sink=smoothstep(0.,1.3,under);
 vec3 color=mix(deep,juice,smoothstep(.2,.92,h*.5+lit*.58-sink*.2));
 color=mix(color,shine,smoothstep(.98,1.36,lit*.86+h*.52)*.8);
 color+=(shine*.6+.3)*wet*gloss*(.3+.7*h);
 color=mix(color,deep,.42*pow(1.-n.z,1.6));

 // Bubbles sit in a loose grid. Each column climbs at its own pace.
 if(fizz>0.){
  for(int i=0;i<2;i++){
   float size=i==0?9.:17.;
   vec2 g=p*size;
   float lane=floor(g.x);
   g.y-=time*(.22+.42*hash(vec2(lane,float(i))));
   vec2 id=vec2(lane,floor(g.y));
   float pick=hash(id+float(i)*31.);
   vec2 o=fract(g)-.5-.26*(vec2(hash(id+3.),hash(id+7.))-.5);
   float r=.07+.17*hash(id+11.);
   float d=length(o)-r;
   float on=step(1.-fizz*.34,pick)*smoothstep(.04,.2,under);
   float px=size/unit;
   float ring=smoothstep(px*1.6,0.,abs(d))*.5+smoothstep(r*.42,0.,length(o-r*vec2(-.36,.42)))*.75;
   color=mix(color,color*1.12+.03,on*smoothstep(px,-px,d)*.5);
   color+=shine*ring*on*.62;
  }
 }
 // The lip of the liquid: a bright line, then a thin shadow beneath it.
 color=mix(color,deep,.45*exp(-pow((under-.034)*46.,2.)));
 color=mix(color,shine,.9*exp(-under*unit*.22));
 color+=(hash(at+fract(time))-.5)*.035;
 outColor=vec4(clamp(color,0.,1.)*inside,inside);
}`;

type Rgb = [number, number, number];

export default function JuicePour({
  deep = '#3a0312',
  juice = 'var(--primary, #ff4a2b)',
  shine = '#ffd79a',
  fill = 0.8,
  swell = 1,
  folds = 2,
  gloss = 0.7,
  lightAngle = 120,
  speed = 1,
  fizz = 0.5,
  interactive = true,
  paused = false,
  style,
  children,
  onPointerMove,
  onPointerLeave,
  ...props
}: JuicePourProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const shader = useRef<PixelShader | null>(null);
  const tank = useRef({
    time: 6, level: 0, rise: 0, tilt: 0, sway: 0, push: 0, over: false,
    x: 0, y: 0, tx: 0, ty: 0, colors: null as Rgb[] | null
  });

  const wake = useOnscreenFrame(canvas, (_, dt, still) => {
    const gpu = shader.current;
    const element = canvas.current;
    if (!gpu || !element) return false;
    const s = tank.current;
    const css = getComputedStyle(element);
    const goal = [css.outlineColor, css.color, css.textDecorationColor].map(toRgb);
    const jump = still || paused || !s.colors;
    s.colors ??= goal.map(c => [...c] as Rgb);
    const blend = jump ? 1 : 1 - Math.exp(-4.5 * dt);
    s.colors.forEach((c, i) => c.forEach((v, k) => (c[k] = v + (goal[i][k] - v) * blend)));

    if (still || paused) {
      s.level = fill;
      s.rise = s.tilt = s.sway = s.push = 0;
    } else {
      s.time += dt * speed;
      // The level and the tilt are two springs, so a new fill overshoots and the surface rocks.
      s.rise += ((fill - s.level) * 26 - s.rise * 5.2) * dt;
      s.level += s.rise * dt;
      s.sway += (-s.tilt * 30 - s.sway * 1.7) * dt;
      s.tilt += s.sway * dt;
      const follow = 1 - Math.exp(-7 * dt);
      const before = s.x;
      s.x += (s.tx - s.x) * follow;
      s.y += (s.ty - s.y) * follow;
      s.sway += Math.max(-1.1, Math.min(1.1, (s.x - before) * 1.5));
      s.push += ((s.over && interactive ? 1 : 0) - s.push) * (1 - Math.exp(-4 * dt));
    }
    gpu.draw(
      {
        time: s.time, level: s.level, swell, folds: Math.max(0.2, folds), gloss, angle: lightAngle, fizz,
        tilt: Math.max(-0.22, Math.min(0.22, s.tilt)), push: s.push, cursor: [s.x, s.y],
        deep: s.colors[0], juice: s.colors[1], shine: s.colors[2]
      },
      Math.min(1.5, 1300 / Math.max(1, element.clientWidth))
    );
    return !paused && !still;
  });

  useEffect(() => {
    const gpu = createPixelShader(canvas.current!, fragment, wake);
    shader.current = gpu;
    if (gpu) wake();
    // Without WebGL 2 the liquid becomes a flat fill, so text on top stays readable.
    else canvas.current!.style.backgroundColor = 'currentColor';
    return () => {
      gpu?.dispose();
      shader.current = null;
    };
  }, [wake]);

  return (
    <div
      {...props}
      style={{ position: 'relative', isolation: 'isolate', overflow: 'hidden', ...style }}
      onPointerMove={event => {
        const box = event.currentTarget.getBoundingClientRect();
        const unit = Math.min(box.width, box.height * 1.35);
        const s = tank.current;
        s.tx = (event.clientX - box.left - box.width / 2) / unit;
        s.ty = -(event.clientY - box.top - box.height / 2) / unit;
        if (!s.over) {
          s.x = s.tx;
          s.y = s.ty;
        }
        s.over = true;
        onPointerMove?.(event);
      }}
      onPointerLeave={event => {
        tank.current.over = false;
        onPointerLeave?.(event);
      }}
    >
      <canvas
        aria-hidden
        ref={canvas}
        style={{
          position: 'absolute', inset: 0, zIndex: -1, width: '100%', height: '100%', pointerEvents: 'none',
          color: juice, outlineColor: deep, textDecorationColor: shine
        }}
      />
      {children}
    </div>
  );
}
