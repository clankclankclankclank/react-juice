/** Original sleeve art. All linework scales with the cover. */
export function sleeve(title: string, subtitle: string, paper: string, ink: string, index: number) {
  const rings = Array.from({ length: 84 }, (_, i) => {
    const phase = (i / 84) * Math.PI * 2;
    const x = 200 + Math.cos(phase) * 56,
      y = 255 + Math.sin(phase) * 82;
    return `<ellipse cx="${x}" cy="${y}" rx="116" ry="${23 + 17 * Math.cos(phase * 3)}" transform="rotate(${i * (index + 2.2)} ${x} ${y})" fill="none" stroke="${ink}" stroke-width="1.7"/>`;
  }).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500" viewBox="0 0 400 500">
 <rect width="400" height="500" fill="${paper}"/>${rings}
 <g fill="${ink}" font-family="Helvetica,Arial,sans-serif">
 <text x="22" y="68" font-weight="700" font-size="62" letter-spacing="-4">${title}</text>
 <text x="24" y="472" font-size="18" letter-spacing="2">${subtitle.toUpperCase()}</text>
 <text x="326" y="472" font-size="15">LP 0${index + 1}</text>
 </g></svg>`;
  return { title, subtitle, src: 'data:image/svg+xml,' + encodeURIComponent(svg) };
}
export const ALBUMS = [
  ['Vesper', 'North Loop', '#ff532a', '#400b33'],
  ['Echoes', 'Mila Vale', '#131b56', '#87ffd9'],
  ['Interval', 'Noon Club', '#ede6db', '#161814'],
  ['Phase', 'Kite Lab', '#4e25b9', '#ffc1eb'],
  ['Current', 'Low Season', '#071d25', '#51cbfe']
].map(([title, subtitle, paper, ink], index) => sleeve(title, subtitle, paper, ink, index));
