import { useEffect, useRef } from 'react';
import { createPixelShader, type PixelShader } from '@/lib/pixel-shader';
import type { SceneName } from './data';
import { clamp, ease, useProgress } from './transport';

/** Every scene is a function of progress, so scrubbing backwards plays it backwards. */

const ECLIPSE = `
uniform float progress;
float hash(vec2 p){ vec3 q=fract(p.xyx*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y); }
float fbm(vec2 p){ float v=0.,a=.5; for(int i=0;i<5;i++){ v+=a*noise(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return v; }
void main(){
 vec2 at=gl_FragCoord.xy/uDpr;
 float unit=min(uSize.x*1.25,uSize.y);
 vec2 p=(at-uSize*vec2(.56,.57))/unit;
 float R=.225;
 float travel=(progress-.52)*2.35;
 vec2 off=vec2(travel,-travel*.34)*R*2.;
 float gap=length(off)/R;
 float total=1.-smoothstep(0.,.17,gap);
 float dim=1.-smoothstep(0.,2.05,gap);
 float r=length(p);
 float a=atan(p.y,p.x);

 // The sky loses its warmth long before it loses its light.
 float up=at.y/uSize.y;
 vec3 day=mix(vec3(.99,.54,.2),vec3(.72,.16,.2),smoothstep(0.,1.,up+.12*fbm(p*2.)));
 vec3 dusk=mix(vec3(.64,.2,.16),vec3(.13,.04,.14),smoothstep(-.1,.8,up));
 vec3 night=mix(vec3(.2,.075,.09),vec3(.012,.01,.03),smoothstep(0.,.55,up));
 vec3 color=mix(day,dusk,smoothstep(.0,.72,dim));
 color=mix(color,night,smoothstep(.62,1.,dim));
 color+=vec3(1.,.5,.2)*.34*exp(-r*3.1)*(1.-total);

 // Corona: long streamers near the equator, short plumes at the poles.
 float turn=a+progress*.35;
 vec2 ring=vec2(cos(turn),sin(turn));
 float ray=fbm(ring*3.4+vec2(r*1.1,-r*.7));
 float fine=fbm(ring*15.+r*2.2);
 float reach=.6+1.15*pow(abs(cos(turn-.3)),2.);
 float x=max(r/R-1.,0.);
 float corona=exp(-x*(3.1/reach))*(.35+1.5*pow(ray,1.7))*(.72+.6*fine);
 corona+=.95*exp(-x*13.);
 color+=vec3(1.,.93,.9)*corona*total*1.05;
 color+=vec3(1.,.27,.34)*exp(-pow((r/R-1.012)*75.,2.))*total*(.4+1.5*smoothstep(.52,.8,noise(ring*6.+4.)));

 float px=1.6/unit;
 float sun=smoothstep(px,-px,r-R);
 float moon=smoothstep(px,-px,length(p-off)-R*1.022);
 vec3 face=mix(vec3(1.,.98,.9),vec3(1.,.8,.46),smoothstep(.55,1.,r/R));
 color=mix(color,face,sun*(1.-moon));
 vec3 rock=mix(night*.55,vec3(.008,.006,.014),total);
 color=mix(color,rock,moon*max(sun,total));

 // The last bead of sunlight before and after totality.
 vec2 bead=-off/max(length(off),1e-4)*R;
 float flash=smoothstep(.02,.055,gap)*(1.-smoothstep(.07,.3,gap));
 float d=length(p-bead);
 color+=vec3(1.,.95,.86)*flash*(.0052/(d*d+.0011)+.05/(d+.035)*.42);
 float star=step(.9972,hash(floor(at/2.)))*hash(floor(at/2.)+9.);
 color+=star*total*smoothstep(R*1.7,R*3.2,r)*.75;
 color+=(hash(at+progress)-.5)*.022;
 outColor=vec4(color,1.);
}`;

function Eclipse() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const shader = useRef<PixelShader | null>(null);
  const progress = useRef(0);
  const draw = () => shader.current?.draw({ progress: progress.current }, 1.5);
  useEffect(() => {
    const gpu = createPixelShader(canvas.current!, ECLIPSE, draw);
    shader.current = gpu;
    draw();
    const resize = new ResizeObserver(draw);
    resize.observe(canvas.current!);
    return () => {
      resize.disconnect();
      gpu?.dispose();
      shader.current = null;
    };
  }, []);
  useProgress(p => {
    progress.current = p;
    draw();
  });
  return <canvas ref={canvas} className="ph-fill" aria-hidden />;
}

/** Routes on a 100 unit grid. `at` is when a line starts to draw, `stops` are positions along it. */
const ROUTES = [
  { color: '#ffffff', at: 0.03, path: 'M-60 330H420L640 110H1080L1290 320H1700', stops: [0.12, 0.27, 0.45, 0.6, 0.86] },
  { color: '#ffd21f', at: 0.13, path: 'M760 -60V60L560 260V330L620 390H1120L1570 -60', stops: [0.1, 0.44, 0.58, 0.8] },
  { color: '#ff5c3a', at: 0.22, path: 'M-60 60H280L510 290H930L1180 40V-60', stops: [0.14, 0.33, 0.5, 0.66, 0.84] },
  { color: '#5ff0b4', at: 0.31, path: 'M1700 250H1400L1200 50V-60', stops: [0.22, 0.56, 0.78] },
  { color: '#ff9fd6', at: 0.38, path: 'M330 -60V190L480 340H1010L1230 120H1700', stops: [0.1, 0.32, 0.46, 0.71, 0.9] }
];

function Tramlines() {
  const camera = useRef<SVGGElement>(null);
  const routes = useRef<(SVGPathElement | null)[]>([]);
  const trams = useRef<(SVGGElement | null)[]>([]);
  const stops = useRef<(SVGCircleElement | null)[][]>(ROUTES.map(() => []));
  useProgress(p => {
    const out = ease(p, 0.02, 0.62);
    camera.current!.setAttribute('transform', `translate(800 300) scale(${1.9 - 0.9 * out}) translate(${-(500 + 300 * out)} -300)`);
    ROUTES.forEach(({ at }, i) => {
      const drawn = ease(p, at, at + 0.4);
      const line = routes.current[i]!;
      line.style.strokeDashoffset = String(1 - drawn);
      stops.current[i].forEach((dot, n) => {
        const shown = ease(drawn, ROUTES[i].stops[n], ROUTES[i].stops[n] + 0.06);
        dot!.setAttribute('r', String(15 * shown));
      });
      const length = line.getTotalLength();
      const run = clamp(drawn * 0.995 - 0.34 * ease(p, 0.5, 1) * (i % 2 ? 1.5 : 1), 0.02, 0.98) * length;
      const here = line.getPointAtLength(run);
      const next = line.getPointAtLength(run + 1);
      const turn = (Math.atan2(next.y - here.y, next.x - here.x) * 180) / Math.PI;
      trams.current[i]!.setAttribute('transform', `translate(${here.x} ${here.y}) rotate(${turn})`);
    });
  });
  return (
    <svg className="ph-fill" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMin slice" aria-hidden>
      <g ref={camera}>
        {ROUTES.map(({ color, path }, i) => (
          <path key={color} ref={node => void (routes.current[i] = node)} d={path} pathLength={1} fill="none" stroke={color} strokeWidth={26} strokeDasharray="1 1" strokeLinejoin="round" />
        ))}
        {ROUTES.map(({ color, stops: list, path }, i) =>
          list.map((stop, n) => (
            <Stop key={color + stop} path={path} at={stop} hold={node => void (stops.current[i][n] = node)} />
          ))
        )}
        {ROUTES.map(({ color }, i) => (
          <g key={color} ref={node => void (trams.current[i] = node)}>
            <rect x={-46} y={-19} width={92} height={38} rx={19} fill="#0a1452" />
            <rect x={14} y={-11} width={22} height={22} rx={8} fill={color} />
          </g>
        ))}
      </g>
    </svg>
  );
}

function Stop({ path, at, hold }: { path: string; at: number; hold: (node: SVGCircleElement | null) => void }) {
  const dot = useRef<SVGCircleElement>(null);
  useEffect(() => {
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    line.setAttribute('d', path);
    const point = line.getPointAtLength(line.getTotalLength() * at);
    dot.current!.setAttribute('cx', String(point.x));
    dot.current!.setAttribute('cy', String(point.y));
  }, [path, at]);
  return (
    <circle
      ref={node => {
        dot.current = node;
        hold(node);
      }}
      r={0}
      fill="#1431d8"
      stroke="#fff"
      strokeWidth={9}
    />
  );
}

const DOUGH = [...'Good Loaf'];
/** Each letter proves at its own pace: first up, then out. */
function Dough() {
  const root = useRef<HTMLDivElement>(null);
  useProgress(p => {
    [...root.current!.children].forEach((node, i) => {
      const letter = node as HTMLElement;
      const start = 0.05 + ((i * 5) % 9) * 0.035;
      const up = ease(p, start, start + 0.42);
      const outward = ease(p, start + 0.14, start + 0.58);
      const settle = Math.sin(clamp((p - start - 0.4) / 0.35) * Math.PI) * 0.045;
      letter.style.fontVariationSettings = `"wdth" ${50 + outward * 66}, "wght" ${100 + outward * 800}`;
      letter.style.transform = `scaleY(${0.16 + up * 1.5 + settle})`;
    });
  });
  return (
    <div ref={root} className="ph-dough" aria-hidden>
      {DOUGH.map((letter, i) => <span key={i} data-space={letter === ' ' || undefined}>{letter}</span>)}
    </div>
  );
}

const BIRDS = 5200;
/** Three fixed random numbers per bird, the same on every visit. */
const SEEDS = (() => {
  const seeds = new Float32Array(BIRDS * 3);
  let state = 7;
  for (let i = 0; i < seeds.length; i++) seeds[i] = (state = (state * 48271) % 2147483647) / 2147483647;
  return seeds;
})();

/** A flock without memory: any moment can be drawn on its own, in either direction. */
function Flock() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const progress = useRef(0);
  const draw = () => {
    const node = canvas.current;
    const context = node?.getContext('2d');
    if (!node || !context) return;
    const dpr = Math.min(devicePixelRatio, 2);
    const width = node.clientWidth;
    const height = node.clientHeight;
    if (node.width !== Math.round(width * dpr) || node.height !== Math.round(height * dpr)) {
      node.width = Math.round(width * dpr);
      node.height = Math.round(height * dpr);
    }
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, width, height);
    const t = 1.2 + progress.current * 5.2;
    const rx = Math.min(width * 0.36, height * 1.15);
    const ry = height * 0.36;
    const spot: [number, number] = [0, 0];
    const place = (i: number, time: number) => {
      const along = SEEDS[i * 3] * 2 - 1;
      // Squaring pulls birds toward the middle of the ribbon, so its edges fray.
      const across = (SEEDS[i * 3 + 1] * 2 - 1) * Math.abs(SEEDS[i * 3 + 1] * 2 - 1);
      const loose = SEEDS[i * 3 + 2] * 2 - 1;
      const swing = time * 0.9 + along * 2.3;
      // The ribbon turns on its own axis. Where it is edge-on the birds overlap and the flock goes dark.
      const thick = (0.09 + 0.5 * Math.sin(along * 2.2 + time * 0.8) ** 2) * (1.12 - along * along * 0.9);
      const face = Math.cos(swing * 1.15 + 0.6);
      spot[0] = width * 0.57 + rx * (along * 0.95 + 0.28 * Math.sin(swing) + across * thick * 0.75 + loose * 0.03);
      spot[1] = height * 0.36 + ry * (0.5 * Math.sin(swing * 1.05) + across * face * thick * 1.5 + loose * 0.13 * (0.4 + thick));
      return spot;
    };
    context.strokeStyle = '#10212c';
    context.lineJoin = context.lineCap = 'round';
    // Three depths, one stroke each: far cheaper than a stroke per bird.
    for (let layer = 0; layer < 3; layer++) {
      context.beginPath();
      context.globalAlpha = 0.5 + layer * 0.22;
      context.lineWidth = 0.75 + layer * 0.3;
      const size = Math.min(1, width / 1100) * (1.5 + layer * 0.85);
      for (let i = layer; i < BIRDS; i += 3) {
        const [nx, ny] = place(i, t + 0.02);
        const [x, y] = place(i, t);
        const length = Math.hypot(nx - x, ny - y) || 1;
        const dx = ((nx - x) / length) * size;
        const dy = ((ny - y) / length) * size;
        const wing = 0.7 + 0.75 * Math.abs(Math.sin(t * 22 + i * 1.7));
        // Two wings, swept back from the direction of flight.
        context.moveTo(x - dx - dy * wing, y - dy + dx * wing);
        context.lineTo(x, y);
        context.lineTo(x - dx + dy * wing, y - dy - dx * wing);
      }
      context.stroke();
    }
    context.globalAlpha = 1;
  };
  useEffect(() => {
    const resize = new ResizeObserver(draw);
    resize.observe(canvas.current!);
    return () => resize.disconnect();
  }, []);
  useProgress(p => {
    progress.current = p;
    draw();
  });
  return <canvas ref={canvas} className="ph-fill" aria-hidden />;
}

export const SCENES: Record<SceneName, () => React.JSX.Element> = { eclipse: Eclipse, tramlines: Tramlines, dough: Dough, flock: Flock };
