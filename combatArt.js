'use strict';
// Source-space cut lines, then [left, top, width, height] about the joint.
// Separate moving locks, collars, faces and hip panels retain the original
// ink contours. The hidden sides of elbows, knees and sleeves are painted
// below, so the original pose never appears baked into a moving limb.
const costume = {
  0: {
    head: [
      '288 46 317 33 415 34 415 178 367 174 348 200 317 191 261 152 242 134 252 121 237 105 262 101 256 92 271 68',
      [-22, -44, 46, 44],
    ],
    lock: ['109 2 295 2 295 57 269 86 232 107 167 128 109 117', [-44, -27, 50, 27]],
    sash: ['0 113 159 113 224 149 254 167 235 178 150 198 128 224 104 277 41 344 0 344', [-71, -13, 77, 34]],
    body: [
      '221 131 259 130 310 168 345 194 363 183 374 206 348 233 346 266 304 304 354 338 295 326 276 390 265 332 222 385 225 324 161 323 215 290 244 217 223 180',
      [-23, -38, 43, 56],
    ],
    edge: ['362 301 425 315 438 343 542 386 534 420 459 416 393 365 365 356', [-9, -11, 61, 21], -17],
  },
  1: {
    head: [
      '673 90 696 74 705 54 731 44 760 45 777 32 869 25 869 193 801 193 776 178 737 190 673 179 679 130 693 122 669 120',
      [-25, -43, 51, 46],
    ],
    lock: ['489 5 758 5 752 53 699 53 666 86 682 118 642 230 513 259 489 253', [-45, -27, 53, 54]],
    body: [
      '685 202 759 172 781 181 816 222 820 266 815 314 846 451 792 474 789 454 763 496 703 481 698 499 625 489 637 454 558 440 651 352 704 299 724 236',
      [-25, -36, 47, 55],
    ],
    sash: ['525 338 665 338 753 297 670 460 622 416 565 448 565 415 550 425 539 386', [-46, 1, 52, 20]],
    edge: ['826 210 1007 210 1007 342 891 343 879 311 852 278', [-14, -36, 54, 38], 6],
  },
  2: {
    head: ['1145 0 1366 0 1366 183 1335 211 1288 205 1248 172 1215 167 1149 110', [-23, -44, 52, 50]],
    arm: ['1009 111 1161 111 1220 148 1179 254 1116 233 1056 225 1021 231 1009 216', [-13, -9, 28, 25], -28],
    body: [
      '1188 157 1240 157 1305 199 1327 217 1311 284 1342 348 1308 375 1248 380 1241 347 1236 415 1187 403 1199 315 1180 334 1109 315 1122 257 1180 247',
      [-25, -38, 50, 56],
    ],
    edge: [
      '1344 341 1388 328 1411 335 1536 372 1536 464 1446 459 1363 385 1350 378',
      [-10, -10, 70, 24],
      -19,
    ],
  },
  3: {
    head: [
      '130 512 277 512 382 545 387 708 352 738 303 690 287 703 267 680 236 662 195 688 144 660',
      [-29, -38, 56, 51],
    ],
    lock: ['2 549 144 549 182 611 165 670 212 661 154 720 109 752 5 754', [-45, -26, 50, 44]],
    body: [
      '159 721 241 664 301 710 314 754 283 793 326 836 294 874 251 894 240 836 180 819 181 785 212 753',
      [-21, -36, 41, 53],
    ],
    sash: ['12 800 100 760 168 726 185 755 147 850 54 821 12 880', [-44, -3, 48, 26]],
    edge: ['326 805 375 802 398 816 487 837 487 900 376 891 336 839', [-7, -10, 52, 20], -16],
  },
  4: {
    head: ['633 512 846 512 846 688 773 688 742 660 699 646 706 623 650 598 690 588', [-25, -43, 53, 46]],
    lock: ['554 526 679 526 726 615 698 644 587 673', [-41, -27, 48, 32]],
    body: [
      '641 653 708 629 760 681 798 691 756 779 736 841 752 910 698 876 670 949 622 879 579 821 623 793 630 752 677 717',
      [-24, -38, 46, 57],
    ],
    sash: ['468 958 491 879 603 826 654 817 628 872 580 902 516 934 478 974', [-57, 0, 62, 21]],
    edge: ['770 799 853 798 908 820 993 898 1019 935 949 928 800 861 780 843', [-10, -12, 72, 22], -16],
  },
  5: {
    head: [
      '1061 515 1419 515 1419 644 1334 649 1347 700 1313 747 1271 697 1246 677 1204 636 1158 636 1061 635',
      [-30, -44, 60, 54],
    ],
    lock: ['1006 635 1161 615 1225 620 1213 643 1133 691 1102 730 1018 744', [-45, -14, 52, 27]],
    body: [
      '1127 700 1188 645 1245 638 1281 712 1309 753 1349 948 1287 965 1246 997 1197 977 1188 984 1031 943 1075 883 1177 804',
      [-25, -38, 50, 56],
    ],
    sash: ['1002 762 1155 685 1171 788 1106 771 1051 808 1045 832 1020 841', [-43, -5, 48, 26]],
    edge: ['1340 746 1384 696 1535 696 1535 822 1391 839 1367 821 1379 795', [-14, -36, 54, 38], 5],
  },
  6: {
    head: ['268 132 325 7 649 1 681 302 604 333 570 315 542 391 403 343 371 292 283 245', [-25, -45, 54, 52]],
    lock: ['0 0 348 0 444 171 351 259 208 251 90 382 30 503 0 498', [-44, -27, 52, 62]],
    arm: [
      '101 377 173 274 265 229 365 275 391 334 363 357 350 349 297 416 210 385 131 405',
      [-13, -9, 28, 24],
      -30,
    ],
    body: [
      '318 304 382 297 535 380 548 478 601 510 525 557 486 510 486 566 394 544 375 503 327 550 222 516 319 429',
      [-25, -36, 51, 54],
    ],
    edge: [
      '49 490 119 505 134 523 208 522 238 555 531 541 586 597 582 697 530 723 320 663 265 586 211 584 198 614 39 568',
      [-13, -13, 76, 23],
      -13,
    ],
  },
  23: {
    head: [
      '1051 128 1135 77 1163 2 1456 0 1456 436 1369 418 1309 381 1268 389 1200 348 1177 308 1132 271 1061 268',
      [-24, -45, 53, 53],
    ],
    lock: ['780 0 1159 0 1239 176 1143 282 1050 269 888 382 767 351', [-45, -26, 52, 44]],
    arm: ['980 426 1026 355 1144 344 1140 384 1114 445 1031 424 985 458', [-12, -8, 26, 21], -22],
    body: [
      '1113 347 1179 306 1264 389 1324 384 1285 459 1356 528 1293 561 1266 514 1223 591 1179 564 1142 579 1061 535 1095 440',
      [-25, -36, 50, 54],
    ],
    sash: ['694 387 937 347 1118 245 1180 330 1042 366 951 509 891 542 781 702 701 632', [-66, -12, 72, 33]],
    edge: [
      '905 500 976 519 1010 546 1068 546 1076 558 1317 574 1364 608 1395 682 1332 718 1188 682 1095 592 1052 608 990 590 907 575',
      [-12, -13, 75, 23],
      -12,
    ],
  },
  12: {
    head: [
      '1765 68 2162 68 2162 389 2057 405 2017 438 1907 395 1813 344 1818 295 1779 304',
      [-24, -45, 51, 49],
    ],
    sash: ['1474 199 1693 199 1768 307 1846 320 1829 375 1701 418 1647 402 1506 486', [-66, -16, 72, 36]],
    body: [
      '1795 387 1815 370 1980 432 2025 441 1973 510 2005 556 1954 570 1937 539 1883 652 1760 570 1840 516 1882 422',
      [-24, -37, 47, 55],
    ],
    arm: ['1701 448 1818 364 1885 388 1849 508 1783 467 1726 480', [-12, -7, 25, 26], -17],
    edge: ['1560 649 1618 565 1687 513 1700 537 1756 548 1751 608 1696 589', [-9, -8, 45, 16], -20, true],
  },
};

// Shins and sandals as drawn in the concepts. The far foot turns out while
// the near foot points forward. Outline, knee x/y, sole y and horizontal scale.
const rearBoot = {
  0: ['40 508 43 477 74 422 104 395 142 398 160 425 112 468 108 508', 122, 410, 507, 0.27],
  1: ['550 508 550 480 582 442 605 424 653 437 616 470 614 509', 619, 440, 506, 0.3],
  2: ['1008 512 1037 465 1064 387 1104 373 1152 413 1104 470 1103 512', 1104, 400, 511, 0.224],
  3: ['56 1024 72 975 126 893 159 865 182 899 131 972 118 1024', 150, 898, 1019, 0.264],
  4: ['494 1024 512 960 551 917 588 923 548 980 556 1024', 564, 926, 1020, 0.266],
  5: ['1007 1024 1009 990 1049 939 1102 948 1089 968 1064 996 1067 1024', 1072, 953, 1019, 0.32],
  6: ['22 723 22 687 82 605 137 589 184 624 151 670 170 722', 129, 618, 714, 0.154],
  23: ['872 721 877 683 953 597 1010 590 1047 624 983 671 983 721', 982, 611, 715, 0.179],
  12: ['1657 722 1668 675 1739 600 1773 592 1799 625 1757 673 1759 722', 1763, 616, 718, 0.17],
};
const leadBoot = {
  0: ['323 510 325 456 346 411 391 411 384 466 436 477 435 511', 360, 418, 504, 0.236],
  1: ['775 435 829 431 884 481 884 511 797 511 795 475', 809, 440, 504, 0.252],
  2: ['1283 509 1292 449 1286 398 1348 384 1350 452 1416 482 1416 509', 1326, 403, 504, 0.222],
  3: ['306 908 364 900 362 969 432 991 432 1023 324 1023', 341, 922, 1014, 0.215],
  4: ['749 918 802 915 819 964 876 988 876 1023 774 1023', 789, 930, 1013, 0.24],
  5: ['1245 957 1311 943 1380 991 1380 1023 1250 1023', 1293, 953, 1016, 0.205],
  6: ['565 594 632 584 698 684 698 716 561 716 584 665 581 626', 606, 605, 708, 0.201],
  23: ['1331 582 1395 579 1487 688 1487 716 1376 716 1386 673', 1369, 602, 706, 0.179],
  12: ['2000 610 2052 599 2147 681 2147 720 2003 720 2019 665', 2037, 619, 708, 0.173],
};

// Elbow origin and forearm direction in the original pose, before aiming the
// joint. Keep the open fingers on the balancing arm and the masked scout.
const freeHand = {
  0: ['66 308 125 275 161 234 191 249 137 308 149 330 137 344 127 331 106 355 67 355', 165, 248, 34, 0.202],
  1: [
    '568 325 586 306 615 284 632 252 651 274 615 305 608 329 602 329 604 317 591 330 577 332 591 315 571 329',
    631,
    268,
    49,
    0.32,
  ],
  2: [
    '1035 356 1037 252 1070 228 1121 245 1100 309 1113 348 1094 350 1086 367 1054 367',
    1080,
    250,
    11,
    0.209,
  ],
  3: ['56 820 111 811 158 811 119 870 50 893', 132, 821, 45, 0.285],
  4: ['487 820 546 741 589 737 580 772 550 806 555 848 491 870', 567, 753, 31, 0.202],
  5: [
    '1029 857 1037 823 1077 797 1097 778 1120 795 1107 812 1090 814 1093 839 1089 843 1080 832 1065 859 1041 862',
    1099,
    794,
    38,
    0.258,
  ],
  6: ['534 479 568 429 619 428 702 502 683 587 619 574 599 536', 580, 456, -36, 0.172],
  23: ['1296 479 1322 444 1364 434 1413 471 1468 473 1471 576 1384 560 1377 524', 1342, 464, -52, 0.192],
  12: ['2000 503 2031 469 2087 487 2154 536 2154 597 2082 581 2054 532', 2031, 492, -54, 0.205],
};

function paintAtlas(canvas, sources) {
  const heads = cutIslands(sources[2], [3, 3, 3]);
  const { width, row, ratio, parts } = combatLayout;
  canvas.width = width * ratio;
  canvas.height = row * combatIds.length * ratio;
  const c = canvas.getContext('2d');
  c.scale(ratio, ratio);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.imageSmoothingQuality = 'high';
  const { ink, night, slate, mist, paper, amber, gold, wine, jade, violet } = pigment;
  function path(d, fill, stroke = ink, w = 1.6) {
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
  combatIds.forEach((id, i) => {
    const source = id < 6 ? sources[0] : sources[1];
    const accent = combatTints[i],
      heavy = [2, 6, 23].includes(id);
    const cloth = [night, paper, night, violet, night, gold, wine, night, night][i];
    const shadow = [ink, jade, ink, night, slate, amber, ink, ink, slate][i];
    const metal = id === 23 ? mist : gold;
    const robe = id === 1 || id === 5;
    function part(name, draw) {
      const { x, y, ox, oy, w, h } = parts[name];
      c.save();
      c.translate(x, y + i * row);
      c.beginPath();
      c.rect(0, 0, w, h);
      c.clip();
      c.translate(ox, oy);
      draw?.();
      const piece = name === 'head' ? null : costume[id][name];
      if (piece) {
        const [cut, [left, top, dw, dh], angle = 0, flip] = piece;
        const xy = cut.split(' ').map(Number);
        const xs = xy.filter((_, i) => i % 2 === 0),
          ys = xy.filter((_, i) => i % 2);
        const x0 = Math.min(...xs),
          y0 = Math.min(...ys);
        const sw = Math.max(...xs) - x0,
          sh = Math.max(...ys) - y0;
        c.rotate((angle * Math.PI) / 180);
        c.translate(left + (flip ? dw : 0), top);
        c.scale((flip ? -dw : dw) / sw, dh / sh);
        c.translate(-x0, -y0);
        c.clip(new Path2D('M' + cut + 'Z'));
        c.drawImage(source, x0, y0, sw, sh, x0, y0, sw, sh);
      }
      c.restore();
    }
    for (const leg of ['backLeg', 'leg'])
      part(leg, () => {
        const rear = leg === 'backLeg';
        if (id === 3 || robe) c.scale(0.84, 1);
        path('M-7 -6Q2 -11 9 -3L11 12 8 18 9 21Q0 28 -8 22L-11 12Z', rear ? ink : night);
        path('M-8 -1Q-6 7 -2 11L-3 5 6 17 -5 12 -7 16 -9 7Z', rear ? night : slate, null);
        path('M-9 15L-3 19 9 17 7 23 0 26 -8 22Z', ink, null);
        if (heavy) path('M-8 13L0 16 9 13 9 17 1 20 -8 17Z', metal, ink, 1);
        if (robe) {
          path('M-10 -5L9 -4 11 21 6 19 0 27 -11 21Z', cloth);
          path('M-9 -4L-1 19 7 14 8 17 0 25 -9 20Z', shadow, null);
          line('M-9 18L0 22 6 16', paper, 1.3);
        }
      });
    for (const foot of ['backFoot', 'foot'])
      part(foot, () => {
        const rear = foot === 'backFoot';
        const [outline, x, y, floor, scaleX] = (rear ? rearBoot : leadBoot)[id];
        const pose = guardPoses[id];
        const angle = rear ? pose.rear : pose.front;
        const h = pose.height - 21 * Math.cos((angle * Math.PI) / 180);
        if (rear) c.rotate((-pose.shin * Math.PI) / 180);
        c.scale(scaleX, h / (floor - y));
        c.translate(-x, -y);
        c.clip(new Path2D('M' + outline + 'Z'));
        c.drawImage(source, 0, 0);
      });
    part('body', () => {
      path('M-9 -37L9 -37 7 -27 -2 -24 -10 -28Z', id === 3 || id === 1 || id === 4 ? paper : night);
      path('M-14 -28Q0 -36 13 -29L16 -18 12 -5 20 12 2 8 -18 12 -13 -6 -16 -18Z', cloth);
    });
    // 原画里与盔甲、兜帽相连的发束在此处单独补全，转头时仍由后发骨牵动。
    part('lock', () => {
      if (id === 2) {
        path('M2 -6Q-13 -10 -22 3L-17 1Q-25 10 -39 9Q-32 16 -19 13L-24 18Q-5 17 3 2Z', mist);
        path('M-2 -4Q-12 -6 -19 1L-12 -1Q-23 13 -35 10Q-17 17 -2 -4Z', paper, null);
        path('M-18 15Q-10 11 -6 4L0 1Q-7 13 -18 15Z', slate, null);
      }
      if (id === 12) {
        path('M2 -5Q-12 -3 -22 -12L-30 -14L-25 -7L-28 -8Q-20 4 -3 2L-19 8L-22 12L-14 10L-17 14Q-5 12 2 -5Z', night);
        path('M-26 -11L-17 -5L-7 -3L-17 -3Z', slate, null);
        line('M-16 -4L-20 -1', gold, 1.6);
      }
    });
    // 肩绳贴在护肩背面，短穗、残破战旗与持械臂错拍收势。
    part('sash', () => {
      if (id === 2) {
        path('M1 1Q-6 11 -20 6L-19 3Q-7 7 -1 -2Z', gold);
        path('M-20 3Q-29 1 -34 8L-31 7L-35 11L-30 10L-29 12L-19 6Z', paper);
        line('M-28 8L-20 5', mist, 1.5);
        path('M-18 2L-16 7L-20 8L-22 3Z', gold, ink, 1);
      }
      if (id === 6) {
        path('M3 -3Q-11 4 -22 1Q-41 -6 -51 6L-45 4L-49 11L-39 6L-41 12Q-36 10 -30 11L-34 16Q-16 12 2 4Z', wine);
        path('M-46 4Q-37 -3 -22 3L-30 3L-24 6L-38 3Z', pigment.red, null);
        path('M-31 2L-25 5L-32 9L-29 5Z', gold, null);
      }
    });
    for (const arm of ['offArm', 'arm'])
      part(arm, () => {
        const far = arm === 'offArm';
        path('M-9 -1Q-5 -10 7 -6L10 8 8 18 11 23Q1 18 -10 24L-9 13 -12 17Z', far ? night : cloth);
        path('M-9 0L-4 -4 3 -4 -6 3 -3 1 -8 11Z', far ? slate : robe || id === 3 ? paper : slate, null);
        path('M8 -2L8 15 0 12 5 12 3 4Z', shadow, null);
        if (id === 4) {
          path('M-8 3Q2 -6 8 5L7 20 -6 21Z', paper);
          path('M-6 6L2 2 -2 10 4 8 -5 17 -2 11 -6 13Z', accent, null);
        }
        if (!costume[id].arm) {
          path('M-10 12Q1 9 9 14L10 21Q2 17 -10 21Z', shadow);
          line('M-9 15Q1 12 9 16M-8 19Q0 16 8 19', accent, 1.6);
          if (id === 0) path('M-10 0Q-4 -10 5 -5L9 1 5 8 -9 9Z', night, metal, 1.25);
        }
      });
    for (const hand of ['offHand', 'hand'])
      part(hand, () => {
        if (hand === 'offHand') {
          const [outline, x, y, angle, scale] = freeHand[id];
          c.rotate((-angle * Math.PI) / 180);
          c.scale(scale, scale);
          c.translate(-x, -y);
          c.clip(new Path2D('M' + outline + 'Z'));
          c.drawImage(source, 0, 0);
          return;
        }
        path('M-7 0Q0 -5 7 0L5 12 7 17 5 23 -3 24 -6 21 -5 14Z', ink);
        path('M-6 0L6 -1 4 12 -4 13Z', heavy ? night : robe ? cloth : slate, null);
        path('M2 0L6 0 4 12 0 12Z', heavy ? ink : slate, null);
        line('M-5 4L5 2M-5 10L5 8', heavy ? metal : robe ? shadow : paper, 1.4);
      });
    // 头部保留原始眼神、护目镜与角的反光，跳过头部的近似分色。后发仍由 lock 独立控制。
    const head = heads[i];
    const h = [40, 37, 48, 40, 37, 43, 49, 49, 44][i];
    const w = Math.min(59, (head.width / head.height) * h);
    const { x, y, ox, oy } = parts.head;
    c.drawImage(head, x + ox - w * 0.5, y + i * row + oy + 5 - h, w, h);
    part('edge');
  });
  // Match source swatches at export only. Preserve coverage along ink edges.
  const frame = c.getImageData(0, 0, canvas.width, canvas.height);
  const colors = Object.values(pigment).map((hex) =>
    hex
      .slice(1)
      .match(/../g)
      .map((s) => parseInt(s, 16)),
  );
  const pixels = frame.data,
    lookup = new Map();
  for (let i = 0; i < pixels.length; i += 4) {
    const column = (i / 4) % canvas.width;
    if (column >= parts.head.x * ratio && column < (parts.head.x + parts.head.w) * ratio) continue;
    if (pixels[i + 3] < 100) {
      pixels[i + 3] = 0;
      continue;
    }
    const r = pixels[i],
      g = pixels[i + 1],
      b = pixels[i + 2],
      key = (r << 16) + (g << 8) + b;
    let best = lookup.get(key);
    if (!best) {
      let min = Infinity;
      for (const col of colors) {
        const d = (r - col[0]) ** 2 + (g - col[1]) ** 2 + (b - col[2]) ** 2;
        if (d < min) {
          min = d;
          best = col;
        }
      }
      lookup.set(key, best);
    }
    pixels.set(best, i);
    if (pixels[i + 3] > 212) pixels[i + 3] = 255;
  }
  c.putImageData(frame, 0, 0);
}
