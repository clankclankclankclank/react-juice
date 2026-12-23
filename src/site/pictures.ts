/** One valley, drawn twice: once by day and once by night. */
function valley(night: boolean) {
  const c = night
    ? { top: '#0b1030', low: '#33407c', far: '#28336a', mid: '#1b2450', near: '#111836', wall: '#1c2342', roof: '#0c1128', glass: '#ffd27a', path: '#26305c', tree: '#0b1129' }
    : { top: '#5fb1ec', low: '#d8effb', far: '#a3c9d8', mid: '#79b08a', near: '#4e8f5b', wall: '#f7efe2', roof: '#c65a3e', glass: '#7fa9bd', path: '#e6d8ae', tree: '#2f6d47' };
  const stars = night
    ? Array.from({ length: 70 }, (_, i) => `<circle cx="${(i * 197) % 1200}" cy="${(i * 89) % 330}" r="${0.8 + (i % 4) * 0.5}" fill="#fff" opacity="${0.35 + (i % 5) * 0.13}"/>`).join('')
    : '<g fill="#fff" opacity=".85"><ellipse cx="270" cy="130" rx="90" ry="22"/><ellipse cx="320" cy="112" rx="58" ry="26"/><ellipse cx="820" cy="86" rx="110" ry="20"/><ellipse cx="770" cy="70" rx="50" ry="22"/></g>';
  const trees = [90, 170, 235, 900, 985, 1050, 1135].map((x, i) => {
    const y = 540 + ((i * 37) % 50);
    return `<path d="M${x} ${y - 150}L${x + 42} ${y}H${x - 42}Z" fill="${c.tree}"/><path d="M${x} ${y - 190}L${x + 30} ${y - 80}H${x - 30}Z" fill="${c.tree}"/>`;
  }).join('');
  const panes = [[520, 446], [580, 446], [690, 446]].map(([x, y]) => `<rect x="${x}" y="${y}" width="36" height="42" rx="3" fill="${c.glass}"/>`).join('');
  const glow = night ? '<ellipse cx="620" cy="480" rx="240" ry="120" fill="url(#g)"/>' : '';
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700" preserveAspectRatio="none"><defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="${c.top}"/><stop offset="1" stop-color="${c.low}"/></linearGradient><radialGradient id="g"><stop stop-color="#ffcf70" stop-opacity=".5"/><stop offset="1" stop-color="#ffcf70" stop-opacity="0"/></radialGradient></defs><rect width="1200" height="700" fill="url(#s)"/>${stars}<circle cx="950" cy="150" r="${night ? 40 : 54}" fill="${night ? '#f3efd9' : '#fff2b8'}"/><path d="M0 400L170 230 300 340 470 170 660 370 800 250 960 380 1080 280 1200 380V700H0Z" fill="${c.far}"/><path d="M0 470Q200 360 420 440T820 420 1200 450V700H0Z" fill="${c.mid}"/><path d="M0 560Q300 470 640 530T1200 520V700H0Z" fill="${c.near}"/><path d="M640 540Q600 600 700 640T640 700H800Q880 640 770 600T690 540Z" fill="${c.path}"/>${trees}${glow}<rect x="490" y="420" width="260" height="122" fill="${c.wall}"/><path d="M466 424L620 330 774 424Z" fill="${c.roof}"/><rect x="636" y="462" width="40" height="80" rx="3" fill="${c.roof}"/>${panes}</svg>`)}`;
}

export const DAY = { src: valley(false), alt: 'A cottage in a green valley on a sunny day' };
export const NIGHT = { src: valley(true), alt: 'The same cottage at night with its windows lit' };

/** Simple landscapes for the photo viewer, each made from a few rolling lines. */
function land(name: string, seed: number, width: number, height: number, sky: [string, string], sun: [number, number, number, string], hills: string[]) {
  const layers = hills.map((color, n) => {
    const base = height * (0.5 + (n / hills.length) * 0.42);
    const line = Array.from({ length: 41 }, (_, i) => {
      const x = i / 40;
      const y = base - height * 0.11 * (Math.sin(x * (3.1 + n) + seed * (n + 1)) + 0.45 * Math.sin(x * (9 + n * 2) + seed * 2.3 + n)) * (1 - n / (hills.length + 2));
      return `${Math.round(x * width)} ${Math.round(y)}`;
    }).join('L');
    return `<path d="M${line}V${height}H0Z" fill="${color}"/>`;
  }).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#s)"/><circle cx="${sun[0] * width}" cy="${sun[1] * height}" r="${sun[2]}" fill="${sun[3]}"/>${layers}</svg>`;
  return { src: `data:image/svg+xml,${encodeURIComponent(svg)}`, alt: name, width, height };
}

export const LANDS = [
  land('Dunes at first light', 1.2, 1200, 800, ['#f9c58d', '#f492a0'], [0.72, 0.3, 74, '#fff3d6'], ['#e8806a', '#c75b5c', '#93394f', '#5b2340']),
  land('Fjord after rain', 3.4, 1200, 760, ['#c9dfe6', '#8fb6c4'], [0.25, 0.24, 52, '#ffffff'], ['#6f99a8', '#4a7587', '#2d5366', '#173646']),
  land('Tea hills', 5.1, 800, 1100, ['#e9f3cf', '#bfe0b0'], [0.6, 0.18, 60, '#fffbe0'], ['#8fc48a', '#5fa56c', '#37804f', '#1d5a38']),
  land('Night over the pass', 2.2, 1200, 800, ['#0d1238', '#3c3f86'], [0.78, 0.22, 44, '#f4efd8'], ['#3a3a7c', '#292a61', '#1b1c46', '#0e0f2b']),
  land('Red valley', 6.3, 1200, 700, ['#ffd9a8', '#ff9e6d'], [0.4, 0.34, 90, '#ffe9c4'], ['#e06a45', '#b84a36', '#84302c', '#4d1b20']),
  land('Lavender rows', 4.4, 1100, 800, ['#f6e3f5', '#c9b8ec'], [0.5, 0.27, 56, '#fff6e6'], ['#a58bd6', '#7f63bd', '#5a4298', '#382768'])
];
