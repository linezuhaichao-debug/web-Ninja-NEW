'use strict';
// Vector scenery and glyphs have no network dependencies. A single viewBox
// keeps the register of the slot cabinet independent of the device's DPR.
const panels = (() => {
  const { ink, night, slate, mist, paper, wine, red, gold, jade, sky, amber } = pigment;
  const path = (d, fill, stroke = 'none', width = 0) =>
    `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
  const disc = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
  const group = (transform, inner) => `<g transform="${transform}">${inner}</g>`;
  const both = (width, inner) => inner + group(`translate(${width} 0) scale(-1 1)`, inner);
  const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
  const svg = (box, art, fit = 'none') =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" preserveAspectRatio="${fit}" aria-hidden="true">${art}</svg>`;
  const url = (source) => 'url("data:image/svg+xml,' + encodeURIComponent(source) + '")';

  // Split moon. The cut through the disc always points towards the upper right.
  const seal =
    disc(24, 24, 21, ink) +
    disc(24, 24, 18, gold) +
    path('M6 31 27 4H42L18 43H6Z', ink) +
    path('M1 34 23 18 22 24 47 13 23 31 25 25Z', paper);
  const crest = svg('0 0 48 48', seal, 'xMidYMid meet');
  const stars =
    path('M24 2 30 16 46 18 34 29 37 45 24 37 11 45 14 29 2 18 18 16Z', gold, ink, 3) +
    path('M24 6V25L18 18ZM6 19 24 25 15 28ZM13 41 24 25V35ZM35 41 24 25 33 29ZM41 19 24 25 30 18Z', paper) +
    path('M24 25 24 35 35 41ZM24 25 15 28 13 41ZM24 25 29 18 41 19Z', amber);
  const marks = {
    0:
      path('M7 24 12 10 25 4 38 9 44 22 38 35 28 43 13 39 9 30Z', ink, paper, 2) +
      path('M14 11 25 6 36 10 20 11 12 18Z', slate) +
      path('M9 17 26 13 40 14 42 19 16 21 8 24 4 20Z', red) +
      path('M16 22 39 20 35 28 30 26 18 29Z', paper) +
      path('M18 22 30 24 28 28 26 25Z', ink) +
      path('M2 25 17 29 39 29 24 34 41 38 33 44 12 37 2 41 9 33Z', red, ink, 1.5) +
      path('M7 28 20 32 12 32ZM14 36 33 40 28 41Z', gold),
    1:
      path('M4 4 17 12 24 10 31 12 44 4 40 23 43 30 28 43 24 45 20 43 5 30 8 23Z', paper, ink, 2.5) +
      both(
        48,
        path('M7 8 16 15 10 21ZM7 28 19 33 12 32 16 36Z', red) +
          path('M11 21 21 25 21 30 15 28Z', ink) +
          path('M15 19 22 21 20 16Z', wine),
      ) +
      path('M24 11 27 18 24 23 21 18Z', red) +
      path('M20 36H28L24 40Z', ink),
    2:
      repeat(4, (i) =>
        group(
          `rotate(${i * 90} 24 24)`,
          path('M16 25 22 10 35 3 29 16 30 25Z', slate, ink, 2) +
            path('M18 22 23 11 33 5 25 15Z', paper) +
            path('M25 15 32 7 28 17 29 21Z', mist),
        ),
      ) +
      disc(24, 24, 9, ink) +
      disc(24, 24, 6, gold) +
      disc(24, 24, 3, ink),
    3: both(
      48,
      path('M7 4 13 8 37 34 34 37 8 13Z', paper) +
        path('M24 34 34 24 37 27 27 37Z', gold, ink, 1.5) +
        path('M32 36 37 32 45 41 40 46Z', red, ink, 1.5),
    ),
    4: seal,
    5:
      path('M12 6 21 8 28 4 36 7 31 16 43 29 41 40 30 44 12 43 5 36 8 25 17 16Z', red, paper, 2) +
      path('M9 33 16 21 11 37 28 40 38 30 37 39 15 41Z', wine) +
      path('M12 14 35 12 36 17 13 19Z', gold, ink, 2) +
      path('M25 20 33 29 25 37 17 29Z', gold, ink, 2) +
      disc(25, 29, 3, ink),
    6:
      path('M6 5H38L35 36 10 40 14 11 6 12Z', paper, ink, 2) +
      path('M7 34H42L38 42H4Z', gold, ink, 2) +
      path('M18 13H32V16H18ZM17 20H30V23H17ZM16 27H25V30H16Z', wine),
    7:
      path('M5 20 10 8H37L43 20V41H5Z', red, paper, 2) +
      path('M6 22H42V27H6ZM13 10H17V40H13ZM31 10H35V40H31Z', gold) +
      path('M19 20H29V32L24 35 19 32Z', gold, ink, 2) +
      disc(24, 26, 2, ink),
    8:
      disc(24, 24, 21, amber) +
      disc(23, 21, 19, gold) +
      disc(23, 21, 14, ink) +
      disc(23, 21, 11, gold) +
      path('M17 16H29V27H17Z', ink) +
      path('M5 20 11 8 24 4 14 11Z', paper),
    9:
      path('M3 18 14 6 36 7 45 20 24 43Z', red, paper, 2) +
      path('M5 19 16 20 24 40 34 20H43L24 42Z', wine) +
      path('M8 16 16 9H23L15 16ZM19 19 24 11 31 19Z', paper),
    10: group(
      'rotate(-21 24 24)',
      path('M3 10H45V19Q37 24 45 29V38H3V29Q11 24 3 19Z', gold, paper, 2) +
        path('M24 12 28 20 37 24 28 27 24 36 20 27 11 24 20 20Z', wine) +
        disc(24, 24, 3, paper),
    ),
    13:
      path('M10 7H38L34 38H5Z', paper, ink, 2) +
      path('M7 5H43L42 12H6ZM3 34H38V42H2Z', gold, ink, 2) +
      path('M18 16 31 17 27 25 21 30 14 24Z', wine) +
      path('M24 15 21 21 26 21 19 30', red),
    14:
      path('M6 19H42V42H6ZM3 13H45V22H3Z', red, paper, 2) +
      path('M20 12 10 8 11 3 18 4 24 11 31 3 38 5 36 10 28 13V42H20Z', gold, ink, 1.5) +
      path('M5 21H43V25H5Z', wine),
    star: stars,
  };
  const glyph = (id, cls = 'icon') =>
    svg('0 0 48 48', marks[id], 'xMidYMid meet').replace('<svg ', `<svg class="${cls}" `);

  const pine = path(
    'M-1 2 -2 -23 -17 -18 -10 -25 -21 -23 -5 -37 -15 -34 -3 -48 -9 -46 0 -67 8 -50 5 -51 14 -37 5 -40 19 -25 10 -28 24 -14 3 -21 3 2Z',
    ink,
  );
  const pineStand = repeat(17, (i) =>
    group(`translate(${i * 6} ${215 - i * 0.45}) scale(${0.34 + ((i * 13) % 9) * 0.077})`, pine),
  );
  const ridge =
    path(
      'M0 73 24 120 59 135 82 129 92 143 103 140 146 172 161 163 181 173 223 148 238 150 275 116 296 127 302 121 325 123 368 78 400 81V255H0Z',
      slate,
    ) +
    path(
      'M81 131 93 145 101 142 147 174 126 169 108 153 104 158ZM223 150 241 150 275 116 267 137 257 135 247 154 235 151 197 176Z',
      mist,
    ) +
    path(
      'M0 132 43 153 50 147 81 172 126 181 164 200 228 178 242 181 270 161 280 167 331 146 344 121 365 132 400 109V258H0Z',
      night,
    ) +
    path('M0 143 77 174 48 171 120 193 174 201 226 185 202 195 317 166 347 166 401 143V246H0Z', slate);
  const gate =
    both(
      400,
      path('M80 220 97 79H117L109 220Z', wine, ink, 4) +
        path('M108 89H115L106 216H99Z', red) +
        path('M75 227 78 201H110L115 227Z', ink) +
        path('M71 98H131V104H71ZM86 184H110V190H85Z', gold),
    ) +
    path('M54 59Q200 74 346 59L330 78Q200 91 70 78Z', wine, ink, 4) +
    path('M60 68Q210 81 339 67L326 73Q200 84 65 72Z', red) +
    path('M42 45Q200 65 358 45L341 65Q200 79 59 65Z', ink) +
    path('M53 51Q200 67 347 51L339 56Q200 72 61 56Z', slate) +
    path('M68 94H332V106H68Z', wine, ink, 3) +
    path('M72 95H328V99H72Z', red) +
    path('M186 74H214V112H186Z', ink, gold, 2) +
    group('translate(187 79) scale(.54)', seal) +
    both(
      400,
      path('M85 79 78 110 67 139 60 142 72 120 62 127Z', red) +
        path('M82 83 78 137 72 129 71 157 68 127Z', wine),
    );
  const skyArt =
    path('M0 0H400V250H0Z', night) +
    path('M0 31 218 82 120 62 400 38V200H0Z', slate) +
    path('M0 77 163 118 70 105 400 72V210H0Z', mist) +
    disc(201, 101, 72, paper) +
    path(
      'M0 54 144 91 92 84 187 106 101 94 0 89ZM400 40 244 88 291 81 218 106 400 68ZM400 121 255 136 265 131 211 137 400 99Z',
      slate,
    ) +
    path('M0 110 133 121 107 116 210 126 159 128 180 133 0 122Z', paper) +
    ridge +
    both(400, pineStand) +
    path('M0 202 65 194 126 220 206 213 240 222 328 202 400 190V256H0Z', ink) +
    group('translate(0 10)', gate) +
    both(
      400,
      path('M0 169 67 194V201L0 183ZM0 199 77 208V213L0 210Z', wine, ink, 2) +
        path('M0 168 67 194 67 197 0 175ZM16 155H27L31 230H15Z', red) +
        path('M11 157 15 150H27L33 157Z', gold, ink, 3),
    ) +
    repeat(19, (i) =>
      group(
        `translate(${(i * 173 + 6) % 400} ${82 + ((i * 37) % 134)}) rotate(${i * 117})`,
        path('M-6 0 1 -2 6 -1 0 2Z', i % 3 ? red : gold),
      ),
    );
  const floor =
    path('M0 0H400V178H0Z', slate) +
    path('M0 0 200 3 400 0V8L0 5ZM0 137 174 178H0ZM400 98 356 162 385 146 366 178 400 178Z', night) +
    repeat(13, (i) => path(`M${20 + i * 30} 0 L${-270 + i * 78} 178h${i % 2 ? 2 : 4}Z`, night)) +
    path('M0 19H400L193 22ZM0 54 400 52V55ZM0 99 400 96 300 100ZM0 151H400L47 155Z', night) +
    path('M0 22H70L0 26ZM97 23H192L111 25ZM326 21H393L340 24ZM220 10H278L231 12Z', mist);
  const cabinet =
    path('M-13 -15H313V317H-13Z', wine, ink, 8) +
    path('M-7 1H307V305H-7Z', ink, gold, 3) +
    path('M-20 315H320L325 331H-25Z', night, ink, 5) +
    path('M-17 316H318V321H-17Z', gold) +
    both(
      300,
      repeat(9, (i) => group(`translate(-11 ${12 + i * 34})`, path('M0 -6 5 0 0 6 -5 0Z', gold, ink, 1.6))),
    ) +
    path('M-13 -40H313V-3H-13Z', red, ink, 6) +
    path('M-20 -62Q67 -30 150 -95Q233 -30 320 -62L307 -18H-9Z', night, ink, 7) +
    both(
      300,
      repeat(8, (i) => path(`M${-10 + i * 19} ${-54 - i * i * 0.34}l-8 ${32 + i * i * 0.32} 14 -3Z`, slate)),
    ) +
    path('M-24 -60Q57 -33 150 -99Q243 -33 324 -60L320 -50Q245 -21 150 -86Q55 -21 -20 -50Z', gold, ink, 4) +
    path('M-21 -32Q68 -19 150 -51Q232 -19 321 -32L313 -19Q210 -3 150 -30Q90 -3 -13 -19Z', red, ink, 5) +
    both(300, path('M-12 -23 83 -20 66 -14 -12 -17ZM42 -6 72 -14H111L107 -8ZM-10 305 22 311H-11Z', gold)) +
    both(
      300,
      path('M157 -31Q100 -24 81 -91Q100 -65 127 -67L147 -55Z', amber, ink, 4) +
        path('M89 -78Q110 -58 136 -59L132 -43Q107 -51 89 -78Z', gold),
    ) +
    group('translate(111 -89) scale(1.625)', seal) +
    both(300, path('M-17 -3 -4 -17 9 -3 -4 10ZM-17 304 -4 291 9 304 -4 316Z', gold, ink, 3));
  // Workshop sprites are read in row order. The same cell travels from a
  // reel to its result record, or from the roster to a combat portrait.
  // Use native image downsampling on phones. Both atlases have uniform cells
  // and are preloaded from the same CSS URLs in the offline build.
  const sheets = new Map();
  function sprite(kind, cell, rows, cls) {
    if(document.getElementById('app')) {
      if(!sheets.has(kind)) {
        const key=kind==='badge'?'--badges':'--portraits';
        const url=getComputedStyle(document.documentElement).getPropertyValue(key);
        sheets.set(kind,url.match(/url\(["']?([^"')]+)/)?.[1]);
      }
      const src=sheets.get(kind);
      if(src) return `<i class="${kind} atlas ${cls}" aria-hidden="true"><img draggable="false" alt="" src="${src}" style="top:${-100*Math.floor(cell/4)}%;left:${-100*(cell%4)}%;height:${rows*100}%"></i>`;
    }
    const x = ((cell % 4) * 100) / 3, y = (Math.floor(cell / 4) * 100) / (rows - 1);
    return `<i class="${kind} ${cls}" aria-hidden="true" style="background-position:${x}% ${y}%"></i>`;
  }
  const badge = (cell, cls = 'icon') => sprite('badge', cell, 4, cls);
  const portrait = (id, cls = 'item') => sprite('portraitInk', id, 3, cls);
  const grip = svg('0 0 100 100',
    disc(50, 50, 50, ink) + disc(50, 50, 47, paper) + disc(50, 50, 44, wine) +
    path('M6 49A44 44 0 0 1 93 42L80 51 65 44 43 64 27 58 11 68Z', red) +
    path('M10 43Q30 -5 71 14L45 12 21 32Z M77 17Q91 29 88 43Z', amber) +
    path('M27 29C20 37 30 44 40 32S38 18 27 29Z M46 19L53 15 57 20 49 22Z', paper) +
    path('M21 79Q60 103 86 65Q66 109 21 79Z', red), 'xMidYMid meet');
  const scenery = {
    grip,
    skyline: svg('0 0 400 227', skyArt, 'xMidYMid slice'),
    floor: svg('0 0 400 178', floor),
    roof: svg('-27 -104 354 440', cabinet),
    hills: svg('0 0 400 226', skyArt.replace(group('translate(0 10)', gate), '')),
  };
  return { glyph, badge, portrait, crest, scenery, url };
})();

for (const [key, source] of Object.entries(panels.scenery))
  document.documentElement.style.setProperty('--' + key, panels.url(source));
