'use strict';
// Original cutout art. Each region is drawn about its joint in skeleton units.
function paintAtlas(canvas) {
  const { width, row, ratio, parts } = combatLayout;
  canvas.width = width * ratio;
  canvas.height = row * combatIds.length * ratio;
  const c = canvas.getContext('2d');
  c.scale(ratio, ratio);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  const { ink, gold, paper: ivory, slate: steel, night: dark, wine, red, amber, mist } = pigment;
  function path(d, fill, stroke = ink, w = 1.95) {
    const p = new Path2D(d);
    if (fill) {
      c.fillStyle = fill;
      c.fill(p);
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = w;
      c.stroke(p);
    }
  }
  const line = (d, s, w = 1) => path(d, null, s, w);
  const dot = (x, y, r, s) => {
    c.fillStyle = s;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  };
  combatIds.forEach((id, i) => {
    const a = combatTints[i],
      ogre = id === 6 || id === 23,
      armor = ogre || id === 2,
      female = id === 1 || id === 3,
      mask = [0, 3, 12].includes(id);
    const hair = [dark, ivory, ink, dark, mist, ivory, ink, mist, ink][i];
    const coat = [wine, dark, dark, dark, steel, amber, wine, dark, wine][i];
    const skin = ogre ? a : id === 2 ? amber : ivory;
    function part(name, draw) {
      const { x, y, ox, oy, w, h } = parts[name];
      c.save();
      c.translate(x, y + i * row);
      c.beginPath();
      c.rect(0, 0, w, h);
      c.clip();
      c.translate(ox, oy);
      draw();
      c.restore();
    }
    for (const side of ['backLeg', 'leg'])
      part(side, () => {
        path('M-7 -5L5 -7 10 4 8 17 5 23 -6 24 -10 13Z', side === 'leg' ? dark : ink);
        path('M6 -2L8 9 1 18 4 10 -2 14Z', steel, null);
        path('M-7 17L7 14 7 23 -5 25Z', coat);
        line('M-6 19L6 16', gold);
      });
    for (const side of ['backFoot', 'foot'])
      part(side, () => {
        path('M-6 -3L6 -4 5 17 16 21Q22 27 14 27L-6 26 -7 19Z', ink);
        path('M-6 0L6 -2 5 13 -4 16Z', armor ? coat : steel, null);
        line('M-5 4L5 2M-5 11L5 8', armor ? gold : ivory, 1.4);
        line('M-5 24L15 25 17 24', gold, 1.35);
        path('M-5 18L4 15 7 19 -3 21Z', coat, null);
      });
    part('body', () => {
      path(
        'M-13 -31L10 -32 15 -23 9 -5 17 11 7 9 4 5 3 15 -8 11 -22 16 -12 -7 -17 -20Z',
        armor ? dark : coat,
      );
      path('M-11 -30L0 -19 11 -31 7 -26 -3 -9 -10 -13Z', ink);
      path('M-15 -23L-8 -13 4 -8 -9 3 -17 12 -12 -8Z', ink, null);
      line('M-9 -29L0 -20M10 -30L-5 -9M-11 1L-18 12 -9 8M9 1L13 8', gold, 1.7);
      if (armor)
        for (let k = 0; k < 2; k++) {
          const y = -26 + 8 * k;
          path('M-13 ' + y + 'l25 -1 -1 7 -22 1Z', steel, null);
          line('M-10 ' + (y + 1) + 'l21 -1', gold, 1.7);
        }
      path('M-12 -10L11 -11 10 -3 -11 -1Z', ink);
      line('M-11 -7L10 -9M-11 -4L9 -6', a, 1.5);
      path('M1 -7L5 -12 10 -7 5 -2Z', gold);
      dot(5, -7, 1.6, coat);
      if (female) line('M-19 11Q-2 2 1 12M7 1L14 8', ivory, 1.6);
    });
    part('lock', () => {
      if (id === 5 || id === 12 || id === 2) return;
      path(
        female
          ? 'M2 0Q-27 -20 -27 9T-44 29Q-24 32 -21 20L-26 33Q-8 29 -8 8L0 3Z'
          : 'M4 3Q-12 -29 -26 -14L-22 -14Q-37 -14 -44 3Q-38 -3 -29 -1L-38 7Q-17 6 -14 -4L0 8Z',
        hair,
      );
      line(female ? 'M-7 -2Q-21 -8 -23 8T-34 26' : 'M-9 -7Q-18 -18 -32 -5', id === 0 ? steel : ivory);
    });
    part('sash', () => {
      if (armor) {
        path('M0 -7L-32 -13 -48 -1 -40 -1 -55 13 -19 6 -8 13Z', dark);
        path('M-4 -6L-30 -10 -41 -4 -28 -4 -44 7 -10 -1Z', a, null);
        return;
      }
      if (female) {
        path('M0 -7Q-18 13 -29 1T-63 -10Q-50 -6 -47 8T-20 18L-27 14Q-10 16 0 1Z', a);
        path('M-49 -5L-36 0Q-27 10 -14 8Q-34 17 -49 -5Z', ivory, null);
        return;
      }
      if (id === 5 || id === 12) c.scale(.57, 1);
      path('M-3 -2Q-20 9 -36 1T-73 6Q-62 -4 -52 -4L-64 -8Q-48 -13 -33 -6Q-20 1 -3 -7Z', coat);
      path('M-4 -5Q-23 0 -37 -6T-69 1Q-52 -6 -34 2T-6 0Z', a, null);
      path('M-1 -4Q-23 2 -36 11L-57 17Q-37 17 -30 15T-2 3Z', a, ink, 1);
    });
    for (const side of ['offArm', 'arm'])
      part(side, () => {
        path('M-8 -3L4 -6 10 3 7 17 11 24 -10 23 -9 13Z', female ? coat : dark);
        if (armor) {
          for (let j = 0; j < 3; j++) {
            const y = j * 6 - 5;
            path('M-8 ' + y + 'l16 1 3 7 -22 -1Z', j === 0 ? coat : dark);
            line('M-9 ' + (y + 5) + 'l18 1', gold, 1.6);
            dot(-5, y + 2, 1.1, a);
            dot(5, y + 2, 1.1, a);
          }
        } else {
          path('M-8 2L-3 -5 4 -5 9 5 -3 11 3 4Z', a, null);
          line('M-7 16L8 13M-8 20L8 17', gold, 1.45);
        }
      });
    for (const side of ['offHand', 'hand'])
      part(side, () => {
        path('M-6 -2L6 -3 7 12 5 15 8 21 3 25 -5 23 -6 15 -8 12Z', ink);
        path('M-7 0L5 -2 4 11 -6 13Z', armor ? coat : steel);
        line('M-5 3L5 1M-5 10L5 7', armor ? gold : ivory, 1.2);
        path('M-4 16L4 16 6 20 -2 21Z', skin, null);
      });
    part('head', () => {
      path('M-14 -15L-8 -29 9 -29Q18 -27 16 -14L18 -10 15 -9 14 -4 6 -1 -7 -3Z', skin);
      path('M-12 -17L5 -19 0 -7 5 -2 -10 -6Z', ogre ? coat : amber, null);
      path('M3 -16L16 -13 9 -10 5 -11Z', ivory, ink, 1);
      dot(11, -13, 2.25, ogre ? gold : ink);
      dot(11, -13, 0.85, ogre ? ink : a);
      line('M3 -17L14 -14', ink, 1.6);
      path(
        'M-17 -11L-25 -20 -18 -19 -24 -27 -15 -26 -17 -35 -10 -31 -5 -40 0 -34 14 -39 10 -32 23 -31 17 -26 22 -19 14 -22 6 -13 7 -22 -2 -10 -1 -19 -12 -5Z',
        hair,
      );
      path(
        'M-14 -26L-9 -30 -6 -27 -4 -35 -1 -28 13 -34 6 -28 14 -28 -3 -24 -8 -19 -6 -25Z',
        id === 0 || id === 3 ? steel : ivory,
        null,
      );
      if (mask) {
        path('M-18 -24Q-3 -29 17 -23L17 -18 -15 -17Z', coat);
        line('M-16 -22Q-5 -26 16 -21', a, 1.7);
        path('M-4 -23L9 -24 8 -18 -5 -17Z', steel);
        dot(3, -21, 1.55, ivory);
        path('M-7 -13L16 -10 15 -4 6 0 -9 -5Z', ink);
        line('M2 -10L14 -8', steel);
      } else if (ogre) {
        path('M-1 -10L17 -7 14 0 3 -2Z', ink);
        path('M2 -8L5 -14 7 -6 13 -5 18 -12 16 -3 6 -3Z', ivory, ink, 0.7);
      } else if (id === 2 || id === 5) {
        path('M-11 -14L3 -5 9 -9 16 -6 12 -5 15 -3 2 6 0 2 -9 5Z', hair);
      } else line('M10 -6L14 -6', ink, 0.8);
      if (armor) {
        if (!ogre) path('M-20 -16Q-21 -37 -3 -36T16 -23L24 -17 -9 -18 -11 -4 -24 -9Z', dark);
        for (const x of [-14, 10]) {
          c.save();
          c.translate(x, -21);
          c.scale(x < 0 ? 1 : -1, 1);
          path('M6 3Q-10 0 -11 -23Q-4 -8 9 -7Z', gold);
          line('M-8 -14L-2 -5 4 -3', ivory, 1.5);
          c.restore();
        }
        path('M-8 -24L0 -31 7 -23 0 -15Z', gold);
        dot(0, -23, 3, coat);
      }
      if (female) {
        for (let j = 0; j < 5; j++)
          dot(-13 + 5 * Math.cos(j * 1.257), -21 + 5 * Math.sin(j * 1.257), 3.7, id === 1 ? red : a);
        dot(-13, -21, 3, gold);
        line('M-15 -17L-16 -3', gold);
        dot(-16, -4, 2, a);
      }
      if (id === 5) path('M-28 -17L-2 -42 30 -18 0 -20Z', gold);
      if (id === 5) for (let x = -23; x < 29; x += 6) line('M-2 -40L' + x + ' -20', dark);
      path('M-14 -9Q-5 -3 10 -3L14 3 -3 9 -17 3Z', coat);
      path('M-13 -7L0 -2 12 -2 -4 4 -15 0Z', a, null);
      line('M-9 4L-2 6 10 2', gold, 1.2);
    });
    part('edge', () => {
      line('M-11 2L17 -3', ink, 5);
      line('M-10 2L17 -3', gold, 2);
      if (ogre || id === 2) {
        path('M10 3L9 -8 46 -20 57 -14 57 0 17 5Z', dark);
        line('M13 -6L46 -16 54 -13M17 2L54 -3', gold, 2);
        for (let x = 20; x <= 50; x += 10) {
          dot(x, -x / 5, 2, a);
          path('M' + (x - 5) + ' ' + (-x / 3 - 2) + 'l1 -8 5 6Z', ivory);
        }
      } else if (id === 1 || id === 5) {
        path('M8 0L15 -33Q39 -32 45 -10L42 6Z', id === 1 ? ivory : gold);
        for (let j = 0; j < 5; j++)
          line('M9 -1L' + (14 + 31 * Math.sin(j * 0.38)) + ' ' + -32 * Math.cos(j * 0.4), coat, 1.3);
        dot(29, -15, 5, coat);
        dot(29, -15, 3, a);
      } else {
        path('M7 -5Q34 -9 63 -22Q53 -10 8 1Z', ivory);
        line('M9 -3Q32 -7 55 -17', a, 1.8);
        line('M6 -9L10 4', gold, 3);
      }
    });
  });
}
