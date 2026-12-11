/*!
 * creator-egg.js - retro handheld-RPG style "creator" easter egg (Sajjad + VEERA)
 * Dependency-free. Drop into any web app (plain HTML, React, Vue, Angular, Electron...).
 *
 *   Desktop: type  s a j j a d  then press SPACE (anywhere outside text fields)
 *   Mobile:  tap any element with the data-creator-egg attribute 7 times, or long-press it
 *   API:     window.showCreatorEgg()          // open it
 *            window.CreatorEgg.close()         // close it
 *            window.CreatorEgg.config({...})   // change options
 *
 * Style: top-down tile-based overworld on a 240x320 "Java phone" screen,
 * 16x16 tiles, 16x24 chibi sprites, bottom dialog box with soft-keys + D-pad.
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
      { text: 'VEERA says hi. Well... she blinks.', lights: 'blink' }
    ],
    question: 'Want to look around?',          // null/'' skips the choice + explore mode
    goodbye: { text: 'Thanks for using my app. Bye!', pose: 'wave' },
    link: '',                                   // optional URL -> adds a choice that opens it
    linkLabel: 'MY WORK',
    credits: { role: 'Creator & Developer', app: '', version: '', website: '', email: '' },
    timeOfDay: 'auto',                          // 'auto' | 'day' | 'evening' | 'night'
    sound: true,
    music: true,
    allowInInputs: false,
    listen: true,
    tapTarget: '[data-creator-egg]',            // mobile trigger element(s); null disables
    taps: 7,
    longPress: true,
    longPressMs: 1200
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
  function drawText(c, str, x, y, col, scale) {
    var s = scale || 1;
    c.fillStyle = col;
    for (var i = 0; i < str.length; i++) {
      var g = FONT[str[i]] || FONT['?'];
      for (var cx = 0; cx < 5; cx++) {
        var bits = g[cx];
        for (var cy = 0; cy < 8; cy++) if ((bits >> cy) & 1) c.fillRect(x + (i * 6 + cx) * s, y + cy * s, s, s);
      }
    }
  }
  function shadowText(c, str, x, y, col, sh) { drawText(c, str, x + 1, y + 1, sh); drawText(c, str, x, y, col); }
  function textWidth(str, scale) { return (str.length * 6 - 1) * (scale || 1); }
  function centerText(c, str, y, col, scale) { drawText(c, str, Math.round((W - textWidth(str, scale)) / 2), y, col, scale); }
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
  function glow(c, cx, cy, r, col, a) {
    c.save(); c.fillStyle = col;
    [[1, 0.25], [0.66, 0.35], [0.33, 0.5]].forEach(function (g) {
      c.globalAlpha = a * g[1];
      disc(c, Math.round(cx), Math.round(cy), Math.max(1, Math.round(r * g[0])), col);
    });
    c.restore();
  }
  function panel(c, x, y, w, h, border, fill) {
    R(c, x + 2, y, w - 4, h, border); R(c, x + 1, y + 1, w - 2, h - 2, border); R(c, x, y + 2, w, h - 4, border);
    R(c, x + 3, y + 2, w - 6, h - 4, fill); R(c, x + 2, y + 3, w - 4, h - 6, fill);
  }
  function hit(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }

  // ---------------------------------------------------------------- sprite sheets (string pixel art)
  var PALS = {
    saj: {
      k: '#181820', h: '#2c2c3a', H: '#55556e', s: '#d0905c', S: '#a2683a', e: '#181820',
      n: '#2c4488', N: '#1c2c60', m: '#4a6cb8', j: '#d8dce4', J: '#9aa2b4', b: '#7a5034',
      B: '#3a6ae8', D: '#2a2a36', w: '#f8f8f8'
    },
    you: {
      k: '#181820', h: '#6a3a1e', H: '#a0623a', s: '#f0c090', S: '#c89060', e: '#181820',
      n: '#2f8a4a', N: '#1f6034', m: '#4cb068', j: '#3a4a7a', J: '#2a3658', b: '#e8e8e8',
      B: '#3a6ae8', D: '#2a2a36', w: '#f8f8f8'
    }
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
  var SIDE = HEAD_TOP.concat([          // facing right
    '..khhhhhhhsssk..',
    '..khhhhhsssssk..',
    '..khhhSsssessk..',
    '..khhhSsssesssk.',
    '...khhssssssk...',
    '...khsssssSk....',
    '....kksssssk....',
    '....knnnsnk.....',
    '...knnnnnnnk....',
    '...knnmmnnnk....',
    '...knnmmnnnk....',
    '...knnmmnnnk....',
    '...knnssnnnk....',
    '...kNNssNNNk....'
  ]);
  var LEGS = {
    stand: ['..kkjjjjjjjjkk..', '...kjjjJJjjjk...', '...kjjjkkjjjk...', '...kbbbkkbbbk...', '....kkk..kkk....'],
    a:     ['..kkjjjjjjjjkk..', '...kjjjJJjjjk...', '...kjjjkkbbbk...', '...kbbbk.kkk....', '....kkk.........'],
    b:     ['..kkjjjjjjjjkk..', '...kjjjJJjjjk...', '...kbbbkkjjjk...', '....kkk.kbbbk...', '.........kkk....']
  };
  var SLEGS = {
    stand: ['....kjjjjjk.....', '....kjjjjjk.....', '....kjjkjjk.....', '....kbbkbbbk....', '.....kk.kkk.....'],
    a:     ['....kjjjjjk.....', '...kjjjkjjjk....', '..kjjjk.kjjjk...', '.kbbbk...kbbbk..', '..kkk.....kkk...']
  };
  var DEVICE = ['kkkk', 'kBBk', 'kBDk', 'kBDk', 'kkkk', '.k..', '..k.'];

  var sprCache = {};
  function charSprite(who, dir, legs, devDy, blink, talk, wave) {
    var key = [who, dir, legs, devDy, blink, talk, wave].join('|');
    if (sprCache[key]) return sprCache[key];
    var side = dir === 'left' || dir === 'right';
    var base = dir === 'up' ? BACK : side ? SIDE : FRONT;
    var lg = side ? SLEGS[legs === 'stand' ? 'stand' : 'a'] : LEGS[legs];
    var g = base.concat(lg).map(function (r) { return r.split(''); });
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
    if (who === 'saj' && !side) {
      var dx = dir === 'up' ? 12 : 0;
      DEVICE.forEach(function (row, ry) {
        for (var rx = 0; rx < 4; rx++) if (row[rx] !== '.') put(dx + rx, 18 + devDy + ry, row[rx]);
      });
    }
    var pal = PALS[who], cv = makeCanvas(16, 26), c = cv.getContext('2d');
    g.forEach(function (row, y) {
      row.forEach(function (ch, x) {
        if (ch !== '.' && ch !== ' ') R(c, dir === 'left' ? 15 - x : x, y, 1, 1, pal[ch]);
      });
    });
    sprCache[key] = cv;
    return cv;
  }

  // VEERA - top-down tracked robot facing the camera (32 x 38)
  var robCache = {};
  function robotSprite(frame, lights) {
    var key = frame + '|' + lights;
    if (robCache[key]) return robCache[key];
    var cv = makeCanvas(32, 38), c = cv.getContext('2d'), K = '#121216';
    [0, 26].forEach(function (x) {
      R(c, x, 4, 6, 32, K); R(c, x + 1, 5, 4, 30, '#24242c');
      for (var y = 5 + (frame % 2) * 2; y < 35; y += 4) R(c, x + 1, y, 4, 1, '#4a4a56');
      R(c, x + 1, 5, 1, 30, '#34343e');
    });
    R(c, 4, 5, 24, 21, K); R(c, 5, 6, 22, 19, '#3a3f4c'); R(c, 5, 6, 22, 1, '#5c6474'); R(c, 5, 24, 22, 1, '#2a2e38');
    for (var rx = 7; rx < 26; rx += 4) { R(c, rx, 7, 1, 1, '#6e7686'); R(c, rx, 23, 1, 1, '#6e7686'); }
    R(c, 7, 8, 18, 1, '#8a92a4'); R(c, 7, 21, 18, 1, '#6a7284'); R(c, 7, 8, 1, 14, '#8a92a4'); R(c, 24, 8, 1, 14, '#6a7284');
    R(c, 7, 9, 18, 1, '#2a2e38'); R(c, 11, 8, 1, 14, '#6a7284'); R(c, 20, 8, 1, 14, '#6a7284');
    R(c, 12, 9, 8, 9, K); R(c, 13, 10, 6, 7, '#2a2e36'); R(c, 14, 11, 4, 4, '#4a5260'); R(c, 14, 11, 2, 1, '#8a94a6');
    R(c, 14, 15, 4, 1, '#1a1c22');
    R(c, 3, 25, 26, 11, K); R(c, 4, 26, 24, 9, '#2c3038'); R(c, 4, 26, 24, 1, '#525a68');
    var L = lights ? '#fffbe0' : '#56607a', L2 = lights ? '#c8e4ff' : '#3c4456';
    [5, 19].forEach(function (x) {
      R(c, x, 28, 8, 5, K); R(c, x + 1, 29, 2, 1, L); R(c, x + 4, 29, 2, 1, L); R(c, x + 1, 30, 2, 2, L2); R(c, x + 4, 30, 2, 2, L2);
      R(c, x + 3, 29, 1, 3, '#20242c'); R(c, x + 6, 29, 1, 3, '#20242c');
    });
    R(c, 14, 28, 4, 5, '#15171c'); R(c, 14, 29, 4, 1, '#3a3f4c'); R(c, 14, 31, 4, 1, '#3a3f4c');
    R(c, 12, 33, 8, 2, '#e8ecf0'); R(c, 13, 33, 6, 1, '#9aa2b0');
    R(c, 2, 35, 28, 2, K); R(c, 3, 35, 26, 1, '#7a8294');
    robCache[key] = cv;
    return cv;
  }

  function drawCat(c, x, y, t, blink) {
    var K = '#181820', O = '#e89040', D = '#b86820', Wh = '#f8f0e0';
    var tail = Math.floor(t * 2) % 2;
    R(c, x + 8, y + 6 - tail, 2, 4 + tail, K); R(c, x + 9, y + 5 - tail, 2, 2, K); R(c, x + 9, y + 6 - tail, 1, 3, O);
    R(c, x + 1, y + 4, 8, 7, K); R(c, x + 2, y + 5, 6, 5, O); R(c, x + 4, y + 6, 2, 4, Wh);
    R(c, x + 1, y - 1, 2, 2, K); R(c, x + 7, y - 1, 2, 2, K);
    R(c, x, y + 1, 10, 5, K); R(c, x + 1, y, 8, 6, K); R(c, x + 1, y + 1, 8, 4, O);
    R(c, x + 2, y + 1, 1, 1, D); R(c, x + 7, y + 1, 1, 1, D);
    if (blink) { R(c, x + 3, y + 3, 1, 1, D); R(c, x + 6, y + 3, 1, 1, D); }
    else { R(c, x + 3, y + 2, 1, 2, K); R(c, x + 6, y + 2, 1, 2, K); }
    R(c, x + 4, y + 4, 2, 1, '#f0a0a0');
  }

  // ---------------------------------------------------------------- map / background (built once)
  var GARAGE = { x: 104, y: 48, w: 36, h: 30 };
  var ROBOT_X = 106, SAJ_X = 88, ROBOT_STOP = 120, SAJ_STOP = 135;
  var CAT = { x: 180, y: 154 };
  var FLOWERS = [[44, 100, 0], [52, 148, 1], [46, 204, 0], [186, 112, 1], [194, 180, 0], [184, 222, 1], [20, 290, 0], [212, 300, 1], [54, 250, 1], [190, 270, 0]];
  var TREES = [[6, -6], [204, -6], [8, 76], [8, 124], [8, 172], [8, 220], [200, 76], [200, 124], [200, 172], [200, 220], [-10, 270], [216, 262]];
  var WINDOWS = [52, 74, 152, 174];
  var CARS = [{ x: 80, y: 88, w: 26, h: 42 }, { x: 134, y: 202, w: 26, h: 42 }];
  var SIGNPOST = { x: 44, y: 282, w: 18, h: 18 };
  var BUILDING = { x: 36, y: 0, w: 168, h: 80 };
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
    R(c, 12, 26, 8, 10, '#202018'); R(c, 13, 26, 6, 9, '#8a5a30'); R(c, 13, 26, 2, 9, '#ac7840'); R(c, 18, 26, 1, 9, '#5a381c');
    R(c, 11, 35, 10, 2, '#202018');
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
    WINDOWS.forEach(function (wx) {
      R(c, wx - 1, 45, 16, 14, '#5a4838'); R(c, wx, 46, 14, 12, '#70a0e0'); R(c, wx, 51, 14, 1, '#5a4838');
      R(c, wx + 6, 46, 1, 12, '#5a4838'); R(c, wx + 1, 47, 3, 1, '#d0e8ff'); R(c, wx + 1, 48, 1, 2, '#d0e8ff');
      R(c, wx - 2, 59, 18, 2, '#c8baa0');
    });
    var sign = cfg.name.toUpperCase() + "'S LAB", sw = textWidth(sign) + 10;
    R(c, 122 - sw / 2, 37, sw, 11, '#2a2018'); R(c, 123 - sw / 2, 38, sw - 2, 9, '#4a3a2a');
    drawText(c, sign, 127 - sw / 2, 39, '#ffe8a0');
    R(c, GARAGE.x - 2, 78, GARAGE.w + 4, 2, '#cfcfc6');

    var tree = treeSprite();
    TREES.forEach(function (p) {
      shadowEll(c, p[0] + 16, p[1] + 36, 10, 2);
      c.drawImage(tree, p[0], p[1]);
    });
    var carD = carSprite('#3a3e4a', '#262a34', '#5a6070', true), carG = carSprite('#b8bec8', '#8a909c', '#e0e4ea', false);
    shadowEll(c, 93, 130, 12, 2); c.drawImage(carD, CARS[0].x, CARS[0].y);
    shadowEll(c, 147, 244, 12, 2); c.drawImage(carG, CARS[1].x, CARS[1].y);
    R(c, 52, 290, 2, 10, '#5a3a20'); R(c, 44, 282, 18, 10, '#3a2614'); R(c, 45, 283, 16, 8, '#c89858');
    R(c, 47, 285, 12, 1, '#7a5430'); R(c, 47, 287, 10, 1, '#7a5430');
    return cv;
  }

  // ---------------------------------------------------------------- sound + music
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
  function tone(a, freq, dur, vol, type, at) {
    var o = a.createOscillator(), g = a.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, at);
    g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g); g.connect(a.destination);
    o.start(at); o.stop(at + dur + 0.02);
  }
  function beep(freq, dur, vol, delay, type) {
    var a = audio(); if (!a) return;
    tone(a, freq, dur, vol || 0.04, type, a.currentTime + (delay || 0));
  }
  function jingle() { [523, 659, 784, 1047].forEach(function (f, i) { beep(f, 0.12, 0.05, i * 0.09); }); }
  function blip() { beep(620 + Math.random() * 80, 0.03, 0.025); }
  function exclaim() { beep(988, 0.08, 0.05); beep(1319, 0.14, 0.05, 0.08); }

  // original 32-step chiptune loop (MIDI note numbers, 0 = rest)
  var MEL = [76, 79, 81, 79, 76, 74, 72, 74, 76, 76, 79, 76, 74, 72, 74, 0, 72, 76, 79, 84, 83, 79, 81, 79, 77, 76, 74, 76, 72, 0, 0, 0];
  var BASS = [48, 48, 45, 45, 41, 41, 43, 43, 48, 48, 45, 45, 41, 43, 48, 48];
  var music = { timer: 0, next: 0, step: 0, on: false };
  function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  function musicTick() {
    var a = actx;
    if (!a || !music.on) return;
    if (music.next < a.currentTime) music.next = a.currentTime + 0.05;
    while (music.next < a.currentTime + 0.35) {
      var i = music.step % MEL.length;
      if (cfg.sound && cfg.music) {
        if (MEL[i]) tone(a, midi(MEL[i]), 0.15, 0.016, 'square', music.next);
        if (i % 2 === 0) tone(a, midi(BASS[(i / 2) % BASS.length]), 0.3, 0.035, 'triangle', music.next);
      }
      music.next += 0.18; music.step++;
    }
  }
  function musicStart() {
    if (music.on || !audio()) return;
    music.on = true; music.step = 0; music.next = actx.currentTime + 0.6;
    music.timer = win.setInterval(musicTick, 100);
    musicTick();
  }
  function musicStop() { music.on = false; win.clearInterval(music.timer); }

  // ---------------------------------------------------------------- overlay
  var ui = null, S = null, raf = 0, lastTs = 0, reduceMotion = false;
  var held = { up: false, down: false, left: false, right: false };

  function injectStyle() {
    if (doc.getElementById('cegg-style')) return;
    var st = doc.createElement('style');
    st.id = 'cegg-style';
    st.textContent =
      '.cegg-backdrop{position:fixed;inset:0;z-index:2147483647;background:rgba(8,10,14,.82);display:flex;' +
      'align-items:center;justify-content:center;opacity:0;transition:opacity .25s ease;' +
      '-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;touch-action:none}' +
      '.cegg-backdrop.cegg-in{opacity:1}' +
      '.cegg-phone{position:relative;padding:34px 16px 16px;border-radius:30px;outline:none;' +
      'background:linear-gradient(160deg,#4a5060,#262a33 60%,#1c1f26);' +
      'box-shadow:inset 0 2px 0 rgba(255,255,255,.18),inset 0 -3px 0 rgba(0,0,0,.4),0 24px 70px rgba(0,0,0,.7)}' +
      '.cegg-phone:before{content:"";position:absolute;top:14px;left:50%;width:56px;height:6px;margin-left:-28px;' +
      'border-radius:3px;background:#0c0d10;box-shadow:inset 0 1px 2px #000}' +
      '.cegg-screen{line-height:0;border:3px solid #0c0d10;border-radius:4px;overflow:hidden;background:#000}' +
      '.cegg-canvas{display:block;image-rendering:pixelated;image-rendering:crisp-edges;cursor:pointer}' +
      '.cegg-keys{display:flex;align-items:center;justify-content:space-between;margin-top:10px;padding:0 4px}' +
      '.cegg-key{width:58px;height:22px;border:0;border-radius:11px;cursor:pointer;padding:0;margin:0;' +
      'background:linear-gradient(#5a6070,#353a46);box-shadow:inset 0 1px 0 rgba(255,255,255,.25),0 2px 0 #111;' +
      'color:#cfd6e2;font:bold 10px/22px monospace;letter-spacing:1px;touch-action:none}' +
      '.cegg-key:active,.cegg-key.cegg-on{transform:translateY(1px);box-shadow:inset 0 1px 0 rgba(255,255,255,.2)}' +
      '.cegg-dpad{display:grid;grid-template-columns:repeat(3,28px);grid-template-rows:repeat(3,28px);gap:2px}' +
      '.cegg-dpad .cegg-key{width:28px;height:28px;border-radius:6px;line-height:28px;letter-spacing:0;font-size:11px}' +
      '.cegg-dpad .cegg-ok{border-radius:50%}' +
      '.cegg-close{position:fixed;top:14px;right:14px;width:34px;height:34px;padding:0;border-radius:50%;' +
      'border:2px solid #cfd6e2;background:#262a33;color:#fff;font:bold 15px/1 monospace;cursor:pointer}' +
      '.cegg-close:hover,.cegg-close:focus-visible{background:#cfd6e2;color:#262a33}';
    (doc.head || doc.documentElement).appendChild(st);
  }

  function asLine(l) { return typeof l === 'string' ? { text: l } : l; }
  function timeOfDay() {
    if (cfg.timeOfDay && cfg.timeOfDay !== 'auto') return cfg.timeOfDay;
    var h = new Date().getHours();
    return h >= 6 && h < 17 ? 'day' : h >= 17 && h < 19 ? 'evening' : 'night';
  }

  function newState() {
    var s = {
      t: 0, phase: 'intro', openT: 0, closeT: 0, tod: timeOfDay(),
      door: 0, robot: { x: ROBOT_X, y: GARAGE.y + GARAGE.h - 38, v: 0 }, tread: 0,
      saj: { x: SAJ_X, y: H + 6, dir: 'up', walkT: 0 }, riding: false,
      lights: false, emoteT: 0,
      line: null, queue: [], onDone: null, page: 0, pages: [], chars: 0, typeAcc: 0, lineT: 0, choice: 0,
      blinkT: 1.5, blinking: 0, talkT: 0, mouth: false, waveT: 0, wavePhase: 0,
      player: null, hintT: 0, endT: 0, credT: 0,
      fly: { x: 30, y: 200 }, birds: [], birdT: 2, catBlink: 0, catT: 3
    };
    if (reduceMotion) { s.door = 1; s.robot.y = ROBOT_STOP; s.saj.y = SAJ_STOP; s.saj.dir = 'down'; }
    return s;
  }

  // -------------------------------------------------- dialog queue
  function startTalk(lines, onDone) {
    S.queue = lines.map(asLine);
    S.onDone = onDone || null;
    nextLine();
  }
  function nextLine() {
    if (!S.queue.length) {
      S.line = null;
      var fn = S.onDone; S.onDone = null;
      if (fn) fn();
      return;
    }
    S.line = S.queue.shift();
    var rows = wrap(S.line.text, 35);
    S.pages = [];
    for (var i = 0; i < rows.length; i += 2) S.pages.push(rows.slice(i, i + 2));
    S.phase = 'talk'; S.page = 0; S.chars = 0; S.typeAcc = 0; S.lineT = 0; S.choice = 0;
  }
  function pageText() { return (S.pages[S.page] || []).join(''); }
  function speaker() { var sp = S.line && S.line.speaker; return sp === undefined ? cfg.name : sp; }
  function choicesShown() { return S.phase === 'talk' && S.line && S.line.choices && S.page === S.pages.length - 1 && S.chars >= pageText().length; }

  // -------------------------------------------------- story beats
  function arriveAll() {
    S.door = 1; S.robot.y = ROBOT_STOP; S.saj.y = SAJ_STOP; S.saj.dir = 'down'; S.lights = true;
  }
  function questionLine(again) {
    var ch = [{ label: again ? 'KEEP GOING' : 'EXPLORE', act: again ? resumeRoam : startRoam }];
    if (cfg.link) ch.push({ label: cfg.linkLabel || 'MY WORK', act: openLink });
    ch.push({ label: 'BYE', act: sayBye });
    return { text: again ? 'Done looking around?' : cfg.question, choices: ch };
  }
  function startMainTalk() {
    var lines = cfg.lines.slice();
    if (cfg.question) startTalk(lines.concat([questionLine(false)]));
    else startTalk(lines, sayBye);
  }
  function openLink() {
    try { win.open(cfg.link, '_blank', 'noopener'); } catch (e) { /* ignore */ }
    startTalk([{ text: 'Opened in a new tab. Anything else?', choices: questionLine(!!S.player).choices }]);
  }
  function sayBye() {
    S.saj.dir = 'down';
    startTalk([cfg.goodbye || { text: 'Bye!', pose: 'wave' }], startEnding);
  }
  function startRoam() {
    if (!S.player) S.player = { x: 112, y: 214, dir: 'up', walkT: 0, moving: false };
    S.hintT = 0;
    resumeRoam();
  }
  function resumeRoam() { S.phase = 'roam'; S.line = null; }
  function startEnding() {
    S.phase = 'ending'; S.endT = 0; S.line = null; S.saj.dir = 'right';
    S.endFrom = { x: S.saj.x, y: S.saj.y };
  }
  function startCredits() { S.phase = 'credits'; S.credT = 0; beep(784, 0.1, 0.04); beep(1047, 0.2, 0.04, 0.1); }

  function selectChoice() {
    var c = S.line.choices[S.choice];
    beep(1046, 0.05, 0.03);
    S.line = null;
    c.act();
  }
  function moveChoice(d) {
    if (!choicesShown()) return false;
    var n = S.line.choices.length;
    S.choice = (S.choice + d + n) % n;
    beep(740, 0.03, 0.02);
    return true;
  }

  function advance() {
    if (!S || S.phase === 'closing') return;
    if (S.phase === 'intro' || S.phase === 'emote') { arriveAll(); startMainTalk(); return; }
    if (S.phase === 'roam') { interact(); return; }
    if (S.phase === 'ending') return;
    if (S.phase === 'credits') { if (S.credT > 0.6) close(); return; }
    if (S.phase !== 'talk' || !S.line) return;
    if (S.chars < pageText().length) { S.chars = pageText().length; return; }
    if (S.page < S.pages.length - 1) { beep(880, 0.05, 0.03); S.page++; S.chars = 0; S.typeAcc = 0; return; }
    if (S.line.choices) { selectChoice(); return; }
    beep(880, 0.05, 0.03);
    nextLine();
  }

  // -------------------------------------------------- explore mode
  function robotBox() { return { x: S.robot.x + 1, y: S.robot.y + 6, w: 30, h: 31 }; }
  function sajBox() { return { x: S.saj.x + 2, y: S.saj.y + 14, w: 12, h: 11 }; }
  function catBox() { return { x: CAT.x, y: CAT.y, w: 11, h: 11 }; }
  function treeBoxes() { return TREES.map(function (p) { return { x: p[0] + 4, y: p[1] + 12, w: 24, h: 25 }; }); }
  function solids() {
    return [BUILDING, SIGNPOST, CARS[0], CARS[1], robotBox(), sajBox(), catBox()].concat(treeBoxes());
  }
  function feet(p, x, y) { return { x: x + 3, y: y + 18, w: 10, h: 6 }; }
  function blocked(p, x, y) {
    var f = feet(p, x, y);
    if (f.x < 0 || f.y < 0 || f.x + f.w > W || f.y + f.h > H - 14) return true;
    var list = solids();
    for (var i = 0; i < list.length; i++) if (hit(f, list[i])) return true;
    return false;
  }
  function interact() {
    var p = S.player, d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[p.dir];
    var probe = { x: p.x + 8 + d[0] * 10 - 2, y: p.y + 21 + d[1] * 10 - 2, w: 4, h: 4 };
    function near(b) { return hit(probe, { x: b.x - 2, y: b.y - 2, w: b.w + 4, h: b.h + 4 }); }
    if (near(sajBox())) {
      S.saj.dir = { up: 'down', down: 'up', left: 'right', right: 'left' }[p.dir];
      exclaim();
      startTalk([questionLine(true)]);
      return;
    }
    if (near(robotBox())) { startTalk([{ text: 'Beep boop! *happy headlight blink*', speaker: 'VEERA', lights: 'blink' }], resumeRoam); return; }
    if (near(catBox())) { startTalk([{ text: 'Meow. (It ignores you completely.)', speaker: 'CAT' }], resumeRoam); return; }
    if (near(SIGNPOST)) { startTalk([{ text: cfg.location + '. Home of ' + cfg.name.toUpperCase() + "'S LAB.", speaker: '' }], resumeRoam); return; }
    if (near(CARS[0]) || near(CARS[1])) { startTalk([{ text: 'Just a parked car. Not a robot. Boring.', speaker: '' }], resumeRoam); return; }
    if (near(BUILDING)) { startTalk([{ text: 'The lab is locked. Top secret robots inside!', speaker: '' }], resumeRoam); return; }
    var trees = treeBoxes();
    for (var i = 0; i < trees.length; i++) if (near(trees[i])) { startTalk([{ text: 'A big shady tree. Very relaxing.', speaker: '' }], resumeRoam); return; }
  }

  // -------------------------------------------------- update
  function update(dt) {
    S.t += dt; S.openT += dt;
    var ph = S.phase;
    // headlights stay on once VEERA has arrived, except while a line makes them blink
    if ((ph === 'talk' || ph === 'roam') && !(S.line && S.line.lights === 'blink')) S.lights = true;
    if (ph === 'intro') {
      if (S.openT > 0.5 && S.door < 1) {
        if (S.door === 0) beep(220, 0.25, 0.03, 0, 'sawtooth');
        S.door = Math.min(1, S.door + dt * 2);
      }
      if (S.door >= 1 && S.robot.y < ROBOT_STOP) { S.robot.y = Math.min(ROBOT_STOP, S.robot.y + 46 * dt); S.tread += dt * 10; }
      if (S.openT > 0.3 && S.saj.y > SAJ_STOP) { S.saj.y = Math.max(SAJ_STOP, S.saj.y - 66 * dt); S.saj.walkT += dt; }
      if (S.robot.y >= ROBOT_STOP && S.saj.y <= SAJ_STOP) { S.phase = 'emote'; S.emoteT = 0; S.saj.dir = 'down'; exclaim(); }
    } else if (ph === 'emote') {
      S.emoteT += dt;
      S.lights = (S.emoteT > 0.25 && Math.floor(S.emoteT / 0.1) % 2 === 0) || S.emoteT > 0.75;
      if (S.emoteT > 1.0) { S.lights = true; startMainTalk(); }
    } else if (ph === 'talk' && S.line) {
      var txt = pageText();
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
      if (S.line.lights === 'blink') S.lights = S.lineT > 1.4 ? true : Math.floor(S.lineT / 0.15) % 2 === 0;
      if (S.line.pose === 'wave') {
        S.waveT += dt;
        if (S.waveT > 0.2) { S.waveT = 0; S.wavePhase = 1 - S.wavePhase; }
      }
    } else if (ph === 'roam') {
      S.hintT += dt;
      var p = S.player, dx = 0, dy = 0;
      if (held.left) dx = -1; else if (held.right) dx = 1; else if (held.up) dy = -1; else if (held.down) dy = 1;
      p.moving = !!(dx || dy);
      if (p.moving) {
        p.dir = dx < 0 ? 'left' : dx > 0 ? 'right' : dy < 0 ? 'up' : 'down';
        var sp = 62 * dt;
        if (dx && !blocked(p, p.x + dx * sp, p.y)) p.x += dx * sp;
        if (dy && !blocked(p, p.x, p.y + dy * sp)) p.y += dy * sp;
        p.walkT += dt;
      }
    } else if (ph === 'ending') {
      S.endT += dt;
      var e = S.endT, sj = S.saj, f = S.endFrom;
      if (e < 0.35) { sj.x = f.x + (e / 0.35) * 6; sj.walkT += dt; }
      else if (e < 0.8) {
        var k = (e - 0.35) / 0.45;
        if (!S.jumped) { S.jumped = true; beep(523, 0.08, 0.04); beep(784, 0.1, 0.04, 0.06); }
        sj.x = f.x + 6 + k * 16; sj.y = f.y - k * 12 - Math.sin(Math.PI * k) * 12;
      } else if (!S.riding) { S.riding = true; beep(1200, 0.04, 0.03); }
      if (e > 0.9 && e < 1.3) S.lights = Math.floor(e / 0.08) % 2 === 0;
      if (e > 1.3) {
        S.lights = true;
        S.robot.v = Math.min(150, S.robot.v + 130 * dt);
        S.robot.y += S.robot.v * dt;
        S.robot.x = Math.max(ROBOT_X - 8, S.robot.x - 10 * dt);
        S.tread += dt * (6 + S.robot.v / 8);
        if (S.robot.y > H + 50) startCredits();
      }
    } else if (ph === 'credits') {
      S.credT += dt;
    } else if (ph === 'closing') {
      S.closeT += dt;
      if (S.closeT > 0.45) { destroy(); return; }
    }

    // ambient life
    S.blinkT -= dt;
    if (S.blinkT <= 0) { S.blinking = 0.14; S.blinkT = 2 + Math.random() * 2.5; }
    if (S.blinking > 0) S.blinking -= dt;
    S.catT -= dt;
    if (S.catT <= 0) { S.catBlink = 0.18; S.catT = 2.5 + Math.random() * 3; }
    if (S.catBlink > 0) S.catBlink -= dt;
    S.fly.x = 34 + Math.sin(S.t * 0.7) * 22 + Math.sin(S.t * 2.3) * 4;
    S.fly.y = 196 + Math.sin(S.t * 0.9) * 26 + Math.cos(S.t * 3.1) * 3;
    if (!reduceMotion) {
      S.birdT -= dt;
      if (S.birdT <= 0) {
        var ltr = Math.random() < 0.5, by = 14 + Math.random() * 50;
        for (var i = 0; i < 2 + (Math.random() < 0.5 ? 1 : 0); i++) {
          S.birds.push({ x: ltr ? -10 - i * 12 : W + 10 + i * 12, y: by + i * 6, vx: (ltr ? 1 : -1) * (34 + Math.random() * 8), ph: Math.random() * 6 });
        }
        S.birdT = 7 + Math.random() * 6;
      }
      S.birds.forEach(function (bd) { bd.x += bd.vx * dt; bd.y += Math.sin(S.t * 3 + bd.ph) * 6 * dt; });
      S.birds = S.birds.filter(function (bd) { return bd.x > -30 && bd.x < W + 30; });
    }
  }

  // -------------------------------------------------- render
  function drawDialog(c) {
    var x = 4, y = 250, w = 232, h = 50, sp = speaker();
    if (sp) {
      var nm = sp.toUpperCase(), tw = textWidth(nm) + 14;
      panel(c, x + 6, y - 12, tw, 16, '#303848', sp === cfg.name ? '#4a8ad0' : '#8a5ad0');
      drawText(c, nm, x + 13, y - 8, '#ffffff');
    }
    panel(c, x, y, w, h, '#303848', '#f8f8f8');
    R(c, x + 3, y + 3, w - 6, 1, '#d8e0e8'); R(c, x + 3, y + h - 4, w - 6, 1, '#d8e0e8');
    var rows = S.pages[S.page] || [], shown = S.chars;
    for (var r = 0; r < rows.length; r++) {
      var part = rows[r].slice(0, Math.max(0, shown));
      shadowText(c, part, x + 10, y + 11 + r * 16, '#404048', '#d0d0c8');
      shown -= rows[r].length;
    }
    if (choicesShown()) {
      var ch = S.line.choices, cw = 0;
      ch.forEach(function (o) { cw = Math.max(cw, textWidth(o.label)); });
      cw += 24;
      var chh = ch.length * 14 + 10, cx = W - 4 - cw, cy = y - 4 - chh - (sp ? 10 : 0);
      panel(c, cx, cy, cw, chh, '#303848', '#f8f8f8');
      ch.forEach(function (o, i) {
        var oy = cy + 7 + i * 14;
        shadowText(c, o.label, cx + 16, oy, '#404048', '#d0d0c8');
        if (i === S.choice) {
          var ax = cx + 7 + (Math.floor(S.t * 4) % 2);
          R(c, ax, oy, 1, 7, '#404048'); R(c, ax + 1, oy + 1, 1, 5, '#404048'); R(c, ax + 2, oy + 2, 1, 3, '#404048'); R(c, ax + 3, oy + 3, 1, 1, '#404048');
        }
      });
    } else if (S.chars >= pageText().length) {
      var ax2 = x + w - 16, ay = y + h - 12 + (Math.floor(S.t * 4) % 2);
      R(c, ax2, ay, 7, 1, '#e04040'); R(c, ax2 + 1, ay + 1, 5, 1, '#e04040'); R(c, ax2 + 2, ay + 2, 3, 1, '#e04040'); R(c, ax2 + 3, ay + 3, 1, 1, '#e04040');
    }
  }

  function sajjadFrame() {
    var sj = S.saj, line = S.line || {};
    if (S.phase === 'intro' && sj.y > SAJ_STOP && S.openT > 0.3) {
      var st = Math.floor(sj.walkT * 8) % 4;
      return { img: charSprite('saj', 'up', ['a', 'stand', 'b', 'stand'][st], st % 2 === 0 ? 1 : 0, 0, 0, 0), bob: st % 2 };
    }
    if (S.phase === 'ending') {
      var step = S.endT < 0.35 ? Math.floor(sj.walkT * 10) % 2 : 0;
      return { img: charSprite('saj', 'right', step ? 'a' : 'stand', 0, 0, 0, 0), bob: 0 };
    }
    var talking = S.phase === 'talk' && speaker() === cfg.name;
    return {
      img: charSprite('saj', sj.dir, 'stand', 0, S.blinking > 0 && sj.dir === 'down' ? 1 : 0,
        talking && S.mouth ? 1 : 0, talking && line.pose === 'wave' && sj.dir === 'down' ? 1 + S.wavePhase : 0),
      bob: 0
    };
  }

  function drawCredits(c) {
    var k = Math.min(1, S.credT / 0.5);
    R(c, 0, 0, W, H, '#0c1024');
    var r = rng(42);
    for (var i = 0; i < 70; i++) {
      var sx = Math.floor(r() * W), sy = Math.floor(r() * H), tw = Math.sin(S.t * 3 + i) > 0.6;
      R(c, sx, sy, 1, 1, tw ? '#ffffff' : '#4a5a8a');
    }
    if (k < 1) { c.save(); c.globalAlpha = 1 - k; R(c, 0, 0, W, H, '#000'); c.restore(); }
    var cr = cfg.credits || {}, y = 34;
    centerText(c, '- CREDITS -', y, '#8ab4f8'); y += 30;
    centerText(c, 'CREATED BY', y, '#ffd84a'); y += 14;
    var nm = cfg.name.toUpperCase();
    drawText(c, nm, Math.round((W - textWidth(nm, 2)) / 2) + 1, y + 1, '#2a3a6a', 2);
    centerText(c, nm, y, '#ffffff', 2); y += 24;
    if (cr.role) { centerText(c, cr.role, y, '#c8d0e0'); y += 20; }
    var app = [cr.app, cr.version ? 'v' + String(cr.version).replace(/^v/, '') : ''].filter(Boolean).join(' ');
    if (app) { centerText(c, app, y, '#a8f0c0'); y += 14; }
    if (cr.website) { centerText(c, cr.website, y, '#a8c8ff'); y += 12; }
    if (cr.email) { centerText(c, cr.email, y, '#a8c8ff'); y += 12; }
    // little cast line-up
    var gy = 214;
    c.drawImage(robotSprite(Math.floor(S.t * 6) % 2, 1), 128, gy - 38);
    c.drawImage(charSprite('saj', 'down', 'stand', 0, S.blinking > 0 ? 1 : 0, 0, 1 + (Math.floor(S.t * 5) % 2)), 104, gy - 25);
    drawCat(c, 88, gy - 10, S.t, S.catBlink > 0);
    centerText(c, 'THANKS FOR PLAYING!', 236, '#ffd84a');
    if (S.credT > 0.6 && Math.floor(S.t * 2) % 2 === 0) centerText(c, 'PRESS A TO EXIT', 266, '#ffffff');
  }

  function render() {
    var c = ui.ctx, t = S.t, ph = S.phase;
    c.imageSmoothingEnabled = false;
    if (ph === 'credits' || (ph === 'closing' && S.credT > 0)) {
      drawCredits(c);
    } else {
      if (!bgCache) bgCache = buildMap();
      c.drawImage(bgCache, 0, 0);

      var g = GARAGE;
      R(c, g.x - 1, g.y - 1, g.w + 2, g.h + 1, '#2a2420');
      R(c, g.x, g.y, g.w, g.h, '#1c1e24');
      var dh = Math.round(g.h * (1 - S.door));
      for (var dy = 0; dy < dh; dy++) R(c, g.x, g.y + dy, g.w, 1, dy % 3 === 2 ? '#7a828e' : '#aab2bc');

      var fl = Math.floor(t * 2) % 2;
      FLOWERS.forEach(function (f) {
        var o = (fl + f[2]) % 2, col = f[2] ? '#f8d030' : '#f05858';
        R(c, f[0] + o, f[1], 1, 1, col); R(c, f[0] - 1 + o, f[1] + 1, 3, 1, col); R(c, f[0] + o, f[1] + 2, 1, 1, col);
        R(c, f[0] + o, f[1] + 1, 1, 1, '#ffffff'); R(c, f[0], f[1] + 3, 1, 2, '#3a8a30');
      });
      shadowEll(c, CAT.x + 5, CAT.y + 11, 5, 1);
      drawCat(c, CAT.x, CAT.y, t, S.catBlink > 0);

      // y-sorted actors
      var rx = Math.round(S.robot.x), ry = Math.round(S.robot.y);
      var actors = [];
      actors.push({ y: ry + 37, draw: function () {
        c.save();
        c.beginPath(); c.rect(g.x, g.y, g.w, g.h + 2); c.rect(0, g.y + g.h, W, H); c.clip();
        shadowEll(c, rx + 16, ry + 37, 15, 2);
        c.drawImage(robotSprite(Math.floor(S.tread) % 2, S.lights ? 1 : 0), rx, ry);
        if (S.riding) c.drawImage(charSprite('saj', 'down', 'stand', 0, 0, 0, 0), 0, 0, 16, 13, rx + 8, ry - 2, 16, 13);
        c.restore();
      } });
      if (!S.riding) {
        var sf = sajjadFrame(), sx = Math.round(S.saj.x), sy = Math.round(S.saj.y);
        actors.push({ y: sy + 24, draw: function () {
          if (S.phase !== 'ending' || S.endT < 0.35) shadowEll(c, sx + 8, sy + 24, 6, 1);
          c.drawImage(sf.img, sx, sy - sf.bob);
        } });
      }
      if (S.player) {
        var p = S.player, px = Math.round(p.x), py = Math.round(p.y);
        var pst = p.moving ? Math.floor(p.walkT * 8) % 4 : 0;
        var plegs = p.moving ? ['a', 'stand', 'b', 'stand'][pst] : 'stand';
        actors.push({ y: py + 24, draw: function () {
          shadowEll(c, px + 8, py + 24, 6, 1);
          c.drawImage(charSprite('you', p.dir, plegs, 0, 0, 0, 0), px, py - (pst % 2));
        } });
      }
      actors.sort(function (a, b) { return a.y - b.y; }).forEach(function (a) { a.draw(); });

      // butterfly + birds
      var wing = Math.floor(t * 10) % 2, fx = Math.round(S.fly.x), fy = Math.round(S.fly.y);
      R(c, fx, fy, 1, 2, '#303030');
      R(c, fx - 2, fy - wing, 2, 2 - wing, '#ffffff'); R(c, fx + 1, fy - wing, 2, 2 - wing, '#ffffff');
      S.birds.forEach(function (bd) {
        var bx = Math.round(bd.x), byy = Math.round(bd.y), up = Math.floor(t * 8 + bd.ph) % 2;
        R(c, bx, byy, 1, 1, '#202028');
        R(c, bx - 2, byy - (up ? 1 : -1), 2, 1, '#202028'); R(c, bx + 1, byy - (up ? 1 : -1), 2, 1, '#202028');
      });

      // time-of-day tint
      if (S.tod === 'night') { c.fillStyle = 'rgba(14,22,64,0.55)'; c.fillRect(0, 0, W, H); }
      else if (S.tod === 'evening') { c.fillStyle = 'rgba(255,120,40,0.16)'; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(70,30,90,0.12)'; c.fillRect(0, 0, W, H); }
      var dark = S.tod === 'night' ? 1 : S.tod === 'evening' ? 0.5 : 0;
      if (dark) WINDOWS.forEach(function (wx) {
        c.save(); c.globalAlpha = 0.55 + 0.45 * dark; R(c, wx, 46, 14, 12, '#ffd870'); R(c, wx + 6, 46, 1, 12, '#8a6a30'); c.restore();
        glow(c, wx + 7, 52, 12, '#ffd870', 0.25 * dark);
      });

      // light sources (on top of the tint)
      if (S.lights) {
        c.fillStyle = dark ? 'rgba(255,248,200,0.75)' : 'rgba(255,248,200,0.5)';
        for (var by = 0; by < 40 + dark * 16; by++) {
          var half = 9 + by * 0.5, cy = ry + 36 + by;
          for (var bx = Math.round(rx + 16 - half); bx < rx + 16 + half; bx++) if (((bx + cy + (by > 20 ? 1 : 0)) & 1) === 0 || by < 8) c.fillRect(bx, cy, 1, 1);
        }
        glow(c, rx + 9, ry + 30, 5 + dark * 3, '#fffbe0', 0.5 + dark * 0.3);
        glow(c, rx + 23, ry + 30, 5 + dark * 3, '#fffbe0', 0.5 + dark * 0.3);
        {
          var pt = (t % 1.8) / 1.8, pr = Math.round(pt * 26);
          c.save(); c.globalAlpha = (1 - pt) * 0.6; c.fillStyle = '#80f8ff';
          for (var a = 0; a < 48; a++) {
            if (a % 2) continue;
            var ang = a / 48 * Math.PI * 2;
            c.fillRect(Math.round(rx + 16 + Math.cos(ang) * pr), Math.round(ry + 13 + Math.sin(ang) * pr * 0.75), 1, 1);
          }
          c.restore();
        }
      }
      var lid = [[14, 11], [17, 11], [17, 14], [14, 14]][Math.floor(t * 8) % 4];
      if (!S.riding) R(c, rx + lid[0], ry + lid[1], 1, 1, '#80f8ff');

      // "!" emote
      if (ph === 'emote' || (ph === 'talk' && S.lineT < 0.5 && S.line && S.line.text === 'Done looking around?')) {
        var pop = (ph === 'emote' ? S.emoteT : S.lineT) < 0.12 ? 3 : 0, ex = Math.round(S.saj.x) + 3, ey = Math.round(S.saj.y) - 15 - pop;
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

      // explore hint
      if (ph === 'roam' && S.hintT < 5) {
        var hint1 = 'ARROWS / D-PAD: WALK', hint2 = 'A: TALK   EXIT: LEAVE', hw = textWidth(hint2) + 20;
        panel(c, (W - hw) >> 1, 262, hw, 32, '#303848', '#f8f8f8');
        centerText(c, hint1, 268, '#404048'); centerText(c, hint2, 280, '#404048');
      }

      if (ph === 'talk' && S.line) drawDialog(c);
    }

    // soft-key bar
    R(c, 0, H - 13, W, 13, '#101014');
    drawText(c, ph === 'roam' ? 'TALK' : 'NEXT', 4, H - 10, '#ffffff');
    drawText(c, 'EXIT', W - 27, H - 10, '#ffffff');
    var snd = 'SOUND ' + (cfg.sound ? 'ON' : 'OFF');
    drawText(c, snd, (W - textWidth(snd)) >> 1, H - 10, '#8a92a0');

    // stepped fade
    var f = 0;
    if (S.openT < 0.4) f = 1 - S.openT / 0.4;
    if (ph === 'closing') f = Math.min(1, S.closeT / 0.4);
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
    var s = Math.min((win.innerWidth * 0.96 - 40) / W, (win.innerHeight * 0.96 - 150) / H);
    if (s >= 1) s = Math.floor(s);
    s = Math.max(0.5, s);
    ui.canvas.style.width = Math.round(W * s) + 'px';
    ui.canvas.style.height = Math.round(H * s) + 'px';
  }

  function toggleSound() { cfg.sound = !cfg.sound; if (cfg.sound) { audio(); musicStart(); } }

  var ARROWS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Up: 'up', Down: 'down', Left: 'left', Right: 'right' };
  function press(dir) {
    if (!S) return;
    if (dir === 'up' && moveChoice(-1)) return;
    if (dir === 'down' && moveChoice(1)) return;
    held[dir] = true;
  }
  function onKey(e) {
    if (!ui) return;
    var k = e.key;
    e.stopPropagation();
    if (ARROWS[k]) { e.preventDefault(); if (!e.repeat) press(ARROWS[k]); else held[ARROWS[k]] = S.phase === 'roam'; return; }
    if (k === 'Tab') { e.preventDefault(); return; }
    if (k === 'Escape' || k === 'Esc') { e.preventDefault(); close(); return; }
    if (k === 'm' || k === 'M') { e.preventDefault(); toggleSound(); return; }
    if (k === ' ' || k === 'Spacebar' || k === 'Enter' || k === 'a' || k === 'A' || k === 'z' || k === 'Z') {
      e.preventDefault();
      if (e.repeat || S.openT < 0.3) return;
      advance();
    }
  }
  function onKeyUp(e) {
    if (!ui) return;
    e.stopPropagation();
    if (ARROWS[e.key]) held[ARROWS[e.key]] = false;
  }

  function key(label, cls, fn) {
    var b = doc.createElement('button');
    b.type = 'button'; b.className = 'cegg-key' + (cls ? ' ' + cls : ''); b.textContent = label;
    b.addEventListener('click', function (e) { e.stopPropagation(); fn(); });
    return b;
  }
  function dirKey(label, dir) {
    var b = doc.createElement('button');
    b.type = 'button'; b.className = 'cegg-key'; b.textContent = label;
    b.setAttribute('aria-label', dir);
    function up(e) { held[dir] = false; b.classList.remove('cegg-on'); if (e) e.stopPropagation(); }
    b.addEventListener('pointerdown', function (e) {
      e.preventDefault(); e.stopPropagation();
      try { b.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ }
      b.classList.add('cegg-on'); press(dir);
    });
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
    b.addEventListener('click', function (e) { e.stopPropagation(); });
    return b;
  }

  function show(opts) {
    if (opts) config(opts);
    if (ui) return;
    injectStyle();
    reduceMotion = !!(win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches);
    bgCache = null;
    held.up = held.down = held.left = held.right = false;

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
    var dpad = doc.createElement('div');
    dpad.className = 'cegg-dpad';
    var sp = function () { var d = doc.createElement('span'); return d; };
    dpad.appendChild(sp()); dpad.appendChild(dirKey('\u25B2', 'up')); dpad.appendChild(sp());
    dpad.appendChild(dirKey('\u25C0', 'left'));
    dpad.appendChild(key('A', 'cegg-ok', function () { if (S && S.openT > 0.3) advance(); }));
    dpad.appendChild(dirKey('\u25B6', 'right'));
    dpad.appendChild(sp()); dpad.appendChild(dirKey('\u25BC', 'down')); dpad.appendChild(sp());
    keys.appendChild(key('NEXT', '', function () { if (S && S.openT > 0.3) advance(); }));
    keys.appendChild(dpad);
    keys.appendChild(key('EXIT', '', function () { close(); }));
    phone.appendChild(screen); phone.appendChild(keys);
    var btn = doc.createElement('button');
    btn.className = 'cegg-close'; btn.type = 'button';
    btn.setAttribute('aria-label', 'Close'); btn.textContent = '\u2715';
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
    back.addEventListener('click', function (e) { if (e.target === back && S && S.openT > 0.5) close(); });
    win.addEventListener('keydown', onKey, true);
    win.addEventListener('keyup', onKeyUp, true);
    win.addEventListener('resize', fit);

    phone.focus({ preventScroll: true });
    win.requestAnimationFrame(function () { if (ui) back.classList.add('cegg-in'); });
    jingle();
    musicStart();
    lastTs = 0;
    raf = win.requestAnimationFrame(loop);
  }

  function close() {
    if (!ui || !S || S.phase === 'closing') return;
    S.phase = 'closing'; S.closeT = 0;
    ui.back.classList.remove('cegg-in');
    musicStop();
    beep(392, 0.12, 0.04); beep(262, 0.18, 0.04, 0.1);
  }

  function destroy() {
    if (!ui) return;
    musicStop();
    win.cancelAnimationFrame(raf);
    win.removeEventListener('keydown', onKey, true);
    win.removeEventListener('keyup', onKeyUp, true);
    win.removeEventListener('resize', fit);
    if (ui.back.parentNode) ui.back.parentNode.removeChild(ui.back);
    var pf = ui.prevFocus;
    ui = null; S = null;
    if (pf && pf.focus) try { pf.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
  }

  // ---------------------------------------------------------------- triggers
  var buf = '', listening = false;
  function isEditable(el) {
    if (!el || el.nodeType !== 1) return false;
    return el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);
  }
  // desktop: secret word + Space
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
  // mobile: N quick taps or a long-press on [data-creator-egg]
  var taps = 0, lastTap = 0, lpTimer = 0, lpStart = null;
  function eggTarget(e) {
    var t = e.target;
    if (!cfg.tapTarget || !t || !t.closest) return null;
    try { return t.closest(cfg.tapTarget); } catch (er) { return null; }
  }
  function onTap(e) {
    if (ui || !eggTarget(e)) return;
    var now = Date.now();
    if (now - lastTap > 1500) taps = 0;
    lastTap = now; taps++;
    if (taps >= (cfg.taps || 7)) { taps = 0; show(); }
  }
  function cancelLP() { if (lpTimer) { win.clearTimeout(lpTimer); lpTimer = 0; } }
  function onDown(e) {
    if (ui || !cfg.longPress || !eggTarget(e)) return;
    cancelLP();
    lpStart = { x: e.clientX, y: e.clientY };
    lpTimer = win.setTimeout(function () { lpTimer = 0; taps = 0; show(); }, cfg.longPressMs || 1200);
  }
  function onMove(e) {
    if (lpTimer && lpStart && Math.abs(e.clientX - lpStart.x) + Math.abs(e.clientY - lpStart.y) > 12) cancelLP();
  }
  function listen(on) {
    if (on && !listening) {
      win.addEventListener('keydown', onTrigger, true);
      doc.addEventListener('click', onTap, true);
      doc.addEventListener('pointerdown', onDown, true);
      doc.addEventListener('pointermove', onMove, true);
      doc.addEventListener('pointerup', cancelLP, true);
      doc.addEventListener('pointercancel', cancelLP, true);
      listening = true;
    }
    if (!on && listening) {
      win.removeEventListener('keydown', onTrigger, true);
      doc.removeEventListener('click', onTap, true);
      doc.removeEventListener('pointerdown', onDown, true);
      doc.removeEventListener('pointermove', onMove, true);
      doc.removeEventListener('pointerup', cancelLP, true);
      doc.removeEventListener('pointercancel', cancelLP, true);
      cancelLP();
      listening = false;
    }
  }
  function config(opts) {
    if (!opts) return cfg;
    for (var k in opts) {
      if (!Object.prototype.hasOwnProperty.call(opts, k)) continue;
      if (k === 'credits' && opts.credits && typeof opts.credits === 'object') {
        cfg.credits = cfg.credits || {};
        for (var ck in opts.credits) if (Object.prototype.hasOwnProperty.call(opts.credits, ck)) cfg.credits[ck] = opts.credits[ck];
      } else cfg[k] = opts[k];
    }
    if ('listen' in opts) listen(!!opts.listen);
    return cfg;
  }

  listen(cfg.listen);

  return {
    show: show,
    close: close,
    config: config,
    listen: listen,
    isOpen: function () { return !!ui; },
    // internal: used by the automated tests
    _state: function () {
      return S && { phase: S.phase, line: S.line && S.line.text, choice: S.choice, choices: S.line && S.line.choices && S.line.choices.map(function (c) { return c.label; }),
        player: S.player && { x: S.player.x, y: S.player.y, dir: S.player.dir }, robotY: S.robot.y, riding: S.riding, tod: S.tod };
    }
  };
});
