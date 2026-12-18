'use strict';
// Print colours are shared by the art bible, the game and the atlas exporter.
const pigment = Object.freeze({
  ink: '#101328',
  night: '#252C4E',
  slate: '#485C86',
  mist: '#93B8CD',
  paper: '#FFF2CF',
  wine: '#981D38',
  red: '#FF503D',
  gold: '#FFCA47',
  jade: '#53E0B0',
  sky: '#65CFFF',
  violet: '#D39AFF',
  amber: '#FF9C58',
});

const castColors = Object.freeze([
  pigment.red,
  pigment.jade,
  pigment.gold,
  pigment.violet,
  pigment.sky,
  pigment.gold,
  pigment.red,
  pigment.red,
  pigment.amber,
  pigment.sky,
  pigment.jade,
  pigment.gold,
]);

// The same discrete value ramps work on the original RGBA meshes, on CSS
// atlas cells and in the book. Leave texture sources and UVs intact.
function printFilters() {
  const { ink, night, slate, mist, paper, wine, red, gold, jade, sky, violet, amber } = pigment;
  function steps(ramp, output) {
    const tables = ['R', 'G', 'B']
      .map((ch, i) => {
        const values = ramp.map((hex) => (parseInt(hex.slice(i * 2 + 1, i * 2 + 3), 16) / 255).toFixed(5));
        return `<feFunc${ch} type="discrete" tableValues="${values.join(' ')}"/>`;
      })
      .join('');
    return `<feComponentTransfer in="value" result="${output}">${tables}<feFuncA type="linear" slope="0" intercept="1"/></feComponentTransfer>`;
  }
  function press(id, base, overlays) {
    let result = `<filter id="${id}" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%">
      <feGaussianBlur stdDeviation="0.55" edgeMode="duplicate" result="sample"/>
      <feColorMatrix type="saturate" values="0" result="value"/>${steps(base, 'previous')}`;
    for (const [test, ramp] of overlays) {
      // A chroma key selects the spot plates. The final composite restores
      // the original antialiased alpha, including the edges of the mesh.
      result += `<feColorMatrix in="sample" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${test}" result="key"/>
        ${steps(ramp, 'spot')}<feComposite in2="key" operator="in"/>
        <feComposite in2="previous" operator="over" result="previous"/>`;
    }
    return result + '<feComposite in2="SourceAlpha" operator="in"/></filter>';
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    ${press(
      'print',
      [ink, night, slate, mist, mist, paper, paper, paper],
      [
        ['10 -10 0 0 -1.1', [ink, wine, red, red, amber, amber, paper, paper]],
        ['-7 13 -6 0 -0.6', [ink, night, slate, jade, jade, jade, paper, paper]],
        ['0 -9 9 0 -0.9', [ink, night, slate, violet, violet, violet, paper, paper]],
        ['-8 0 8 0 -1.7', [ink, night, slate, sky, sky, sky, paper, paper]],
        ['0 9 -9 0 -1.7', [ink, night, slate, amber, amber, gold, gold, paper]],
      ],
    )}
    ${press('distance', [ink, night, slate, slate, mist, mist, paper], [])}
    </defs></svg>`;
}

if (typeof document !== 'undefined') {
  for (const [key, color] of Object.entries(pigment))
    document.documentElement.style.setProperty('--' + key, color);
  document.body.insertAdjacentHTML('afterbegin', printFilters());
}
if (typeof module !== 'undefined') module.exports = { pigment, castColors };
