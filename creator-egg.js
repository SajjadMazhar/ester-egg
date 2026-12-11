/*!
 * creator-egg.js - retro handheld-RPG style "creator" easter egg (Sajjad + VEERA)
 * Dependency-free. Drop into any web app (plain HTML, React, Vue, Angular, Electron...).
 *
 *   Trigger: type  s a j j a d  then press SPACE (anywhere outside text fields)
 *   API:     window.showCreatorEgg()          // open it
 *            window.CreatorEgg.close()         // close it
 *            window.CreatorEgg.config({...})   // change options
 *
 * Style: top-down tile-based overworld on a 240x320 "Java phone" screen,
 * 16x16 tiles, 16x24 chibi sprites, bottom dialog box with soft-keys.
 */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) {
    root.CreatorEgg = api;
    root.showCreatorEgg = api.show;
  }
})(typeof window !== 'undefined' ? window : null, function (win) {
  'use strict';

  var noop = function () {};
  if (!win || !win.document) {
    return { show: noop, close: noop, config: noop, listen: noop, isOpen: function () { return false; } };
  }
  var doc = win.document;

  // ---------------------------------------------------------------- config
  var W = 240, H = 320;
  var cfg = {
    secret: 'sajjad',
    name: 'Sajjad',
    location: "CREATOR'S STREET",
    lines: [
      'Oh! A wild user appeared!',
      'You found my secret easter egg.',
      "I'm Sajjad. I built this app.",
      { text: 'VEERA says hi. Well... she blinks.', lights: 'blink' },
      { text: 'Thanks for using my app. Bye!', pose: 'wave' }
    ],
    sound: true,
    allowInInputs: false,
    listen: true
  };

  // ---------------------------------------------------------------- 5x8 bitmap font (columns, bit0 = top), ASCII 32..126
  var FONT_HEX = [
    '0000000000', '00005F0000', '0007000700', '147F147F14', '242A7F2A12', '2313086462', '3649562050', '0000070000',
    '001C224100', '0041221C00', '2A1C7F1C2A', '08083E0808', '0080703000', '0808080808', '0000606000', '2010080402',
    '3E5149453E', '00427F4000', '7249494946', '2141494D33', '1814127F10', '2745454539', '3C4A494931', '4121110907',
    '3649494936', '464949291E', '0000140000', '0040340000', '0008142241', '1414141414', '0041221408', '0201590906',
    '3E415D594E', '7C1211127C', '7F49494936', '3E41414122', '7F4141413E', '7F49494941', '7F09090901', '3E41415173',
    '7F0808087F', '00417F4100', '2040413F01', '7F08142241', '7F40404040', '7F021C027F', '7F0408107F', '3E4141413E',
    '7F09090906', '3E4151215E', '7F09192946', '2649494932', '03017F0103', '3F4040403F', '1F2040201F', '3F4038403F',
    '6314081463', '0304780403', '6159494D43', '007F414141', '0204081020', '004141417F', '0402010204', '4040404040',
    '0003070800', '2054547840', '7F28444438', '3844444428', '384444287F', '3854545418', '00087E0902', '18A4A49C78',
    '7F08040478', '00447D4000', '2040403D00', '7F10284400', '00417F4000', '7C04780478', '7C08040478', '3844444438',
    'FC18242418', '18242418FC', '7C08040408', '4854545424', '04043F4424', '3C4040207C', '1C2040201C', '3C4030403C',
    '4428102844', '4C9090907C', '4464544C44', '0008364100', '0000770000', '0041360800', '0201020402'
  ];
  var FONT = {};
  for (var fi = 0; fi < FONT_HEX.length; fi++) {
    var cols = [];
    for (var b = 0; b < 5; b++) cols.push(parseInt(FONT_HEX[fi].substr(b * 2, 2), 16));
    FONT[String.fromCharCode(32 + fi)] = cols;
  }
  function drawText(c, str, x, y, col) {
    c.fillStyle = col;
    for (var i = 0; i < str.length; i++) {
      var g = FONT[str[i]] || FONT['?'];
      for (var cx = 0; cx < 5; cx++) {
        var bits = g[cx];
        for (var cy = 0; cy < 8; cy++) if ((bits >> cy) & 1) c.fillRect(x + i * 6 + cx, y + cy, 1, 1);
      }
    }
  }
  function shadowText(c, str, x, y, col, sh) { drawText(c, str, x + 1, y + 1, sh); drawText(c, str, x, y, col); }
  function textWidth(str) { return str.length * 6 - 1; }
  function wrap(text, maxChars) {
    var words = text.split(' '), lines = [], cur = '';
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      if (!cur) cur = w;
      else if ((cur + ' ' + w).length <= maxChars) cur += ' ' + w;
      else { lines.push(cur); cur = w; }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  // ---------------------------------------------------------------- utils
  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function makeCanvas(w, h) {
    var cv = doc.createElement('canvas');
    cv.width = w; cv.height = h;
    return cv;
  }
  function R(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); }
  function disc(c, cx, cy, r, col) {
    c.fillStyle = col;
    for (var dy = -r; dy <= r; dy++) {
      var w = Math.round(Math.sqrt(r * r - dy * dy));
      c.fillRect(cx - w, cy + dy, w * 2 + 1, 1);
    }
  }
  function shadowEll(c, cx, cy, rx, ry) {
    c.fillStyle = 'rgba(20,40,20,0.28)';
    for (var dy = -ry; dy <= ry; dy++) {
      var w = Math.round(rx * Math.sqrt(1 - (dy * dy) / ((ry + 0.5) * (ry + 0.5))));
      c.fillRect(Math.round(cx - w), Math.round(cy + dy), w * 2, 1);
    }
  }
  function panel(c, x, y, w, h, border, fill) {
    R(c, x + 2, y, w - 4, h, border); R(c, x + 1, y + 1, w - 2, h - 2, border); R(c, x, y + 2, w, h - 4, border);
    R(c, x + 3, y + 2, w - 6, h - 4, fill); R(c, x + 2, y + 3, w - 4, h - 6, fill);
  }

  // ---------------------------------------------------------------- sprite sheets (string pixel art)
  var PAL = {
    k: '#181820', h: '#2c2c3a', H: '#55556e', s: '#d0905c', S: '#a2683a', e: '#181820',
    n: '#2c4488', N: '#1c2c60', m: '#4a6cb8', j: '#d8dce4', J: '#9aa2b4', b: '#7a5034',
    B: '#3a6ae8', D: '#2a2a36', w: '#f8f8f8'
  };
  var HEAD_TOP = [
    '.....kkkkkk.....',
    '....kHHhhhhk....',
    '...kHhhhhhhhk...',
    '..khhhhhhhhhhk..',
    '..khhhhhhhhhhk..'
  ];
  var FRONT = HEAD_TOP.concat([
    '..khhhsshhhshk..',
    '..khsssssssshk..',
    '..kssessssessk..',
    '..kssessssessk..',
    '...kssssssssk...',
    '...ksssSSsssk...',
    '....kssssssk....',
    '...knnmssmnnk...',
    '..kmnnnnNnnnmk..',
    '.kmnNnnnNnnNnmk.',
    '.kmnNnnnNnnNnmk.',
    '.kmmNnnnNnnNmmk.',
    '.kssNnnnNnnNssk.',
    '.kssNNNNNNNNssk.'
  ]);
  var BACK = HEAD_TOP.concat([
    '..khhhhhhhhhhk..',
    '..khhhhHhhhhhk..',
    '..kshhhhhhhhsk..',
    '..kshhhhhhhhsk..',
    '...khhhhhhhhk...',
    '...khhhhhhhhk...',
    '....kssssssk....',
    '...kmnnnnnnmk...',
    '..kmnnnnnnnnmk..',
    '.kmnNnnnnnnNnmk.',
    '.kmnNnnnnnnNnmk.',
    '.kmmNnnnnnnNmmk.',
    '.kssNnnnnnnNssk.',
    '.kssNNNNNNNNssk.'
  ]);
  var LEGS = {
    stand: ['..kkjjjjjjjjkk..', '...kjjjJJjjjk...', '...kjjjkkjjjk...', '...kbbbkkbbbk...', '....kkk..kkk....'],
    a:     ['..kkjjjjjjjjkk..', '...kjjjJJjjjk...', '...kjjjkkbbbk...', '...kbbbk.kkk....', '....kkk.........'],
    b:     ['..kkjjjjjjjjkk..', '...kjjjJJjjjk...', '...kbbbkkjjjk...', '....kkk.kbbbk...', '.........kkk....']
  };
  var DEVICE = ['kkkk', 'kBBk', 'kBDk', 'kBDk', 'kkkk', '.k..', '..k.'];

  var sprCache = {};
  function sajjadSprite(dir, legs, devDy, blink, talk, wave) {
    var key = [dir, legs, devDy, blink, talk, wave].join('|');
    if (sprCache[key]) return sprCache[key];
    var g = (dir === 'up' ? BACK : FRONT).concat(LEGS[legs]).map(function (r) { return r.split(''); });
    function put(x, y, ch) { if (y >= 0 && y < g.length && x >= 0 && x < 16) g[y][x] = ch; }
    if (dir === 'down') {
      if (blink) { g[7][5] = 's'; g[7][10] = 's'; g[8][5] = 'k'; g[8][10] = 'k'; }
      if (talk) { g[10][7] = 'k'; g[10][8] = 'k'; }
      if (wave) {
        for (var y = 14; y <= 18; y++) { put(12, y, 'k'); put(13, y, '.'); put(14, y, '.'); }
        var o = wave === 2 ? 1 : 0;
        put(12, 13, 'm'); put(13, 13, 'm'); put(14, 13, 'k');
        put(12, 12, 'k'); put(13, 12, 'm'); put(14, 12, 'm'); put(15, 12, 'k');
        for (y = 9; y <= 11; y++) { put(12 + o, y, 'k'); put(13 + o, y, 's'); put(14 + o, y, 's'); put(15 + o, y, 'k'); }
        put(13 + o, 8, 'k'); put(14 + o, 8, 'k');
      }
    }
    var dx = dir === 'up' ? 12 : 0;
    DEVICE.forEach(function (row, ry) {
      for (var rx = 0; rx < 4; rx++) if (row[rx] !== '.') put(dx + rx, 18 + devDy + ry, row[rx]);
    });
    var cv = makeCanvas(16, 26), c = cv.getContext('2d');
    g.forEach(function (row, y) { row.forEach(function (ch, x) { if (ch !== '.' && ch !== ' ') R(c, x, y, 1, 1, PAL[ch]); }); });
    sprCache[key] = cv;
    return cv;
  }

  // VEERA - top-down tracked robot facing the camera (32 x 38)
  var robCache = {};
  function robotSprite(frame, lights) {
    var key = frame + '|' + lights;
    if (robCache[key]) return robCache[key];
    var cv = makeCanvas(32, 38), c = cv.getContext('2d'), K = '#121216';
    // tracks
    [0, 26].forEach(function (x) {
      R(c, x, 4, 6, 32, K); R(c, x + 1, 5, 4, 30, '#24242c');
      for (var y = 5 + (frame % 2) * 2; y < 35; y += 4) R(c, x + 1, y, 4, 1, '#4a4a56');
      R(c, x + 1, 5, 1, 30, '#34343e');
    });
    // deck (top view)
    R(c, 4, 5, 24, 21, K); R(c, 5, 6, 22, 19, '#3a3f4c'); R(c, 5, 6, 22, 1, '#5c6474'); R(c, 5, 24, 22, 1, '#2a2e38');
    for (var rx = 7; rx < 26; rx += 4) { R(c, rx, 7, 1, 1, '#6e7686'); R(c, rx, 23, 1, 1, '#6e7686'); }
    // roll cage
    R(c, 7, 8, 18, 1, '#8a92a4'); R(c, 7, 21, 18, 1, '#6a7284'); R(c, 7, 8, 1, 14, '#8a92a4'); R(c, 24, 8, 1, 14, '#6a7284');
    R(c, 7, 9, 18, 1, '#2a2e38'); R(c, 11, 8, 1, 14, '#6a7284'); R(c, 20, 8, 1, 14, '#6a7284');
    // lidar tower
    R(c, 12, 9, 8, 9, K); R(c, 13, 10, 6, 7, '#2a2e36'); R(c, 14, 11, 4, 4, '#4a5260'); R(c, 14, 11, 2, 1, '#8a94a6');
    R(c, 14, 15, 4, 1, '#1a1c22');
    // front face (3/4 view)
    R(c, 3, 25, 26, 11, K); R(c, 4, 26, 24, 9, '#2c3038'); R(c, 4, 26, 24, 1, '#525a68');
    var L = lights ? '#fffbe0' : '#56607a', L2 = lights ? '#c8e4ff' : '#3c4456';
    [5, 19].forEach(function (x) {
      R(c, x, 28, 8, 5, K); R(c, x + 1, 29, 2, 1, L); R(c, x + 4, 29, 2, 1, L); R(c, x + 1, 30, 2, 2, L2); R(c, x + 4, 30, 2, 2, L2);
      R(c, x + 1, 29, 2, 1, L); R(c, x + 4, 29, 2, 1, L); R(c, x + 3, 29, 1, 3, '#20242c'); R(c, x + 6, 29, 1, 3, '#20242c');
    });
    R(c, 14, 28, 4, 5, '#15171c'); R(c, 14, 29, 4, 1, '#3a3f4c'); R(c, 14, 31, 4, 1, '#3a3f4c');
    R(c, 12, 33, 8, 2, '#e8ecf0'); R(c, 13, 33, 6, 1, '#9aa2b0');
    // bull bar
    R(c, 2, 35, 28, 2, K); R(c, 3, 35, 26, 1, '#7a8294');
    cv.feet = 36;
    robCache[key] = cv;
    return cv;
  }

  // ---------------------------------------------------------------- map / background (built once)
  var ROBOT_X = 106, SAJ_X = 88, GARAGE = { x: 104, y: 48, w: 36, h: 30 };
  var FLOWERS = [[44, 100, 0], [52, 148, 1], [46, 204, 0], [186, 112, 1], [194, 166, 0], [184, 222, 1], [20, 290, 0], [212, 300, 1], [54, 250, 1], [190, 270, 0]];
  var bgCache = null;

  function grassTile(c, x, y, r) {
    R(c, x, y, 16, 16, '#7cc85c');
    for (var i = 0; i < 3; i++) {
      var tx = x + Math.floor(r() * 13), ty = y + 2 + Math.floor(r() * 12);
      R(c, tx, ty, 1, 2, '#58a845'); R(c, tx + 2, ty, 1, 2, '#58a845'); R(c, tx + 1, ty + 1, 1, 2, '#58a845');
      R(c, tx + 1, ty - 1, 1, 1, '#a4e284');
    }
  }
  function treeSprite() {
    var cv = makeCanvas(32, 38), c = cv.getContext('2d');
    // trunk
    R(c, 12, 26, 8, 10, '#202018'); R(c, 13, 26, 6, 9, '#8a5a30'); R(c, 13, 26, 2, 9, '#ac7840'); R(c, 18, 26, 1, 9, '#5a381c');
    R(c, 11, 35, 10, 2, '#202018');
    // canopy mask from discs
    var mask = makeCanvas(32, 32), m = mask.getContext('2d');
    [[16, 14, 13], [8, 18, 7], [24, 18, 7], [16, 7, 9], [9, 10, 6], [23, 10, 6]].forEach(function (d) { disc(m, d[0], d[1], d[2], '#000'); });
    var md = m.getImageData(0, 0, 32, 32).data;
    function on(x, y) { return x >= 0 && y >= 0 && x < 32 && y < 32 && md[(y * 32 + x) * 4 + 3] > 0; }
    for (var y = 0; y < 32; y++) for (var x = 0; x < 32; x++) {
      if (!on(x, y)) continue;
      var col;
      if (!on(x - 1, y) || !on(x + 1, y) || !on(x, y - 1) || !on(x, y + 1)) col = '#183818';
      else {
        var d = (x - 14) * 0.55 + (y - 12) * 0.85 + (((x + y) & 1) ? 0.8 : -0.8);
        col = d < -7 ? '#8ad868' : d < -1 ? '#5cb048' : d < 7 ? '#3c8c38' : '#2a6a2c';
      }
      R(c, x, y, 1, 1, col);
    }
    // leaf clumps
    [[10, 9], [18, 6], [22, 13], [8, 17], [15, 15], [24, 21], [12, 23], [19, 21]].forEach(function (p) {
      R(c, p[0], p[1] + 2, 1, 1, '#245a26'); R(c, p[0] + 1, p[1] + 3, 3, 1, '#245a26'); R(c, p[0] + 4, p[1] + 2, 1, 1, '#245a26');
      R(c, p[0] + 1, p[1], 2, 1, '#9ae078');
    });
    return cv;
  }
  function carSprite(body, dark, light, flip) {
    var cv = makeCanvas(26, 42), c = cv.getContext('2d'), K = '#14141a';
    [7, 29].forEach(function (y) { R(c, 0, y, 3, 8, K); R(c, 23, y, 3, 8, K); });
    R(c, 2, 1, 22, 40, K); R(c, 1, 3, 24, 36, K);
    R(c, 3, 2, 20, 38, body); R(c, 2, 4, 22, 34, body);
    R(c, 3, 2, 20, 1, light); R(c, 2, 4, 1, 34, light); R(c, 23, 4, 1, 34, dark);
    R(c, 4, 10, 18, 7, K); R(c, 5, 11, 16, 5, '#5a7ca0'); R(c, 6, 11, 5, 1, '#a8c8e4'); R(c, 6, 12, 2, 1, '#a8c8e4');
    R(c, 4, 17, 18, 12, dark); R(c, 5, 18, 16, 10, body); R(c, 5, 18, 16, 1, light);
    R(c, 5, 29, 16, 5, K); R(c, 6, 30, 14, 3, '#48688a');
    R(c, 4, 3, 4, 2, '#f4f4dc'); R(c, 18, 3, 4, 2, '#f4f4dc');
    R(c, 4, 38, 4, 1, '#d84040'); R(c, 18, 38, 4, 1, '#d84040');
    R(c, 0, 14, 2, 2, K); R(c, 24, 14, 2, 2, K);
    if (!flip) return cv;
    var f = makeCanvas(26, 42), fc = f.getContext('2d');
    fc.translate(0, 42); fc.scale(1, -1); fc.drawImage(cv, 0, 0);
    return f;
  }

  function buildMap() {
    var cv = makeCanvas(W, H), c = cv.getContext('2d'), r = rng(686);
    // grass everywhere
    for (var ty = 0; ty < H; ty += 16) for (var tx = 0; tx < W; tx += 16) grassTile(c, tx, ty, r);

    // road (x 80..160) + sidewalks
    R(c, 64, 78, 112, H - 78, '#cfcfc6');
    for (var y = 80; y < H; y += 8) { R(c, 64, y, 16, 1, '#b4b4aa'); R(c, 160, y, 16, 1, '#b4b4aa'); }
    for (y = 80; y < H; y += 16) { R(c, 72, y, 1, 8, '#b4b4aa'); R(c, 168, y + 8, 1, 8, '#b4b4aa'); }
    R(c, 64, 80, 1, H - 80, '#a8a89e'); R(c, 175, 80, 1, H - 80, '#a8a89e');
    R(c, 80, 78, 80, H - 78, '#8e929a');
    for (var i = 0; i < 420; i++) R(c, 80 + Math.floor(r() * 80), 78 + Math.floor(r() * (H - 78)), 1, 1, r() < 0.5 ? '#80848c' : '#9ca0a8');
    R(c, 80, 78, 2, H - 78, '#6c7078'); R(c, 158, 78, 2, H - 78, '#6c7078');
    for (y = 96; y < H; y += 16) R(c, 119, y, 2, 8, '#f0f0e8');

    // lab building
    var bx = 40, bw = 160;
    R(c, bx - 4, 0, bw + 8, 36, '#401c1c');
    for (y = 1; y < 34; y++) R(c, bx - 3, y, bw + 6, 1, y % 4 === 0 ? '#a83838' : y < 4 ? '#e87070' : '#c84848');
    R(c, bx - 3, 32, bw + 6, 2, '#802828');
    R(c, bx, 36, bw, 42, '#3a3028'); R(c, bx + 1, 36, bw - 2, 41, '#f0e8d4');
    R(c, bx + 1, 36, bw - 2, 3, '#c8baa0');
    R(c, bx + 1, 72, bw - 2, 5, '#d8ccb0'); R(c, bx + 1, 76, bw - 2, 1, '#a89878');
    [52, 74, 152, 174].forEach(function (wx) {
      R(c, wx - 1, 45, 16, 14, '#5a4838'); R(c, wx, 46, 14, 12, '#70a0e0'); R(c, wx, 51, 14, 1, '#5a4838');
      R(c, wx + 6, 46, 1, 12, '#5a4838'); R(c, wx + 1, 47, 3, 1, '#d0e8ff'); R(c, wx + 1, 48, 1, 2, '#d0e8ff');
      R(c, wx - 2, 59, 18, 2, '#c8baa0');
    });
    // sign above the garage
    var sign = cfg.name.toUpperCase() + "'S LAB", sw = textWidth(sign) + 10;
    R(c, 122 - sw / 2, 37, sw, 11, '#2a2018'); R(c, 123 - sw / 2, 38, sw - 2, 9, '#4a3a2a');
    drawText(c, sign, 127 - sw / 2, 39, '#ffe8a0');
    // driveway
    R(c, GARAGE.x - 2, 78, GARAGE.w + 4, 2, '#cfcfc6');

    // trees lining the street
    var tree = treeSprite();
    [[6, -6], [204, -6], [8, 76], [8, 124], [8, 172], [8, 220], [200, 76], [200, 124], [200, 172], [200, 220], [-10, 270], [216, 262]].forEach(function (p) {
      shadowEll(c, p[0] + 16, p[1] + 36, 10, 2);
      c.drawImage(tree, p[0], p[1]);
    });
    // parked cars
    var carD = carSprite('#3a3e4a', '#262a34', '#5a6070', true), carG = carSprite('#b8bec8', '#8a909c', '#e0e4ea', false);
    shadowEll(c, 93, 130, 12, 2); c.drawImage(carD, 80, 88);
    shadowEll(c, 147, 244, 12, 2); c.drawImage(carG, 134, 202);
    // sign post
    R(c, 52, 290, 2, 10, '#5a3a20'); R(c, 44, 282, 18, 10, '#3a2614'); R(c, 45, 283, 16, 8, '#c89858');
    R(c, 47, 285, 12, 1, '#7a5430'); R(c, 47, 287, 10, 1, '#7a5430');
    return cv;
  }

  // ---------------------------------------------------------------- sound
  var actx = null;
  function audio() {
    if (!cfg.sound) return null;
    if (!actx) {
      var AC = win.AudioContext || win.webkitAudioContext;
      if (!AC) return null;
      try { actx = new AC(); } catch (e) { return null; }
    }
    if (actx.state === 'suspended') actx.resume();
    return actx;
  }
  function beep(freq, dur, vol, delay, type) {
    var a = audio(); if (!a) return;
    var t = a.currentTime + (delay || 0);
    var o = a.createOscillator(), g = a.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(vol || 0.04, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function jingle() { [523, 659, 784, 1047].forEach(function (f, i) { beep(f, 0.12, 0.05, i * 0.09); }); }
  function blip() { beep(620 + Math.random() * 80, 0.03, 0.025); }
  function exclaim() { beep(988, 0.08, 0.05); beep(1319, 0.14, 0.05, 0.08); }

  // ---------------------------------------------------------------- overlay
  var ui = null, S = null, raf = 0, lastTs = 0, reduceMotion = false;

  function injectStyle() {
    if (doc.getElementById('cegg-style')) return;
    var st = doc.createElement('style');
    st.id = 'cegg-style';
    st.textContent =
      '.cegg-backdrop{position:fixed;inset:0;z-index:2147483647;background:rgba(8,10,14,.82);display:flex;' +
      'align-items:center;justify-content:center;opacity:0;transition:opacity .25s ease}' +
      '.cegg-backdrop.cegg-in{opacity:1}' +
      '.cegg-phone{position:relative;padding:34px 16px 18px;border-radius:30px;outline:none;' +
      'background:linear-gradient(160deg,#4a5060,#262a33 60%,#1c1f26);' +
      'box-shadow:inset 0 2px 0 rgba(255,255,255,.18),inset 0 -3px 0 rgba(0,0,0,.4),0 24px 70px rgba(0,0,0,.7)}' +
      '.cegg-phone:before{content:"";position:absolute;top:14px;left:50%;width:56px;height:6px;margin-left:-28px;' +
      'border-radius:3px;background:#0c0d10;box-shadow:inset 0 1px 2px #000}' +
      '.cegg-screen{line-height:0;border:3px solid #0c0d10;border-radius:4px;overflow:hidden;background:#000}' +
      '.cegg-canvas{display:block;image-rendering:pixelated;image-rendering:crisp-edges;cursor:pointer}' +
      '.cegg-keys{display:flex;align-items:center;justify-content:space-between;margin-top:12px;padding:0 6px}' +
      '.cegg-key{width:58px;height:22px;border:0;border-radius:11px;cursor:pointer;padding:0;' +
      'background:linear-gradient(#5a6070,#353a46);box-shadow:inset 0 1px 0 rgba(255,255,255,.25),0 2px 0 #111;' +
      'color:#cfd6e2;font:bold 10px/22px monospace;letter-spacing:1px}' +
      '.cegg-ok{width:40px;height:40px;border-radius:50%;line-height:40px}' +
      '.cegg-key:active{transform:translateY(1px);box-shadow:inset 0 1px 0 rgba(255,255,255,.2)}' +
      '.cegg-close{position:fixed;top:14px;right:14px;width:34px;height:34px;padding:0;border-radius:50%;' +
      'border:2px solid #cfd6e2;background:#262a33;color:#fff;font:bold 15px/1 monospace;cursor:pointer}' +
      '.cegg-close:hover,.cegg-close:focus-visible{background:#cfd6e2;color:#262a33}';
    (doc.head || doc.documentElement).appendChild(st);
  }

  function normLines() {
    return cfg.lines.map(function (l) { return typeof l === 'string' ? { text: l } : l; });
  }

  var ROBOT_STOP = 120, SAJ_STOP = 135;
  function newState() {
    var s = {
      t: 0, phase: 'intro', openT: 0, closeT: 0,
      door: 0, robotY: GARAGE.y + GARAGE.h - 38, robotGo: false,
      sajY: H + 6, dir: 'up', walkT: 0, tread: 0,
      lights: false, emoteT: 0,
      lines: normLines(), li: -1, page: 0, pages: [], chars: 0, typeAcc: 0, lineT: 0,
      blinkT: 1.5, blinking: 0, talkT: 0, mouth: false, waveT: 0, wavePhase: 0,
      fly: { x: 30, y: 200 }
    };
    if (reduceMotion) { s.door = 1; s.robotY = ROBOT_STOP; s.sajY = SAJ_STOP; s.dir = 'down'; }
    return s;
  }

  function curLine() { return S.lines[S.li] || { text: '' }; }
  function pageText() { return (S.pages[S.page] || []).join(''); }
  function nextLine() {
    S.li++;
    if (S.li >= S.lines.length) { close(); return; }
    var rows = wrap(curLine().text, 35);
    S.pages = [];
    for (var i = 0; i < rows.length; i += 2) S.pages.push(rows.slice(i, i + 2));
    S.phase = 'dialog'; S.page = 0; S.chars = 0; S.typeAcc = 0; S.lineT = 0;
  }
  function arriveAll() {
    S.door = 1; S.robotY = ROBOT_STOP; S.sajY = SAJ_STOP; S.dir = 'down'; S.lights = true;
  }
  function advance() {
    if (!S || S.phase === 'closing') return;
    if (S.phase === 'intro' || S.phase === 'emote') { arriveAll(); nextLine(); return; }
    if (S.chars < pageText().length) { S.chars = pageText().length; return; }
    beep(880, 0.05, 0.03);
    if (S.page < S.pages.length - 1) { S.page++; S.chars = 0; S.typeAcc = 0; return; }
    nextLine();
  }

  function update(dt) {
    S.t += dt; S.openT += dt;
    if (S.phase === 'intro') {
      if (S.openT > 0.5 && S.door < 1) {
        if (S.door === 0) beep(220, 0.25, 0.03, 0, 'sawtooth');
        S.door = Math.min(1, S.door + dt * 2);
      }
      if (S.door >= 1 && S.robotY < ROBOT_STOP) {
        S.robotY = Math.min(ROBOT_STOP, S.robotY + 46 * dt); S.tread += dt * 10;
      }
      if (S.openT > 0.3 && S.sajY > SAJ_STOP) {
        S.sajY = Math.max(SAJ_STOP, S.sajY - 66 * dt); S.walkT += dt;
      }
      if (S.robotY >= ROBOT_STOP && S.sajY <= SAJ_STOP) {
        S.phase = 'emote'; S.emoteT = 0; S.dir = 'down'; exclaim();
      }
    } else if (S.phase === 'emote') {
      S.emoteT += dt;
      S.lights = S.emoteT > 0.25 && Math.floor(S.emoteT / 0.1) % 2 === 0 || S.emoteT > 0.75;
      if (S.emoteT > 1.0) { S.lights = true; nextLine(); }
    } else if (S.phase === 'dialog') {
      var line = curLine(), txt = pageText();
      S.lineT += dt;
      if (S.chars < txt.length) {
        S.typeAcc += dt * 34;
        while (S.typeAcc >= 1 && S.chars < txt.length) {
          S.typeAcc -= 1; S.chars++;
          if (S.chars % 2 === 0 && txt[S.chars - 1] !== ' ') blip();
        }
        S.talkT += dt;
        if (S.talkT > 0.09) { S.talkT = 0; S.mouth = !S.mouth; }
      } else S.mouth = false;
      if (line.lights === 'blink') S.lights = S.lineT > 1.4 ? true : Math.floor(S.lineT / 0.15) % 2 === 0;
      if (line.pose === 'wave') {
        S.waveT += dt;
        if (S.waveT > 0.2) { S.waveT = 0; S.wavePhase = 1 - S.wavePhase; }
      }
    } else if (S.phase === 'closing') {
      S.closeT += dt;
      if (S.closeT > 0.45) { destroy(); return; }
    }
    S.blinkT -= dt;
    if (S.blinkT <= 0) { S.blinking = 0.14; S.blinkT = 2 + Math.random() * 2.5; }
    if (S.blinking > 0) S.blinking -= dt;
    S.fly.x = 34 + Math.sin(S.t * 0.7) * 22 + Math.sin(S.t * 2.3) * 4;
    S.fly.y = 196 + Math.sin(S.t * 0.9) * 26 + Math.cos(S.t * 3.1) * 3;
  }

  // ---------------------------------------------------------------- render
  function drawDialog(c) {
    var x = 4, y = 250, w = 232, h = 50;
    // name tag
    var nm = cfg.name.toUpperCase(), tw = textWidth(nm) + 14;
    panel(c, x + 6, y - 12, tw, 16, '#303848', '#4a8ad0');
    drawText(c, nm, x + 13, y - 8, '#ffffff');
    // box
    panel(c, x, y, w, h, '#303848', '#f8f8f8');
    R(c, x + 3, y + 3, w - 6, 1, '#d8e0e8'); R(c, x + 3, y + h - 4, w - 6, 1, '#d8e0e8');
    var rows = S.pages[S.page] || [], shown = S.chars;
    for (var r = 0; r < rows.length; r++) {
      var part = rows[r].slice(0, Math.max(0, shown));
      shadowText(c, part, x + 10, y + 11 + r * 16, '#404048', '#d0d0c8');
      shown -= rows[r].length;
    }
    if (S.chars >= pageText().length) {
      var ax = x + w - 16, ay = y + h - 12 + (Math.floor(S.t * 4) % 2);
      R(c, ax, ay, 7, 1, '#e04040'); R(c, ax + 1, ay + 1, 5, 1, '#e04040'); R(c, ax + 2, ay + 2, 3, 1, '#e04040'); R(c, ax + 3, ay + 3, 1, 1, '#e04040');
    }
  }

  function render() {
    var c = ui.ctx, t = S.t;
    c.imageSmoothingEnabled = false;
    if (!bgCache) bgCache = buildMap();
    c.drawImage(bgCache, 0, 0);

    // garage door
    var g = GARAGE;
    R(c, g.x - 1, g.y - 1, g.w + 2, g.h + 1, '#2a2420');
    R(c, g.x, g.y, g.w, g.h, '#1c1e24');
    var dh = Math.round(g.h * (1 - S.door));
    for (var dy = 0; dy < dh; dy++) R(c, g.x, g.y + dy, g.w, 1, dy % 3 === 2 ? '#7a828e' : '#aab2bc');

    // animated flowers
    var fl = Math.floor(t * 2) % 2;
    FLOWERS.forEach(function (f) {
      var o = (fl + f[2]) % 2, col = f[2] ? '#f8d030' : '#f05858';
      R(c, f[0] + o, f[1], 1, 1, col); R(c, f[0] - 1 + o, f[1] + 1, 3, 1, col); R(c, f[0] + o, f[1] + 2, 1, 1, col);
      R(c, f[0] + o, f[1] + 1, 1, 1, '#ffffff'); R(c, f[0], f[1] + 3, 1, 2, '#3a8a30');
    });

    // headlight beams (dithered)
    var rx = ROBOT_X, ry = Math.round(S.robotY);
    if (S.lights) {
      c.fillStyle = 'rgba(255,248,200,0.5)';
      for (var by = 0; by < 40; by++) {
        var half = 9 + by * 0.5, cy = ry + 36 + by;
        for (var bx = Math.round(rx + 16 - half); bx < rx + 16 + half; bx++) if (((bx + cy + (by > 20 ? 1 : 0)) & 1) === 0 || by < 8) c.fillRect(bx, cy, 1, 1);
      }
    }

    // robot (clipped while still inside the garage)
    c.save();
    c.beginPath(); c.rect(g.x, g.y, g.w, g.h + 2); c.rect(0, g.y + g.h, W, H); c.clip();
    shadowEll(c, rx + 16, ry + 37, 15, 2);
    c.drawImage(robotSprite(Math.floor(S.tread) % 2, S.lights ? 1 : 0), rx, ry);
    var lid = [[14, 11], [17, 11], [17, 14], [14, 14]][Math.floor(t * 8) % 4];
    R(c, rx + lid[0], ry + lid[1], 1, 1, '#80f8ff');
    c.restore();

    // Sajjad
    var sx = SAJ_X, sy = Math.round(S.sajY);
    var walking = S.phase === 'intro' && S.sajY > SAJ_STOP && S.openT > 0.3;
    var step = Math.floor(S.walkT * 8) % 4;
    var legs = walking ? ['a', 'stand', 'b', 'stand'][step] : 'stand';
    var line = S.phase === 'dialog' || S.phase === 'closing' ? curLine() : {};
    shadowEll(c, sx + 8, sy + 24, 6, 1);
    c.drawImage(sajjadSprite(walking ? 'up' : S.dir, legs, walking && step % 2 === 0 ? 1 : 0,
      S.blinking > 0 && S.dir === 'down' ? 1 : 0, S.mouth ? 1 : 0, line.pose === 'wave' ? 1 + S.wavePhase : 0),
      sx, sy - (walking && step % 2 === 1 ? 1 : 0));

    // butterfly
    var wing = Math.floor(t * 10) % 2, fx = Math.round(S.fly.x), fy = Math.round(S.fly.y);
    R(c, fx, fy, 1, 2, '#303030');
    R(c, fx - 2, fy - wing, 2, 2 - wing, '#ffffff'); R(c, fx + 1, fy - wing, 2, 2 - wing, '#ffffff');

    // "!" emote
    if (S.phase === 'emote') {
      var pop = S.emoteT < 0.12 ? 3 : 0, ex = sx + 3, ey = sy - 15 - pop;
      R(c, ex, ey, 10, 12, '#181820'); R(c, ex + 1, ey + 1, 8, 10, '#ffffff');
      R(c, ex + 4, ey + 12, 2, 2, '#181820');
      R(c, ex + 4, ey + 2, 2, 5, '#e03030'); R(c, ex + 4, ey + 8, 2, 2, '#e03030');
    }

    // location pop-up
    if (S.openT < 3.4) {
      var lt = S.openT, slide = lt < 0.5 ? (0.5 - lt) / 0.5 : lt > 2.9 ? (lt - 2.9) / 0.5 : 0;
      var lw = textWidth(cfg.location) + 20, ly = Math.round(4 - slide * 28);
      panel(c, 4, ly, lw, 20, '#3a2614', '#e8d0a0');
      R(c, 7, ly + 3, lw - 6, 1, '#f8e8c0');
      drawText(c, cfg.location, 14, ly + 6, '#3a2614');
    }

    if (S.phase === 'dialog' || S.phase === 'closing') drawDialog(c);

    // soft-key bar
    R(c, 0, H - 13, W, 13, '#101014');
    drawText(c, 'NEXT', 4, H - 10, '#ffffff');
    drawText(c, 'EXIT', W - 27, H - 10, '#ffffff');
    var snd = 'SOUND ' + (cfg.sound ? 'ON' : 'OFF');
    drawText(c, snd, (W - textWidth(snd)) >> 1, H - 10, '#8a92a0');

    // stepped fade
    var f = 0;
    if (S.openT < 0.4) f = 1 - S.openT / 0.4;
    if (S.phase === 'closing') f = Math.min(1, S.closeT / 0.4);
    f = Math.ceil(f * 4) / 4;
    if (f > 0) { c.fillStyle = 'rgba(0,0,0,' + f + ')'; c.fillRect(0, 0, W, H); }
  }

  function loop(ts) {
    if (!ui) return;
    var dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0;
    lastTs = ts;
    update(dt);
    if (!ui) return;
    render();
    raf = win.requestAnimationFrame(loop);
  }

  function fit() {
    if (!ui) return;
    var s = Math.min((win.innerWidth * 0.96 - 40) / W, (win.innerHeight * 0.96 - 110) / H);
    if (s >= 1) s = Math.floor(s);
    s = Math.max(0.5, s);
    ui.canvas.style.width = Math.round(W * s) + 'px';
    ui.canvas.style.height = Math.round(H * s) + 'px';
  }

  function toggleSound() { cfg.sound = !cfg.sound; }

  function onKey(e) {
    if (!ui) return;
    var k = e.key;
    e.stopPropagation();
    if (k === 'Tab') { e.preventDefault(); return; }
    if (k === 'Escape' || k === 'Esc') { e.preventDefault(); close(); return; }
    if (k === 'm' || k === 'M') { e.preventDefault(); toggleSound(); return; }
    if (k === ' ' || k === 'Spacebar' || k === 'Enter' || k === 'a' || k === 'A' || k === 'z' || k === 'Z') {
      e.preventDefault();
      if (e.repeat || S.openT < 0.3) return;
      advance();
    }
  }

  function key(label, cls, fn) {
    var b = doc.createElement('button');
    b.type = 'button'; b.className = 'cegg-key' + (cls ? ' ' + cls : ''); b.textContent = label;
    b.addEventListener('click', function (e) { e.stopPropagation(); fn(); });
    return b;
  }

  function show(opts) {
    if (opts) config(opts);
    if (ui) return;
    injectStyle();
    reduceMotion = !!(win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches);
    bgCache = null;

    var back = doc.createElement('div');
    back.className = 'cegg-backdrop';
    var phone = doc.createElement('div');
    phone.className = 'cegg-phone';
    phone.setAttribute('role', 'dialog');
    phone.setAttribute('aria-modal', 'true');
    phone.setAttribute('aria-label', 'Easter egg: this application was created by ' + cfg.name);
    phone.tabIndex = -1;
    var screen = doc.createElement('div');
    screen.className = 'cegg-screen';
    var canvas = makeCanvas(W, H);
    canvas.className = 'cegg-canvas';
    screen.appendChild(canvas);
    var keys = doc.createElement('div');
    keys.className = 'cegg-keys';
    keys.appendChild(key('NEXT', '', function () { if (S && S.openT > 0.3) advance(); }));
    keys.appendChild(key('OK', 'cegg-ok', function () { if (S && S.openT > 0.3) advance(); }));
    keys.appendChild(key('EXIT', '', function () { close(); }));
    phone.appendChild(screen); phone.appendChild(keys);
    var btn = doc.createElement('button');
    btn.className = 'cegg-close'; btn.type = 'button';
    btn.setAttribute('aria-label', 'Close'); btn.textContent = '✕';
    back.appendChild(phone); back.appendChild(btn);
    doc.body.appendChild(back);

    ui = { back: back, phone: phone, canvas: canvas, ctx: canvas.getContext('2d'), prevFocus: doc.activeElement };
    S = newState();
    fit();

    canvas.addEventListener('click', function (e) {
      if (!S || S.openT < 0.3) return;
      var rect = canvas.getBoundingClientRect();
      var cx = (e.clientX - rect.left) / rect.width * W, cy = (e.clientY - rect.top) / rect.height * H;
      if (cy > H - 14) {
        if (cx > W - 40) close(); else if (cx > 70 && cx < W - 70) toggleSound(); else advance();
      } else advance();
    });
    btn.addEventListener('click', function (e) { e.stopPropagation(); close(); });
    back.addEventListener('click', function (e) { if (e.target === back) close(); });
    win.addEventListener('keydown', onKey, true);
    win.addEventListener('resize', fit);

    phone.focus({ preventScroll: true });
    win.requestAnimationFrame(function () { if (ui) back.classList.add('cegg-in'); });
    jingle();
    lastTs = 0;
    raf = win.requestAnimationFrame(loop);
  }

  function close() {
    if (!ui || !S || S.phase === 'closing') return;
    S.phase = 'closing'; S.closeT = 0;
    ui.back.classList.remove('cegg-in');
    beep(392, 0.12, 0.04); beep(262, 0.18, 0.04, 0.1);
  }

  function destroy() {
    if (!ui) return;
    win.cancelAnimationFrame(raf);
    win.removeEventListener('keydown', onKey, true);
    win.removeEventListener('resize', fit);
    if (ui.back.parentNode) ui.back.parentNode.removeChild(ui.back);
    var pf = ui.prevFocus;
    ui = null; S = null;
    if (pf && pf.focus) try { pf.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
  }

  // ---------------------------------------------------------------- secret-word trigger
  var buf = '', listening = false;
  function isEditable(el) {
    if (!el || el.nodeType !== 1) return false;
    return el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);
  }
  function onTrigger(e) {
    if (ui) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var target = e.composedPath ? e.composedPath()[0] : e.target;
    if (!cfg.allowInInputs && isEditable(target)) return;
    var k = e.key;
    if (k === ' ' || k === 'Spacebar') {
      var sec = String(cfg.secret).toLowerCase();
      if (sec && buf.slice(-sec.length) === sec) { e.preventDefault(); buf = ''; show(); return; }
      buf = '';
      return;
    }
    if (k === 'Backspace') { buf = buf.slice(0, -1); return; }
    if (k && k.length === 1) buf = (buf + k.toLowerCase()).slice(-32);
  }
  function listen(on) {
    if (on && !listening) { win.addEventListener('keydown', onTrigger, true); listening = true; }
    if (!on && listening) { win.removeEventListener('keydown', onTrigger, true); listening = false; }
  }
  function config(opts) {
    if (!opts) return cfg;
    for (var k in opts) if (Object.prototype.hasOwnProperty.call(opts, k)) cfg[k] = opts[k];
    if ('listen' in opts) listen(!!opts.listen);
    return cfg;
  }

  listen(cfg.listen);

  return {
    show: show,
    close: close,
    config: config,
    listen: listen,
    isOpen: function () { return !!ui; }
  };
});
