// Deterministic layered cutouts for the contact sheet.
function print(alt: string, seed: number, sky: string, horizon: string, near: string, sun: string) {
  const cx = seed % 2 ? 480 : 252;
  const cy = seed % 3 === 0 ? 205 : 158;
  const rand = (n: number) => 0.5 + 0.5 * Math.sin(n * 327.43 + seed * 45.2);
  const layers = Array.from({ length: 7 }, (_, i) => {
    const ridge = (x: number) =>
      238 +
      i * 44 +
      Math.sin(x * 0.008 + seed * 6 + i) * 46 +
      Math.sin(x * 0.024 + i * 65) * 11 +
      rand(x + i) * 6;
    const peaks = Array.from({ length: 201 }, (_, n) => n * 4 + ',' + Math.round(ridge(n * 4))).join(
      ' ',
    );
    const pines =
      i < 3
        ? ''
        : Array.from({ length: 130 }, (_, n) => {
            const x = Math.round(n * 6.3),
              y = Math.round(ridge(x)) + 8,
              h = Math.round((10 + rand(n) * 12) * (i - 2)),
              w = Math.round(h * 0.19);
            return 'M' + x + ' ' + (y - h) + 'l' + w + ' ' + h + 'h-' + 2 * w + 'Z';
          }).join('');
    return (
      '<g fill="' +
      near +
      '" opacity="' +
      (0.14 + i * 0.135) +
      '"><polygon points="0,540 ' +
      peaks +
      ' 800,540"/><path d="' +
      pines +
      '"/></g>'
    );
  }).join('');
  const birds = Array.from(
    { length: 5 },
    (_, i) =>
      '<path transform="translate(' +
      (290 + i * 33) +
      ' ' +
      (98 + rand(i) * 64) +
      ') scale(' +
      (rand(i) * 0.6 + 0.5) +
      ')" d="M-13 -4Q-4 -4 0 0Q5 -5 14 -5Q5 -4 0 4Z" fill="' +
      near +
      '"/>',
  ).join('');
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="540"><defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="' +
    sky +
    '"/><stop offset=".58" stop-color="' +
    horizon +
    '"/></linearGradient></defs><rect width="800" height="540" fill="url(#s)"/><circle cx="' +
    cx +
    '" cy="' +
    cy +
    '" r="81" fill="' +
    sun +
    '"/>' +
    birds +
    layers +
    '</svg>';
  return { src: 'data:image/svg+xml,' + encodeURIComponent(svg), alt };
}
export const PRINTS = [
  print('Afterglow', 1, '#722568', '#ff8a51', '#250f32', '#ffe299'),
  print('Blue hour', 2, '#1650ab', '#8eefdc', '#0a143f', '#fffad7'),
  print('Solstice', 3, '#e94734', '#ffd681', '#4e1524', '#fff5e2'),
  print('Pine ridge', 4, '#498785', '#f4e5b1', '#042f38', '#fffbce'),
  print('Nightfall', 5, '#140a49', '#ae7ad9', '#100e2a', '#fff2dd'),
];
